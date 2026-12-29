(function (root) {
  'use strict';

  const DB_NAME = 'meal_picker_images_v2';
  const STORE_NAME = 'images';
  const DB_VERSION = 1;

  const DEFAULT_IMAGE_SETTINGS = {
    provider: 'pollinations_free', // 'pollinations_free' | 'pollinations_key' | 'gemini' | 'openai_compat'
    autoGenerate: true,
    promptBeforeGenerate: true,
    pollinationsApiKey: '',
    pollinationsModel: 'flux',
    geminiApiKey: '',
    geminiModel: 'gemini-nano-banana-3',
    openaiBaseUrl: 'https://api.siliconflow.cn/v1',
    openaiApiKey: '',
    openaiModel: 'Kwai-Kolors/Kolors'
  };

  // Bundled Nano Banana hand-drawn cartoon illustrations (12 completed artworks)
  const BUILTIN_CARTOON_IMAGES = {
    // Breakfast
    '豆浆油条': 'images/bf_01.jpg',
    '三明治配牛奶': 'images/bf_06.jpg',
    // Lunch
    '番茄炒蛋盖饭': 'images/ln_01.jpg',
    '鱼香肉丝盖饭': 'images/ln_06.jpg',
    '猪脚饭': 'images/ln_07.jpg',
    // Dinner
    '清炒时蔬配米饭': 'images/dn_01.jpg',
    '紫菜蛋花汤面': 'images/dn_02.jpg',
    '红烧排骨饭': 'images/dn_03.jpg',
    '水饺': 'images/dn_05.jpg',
    '菌菇鸡汤粉': 'images/dn_06.jpg',
    '青椒肉丝炒饭': 'images/dn_07.jpg',
    '凉皮肉夹馍': 'images/dn_10.jpg'
  };

  const DISH_EN_DICT = {
    // Default breakfast
    '豆浆油条': 'Chinese soy milk and crispy golden fried dough sticks youtiao breakfast',
    '小笼包': 'Shanghai xiaolongbao soup dumplings in a bamboo steamer',
    '煎饼果子': 'Chinese crispy savory crepe jianbing guozi with egg and scallions',
    '皮蛋瘦肉粥': 'Chinese century egg and lean pork congee rice porridge',
    '鸡蛋灌饼': 'Chinese flaky egg stuffed pancake flatbread jidan guanbing',
    '三明治配牛奶': 'fresh colorful club sandwich with a glass of cold milk breakfast',
    '热干面': 'Wuhan hot dry noodles reganmian with sesame paste and scallions',
    '手工馄饨': 'Chinese handmade wonton dumplings soup in golden broth',
    '玉米红薯配水煮蛋': 'steamed sweet corn, roasted sweet potato and halved boiled egg breakfast plate',
    // Default lunch
    '番茄炒蛋盖饭': 'Chinese stir-fried tomato and scrambled egg over steamed white rice bowl',
    '黄焖鸡米饭': 'Chinese braised chicken stew with shiitake mushrooms and peppers in clay pot with rice',
    '兰州牛肉面': 'Lanzhou hand-pulled beef noodle soup with radish, cilantro and chili oil',
    '宫保鸡丁饭': 'Kung Pao chicken with roasted peanuts and dried chilies beside steamed rice',
    '咖喱鸡排饭': 'crispy breaded chicken katsu with amber Japanese curry sauce over steamed rice',
    '鱼香肉丝盖饭': 'Chinese yuxiang shredded pork with wood ear mushrooms and carrots over rice bowl',
    '猪脚饭': 'Cantonese braised pork knuckle rice bowl with braised egg and bok choy',
    '酸菜鱼米饭': 'Sichuan pickled cabbage fish soup in ceramic bowl beside steamed rice',
    '麻辣香锅': 'Chinese spicy mala xiangguo dry stir-fry iron pot with shrimp, lotus root and veggies',
    '轻食鸡胸肉沙拉': 'grilled chicken breast salad bowl with avocado, cherry tomatoes and boiled egg',
    // Default dinner
    '清炒时蔬配米饭': 'Chinese stir-fried vibrant green bok choy with garlic beside steamed rice',
    '紫菜蛋花汤面': 'Chinese seaweed and golden egg drop noodle soup',
    '红烧排骨饭': 'Chinese braised caramelized pork ribs with sesame seeds beside steamed rice',
    '虾仁滑蛋盖饭': 'Cantonese silky scrambled eggs with plump pink shrimp over rice bowl',
    '水饺': 'Chinese boiled crescent dumplings jiaozi with dark vinegar dipping saucer',
    '菌菇鸡汤粉': 'Chinese golden wild mushroom chicken soup rice noodles',
    '青椒肉丝炒饭': 'Chinese fried rice with green bell peppers, shredded pork and egg',
    '寿喜锅': 'Japanese sukiyaki cast-iron hot pot with beef slices, tofu, mushrooms and udon',
    '烤鱼配米饭': 'Chinese roasted whole fish in sizzling iron tray with veggies beside rice',
    '凉皮肉夹馍': 'Shaanxi cold translucent liangpi noodles beside braised pork roujiamo flatbread',
    // Common Chinese dishes
    '红烧肉': 'Chinese braised pork belly hongshao rou glossy caramelized',
    '螺蛳粉': 'Liuzhou river snail rice noodle soup luosifen with bamboo shoots and tofu skin',
    '烤冷面': 'Chinese street food grilled cold noodles sheet with egg and sausage',
    '蛋炒饭': 'golden Chinese egg fried rice with chopped scallions',
    '麻辣烫': 'Chinese spicy malatang hot soup bowl with vegetables and noodles',
    '麻婆豆腐': 'Sichuan mapo tofu in spicy glossy red chili bean sauce',
    '糖醋里脊': 'Chinese sweet and sour crispy pork tenderloin strips',
    '酸辣粉': 'Sichuan hot and sour glass noodle soup with peanuts and cilantro',
    '肉夹馍': 'Chinese braised pork flatbread burger roujiamo',
    '烧烤': 'Chinese street barbecue skewers bbq meat and vegetables',
    '火锅': 'Chinese sizzling spicy hot pot with sliced beef and vegetables',
    '炒面': 'Chinese stir-fried soy sauce noodles with vegetables and meat',
    '拌面': 'Chinese tossed savory noodles with scallions and sauce',
    '牛肉饭': 'Japanese gyudon beef bowl over steamed rice',
    '排骨汤': 'Chinese clear simmered pork rib soup with corn and carrot',
    '土豆炖牛腩': 'Chinese braised beef brisket stew with potatoes and carrots',
    '回锅肉': 'Sichuan twice-cooked pork belly slices with garlic sprouts',
    '地三鲜': 'Chinese stir-fried eggplant, potato and green pepper disanxian',
    '小炒肉': 'Hunan stir-fried pork with green chili peppers',
    '口水鸡': 'Sichuan mouthwatering poached chicken in red chili oil sauce',
    '白切鸡': 'Cantonese poached white cut chicken with ginger scallion sauce',
    '叉烧饭': 'Cantonese BBQ char siu roast pork over steamed rice',
    '煲仔饭': 'Cantonese claypot rice with cured sausage and crispy crust',
    '过桥米线': 'Yunnan crossing-the-bridge rice noodle soup',
    '刀削面': 'Shanxi knife-cut beef noodle soup',
    '炸酱面': 'Beijing zhajiangmian noodles with savory soybean pork sauce and cucumber',
    '阳春面': 'classic clear broth Chinese scallion noodle soup',
    '锅贴': 'crispy golden Chinese pan-fried potsticker dumplings',
    '生煎包': 'Shanghai pan-fried soup buns shengjianbao with sesame',
    '烧麦': 'Chinese steamed shaomai dumplings',
    '粥': 'warm bowl of Chinese rice congee porridge',
    '米线': 'Chinese rice noodle soup bowl',
    '盖浇饭': 'Chinese rice bowl topped with savory stir-fry',
    '炸鸡': 'crispy golden fried chicken pieces',
    '汉堡': 'juicy gourmet cheeseburger on toasted brioche bun',
    '披萨': 'freshly baked pepperoni margherita pizza',
    '寿司': 'fresh assorted Japanese sushi platter',
    '拉面': 'Japanese tonkotsu ramen noodle bowl with soft boiled egg and chashu',
    '意面': 'classic Italian pasta spaghetti plate with rich sauce',
    '牛排': 'seared steak with herbs and roasted potatoes',
    '沙拉': 'fresh colorful vegetable salad bowl'
  };

  const CATEGORY_RULES = [
    { key: 'noodle', pattern: /面|粉|米线|馄饨|云吞|抄手|意面|拉面|河粉|螺蛳|凉皮/ },
    { key: 'porridge', pattern: /粥|汤|煲|豆浆|牛奶|糊/ },
    { key: 'dumpling', pattern: /包|饺|馄饨|锅贴|烧麦|生煎|蒸饺|汤圆/ },
    { key: 'hotpot', pattern: /火锅|寿喜|麻辣烫|香锅|冒菜|关东煮|串串|炖|焖/ },
    { key: 'salad', pattern: /沙拉|轻食|减脂|果蔬|鸡胸|牛油果/ },
    { key: 'pastry', pattern: /饼|油条|三明治|汉堡|披萨|吐司|面包|肉夹馍|手抓饼|可颂/ },
    { key: 'grill', pattern: /烤|烧烤|串|炸鸡|鸡排|牛排|猪排|排骨|红烧肉/ },
    { key: 'rice', pattern: /饭|寿司|拌饭|炒饭|盖浇|烩饭|焗饭|便当|粥/ }
  ];

  const CATEGORY_META = {
    noodle: { bg1: '#fff1e2', bg2: '#f6d5b4', accent: '#c95c23', glyph: '🍜' },
    rice: { bg1: '#fff6e8', bg2: '#f4dfbe', accent: '#b8741e', glyph: '🍚' },
    porridge: { bg1: '#f9f2e7', bg2: '#e9dac2', accent: '#8e6a3a', glyph: '🥣' },
    dumpling: { bg1: '#fff3e8', bg2: '#f2d9c2', accent: '#bf6530', glyph: '🥟' },
    hotpot: { bg1: '#fdece8', bg2: '#f4c6bc', accent: '#bd3f2a', glyph: '🍲' },
    salad: { bg1: '#edf7ef', bg2: '#cfe8d5', accent: '#2f7a49', glyph: '🥗' },
    pastry: { bg1: '#fdf4e1', bg2: '#f2daaa', accent: '#b87816', glyph: '🥪' },
    grill: { bg1: '#fcedea', bg2: '#edc8be', accent: '#a8422c', glyph: '🍖' },
    default: { bg1: '#f7f1e8', bg2: '#eadccc', accent: '#8a684b', glyph: '🍽️' }
  };

  const LS_CACHE_KEY = 'meal_picker_images_ls_v2';
  const memoryCache = new Map();
  const translationCache = new Map();
  const fallbackSvgCache = new Map();
  let dbPromise = null;
  let dbUnavailable = false;
  let readyPromise = null;
  let storageBackend = 'memory';
  let nextFreeAllowedAt = 0;

  function getCore() {
    return root.MealPicker && root.MealPicker.Core;
  }

  function normKey(dishName) {
    const Core = getCore();
    if (Core && typeof Core.normalizeDishName === 'function') {
      return Core.normalizeDishName(dishName);
    }
    return String(dishName || '').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function sanitizeImageSettings(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const allowedProviders = ['pollinations_free', 'pollinations_key', 'gemini', 'openai_compat'];
    const provider = allowedProviders.indexOf(s.provider) !== -1 ? s.provider : DEFAULT_IMAGE_SETTINGS.provider;
    const geminiApiKey = typeof s.geminiApiKey === 'string' ? s.geminiApiKey.trim() : '';
    let geminiModel = typeof s.geminiModel === 'string' && s.geminiModel.trim() ? s.geminiModel.trim() : DEFAULT_IMAGE_SETTINGS.geminiModel;
    if (!geminiApiKey && geminiModel === 'gemini-nano-banana-2.1') {
      geminiModel = DEFAULT_IMAGE_SETTINGS.geminiModel;
    }
    return {
      provider: provider,
      autoGenerate: s.autoGenerate !== undefined ? Boolean(s.autoGenerate) : DEFAULT_IMAGE_SETTINGS.autoGenerate,
      promptBeforeGenerate: s.promptBeforeGenerate !== undefined ? Boolean(s.promptBeforeGenerate) : DEFAULT_IMAGE_SETTINGS.promptBeforeGenerate,
      pollinationsApiKey: typeof s.pollinationsApiKey === 'string' ? s.pollinationsApiKey.trim() : '',
      pollinationsModel: typeof s.pollinationsModel === 'string' && s.pollinationsModel.trim() ? s.pollinationsModel.trim() : DEFAULT_IMAGE_SETTINGS.pollinationsModel,
      geminiApiKey: geminiApiKey,
      geminiModel: geminiModel,
      openaiBaseUrl: typeof s.openaiBaseUrl === 'string' && s.openaiBaseUrl.trim() ? s.openaiBaseUrl.trim() : DEFAULT_IMAGE_SETTINGS.openaiBaseUrl,
      openaiApiKey: typeof s.openaiApiKey === 'string' ? s.openaiApiKey.trim() : '',
      openaiModel: typeof s.openaiModel === 'string' && s.openaiModel.trim() ? s.openaiModel.trim() : DEFAULT_IMAGE_SETTINGS.openaiModel
    };
  }

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0) % 999999;
  }

  function classifyDishCategory(dishName) {
    const name = String(dishName || '');
    for (let i = 0; i < CATEGORY_RULES.length; i += 1) {
      if (CATEGORY_RULES[i].pattern.test(name)) {
        return CATEGORY_RULES[i].key;
      }
    }
    return 'default';
  }

  // Bespoke Japanese picture-book style hand-drawn cartoon vector food illustrations
  function buildStorybookSvgBody(cat, accent) {
    const ink = '#6d4c3d';
    const steam =
      '<path d="M126 66c-5-8 6-14 0-22" fill="none" stroke="#c8b3a0" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>' +
      '<path d="M160 56c-5-10 7-15 1-24" fill="none" stroke="#c8b3a0" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>' +
      '<path d="M194 67c-4-8 6-13 1-21" fill="none" stroke="#c8b3a0" stroke-width="2.6" stroke-linecap="round" opacity="0.75"/>';

    if (cat === 'noodle') {
      return (
        '<ellipse cx="160" cy="186" rx="84" ry="18" fill="#e6d6c3"/>' +
        steam +
        '<path d="M84 120c0 54 32 76 76 76s76-22 76-76z" fill="#fffaf3" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M90 144c22 14 118 14 140 0" fill="none" stroke="#d5a373" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="160" cy="120" rx="76" ry="26" fill="#f7cf86" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M108 118c14-14 34 10 52-4s38 8 52-4" fill="none" stroke="#fff3d1" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M114 126c16-10 34 12 50-2s34 8 44-1" fill="none" stroke="#ffe4a3" stroke-width="6" stroke-linecap="round"/>' +
        '<ellipse cx="136" cy="112" rx="18" ry="12" fill="#fff" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<ellipse cx="136" cy="112" rx="9" ry="6" fill="#f5a623"/>' +
        '<path d="M180 105c10-6 22 0 22 9s-16 11-24 4z" fill="#8bb979" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<circle cx="168" cy="126" r="3.4" fill="#4f8a4c"/>' +
        '<circle cx="179" cy="122" r="3" fill="#4f8a4c"/>' +
        '<circle cx="152" cy="129" r="2.8" fill="#d9534f"/>' +
        '<path d="M188 86l52-24" stroke="#b97b45" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M193 93l52-21" stroke="#a66b38" stroke-width="4.5" stroke-linecap="round"/>'
      );
    }

    if (cat === 'rice') {
      return (
        '<ellipse cx="160" cy="186" rx="76" ry="16" fill="#e6d6c3"/>' +
        steam +
        '<path d="M90 124c0 48 30 70 70 70s70-22 70-70z" fill="#f6f8f0" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M94 148c18 11 114 11 132 0" fill="none" stroke="#98b496" stroke-width="5" stroke-linecap="round"/>' +
        '<ellipse cx="160" cy="124" rx="70" ry="22" fill="#9eb99b" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M98 124c2-36 30-56 62-56s60 20 62 56c-18 16-106 16-124 0z" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.8"/>' +
        '<path d="M114 106c6-12 22-18 32-8s4 22-14 22-22-4-18-14z" fill="#f9d45c" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<path d="M150 94c10-12 28-10 34 2s-6 20-20 18-20-10-14-20z" fill="#e66b4c" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<path d="M174 110c8-8 22-6 24 4s-8 14-18 12-12-10-6-16z" fill="#f9d45c" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<circle cx="152" cy="116" r="3.4" fill="#5b9b56"/>' +
        '<circle cx="165" cy="112" r="3.2" fill="#5b9b56"/>' +
        '<circle cx="144" cy="108" r="2.8" fill="#5b9b56"/>' +
        '<path d="M126 124c4-2 8-1 10 2M186 126c4-2 8-1 10 1" fill="none" stroke="#d8cfc0" stroke-width="2.2" stroke-linecap="round"/>'
      );
    }

    if (cat === 'porridge') {
      return (
        '<ellipse cx="160" cy="186" rx="80" ry="16" fill="#e6d6c3"/>' +
        steam +
        '<path d="M88 122c0 48 30 70 72 70s72-22 72-70z" fill="#fffaf3" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M90 122c20 12 120 12 140 0" fill="none" stroke="#d48c62" stroke-width="4"/>' +
        '<ellipse cx="160" cy="122" rx="72" ry="23" fill="#f5ebdc" stroke="' + ink + '" stroke-width="3"/>' +
        '<ellipse cx="160" cy="122" rx="52" ry="13" fill="none" stroke="#e4d2ba" stroke-width="2"/>' +
        '<ellipse cx="142" cy="120" rx="11" ry="6" fill="#c98e59" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<ellipse cx="176" cy="124" rx="10" ry="5" fill="#9c8b78" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<circle cx="158" cy="116" r="3.2" fill="#5e9c58"/>' +
        '<circle cx="166" cy="127" r="2.8" fill="#5e9c58"/>' +
        '<path d="M188 116l34-26" stroke="#d99f6c" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M188 116l34-26" stroke="' + ink + '" stroke-width="2" stroke-linecap="round" fill="none"/>'
      );
    }

    if (cat === 'dumpling') {
      return (
        '<ellipse cx="152" cy="186" rx="82" ry="16" fill="#e6d6c3"/>' +
        steam +
        '<path d="M74 128h156v42c0 14-35 24-78 24s-78-10-78-24z" fill="#e2b47c" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M74 152c26 11 130 11 156 0" fill="none" stroke="#c38e53" stroke-width="3"/>' +
        '<ellipse cx="152" cy="128" rx="78" ry="26" fill="#f1cfa0" stroke="' + ink + '" stroke-width="3"/>' +
        '<ellipse cx="152" cy="128" rx="64" ry="19" fill="#fdf6eb" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<path d="M104 124c4-22 36-22 40 0-8 10-32 10-40 0z" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.6"/>' +
        '<path d="M158 124c4-22 36-22 40 0-8 10-32 10-40 0z" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.6"/>' +
        '<path d="M130 116c5-25 41-25 46 0-9 12-37 12-46 0z" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.8"/>' +
        '<path d="M148 99l5 6m5-6l-2 6m-16-4l5 5" stroke="#c7b29d" stroke-width="2" stroke-linecap="round"/>' +
        '<ellipse cx="246" cy="176" rx="22" ry="10" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.5"/>' +
        '<ellipse cx="246" cy="175" rx="14" ry="5.5" fill="#7a4230"/>'
      );
    }

    if (cat === 'hotpot') {
      return (
        '<ellipse cx="160" cy="188" rx="88" ry="16" fill="#e6d6c3"/>' +
        steam +
        '<path d="M64 124h16v14H64a7 7 0 0 1 0-14zM240 124h16a7 7 0 0 1 0 14h-16v-14z" fill="#68564c" stroke="' + ink + '" stroke-width="2.6"/>' +
        '<path d="M80 120c0 54 32 72 80 72s80-18 80-72z" fill="#6b584d" stroke="' + ink + '" stroke-width="3"/>' +
        '<ellipse cx="160" cy="120" rx="80" ry="26" fill="#ef7e4d" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M108 110c8-14 26-16 36-4-4 14-26 18-36 4z" fill="#82ba6f" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<rect x="148" y="102" width="26" height="20" rx="5" fill="#fff6e3" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<ellipse cx="192" cy="116" rx="17" ry="11" fill="#d9a574" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<circle cx="192" cy="116" r="4" fill="#a86d42"/>' +
        '<ellipse cx="136" cy="128" rx="13" ry="8" fill="#c94f35" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<circle cx="166" cy="132" r="3" fill="#fff3c9"/>' +
        '<circle cx="118" cy="124" r="2.6" fill="#fff3c9"/>'
      );
    }

    if (cat === 'salad') {
      return (
        '<ellipse cx="160" cy="186" rx="84" ry="16" fill="#e6d6c3"/>' +
        '<path d="M80 122c0 52 34 72 80 72s80-20 80-72z" fill="#d99f6c" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M90 148c20 12 120 12 140 0" fill="none" stroke="#b97f4e" stroke-width="3"/>' +
        '<ellipse cx="160" cy="122" rx="80" ry="26" fill="#c8ecba" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M96 116c12-22 36-24 44-4 14-18 38-18 48 0 18-12 36-2 36 14-24 14-104 16-128-10z" fill="#7fc16b" stroke="' + ink + '" stroke-width="2.6"/>' +
        '<circle cx="128" cy="120" r="12" fill="#ea5f47" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<circle cx="192" cy="116" r="11" fill="#ea5f47" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<ellipse cx="160" cy="112" rx="18" ry="12" fill="#fffdf8" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<ellipse cx="160" cy="112" rx="9" ry="6" fill="#f7b731"/>' +
        '<path d="M138 134c10-6 26-6 34 4-8 8-28 8-34-4z" fill="#b4d67c" stroke="' + ink + '" stroke-width="2.2"/>'
      );
    }

    if (cat === 'pastry') {
      return (
        '<ellipse cx="156" cy="186" rx="92" ry="16" fill="#e6d6c3"/>' +
        '<ellipse cx="152" cy="164" rx="88" ry="28" fill="#fffdf8" stroke="' + ink + '" stroke-width="3"/>' +
        '<path d="M88 150l54-58 60 58z" fill="#f8dfa4" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M102 150l40-44 46 44" fill="none" stroke="#85c46b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M108 156l34-36 38 36" fill="none" stroke="#ed6d4e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M90 156h112v14c0 6-6 10-12 10H102c-6 0-12-4-12-10z" fill="#f4cf82" stroke="' + ink + '" stroke-width="2.8"/>' +
        '<path d="M214 114h32l-4 54c0 5-5 9-12 9s-12-4-12-9z" fill="#e8f5fb" stroke="' + ink + '" stroke-width="2.8"/>' +
        '<path d="M217 132h26l-3 36c0 3-4 6-10 6s-10-3-10-6z" fill="#ffffff"/>'
      );
    }

    if (cat === 'grill') {
      return (
        '<ellipse cx="160" cy="186" rx="90" ry="16" fill="#e6d6c3"/>' +
        steam +
        '<ellipse cx="160" cy="152" rx="88" ry="34" fill="#fffdf8" stroke="' + ink + '" stroke-width="3"/>' +
        '<ellipse cx="160" cy="152" rx="70" ry="23" fill="#fdf1e3" stroke="#e4cfb6" stroke-width="2"/>' +
        '<path d="M108 138c8-20 34-28 54-16 14-8 40-2 46 16 4 14-8 26-26 24-12 8-40 10-54 0-16 2-24-10-20-24z" fill="#c9693d" stroke="' + ink + '" stroke-width="2.8"/>' +
        '<path d="M124 134c10-6 22-4 28 2M158 136c12-6 24-4 32 4" fill="none" stroke="#f6c496" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="144" cy="148" r="2.2" fill="#fff6d6"/>' +
        '<circle cx="170" cy="144" r="2.2" fill="#fff6d6"/>' +
        '<circle cx="182" cy="152" r="2.2" fill="#fff6d6"/>' +
        '<path d="M196 164c8-8 18-8 22 0-6 8-16 8-22 0z" fill="#7ec06a" stroke="' + ink + '" stroke-width="2"/>'
      );
    }

    // Default cozy bento plate & bowl
    return (
      '<ellipse cx="160" cy="186" rx="86" ry="16" fill="#e6d6c3"/>' +
      steam +
      '<ellipse cx="160" cy="146" rx="84" ry="38" fill="#fffdf8" stroke="' + ink + '" stroke-width="3"/>' +
      '<ellipse cx="160" cy="146" rx="64" ry="27" fill="' + accent + '" fill-opacity="0.12" stroke="' + accent + '" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<path d="M124 134c0-20 18-32 36-32s36 12 36 32z" fill="#fff9ee" stroke="' + ink + '" stroke-width="2.6"/>' +
      '<path d="M118 134h84c0 22-18 32-42 32s-42-10-42-32z" fill="#f5d5a7" stroke="' + ink + '" stroke-width="2.8"/>' +
      '<circle cx="146" cy="122" r="3" fill="#e66b4c"/>' +
      '<circle cx="172" cy="120" r="3" fill="#7bb96a"/>' +
      '<circle cx="160" cy="116" r="2.8" fill="#f4be41"/>' +
      '<path d="M100 170l120-2" stroke="#c39062" stroke-width="4" stroke-linecap="round" opacity="0.7"/>'
    );
  }

  function getFallbackIllustrationDataUrl(dishName, mealType) {
    const cat = classifyDishCategory(dishName);
    const cacheKey = cat + '|' + (mealType || '');
    if (fallbackSvgCache.has(cacheKey)) {
      return fallbackSvgCache.get(cacheKey);
    }
    const meta = CATEGORY_META[cat] || CATEGORY_META.default;
    let bg1 = '#fdf8ef';
    let bg2 = meta.bg2;
    let accent = meta.accent;
    if (cat === 'default') {
      if (mealType === 'breakfast') {
        bg1 = '#fff8ec';
        bg2 = '#f6e4c1';
        accent = '#c47915';
      } else if (mealType === 'dinner') {
        bg1 = '#f7f3fc';
        bg2 = '#e5dbf4';
        accent = '#6a4ca0';
      }
    }

    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">' +
      '<defs>' +
      '<radialGradient id="bg" cx="50%" cy="42%" r="72%">' +
      '<stop offset="0%" stop-color="' + bg1 + '"/>' +
      '<stop offset="100%" stop-color="' + bg2 + '"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<rect width="320" height="240" fill="url(#bg)"/>' +
      '<circle cx="48" cy="46" r="22" fill="#ffffff" fill-opacity="0.38"/>' +
      '<circle cx="276" cy="198" r="28" fill="#ffffff" fill-opacity="0.34"/>' +
      buildStorybookSvgBody(cat, accent) +
      '</svg>';

    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    fallbackSvgCache.set(cacheKey, url);
    return url;
  }

  function getSourceLabel(source) {
    if (source === 'builtin') {
      return '🎨 卡通手绘';
    }
    if (source === 'ai') {
      return '✨ AI 卡通';
    }
    if (source === 'upload') {
      return '📷 本地图片';
    }
    if (source === 'paste') {
      return '📋 剪贴板图片';
    }
    if (source === 'url') {
      return '🔗 网络图片';
    }
    return '🎨 分类插画';
  }

  function getBuiltinCartoonUrl(dishName) {
    const key = normKey(dishName);
    if (!key) {
      return null;
    }
    return BUILTIN_CARTOON_IMAGES[key] || null;
  }

  function getResolvedDishImage(dishName, mealType) {
    const cached = getCachedImage(dishName);
    if (cached) {
      return {
        src: cached.dataUrl,
        source: cached.source,
        label: getSourceLabel(cached.source),
        isCached: true,
        isBuiltin: false
      };
    }
    const builtinUrl = getBuiltinCartoonUrl(dishName);
    if (builtinUrl) {
      return {
        src: builtinUrl,
        source: 'builtin',
        label: getSourceLabel('builtin'),
        isCached: false,
        isBuiltin: true
      };
    }
    return {
      src: getFallbackIllustrationDataUrl(dishName, mealType),
      source: 'fallback',
      label: getSourceLabel('fallback'),
      isCached: false,
      isBuiltin: false
    };
  }

  function openDb() {
    if (dbUnavailable) {
      return Promise.resolve(null);
    }
    if (dbPromise) {
      return dbPromise;
    }
    if (typeof indexedDB === 'undefined' || !indexedDB) {
      dbUnavailable = true;
      return Promise.resolve(null);
    }
    dbPromise = new Promise(function (resolve) {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (ev) {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        };
        req.onsuccess = function (ev) {
          resolve(ev.target.result);
        };
        req.onerror = function () {
          dbUnavailable = true;
          resolve(null);
        };
      } catch (err) {
        dbUnavailable = true;
        resolve(null);
      }
    });
    return dbPromise;
  }

  function hasLocalStorage() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) {
        return false;
      }
      const probe = '__meal_picker_img_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (err) {
      return false;
    }
  }

  function hydrateFromLocalStorage() {
    if (!hasLocalStorage()) {
      return false;
    }
    try {
      const raw = localStorage.getItem(LS_CACHE_KEY);
      if (!raw) {
        return true;
      }
      const rows = JSON.parse(raw);
      if (Array.isArray(rows)) {
        rows.forEach(function (row) {
          if (row && row.key && row.dataUrl && !memoryCache.has(row.key)) {
            memoryCache.set(row.key, {
              key: row.key,
              dataUrl: row.dataUrl,
              source: row.source || 'ai',
              description: typeof row.description === 'string' ? row.description : '',
              updatedAt: row.updatedAt || Date.now()
            });
          }
        });
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function persistToLocalStorage(protectedKey) {
    if (!hasLocalStorage()) {
      return { ok: false, error: 'unavailable' };
    }
    const entries = Array.from(memoryCache.values());
    while (entries.length > 0) {
      try {
        localStorage.setItem(LS_CACHE_KEY, JSON.stringify(entries));
        return { ok: true };
      } catch (err) {
        // Evict oldest non-protected entry on QuotaExceededError and retry
        let victimIdx = -1;
        let oldestTs = Infinity;
        for (let i = 0; i < entries.length; i += 1) {
          if (protectedKey && entries[i].key === protectedKey) {
            continue;
          }
          const ts = entries[i].updatedAt || 0;
          if (ts < oldestTs) {
            oldestTs = ts;
            victimIdx = i;
          }
        }
        if (victimIdx === -1) {
          return { ok: false, error: 'quota' };
        }
        const evicted = entries.splice(victimIdx, 1)[0];
        if (evicted && evicted.key) {
          memoryCache.delete(evicted.key);
        }
      }
    }
    try {
      localStorage.removeItem(LS_CACHE_KEY);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: 'write_failed' };
    }
  }

  function initCache() {
    if (readyPromise) {
      return readyPromise;
    }
    readyPromise = openDb().then(function (db) {
      if (!db) {
        const lsOk = hydrateFromLocalStorage();
        storageBackend = lsOk ? 'localstorage' : 'memory';
        return { ok: lsOk, backend: storageBackend, count: memoryCache.size };
      }
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.getAll();
          req.onsuccess = function () {
            const rows = Array.isArray(req.result) ? req.result : [];
            rows.forEach(function (row) {
              if (row && row.key && row.dataUrl) {
                memoryCache.set(row.key, {
                  key: row.key,
                  dataUrl: row.dataUrl,
                  source: row.source || 'ai',
                  description: typeof row.description === 'string' ? row.description : '',
                  updatedAt: row.updatedAt || Date.now()
                });
              }
            });
            hydrateFromLocalStorage();
            storageBackend = 'indexeddb';
            resolve({ ok: true, backend: storageBackend, count: memoryCache.size });
          };
          req.onerror = function () {
            const lsOk = hydrateFromLocalStorage();
            storageBackend = lsOk ? 'localstorage' : 'memory';
            resolve({ ok: lsOk, backend: storageBackend, count: memoryCache.size });
          };
        } catch (err) {
          const lsOk = hydrateFromLocalStorage();
          storageBackend = lsOk ? 'localstorage' : 'memory';
          resolve({ ok: lsOk, backend: storageBackend, count: memoryCache.size });
        }
      });
    });
    return readyPromise;
  }

  function waitUntilReady() {
    return initCache();
  }

  function getStorageBackend() {
    return storageBackend;
  }

  function getCachedImage(dishName) {
    const key = normKey(dishName);
    if (!key) {
      return null;
    }
    return memoryCache.get(key) || null;
  }

  function getCacheCount() {
    return memoryCache.size;
  }

  function listCachedKeys() {
    return Array.from(memoryCache.keys());
  }

  function saveCachedImage(dishName, dataUrl, meta) {
    const key = normKey(dishName);
    if (!key || !dataUrl) {
      return Promise.resolve({ ok: false });
    }
    const entry = {
      key: key,
      dataUrl: dataUrl,
      source: (meta && meta.source) || 'ai',
      description: meta && typeof meta.description === 'string' ? meta.description : '',
      updatedAt: Date.now()
    };
    memoryCache.set(key, entry);

    return openDb().then(function (db) {
      if (!db) {
        const lsRes = persistToLocalStorage(key);
        storageBackend = lsRes.ok ? 'localstorage' : 'memory';
        return { ok: lsRes.ok, backend: storageBackend, entry: entry };
      }
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.put(entry);
          req.onsuccess = function () {
            resolve({ ok: true, backend: 'indexeddb', entry: entry });
          };
          req.onerror = function () {
            const lsRes = persistToLocalStorage(key);
            resolve({ ok: lsRes.ok, backend: lsRes.ok ? 'localstorage' : 'memory', entry: entry });
          };
        } catch (err) {
          const lsRes = persistToLocalStorage(key);
          resolve({ ok: lsRes.ok, backend: lsRes.ok ? 'localstorage' : 'memory', entry: entry });
        }
      });
    });
  }

  function deleteCachedImage(dishName) {
    const key = normKey(dishName);
    if (!key) {
      return Promise.resolve({ ok: false });
    }
    memoryCache.delete(key);
    return openDb().then(function (db) {
      if (!db) {
        const lsRes = persistToLocalStorage('');
        return { ok: lsRes.ok };
      }
      if (hasLocalStorage()) {
        try {
          if (localStorage.getItem(LS_CACHE_KEY)) {
            persistToLocalStorage('');
          }
        } catch (err) {
          // Ignore secondary cleanup errors
        }
      }
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const req = tx.objectStore(STORE_NAME).delete(key);
          req.onsuccess = function () { resolve({ ok: true }); };
          req.onerror = function () { resolve({ ok: false }); };
        } catch (err) {
          resolve({ ok: false });
        }
      });
    });
  }

  function clearImageCache() {
    memoryCache.clear();
    if (hasLocalStorage()) {
      try {
        localStorage.removeItem(LS_CACHE_KEY);
      } catch (err) {
        // Ignore cleanup errors
      }
    }
    return openDb().then(function (db) {
      if (!db) {
        return { ok: true };
      }
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const req = tx.objectStore(STORE_NAME).clear();
          req.onsuccess = function () { resolve({ ok: true }); };
          req.onerror = function () { resolve({ ok: false }); };
        } catch (err) {
          resolve({ ok: false });
        }
      });
    });
  }

  function blobToDataUrlRaw(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('read_failed')); };
      reader.readAsDataURL(blob);
    });
  }

  function compressImageElementToDataUrl(img, maxW, maxH, quality) {
    const targetW = maxW || 640;
    const targetH = maxH || 480;
    const q = typeof quality === 'number' ? quality : 0.85;

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error('empty_image_dimensions');
    }

    const canvas = document.createElement('canvas');
    const targetRatio = targetW / targetH;
    const srcRatio = srcW / srcH;

    let outW = targetW;
    let outH = targetH;
    if (srcW < targetW && srcH < targetH) {
      if (srcRatio > targetRatio) {
        outH = Math.max(1, Math.round(srcH));
        outW = Math.max(1, Math.round(outH * targetRatio));
      } else {
        outW = Math.max(1, Math.round(srcW));
        outH = Math.max(1, Math.round(outW / targetRatio));
      }
    }
    canvas.width = outW;
    canvas.height = outH;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcRatio > targetRatio) {
      sw = Math.round(srcH * targetRatio);
      sx = Math.round((srcW - sw) / 2);
    } else if (srcRatio < targetRatio) {
      sh = Math.round(srcW / targetRatio);
      sy = Math.round((srcH - sh) / 2);
    }

    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas.toDataURL('image/jpeg', q);
  }

  function compressBlobToDataUrl(blob, maxW, maxH, quality) {
    return new Promise(function (resolve, reject) {
      if (!blob) {
        reject(new Error('empty_blob'));
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = function () {
        try {
          const dataUrl = compressImageElementToDataUrl(img, maxW, maxH, quality);
          URL.revokeObjectURL(objectUrl);
          resolve(dataUrl);
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          blobToDataUrlRaw(blob).then(resolve, reject);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        blobToDataUrlRaw(blob).then(resolve, reject);
      };
      img.src = objectUrl;
    });
  }

  function compressDataUrl(dataUrl, maxW, maxH, quality) {
    return new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () {
        try {
          resolve(compressImageElementToDataUrl(img, maxW, maxH, quality));
        } catch (err) {
          resolve(dataUrl);
        }
      };
      img.onerror = function () {
        resolve(dataUrl);
      };
      img.src = dataUrl;
    });
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || 25000;
    if (typeof AbortController === 'undefined') {
      return fetch(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(function () {
      ctrl.abort();
    }, ms);
    const merged = Object.assign({}, options || {}, { signal: ctrl.signal });
    return fetch(url, merged).finally(function () {
      clearTimeout(timer);
    });
  }

  function parsePollinationsRetrySeconds(text, status) {
    const raw = String(text || '');
    const m = /retry\s+after\s+(\d+)\s*s?/i.exec(raw);
    if (m && Number(m[1]) > 0) {
      return Math.min(180, Number(m[1]));
    }
    if (status === 503) {
      return 12;
    }
    return 45;
  }

  function getFreeCooldownRemainingSeconds() {
    const diff = nextFreeAllowedAt - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  }

  function extractGeminiImageData(json) {
    if (!json || typeof json !== 'object') {
      return null;
    }
    if (json.output_image && typeof json.output_image.data === 'string' && json.output_image.data) {
      return {
        data: json.output_image.data,
        mimeType: json.output_image.mime_type || json.output_image.mimeType || 'image/png'
      };
    }
    if (Array.isArray(json.steps)) {
      for (let i = json.steps.length - 1; i >= 0; i -= 1) {
        const step = json.steps[i];
        if (step && Array.isArray(step.content)) {
          for (let j = step.content.length - 1; j >= 0; j -= 1) {
            const block = step.content[j];
            if (block && block.type === 'image' && typeof block.data === 'string' && block.data) {
              return {
                data: block.data,
                mimeType: block.mime_type || block.mimeType || 'image/png'
              };
            }
          }
        }
      }
    }
    if (Array.isArray(json.outputs)) {
      for (let i = json.outputs.length - 1; i >= 0; i -= 1) {
        const out = json.outputs[i];
        if (out && out.type === 'image' && typeof out.data === 'string' && out.data) {
          return {
            data: out.data,
            mimeType: out.mime_type || out.mimeType || 'image/png'
          };
        }
      }
    }
    if (Array.isArray(json.candidates)) {
      for (let i = 0; i < json.candidates.length; i += 1) {
        const cand = json.candidates[i];
        const parts = cand && cand.content && Array.isArray(cand.content.parts)
          ? cand.content.parts
          : [];
        for (let j = 0; j < parts.length; j += 1) {
          const p = parts[j];
          const inline = p && (p.inlineData || p.inline_data);
          if (inline && typeof inline.data === 'string' && inline.data) {
            return {
              data: inline.data,
              mimeType: inline.mimeType || inline.mime_type || 'image/png'
            };
          }
        }
      }
    }
    return null;
  }

  function translateTextToEnglish(text, options) {
    const clean = String(text || '').trim().replace(/\s+/g, ' ');
    if (!clean) {
      return Promise.resolve('');
    }
    const opts = options && typeof options === 'object' ? options : {};
    if (opts.useDict && DISH_EN_DICT[clean]) {
      return Promise.resolve(DISH_EN_DICT[clean]);
    }
    if (/^[\x00-\x7F]+$/.test(clean)) {
      return Promise.resolve(clean);
    }
    if (translationCache.has(clean)) {
      return Promise.resolve(translationCache.get(clean));
    }
    const maxOutLen = typeof opts.maxOutLen === 'number' && opts.maxOutLen > 0 ? opts.maxOutLen : 500;
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean) + '&langpair=zh-CN|en';
    return fetchWithTimeout(url, { method: 'GET' }, 6000)
      .then(function (res) {
        if (!res.ok) {
          return clean;
        }
        return res.json();
      })
      .then(function (data) {
        const translated = data && data.responseData && typeof data.responseData.translatedText === 'string'
          ? data.responseData.translatedText.trim()
          : '';
        if (translated && translated.length < maxOutLen && !/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translated)) {
          translationCache.set(clean, translated);
          return translated;
        }
        return clean;
      })
      .catch(function () {
        return clean;
      });
  }

  function translateDishNameToEnglish(dishName) {
    return translateTextToEnglish(dishName, { useDict: true, maxOutLen: 120 });
  }

  // Strictly cute hand-drawn cartoon food illustration prompts (NO realistic photos)
  function buildFoodPrompt(dishName, enName, forChineseNativeModel, description) {
    const desc = String(description || '').trim().replace(/\s+/g, ' ').slice(0, 350);
    if (forChineseNativeModel) {
      if (!desc) {
        return '治愈系暖色调手绘卡通美食插画：「' + dishName + '」，日系绘本水彩与细腻暖棕色线条勾勒风格，可爱诱人，冒着小热气，摆放在精致陶瓷餐具中，温暖奶油浅米色简洁背景，构图居中饱满，绝对不要写实照片，无任何文字，无水印';
      }
      return '治愈系暖色调手绘卡通美食插画：「' + dishName + '」，外观与特征：' + desc + '。请严格还原上述食材、颜色、形态与餐具细节；日系绘本水彩与细腻暖棕色线条勾勒风格，可爱诱人，温暖奶油浅米色简洁背景，构图居中饱满，绝对不要写实照片，无任何文字，无水印';
    }
    const subject = enName || dishName;
    if (!desc) {
      return 'cute cozy hand-drawn cartoon food illustration of Chinese dish: ' + subject +
        ', warm Japanese picture book gouache watercolor style, delicate warm brown ink outline, adorable steam wisps, centered ceramic plate or bowl on warm pastel cream background, vibrant kawaii stylized 2D food art, NOT a photograph, not photorealistic, no text, no watermark';
    }
    return 'cute cozy hand-drawn cartoon food illustration of ' + subject +
      ', visual details: ' + desc +
      ', accurately depicting the described ingredients, colors, shape and tableware, warm Japanese picture book gouache watercolor style, delicate warm brown ink outline, centered composition on warm pastel cream background, vibrant kawaii stylized 2D food art, NOT a photograph, not photorealistic, no text, no watermark';
  }

  function generateWithPollinationsFree(dishName, seed, description) {
    const remaining = getFreeCooldownRemainingSeconds();
    if (remaining > 0) {
      return Promise.resolve({
        ok: false,
        code: 'RATE_LIMITED',
        retryAfter: remaining,
        message: '免费卡通生图冷却中，' + remaining + ' 秒后自动生成'
      });
    }

    const descClean = String(description || '').trim().replace(/\s+/g, ' ');
    return Promise.all([
      translateDishNameToEnglish(dishName),
      descClean ? translateTextToEnglish(descClean, { useDict: false, maxOutLen: 480 }) : Promise.resolve('')
    ]).then(function (pair) {
      const enName = pair[0];
      const enDesc = pair[1];
      const prompt = buildFoodPrompt(dishName, enName, false, enDesc);
      const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
        '?width=640&height=480&nologo=true&seed=' + seed;
      return fetchWithTimeout(url, { method: 'GET' }, 30000).then(function (res) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.indexOf('image/') === 0) {
          return res.blob().then(function (blob) {
            return compressBlobToDataUrl(blob, 640, 480, 0.85).then(function (dataUrl) {
              return saveCachedImage(dishName, dataUrl, { source: 'ai', description: descClean }).then(function () {
                return { ok: true, dataUrl: dataUrl, source: 'ai' };
              });
            });
          });
        }
        return res.text().then(function (text) {
          if (res.status === 402 || res.status === 429 || res.status === 503) {
            const retrySec = parsePollinationsRetrySeconds(text, res.status);
            nextFreeAllowedAt = Date.now() + retrySec * 1000;
            return {
              ok: false,
              code: 'RATE_LIMITED',
              retryAfter: retrySec,
              message: '免费卡通生图限流，约 ' + retrySec + ' 秒后自动重试'
            };
          }
          return {
            ok: false,
            code: 'HTTP_ERROR',
            message: '生成失败（HTTP ' + res.status + '）'
          };
        });
      });
    }).catch(function (err) {
      const isAbort = err && err.name === 'AbortError';
      return {
        ok: false,
        code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort ? '生成超时，请稍后重试' : '网络连接失败，请检查网络或切换生图引擎'
      };
    });
  }

  function generateWithPollinationsKey(dishName, settings, seed, description) {
    if (!settings.pollinationsApiKey) {
      return Promise.resolve({
        ok: false,
        code: 'MISSING_KEY',
        message: '请先在「生图设置」中填写 Pollinations API Key'
      });
    }
    const descClean = String(description || '').trim().replace(/\s+/g, ' ');
    return Promise.all([
      translateDishNameToEnglish(dishName),
      descClean ? translateTextToEnglish(descClean, { useDict: false, maxOutLen: 480 }) : Promise.resolve('')
    ]).then(function (pair) {
      const enName = pair[0];
      const enDesc = pair[1];
      const prompt = buildFoodPrompt(dishName, enName, false, enDesc);
      const model = settings.pollinationsModel || 'flux';
      const url = 'https://gen.pollinations.ai/image/' + encodeURIComponent(prompt) +
        '?model=' + encodeURIComponent(model) +
        '&width=640&height=480&seed=' + seed;
      return fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + settings.pollinationsApiKey
        }
      }, 30000).then(function (res) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.indexOf('image/') === 0) {
          return res.blob().then(function (blob) {
            return compressBlobToDataUrl(blob, 640, 480, 0.85).then(function (dataUrl) {
              return saveCachedImage(dishName, dataUrl, { source: 'ai', description: descClean }).then(function () {
                return { ok: true, dataUrl: dataUrl, source: 'ai' };
              });
            });
          });
        }
        return res.text().then(function () {
          return {
            ok: false,
            code: 'HTTP_ERROR',
            message: 'Pollinations 生图失败（HTTP ' + res.status + '），请检查 API Key'
          };
        });
      });
    }).catch(function () {
      return { ok: false, code: 'NETWORK_ERROR', message: '请求 Pollinations 失败，请检查网络或 Key' };
    });
  }

  function extractGeminiErrorMessage(json, status) {
    if (Array.isArray(json) && json[0] && json[0].error && json[0].error.message) {
      return String(json[0].error.message);
    }
    if (json && typeof json === 'object' && json.error && json.error.message) {
      return String(json.error.message);
    }
    return 'HTTP ' + status;
  }

  function safeParseJson(text) {
    if (!text) {
      return null;
    }
    try {
      return JSON.parse(text);
    } catch (err) {
      return null;
    }
  }

  function callGeminiEndpoint(dishName, url, body, apiKey, description) {
    // Only send CORS-allowlisted headers (content-type, x-goog-api-key) — never Api-Revision!
    return fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(body)
    }, 45000).then(function (res) {
      return res.text().then(function (text) {
        const json = safeParseJson(text);
        if (!res.ok) {
          return {
            ok: false,
            code: 'HTTP_ERROR',
            status: res.status,
            message: 'Gemini 生图失败：' + extractGeminiErrorMessage(json, res.status)
          };
        }
        const imgObj = extractGeminiImageData(json);
        if (!imgObj) {
          return { ok: false, code: 'EMPTY_IMAGE', status: res.status, message: 'Gemini 未返回图片数据' };
        }
        const rawDataUrl = 'data:' + imgObj.mimeType + ';base64,' + imgObj.data;
        return compressDataUrl(rawDataUrl, 640, 480, 0.85).then(function (dataUrl) {
          return saveCachedImage(dishName, dataUrl, { source: 'ai', description: description || '' }).then(function () {
            return { ok: true, dataUrl: dataUrl, source: 'ai' };
          });
        });
      });
    });
  }

  function generateWithGemini(dishName, settings, description) {
    if (!settings.geminiApiKey) {
      return Promise.resolve({
        ok: false,
        code: 'MISSING_KEY',
        message: '请先在「生图设置」中填写 Gemini API Key'
      });
    }
    const descClean = String(description || '').trim().replace(/\s+/g, ' ');
    const model = settings.geminiModel || 'gemini-nano-banana-3';
    const zhPrompt = buildFoodPrompt(dishName, '', true, descClean);
    const useInteractions = /^gemini-nano-banana|^gemini-3/i.test(model);

    const interactionsUrl = 'https://generativelanguage.googleapis.com/v1beta/interactions';
    const interactionsBody = { model: model, input: [{ type: 'text', text: zhPrompt }] };

    const generateContentUrl = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    const generateContentBody = {
      contents: [{ parts: [{ text: zhPrompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] }
    };

    const reqPromise = useInteractions
      ? callGeminiEndpoint(dishName, interactionsUrl, interactionsBody, settings.geminiApiKey, descClean)
          .then(function (res) {
            if (!res.ok && (res.status === 400 || res.status === 404)) {
              return callGeminiEndpoint(dishName, generateContentUrl, generateContentBody, settings.geminiApiKey, descClean);
            }
            return res;
          })
      : callGeminiEndpoint(dishName, generateContentUrl, generateContentBody, settings.geminiApiKey, descClean);

    return reqPromise.catch(function (err) {
      if (err && err.name === 'AbortError') {
        return { ok: false, code: 'TIMEOUT', message: 'Gemini 生图超时，请稍后重试' };
      }
      const detail = err && err.message ? err.message : '请检查代理或网络';
      return { ok: false, code: 'NETWORK_ERROR', message: 'Gemini 网络连接失败（' + detail + '）' };
    });
  }

  function generateWithOpenAICompat(dishName, settings, description) {
    if (!settings.openaiApiKey) {
      return Promise.resolve({
        ok: false,
        code: 'MISSING_KEY',
        message: '请先在「生图设置」中填写 API Key'
      });
    }
    const descClean = String(description || '').trim().replace(/\s+/g, ' ');
    const baseUrl = (settings.openaiBaseUrl || 'https://api.siliconflow.cn/v1').replace(/\/+$/, '');
    const model = settings.openaiModel || 'Kwai-Kolors/Kolors';
    const zhPrompt = buildFoodPrompt(dishName, '', true, descClean);

    return fetchWithTimeout(baseUrl + '/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + settings.openaiApiKey
      },
      body: JSON.stringify({
        model: model,
        prompt: zhPrompt,
        n: 1,
        size: '1024x768',
        response_format: 'b64_json'
      })
    }, 45000).then(function (res) {
      return res.json().then(function (json) {
        if (!res.ok) {
          const msg = json && json.error && json.error.message ? json.error.message : ('HTTP ' + res.status);
          return { ok: false, code: 'HTTP_ERROR', message: '生图接口报错：' + msg };
        }
        const first = json && Array.isArray(json.data) ? json.data[0] : null;
        if (!first) {
          return { ok: false, code: 'EMPTY_IMAGE', message: '接口未返回图片数据' };
        }
        if (first.b64_json) {
          const rawDataUrl = 'data:image/png;base64,' + first.b64_json;
          return compressDataUrl(rawDataUrl, 640, 480, 0.85).then(function (dataUrl) {
            return saveCachedImage(dishName, dataUrl, { source: 'ai', description: descClean }).then(function () {
              return { ok: true, dataUrl: dataUrl, source: 'ai' };
            });
          });
        }
        if (first.url) {
          return fetchAndCacheExternalUrl(dishName, first.url, 'ai', descClean);
        }
        return { ok: false, code: 'EMPTY_IMAGE', message: '接口返回格式无法识别' };
      });
    }).catch(function () {
      return { ok: false, code: 'NETWORK_ERROR', message: '请求生图接口失败，请检查地址和网络' };
    });
  }

  function fetchAndCacheExternalUrl(dishName, url, source, description) {
    const meta = {
      source: source || 'url',
      description: typeof description === 'string' ? description : ''
    };
    return fetchWithTimeout(url, { method: 'GET' }, 15000)
      .then(function (res) {
        if (!res.ok) {
          throw new Error('fetch_failed');
        }
        return res.blob();
      })
      .then(function (blob) {
        return compressBlobToDataUrl(blob, 640, 480, 0.85);
      })
      .then(function (dataUrl) {
        return saveCachedImage(dishName, dataUrl, meta).then(function () {
          return { ok: true, dataUrl: dataUrl, source: meta.source };
        });
      })
      .catch(function () {
        return saveCachedImage(dishName, url, meta).then(function () {
          return { ok: true, dataUrl: url, source: meta.source, directUrl: true };
        });
      });
  }

  function generateDishImage(dishName, settings, options) {
    const clean = String(dishName || '').trim();
    if (!clean) {
      return Promise.resolve({ ok: false, code: 'EMPTY', message: '菜品名称为空' });
    }
    const opts = options && typeof options === 'object' ? options : {};
    const desc = typeof opts.description === 'string'
      ? opts.description.trim().replace(/\s+/g, ' ').slice(0, 200)
      : '';

    function proceed() {
      if (!opts.force) {
        const cached = getCachedImage(clean);
        if (cached) {
          return Promise.resolve({ ok: true, dataUrl: cached.dataUrl, source: cached.source, cached: true });
        }
        const builtinUrl = getBuiltinCartoonUrl(clean);
        if (builtinUrl) {
          return Promise.resolve({ ok: true, dataUrl: builtinUrl, source: 'builtin', builtin: true });
        }
      }

      const s = sanitizeImageSettings(settings);
      const seed = opts.seed !== undefined ? opts.seed : (opts.force ? Math.floor(Math.random() * 999999) : hashSeed(clean));

      if (s.provider === 'pollinations_key') {
        return generateWithPollinationsKey(clean, s, seed, desc);
      }
      if (s.provider === 'gemini') {
        return generateWithGemini(clean, s, desc);
      }
      if (s.provider === 'openai_compat') {
        return generateWithOpenAICompat(clean, s, desc);
      }
      return generateWithPollinationsFree(clean, seed, desc);
    }

    if (!opts.force) {
      return waitUntilReady().then(proceed);
    }
    return proceed();
  }

  root.MealPicker = root.MealPicker || {};
  root.MealPicker.Images = {
    DB_NAME: DB_NAME,
    LS_CACHE_KEY: LS_CACHE_KEY,
    STORE_NAME: STORE_NAME,
    DEFAULT_IMAGE_SETTINGS: DEFAULT_IMAGE_SETTINGS,
    BUILTIN_CARTOON_IMAGES: BUILTIN_CARTOON_IMAGES,
    DISH_EN_DICT: DISH_EN_DICT,
    sanitizeImageSettings: sanitizeImageSettings,
    classifyDishCategory: classifyDishCategory,
    getFallbackIllustrationDataUrl: getFallbackIllustrationDataUrl,
    getBuiltinCartoonUrl: getBuiltinCartoonUrl,
    getResolvedDishImage: getResolvedDishImage,
    getSourceLabel: getSourceLabel,
    initCache: initCache,
    waitUntilReady: waitUntilReady,
    getStorageBackend: getStorageBackend,
    getCachedImage: getCachedImage,
    getCacheCount: getCacheCount,
    listCachedKeys: listCachedKeys,
    saveCachedImage: saveCachedImage,
    deleteCachedImage: deleteCachedImage,
    clearImageCache: clearImageCache,
    compressBlobToDataUrl: compressBlobToDataUrl,
    compressDataUrl: compressDataUrl,
    parsePollinationsRetrySeconds: parsePollinationsRetrySeconds,
    getFreeCooldownRemainingSeconds: getFreeCooldownRemainingSeconds,
    extractGeminiImageData: extractGeminiImageData,
    extractGeminiErrorMessage: extractGeminiErrorMessage,
    translateTextToEnglish: translateTextToEnglish,
    translateDishNameToEnglish: translateDishNameToEnglish,
    buildFoodPrompt: buildFoodPrompt,
    generateDishImage: generateDishImage,
    fetchAndCacheExternalUrl: fetchAndCacheExternalUrl
  };
})(typeof window !== 'undefined' ? window : globalThis);
