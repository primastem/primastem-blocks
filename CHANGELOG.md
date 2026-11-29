# Changelog · История версий

**English** · [Русский](#русский)

## [Unreleased]

- **Works in PenguinMod.** Tested with a robot. README now has a "Where it works" table and step-by-step loading instructions for TurboWarp and PenguinMod.
- **Fix — state `0x02` no longer ends the block.** The robot sends `0x02` on its time limit or a stall, then a normal `0x00` FREE ~50 ms later. The block used to end on `0x02`, so for those 50 ms `robot free?` said yes and the late FREE could reach the next block. Now the block ends on the FREE; the watchdog still covers a lost FREE.
- **Fix — long moves released too early.** The 15 s watchdog let a block finish while the robot still drove (anything past ~700 mm / ~700°), so the next blocks ran on top of the move. The wait now follows the PrimaSTEM remote: drive max(35 s, 10 s + mm/30), turn max(35 s, 10 s + deg/20), at most 400 s; LED and sound keep 15 s. Distance is limited to 0–10000 mm and angle to 0–5000° (values above 2147483647 used to reach the robot as negative numbers and reverse the move); the packet is built as signed int32. State `0x02` (robot stopped before the target: time limit or obstacle) is reported with `console.warn`. Test `test/waitBudget.test.js`.
- **Fix — write-queue deadlock.** A lost write-response ACK (e.g. during a motor voltage sag) could leave a `writeValueWithResponse` pending forever, which deadlocked the serial send queue — the robot froze with no movement until a reconnect. Writes now prefer `writeValueWithoutResponse` (no ACK dependency; the busy/free notify paces moves) and each write has a 2 s timeout. Regression test `test/queue.test.js`.
- **i18n — ~58 languages.** Block labels and the **PrimaSTEM Robot** category name now follow the editor language (most TurboWarp locales); any locale without a translation falls back to English.
- Block: **play sound N** — plays a numbered sound stored on the robot. Command `0x04`, blocking (busy → free). Index clamped to 0–998; **default 5** (`x005` "Hi!" — the first file; `x000`–`x004` don't exist). See the [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md) for valid indices.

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

- **Работает в PenguinMod.** Проверено с роботом. В README добавлены таблица «Где работает» и пошаговые инструкции загрузки для TurboWarp и PenguinMod.
- **Фикс — состояние `0x02` больше не завершает блок.** Робот шлёт `0x02` по лимиту времени или застреванию, а через ~50 мс обычный `0x00` FREE. Раньше блок завершался на `0x02`: 50 мс блок «робот свободен?» отвечал «да», и поздний FREE мог попасть в следующий блок. Теперь блок завершается по FREE; если FREE потерялся, сработает сторож.
- **Фикс — длинный ход отпускался раньше времени.** Сторож 15 с завершал блок, пока робот ещё ехал (всё длиннее ~700 мм / ~700°), и следующие блоки шли поверх движения. Теперь ожидание как у пульта PrimaSTEM: ход max(35 с, 10 с + мм/30), поворот max(35 с, 10 с + град/20), не больше 400 с; LED и звук — 15 с, как раньше. Дистанция ограничена 0–10000 мм, угол 0–5000° (значения больше 2147483647 доходили до робота отрицательными и разворачивали ход); пакет собирается как int32 со знаком. Состояние `0x02` (робот остановился до цели: лимит времени или упор) выводится через `console.warn`. Тест `test/waitBudget.test.js`.
- **Фикс — дедлок очереди записей.** Потерянный write-response ACK (например, при просадке напряжения на моторах) мог оставить `writeValueWithResponse` навсегда неразрешённым, и серийная очередь отправки виснула — робот стоял без движения до реконнекта. Теперь записи предпочитают `writeValueWithoutResponse` (нет зависимости от ACK; движения тактирует notify busy/free), у каждой записи таймаут 2 с. Регресс-тест `test/queue.test.js`.
- **i18n — ~58 языков.** Подписи блоков и название категории **PrimaSTEM Robot** теперь следуют языку редактора (почти все локали TurboWarp); для языка без перевода — фолбэк на английский.
- Блок: **играть звук N** — проигрывает звук по номеру из памяти робота. Команда `0x04`, блокирующая (busy → free). Индекс ограничен 0–998; **дефолт 5** (`x005` «Hi!» — первый файл; `x000`–`x004` не существуют). Допустимые индексы — в [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md).

## [0.1.0] — 2026-06-27

Первая рабочая версия, проверена на реальном железе.

- Блоки: подключить / отключить, ехать (мм), повернуть (°), LED (сторона + цвет), стоп, `свободен?`, `подключён?`.
- Подключение по Web Bluetooth (`navigator.bluetooth`), без Scratch Link.
- Блокирующие команды по очереди через busy → free (state notify) с watchdog 15 с.
- **Фикс — GATT write race:** два BLE-write подряд вызывали `"GATT operation already in progress"`, команды терялись/перемешивались. Записи сериализованы через очередь (`_gattQueue`).
- Самотест энкодера пакетов (`npm test`).
