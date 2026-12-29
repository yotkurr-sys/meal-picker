(function (root) {
  'use strict';

  const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];

  const MEAL_ORDER = {
    breakfast: 0,
    lunch: 1,
    dinner: 2
  };

  const MEAL_META = {
    breakfast: {
      key: 'breakfast',
      label: '早餐',
      icon: '🌅',
      desc: '元气开启新的一天'
    },
    lunch: {
      key: 'lunch',
      label: '午餐',
      icon: '☀️',
      desc: '午间能量补给站'
    },
    dinner: {
      key: 'dinner',
      label: '晚餐',
      icon: '🌙',
      desc: '温暖治愈的收尾'
    }
  };

  const DEFAULT_COOLDOWN_DAYS = 3;
  const COOLDOWN_DAYS = DEFAULT_COOLDOWN_DAYS;
  const MIN_COOLDOWN_DAYS = 0;
  const MAX_COOLDOWN_DAYS = 365;
  const MAX_DESCRIPTION_LENGTH = 200;
  const MAX_SLOT_PICKS = 2;

  const DEFAULT_DISHES = {
    breakfast: [
      '豆浆油条',
      '小笼包',
      '煎饼果子',
      '皮蛋瘦肉粥',
      '鸡蛋灌饼',
      '三明治配牛奶',
      '热干面',
      '手工馄饨',
      '玉米红薯配水煮蛋'
    ],
    lunch: [
      '番茄炒蛋盖饭',
      '黄焖鸡米饭',
      '兰州牛肉面',
      '宫保鸡丁饭',
      '咖喱鸡排饭',
      '鱼香肉丝盖饭',
      '猪脚饭',
      '酸菜鱼米饭',
      '麻辣香锅',
      '轻食鸡胸肉沙拉'
    ],
    dinner: [
      '清炒时蔬配米饭',
      '紫菜蛋花汤面',
      '红烧排骨饭',
      '虾仁滑蛋盖饭',
      '水饺',
      '菌菇鸡汤粉',
      '青椒肉丝炒饭',
      '寿喜锅',
      '烤鱼配米饭',
      '凉皮肉夹馍'
    ]
  };

  const WEEKDAYS_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const MS_PER_DAY = 86400000;

  let uidCounter = 0;

  function generateId(prefix) {
    uidCounter += 1;
    const rand = Math.random().toString(36).slice(2, 8);
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + uidCounter.toString(36) + '_' + rand;
  }

  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function isValidMealType(mealType) {
    return mealType === 'breakfast' || mealType === 'lunch' || mealType === 'dinner';
  }

  function sanitizeCooldownDays(val, fallback) {
    const fb = typeof fallback === 'number' && Number.isFinite(fallback)
      ? Math.min(MAX_COOLDOWN_DAYS, Math.max(MIN_COOLDOWN_DAYS, Math.trunc(fallback)))
      : DEFAULT_COOLDOWN_DAYS;

    if (val === null || val === undefined || val === '') {
      return fb;
    }
    const num = Number(val);
    if (!Number.isFinite(num)) {
      return fb;
    }
    return Math.min(MAX_COOLDOWN_DAYS, Math.max(MIN_COOLDOWN_DAYS, Math.trunc(num)));
  }

  function formatCooldownBadge(days) {
    const d = sanitizeCooldownDays(days, DEFAULT_COOLDOWN_DAYS);
    return d === 0 ? '不限' : d + '天';
  }

  function sanitizeDishDescription(val) {
    if (typeof val !== 'string') {
      return '';
    }
    return val
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, MAX_DESCRIPTION_LENGTH);
  }

  function sanitizePickCount(val) {
    if (val === null || val === undefined || val === '') {
      return 1;
    }
    const num = Number(val);
    if (!Number.isFinite(num) || num < 1) {
      return 1;
    }
    return Math.min(MAX_SLOT_PICKS, Math.max(1, Math.trunc(num)));
  }

  function parseDateParts(dateStr) {
    if (typeof dateStr !== 'string') {
      return null;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) {
      return null;
    }
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) {
      return null;
    }
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (
      dt.getUTCFullYear() !== y ||
      dt.getUTCMonth() !== m - 1 ||
      dt.getUTCDate() !== d
    ) {
      return null;
    }
    return { y: y, m: m, d: d };
  }

  function formatPartsToISO(y, m, d) {
    return String(y).padStart(4, '0') + '-' + pad2(m) + '-' + pad2(d);
  }

  function getLocalToday(now) {
    const dt = now instanceof Date ? now : new Date();
    return formatPartsToISO(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  }

  function addDays(dateStr, delta) {
    const parts = parseDateParts(dateStr);
    if (!parts || !Number.isFinite(delta)) {
      throw new Error('Invalid dateStr or delta for addDays');
    }
    const wholeDays = Math.trunc(delta);
    const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + wholeDays));
    return formatPartsToISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  function diffCalendarDays(targetDate, baseDate) {
    const t = parseDateParts(targetDate);
    const b = parseDateParts(baseDate);
    if (!t || !b) {
      throw new Error('Invalid dateStr for diffCalendarDays');
    }
    const utcT = Date.UTC(t.y, t.m - 1, t.d);
    const utcB = Date.UTC(b.y, b.m - 1, b.d);
    return Math.round((utcT - utcB) / MS_PER_DAY);
  }

  function formatDateCN(dateStr, referenceYear) {
    const parts = parseDateParts(dateStr);
    if (!parts) {
      return String(dateStr || '');
    }
    const includeYear = typeof referenceYear === 'number' && parts.y !== referenceYear;
    if (includeYear) {
      return parts.y + '年' + parts.m + '月' + parts.d + '日';
    }
    return parts.m + '月' + parts.d + '日';
  }

  function formatDateShort(dateStr) {
    const parts = parseDateParts(dateStr);
    if (!parts) {
      return String(dateStr || '');
    }
    return parts.m + '/' + parts.d;
  }

  function getWeekdayCN(dateStr) {
    const parts = parseDateParts(dateStr);
    if (!parts) {
      return '';
    }
    const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d));
    return WEEKDAYS_CN[dt.getUTCDay()];
  }

  function getDefaultMealByHour(hour) {
    const h = typeof hour === 'number' && Number.isFinite(hour) ? hour : new Date().getHours();
    if (h < 10) {
      return 'breakfast';
    }
    if (h < 15) {
      return 'lunch';
    }
    return 'dinner';
  }

  function normalizeDishName(name) {
    return String(name == null ? '' : name)
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  function cleanDisplayName(name) {
    return String(name == null ? '' : name)
      .trim()
      .replace(/\s+/g, ' ');
  }

  function cloneState(state) {
    return {
      version: 1,
      dishes: {
        breakfast: state.dishes.breakfast.map(function (d) {
          return {
            id: d.id,
            name: d.name,
            cooldownDays: sanitizeCooldownDays(d.cooldownDays),
            description: sanitizeDishDescription(d.description)
          };
        }),
        lunch: state.dishes.lunch.map(function (d) {
          return {
            id: d.id,
            name: d.name,
            cooldownDays: sanitizeCooldownDays(d.cooldownDays),
            description: sanitizeDishDescription(d.description)
          };
        }),
        dinner: state.dishes.dinner.map(function (d) {
          return {
            id: d.id,
            name: d.name,
            cooldownDays: sanitizeCooldownDays(d.cooldownDays),
            description: sanitizeDishDescription(d.description)
          };
        })
      },
      history: state.history.map(function (r) {
        return {
          id: r.id,
          date: r.date,
          mealType: r.mealType,
          dishName: r.dishName,
          cooldownDays: sanitizeCooldownDays(r.cooldownDays),
          pickCount: sanitizePickCount(r.pickCount),
          createdAt: r.createdAt
        };
      })
    };
  }

  function createDefaultDishesForMeal(mealType) {
    const list = DEFAULT_DISHES[mealType] || [];
    return list.map(function (name, idx) {
      return {
        id: 'default_' + mealType + '_' + (idx + 1),
        name: name,
        cooldownDays: DEFAULT_COOLDOWN_DAYS,
        description: ''
      };
    });
  }

  function createDefaultState() {
    return {
      version: 1,
      dishes: {
        breakfast: createDefaultDishesForMeal('breakfast'),
        lunch: createDefaultDishesForMeal('lunch'),
        dinner: createDefaultDishesForMeal('dinner')
      },
      history: []
    };
  }

  function createEmptyState() {
    return {
      version: 1,
      dishes: {
        breakfast: [],
        lunch: [],
        dinner: []
      },
      history: []
    };
  }

  function sortHistory(history) {
    return history.slice().sort(function (a, b) {
      if (a.date !== b.date) {
        return a.date < b.date ? 1 : -1;
      }
      const orderA = MEAL_ORDER[a.mealType] != null ? MEAL_ORDER[a.mealType] : 0;
      const orderB = MEAL_ORDER[b.mealType] != null ? MEAL_ORDER[b.mealType] : 0;
      if (orderA !== orderB) {
        return orderB - orderA;
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  function getDishCooldownDays(state, dishName, preferredMeal) {
    const key = normalizeDishName(dishName);
    if (!key || !state || !state.dishes) {
      return DEFAULT_COOLDOWN_DAYS;
    }

    if (preferredMeal && Array.isArray(state.dishes[preferredMeal])) {
      const hit = state.dishes[preferredMeal].find(function (d) {
        return normalizeDishName(d.name) === key;
      });
      if (hit) {
        return sanitizeCooldownDays(hit.cooldownDays);
      }
    }

    for (let i = 0; i < MEAL_TYPES.length; i += 1) {
      const mealType = MEAL_TYPES[i];
      if (mealType === preferredMeal || !Array.isArray(state.dishes[mealType])) {
        continue;
      }
      const hit = state.dishes[mealType].find(function (d) {
        return normalizeDishName(d.name) === key;
      });
      if (hit) {
        return sanitizeCooldownDays(hit.cooldownDays);
      }
    }

    return DEFAULT_COOLDOWN_DAYS;
  }

  function findCrossMealCooldown(state, normalizedName) {
    if (!normalizedName || !state || !state.dishes) {
      return null;
    }
    for (let i = 0; i < MEAL_TYPES.length; i += 1) {
      const list = state.dishes[MEAL_TYPES[i]];
      if (!Array.isArray(list)) {
        continue;
      }
      const hit = list.find(function (d) {
        return normalizeDishName(d.name) === normalizedName;
      });
      if (hit) {
        return sanitizeCooldownDays(hit.cooldownDays);
      }
    }
    return null;
  }

  function findCrossMealDescription(state, normalizedName) {
    if (!normalizedName || !state || !state.dishes) {
      return '';
    }
    for (let i = 0; i < MEAL_TYPES.length; i += 1) {
      const list = state.dishes[MEAL_TYPES[i]];
      if (!Array.isArray(list)) {
        continue;
      }
      const hit = list.find(function (d) {
        return normalizeDishName(d.name) === normalizedName && sanitizeDishDescription(d.description);
      });
      if (hit) {
        return sanitizeDishDescription(hit.description);
      }
    }
    return '';
  }

  function getDishDescription(state, dishName, preferredMeal) {
    const key = normalizeDishName(dishName);
    if (!key || !state || !state.dishes) {
      return '';
    }

    if (preferredMeal && Array.isArray(state.dishes[preferredMeal])) {
      const hit = state.dishes[preferredMeal].find(function (d) {
        return normalizeDishName(d.name) === key;
      });
      if (hit) {
        const desc = sanitizeDishDescription(hit.description);
        if (desc) {
          return desc;
        }
      }
    }

    for (let i = 0; i < MEAL_TYPES.length; i += 1) {
      const mealType = MEAL_TYPES[i];
      if (mealType === preferredMeal || !Array.isArray(state.dishes[mealType])) {
        continue;
      }
      const hit = state.dishes[mealType].find(function (d) {
        return normalizeDishName(d.name) === key;
      });
      if (hit) {
        const desc = sanitizeDishDescription(hit.description);
        if (desc) {
          return desc;
        }
      }
    }

    return '';
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return createDefaultState();
    }

    const result = createEmptyState();
    const rawDishes = raw.dishes && typeof raw.dishes === 'object' && !Array.isArray(raw.dishes)
      ? raw.dishes
      : null;

    MEAL_TYPES.forEach(function (mealType) {
      if (!rawDishes || !Array.isArray(rawDishes[mealType])) {
        result.dishes[mealType] = createDefaultDishesForMeal(mealType);
        return;
      }
      const seenNames = new Set();
      const seenIds = new Set();
      const cleaned = [];
      rawDishes[mealType].forEach(function (item) {
        const rawName = typeof item === 'string'
          ? item
          : (item && typeof item === 'object' ? item.name : '');
        const displayName = cleanDisplayName(rawName);
        if (!displayName) {
          return;
        }
        const norm = normalizeDishName(displayName);
        if (seenNames.has(norm)) {
          return;
        }
        seenNames.add(norm);
        let id = item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : generateId('dish_' + mealType);
        if (seenIds.has(id)) {
          id = generateId('dish_' + mealType);
        }
        seenIds.add(id);
        const cooldownDays = item && typeof item === 'object'
          ? sanitizeCooldownDays(item.cooldownDays, DEFAULT_COOLDOWN_DAYS)
          : DEFAULT_COOLDOWN_DAYS;
        const description = item && typeof item === 'object'
          ? sanitizeDishDescription(item.description)
          : '';
        cleaned.push({
          id: id,
          name: displayName.slice(0, 60),
          cooldownDays: cooldownDays,
          description: description
        });
      });
      result.dishes[mealType] = cleaned;
    });

    if (Array.isArray(raw.history)) {
      const slotMap = new Map();
      raw.history.forEach(function (entry) {
        if (!entry || typeof entry !== 'object') {
          return;
        }
        if (!parseDateParts(entry.date)) {
          return;
        }
        if (!isValidMealType(entry.mealType)) {
          return;
        }
        const dishName = cleanDisplayName(entry.dishName).slice(0, 60);
        if (!dishName) {
          return;
        }
        const createdAt = typeof entry.createdAt === 'number' && Number.isFinite(entry.createdAt)
          ? entry.createdAt
          : Date.now();
        const id = typeof entry.id === 'string' && entry.id.trim()
          ? entry.id.trim()
          : generateId('hist');
        const cooldownDays = entry.cooldownDays !== undefined
          ? sanitizeCooldownDays(entry.cooldownDays, DEFAULT_COOLDOWN_DAYS)
          : getDishCooldownDays(result, dishName, entry.mealType);
        const slotKey = entry.date + '|' + entry.mealType;
        const existing = slotMap.get(slotKey);
        if (!existing || createdAt >= existing.createdAt) {
          slotMap.set(slotKey, {
            id: id,
            date: entry.date,
            mealType: entry.mealType,
            dishName: dishName,
            cooldownDays: cooldownDays,
            pickCount: sanitizePickCount(entry.pickCount),
            createdAt: createdAt
          });
        }
      });
      result.history = sortHistory(Array.from(slotMap.values()));
    }

    return result;
  }

  function getHistoryRecordForSlot(history, targetDate, targetMeal) {
    if (!Array.isArray(history)) {
      return null;
    }
    for (let i = 0; i < history.length; i += 1) {
      const r = history[i];
      if (r.date === targetDate && r.mealType === targetMeal) {
        return r;
      }
    }
    return null;
  }

  function getSlotPickStatus(history, targetDate, targetMeal) {
    const record = getHistoryRecordForSlot(history, targetDate, targetMeal);
    if (!record) {
      return {
        record: null,
        pickCount: 0,
        maxPicks: MAX_SLOT_PICKS,
        remainingChanges: MAX_SLOT_PICKS - 1,
        isLocked: false,
        canChange: false
      };
    }
    const pickCount = sanitizePickCount(record.pickCount);
    const remainingChanges = Math.max(0, MAX_SLOT_PICKS - pickCount);
    return {
      record: record,
      pickCount: pickCount,
      maxPicks: MAX_SLOT_PICKS,
      remainingChanges: remainingChanges,
      isLocked: pickCount >= MAX_SLOT_PICKS,
      canChange: pickCount < MAX_SLOT_PICKS
    };
  }

  function getCooldownMap(history, targetDate, targetMeal, defaultOrLookup) {
    const map = new Map();
    if (!Array.isArray(history) || !parseDateParts(targetDate)) {
      return map;
    }

    const isFn = typeof defaultOrLookup === 'function';
    const fixedDays = typeof defaultOrLookup === 'number' && Number.isFinite(defaultOrLookup)
      ? sanitizeCooldownDays(defaultOrLookup, DEFAULT_COOLDOWN_DAYS)
      : null;

    for (let i = 0; i < history.length; i += 1) {
      const record = history[i];
      if (!record || !parseDateParts(record.date) || !record.dishName) {
        continue;
      }
      // Exclude the exact same (date, mealType) slot so re-rolling replaces it freely
      if (record.date === targetDate && record.mealType === targetMeal) {
        continue;
      }
      const key = normalizeDishName(record.dishName);
      if (!key) {
        continue;
      }

      let days;
      if (isFn) {
        days = sanitizeCooldownDays(defaultOrLookup(key, record), DEFAULT_COOLDOWN_DAYS);
      } else if (fixedDays !== null) {
        days = fixedDays;
      } else {
        days = sanitizeCooldownDays(record.cooldownDays, DEFAULT_COOLDOWN_DAYS);
      }

      // 0 days means no cooldown at all (always eligible)
      if (days === 0) {
        continue;
      }

      const diff = diffCalendarDays(targetDate, record.date);
      if (diff >= 0 && diff <= days) {
        const existing = map.get(key);
        const shouldReplace =
          !existing ||
          record.date > existing.reasonRecord.date ||
          (record.date === existing.reasonRecord.date &&
            (MEAL_ORDER[record.mealType] || 0) > (MEAL_ORDER[existing.reasonRecord.mealType] || 0));

        if (shouldReplace) {
          const unlockDate = addDays(record.date, days + 1);
          const daysUntilUnlock = (days + 1) - diff;
          map.set(key, {
            key: key,
            reasonRecord: record,
            diff: diff,
            cooldownDays: days,
            unlockDate: unlockDate,
            daysUntilUnlock: daysUntilUnlock
          });
        }
      }
    }

    return map;
  }

  function getEligibleDishes(state, targetDate, targetMeal, cooldownOverride) {
    const dishes = (state && state.dishes && Array.isArray(state.dishes[targetMeal]))
      ? state.dishes[targetMeal]
      : [];
    const history = (state && Array.isArray(state.history)) ? state.history : [];
    const currentSlotRecord = getHistoryRecordForSlot(history, targetDate, targetMeal);

    let cooldownMap;
    if (typeof cooldownOverride === 'number' || typeof cooldownOverride === 'function') {
      cooldownMap = getCooldownMap(history, targetDate, targetMeal, cooldownOverride);
    } else {
      const mealDishDays = new Map();
      dishes.forEach(function (dish) {
        mealDishDays.set(normalizeDishName(dish.name), sanitizeCooldownDays(dish.cooldownDays));
      });
      cooldownMap = getCooldownMap(history, targetDate, targetMeal, function (normKey, record) {
        if (mealDishDays.has(normKey)) {
          return mealDishDays.get(normKey);
        }
        const cross = findCrossMealCooldown(state, normKey);
        if (cross !== null) {
          return cross;
        }
        return sanitizeCooldownDays(record.cooldownDays, DEFAULT_COOLDOWN_DAYS);
      });
    }

    const eligible = [];
    const blocked = [];

    dishes.forEach(function (dish) {
      const key = normalizeDishName(dish.name);
      const dishDays = typeof cooldownOverride === 'number'
        ? sanitizeCooldownDays(cooldownOverride, DEFAULT_COOLDOWN_DAYS)
        : sanitizeCooldownDays(dish.cooldownDays, DEFAULT_COOLDOWN_DAYS);
      if (dishDays === 0) {
        eligible.push(dish);
        return;
      }
      const info = cooldownMap.get(key);
      if (info) {
        blocked.push({
          dish: dish,
          reasonRecord: info.reasonRecord,
          cooldownDays: info.cooldownDays,
          unlockDate: info.unlockDate,
          daysUntilUnlock: info.daysUntilUnlock,
          diff: info.diff
        });
      } else {
        eligible.push(dish);
      }
    });

    let earliestUnlock = null;
    if (eligible.length === 0 && blocked.length > 0) {
      earliestUnlock = blocked.reduce(function (best, cur) {
        if (!best) {
          return cur;
        }
        if (cur.unlockDate < best.unlockDate) {
          return cur;
        }
        return best;
      }, null);
    }

    return {
      eligible: eligible,
      blocked: blocked,
      currentSlotRecord: currentSlotRecord,
      earliestUnlock: earliestUnlock,
      cooldownMap: cooldownMap
    };
  }

  function defaultRandom() {
    if (root && root.crypto && typeof root.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      root.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function pickRandomDish(eligibleDishes, options) {
    if (!Array.isArray(eligibleDishes) || eligibleDishes.length === 0) {
      return { dish: null, wasOnlyChoice: false };
    }
    const opts = options && typeof options === 'object' ? options : {};
    const rng = typeof opts.rng === 'function' ? opts.rng : defaultRandom;
    const excludeKey = opts.excludeName ? normalizeDishName(opts.excludeName) : '';

    let pool = eligibleDishes;
    let wasOnlyChoice = eligibleDishes.length === 1;

    if (excludeKey && eligibleDishes.length > 1) {
      const filtered = eligibleDishes.filter(function (d) {
        return normalizeDishName(d.name) !== excludeKey;
      });
      if (filtered.length > 0) {
        pool = filtered;
        wasOnlyChoice = false;
      }
    }

    const raw = Number(rng());
    const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999999) : 0;
    const index = Math.floor(clamped * pool.length);
    return {
      dish: pool[index],
      wasOnlyChoice: wasOnlyChoice
    };
  }

  function parseDishInputList(rawText) {
    if (typeof rawText !== 'string') {
      return [];
    }
    const parts = rawText.split(/[\r\n,，、;；]+/);
    const seen = new Set();
    const result = [];
    for (let i = 0; i < parts.length; i += 1) {
      const clean = cleanDisplayName(parts[i]).slice(0, 60);
      if (!clean) {
        continue;
      }
      const key = normalizeDishName(clean);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      result.push(clean);
    }
    return result;
  }

  function addDishes(state, mealType, rawInput, cooldownDays, description) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const next = cloneState(state);
    const hasExplicitCooldown = cooldownDays !== undefined && cooldownDays !== null && cooldownDays !== '';
    const explicitDays = hasExplicitCooldown ? sanitizeCooldownDays(cooldownDays, DEFAULT_COOLDOWN_DAYS) : null;
    const explicitDesc = sanitizeDishDescription(description);

    const items = Array.isArray(rawInput)
      ? parseDishInputList(rawInput.join('\n'))
      : parseDishInputList(rawInput);

    const existingKeys = new Set(
      next.dishes[mealType].map(function (d) {
        return normalizeDishName(d.name);
      })
    );

    const added = [];
    const duplicates = [];

    items.forEach(function (name) {
      const key = normalizeDishName(name);
      if (existingKeys.has(key)) {
        duplicates.push(name);
        return;
      }
      existingKeys.add(key);
      const inheritedDays = hasExplicitCooldown
        ? explicitDays
        : (findCrossMealCooldown(next, key) !== null ? findCrossMealCooldown(next, key) : DEFAULT_COOLDOWN_DAYS);
      const inheritedDesc = explicitDesc || findCrossMealDescription(next, key);
      const dish = {
        id: generateId('dish_' + mealType),
        name: name,
        cooldownDays: inheritedDays,
        description: inheritedDesc
      };
      next.dishes[mealType].push(dish);
      added.push(dish);
    });

    return {
      state: next,
      added: added,
      duplicates: duplicates
    };
  }

  function removeDish(state, mealType, dishId) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const next = cloneState(state);
    const beforeLen = next.dishes[mealType].length;
    next.dishes[mealType] = next.dishes[mealType].filter(function (d) {
      return d.id !== dishId;
    });
    return {
      state: next,
      removed: next.dishes[mealType].length < beforeLen
    };
  }

  function renameDish(state, mealType, dishId, newName) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const clean = cleanDisplayName(newName).slice(0, 60);
    if (!clean) {
      return { state: state, ok: false, error: 'empty' };
    }
    const normNew = normalizeDishName(clean);
    const list = state.dishes[mealType];
    const targetIndex = list.findIndex(function (d) {
      return d.id === dishId;
    });
    if (targetIndex === -1) {
      return { state: state, ok: false, error: 'not_found' };
    }
    const conflict = list.some(function (d) {
      return d.id !== dishId && normalizeDishName(d.name) === normNew;
    });
    if (conflict) {
      return { state: state, ok: false, error: 'duplicate' };
    }
    const next = cloneState(state);
    next.dishes[mealType][targetIndex].name = clean;
    return { state: next, ok: true, dish: next.dishes[mealType][targetIndex] };
  }

  function setDishCooldown(state, mealType, dishId, cooldownDays) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const rawNum = Number(cooldownDays);
    if (cooldownDays === null || cooldownDays === undefined || cooldownDays === '' || !Number.isFinite(rawNum)) {
      return { state: state, ok: false, error: 'invalid' };
    }
    const days = sanitizeCooldownDays(rawNum, DEFAULT_COOLDOWN_DAYS);
    const target = state.dishes[mealType].find(function (d) {
      return d.id === dishId;
    });
    if (!target) {
      return { state: state, ok: false, error: 'not_found' };
    }

    const next = cloneState(state);
    const targetKey = normalizeDishName(target.name);
    let syncedCount = 0;
    let updatedDish = null;

    MEAL_TYPES.forEach(function (m) {
      next.dishes[m].forEach(function (d) {
        if (normalizeDishName(d.name) === targetKey) {
          d.cooldownDays = days;
          syncedCount += 1;
          if (m === mealType && d.id === dishId) {
            updatedDish = d;
          }
        }
      });
    });

    return {
      state: next,
      ok: true,
      dish: updatedDish,
      cooldownDays: days,
      syncedCount: syncedCount
    };
  }

  function setDishCooldownByName(state, dishName, cooldownDays) {
    const key = normalizeDishName(dishName);
    if (!key) {
      return { state: state, ok: false, error: 'empty' };
    }
    const rawNum = Number(cooldownDays);
    if (cooldownDays === null || cooldownDays === undefined || cooldownDays === '' || !Number.isFinite(rawNum)) {
      return { state: state, ok: false, error: 'invalid' };
    }
    const days = sanitizeCooldownDays(rawNum, DEFAULT_COOLDOWN_DAYS);
    const next = cloneState(state);
    let syncedCount = 0;
    let updatedDish = null;

    MEAL_TYPES.forEach(function (m) {
      next.dishes[m].forEach(function (d) {
        if (normalizeDishName(d.name) === key) {
          d.cooldownDays = days;
          syncedCount += 1;
          if (!updatedDish) {
            updatedDish = d;
          }
        }
      });
    });

    if (syncedCount === 0) {
      return { state: state, ok: false, error: 'not_found' };
    }
    return {
      state: next,
      ok: true,
      dish: updatedDish,
      cooldownDays: days,
      syncedCount: syncedCount
    };
  }

  function setDishDescription(state, mealType, dishId, description) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const target = state.dishes[mealType].find(function (d) {
      return d.id === dishId;
    });
    if (!target) {
      return { state: state, ok: false, error: 'not_found' };
    }

    const clean = sanitizeDishDescription(description);
    const next = cloneState(state);
    const targetKey = normalizeDishName(target.name);
    let syncedCount = 0;
    let updatedDish = null;

    MEAL_TYPES.forEach(function (m) {
      next.dishes[m].forEach(function (d) {
        if (normalizeDishName(d.name) === targetKey) {
          d.description = clean;
          syncedCount += 1;
          if (m === mealType && d.id === dishId) {
            updatedDish = d;
          }
        }
      });
    });

    return {
      state: next,
      ok: true,
      dish: updatedDish,
      description: clean,
      syncedCount: syncedCount
    };
  }

  function setDishDescriptionByName(state, dishName, description) {
    const key = normalizeDishName(dishName);
    if (!key) {
      return { state: state, ok: false, error: 'empty' };
    }
    const clean = sanitizeDishDescription(description);
    const next = cloneState(state);
    let syncedCount = 0;
    let updatedDish = null;

    MEAL_TYPES.forEach(function (m) {
      next.dishes[m].forEach(function (d) {
        if (normalizeDishName(d.name) === key) {
          d.description = clean;
          syncedCount += 1;
          if (!updatedDish) {
            updatedDish = d;
          }
        }
      });
    });

    if (syncedCount === 0) {
      return { state: state, ok: false, error: 'not_found' };
    }
    return {
      state: next,
      ok: true,
      dish: updatedDish,
      description: clean,
      syncedCount: syncedCount
    };
  }

  function copyDishesBetweenMeals(state, fromMeal, toMeal) {
    if (!isValidMealType(fromMeal) || !isValidMealType(toMeal) || fromMeal === toMeal) {
      return { state: state, addedCount: 0, duplicateCount: 0 };
    }
    const next = cloneState(state);
    const existingKeys = new Set(
      next.dishes[toMeal].map(function (d) {
        return normalizeDishName(d.name);
      })
    );
    let addedCount = 0;
    let duplicateCount = 0;

    state.dishes[fromMeal].forEach(function (srcDish) {
      const key = normalizeDishName(srcDish.name);
      if (existingKeys.has(key)) {
        duplicateCount += 1;
        return;
      }
      existingKeys.add(key);
      next.dishes[toMeal].push({
        id: generateId('dish_' + toMeal),
        name: srcDish.name,
        cooldownDays: sanitizeCooldownDays(srcDish.cooldownDays, DEFAULT_COOLDOWN_DAYS),
        description: sanitizeDishDescription(srcDish.description)
      });
      addedCount += 1;
    });

    return {
      state: next,
      addedCount: addedCount,
      duplicateCount: duplicateCount
    };
  }

  function clearMealDishes(state, mealType) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const next = cloneState(state);
    next.dishes[mealType] = [];
    return next;
  }

  function restoreDefaultDishesForMeal(state, mealType) {
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const next = cloneState(state);
    next.dishes[mealType] = createDefaultDishesForMeal(mealType);
    return next;
  }

  function recordMealSelection(state, date, mealType, dishName, nowTs) {
    if (!parseDateParts(date)) {
      throw new Error('Invalid date: ' + date);
    }
    if (!isValidMealType(mealType)) {
      throw new Error('Invalid mealType: ' + mealType);
    }
    const clean = cleanDisplayName(dishName).slice(0, 60);
    if (!clean) {
      throw new Error('Dish name cannot be empty');
    }
    // Each meal slot (date + mealType) allows 1 initial pick + 1 change (MAX_SLOT_PICKS = 2)
    const existing = getHistoryRecordForSlot(state.history, date, mealType);
    const ts = typeof nowTs === 'number' && Number.isFinite(nowTs) ? nowTs : Date.now();
    if (existing) {
      const prevCount = sanitizePickCount(existing.pickCount);
      if (prevCount >= MAX_SLOT_PICKS) {
        return {
          state: state,
          record: existing,
          alreadySelected: true,
          replaced: false,
          limitReached: true,
          pickCount: prevCount,
          remainingChanges: 0
        };
      }
      const next = cloneState(state);
      next.history = next.history.filter(function (r) {
        return !(r.date === date && r.mealType === mealType);
      });
      const record = {
        id: generateId('hist'),
        date: date,
        mealType: mealType,
        dishName: clean,
        cooldownDays: getDishCooldownDays(state, clean, mealType),
        pickCount: prevCount + 1,
        createdAt: ts
      };
      next.history.push(record);
      next.history = sortHistory(next.history);
      return {
        state: next,
        record: record,
        alreadySelected: false,
        replaced: true,
        limitReached: false,
        pickCount: record.pickCount,
        remainingChanges: Math.max(0, MAX_SLOT_PICKS - record.pickCount)
      };
    }
    const next = cloneState(state);
    const record = {
      id: generateId('hist'),
      date: date,
      mealType: mealType,
      dishName: clean,
      cooldownDays: getDishCooldownDays(state, clean, mealType),
      pickCount: 1,
      createdAt: ts
    };
    next.history.push(record);
    next.history = sortHistory(next.history);
    return {
      state: next,
      record: record,
      alreadySelected: false,
      replaced: false,
      limitReached: false,
      pickCount: 1,
      remainingChanges: MAX_SLOT_PICKS - 1
    };
  }

  function clearMealSelection(state, date, mealType) {
    const next = cloneState(state);
    const beforeLen = next.history.length;
    next.history = next.history.filter(function (r) {
      return !(r.date === date && r.mealType === mealType);
    });
    return {
      state: next,
      removed: next.history.length < beforeLen
    };
  }

  function deleteHistoryEntry(state, recordId) {
    const next = cloneState(state);
    const beforeLen = next.history.length;
    next.history = next.history.filter(function (r) {
      return r.id !== recordId;
    });
    return {
      state: next,
      removed: next.history.length < beforeLen
    };
  }

  const Core = {
    MEAL_TYPES: MEAL_TYPES,
    MEAL_ORDER: MEAL_ORDER,
    MEAL_META: MEAL_META,
    DEFAULT_COOLDOWN_DAYS: DEFAULT_COOLDOWN_DAYS,
    COOLDOWN_DAYS: COOLDOWN_DAYS,
    MIN_COOLDOWN_DAYS: MIN_COOLDOWN_DAYS,
    MAX_COOLDOWN_DAYS: MAX_COOLDOWN_DAYS,
    MAX_DESCRIPTION_LENGTH: MAX_DESCRIPTION_LENGTH,
    MAX_SLOT_PICKS: MAX_SLOT_PICKS,
    DEFAULT_DISHES: DEFAULT_DISHES,
    sanitizeCooldownDays: sanitizeCooldownDays,
    formatCooldownBadge: formatCooldownBadge,
    sanitizeDishDescription: sanitizeDishDescription,
    sanitizePickCount: sanitizePickCount,
    parseDateParts: parseDateParts,
    getLocalToday: getLocalToday,
    addDays: addDays,
    diffCalendarDays: diffCalendarDays,
    formatDateCN: formatDateCN,
    formatDateShort: formatDateShort,
    getWeekdayCN: getWeekdayCN,
    getDefaultMealByHour: getDefaultMealByHour,
    normalizeDishName: normalizeDishName,
    cleanDisplayName: cleanDisplayName,
    createDefaultState: createDefaultState,
    createEmptyState: createEmptyState,
    sanitizeState: sanitizeState,
    getDishCooldownDays: getDishCooldownDays,
    getDishDescription: getDishDescription,
    getHistoryRecordForSlot: getHistoryRecordForSlot,
    getSlotPickStatus: getSlotPickStatus,
    getCooldownMap: getCooldownMap,
    getEligibleDishes: getEligibleDishes,
    pickRandomDish: pickRandomDish,
    parseDishInputList: parseDishInputList,
    addDishes: addDishes,
    removeDish: removeDish,
    renameDish: renameDish,
    setDishCooldown: setDishCooldown,
    setDishCooldownByName: setDishCooldownByName,
    setDishDescription: setDishDescription,
    setDishDescriptionByName: setDishDescriptionByName,
    copyDishesBetweenMeals: copyDishesBetweenMeals,
    clearMealDishes: clearMealDishes,
    restoreDefaultDishesForMeal: restoreDefaultDishesForMeal,
    recordMealSelection: recordMealSelection,
    clearMealSelection: clearMealSelection,
    deleteHistoryEntry: deleteHistoryEntry
  };

  root.MealPicker = root.MealPicker || {};
  root.MealPicker.Core = Core;
})(typeof window !== 'undefined' ? window : globalThis);
