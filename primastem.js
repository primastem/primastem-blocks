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
      'primastem.sound': 'jouer le son [N]',
      'primastem.free': 'robot libre ?', 'primastem.connected': 'robot connecté ?',
      'primastem.forward': 'en avant', 'primastem.back': 'en arrière',
      'primastem.left': 'à gauche', 'primastem.right': 'à droite',
      'primastem.ledLeft': 'gauche', 'primastem.ledRight': 'droite', 'primastem.both': 'les deux',
      'primastem.red': 'rouge', 'primastem.green': 'vert', 'primastem.cyan': 'cyan'
    },
    de: {
      'primastem.category': 'PrimaSTEM Roboter',
      'primastem.connect': 'Roboter verbinden', 'primastem.disconnect': 'Roboter trennen',
      'primastem.drive': 'fahre [DIR] um [MM] mm', 'primastem.turn': 'drehe [SIDE] um [DEG] Grad',
      'primastem.led': 'LED [LEDSIDE] Farbe [COLOR]', 'primastem.stop': 'stopp',
      'primastem.sound': 'Ton [N] abspielen',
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
      'primastem.sound': 'reproducir sonido [N]',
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
      'primastem.sound': 'riproduci suono [N]',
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
      'primastem.sound': 'tocar som [N]',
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
      'primastem.category': 'PrimaSTEM Робот',
      'primastem.connect': 'подключить робота', 'primastem.disconnect': 'отключить робота',
      'primastem.drive': 'ехать [DIR] на [MM] мм', 'primastem.turn': 'повернуть [SIDE] на [DEG] °',
      'primastem.led': 'LED [LEDSIDE] цвет [COLOR]', 'primastem.stop': 'стоп',
      'primastem.sound': 'играть звук [N]',
      'primastem.free': 'робот свободен?', 'primastem.connected': 'робот подключён?',
      'primastem.forward': 'вперёд', 'primastem.back': 'назад',
      'primastem.left': 'влево', 'primastem.right': 'вправо',
      'primastem.ledLeft': 'левый', 'primastem.ledRight': 'правый', 'primastem.both': 'оба',
      'primastem.red': 'красный', 'primastem.green': 'зелёный', 'primastem.cyan': 'голубой'
    },
    uk: {
      'primastem.category': 'PrimaSTEM Робот',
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
      'primastem.category': 'PrimaSTEM ロボット',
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
      'primastem.category': 'PrimaSTEM 로봇',
      'primastem.connect': '로봇 연결', 'primastem.disconnect': '로봇 연결 해제',
      'primastem.drive': '[DIR]으로 [MM] mm 이동', 'primastem.turn': '[SIDE]으로 [DEG]도 회전',
      'primastem.led': 'LED [LEDSIDE] 색 [COLOR]', 'primastem.stop': '정지',
      'primastem.free': '로봇 대기 중?', 'primastem.connected': '로봇 연결됨?',
      'primastem.forward': '앞', 'primastem.back': '뒤',
      'primastem.left': '왼쪽', 'primastem.right': '오른쪽',
      'primastem.ledLeft': '왼쪽', 'primastem.ledRight': '오른쪽', 'primastem.both': '둘 다',
      'primastem.red': '빨강', 'primastem.green': '초록', 'primastem.cyan': '청록'
    },
    da: {
      'primastem.connect': 'forbind robot', 'primastem.disconnect': 'afbryd robot',
      'primastem.drive': 'kør [DIR] [MM] mm', 'primastem.turn': 'drej [SIDE] [DEG] grader',
      'primastem.led': 'LED [LEDSIDE] farve [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot ledig?', 'primastem.connected': 'robot forbundet?',
      'primastem.forward': 'fremad', 'primastem.back': 'tilbage',
      'primastem.left': 'venstre', 'primastem.right': 'højre',
      'primastem.ledLeft': 'venstre', 'primastem.ledRight': 'højre', 'primastem.both': 'begge',
      'primastem.red': 'rød', 'primastem.green': 'grøn', 'primastem.cyan': 'cyan'
    },
    nb: {
      'primastem.connect': 'koble til robot', 'primastem.disconnect': 'koble fra robot',
      'primastem.drive': 'kjør [DIR] [MM] mm', 'primastem.turn': 'snu [SIDE] [DEG] grader',
      'primastem.led': 'LED [LEDSIDE] farge [COLOR]', 'primastem.stop': 'stopp',
      'primastem.free': 'robot ledig?', 'primastem.connected': 'robot tilkoblet?',
      'primastem.forward': 'forover', 'primastem.back': 'bakover',
      'primastem.left': 'venstre', 'primastem.right': 'høyre',
      'primastem.ledLeft': 'venstre', 'primastem.ledRight': 'høyre', 'primastem.both': 'begge',
      'primastem.red': 'rød', 'primastem.green': 'grønn', 'primastem.cyan': 'cyan'
    },
    nn: {
      'primastem.connect': 'kople til robot', 'primastem.disconnect': 'kople frå robot',
      'primastem.drive': 'køyr [DIR] [MM] mm', 'primastem.turn': 'snu [SIDE] [DEG] gradar',
      'primastem.led': 'LED [LEDSIDE] farge [COLOR]', 'primastem.stop': 'stopp',
      'primastem.free': 'robot ledig?', 'primastem.connected': 'robot tilkopla?',
      'primastem.forward': 'framover', 'primastem.back': 'bakover',
      'primastem.left': 'venstre', 'primastem.right': 'høgre',
      'primastem.ledLeft': 'venstre', 'primastem.ledRight': 'høgre', 'primastem.both': 'begge',
      'primastem.red': 'raud', 'primastem.green': 'grøn', 'primastem.cyan': 'cyan'
    },
    fi: {
      'primastem.category': 'PrimaSTEM Robotti',
      'primastem.connect': 'yhdistä robotti', 'primastem.disconnect': 'katkaise robotti',
      'primastem.drive': 'aja [DIR] [MM] mm', 'primastem.turn': 'käänny [SIDE] [DEG] astetta',
      'primastem.led': 'LED [LEDSIDE] väri [COLOR]', 'primastem.stop': 'pysäytä',
      'primastem.free': 'robotti vapaa?', 'primastem.connected': 'robotti yhdistetty?',
      'primastem.forward': 'eteenpäin', 'primastem.back': 'taaksepäin',
      'primastem.left': 'vasemmalle', 'primastem.right': 'oikealle',
      'primastem.ledLeft': 'vasen', 'primastem.ledRight': 'oikea', 'primastem.both': 'molemmat',
      'primastem.red': 'punainen', 'primastem.green': 'vihreä', 'primastem.cyan': 'syaani'
    },
    is: {
      'primastem.connect': 'tengja vélmenni', 'primastem.disconnect': 'aftengja vélmenni',
      'primastem.drive': 'aka [DIR] [MM] mm', 'primastem.turn': 'snúa [SIDE] [DEG] gráður',
      'primastem.led': 'LED [LEDSIDE] litur [COLOR]', 'primastem.stop': 'stopp',
      'primastem.free': 'vélmenni laust?', 'primastem.connected': 'vélmenni tengt?',
      'primastem.forward': 'áfram', 'primastem.back': 'aftur á bak',
      'primastem.left': 'til vinstri', 'primastem.right': 'til hægri',
      'primastem.ledLeft': 'vinstri', 'primastem.ledRight': 'hægri', 'primastem.both': 'bæði',
      'primastem.red': 'rauður', 'primastem.green': 'grænn', 'primastem.cyan': 'blágrænn'
    },
    ro: {
      'primastem.connect': 'conectează robotul', 'primastem.disconnect': 'deconectează robotul',
      'primastem.drive': 'mergi [DIR] [MM] mm', 'primastem.turn': 'rotește [SIDE] [DEG] grade',
      'primastem.led': 'LED [LEDSIDE] culoare [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot liber?', 'primastem.connected': 'robot conectat?',
      'primastem.forward': 'înainte', 'primastem.back': 'înapoi',
      'primastem.left': 'la stânga', 'primastem.right': 'la dreapta',
      'primastem.ledLeft': 'stânga', 'primastem.ledRight': 'dreapta', 'primastem.both': 'ambele',
      'primastem.red': 'roșu', 'primastem.green': 'verde', 'primastem.cyan': 'cyan'
    },
    sk: {
      'primastem.connect': 'pripojiť robota', 'primastem.disconnect': 'odpojiť robota',
      'primastem.drive': 'choď [DIR] o [MM] mm', 'primastem.turn': 'otoč [SIDE] o [DEG] stupňov',
      'primastem.led': 'LED [LEDSIDE] farba [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot voľný?', 'primastem.connected': 'robot pripojený?',
      'primastem.forward': 'dopredu', 'primastem.back': 'dozadu',
      'primastem.left': 'doľava', 'primastem.right': 'doprava',
      'primastem.ledLeft': 'ľavá', 'primastem.ledRight': 'pravá', 'primastem.both': 'obe',
      'primastem.red': 'červená', 'primastem.green': 'zelená', 'primastem.cyan': 'azúrová'
    },
    sl: {
      'primastem.connect': 'poveži robota', 'primastem.disconnect': 'prekini robota',
      'primastem.drive': 'vozi [DIR] [MM] mm', 'primastem.turn': 'zavij [SIDE] [DEG] stopinj',
      'primastem.led': 'LED [LEDSIDE] barva [COLOR]', 'primastem.stop': 'ustavi',
      'primastem.free': 'robot prost?', 'primastem.connected': 'robot povezan?',
      'primastem.forward': 'naprej', 'primastem.back': 'nazaj',
      'primastem.left': 'levo', 'primastem.right': 'desno',
      'primastem.ledLeft': 'levo', 'primastem.ledRight': 'desno', 'primastem.both': 'oba',
      'primastem.red': 'rdeča', 'primastem.green': 'zelena', 'primastem.cyan': 'cijan'
    },
    hr: {
      'primastem.connect': 'poveži robota', 'primastem.disconnect': 'odspoji robota',
      'primastem.drive': 'vozi [DIR] [MM] mm', 'primastem.turn': 'okreni [SIDE] [DEG] stupnjeva',
      'primastem.led': 'LED [LEDSIDE] boja [COLOR]', 'primastem.stop': 'zaustavi',
      'primastem.free': 'robot slobodan?', 'primastem.connected': 'robot povezan?',
      'primastem.forward': 'naprijed', 'primastem.back': 'natrag',
      'primastem.left': 'lijevo', 'primastem.right': 'desno',
      'primastem.ledLeft': 'lijevo', 'primastem.ledRight': 'desno', 'primastem.both': 'oba',
      'primastem.red': 'crvena', 'primastem.green': 'zelena', 'primastem.cyan': 'tirkizna'
    },
    sr: {
      'primastem.category': 'PrimaSTEM Робот',
      'primastem.connect': 'повежи робота', 'primastem.disconnect': 'прекини робота',
      'primastem.drive': 'вози [DIR] [MM] mm', 'primastem.turn': 'окрени [SIDE] [DEG] степени',
      'primastem.led': 'LED [LEDSIDE] боја [COLOR]', 'primastem.stop': 'заустави',
      'primastem.free': 'робот слободан?', 'primastem.connected': 'робот повезан?',
      'primastem.forward': 'напред', 'primastem.back': 'назад',
      'primastem.left': 'лево', 'primastem.right': 'десно',
      'primastem.ledLeft': 'лево', 'primastem.ledRight': 'десно', 'primastem.both': 'оба',
      'primastem.red': 'црвена', 'primastem.green': 'зелена', 'primastem.cyan': 'тиркизна'
    },
    bg: {
      'primastem.category': 'PrimaSTEM Робот',
      'primastem.connect': 'свържи робота', 'primastem.disconnect': 'прекъсни робота',
      'primastem.drive': 'движи се [DIR] [MM] мм', 'primastem.turn': 'завий [SIDE] [DEG] градуса',
      'primastem.led': 'LED [LEDSIDE] цвят [COLOR]', 'primastem.stop': 'спри',
      'primastem.free': 'роботът свободен ли е?', 'primastem.connected': 'роботът свързан ли е?',
      'primastem.forward': 'напред', 'primastem.back': 'назад',
      'primastem.left': 'наляво', 'primastem.right': 'надясно',
      'primastem.ledLeft': 'ляв', 'primastem.ledRight': 'десен', 'primastem.both': 'двата',
      'primastem.red': 'червен', 'primastem.green': 'зелен', 'primastem.cyan': 'циан'
    },
    be: {
      'primastem.category': 'PrimaSTEM Робат',
      'primastem.connect': 'падключыць робата', 'primastem.disconnect': 'адключыць робата',
      'primastem.drive': 'ехаць [DIR] на [MM] мм', 'primastem.turn': 'павярнуць [SIDE] на [DEG]°',
      'primastem.led': 'LED [LEDSIDE] колер [COLOR]', 'primastem.stop': 'стоп',
      'primastem.free': 'робат вольны?', 'primastem.connected': 'робат падключаны?',
      'primastem.forward': 'наперад', 'primastem.back': 'назад',
      'primastem.left': 'улева', 'primastem.right': 'управа',
      'primastem.ledLeft': 'левы', 'primastem.ledRight': 'правы', 'primastem.both': 'абодва',
      'primastem.red': 'чырвоны', 'primastem.green': 'зялёны', 'primastem.cyan': 'блакітны'
    },
    el: {
      'primastem.category': 'PrimaSTEM Ρομπότ',
      'primastem.connect': 'σύνδεση ρομπότ', 'primastem.disconnect': 'αποσύνδεση ρομπότ',
      'primastem.drive': 'κίνηση [DIR] [MM] mm', 'primastem.turn': 'στρίψε [SIDE] [DEG] μοίρες',
      'primastem.led': 'LED [LEDSIDE] χρώμα [COLOR]', 'primastem.stop': 'στοπ',
      'primastem.free': 'ρομπότ ελεύθερο;', 'primastem.connected': 'ρομπότ συνδεδεμένο;',
      'primastem.forward': 'εμπρός', 'primastem.back': 'πίσω',
      'primastem.left': 'αριστερά', 'primastem.right': 'δεξιά',
      'primastem.ledLeft': 'αριστερό', 'primastem.ledRight': 'δεξί', 'primastem.both': 'και τα δύο',
      'primastem.red': 'κόκκινο', 'primastem.green': 'πράσινο', 'primastem.cyan': 'κυανό'
    },
    et: {
      'primastem.connect': 'ühenda robot', 'primastem.disconnect': 'ühenda robot lahti',
      'primastem.drive': 'sõida [DIR] [MM] mm', 'primastem.turn': 'pööra [SIDE] [DEG] kraadi',
      'primastem.led': 'LED [LEDSIDE] värv [COLOR]', 'primastem.stop': 'peatu',
      'primastem.free': 'robot vaba?', 'primastem.connected': 'robot ühendatud?',
      'primastem.forward': 'edasi', 'primastem.back': 'tagasi',
      'primastem.left': 'vasakule', 'primastem.right': 'paremale',
      'primastem.ledLeft': 'vasak', 'primastem.ledRight': 'parem', 'primastem.both': 'mõlemad',
      'primastem.red': 'punane', 'primastem.green': 'roheline', 'primastem.cyan': 'tsüaan'
    },
    lv: {
      'primastem.category': 'PrimaSTEM Robots',
      'primastem.connect': 'savienot robotu', 'primastem.disconnect': 'atvienot robotu',
      'primastem.drive': 'brauc [DIR] [MM] mm', 'primastem.turn': 'pagriezies [SIDE] [DEG] grādus',
      'primastem.led': 'LED [LEDSIDE] krāsa [COLOR]', 'primastem.stop': 'apstāties',
      'primastem.free': 'robots brīvs?', 'primastem.connected': 'robots savienots?',
      'primastem.forward': 'uz priekšu', 'primastem.back': 'atpakaļ',
      'primastem.left': 'pa kreisi', 'primastem.right': 'pa labi',
      'primastem.ledLeft': 'kreisais', 'primastem.ledRight': 'labais', 'primastem.both': 'abi',
      'primastem.red': 'sarkans', 'primastem.green': 'zaļš', 'primastem.cyan': 'ciāns'
    },
    lt: {
      'primastem.category': 'PrimaSTEM Robotas',
      'primastem.connect': 'prijungti robotą', 'primastem.disconnect': 'atjungti robotą',
      'primastem.drive': 'važiuoti [DIR] [MM] mm', 'primastem.turn': 'pasukti [SIDE] [DEG] laipsnių',
      'primastem.led': 'LED [LEDSIDE] spalva [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robotas laisvas?', 'primastem.connected': 'robotas prijungtas?',
      'primastem.forward': 'pirmyn', 'primastem.back': 'atgal',
      'primastem.left': 'kairėn', 'primastem.right': 'dešinėn',
      'primastem.ledLeft': 'kairys', 'primastem.ledRight': 'dešinys', 'primastem.both': 'abu',
      'primastem.red': 'raudona', 'primastem.green': 'žalia', 'primastem.cyan': 'žydra'
    },
    hu: {
      'primastem.connect': 'robot csatlakoztatása', 'primastem.disconnect': 'robot leválasztása',
      'primastem.drive': 'menj [DIR] [MM] mm-t', 'primastem.turn': 'fordulj [SIDE] [DEG] fokot',
      'primastem.led': 'LED [LEDSIDE] szín [COLOR]', 'primastem.stop': 'állj',
      'primastem.free': 'robot szabad?', 'primastem.connected': 'robot csatlakoztatva?',
      'primastem.forward': 'előre', 'primastem.back': 'hátra',
      'primastem.left': 'balra', 'primastem.right': 'jobbra',
      'primastem.ledLeft': 'bal', 'primastem.ledRight': 'jobb', 'primastem.both': 'mindkettő',
      'primastem.red': 'piros', 'primastem.green': 'zöld', 'primastem.cyan': 'ciánkék'
    },
    ca: {
      'primastem.connect': 'connecta el robot', 'primastem.disconnect': 'desconnecta el robot',
      'primastem.drive': 'mou [DIR] [MM] mm', 'primastem.turn': 'gira [SIDE] [DEG] graus',
      'primastem.led': 'LED [LEDSIDE] color [COLOR]', 'primastem.stop': 'atura',
      'primastem.free': 'robot lliure?', 'primastem.connected': 'robot connectat?',
      'primastem.forward': 'endavant', 'primastem.back': 'enrere',
      'primastem.left': 'a l’esquerra', 'primastem.right': 'a la dreta',
      'primastem.ledLeft': 'esquerre', 'primastem.ledRight': 'dret', 'primastem.both': 'tots dos',
      'primastem.red': 'vermell', 'primastem.green': 'verd', 'primastem.cyan': 'cian'
    },
    gl: {
      'primastem.connect': 'conectar o robot', 'primastem.disconnect': 'desconectar o robot',
      'primastem.drive': 'mover [DIR] [MM] mm', 'primastem.turn': 'xirar [SIDE] [DEG] graos',
      'primastem.led': 'LED [LEDSIDE] cor [COLOR]', 'primastem.stop': 'parar',
      'primastem.free': 'robot libre?', 'primastem.connected': 'robot conectado?',
      'primastem.forward': 'adiante', 'primastem.back': 'atrás',
      'primastem.left': 'á esquerda', 'primastem.right': 'á dereita',
      'primastem.ledLeft': 'esquerdo', 'primastem.ledRight': 'dereito', 'primastem.both': 'ambos',
      'primastem.red': 'vermello', 'primastem.green': 'verde', 'primastem.cyan': 'cian'
    },
    eu: {
      'primastem.connect': 'konektatu robota', 'primastem.disconnect': 'deskonektatu robota',
      'primastem.drive': 'mugitu [DIR] [MM] mm', 'primastem.turn': 'biratu [SIDE] [DEG] gradu',
      'primastem.led': 'LED [LEDSIDE] kolorea [COLOR]', 'primastem.stop': 'gelditu',
      'primastem.free': 'robota libre?', 'primastem.connected': 'robota konektatuta?',
      'primastem.forward': 'aurrera', 'primastem.back': 'atzera',
      'primastem.left': 'ezkerrera', 'primastem.right': 'eskuinera',
      'primastem.ledLeft': 'ezkerra', 'primastem.ledRight': 'eskuina', 'primastem.both': 'biak',
      'primastem.red': 'gorria', 'primastem.green': 'berdea', 'primastem.cyan': 'ziana'
    },
    'es-419': {
      'primastem.connect': 'conectar el robot', 'primastem.disconnect': 'desconectar el robot',
      'primastem.drive': 'mover [DIR] [MM] mm', 'primastem.turn': 'girar [SIDE] [DEG] grados',
      'primastem.led': 'LED [LEDSIDE] color [COLOR]', 'primastem.stop': 'parar',
      'primastem.sound': 'reproducir sonido [N]',
      'primastem.free': '¿robot libre?', 'primastem.connected': '¿robot conectado?',
      'primastem.forward': 'adelante', 'primastem.back': 'atrás',
      'primastem.left': 'a la izquierda', 'primastem.right': 'a la derecha',
      'primastem.ledLeft': 'izquierdo', 'primastem.ledRight': 'derecho', 'primastem.both': 'ambos',
      'primastem.red': 'rojo', 'primastem.green': 'verde', 'primastem.cyan': 'cian'
    },
    pt: {
      'primastem.category': 'PrimaSTEM Robô',
      'primastem.connect': 'ligar o robô', 'primastem.disconnect': 'desligar o robô',
      'primastem.drive': 'andar [DIR] [MM] mm', 'primastem.turn': 'virar [SIDE] [DEG] graus',
      'primastem.led': 'LED [LEDSIDE] cor [COLOR]', 'primastem.stop': 'parar',
      'primastem.free': 'robô livre?', 'primastem.connected': 'robô ligado?',
      'primastem.forward': 'para a frente', 'primastem.back': 'para trás',
      'primastem.left': 'à esquerda', 'primastem.right': 'à direita',
      'primastem.ledLeft': 'esquerdo', 'primastem.ledRight': 'direito', 'primastem.both': 'ambos',
      'primastem.red': 'vermelho', 'primastem.green': 'verde', 'primastem.cyan': 'ciano'
    },
    ga: {
      'primastem.category': 'PrimaSTEM Róbat',
      'primastem.connect': 'ceangail an róbat', 'primastem.disconnect': 'dícheangail an róbat',
      'primastem.drive': 'tiomáin [DIR] [MM] mm', 'primastem.turn': 'cas [SIDE] [DEG] céim',
      'primastem.led': 'LED [LEDSIDE] dath [COLOR]', 'primastem.stop': 'stad',
      'primastem.free': 'róbat saor?', 'primastem.connected': 'róbat ceangailte?',
      'primastem.forward': 'ar aghaidh', 'primastem.back': 'siar',
      'primastem.left': 'ar chlé', 'primastem.right': 'ar dheis',
      'primastem.ledLeft': 'clé', 'primastem.ledRight': 'deas', 'primastem.both': 'an dá cheann',
      'primastem.red': 'dearg', 'primastem.green': 'glas', 'primastem.cyan': 'cian'
    },
    cy: {
      'primastem.connect': 'cysylltu’r robot', 'primastem.disconnect': 'datgysylltu’r robot',
      'primastem.drive': 'gyrru [DIR] [MM] mm', 'primastem.turn': 'troi [SIDE] [DEG] gradd',
      'primastem.led': 'LED [LEDSIDE] lliw [COLOR]', 'primastem.stop': 'stopio',
      'primastem.free': 'robot yn rhydd?', 'primastem.connected': 'robot wedi cysylltu?',
      'primastem.forward': 'ymlaen', 'primastem.back': 'yn ôl',
      'primastem.left': 'i’r chwith', 'primastem.right': 'i’r dde',
      'primastem.ledLeft': 'chwith', 'primastem.ledRight': 'de', 'primastem.both': 'y ddau',
      'primastem.red': 'coch', 'primastem.green': 'gwyrdd', 'primastem.cyan': 'gwyrddlas'
    },
    gd: {
      'primastem.connect': 'ceangail an robot', 'primastem.disconnect': 'dì-cheangail an robot',
      'primastem.drive': 'draibh [DIR] [MM] mm', 'primastem.turn': 'tionndaidh [SIDE] [DEG] ceum',
      'primastem.led': 'LED [LEDSIDE] dath [COLOR]', 'primastem.stop': 'stad',
      'primastem.free': 'robot saor?', 'primastem.connected': 'robot ceangailte?',
      'primastem.forward': 'air adhart', 'primastem.back': 'air ais',
      'primastem.left': 'gu clì', 'primastem.right': 'gu deas',
      'primastem.ledLeft': 'clì', 'primastem.ledRight': 'deas', 'primastem.both': 'an dà chuid',
      'primastem.red': 'dearg', 'primastem.green': 'uaine', 'primastem.cyan': 'saidhan'
    },
    af: {
      'primastem.connect': 'koppel robot', 'primastem.disconnect': 'ontkoppel robot',
      'primastem.drive': 'ry [DIR] [MM] mm', 'primastem.turn': 'draai [SIDE] [DEG] grade',
      'primastem.led': 'LED [LEDSIDE] kleur [COLOR]', 'primastem.stop': 'stop',
      'primastem.free': 'robot vry?', 'primastem.connected': 'robot gekoppel?',
      'primastem.forward': 'vorentoe', 'primastem.back': 'agtertoe',
      'primastem.left': 'links', 'primastem.right': 'regs',
      'primastem.ledLeft': 'links', 'primastem.ledRight': 'regs', 'primastem.both': 'albei',
      'primastem.red': 'rooi', 'primastem.green': 'groen', 'primastem.cyan': 'siaan'
    },
    id: {
      'primastem.connect': 'hubungkan robot', 'primastem.disconnect': 'putuskan robot',
      'primastem.drive': 'jalan [DIR] [MM] mm', 'primastem.turn': 'belok [SIDE] [DEG] derajat',
      'primastem.led': 'LED [LEDSIDE] warna [COLOR]', 'primastem.stop': 'berhenti',
      'primastem.free': 'robot bebas?', 'primastem.connected': 'robot terhubung?',
      'primastem.forward': 'maju', 'primastem.back': 'mundur',
      'primastem.left': 'kiri', 'primastem.right': 'kanan',
      'primastem.ledLeft': 'kiri', 'primastem.ledRight': 'kanan', 'primastem.both': 'keduanya',
      'primastem.red': 'merah', 'primastem.green': 'hijau', 'primastem.cyan': 'sian'
    },
    fil: {
      'primastem.connect': 'ikonekta ang robot', 'primastem.disconnect': 'idiskonekta ang robot',
      'primastem.drive': 'magmaneho [DIR] [MM] mm', 'primastem.turn': 'lumiko [SIDE] [DEG] degrees',
      'primastem.led': 'LED [LEDSIDE] kulay [COLOR]', 'primastem.stop': 'tigil',
      'primastem.free': 'robot libre?', 'primastem.connected': 'robot nakakonekta?',
      'primastem.forward': 'pasulong', 'primastem.back': 'paatras',
      'primastem.left': 'kaliwa', 'primastem.right': 'kanan',
      'primastem.ledLeft': 'kaliwa', 'primastem.ledRight': 'kanan', 'primastem.both': 'pareho',
      'primastem.red': 'pula', 'primastem.green': 'berde', 'primastem.cyan': 'asul-berde'
    },
    vi: {
      'primastem.connect': 'kết nối robot', 'primastem.disconnect': 'ngắt kết nối robot',
      'primastem.drive': 'chạy [DIR] [MM] mm', 'primastem.turn': 'quay [SIDE] [DEG] độ',
      'primastem.led': 'LED [LEDSIDE] màu [COLOR]', 'primastem.stop': 'dừng',
      'primastem.free': 'robot rảnh?', 'primastem.connected': 'robot đã kết nối?',
      'primastem.forward': 'tiến', 'primastem.back': 'lùi',
      'primastem.left': 'trái', 'primastem.right': 'phải',
      'primastem.ledLeft': 'trái', 'primastem.ledRight': 'phải', 'primastem.both': 'cả hai',
      'primastem.red': 'đỏ', 'primastem.green': 'xanh lá', 'primastem.cyan': 'xanh lơ'
    },
    th: {
      'primastem.category': 'PrimaSTEM หุ่นยนต์',
      'primastem.connect': 'เชื่อมต่อหุ่นยนต์', 'primastem.disconnect': 'ตัดการเชื่อมต่อหุ่นยนต์',
      'primastem.drive': 'เคลื่อนที่ [DIR] [MM] มม.', 'primastem.turn': 'หมุน [SIDE] [DEG] องศา',
      'primastem.led': 'LED [LEDSIDE] สี [COLOR]', 'primastem.stop': 'หยุด',
      'primastem.free': 'หุ่นยนต์ว่าง?', 'primastem.connected': 'หุ่นยนต์เชื่อมต่อแล้ว?',
      'primastem.forward': 'ไปข้างหน้า', 'primastem.back': 'ถอยหลัง',
      'primastem.left': 'ซ้าย', 'primastem.right': 'ขวา',
      'primastem.ledLeft': 'ซ้าย', 'primastem.ledRight': 'ขวา', 'primastem.both': 'ทั้งสอง',
      'primastem.red': 'แดง', 'primastem.green': 'เขียว', 'primastem.cyan': 'ฟ้า'
    },
    hi: {
      'primastem.category': 'PrimaSTEM रोबोट',
      'primastem.connect': 'रोबोट कनेक्ट करें', 'primastem.disconnect': 'रोबोट डिस्कनेक्ट करें',
      'primastem.drive': '[DIR] [MM] मिमी चलें', 'primastem.turn': '[SIDE] [DEG] डिग्री मुड़ें',
      'primastem.led': 'LED [LEDSIDE] रंग [COLOR]', 'primastem.stop': 'रुको',
      'primastem.free': 'रोबोट खाली?', 'primastem.connected': 'रोबोट कनेक्ट?',
      'primastem.forward': 'आगे', 'primastem.back': 'पीछे',
      'primastem.left': 'बाएं', 'primastem.right': 'दाएं',
      'primastem.ledLeft': 'बायां', 'primastem.ledRight': 'दायां', 'primastem.both': 'दोनों',
      'primastem.red': 'लाल', 'primastem.green': 'हरा', 'primastem.cyan': 'सियान'
    },
    bn: {
      'primastem.category': 'PrimaSTEM রোবট',
      'primastem.connect': 'রোবট সংযোগ করুন', 'primastem.disconnect': 'রোবট বিচ্ছিন্ন করুন',
      'primastem.drive': '[DIR] [MM] মিমি চলুন', 'primastem.turn': '[SIDE] [DEG] ডিগ্রি ঘুরুন',
      'primastem.led': 'LED [LEDSIDE] রঙ [COLOR]', 'primastem.stop': 'থামো',
      'primastem.free': 'রোবট মুক্ত?', 'primastem.connected': 'রোবট সংযুক্ত?',
      'primastem.forward': 'সামনে', 'primastem.back': 'পিছনে',
      'primastem.left': 'বাঁদিকে', 'primastem.right': 'ডানদিকে',
      'primastem.ledLeft': 'বাম', 'primastem.ledRight': 'ডান', 'primastem.both': 'উভয়',
      'primastem.red': 'লাল', 'primastem.green': 'সবুজ', 'primastem.cyan': 'সায়ান'
    },
    he: {
      'primastem.category': 'PrimaSTEM רובוט',
      'primastem.connect': 'חבר רובוט', 'primastem.disconnect': 'נתק רובוט',
      'primastem.drive': 'נסע [DIR] [MM] מ"מ', 'primastem.turn': 'פנה [SIDE] [DEG] מעלות',
      'primastem.led': 'LED [LEDSIDE] צבע [COLOR]', 'primastem.stop': 'עצור',
      'primastem.free': 'רובוט פנוי?', 'primastem.connected': 'רובוט מחובר?',
      'primastem.forward': 'קדימה', 'primastem.back': 'אחורה',
      'primastem.left': 'שמאלה', 'primastem.right': 'ימינה',
      'primastem.ledLeft': 'שמאל', 'primastem.ledRight': 'ימין', 'primastem.both': 'שניהם',
      'primastem.red': 'אדום', 'primastem.green': 'ירוק', 'primastem.cyan': 'תכלת'
    },
    ar: {
      'primastem.category': 'PrimaSTEM روبوت',
      'primastem.connect': 'توصيل الروبوت', 'primastem.disconnect': 'فصل الروبوت',
      'primastem.drive': 'تحرك [DIR] [MM] مم', 'primastem.turn': 'استدر [SIDE] [DEG] درجة',
      'primastem.led': 'LED [LEDSIDE] لون [COLOR]', 'primastem.stop': 'توقف',
      'primastem.free': 'الروبوت متاح؟', 'primastem.connected': 'الروبوت متصل؟',
      'primastem.forward': 'للأمام', 'primastem.back': 'للخلف',
      'primastem.left': 'يسار', 'primastem.right': 'يمين',
      'primastem.ledLeft': 'يسار', 'primastem.ledRight': 'يمين', 'primastem.both': 'كلاهما',
      'primastem.red': 'أحمر', 'primastem.green': 'أخضر', 'primastem.cyan': 'سماوي'
    },
    fa: {
      'primastem.category': 'PrimaSTEM ربات',
      'primastem.connect': 'اتصال ربات', 'primastem.disconnect': 'قطع ربات',
      'primastem.drive': 'حرکت [DIR] [MM] میلی‌متر', 'primastem.turn': 'چرخش [SIDE] [DEG] درجه',
      'primastem.led': 'LED [LEDSIDE] رنگ [COLOR]', 'primastem.stop': 'توقف',
      'primastem.free': 'ربات آزاد؟', 'primastem.connected': 'ربات متصل؟',
      'primastem.forward': 'جلو', 'primastem.back': 'عقب',
      'primastem.left': 'چپ', 'primastem.right': 'راست',
      'primastem.ledLeft': 'چپ', 'primastem.ledRight': 'راست', 'primastem.both': 'هر دو',
      'primastem.red': 'قرمز', 'primastem.green': 'سبز', 'primastem.cyan': 'فیروزه‌ای'
    },
    ka: {
      'primastem.category': 'PrimaSTEM რობოტი',
      'primastem.connect': 'რობოტის დაკავშირება', 'primastem.disconnect': 'რობოტის გათიშვა',
      'primastem.drive': 'იარე [DIR] [MM] მმ', 'primastem.turn': 'მოტრიალდი [SIDE] [DEG] გრადუსი',
      'primastem.led': 'LED [LEDSIDE] ფერი [COLOR]', 'primastem.stop': 'გაჩერდი',
      'primastem.free': 'რობოტი თავისუფალია?', 'primastem.connected': 'რობოტი დაკავშირებულია?',
      'primastem.forward': 'წინ', 'primastem.back': 'უკან',
      'primastem.left': 'მარცხნივ', 'primastem.right': 'მარჯვნივ',
      'primastem.ledLeft': 'მარცხენა', 'primastem.ledRight': 'მარჯვენა', 'primastem.both': 'ორივე',
      'primastem.red': 'წითელი', 'primastem.green': 'მწვანე', 'primastem.cyan': 'ცისფერი'
    },
    hy: {
      'primastem.category': 'PrimaSTEM ռոբոտ',
      'primastem.connect': 'միացնել ռոբոտը', 'primastem.disconnect': 'անջատել ռոբոտը',
      'primastem.drive': 'գնալ [DIR] [MM] մմ', 'primastem.turn': 'շրջվել [SIDE] [DEG] աստիճան',
      'primastem.led': 'LED [LEDSIDE] գույն [COLOR]', 'primastem.stop': 'կանգ',
      'primastem.free': 'ռոբոտն ազատ է?', 'primastem.connected': 'ռոբոտը միացված է?',
      'primastem.forward': 'առաջ', 'primastem.back': 'հետ',
      'primastem.left': 'ձախ', 'primastem.right': 'աջ',
      'primastem.ledLeft': 'ձախ', 'primastem.ledRight': 'աջ', 'primastem.both': 'երկուսն էլ',
      'primastem.red': 'կարմիր', 'primastem.green': 'կանաչ', 'primastem.cyan': 'երկնագույն'
    },
    az: {
      'primastem.connect': 'robotu qoş', 'primastem.disconnect': 'robotu ayır',
      'primastem.drive': '[DIR] [MM] mm get', 'primastem.turn': '[SIDE] [DEG] dərəcə dön',
      'primastem.led': 'LED [LEDSIDE] rəng [COLOR]', 'primastem.stop': 'dayan',
      'primastem.free': 'robot boşdur?', 'primastem.connected': 'robot qoşulub?',
      'primastem.forward': 'irəli', 'primastem.back': 'geri',
      'primastem.left': 'sola', 'primastem.right': 'sağa',
      'primastem.ledLeft': 'sol', 'primastem.ledRight': 'sağ', 'primastem.both': 'hər ikisi',
      'primastem.red': 'qırmızı', 'primastem.green': 'yaşıl', 'primastem.cyan': 'firuzəyi'
    },
    kk: {
      'primastem.category': 'PrimaSTEM Робот',
      'primastem.connect': 'роботты қосу', 'primastem.disconnect': 'роботты ажырату',
      'primastem.drive': '[DIR] [MM] мм жүру', 'primastem.turn': '[SIDE] [DEG] градус бұрылу',
      'primastem.led': 'LED [LEDSIDE] түс [COLOR]', 'primastem.stop': 'тоқта',
      'primastem.free': 'робот бос па?', 'primastem.connected': 'робот қосылды ма?',
      'primastem.forward': 'алға', 'primastem.back': 'артқа',
      'primastem.left': 'солға', 'primastem.right': 'оңға',
      'primastem.ledLeft': 'сол', 'primastem.ledRight': 'оң', 'primastem.both': 'екеуі',
      'primastem.red': 'қызыл', 'primastem.green': 'жасыл', 'primastem.cyan': 'көгілдір'
    },
    sw: {
      'primastem.category': 'PrimaSTEM Roboti',
      'primastem.connect': 'unganisha roboti', 'primastem.disconnect': 'tenganisha roboti',
      'primastem.drive': 'enda [DIR] mm [MM]', 'primastem.turn': 'geuka [SIDE] digrii [DEG]',
      'primastem.led': 'LED [LEDSIDE] rangi [COLOR]', 'primastem.stop': 'simama',
      'primastem.free': 'roboti iko huru?', 'primastem.connected': 'roboti imeunganishwa?',
      'primastem.forward': 'mbele', 'primastem.back': 'nyuma',
      'primastem.left': 'kushoto', 'primastem.right': 'kulia',
      'primastem.ledLeft': 'kushoto', 'primastem.ledRight': 'kulia', 'primastem.both': 'zote mbili',
      'primastem.red': 'nyekundu', 'primastem.green': 'kijani', 'primastem.cyan': 'samawati'
    },
    eo: {
      'primastem.category': 'PrimaSTEM Roboto',
      'primastem.connect': 'konekti roboton', 'primastem.disconnect': 'malkonekti roboton',
      'primastem.drive': 'veturi [DIR] [MM] mm', 'primastem.turn': 'turni [SIDE] [DEG] gradojn',
      'primastem.led': 'LED [LEDSIDE] koloro [COLOR]', 'primastem.stop': 'halti',
      'primastem.free': 'roboto libera?', 'primastem.connected': 'roboto konektita?',
      'primastem.forward': 'antaŭen', 'primastem.back': 'malantaŭen',
      'primastem.left': 'maldekstren', 'primastem.right': 'dekstren',
      'primastem.ledLeft': 'maldekstra', 'primastem.ledRight': 'dekstra', 'primastem.both': 'ambaŭ',
      'primastem.red': 'ruĝa', 'primastem.green': 'verda', 'primastem.cyan': 'cejana'
    },
    'zh-tw': {
      'primastem.connect': '連接機器人', 'primastem.disconnect': '中斷機器人',
      'primastem.drive': '[DIR]行駛 [MM] 毫米', 'primastem.turn': '向[SIDE]轉 [DEG] 度',
      'primastem.led': 'LED [LEDSIDE] 顏色 [COLOR]', 'primastem.stop': '停止',
      'primastem.free': '機器人空閒？', 'primastem.connected': '機器人已連接？',
      'primastem.forward': '前進', 'primastem.back': '後退',
      'primastem.left': '左', 'primastem.right': '右',
      'primastem.ledLeft': '左', 'primastem.ledRight': '右', 'primastem.both': '兩個',
      'primastem.red': '紅色', 'primastem.green': '綠色', 'primastem.cyan': '青色'
    }
  };
  if (Scratch.translate && typeof Scratch.translate.setup === 'function') {
    Scratch.translate.setup(TRANSLATIONS);
  }

  // ===== BLE protocol (1:1 with control.primastem.com) =====
  const SERVICE    = 'bd9e1632-0100-4d63-ad5f-27f115379843';
  const CMD_CHAR   = 'bd9e1632-0101-4d63-ad5f-27f115379843'; // write
  const STATE_CHAR = 'bd9e1632-0102-4d63-ad5f-27f115379843'; // notify: 0x01 busy / 0x00 free / 0x02 error pulse

  const CMD = { log: 0x01, move: 0x02, led: 0x03, sound: 0x04, conf: 0x05, lvl: 0x06, name: 0xAA, break: 0xFF };

  const WATCHDOG_MS = 15000; // LED / sound: safety, as in the original, if a 'free' notify is lost

  // Move/turn wait budget = the PrimaSTEM remote's formula (remote firmware nfc_processor.cpp,
  // robot_cmd_wait_ms): drive max(35 s, 10 s + |mm| / 30 mm/s), turn max(35 s, 10 s + |deg| / 20 deg/s),
  // never above 400 s. Always longer than the robot's own move budget (<= 380 s), so a long move
  // is never treated as finished while the robot still drives. A flat 15 s used to release the
  // block after ~700 mm / ~700 deg and the next blocks ran on top of the move.
  const MOVE_WAIT_MIN_MS = 35000;
  const MOVE_WAIT_BASE_MS = 10000;
  const MOVE_WAIT_MAX_MS = 400000;
  const MOVE_WAIT_MM_S = 30;
  const TURN_WAIT_DEG_S = 20;

  // Value limits = the remote's limits (robot config.h): 0..10000 mm, 0..5000 deg.
  // The robot reads main/second as SIGNED int32 (cmd_processor.cpp): a value above 2147483647
  // would arrive negative and make the robot drive/turn the wrong way.
  const MAX_MM = 10000;
  const MAX_DEG = 5000;

  // State notify byte 0x02: the move ended on the robot's time limit or against an obstacle
  // (or a child held the robot). A normal FREE follows ~50 ms later; the block ends on that FREE.
  const STATE_ERROR = 0x02;
  const WRITE_TIMEOUT_MS = 2000; // a single GATT write must never deadlock the serial queue

  // 9 bytes, little-endian: [type:u8][main:i32][second:i32]
  // The firmware reads main/second as SIGNED int32 LE; |0 gives the same bytes as the old >>>0.
  function buildPacket(type, main, second) {
    const buf = new ArrayBuffer(9);
    const dv = new DataView(buf);
    dv.setUint8(0, type);
    dv.setInt32(1, main | 0, true);
    dv.setInt32(5, second | 0, true);
    return buf;
  }

  function clampU32(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0) n = 0;
    if (n > 4294967295) n = 4294967295;
    return n;
  }

  const clampMm = (n) => Math.min(MAX_MM, clampU32(n));   // distance 0..10000 mm
  const clampDeg = (n) => Math.min(MAX_DEG, clampU32(n)); // angle 0..5000 deg

  // How long a blocking command may wait for 'free': move/turn by the remote's formula,
  // everything else WATCHDOG_MS as before. second is read as int32 like the firmware, then |..|.
  function waitBudgetMs(type, main, second) {
    if (type !== CMD.move) return WATCHDOG_MS;
    const dir = String.fromCharCode(main);
    const v = Math.abs(second | 0);
    let ms;
    if (dir === 'f' || dir === 'b') ms = MOVE_WAIT_BASE_MS + v * 1000 / MOVE_WAIT_MM_S;
    else if (dir === 'l' || dir === 'r') ms = MOVE_WAIT_BASE_MS + v * 1000 / TURN_WAIT_DEG_S;
    else return WATCHDOG_MS;
    return Math.round(Math.min(MOVE_WAIT_MAX_MS, Math.max(MOVE_WAIT_MIN_MS, ms)));
  }

  // sound index 0..998 — firmware plays /spiffs/x%03d.mp3 and rejects main >= 999
  function clampSound(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n < 0) n = 0;
    if (n > 998) n = 998;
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
      const v = e.target.value.getUint8(0);
      if (v === STATE_ERROR) {
        // Shown always (not only in DEBUG): the only hint why the robot did not reach the
        // target. 0x02 does NOT close the block: the firmware sends 0x02 and then a normal
        // 0x00 FREE ~50 ms later (robot motor_ctrl.cpp). Closing on 0x02 would leave that
        // 0x00 to close the NEXT block early. Wait for the FREE; the watchdog still covers it.
        console.warn('[PrimaSTEM] robot stopped before reaching the target (time limit or obstacle)');
        return;
      }
      const busy = v === 0x01;
      dlog('state <-', busy ? 'BUSY' : 'FREE');
      this._busy = busy;
      // as in the original: resolve only on the 'free' that follows this step's own 'busy'
      for (const w of this._waiters.slice()) {
        if (busy) w.sawBusy = true;
        else if (w.sawBusy) w.resolve();
      }
    }

    // One BLE write. Prefer write-WITHOUT-response: it never waits for a write-response
    // ACK from the robot, so a missing/late ACK can't stall anything (the busy/free notify
    // paces moves, not the write ACK). This matches the reliable control.primastem.com app.
    _rawWrite(buf) {
      const ch = this._char;
      if (ch.properties && ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse) {
        return ch.writeValueWithoutResponse(buf);
      }
      if (ch.writeValueWithResponse) return ch.writeValueWithResponse(buf);
      return ch.writeValue(buf);
    }

    _write(buf) {
      // Serialize writes — the next GATT write starts only after the previous settles.
      // Without this, two quick commands cause "GATT operation already in progress" and
      // get reordered/dropped. CRITICAL: a write that never settles (e.g. a lost
      // write-response ACK with writeValueWithResponse) would otherwise deadlock the whole
      // queue forever — every later command waits on it and the robot freezes until a
      // reconnect resets _gattQueue. So bound each write with a timeout.
      const attempt = async () => {
        if (!this._char) throw new Error('Robot not connected');
        dlog('TX ->', hex(buf));
        let to;
        try {
          await Promise.race([
            this._rawWrite(buf),
            new Promise((_, rej) => { to = setTimeout(() => rej(new Error('GATT write timeout')), WRITE_TIMEOUT_MS); })
          ]);
        } finally {
          clearTimeout(to);
        }
      };
      // Chain on the previous write but always advance, even if it rejected/timed out.
      const queued = this._gattQueue.then(attempt, attempt);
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
        waiter.t = setTimeout(finish, waitBudgetMs(type, main, second));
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
      return this._sendBlocking(CMD.move, code(dir), clampMm(args.MM));
    }

    turn(args) {
      const side = args.SIDE === 'r' ? 'r' : 'l';
      return this._sendBlocking(CMD.move, code(side), clampDeg(args.DEG));
    }

    led(args) {
      // IMPORTANT: firmware diode mapping — left='r', right='l', both='b'
      const diode = ['r', 'l', 'b'].includes(args.LEDSIDE) ? args.LEDSIDE : 'b';
      const color = ['r', 'g', 'b'].includes(args.COLOR) ? args.COLOR : 'r';
      return this._sendBlocking(CMD.led, code(diode), code(color));
    }

    playSound(args) {
      // sound 0x04: main = numeric index 0..998, second = 0; blocking (busy/free)
      return this._sendBlocking(CMD.sound, clampSound(args.N), 0);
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
        // Translatable category label. English/Latin-script locales keep "PrimaSTEM
        // Robot" (robot is the same word); non-Latin/different locales override via
        // the 'primastem.category' translation key.
        name: t('category', 'PrimaSTEM Robot'),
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
          {
            opcode: 'playSound',
            blockType: Scratch.BlockType.COMMAND,
            text: t('sound', 'play sound [N]'),
            arguments: {
              // default 5 = first real file on the robot (x005 "Hi!"); x000–x004 do not exist
              N: { type: Scratch.ArgumentType.NUMBER, defaultValue: 5 }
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
