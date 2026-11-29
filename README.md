# PrimaSTEM Blocks

**English** · [Русский](#русский)

A Scratch extension for **TurboWarp** and **PenguinMod** that controls the physical **PrimaSTEM** robot over **Web Bluetooth** — no app install, no Scratch Link. Same BLE protocol as the official panel [control.primastem.com](https://control.primastem.com).

## Features

- 🤖 Connect to a `ROBOT*` device straight from the browser
- 🚗 Drive forward / back by millimetres, turn left / right by degrees
- 💡 LED control (left / right / both; red / green / cyan)
- 🔊 Play a numbered sound stored on the robot (files start at `x005`)
- ⛔ Emergency stop
- ⏳ Blocking commands — the next block waits until the robot finishes the current one

## Blocks

| Block | What it does |
|---|---|
| connect robot | Open the device picker and connect over BLE |
| disconnect robot | Close the connection |
| drive forward / back by N mm | Drive a distance in millimetres |
| turn left / right by N° | Turn by an angle in degrees |
| set LED side, color | Set the LED color on the left / right / both diodes |
| play sound N | Play a numbered sound stored on the robot (blocking). Files start at `x005` (`x000`–`x004` don't exist) — see the [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md) |
| stop | Emergency stop (interrupts immediately) |
| robot free? | Boolean — is the robot idle? |
| robot connected? | Boolean — is it connected? |

> Block labels and the **PrimaSTEM Robot** category name follow the editor language. English is the default, with translations for 50+ languages (most of TurboWarp's locales); any locale without a translation falls back to English.

## Requirements

- **Chrome / Edge** on desktop, Android, or Chromebook (Web Bluetooth).
- **HTTPS or `localhost`** — Web Bluetooth needs a secure context.
- ⚠️ **iOS Safari is not supported** (no Web Bluetooth). On iPhone / iPad use the [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055) browser.

## Where it works

| Editor | Link | What to do |
|---|---|---|
| **PrimaSTEM Scratch** (our editor) | <https://scratch.primastem.com> | Nothing: the extension is built in and loads on its own. The editor is set up for the robot, without the sprite and animation categories. |
| TurboWarp | <https://turbowarp.org/editor> | Load the extension yourself: see [Quick start: TurboWarp](#quick-start-turbowarp). |
| PenguinMod | <https://studio.penguinmod.com/editor.html> | Load the extension yourself: see [Quick start: PenguinMod](#quick-start-penguinmod). |
| Official Scratch (scratch.mit.edu) | — | ❌ Not supported: it can't load custom extensions. |

In TurboWarp and PenguinMod the extension must run **without the sandbox**: Web Bluetooth is blocked inside the sandbox.

## Quick start: TurboWarp

1. Open <https://turbowarp.org/editor>.
2. Bottom-left → **Add Extension** → **Custom Extension**.
3. **File** tab → choose `primastem.js`.
4. Tick ✅ **Run extension without sandbox** (required — Web Bluetooth only works unsandboxed).
5. **Load**. The **PrimaSTEM Robot** category appears in the block palette.

## Quick start: PenguinMod

1. Open <https://studio.penguinmod.com/editor.html>.
2. Bottom-left, under the block categories → the blue **Add Extension** button. The **Choose an Extension** window opens.
3. In the left column, scroll down to **Actions** → **Load Custom Extension**.
4. **URL** tab → paste
   `https://raw.githubusercontent.com/primastem/primastem-blocks/main/primastem.js`
   (or use the **File** tab and choose `primastem.js`).
5. Tick ✅ **Run extension without sandbox**. PenguinMod shows a red warning about unsandboxed extensions; that is expected.
6. **Load**. The **PrimaSTEM Robot** category appears in the block palette.

## First script

Build a script (block labels shown in English here for clarity):

```
when green flag clicked
  connect robot          ← pick your ROBOT* device
  drive forward 200 mm
  turn right 90°
  set LED both green
```

## How it works

- **Unsandboxed extension.** TurboWarp and PenguinMod run unsandboxed extensions as a plain `<script>` in the main window, so `navigator.bluetooth` is available (Scratch's normal sandboxed extensions run in a Web Worker, where Web Bluetooth is blocked).
- **Blocking commands.** Drive / turn / LED return a Promise that resolves when the robot reports `free`, so the next block waits.
- **Serialized BLE writes.** Writes go through a queue so commands never overlap. They use write-**without**-response (no ACK round-trip — moves are paced by the busy/free notify, not by the write ACK), and each write has a timeout, so a dropped response can't stall the queue.

Protocol details: [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Development

```bash
npm test   # packet-encoder + send-queue self-tests
```

## License

[MIT](LICENSE) © 2026 PrimaSTEM

---

# Русский

[English](#primastem-blocks) · **Русский**

Расширение Scratch для **TurboWarp** и **PenguinMod**, которое управляет физическим роботом **PrimaSTEM** по **Web Bluetooth** — без установки приложений, без Scratch Link. Тот же BLE-протокол, что и у официальной панели [control.primastem.com](https://control.primastem.com).

## Возможности

- 🤖 Подключение к устройству `ROBOT*` прямо из браузера
- 🚗 Езда вперёд / назад в миллиметрах, поворот влево / вправо в градусах
- 💡 Управление LED (левый / правый / оба; красный / зелёный / голубой)
- 🔊 Проиграть звук по номеру из памяти робота (файлы с `x005`)
- ⛔ Аварийный стоп
- ⏳ Блокирующие команды — следующий блок ждёт, пока робот завершит текущий

## Блоки

| Блок | Что делает |
|---|---|
| подключить робота | Открыть выбор устройства и подключиться по BLE |
| отключить робота | Закрыть соединение |
| ехать вперёд / назад на N мм | Проехать расстояние в миллиметрах |
| повернуть влево / вправо на N° | Повернуть на угол в градусах |
| LED сторона, цвет | Цвет LED на левом / правом / обоих диодах |
| играть звук N | Проиграть звук по номеру из памяти робота (блокирующая). Файлы начинаются с `x005` (`x000`–`x004` нет) — см. [Audio Files Reference](https://docs.primastem.com/en/sounds_reference.md) |
| стоп | Аварийный стоп (прерывает мгновенно) |
| робот свободен? | Boolean — робот не занят? |
| робот подключён? | Boolean — подключён? |

> Подписи блоков и название категории **PrimaSTEM Robot** следуют языку редактора. По умолчанию английский, плюс переводы на 50+ языков (почти все локали TurboWarp); для языка без перевода — фолбэк на английский.

## Требования

- **Chrome / Edge** на desktop, Android или Chromebook (Web Bluetooth).
- **HTTPS или `localhost`** — Web Bluetooth требует защищённый контекст.
- ⚠️ **iOS Safari не поддерживается** (нет Web Bluetooth). На iPhone / iPad — браузер [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055).

## Где работает

| Редактор | Ссылка | Что сделать |
|---|---|---|
| **PrimaSTEM Scratch** (наш редактор) | <https://scratch.primastem.com> | Ничего: расширение встроено и загружается само. Редактор настроен под робота, без категорий для спрайтов и анимации. |
| TurboWarp | <https://turbowarp.org/editor> | Загрузить расширение самому: см. [Быстрый старт: TurboWarp](#быстрый-старт-turbowarp). |
| PenguinMod | <https://studio.penguinmod.com/editor.html> | Загрузить расширение самому: см. [Быстрый старт: PenguinMod](#быстрый-старт-penguinmod). |
| Официальный Scratch (scratch.mit.edu) | — | ❌ Не поддерживается: не умеет загружать сторонние расширения. |

В TurboWarp и PenguinMod расширение должно работать **без песочницы**: из песочницы Web Bluetooth недоступен.

## Быстрый старт: TurboWarp

1. Открыть <https://turbowarp.org/editor>.
2. Слева внизу → **Добавить расширение** → **Custom Extension**.
3. Вкладка **File** → выбрать `primastem.js`.
4. Поставить ✅ **Run extension without sandbox** (обязательно — Web Bluetooth работает только вне песочницы).
5. **Load**. Слева появится категория **PrimaSTEM Robot**.

## Быстрый старт: PenguinMod

1. Открыть <https://studio.penguinmod.com/editor.html>.
2. Слева внизу, под списком категорий блоков → синяя кнопка **Add Extension**. Откроется окно **Choose an Extension**.
3. В левой колонке прокрутить вниз до раздела **Actions** → **Load Custom Extension**.
4. Вкладка **URL** → вставить
   `https://raw.githubusercontent.com/primastem/primastem-blocks/main/primastem.js`
   (или вкладка **File** → выбрать `primastem.js`).
5. Поставить ✅ **Run extension without sandbox**. PenguinMod покажет красное предупреждение про режим без песочницы, так и должно быть.
6. **Load**. Слева появится категория **PrimaSTEM Robot**.

## Первый скрипт

Собрать скрипт:

```
когда зелёный флаг нажат
  подключить робота        ← выбрать своё устройство ROBOT*
  ехать вперёд на 200 мм
  повернуть вправо на 90°
  LED оба зелёный
```

## Как это работает

- **Unsandboxed-расширение.** TurboWarp и PenguinMod запускают unsandboxed-расширения как обычный `<script>` в главном окне, поэтому доступен `navigator.bluetooth` (обычные расширения Scratch работают в Web Worker, где Web Bluetooth заблокирован).
- **Блокирующие команды.** Ехать / повернуть / LED возвращают Promise, который резолвится по сигналу `free` от робота — следующий блок ждёт.
- **Сериализованные BLE-записи.** Записи идут через очередь, чтобы команды не накладывались. Используется write-**without**-response (без ожидания ACK — движения тактируются сигналом busy/free, а не подтверждением записи), и у каждой записи есть таймаут, чтобы потерянный ответ не подвесил очередь.

Детали протокола: [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Разработка

```bash
npm test   # самотесты энкодера пакетов и очереди отправки
```

## Лицензия

[MIT](LICENSE) © 2026 PrimaSTEM
