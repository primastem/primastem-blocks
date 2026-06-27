// PrimaSTEM Robot — unsandboxed TurboWarp extension (Web Bluetooth).
// Controls the PrimaSTEM robot over BLE with the same protocol as control.primastem.com.
// Load: TurboWarp → Add Extension → Custom Extension → File → tick "Run without sandbox".
// Needs HTTPS or localhost. Chrome/Edge (desktop/Android/Chromebook). iOS Safari unsupported.
//
// RU: unsandboxed-расширение TurboWarp для управления роботом PrimaSTEM по Web Bluetooth.
// Протокол 1:1 с control.primastem.com. Документация: README.md, docs/PROTOCOL.md.
// Лицензия / License: MIT © 2026 PrimaSTEM.
(function (Scratch) {
  'use strict';

  // Web Bluetooth доступен только вне песочницы. Не падаем на старте (иначе блоки не появятся) —
  // блоки регистрируем всегда, а понятную ошибку показываем при попытке подключиться.
  const UNSANDBOXED = !!(Scratch.extensions && Scratch.extensions.unsandboxed);

  // ===== BLE-протокол робота (1:1 с control.primastem.com) =====
  const SERVICE    = 'bd9e1632-0100-4d63-ad5f-27f115379843';
  const CMD_CHAR   = 'bd9e1632-0101-4d63-ad5f-27f115379843'; // write
  const STATE_CHAR = 'bd9e1632-0102-4d63-ad5f-27f115379843'; // notify: 0x01 busy / 0x00 free

  const CMD = { log: 0x01, move: 0x02, led: 0x03, sound: 0x04, conf: 0x05, lvl: 0x06, name: 0xAA, break: 0xFF };

  const WATCHDOG_MS = 15000; // как в оригинале — страховка, если notify free потерян

  // 9 байт, little-endian: [type:u8][main:u32][second:u32]
  function buildPacket(type, main, second) {
    const buf = new ArrayBuffer(9);
    const dv = new DataView(buf);
    dv.setUint8(0, type);
    dv.setUint32(1, main >>> 0, true);
    dv.setUint32(5, second >>> 0, true);
    return buf;
  }

  function clampU32(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0) n = 0;
    if (n > 4294967295) n = 4294967295;
    return n;
  }

  const code = (ch) => ch.charCodeAt(0);

  const DEBUG = false;
  const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const dlog = (...a) => { if (DEBUG) console.log('[PrimaSTEM]', ...a); };

  class PrimaSTEM {
    constructor() {
      this._device = null;
      this._char = null;       // command characteristic (write)
      this._stateChar = null;  // state characteristic (notify), может отсутствовать
      this._connected = false;
      this._busy = false;
      this._waiters = [];       // ожидающие перехода busy -> free
      this._gattQueue = Promise.resolve(); // сериализация GATT-записей: следующая только после ответа на предыдущую
      this._onState = this._onState.bind(this);
      this._onDisconnected = this._onDisconnected.bind(this);
    }

    // ---------- BLE ----------
    async connect() {
      if (this._connected) return;
      if (!UNSANDBOXED) {
        throw new Error('Расширение загружено в песочнице. Перезагрузи его с галочкой «Run extension without sandbox» — иначе Web Bluetooth недоступен.');
      }
      if (!navigator.bluetooth) {
        throw new Error('Web Bluetooth не поддерживается этим браузером. Нужен Chrome/Edge по HTTPS или localhost.');
      }
      // requestDevice вызывается из клика по блоку = user gesture (unsandboxed = main-window).
      this._device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: 'ROBOT' }],
        optionalServices: [SERVICE]
      });
      this._device.addEventListener('gattserverdisconnected', this._onDisconnected);
      const server = await this._device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE);
      this._char = await service.getCharacteristic(CMD_CHAR);
      try {
        this._stateChar = await service.getCharacteristic(STATE_CHAR);
        await this._stateChar.startNotifications();
        this._stateChar.addEventListener('characteristicvaluechanged', this._onState);
      } catch (e) {
        this._stateChar = null; // работаем без busy/free-обратной связи
      }
      this._connected = true;
      this._busy = false;
    }

    disconnect() {
      if (this._device && this._device.gatt.connected) this._device.gatt.disconnect();
      else this._onDisconnected();
    }

    _onDisconnected() {
      this._connected = false;
      this._busy = false;
      this._char = null;
      this._stateChar = null;
      this._gattQueue = Promise.resolve();
      // резолвим всех ждущих, чтобы не зависли скрипты
      const ws = this._waiters.splice(0);
      ws.forEach((w) => w.resolve());
    }

    _onState(e) {
      const busy = e.target.value.getUint8(0) === 0x01;
      dlog('state <-', busy ? 'BUSY' : 'FREE');
      this._busy = busy;
      // как в оригинале: резолвим только на free, который следует за собственным busy шага
      for (const w of this._waiters.slice()) {
        if (busy) w.sawBusy = true;
        else if (w.sawBusy) w.resolve();
      }
    }

    _write(buf) {
      // Каждый вызов ставится в очередь — следующая GATT-запись стартует только
      // после подтверждения предыдущей. Без этого два быстрых LED подряд вызывают
      // "GATT operation already in progress", Promise резолвится досрочно и команды
      // перемешиваются.
      const attempt = async () => {
        if (!this._char) throw new Error('Робот не подключён');
        dlog('TX ->', hex(buf));
        if (this._char.writeValueWithResponse) await this._char.writeValueWithResponse(buf);
        else await this._char.writeValue(buf);
      };
      const queued = this._gattQueue.then(attempt);
      // Очередь всегда продвигается, даже если запись упала
      this._gattQueue = queued.catch(() => {});
      return queued;
    }

    // блокирующая команда: возвращает Promise, который Scratch ждёт перед следующим блоком
    _sendBlocking(type, main, second) {
      return new Promise((resolve) => {
        if (!this._char) { resolve(); return; }
        const waiter = { sawBusy: false, done: false, t: null };
        const finish = () => {
          if (waiter.done) return;
          waiter.done = true;
          if (waiter.t) clearTimeout(waiter.t);
          this._waiters = this._waiters.filter((w) => w !== waiter);
          resolve();
        };
        waiter.resolve = finish;
        this._busy = true;

        if (!this._stateChar) {
          // нет notify — просто пишем и резолвим
          this._write(buildPacket(type, main, second)).then(finish).catch(finish);
          return;
        }

        // waiter добавляем ДО write — иначе BUSY-уведомление придёт раньше .then()
        // и sawBusy никогда не установится (race condition)
        waiter.t = setTimeout(finish, WATCHDOG_MS);
        this._waiters.push(waiter);
        this._write(buildPacket(type, main, second)).catch(finish);
      });
    }

    _sendNow(type, main, second) {
      if (!this._char) return Promise.resolve();
      return this._write(buildPacket(type, main, second)).catch(() => {});
    }

    // ---------- Блоки ----------
    drive(args) {
      const dir = args.DIR === 'b' ? 'b' : 'f';
      return this._sendBlocking(CMD.move, code(dir), clampU32(args.MM));
    }

    turn(args) {
      const side = args.SIDE === 'r' ? 'r' : 'l';
      return this._sendBlocking(CMD.move, code(side), clampU32(args.DEG));
    }

    led(args) {
      // ВАЖНО: маппинг диодов как в прошивке — Левый='r', Правый='l', Оба='b'
      const diode = ['r', 'l', 'b'].includes(args.LEDSIDE) ? args.LEDSIDE : 'b';
      const color = ['r', 'g', 'b'].includes(args.COLOR) ? args.COLOR : 'r';
      return this._sendBlocking(CMD.led, code(diode), code(color));
    }

    stop() {
      // аварийный стоп — неблокирующий, разблокирует ждущих
      const ws = this._waiters.splice(0);
      ws.forEach((w) => w.resolve());
      return this._sendNow(CMD.break, 0, 0);
    }

    isFree() { return this._connected && !this._busy; }
    isConnected() { return this._connected; }

    getInfo() {
      return {
        id: 'primastem',
        name: 'PrimaSTEM Robot',
        color1: '#1f8fff',
        color2: '#1574d6',
        blocks: [
          { opcode: 'connect', blockType: Scratch.BlockType.COMMAND, text: 'подключить робота' },
          { opcode: 'disconnect', blockType: Scratch.BlockType.COMMAND, text: 'отключить робота' },
          '---',
          {
            opcode: 'drive',
            blockType: Scratch.BlockType.COMMAND,
            text: 'ехать [DIR] на [MM] мм',
            arguments: {
              DIR: { type: Scratch.ArgumentType.STRING, menu: 'DIR', defaultValue: 'f' },
              MM: { type: Scratch.ArgumentType.NUMBER, defaultValue: 100 }
            }
          },
          {
            opcode: 'turn',
            blockType: Scratch.BlockType.COMMAND,
            text: 'повернуть [SIDE] на [DEG] °',
            arguments: {
              SIDE: { type: Scratch.ArgumentType.STRING, menu: 'SIDE', defaultValue: 'l' },
              DEG: { type: Scratch.ArgumentType.NUMBER, defaultValue: 90 }
            }
          },
          {
            opcode: 'led',
            blockType: Scratch.BlockType.COMMAND,
            text: 'LED [LEDSIDE] цвет [COLOR]',
            arguments: {
              LEDSIDE: { type: Scratch.ArgumentType.STRING, menu: 'LEDSIDE', defaultValue: 'b' },
              COLOR: { type: Scratch.ArgumentType.STRING, menu: 'COLOR', defaultValue: 'r' }
            }
          },
          { opcode: 'stop', blockType: Scratch.BlockType.COMMAND, text: 'стоп' },
          '---',
          { opcode: 'isFree', blockType: Scratch.BlockType.BOOLEAN, text: 'робот свободен?' },
          { opcode: 'isConnected', blockType: Scratch.BlockType.BOOLEAN, text: 'робот подключён?' }
        ],
        menus: {
          DIR: { acceptReporters: true, items: [
            { text: 'вперёд', value: 'f' },
            { text: 'назад', value: 'b' }
          ] },
          SIDE: { acceptReporters: true, items: [
            { text: 'влево', value: 'l' },
            { text: 'вправо', value: 'r' }
          ] },
          LEDSIDE: { acceptReporters: true, items: [
            { text: 'левый', value: 'r' },   // прошивка: левый диод = 'r'
            { text: 'правый', value: 'l' },  // прошивка: правый диод = 'l'
            { text: 'оба', value: 'b' }
          ] },
          COLOR: { acceptReporters: true, items: [
            { text: 'красный', value: 'r' },
            { text: 'зелёный', value: 'g' },
            { text: 'голубой', value: 'b' }
          ] }
        }
      };
    }
  }

  Scratch.extensions.register(new PrimaSTEM());
})(Scratch);
