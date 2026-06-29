# Robot BLE Protocol · Протокол робота (BLE)

**English** · [Русский](#русский)

Source of truth: `index.html` from [primastem/control](https://github.com/primastem/control) (`control.primastem.com`). Mirrored here 1:1.

## BLE

| | UUID |
|---|---|
| Service | `bd9e1632-0100-4d63-ad5f-27f115379843` |
| Command (write) | `bd9e1632-0101-4d63-ad5f-27f115379843` |
| State (notify) | `bd9e1632-0102-4d63-ad5f-27f115379843` |

- Device filter: `namePrefix: 'ROBOT'`, `optionalServices: [SERVICE]`.
- Write: `writeValueWithoutResponse` when the characteristic supports it (no ACK round-trip), else `writeValueWithResponse`, else `writeValue`.
- **State notify** — 1 byte: `0x01` = BUSY, `0x00` = FREE.

## Packet format

9 bytes, little-endian: `[type:u8][main:u32][second:u32]`

```js
const CMD = { log:0x01, move:0x02, led:0x03, sound:0x04, conf:0x05, lvl:0x06, name:0xAA, break:0xFF };
function buildPacket(type, main, second) {
  const dv = new DataView(new ArrayBuffer(9));
  dv.setUint8(0, type);
  dv.setUint32(1, main >>> 0, true);
  dv.setUint32(5, second >>> 0, true);
  return dv.buffer;
}
```

## Commands

| Command | type | main | second | Blocking |
|---|---|---|---|---|
| move | `0x02` | direction ASCII | distance / angle | yes |
| led | `0x03` | diode ASCII | color ASCII | yes |
| break (stop) | `0xFF` | 0 | 0 | no |
| sound | `0x04` | index 0..998 | 0 | yes |
| conf | `0x05` | — | — | (backlog) |

### move (`0x02`)
- main = direction ASCII: `'f'` forward, `'b'` back, `'l'` turn left, `'r'` turn right.
- second = distance in mm (f/b) or angle in degrees (l/r).
- Example: forward 100 mm → `02 66 00 00 00 64 00 00 00`.

### led (`0x03`)
- main = diode ASCII. **WARNING — firmware mapping is swapped:** left = `'r'`, right = `'l'`, both = `'b'`.
- second = color ASCII: `'r'` red, `'g'` green, `'b'` cyan.
- Example: both red → `03 62 00 00 00 72 00 00 00`.

### sound (`0x04`)
- main = numeric sound index `0..998` (u32, **not** ASCII). Firmware plays `/spiffs/x%03d.mp3`; `main >= 999` is rejected.
- second = 0.
- Blocking — sends BUSY on start, FREE when the clip finishes.
- **Not every index has a file.** Audio files start at `x005`; `x000`–`x004` do not exist. A missing file plays nothing (still BUSY→FREE). Full list: [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md).
- Example: sound 5 → `04 05 00 00 00 00 00 00 00`.

### break (`0xFF`)
- `FF 00 00 00 00 00 00 00 00`. Interrupts the current operation, does not wait.

## Blocking semantics

`move` / `led` are blocking: the robot sends BUSY (0x01) on start, FREE (0x00) on completion. The next command waits for the FREE that follows the command's **own** BUSY (the `sawBusy` gate, so it doesn't resolve on a stale FREE). A ~15 s watchdog covers a lost notify.

## Pitfalls (important)

1. **GATT write race:** two writes back-to-back without awaiting the first → `"GATT operation already in progress"`, commands lost / reordered. Fix: a serial write queue (`_gattQueue`).
2. **Write-queue deadlock — don't depend on the write ACK:** if the queue awaits `writeValueWithResponse` and a write-response ACK is lost (e.g. during a motor voltage sag), that write never settles and the **whole queue deadlocks forever** — the robot freezes with no movement until a reconnect resets `_gattQueue`. Fix: prefer `writeValueWithoutResponse` (no ACK dependency; the busy/free notify paces moves) and bound every write with a timeout so a stuck write can't block the queue.
3. **Single BLE connection:** the ESP32 holds one connection — you cannot run control.primastem.com and Scratch at the same time.
4. **Swapped LED diode mapping** — left = `'r'`, right = `'l'`, both = `'b'` (see above).

---

# Русский

[English](#robot-ble-protocol--протокол-робота-ble) · **Русский**

Источник истины — `index.html` из [primastem/control](https://github.com/primastem/control) (`control.primastem.com`). Здесь зафиксирован 1:1.

## BLE

| | UUID |
|---|---|
| Service | `bd9e1632-0100-4d63-ad5f-27f115379843` |
| Command (write) | `bd9e1632-0101-4d63-ad5f-27f115379843` |
| State (notify) | `bd9e1632-0102-4d63-ad5f-27f115379843` |

- Фильтр устройства: `namePrefix: 'ROBOT'`, `optionalServices: [SERVICE]`.
- Запись: `writeValueWithoutResponse`, если характеристика поддерживает (без ожидания ACK), иначе `writeValueWithResponse`, иначе `writeValue`.
- **State notify** — 1 байт: `0x01` = BUSY, `0x00` = FREE.

## Формат пакета

9 байт, little-endian: `[type:u8][main:u32][second:u32]`

```js
const CMD = { log:0x01, move:0x02, led:0x03, sound:0x04, conf:0x05, lvl:0x06, name:0xAA, break:0xFF };
function buildPacket(type, main, second) {
  const dv = new DataView(new ArrayBuffer(9));
  dv.setUint8(0, type);
  dv.setUint32(1, main >>> 0, true);
  dv.setUint32(5, second >>> 0, true);
  return dv.buffer;
}
```

## Команды

| Команда | type | main | second | Блокирующая |
|---|---|---|---|---|
| move | `0x02` | направление ASCII | дистанция / угол | да |
| led | `0x03` | диод ASCII | цвет ASCII | да |
| break (стоп) | `0xFF` | 0 | 0 | нет |
| sound | `0x04` | индекс 0..998 | 0 | да |
| conf | `0x05` | — | — | (backlog) |

### move (`0x02`)
- main = направление ASCII: `'f'` вперёд, `'b'` назад, `'l'` поворот влево, `'r'` поворот вправо.
- second = дистанция в мм (f/b) или угол в ° (l/r).
- Пример: вперёд 100 мм → `02 66 00 00 00 64 00 00 00`.

### led (`0x03`)
- main = диод ASCII. **ВНИМАНИЕ — маппинг прошивки вывернут:** левый = `'r'`, правый = `'l'`, оба = `'b'`.
- second = цвет ASCII: `'r'` красный, `'g'` зелёный, `'b'` голубой.
- Пример: оба красный → `03 62 00 00 00 72 00 00 00`.

### sound (`0x04`)
- main = числовой индекс звука `0..998` (u32, **не** ASCII). Прошивка играет `/spiffs/x%03d.mp3`; `main >= 999` отклоняется.
- second = 0.
- Блокирующая — BUSY при старте, FREE по завершении клипа.
- **Файл есть не у каждого индекса.** Аудиофайлы начинаются с `x005`; `x000`–`x004` не существуют. Отсутствующий файл ничего не играет (BUSY→FREE всё равно). Полный список: [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md).
- Пример: звук 5 → `04 05 00 00 00 00 00 00 00`.

### break (`0xFF`)
- `FF 00 00 00 00 00 00 00 00`. Прерывает текущую операцию, не ждёт.

## Блокирующая семантика

`move` / `led` — блокирующие: робот шлёт BUSY (0x01) при старте, FREE (0x00) по завершении. Следующая команда ждёт FREE, который следует за **собственным** BUSY команды (гейт `sawBusy`, чтобы не резолвиться на устаревший FREE). Watchdog ~15 с — страховка при потере notify.

## Подводные камни (важно)

1. **GATT write race:** два write подряд без ожидания первого → `"GATT operation already in progress"`, команды теряются/перемешиваются. Фикс — серийная очередь записей (`_gattQueue`).
2. **Дедлок очереди записей — не зависеть от ACK записи:** если очередь ждёт `writeValueWithResponse`, а write-response ACK теряется (например, при просадке напряжения на моторах), такой write никогда не разрешается, и **вся очередь виснет навсегда** — робот стоит без движения до реконнекта, который сбрасывает `_gattQueue`. Фикс: предпочитать `writeValueWithoutResponse` (нет зависимости от ACK; движения тактирует notify busy/free) и ограничивать каждый write таймаутом, чтобы зависший write не блокировал очередь.
3. **Одно BLE-соединение:** ESP32 держит одно подключение — нельзя одновременно control.primastem.com и Scratch.
4. **Маппинг LED-диодов вывернут** — левый = `'r'`, правый = `'l'`, оба = `'b'` (см. выше).
