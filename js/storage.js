(function (root) {
  'use strict';

  const STORAGE_KEY = 'meal_picker_state_v1';
  const IMAGE_SETTINGS_KEY = 'meal_picker_image_settings_v1';
  const SYNC_HASH_PREFIX = '#sync=';
  const MAX_SYNC_HISTORY = 60;

  const MEAL_TO_SHORT = {
    breakfast: 'b',
    lunch: 'l',
    dinner: 'n'
  };

  const SHORT_TO_MEAL = {
    b: 'breakfast',
    l: 'lunch',
    n: 'dinner'
  };

  function getCore() {
    return root.MealPicker && root.MealPicker.Core;
  }

  function getImages() {
    return root.MealPicker && root.MealPicker.Images;
  }

  function hasLocalStorage() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) {
        return false;
      }
      const probeKey = '__meal_picker_probe__';
      localStorage.setItem(probeKey, '1');
      localStorage.removeItem(probeKey);
      return true;
    } catch (err) {
      return false;
    }
  }

  function encodeUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    const encoded = unescape(encodeURIComponent(str));
    const arr = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i += 1) {
      arr[i] = encoded.charCodeAt(i);
    }
    return arr;
  }

  function decodeUtf8Bytes(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    return decodeURIComponent(escape(bin));
  }

  function encodeBase64Url(str) {
    const bytes = encodeUtf8Bytes(String(str || ''));
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  function decodeBase64Url(b64url) {
    let b64 = String(b64url || '')
      .trim()
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return decodeUtf8Bytes(bytes);
  }

  function loadState() {
    const Core = getCore();
    if (!hasLocalStorage()) {
      return {
        state: Core.createDefaultState(),
        storageAvailable: false,
        loadedFromStorage: false
      };
    }

    try {
      const rawText = localStorage.getItem(STORAGE_KEY);
      if (!rawText) {
        const defaults = Core.createDefaultState();
        return {
          state: defaults,
          storageAvailable: true,
          loadedFromStorage: false
        };
      }
      const parsed = JSON.parse(rawText);
      return {
        state: Core.sanitizeState(parsed),
        storageAvailable: true,
        loadedFromStorage: true
      };
    } catch (err) {
      return {
        state: Core.createDefaultState(),
        storageAvailable: true,
        loadedFromStorage: false,
        corrupted: true
      };
    }
  }

  function saveState(state) {
    if (!hasLocalStorage()) {
      return { ok: false, error: 'unavailable' };
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err && err.name ? err.name : 'write_failed' };
    }
  }

  function loadImageSettings() {
    const Images = getImages();
    const fallback = Images
      ? Object.assign({}, Images.DEFAULT_IMAGE_SETTINGS)
      : { provider: 'pollinations_free', autoGenerate: true, promptBeforeGenerate: true };

    if (!hasLocalStorage()) {
      return fallback;
    }
    try {
      const rawText = localStorage.getItem(IMAGE_SETTINGS_KEY);
      if (!rawText) {
        return fallback;
      }
      const parsed = JSON.parse(rawText);
      return Images ? Images.sanitizeImageSettings(parsed) : Object.assign(fallback, parsed);
    } catch (err) {
      return fallback;
    }
  }

  function saveImageSettings(settings) {
    if (!hasLocalStorage()) {
      return { ok: false, error: 'unavailable' };
    }
    try {
      const Images = getImages();
      const cleaned = Images ? Images.sanitizeImageSettings(settings) : settings;
      localStorage.setItem(IMAGE_SETTINGS_KEY, JSON.stringify(cleaned));
      return { ok: true, settings: cleaned };
    } catch (err) {
      return { ok: false, error: err && err.name ? err.name : 'write_failed' };
    }
  }

  function serializeStateJson(state) {
    // Strictly serialize menu & history only — never include image settings / API keys
    return JSON.stringify(state, null, 2);
  }

  function exportStateToJson(state) {
    const Core = getCore();
    const today = Core.getLocalToday();
    const payload = serializeStateJson(state);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'meal-picker-backup-' + today + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 60000);
    return link.download;
  }

  function countTotalDishes(state) {
    if (!state || !state.dishes) {
      return 0;
    }
    return (
      (Array.isArray(state.dishes.breakfast) ? state.dishes.breakfast.length : 0) +
      (Array.isArray(state.dishes.lunch) ? state.dishes.lunch.length : 0) +
      (Array.isArray(state.dishes.dinner) ? state.dishes.dinner.length : 0)
    );
  }

  function compactMealDishes(list) {
    const Core = getCore();
    if (!Array.isArray(list)) {
      return [];
    }
    return list.map(function (dish) {
      const name = Core.cleanDisplayName(dish && dish.name).slice(0, 60);
      const days = Core.sanitizeCooldownDays(dish && dish.cooldownDays, Core.DEFAULT_COOLDOWN_DAYS);
      const desc = Core.sanitizeDishDescription(dish && dish.description);
      if (days === Core.DEFAULT_COOLDOWN_DAYS && !desc) {
        return name;
      }
      if (!desc) {
        return [name, days];
      }
      return [name, days, desc];
    }).filter(function (entry) {
      return typeof entry === 'string' ? Boolean(entry) : Boolean(entry[0]);
    });
  }

  function expandMealDishes(compactList, mealType) {
    const Core = getCore();
    if (!Array.isArray(compactList)) {
      return [];
    }
    return compactList.map(function (item, idx) {
      if (typeof item === 'string') {
        return {
          id: 'sync_' + mealType + '_' + (idx + 1),
          name: item,
          cooldownDays: Core.DEFAULT_COOLDOWN_DAYS,
          description: ''
        };
      }
      if (Array.isArray(item) && item.length >= 1) {
        return {
          id: 'sync_' + mealType + '_' + (idx + 1),
          name: String(item[0] || ''),
          cooldownDays: Core.sanitizeCooldownDays(item[1], Core.DEFAULT_COOLDOWN_DAYS),
          description: Core.sanitizeDishDescription(item[2] || '')
        };
      }
      return null;
    }).filter(Boolean);
  }

  function compactStateForSync(state, options) {
    const Core = getCore();
    const opts = options && typeof options === 'object' ? options : {};
    const includeHistory = opts.includeHistory !== false;
    const maxHistory = typeof opts.maxHistory === 'number' && opts.maxHistory > 0
      ? Math.trunc(opts.maxHistory)
      : MAX_SYNC_HISTORY;
    const clean = Core.sanitizeState(state);

    const payload = {
      v: 1,
      m: includeHistory ? 'full' : 'menu',
      d: {
        b: compactMealDishes(clean.dishes.breakfast),
        l: compactMealDishes(clean.dishes.lunch),
        n: compactMealDishes(clean.dishes.dinner)
      }
    };

    if (includeHistory && Array.isArray(clean.history) && clean.history.length > 0) {
      payload.h = clean.history.slice(0, maxHistory).map(function (rec) {
        const mealCode = MEAL_TO_SHORT[rec.mealType] || 'l';
        const days = Core.sanitizeCooldownDays(rec.cooldownDays, Core.DEFAULT_COOLDOWN_DAYS);
        const picks = Core.sanitizePickCount(rec.pickCount);
        if (days === Core.DEFAULT_COOLDOWN_DAYS && picks === 1) {
          return [rec.date, mealCode, rec.dishName];
        }
        return [rec.date, mealCode, rec.dishName, days, picks];
      });
    }

    return payload;
  }

  function expandCompactSyncPayload(raw) {
    const Core = getCore();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !raw.d || typeof raw.d !== 'object') {
      return { ok: false, error: '同步链接数据结构无效' };
    }
    const mode = raw.m === 'menu' ? 'menu' : 'full';
    const baseTs = Date.now();
    const historyList = Array.isArray(raw.h)
      ? raw.h.map(function (tuple, idx) {
          if (!Array.isArray(tuple) || tuple.length < 3) {
            return null;
          }
          const mealType = SHORT_TO_MEAL[tuple[1]];
          if (!mealType) {
            return null;
          }
          return {
            id: 'sync_hist_' + (idx + 1),
            date: String(tuple[0] || ''),
            mealType: mealType,
            dishName: String(tuple[2] || ''),
            cooldownDays: tuple.length >= 4
              ? Core.sanitizeCooldownDays(tuple[3], Core.DEFAULT_COOLDOWN_DAYS)
              : undefined,
            pickCount: tuple.length >= 5
              ? Core.sanitizePickCount(tuple[4])
              : 1,
            createdAt: baseTs - idx
          };
        }).filter(Boolean)
      : [];

    const stateObj = Core.sanitizeState({
      version: 1,
      dishes: {
        breakfast: expandMealDishes(raw.d.b, 'breakfast'),
        lunch: expandMealDishes(raw.d.l, 'lunch'),
        dinner: expandMealDishes(raw.d.n, 'dinner')
      },
      history: mode === 'menu' ? [] : historyList
    });

    return {
      ok: true,
      mode: mode,
      state: stateObj,
      dishCount: countTotalDishes(stateObj),
      historyCount: stateObj.history.length
    };
  }

  function encodeSyncToken(state, options) {
    const compact = compactStateForSync(state, options);
    return encodeBase64Url(JSON.stringify(compact));
  }

  function getShareBaseUrl(customLocation) {
    const loc = customLocation || (typeof root.location !== 'undefined' ? root.location : null);
    if (!loc || loc.protocol === 'file:') {
      return '';
    }
    if (loc.protocol === 'https:' || loc.protocol === 'http:') {
      return String(loc.origin || '') + String(loc.pathname || '/');
    }
    return '';
  }

  function encodeSyncUrl(state, options, customLocation) {
    const token = encodeSyncToken(state, options);
    const base = getShareBaseUrl(customLocation);
    return base + SYNC_HASH_PREFIX + token;
  }

  function extractSyncTokenFromText(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) {
      return '';
    }
    const hashMatch = /(?:#sync=|sync=)([A-Za-z0-9_-]{8,})/.exec(trimmed);
    if (hashMatch && hashMatch[1]) {
      return hashMatch[1];
    }
    if (/^[A-Za-z0-9_-]{16,}$/.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function parseSyncInput(text) {
    const Core = getCore();
    if (typeof text !== 'string' || !text.trim()) {
      return { ok: false, error: '粘贴内容为空' };
    }
    const trimmed = text.trim();

    // 1. Try #sync=... URL or bare Base64URL sync token first
    const token = extractSyncTokenFromText(trimmed);
    if (token && trimmed.charAt(0) !== '{') {
      try {
        const decodedJson = decodeBase64Url(token);
        const parsedCompact = JSON.parse(decodedJson);
        if (parsedCompact && typeof parsedCompact === 'object' && parsedCompact.d) {
          return expandCompactSyncPayload(parsedCompact);
        }
      } catch (err) {
        return { ok: false, error: '同步链接或口令不完整，请重新复制完整的同步链接' };
      }
    }

    // 2. Fallback to standard JSON backup object
    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: '备份文件格式不正确' };
      }
      if (parsed.d && typeof parsed.d === 'object') {
        return expandCompactSyncPayload(parsed);
      }
      if (!parsed.dishes && !parsed.history) {
        return { ok: false, error: '未找到有效的菜单或记录数据' };
      }
      const cleanState = Core.sanitizeState(parsed);
      return {
        ok: true,
        mode: 'full',
        state: cleanState,
        dishCount: countTotalDishes(cleanState),
        historyCount: cleanState.history.length
      };
    } catch (err) {
      if (token) {
        return { ok: false, error: '同步链接解析失败，请确认复制了完整链接' };
      }
      return { ok: false, error: '未识别的内容，请粘贴本网站复制的同步链接或 JSON 备份' };
    }
  }

  function parseImportedJson(text) {
    const Core = getCore();
    if (typeof text !== 'string' || !text.trim()) {
      return { ok: false, error: '文件内容为空' };
    }
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: '备份文件格式不正确' };
      }
      if (!parsed.dishes && !parsed.history) {
        return { ok: false, error: '未找到有效的菜单或记录数据' };
      }
      return {
        ok: true,
        state: Core.sanitizeState(parsed)
      };
    } catch (err) {
      return { ok: false, error: 'JSON 解析失败，请检查文件是否完整' };
    }
  }

  function applySyncState(currentState, parsedSync, strategy) {
    const Core = getCore();
    const base = Core.sanitizeState(currentState);
    const incoming = Core.sanitizeState(parsedSync && parsedSync.state ? parsedSync.state : parsedSync);
    const syncMode = parsedSync && parsedSync.mode === 'menu' ? 'menu' : 'full';

    // Replace strategy: replace menus, and replace history unless incoming is menu-only
    if (strategy !== 'merge') {
      return Core.sanitizeState({
        version: 1,
        dishes: incoming.dishes,
        history: syncMode === 'menu' ? base.history : incoming.history
      });
    }

    // Merge strategy: keep all existing dishes/records and add missing ones
    const mergedDishes = {
      breakfast: [],
      lunch: [],
      dinner: []
    };

    Core.MEAL_TYPES.forEach(function (meal) {
      const list = base.dishes[meal].map(function (d) {
        return Object.assign({}, d);
      });
      const indexByKey = new Map();
      list.forEach(function (d, idx) {
        indexByKey.set(Core.normalizeDishName(d.name), idx);
      });

      incoming.dishes[meal].forEach(function (incDish) {
        const key = Core.normalizeDishName(incDish.name);
        if (!key) {
          return;
        }
        if (indexByKey.has(key)) {
          const existing = list[indexByKey.get(key)];
          if (!existing.description && incDish.description) {
            existing.description = incDish.description;
          }
          return;
        }
        indexByKey.set(key, list.length);
        list.push(Object.assign({}, incDish));
      });

      mergedDishes[meal] = list;
    });

    let mergedHistory = base.history.slice();
    if (syncMode !== 'menu' && incoming.history.length > 0) {
      const seenSlots = new Set(
        base.history.map(function (r) {
          return r.date + '|' + r.mealType;
        })
      );
      incoming.history.forEach(function (rec) {
        const slotKey = rec.date + '|' + rec.mealType;
        if (!seenSlots.has(slotKey)) {
          seenSlots.add(slotKey);
          mergedHistory.push(Object.assign({}, rec));
        }
      });
    }

    return Core.sanitizeState({
      version: 1,
      dishes: mergedDishes,
      history: mergedHistory
    });
  }

  function isUntouchedDefaultState(state) {
    const Core = getCore();
    if (!state || !state.dishes || (Array.isArray(state.history) && state.history.length > 0)) {
      return false;
    }
    const def = Core.createDefaultState();
    for (let i = 0; i < Core.MEAL_TYPES.length; i += 1) {
      const meal = Core.MEAL_TYPES[i];
      const curList = state.dishes[meal];
      const defList = def.dishes[meal];
      if (!Array.isArray(curList) || curList.length !== defList.length) {
        return false;
      }
      for (let j = 0; j < defList.length; j += 1) {
        if (curList[j].name !== defList[j].name ||
            Core.sanitizeCooldownDays(curList[j].cooldownDays) !== Core.DEFAULT_COOLDOWN_DAYS ||
            Core.sanitizeDishDescription(curList[j].description) !== '') {
          return false;
        }
      }
    }
    return true;
  }

  root.MealPicker = root.MealPicker || {};
  root.MealPicker.Storage = {
    STORAGE_KEY: STORAGE_KEY,
    IMAGE_SETTINGS_KEY: IMAGE_SETTINGS_KEY,
    SYNC_HASH_PREFIX: SYNC_HASH_PREFIX,
    loadState: loadState,
    saveState: saveState,
    loadImageSettings: loadImageSettings,
    saveImageSettings: saveImageSettings,
    serializeStateJson: serializeStateJson,
    exportStateToJson: exportStateToJson,
    parseImportedJson: parseImportedJson,
    encodeBase64Url: encodeBase64Url,
    decodeBase64Url: decodeBase64Url,
    compactStateForSync: compactStateForSync,
    expandCompactSyncPayload: expandCompactSyncPayload,
    encodeSyncToken: encodeSyncToken,
    encodeSyncUrl: encodeSyncUrl,
    parseSyncInput: parseSyncInput,
    applySyncState: applySyncState,
    isUntouchedDefaultState: isUntouchedDefaultState,
    countTotalDishes: countTotalDishes
  };
})(typeof window !== 'undefined' ? window : globalThis);
