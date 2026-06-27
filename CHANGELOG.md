# Changelog · История версий

**English** · [Русский](#русский)

## [Unreleased]

- Block: **play sound N** — plays a numbered sound stored on the robot. Maps to command `0x04`, blocking (busy → free). Index clamped to 0–998; **default 5** (`x005` "Hi!" — the first file; `x000`–`x004` don't exist). Labels translated for fr / de / es / it / pt-br / ru (other locales fall back to English). See the [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md) for valid indices.

## [0.1.0] — 2026-06-27

First working version, verified on real hardware.

- Blocks: connect / disconnect, drive (mm), turn (°), LED (side + color), stop, `free?`, `connected?`.
- Web Bluetooth connection (`navigator.bluetooth`), no Scratch Link.
- Blocking commands sequenced via busy → free (state notify) with a 15 s watchdog.
- **Fix — GATT write race:** two BLE writes back-to-back caused `"GATT operation already in progress"`, dropping/reordering commands. Writes are now serialized through a queue (`_gattQueue`).
- Packet-encoder self-test (`npm test`).

---

# Русский

[English](#changelog--история-версий) · **Русский**

## [Unreleased]

- Блок: **играть звук N** — проигрывает звук по номеру из памяти робота. Команда `0x04`, блокирующая (busy → free). Индекс ограничен 0–998; **дефолт 5** (`x005` «Hi!» — первый файл; `x000`–`x004` не существуют). Подписи переведены на fr / de / es / it / pt-br / ru (остальные локали — фолбэк на английский). Допустимые индексы — в [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md).

## [0.1.0] — 2026-06-27

Первая рабочая версия, проверена на реальном железе.

- Блоки: подключить / отключить, ехать (мм), повернуть (°), LED (сторона + цвет), стоп, `свободен?`, `подключён?`.
- Подключение по Web Bluetooth (`navigator.bluetooth`), без Scratch Link.
- Блокирующие команды по очереди через busy → free (state notify) с watchdog 15 с.
- **Фикс — GATT write race:** два BLE-write подряд вызывали `"GATT operation already in progress"`, команды терялись/перемешивались. Записи сериализованы через очередь (`_gattQueue`).
- Самотест энкодера пакетов (`npm test`).
