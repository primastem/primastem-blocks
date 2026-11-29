// Тест ожидания free по формуле пульта, ограничения значений и импульса 0x02.
// Запуск: node test/waitBudget.test.js
// Было: сторож 15 с на любую команду — ход 1000 мм или поворот 720° «заканчивался» раньше
// робота, следующие блоки шли поверх движения. Теперь: ход max(35 с, 10 с + мм/30),
// поворот max(35 с, 10 с + град/20), не больше 400 с; LED/звук — 15 с, как раньше.

const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'primastem.js'), 'utf8');

// Загрузка IIFE-расширения с подставным Scratch (доверенный локальный исходник).
function loadExtension() {
  let captured = null;
  const Scratch = {
    extensions: { unsandboxed: true, register(i) { captured = i; } },
    translate: Object.assign((m) => (m && m.default) || m, { setup() {} }),
    BlockType: { COMMAND: 'command', BOOLEAN: 'Boolean' },
    ArgumentType: { STRING: 'string', NUMBER: 'number' }
  };
  // eslint-disable-next-line no-new-func
  new Function('Scratch', src)(Scratch);
  return captured;
}

let pass = 0, fail = 0;
const check = (name, got, want) => {
  if (got === want) { pass++; console.log(`  ok  ${name}: ${got}`); }
  else { fail++; console.error(`  FAIL ${name}: got ${got} want ${want}`); }
};
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(' ');
const notify = (inst, byte) => inst._onState({ target: { value: new DataView(new Uint8Array([byte]).buffer) } });

// Подключённый экземпляр с подставными характеристиками; пишет отправленные пакеты в sent.
function connected() {
  const inst = loadExtension();
  const sent = [];
  inst._connected = true;
  inst._char = {
    properties: { writeWithoutResponse: true },
    writeValueWithoutResponse(buf) { sent.push(hex(buf)); return Promise.resolve(); }
  };
  inst._stateChar = {}; // есть обратная связь busy/free -> блок ждёт free под сторожем
  return { inst, sent };
}

// Запускает блок и ловит задержку сторожевого setTimeout, который ставит _sendBlocking.
function watchdogDelay(run) {
  const real = global.setTimeout;
  const delays = [];
  global.setTimeout = (fn, ms, ...a) => { delays.push(ms); return real(fn, 0, ...a); };
  try { run(); } finally { global.setTimeout = real; }
  return delays[0];
}

async function testBudgets() {
  const cases = [
    ['drive f 100 mm', (i) => i.drive({ DIR: 'f', MM: 100 }), 35000],
    ['drive f 1000 mm', (i) => i.drive({ DIR: 'f', MM: 1000 }), 43333],
    ['drive b 10000 mm', (i) => i.drive({ DIR: 'b', MM: 10000 }), 343333],
    ['drive f 1e9 mm (clamped to 10000)', (i) => i.drive({ DIR: 'f', MM: 1e9 }), 343333],
    ['turn l 90', (i) => i.turn({ SIDE: 'l', DEG: 90 }), 35000],
    ['turn r 720', (i) => i.turn({ SIDE: 'r', DEG: 720 }), 46000],
    ['turn r 3600', (i) => i.turn({ SIDE: 'r', DEG: 3600 }), 190000],
    ['turn r 99999 (clamped to 5000)', (i) => i.turn({ SIDE: 'r', DEG: 99999 }), 260000],
    ['led (15 s as before)', (i) => i.led({ LEDSIDE: 'b', COLOR: 'r' }), 15000],
    ['sound (15 s as before)', (i) => i.playSound({ N: 5 }), 15000]
  ];
  for (const [name, run, want] of cases) {
    const { inst } = connected();
    // сторож ставится синхронно внутри _sendBlocking; сам таймер подменён на 0 мс,
    // чтобы обещание блока разрешилось и тест не висел
    check(name, watchdogDelay(() => run(inst)), want);
    inst.stop();
  }
}

async function testClampedPackets() {
  const { inst, sent } = connected();
  const p1 = inst.drive({ DIR: 'f', MM: 3000000000 }); // раньше уходило как u32 -> прошивка видела минус
  notify(inst, 0x01); notify(inst, 0x00); await p1;
  const p2 = inst.turn({ SIDE: 'l', DEG: -50 });       // знака нет: минус -> 0, как раньше
  notify(inst, 0x01); notify(inst, 0x00); await p2;
  await new Promise((r) => setTimeout(r, 10));
  check('drive 3e9 mm -> 10000 (0x2710)', sent[0], '02 66 00 00 00 10 27 00 00');
  check('turn -50 -> 0', sent[1], '02 6c 00 00 00 00 00 00 00');
}

async function testErrorPulse() {
  const { inst } = connected();
  const warns = [];
  const realWarn = console.warn;
  console.warn = (...a) => warns.push(a.join(' '));
  let done = false;
  const p = inst.drive({ DIR: 'f', MM: 500 }).then(() => { done = true; });
  notify(inst, 0x01);
  notify(inst, 0x02); // робот упёрся / таймаут: импульс ошибки
  await new Promise((r) => setTimeout(r, 10));
  // Прошивка шлёт 0x02, через ~50 мс обычный 0x00 (motor_ctrl.cpp). Блок кончается на 0x00.
  check('0x02 does not close the block', done, false);
  check('0x02 reported with a readable text', warns.length === 1 && /stopped before reaching the target/.test(warns[0]), true);
  check('robot still busy after 0x02', inst.isFree(), false);
  notify(inst, 0x00);
  await new Promise((r) => setTimeout(r, 10));
  console.warn = realWarn;
  check('FREE after 0x02 closes the block', done, true);
  check('robot free after that FREE', inst.isFree(), true);
  await p;
  // Следующий блок закрывается только своим FREE
  let next = false;
  const p2 = inst.led({ LEDSIDE: 'b', COLOR: 'g' }).then(() => { next = true; });
  notify(inst, 0x01);
  await new Promise((r) => setTimeout(r, 10));
  check('next block waits for its own FREE', next, false);
  notify(inst, 0x00);
  await p2;
  check('next block closes on its own FREE', next, true);
}

(async () => {
  await testBudgets();
  await testClampedPackets();
  await testErrorPulse();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
