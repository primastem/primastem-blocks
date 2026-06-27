// PrimaSTEM Robot — unsandboxed TurboWarp extension (Web Bluetooth).
// Controls the PrimaSTEM robot over BLE with the same protocol as control.primastem.com.
// Load: TurboWarp → Add Extension → Custom Extension → File → tick "Run without sandbox".
// Needs HTTPS or localhost. Chrome/Edge (desktop/Android/Chromebook). iOS Safari unsupported.
// Block text follows the editor language (English default + translations). Docs: README.md.
// License: MIT © 2026 PrimaSTEM.
(function (Scratch) {
  'use strict';

  // Web Bluetooth is only available outside the sandbox. Don't throw on load (that would hide
  // the blocks); register blocks always and surface a clear error on connect.
  const UNSANDBOXED = !!(Scratch.extensions && Scratch.extensions.unsandboxed);

  // ---- i18n: English defaults + translations; missing locales fall back to English ----
  const tr = (Scratch.translate && typeof Scratch.translate === 'function')
    ? Scratch.translate
    : (m => (m && m.default) || m);
  const t = (id, dflt) => tr({id: 'primastem.' + id, default: dflt});

  const TRANSLATIONS = {
    fr: {
      'primastem.connect': 'connecter le robot', 'primastem.disconnect': 'déconnecter le robot',
      'primastem.drive': 'rouler [DIR] de [MM] mm', 'primastem.turn': 'tourner [SIDE] de [DEG] degrés',
      'primastem.led': 'LED [LEDSIDE] couleur [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot libre ?', 'primastem.connected': 'robot connecté ?',
      'primastem.forward': 'en avant', 'primastem.back': 'en arrière',
      'primastem.left': 'à gauche', 'primastem.right': 'à droite',
      'primastem.ledLeft': 'gauche', 'primastem.ledRight': 'droite', 'primastem.both': 'les deux',
      'primastem.red': 'rouge', 'primastem.green': 'vert', 'primastem.cyan': 'cyan'
    },
    de: {
      'primastem.connect': 'Roboter verbinden', 'primastem.disconnect': 'Roboter trennen',
      'primastem.drive': 'fahre [DIR] um [MM] mm', 'primastem.turn': 'drehe [SIDE] um [DEG] Grad',
      'primastem.led': 'LED [LEDSIDE] Farbe [COLOR]', 'primastem.stop': 'stopp',
      'primastem.free': 'Roboter frei?', 'primastem.connected': 'Roboter verbunden?',
      'primastem.forward': 'vorwärts', 'primastem.back': 'rückwärts',
      'primastem.left': 'links', 'primastem.right': 'rechts',
      'primastem.ledLeft': 'links', 'primastem.ledRight': 'rechts', 'primastem.both': 'beide',
      'primastem.red': 'rot', 'primastem.green': 'grün', 'primastem.cyan': 'cyan'
    },
    es: {
      'primastem.connect': 'conectar el robot', 'primastem.disconnect': 'desconectar el robot',
      'primastem.drive': 'mover [DIR] [MM] mm', 'primastem.turn': 'girar [SIDE] [DEG] grados',
      'primastem.led': 'LED [LEDSIDE] color [COLOR]', 'primastem.stop': 'parar',
      'primastem.free': '¿robot libre?', 'primastem.connected': '¿robot conectado?',
      'primastem.forward': 'adelante', 'primastem.back': 'atrás',
      'primastem.left': 'a la izquierda', 'primastem.right': 'a la derecha',
      'primastem.ledLeft': 'izquierdo', 'primastem.ledRight': 'derecho', 'primastem.both': 'ambos',
      'primastem.red': 'rojo', 'primastem.green': 'verde', 'primastem.cyan': 'cian'
    },
    it: {
      'primastem.connect': 'connetti il robot', 'primastem.disconnect': 'disconnetti il robot',
      'primastem.drive': 'vai [DIR] di [MM] mm', 'primastem.turn': 'gira [SIDE] di [DEG] gradi',
      'primastem.led': 'LED [LEDSIDE] colore [COLOR]', 'primastem.stop': 'ferma',
      'primastem.free': 'robot libero?', 'primastem.connected': 'robot connesso?',
      'primastem.forward': 'avanti', 'primastem.back': 'indietro',
      'primastem.left': 'a sinistra', 'primastem.right': 'a destra',
      'primastem.ledLeft': 'sinistro', 'primastem.ledRight': 'destro', 'primastem.both': 'entrambi',
      'primastem.red': 'rosso', 'primastem.green': 'verde', 'primastem.cyan': 'ciano'
    },
    'pt-br': {
      'primastem.connect': 'conectar o robô', 'primastem.disconnect': 'desconectar o robô',
      'primastem.drive': 'andar [DIR] [MM] mm', 'primastem.turn': 'virar [SIDE] [DEG] graus',
      'primastem.led': 'LED [LEDSIDE] cor [COLOR]', 'primastem.stop': 'parar',
      'primastem.free': 'robô livre?', 'primastem.connected': 'robô conectado?',
      'primastem.forward': 'para frente', 'primastem.back': 'para trás',
      'primastem.left': 'à esquerda', 'primastem.right': 'à direita',
      'primastem.ledLeft': 'esquerdo', 'primastem.ledRight': 'direito', 'primastem.both': 'ambos',
      'primastem.red': 'vermelho', 'primastem.green': 'verde', 'primastem.cyan': 'ciano'
    },
    nl: {
      'primastem.connect': 'robot verbinden', 'primastem.disconnect': 'robot loskoppelen',
      'primastem.drive': 'rijd [DIR] [MM] mm', 'primastem.turn': 'draai [SIDE] [DEG] graden',
      'primastem.led': 'LED [LEDSIDE] kleur [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot vrij?', 'primastem.connected': 'robot verbonden?',
      'primastem.forward': 'vooruit', 'primastem.back': 'achteruit',
      'primastem.left': 'links', 'primastem.right': 'rechts',
      'primastem.ledLeft': 'links', 'primastem.ledRight': 'rechts', 'primastem.both': 'beide',
      'primastem.red': 'rood', 'primastem.green': 'groen', 'primastem.cyan': 'cyaan'
    },
    ru: {
      'primastem.connect': 'подключить робота', 'primastem.disconnect': 'отключить робота',
      'primastem.drive': 'ехать [DIR] на [MM] мм', 'primastem.turn': 'повернуть [SIDE] на [DEG] °',
      'primastem.led': 'LED [LEDSIDE] цвет [COLOR]', 'primastem.stop': 'стоп',
      'primastem.free': 'робот свободен?', 'primastem.connected': 'робот подключён?',
      'primastem.forward': 'вперёд', 'primastem.back': 'назад',
      'primastem.left': 'влево', 'primastem.right': 'вправо',
      'primastem.ledLeft': 'левый', 'primastem.ledRight': 'правый', 'primastem.both': 'оба',
      'primastem.red': 'красный', 'primastem.green': 'зелёный', 'primastem.cyan': 'голубой'
    },
    uk: {
      'primastem.connect': 'підключити робота', 'primastem.disconnect': 'відключити робота',
      'primastem.drive': 'їхати [DIR] на [MM] мм', 'primastem.turn': 'повернути [SIDE] на [DEG] °',
      'primastem.led': 'LED [LEDSIDE] колір [COLOR]', 'primastem.stop': 'стоп',
      'primastem.free': 'робот вільний?', 'primastem.connected': 'робот підключений?',
      'primastem.forward': 'вперед', 'primastem.back': 'назад',
      'primastem.left': 'ліворуч', 'primastem.right': 'праворуч',
      'primastem.ledLeft': 'лівий', 'primastem.ledRight': 'правий', 'primastem.both': 'обидва',
      'primastem.red': 'червоний', 'primastem.green': 'зелений', 'primastem.cyan': 'блакитний'
    },
    pl: {
      'primastem.connect': 'połącz robota', 'primastem.disconnect': 'rozłącz robota',
      'primastem.drive': 'jedź [DIR] o [MM] mm', 'primastem.turn': 'obróć [SIDE] o [DEG] stopni',
      'primastem.led': 'LED [LEDSIDE] kolor [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot wolny?', 'primastem.connected': 'robot połączony?',
      'primastem.forward': 'do przodu', 'primastem.back': 'do tyłu',
      'primastem.left': 'w lewo', 'primastem.right': 'w prawo',
      'primastem.ledLeft': 'lewa', 'primastem.ledRight': 'prawa', 'primastem.both': 'obie',
      'primastem.red': 'czerwony', 'primastem.green': 'zielony', 'primastem.cyan': 'cyjan'
    },
    cs: {
      'primastem.connect': 'připojit robota', 'primastem.disconnect': 'odpojit robota',
      'primastem.drive': 'jeď [DIR] o [MM] mm', 'primastem.turn': 'otoč [SIDE] o [DEG] stupňů',
      'primastem.led': 'LED [LEDSIDE] barva [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot volný?', 'primastem.connected': 'robot připojen?',
      'primastem.forward': 'dopředu', 'primastem.back': 'dozadu',
      'primastem.left': 'doleva', 'primastem.right': 'doprava',
      'primastem.ledLeft': 'levá', 'primastem.ledRight': 'pravá', 'primastem.both': 'obě',
      'primastem.red': 'červená', 'primastem.green': 'zelená', 'primastem.cyan': 'azurová'
    },
    sv: {
      'primastem.connect': 'anslut roboten', 'primastem.disconnect': 'koppla från roboten',
      'primastem.drive': 'kör [DIR] [MM] mm', 'primastem.turn': 'sväng [SIDE] [DEG] grader',
      'primastem.led': 'LED [LEDSIDE] färg [COLOR]', 'primastem.stop': 'stopp',
      'primastem.free': 'robot ledig?', 'primastem.connected': 'robot ansluten?',
      'primastem.forward': 'framåt', 'primastem.back': 'bakåt',
      'primastem.left': 'vänster', 'primastem.right': 'höger',
      'primastem.ledLeft': 'vänster', 'primastem.ledRight': 'höger', 'primastem.both': 'båda',
      'primastem.red': 'röd', 'primastem.green': 'grön', 'primastem.cyan': 'cyan'
    },
    tr: {
      'primastem.connect': 'robotu bağla', 'primastem.disconnect': 'robotun bağlantısını kes',
      'primastem.drive': '[DIR] [MM] mm git', 'primastem.turn': '[SIDE] [DEG] derece dön',
      'primastem.led': 'LED [LEDSIDE] renk [COLOR]', 'primastem.stop': 'dur',
      'primastem.free': 'robot boşta mı?', 'primastem.connected': 'robot bağlı mı?',
      'primastem.forward': 'ileri', 'primastem.back': 'geri',
      'primastem.left': 'sola', 'primastem.right': 'sağa',
      'primastem.ledLeft': 'sol', 'primastem.ledRight': 'sağ', 'primastem.both': 'ikisi',
      'primastem.red': 'kırmızı', 'primastem.green': 'yeşil', 'primastem.cyan': 'camgöbeği'
    },
    ja: {
      'primastem.connect': 'ロボットに接続', 'primastem.disconnect': 'ロボットを切断',
      'primastem.drive': '[DIR]に [MM] mm 進む', 'primastem.turn': '[SIDE]に [DEG] 度 回す',
      'primastem.led': 'LED [LEDSIDE] 色 [COLOR]', 'primastem.stop': '停止',
      'primastem.free': 'ロボットは空き？', 'primastem.connected': 'ロボットは接続済み？',
      'primastem.forward': '前', 'primastem.back': '後ろ',
      'primastem.left': '左', 'primastem.right': '右',
      'primastem.ledLeft': '左', 'primastem.ledRight': '右', 'primastem.both': '両方',
      'primastem.red': '赤', 'primastem.green': '緑', 'primastem.cyan': 'シアン'
    },
    'zh-cn': {
      'primastem.connect': '连接机器人', 'primastem.disconnect': '断开机器人',
      'primastem.drive': '[DIR]行驶 [MM] 毫米', 'primastem.turn': '向[SIDE]转 [DEG] 度',
      'primastem.led': 'LED [LEDSIDE] 颜色 [COLOR]', 'primastem.stop': '停止',
      'primastem.free': '机器人空闲？', 'primastem.connected': '机器人已连接？',
      'primastem.forward': '前进', 'primastem.back': '后退',
      'primastem.left': '左', 'primastem.right': '右',
      'primastem.ledLeft': '左', 'primastem.ledRight': '右', 'primastem.both': '两个',
      'primastem.red': '红色', 'primastem.green': '绿色', 'primastem.cyan': '青色'
    },
    ko: {
      'primastem.connect': '로봇 연결', 'primastem.disconnect': '로봇 연결 해제',
      'primastem.drive': '[DIR]으로 [MM] mm 이동', 'primastem.turn': '[SIDE]으로 [DEG]도 회전',
      'primastem.led': 'LED [LEDSIDE] 색 [COLOR]', 'primastem.stop': '정지',
      'primastem.free': '로봇 대기 중?', 'primastem.connected': '로봇 연결됨?',
      'primastem.forward': '앞', 'primastem.back': '뒤',
      'primastem.left': '왼쪽', 'primastem.right': '오른쪽',
      'primastem.ledLeft': '왼쪽', 'primastem.ledRight': '오른쪽', 'primastem.both': '둘 다',
      'primastem.red': '빨강', 'primastem.green': '초록', 'primastem.cyan': '청록'
    }
  };
  if (Scratch.translate && typeof Scratch.translate.setup === 'function') {
    Scratch.translate.setup(TRANSLATIONS);
  }

  // ===== BLE protocol (1:1 with control.primastem.com) =====
  const SERVICE    = 'bd9e1632-0100-4d63-ad5f-27f115379843';
  const CMD_CHAR   = 'bd9e1632-0101-4d63-ad5f-27f115379843'; // write
  const STATE_CHAR = 'bd9e1632-0102-4d63-ad5f-27f115379843'; // notify: 0x01 busy / 0x00 free

  const CMD = { log: 0x01, move: 0x02, led: 0x03, sound: 0x04, conf: 0x05, lvl: 0x06, name: 0xAA, break: 0xFF };

  const WATCHDOG_MS = 15000; // safety, as in the original, if a 'free' notify is lost

  // 9 bytes, little-endian: [type:u8][main:u32][second:u32]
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
      this._stateChar = null;  // state characteristic (notify), may be absent
      this._connected = false;
      this._busy = false;
      this._waiters = [];       // waiting for busy -> free
      this._gattQueue = Promise.resolve(); // serialize GATT writes: next only after previous is acked
      this._onState = this._onState.bind(this);
      this._onDisconnected = this._onDisconnected.bind(this);
    }

    // ---------- BLE ----------
    async connect() {
      if (this._connected) return;
      if (!UNSANDBOXED) {
        throw new Error('Extension loaded in the sandbox. Reload it with "Run extension without sandbox" — Web Bluetooth is unavailable otherwise.');
      }
      if (!navigator.bluetooth) {
        throw new Error('Web Bluetooth is not supported by this browser. Use Chrome/Edge over HTTPS or localhost.');
      }
      // requestDevice is called from a block click = user gesture (unsandboxed = main window).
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
        this._stateChar = null; // run without busy/free feedback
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
      const ws = this._waiters.splice(0);
      ws.forEach((w) => w.resolve());
    }

    _onState(e) {
      const busy = e.target.value.getUint8(0) === 0x01;
      dlog('state <-', busy ? 'BUSY' : 'FREE');
      this._busy = busy;
      // as in the original: resolve only on the 'free' that follows this step's own 'busy'
      for (const w of this._waiters.slice()) {
        if (busy) w.sawBusy = true;
        else if (w.sawBusy) w.resolve();
      }
    }

    _write(buf) {
      // Queue every write — the next GATT write starts only after the previous one is acked.
      // Without this, two quick LED commands cause "GATT operation already in progress", the
      // Promise resolves early and commands get reordered/dropped.
      const attempt = async () => {
        if (!this._char) throw new Error('Robot not connected');
        dlog('TX ->', hex(buf));
        if (this._char.writeValueWithResponse) await this._char.writeValueWithResponse(buf);
        else await this._char.writeValue(buf);
      };
      const queued = this._gattQueue.then(attempt);
      this._gattQueue = queued.catch(() => {});
      return queued;
    }

    // blocking command: returns a Promise Scratch waits on before the next block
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
          this._write(buildPacket(type, main, second)).then(finish).catch(finish);
          return;
        }

        // add waiter BEFORE write — otherwise the BUSY notify arrives before .then() and
        // sawBusy never gets set (race condition)
        waiter.t = setTimeout(finish, WATCHDOG_MS);
        this._waiters.push(waiter);
        this._write(buildPacket(type, main, second)).catch(finish);
      });
    }

    _sendNow(type, main, second) {
      if (!this._char) return Promise.resolve();
      return this._write(buildPacket(type, main, second)).catch(() => {});
    }

    // ---------- Blocks ----------
    drive(args) {
      const dir = args.DIR === 'b' ? 'b' : 'f';
      return this._sendBlocking(CMD.move, code(dir), clampU32(args.MM));
    }

    turn(args) {
      const side = args.SIDE === 'r' ? 'r' : 'l';
      return this._sendBlocking(CMD.move, code(side), clampU32(args.DEG));
    }

    led(args) {
      // IMPORTANT: firmware diode mapping — left='r', right='l', both='b'
      const diode = ['r', 'l', 'b'].includes(args.LEDSIDE) ? args.LEDSIDE : 'b';
      const color = ['r', 'g', 'b'].includes(args.COLOR) ? args.COLOR : 'r';
      return this._sendBlocking(CMD.led, code(diode), code(color));
    }

    stop() {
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
          { opcode: 'connect', blockType: Scratch.BlockType.COMMAND, text: t('connect', 'connect robot') },
          { opcode: 'disconnect', blockType: Scratch.BlockType.COMMAND, text: t('disconnect', 'disconnect robot') },
          '---',
          {
            opcode: 'drive',
            blockType: Scratch.BlockType.COMMAND,
            text: t('drive', 'drive [DIR] by [MM] mm'),
            arguments: {
              DIR: { type: Scratch.ArgumentType.STRING, menu: 'DIR', defaultValue: 'f' },
              MM: { type: Scratch.ArgumentType.NUMBER, defaultValue: 100 }
            }
          },
          {
            opcode: 'turn',
            blockType: Scratch.BlockType.COMMAND,
            text: t('turn', 'turn [SIDE] by [DEG] degrees'),
            arguments: {
              SIDE: { type: Scratch.ArgumentType.STRING, menu: 'SIDE', defaultValue: 'l' },
              DEG: { type: Scratch.ArgumentType.NUMBER, defaultValue: 90 }
            }
          },
          {
            opcode: 'led',
            blockType: Scratch.BlockType.COMMAND,
            text: t('led', 'LED [LEDSIDE] color [COLOR]'),
            arguments: {
              LEDSIDE: { type: Scratch.ArgumentType.STRING, menu: 'LEDSIDE', defaultValue: 'b' },
              COLOR: { type: Scratch.ArgumentType.STRING, menu: 'COLOR', defaultValue: 'r' }
            }
          },
          { opcode: 'stop', blockType: Scratch.BlockType.COMMAND, text: t('stop', 'stop') },
          '---',
          { opcode: 'isFree', blockType: Scratch.BlockType.BOOLEAN, text: t('free', 'robot free?') },
          { opcode: 'isConnected', blockType: Scratch.BlockType.BOOLEAN, text: t('connected', 'robot connected?') }
        ],
        menus: {
          DIR: { acceptReporters: true, items: [
            { text: t('forward', 'forward'), value: 'f' },
            { text: t('back', 'back'), value: 'b' }
          ] },
          SIDE: { acceptReporters: true, items: [
            { text: t('left', 'left'), value: 'l' },
            { text: t('right', 'right'), value: 'r' }
          ] },
          LEDSIDE: { acceptReporters: true, items: [
            { text: t('ledLeft', 'left'), value: 'r' },   // firmware: left diode = 'r'
            { text: t('ledRight', 'right'), value: 'l' },  // firmware: right diode = 'l'
            { text: t('both', 'both'), value: 'b' }
          ] },
          COLOR: { acceptReporters: true, items: [
            { text: t('red', 'red'), value: 'r' },
            { text: t('green', 'green'), value: 'g' },
            { text: t('cyan', 'cyan'), value: 'b' }
          ] }
        }
      };
    }
  }

  Scratch.extensions.register(new PrimaSTEM());
})(Scratch);
