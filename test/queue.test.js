// Регресс-тест очереди BLE-отправок PrimaSTEM. Запуск: node test/queue.test.js
// Баг: один зависший GATT-write (потерянный write-response ACK) навсегда дедлочил
// серийную _gattQueue — каждая следующая команда ждала неразрешённый промис, робот
// «висел без движения» до реконнекта. Фикс: write-without-response + таймаут на write.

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
const ok = (name) => { pass++; console.log(`  ok  ${name}`); };
const bad = (name, msg) => { fail++; console.error(`  FAIL ${name}: ${msg}`); };

async function testHungWriteDoesNotDeadlockQueue() {
  const inst = loadExtension();
  let attempts = 0;
  const char = {
    properties: { writeWithoutResponse: true },
    writeValueWithoutResponse() {
      attempts++;
      if (attempts === 3) return new Promise(() => {}); // потерянный ACK — никогда не разрешается
      return Promise.resolve();
    }
  };
  inst._connected = true;
  inst._char = char;
  inst._stateChar = null;

  await inst.led({ LEDSIDE: 'b', COLOR: 'r' }); // #1
  await inst.led({ LEDSIDE: 'b', COLOR: 'g' }); // #2
  inst.led({ LEDSIDE: 'b', COLOR: 'r' });       // #3 зависает
  inst._sendNow(0x03, 0x62, 0x72);              // #4 — должен отправиться после таймаута #3

  await new Promise((r) => setTimeout(r, 2600)); // > WRITE_TIMEOUT_MS (2000)
  if (attempts >= 4) ok('hung write does not deadlock the queue (recovers via timeout)');
  else bad('hung write deadlock', `queue stuck: only ${attempts} writes attempted (expected >=4)`);
}

async function testWritesSerialize() {
  const inst = loadExtension();
  const order = [];
  let inFlight = 0, overlap = false;
  const char = {
    properties: { writeWithoutResponse: true },
    writeValueWithoutResponse(buf) {
      if (inFlight > 0) overlap = true;
      inFlight++;
      order.push(new Uint8Array(buf)[0]);
      return new Promise((res) => setTimeout(() => { inFlight--; res(); }, 5));
    }
  };
  inst._connected = true;
  inst._char = char;
  inst._stateChar = null;

  await Promise.all([
    inst.led({ LEDSIDE: 'b', COLOR: 'r' }),
    inst.led({ LEDSIDE: 'b', COLOR: 'g' }),
    inst.playSound({ N: 5 })
  ]);
  if (!overlap && order.length === 3) ok('writes are serialized (no overlap)');
  else bad('serialize', `overlap=${overlap} order=${JSON.stringify(order)}`);
}

(async () => {
  await testHungWriteDoesNotDeadlockQueue();
  await testWritesSerialize();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
