(function (root) {
  'use strict';

  const STORAGE_KEY = 'meal_picker_state_v1';
  const IMAGE_SETTINGS_KEY = 'meal_picker_image_settings_v1';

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

  function exportStateToJson(state) {
    const Core = getCore();
    const today = Core.getLocalToday();
    // Strictly export menu & history only — never include image settings / API keys
    const payload = JSON.stringify(state, null, 2);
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

  root.MealPicker = root.MealPicker || {};
  root.MealPicker.Storage = {
    STORAGE_KEY: STORAGE_KEY,
    IMAGE_SETTINGS_KEY: IMAGE_SETTINGS_KEY,
    loadState: loadState,
    saveState: saveState,
    loadImageSettings: loadImageSettings,
    saveImageSettings: saveImageSettings,
    exportStateToJson: exportStateToJson,
    parseImportedJson: parseImportedJson
  };
})(typeof window !== 'undefined' ? window : globalThis);
