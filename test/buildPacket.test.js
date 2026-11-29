// Самотест энкодера пакетов PrimaSTEM. Запуск: node test/buildPacket.test.js
// Проверяет 9-байтную раскладку [type:u8][main:i32 LE][second:i32 LE] и маппинг команд.
// Копия buildPacket из primastem.js: прошивка читает main/second как int32 СО ЗНАКОМ.

const CMD = { log: 0x01, move: 0x02, led: 0x03, sound: 0x04, conf: 0x05, lvl: 0x06, name: 0xAA, break: 0xFF };
const code = (ch) => ch.charCodeAt(0);

function buildPacket(type, main, second) {
  const buf = new ArrayBuffer(9);
  const dv = new DataView(buf);
  dv.setUint8(0, type);
  dv.setInt32(1, main | 0, true);
  dv.setInt32(5, second | 0, true);
  return new Uint8Array(buf);
}

const hex = (u8) => Array.from(u8).map((b) => b.toString(16).padStart(2, '0')).join(' ');

let pass = 0, fail = 0;
function eq(name, got, want) {
  const g = hex(got), w = hex(want);
  if (g === w) { pass++; console.log(`  ok  ${name}: ${g}`); }
  else { fail++; console.error(`  FAIL ${name}: got [${g}] want [${w}]`); }
}

// ехать вперёд 100 мм: type=0x02, main='f'(0x66), second=100(0x64)
eq('drive forward 100mm',
  buildPacket(CMD.move, code('f'), 100),
  [0x02, 0x66, 0x00, 0x00, 0x00, 0x64, 0x00, 0x00, 0x00]);

// ехать назад 256 мм: second=256 -> 0x00 0x01 0x00 0x00 (LE)
eq('drive back 256mm',
  buildPacket(CMD.move, code('b'), 256),
  [0x02, 0x62, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00]);

// повернуть вправо 90°: main='r'(0x72), second=90(0x5a)
eq('turn right 90deg',
  buildPacket(CMD.move, code('r'), 90),
  [0x02, 0x72, 0x00, 0x00, 0x00, 0x5a, 0x00, 0x00, 0x00]);

// LED оба красный: type=0x03, main='b'(0x62), second='r'(0x72)
eq('led both red',
  buildPacket(CMD.led, code('b'), code('r')),
  [0x03, 0x62, 0x00, 0x00, 0x00, 0x72, 0x00, 0x00, 0x00]);

// LED левый голубой (прошивка: левый='r', голубой='b')
eq('led left cyan',
  buildPacket(CMD.led, code('r'), code('b')),
  [0x03, 0x72, 0x00, 0x00, 0x00, 0x62, 0x00, 0x00, 0x00]);

// звук 5: type=0x04, main=5 (числовой индекс), second=0
eq('sound 5',
  buildPacket(CMD.sound, 5, 0),
  [0x04, 0x05, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

// звук 998 (макс): main=998 -> 0xE6 0x03 0x00 0x00 (LE)
eq('sound 998',
  buildPacket(CMD.sound, 998, 0),
  [0x04, 0xe6, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

// стоп: type=0xFF, 0, 0
eq('stop',
  buildPacket(CMD.break, 0, 0),
  [0xff, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

// повернуть вправо 5000° (максимум): second=5000 -> 0x88 0x13 0x00 0x00 (LE)
eq('turn right 5000deg',
  buildPacket(CMD.move, code('r'), 5000),
  [0x02, 0x72, 0x00, 0x00, 0x00, 0x88, 0x13, 0x00, 0x00]);

// int32: байты прежнего u32 сохраняются (0xFFFFFFFF = -1 -> ff ff ff ff)
eq('u32 max == int32 -1 bytes',
  buildPacket(CMD.move, code('f'), 4294967295),
  [0x02, 0x66, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0xff]);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
