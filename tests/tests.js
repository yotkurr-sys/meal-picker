(function (root) {
  'use strict';

  const Core = root.MealPicker.Core;
  const Images = root.MealPicker.Images;
  const Storage = root.MealPicker.Storage;

  const results = [];
  const pendingPromises = [];

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || 'Assertion failed');
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(
        (message ? message + ': ' : '') +
        'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)
      );
    }
  }

  function runTest(name, fn) {
    try {
      const ret = fn();
      if (ret && typeof ret.then === 'function') {
        const p = ret.then(
          function () { results.push({ name: name, ok: true }); },
          function (err) { results.push({ name: name, ok: false, error: err && err.message ? err.message : String(err) }); }
        );
        pendingPromises.push(p);
      } else {
        results.push({ name: name, ok: true });
      }
    } catch (err) {
      results.push({ name: name, ok: false, error: err && err.message ? err.message : String(err) });
    }
  }

  // 1. Local date formatting & calendar arithmetic across year boundary
  runTest('1. Local date formatting and year-boundary arithmetic', function () {
    const localDt = new Date(2026, 11, 28, 0, 5, 0);
    assertEqual(Core.getLocalToday(localDt), '2026-12-28', 'getLocalToday must use local fields');
    assertEqual(Core.addDays('2026-12-28', 1), '2026-12-29');
    assertEqual(Core.addDays('2026-12-28', 3), '2026-12-31');
    assertEqual(Core.addDays('2026-12-28', 4), '2027-01-01', 'Must cross year boundary cleanly');
    assertEqual(Core.addDays('2027-01-01', -4), '2026-12-28', 'Negative delta across year boundary');
    assertEqual(Core.diffCalendarDays('2027-01-01', '2026-12-28'), 4);
    assertEqual(Core.diffCalendarDays('2026-12-28', '2026-12-28'), 0);
    assertEqual(Core.formatDateCN('2027-01-01', 2026), '2027年1月1日');
    assertEqual(Core.formatDateCN('2026-12-28', 2026), '12月28日');
  });

  // 2. Exact 3-day default cooldown window
  runTest('2. Exact 3-day cooldown boundary (D+0..D+3 blocked, D+4 eligible)', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'lunch', '黄焖鸡米饭, 番茄炒蛋盖饭').state;
    state = Core.addDishes(state, 'dinner', '黄焖鸡米饭, 紫菜蛋花汤面').state;
    state = Core.recordMealSelection(state, '2026-12-28', 'lunch', '黄焖鸡米饭').state;

    const d0Dinner = Core.getEligibleDishes(state, '2026-12-28', 'dinner');
    assertEqual(d0Dinner.eligible.length, 1);
    assertEqual(d0Dinner.eligible[0].name, '紫菜蛋花汤面');
    assertEqual(d0Dinner.blocked.length, 1);
    assertEqual(d0Dinner.blocked[0].unlockDate, '2027-01-01');

    ['2026-12-29', '2026-12-30', '2026-12-31'].forEach(function (dateStr) {
      const info = Core.getEligibleDishes(state, dateStr, 'lunch');
      assertEqual(info.eligible.length, 1, 'Expected 1 eligible on ' + dateStr);
      assertEqual(info.eligible[0].name, '番茄炒蛋盖饭');
      assertEqual(info.blocked.length, 1, 'Expected 1 blocked on ' + dateStr);
      assertEqual(info.blocked[0].dish.name, '黄焖鸡米饭');
      assertEqual(info.blocked[0].unlockDate, '2027-01-01');
    });

    const d4 = Core.getEligibleDishes(state, '2027-01-01', 'lunch');
    assertEqual(d4.eligible.length, 2, 'Dish must unlock on D+4');
    assertEqual(d4.blocked.length, 0);
  });

  // 3. Cross-meal blocking (including case & whitespace normalization)
  runTest('3. Cross-meal blocking across breakfast, lunch, and dinner', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'breakfast', 'Beef Noodle, 豆浆油条').state;
    state = Core.addDishes(state, 'lunch', '  beef   noodle , 宫保鸡丁饭').state;
    state = Core.addDishes(state, 'dinner', 'beef noodle, 水饺').state;

    state = Core.recordMealSelection(state, '2026-12-28', 'lunch', 'Beef Noodle').state;

    const bfNext = Core.getEligibleDishes(state, '2026-12-29', 'breakfast');
    assertEqual(bfNext.blocked.length, 1);
    assertEqual(bfNext.eligible[0].name, '豆浆油条');

    const dnD3 = Core.getEligibleDishes(state, '2026-12-31', 'dinner');
    assertEqual(dnD3.blocked.length, 1);
    assertEqual(dnD3.eligible[0].name, '水饺');

    const bfD4 = Core.getEligibleDishes(state, '2027-01-01', 'breakfast');
    assertEqual(bfD4.blocked.length, 0);
    assertEqual(bfD4.eligible.length, 2);
  });

  // 4. 1 initial pick + 1 change per slot (3rd attempt locked)
  runTest('4. Each meal slot allows 1 pick + 1 change, then blocks the 3rd attempt', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'lunch', '菜A, 菜B, 菜C').state;
    state = Core.addDishes(state, 'dinner', '菜A, 菜B, 菜C').state;

    // 1st pick: allowed, 1 change remaining
    const firstPick = Core.recordMealSelection(state, '2026-12-28', 'lunch', '菜A');
    assertEqual(firstPick.alreadySelected, false);
    assertEqual(firstPick.replaced, false);
    assertEqual(firstPick.limitReached, false);
    assertEqual(firstPick.pickCount, 1);
    assertEqual(firstPick.remainingChanges, 1);
    state = firstPick.state;
    assertEqual(state.history.length, 1);

    const statusAfter1 = Core.getSlotPickStatus(state.history, '2026-12-28', 'lunch');
    assertEqual(statusAfter1.pickCount, 1);
    assertEqual(statusAfter1.canChange, true);
    assertEqual(statusAfter1.isLocked, false);

    // 2nd pick (1st change): replaces 菜A with 菜B and locks the slot
    const secondPick = Core.recordMealSelection(state, '2026-12-28', 'lunch', '菜B');
    assertEqual(secondPick.alreadySelected, false);
    assertEqual(secondPick.replaced, true);
    assertEqual(secondPick.limitReached, false);
    assertEqual(secondPick.pickCount, 2);
    assertEqual(secondPick.remainingChanges, 0);
    state = secondPick.state;
    assertEqual(state.history.length, 1, 'Replacement must keep only 1 history record per slot');
    assertEqual(state.history[0].dishName, '菜B');

    const statusAfter2 = Core.getSlotPickStatus(state.history, '2026-12-28', 'lunch');
    assertEqual(statusAfter2.pickCount, 2);
    assertEqual(statusAfter2.canChange, false);
    assertEqual(statusAfter2.isLocked, true);

    // 3rd pick: must be rejected without modifying state
    const thirdPick = Core.recordMealSelection(state, '2026-12-28', 'lunch', '菜C');
    assertEqual(thirdPick.alreadySelected, true, '3rd pick must be rejected');
    assertEqual(thirdPick.replaced, false);
    assertEqual(thirdPick.limitReached, true, '3rd pick must set limitReached: true');
    assertEqual(thirdPick.record.dishName, '菜B');
    state = thirdPick.state;
    assertEqual(state.history.length, 1);
    assertEqual(state.history[0].dishName, '菜B');

    // On 12-29, only final pick 菜B is blocked; replaced 菜A and rejected 菜C must both remain eligible
    const nextDay = Core.getEligibleDishes(state, '2026-12-29', 'lunch');
    const eligibleNames = nextDay.eligible.map(function (d) { return d.name; });
    assert(eligibleNames.indexOf('菜A') !== -1, 'Replaced pick 菜A must remain eligible');
    assert(eligibleNames.indexOf('菜C') !== -1, 'Rejected pick 菜C must remain eligible');
    assert(eligibleNames.indexOf('菜B') === -1, 'Final pick 菜B must be blocked');
    assertEqual(nextDay.blocked.length, 1);
    assertEqual(nextDay.blocked[0].dish.name, '菜B');

    // A different meal on the same day has its own independent 1+1 budget
    const dinnerPick = Core.recordMealSelection(state, '2026-12-28', 'dinner', '菜C');
    assertEqual(dinnerPick.alreadySelected, false);
    assertEqual(dinnerPick.pickCount, 1);
    assertEqual(dinnerPick.state.history.length, 2);

    // Legacy history record without pickCount migrates to pickCount: 1 (can still change once)
    const legacy = Core.sanitizeState({
      version: 1,
      dishes: { breakfast: [], lunch: [{ id: 'l1', name: '菜A' }, { id: 'l2', name: '菜B' }], dinner: [] },
      history: [{ id: 'h1', date: '2026-12-28', mealType: 'lunch', dishName: '菜A', createdAt: 100 }]
    });
    assertEqual(legacy.history[0].pickCount, 1);
    assertEqual(Core.getSlotPickStatus(legacy.history, '2026-12-28', 'lunch').canChange, true);
  });

  // 5. pickRandomDish soft-excludes excludeName when >= 2 eligible
  runTest('5. pickRandomDish soft-excludes excludeName and handles sole choice', function () {
    const dishes = [{ id: '1', name: '番茄炒蛋' }, { id: '2', name: '黄焖鸡' }];
    const res1 = Core.pickRandomDish(dishes, { excludeName: '番茄炒蛋', rng: function () { return 0; } });
    assertEqual(res1.dish.name, '黄焖鸡');
    assertEqual(res1.wasOnlyChoice, false);

    const single = [{ id: '1', name: '独苗面' }];
    const res2 = Core.pickRandomDish(single, { excludeName: '独苗面', rng: function () { return 0; } });
    assertEqual(res2.dish.name, '独苗面');
    assertEqual(res2.wasOnlyChoice, true);

    const res3 = Core.pickRandomDish([]);
    assertEqual(res3.dish, null);
  });

  // 6. Batch dish input parsing
  runTest('6. parseDishInputList handles mixed separators, trimming, and dedup', function () {
    const raw = '  蛋炒饭、牛肉面，酸辣粉; 蛋炒饭；\n\n  麻辣烫 ,  牛肉面  \r\n盖浇饭 ';
    const parsed = Core.parseDishInputList(raw);
    assertEqual(parsed.length, 5);
    assertEqual(parsed[0], '蛋炒饭');
    assertEqual(parsed[1], '牛肉面');
    assertEqual(parsed[2], '酸辣粉');
    assertEqual(parsed[3], '麻辣烫');
    assertEqual(parsed[4], '盖浇饭');
  });

  // 7. Duplicate prevention on addDishes and renameDish
  runTest('7. Duplicate prevention on addDishes and renameDish', function () {
    let state = Core.createEmptyState();
    const add1 = Core.addDishes(state, 'breakfast', '小笼包, 豆浆');
    state = add1.state;
    assertEqual(add1.added.length, 2);
    assertEqual(add1.duplicates.length, 0);

    const add2 = Core.addDishes(state, 'breakfast', '小笼包、油条');
    state = add2.state;
    assertEqual(add2.added.length, 1);
    assertEqual(add2.added[0].name, '油条');
    assertEqual(add2.duplicates.length, 1);
    assertEqual(add2.duplicates[0], '小笼包');

    const soyId = state.dishes.breakfast[1].id;
    const dupRename = Core.renameDish(state, 'breakfast', soyId, ' 小笼包 ');
    assertEqual(dupRename.ok, false);
    assertEqual(dupRename.error, 'duplicate');

    const emptyRename = Core.renameDish(state, 'breakfast', soyId, '   ');
    assertEqual(emptyRename.ok, false);
    assertEqual(emptyRename.error, 'empty');

    const okRename = Core.renameDish(state, 'breakfast', soyId, '无糖豆浆');
    assertEqual(okRename.ok, true);
    assertEqual(okRename.dish.name, '无糖豆浆');
  });

  // 8. Deleting dish preserves cooldown; deleting history releases cooldown
  runTest('8. Dish deletion keeps history cooldown; history deletion unlocks immediately', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'dinner', '水饺, 烤鱼').state;
    const recRes = Core.recordMealSelection(state, '2026-12-28', 'dinner', '水饺');
    state = recRes.state;
    const recordId = recRes.record.id;
    const dumplingId = state.dishes.dinner[0].id;

    state = Core.removeDish(state, 'dinner', dumplingId).state;
    assertEqual(state.dishes.dinner.length, 1);
    state = Core.addDishes(state, 'dinner', '水饺').state;

    const d2Blocked = Core.getEligibleDishes(state, '2026-12-30', 'dinner');
    assertEqual(d2Blocked.blocked.length, 1);
    assertEqual(d2Blocked.blocked[0].dish.name, '水饺');

    state = Core.deleteHistoryEntry(state, recordId).state;
    const d2Cleared = Core.getEligibleDishes(state, '2026-12-30', 'dinner');
    assertEqual(d2Cleared.blocked.length, 0);
    assertEqual(d2Cleared.eligible.length, 2);
  });

  // 9. All-dishes-in-cooldown exhaustion reports earliestUnlock accurately
  runTest('9. All dishes in cooldown returns accurate earliestUnlock', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'dinner', '菜1, 菜2').state;
    state = Core.recordMealSelection(state, '2026-12-27', 'dinner', '菜1').state;
    state = Core.recordMealSelection(state, '2026-12-28', 'dinner', '菜2').state;

    const info = Core.getEligibleDishes(state, '2026-12-29', 'dinner');
    assertEqual(info.eligible.length, 0);
    assertEqual(info.blocked.length, 2);
    assert(info.earliestUnlock !== null, 'earliestUnlock should be populated');
    assertEqual(info.earliestUnlock.dish.name, '菜1');
    assertEqual(info.earliestUnlock.unlockDate, '2026-12-31');
  });

  // 10. sanitizeState and parseImportedJson handle malformed/XSS inputs cleanly
  runTest('10. sanitizeState handles malformed JSON and keeps XSS strings as inert data', function () {
    const fallback1 = Core.sanitizeState(null);
    assertEqual(fallback1.dishes.breakfast.length, Core.DEFAULT_DISHES.breakfast.length);

    const fallback2 = Core.sanitizeState('broken');
    assertEqual(fallback2.dishes.lunch.length, Core.DEFAULT_DISHES.lunch.length);

    const dirty = {
      dishes: {
        breakfast: ['<img src=x onerror=alert(1)>', '', '豆浆', '豆浆'],
        lunch: [{ id: 'a1', name: '炒饭' }, { bad: true }],
        dinner: []
      },
      history: [
        { date: '2026-12-28', mealType: 'lunch', dishName: '炒饭', createdAt: 100 },
        { date: '2026-12-28', mealType: 'lunch', dishName: '面条', createdAt: 200 },
        { date: 'bad-date', mealType: 'lunch', dishName: '无效' },
        { date: '2026-12-28', mealType: 'snack', dishName: '无效餐次' }
      ]
    };
    const clean = Core.sanitizeState(dirty);
    assertEqual(clean.dishes.breakfast.length, 2);
    assertEqual(clean.dishes.breakfast[0].name, '<img src=x onerror=alert(1)>');
    assertEqual(clean.dishes.lunch.length, 1);
    assertEqual(clean.dishes.dinner.length, 0);
    assertEqual(clean.history.length, 1, 'Latest duplicate slot wins; invalid entries dropped');
    assertEqual(clean.history[0].dishName, '面条');

    const badImport = Storage.parseImportedJson('{not json');
    assertEqual(badImport.ok, false);
  });

  // 11. Per-dish customizable cooldown days (0=unlimited, 1, 5, cross-meal sync)
  runTest('11. Per-dish cooldown (0=unlimited, 5 days across year boundary, cross-meal sync)', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'lunch', '常吃蛋炒饭', 0).state;
    state = Core.addDishes(state, 'lunch', '重口烤鱼', 5).state;
    state = Core.addDishes(state, 'dinner', '重口烤鱼', 3).state;
    state = Core.addDishes(state, 'lunch', '普通面条', 1).state;

    // Sync 重口烤鱼 across lunch & dinner to 5 days
    const fishId = state.dishes.lunch.find(function (d) { return d.name === '重口烤鱼'; }).id;
    const syncRes = Core.setDishCooldown(state, 'lunch', fishId, 5);
    state = syncRes.state;
    assertEqual(syncRes.ok, true);
    assertEqual(syncRes.syncedCount, 2, 'Same-name dish across meals must sync');
    assertEqual(state.dishes.dinner[0].cooldownDays, 5);

    // Record selections on 2026-12-28
    state = Core.recordMealSelection(state, '2026-12-28', 'breakfast', '常吃蛋炒饭').state;
    state = Core.recordMealSelection(state, '2026-12-28', 'lunch', '重口烤鱼').state;
    state = Core.recordMealSelection(state, '2026-12-28', 'dinner', '普通面条').state;

    // 0-day dish must ALWAYS be eligible even on same day other meal
    const sameDayLunch = Core.getEligibleDishes(state, '2026-12-28', 'lunch');
    assert(sameDayLunch.eligible.some(function (d) { return d.name === '常吃蛋炒饭'; }), '0-day dish must stay eligible on same day');

    // 1-day dish blocked on 12-29, unlocked on 12-30
    const d1 = Core.getEligibleDishes(state, '2026-12-29', 'lunch');
    assert(d1.blocked.some(function (b) { return b.dish.name === '普通面条' && b.unlockDate === '2026-12-30'; }));
    const d2 = Core.getEligibleDishes(state, '2026-12-30', 'lunch');
    assert(d2.eligible.some(function (d) { return d.name === '普通面条'; }));

    // 5-day dish blocked through 2027-01-02 (D+5), unlocked on 2027-01-03 (D+6)
    const d5Lunch = Core.getEligibleDishes(state, '2027-01-02', 'lunch');
    assert(d5Lunch.blocked.some(function (b) { return b.dish.name === '重口烤鱼' && b.unlockDate === '2027-01-03'; }));
    const d5Dinner = Core.getEligibleDishes(state, '2027-01-02', 'dinner');
    assert(d5Dinner.blocked.some(function (b) { return b.dish.name === '重口烤鱼'; }));

    const d6Lunch = Core.getEligibleDishes(state, '2027-01-03', 'lunch');
    assert(d6Lunch.eligible.some(function (d) { return d.name === '重口烤鱼'; }));
  });

  // 12. Legacy migration & copyDishesBetweenMeals preserve cooldownDays
  runTest('12. Legacy migration defaults missing cooldownDays to 3 and clamps range 0..365', function () {
    const legacy = {
      version: 1,
      dishes: {
        breakfast: [{ id: 'b1', name: '豆浆' }, { id: 'b2', name: '油条', cooldownDays: 999 }, { id: 'b3', name: '包子', cooldownDays: -5 }],
        lunch: [{ id: 'l1', name: '咖喱饭', cooldownDays: 7 }],
        dinner: []
      },
      history: []
    };
    const migrated = Core.sanitizeState(legacy);
    assertEqual(migrated.dishes.breakfast[0].cooldownDays, 3);
    assertEqual(migrated.dishes.breakfast[1].cooldownDays, 365);
    assertEqual(migrated.dishes.breakfast[2].cooldownDays, 0);
    assertEqual(migrated.dishes.lunch[0].cooldownDays, 7);

    const copied = Core.copyDishesBetweenMeals(migrated, 'lunch', 'dinner');
    assertEqual(copied.addedCount, 1);
    assertEqual(copied.state.dishes.dinner[0].cooldownDays, 7, 'copy must preserve custom cooldownDays');
  });

  // 13. Images utility helpers
  runTest('13. Images helpers: retry parser, Gemini extractor, category classifier, settings sanitizer', function () {
    assertEqual(Images.parsePollinationsRetrySeconds('{"message":"Retry after 28s"}', 402), 28);
    assertEqual(Images.parsePollinationsRetrySeconds('limit hit', 503), 12);
    assertEqual(Images.parsePollinationsRetrySeconds('limit hit', 402), 45);

    const g1 = Images.extractGeminiImageData({ output_image: { data: 'AAA', mime_type: 'image/webp' } });
    assertEqual(g1.data, 'AAA');
    assertEqual(g1.mimeType, 'image/webp');

    const g2 = Images.extractGeminiImageData({
      steps: [{ type: 'model_output', content: [{ type: 'text', text: 'ok' }, { type: 'image', data: 'BBB', mime_type: 'image/png' }] }]
    });
    assertEqual(g2.data, 'BBB');

    const g3 = Images.extractGeminiImageData({ outputs: [{ type: 'image', data: 'CCC' }] });
    assertEqual(g3.data, 'CCC');
    assertEqual(g3.mimeType, 'image/png');

    const g4 = Images.extractGeminiImageData({
      candidates: [{ content: { parts: [{ inlineData: { data: 'DDD', mimeType: 'image/jpeg' } }] } }]
    });
    assertEqual(g4.data, 'DDD');
    assertEqual(g4.mimeType, 'image/jpeg');

    assertEqual(Images.extractGeminiErrorMessage({ error: { message: 'bad key' } }, 401), 'bad key');
    assertEqual(Images.extractGeminiErrorMessage([{ error: { message: 'array err' } }], 401), 'array err');
    assertEqual(Images.extractGeminiErrorMessage(null, 500), 'HTTP 500');

    assertEqual(Images.classifyDishCategory('兰州牛肉面'), 'noodle');
    assertEqual(Images.classifyDishCategory('番茄炒蛋盖饭'), 'rice');
    assertEqual(Images.classifyDishCategory('皮蛋瘦肉粥'), 'porridge');
    assertEqual(Images.classifyDishCategory('轻食鸡胸肉沙拉'), 'salad');
    assertEqual(Images.classifyDishCategory('小笼包'), 'dumpling');
    assertEqual(Images.classifyDishCategory('麻辣香锅'), 'hotpot');
    assertEqual(Images.classifyDishCategory('鸡蛋灌饼'), 'pastry');
    assertEqual(Images.classifyDishCategory('烤鱼'), 'grill');

    const badSettings = Images.sanitizeImageSettings({ provider: 'hacked', geminiApiKey: '  key123  ' });
    assertEqual(badSettings.provider, 'pollinations_free');
    assertEqual(badSettings.geminiApiKey, 'key123');
    assertEqual(Images.DEFAULT_IMAGE_SETTINGS.geminiModel, 'gemini-nano-banana-3');
    assertEqual(Images.sanitizeImageSettings({ geminiModel: 'gemini-nano-banana-2.1', geminiApiKey: '' }).geminiModel, 'gemini-nano-banana-3');
    assertEqual(Images.sanitizeImageSettings({ geminiModel: 'gemini-nano-banana-2.1', geminiApiKey: 'AIza123' }).geminiModel, 'gemini-nano-banana-2.1');
    assertEqual(Images.DEFAULT_IMAGE_SETTINGS.wikiFallbackOnLimit, undefined, 'Must not include Wikipedia realistic fallback');

    const zhPrompt = Images.buildFoodPrompt('红烧肉', '', true);
    assert(zhPrompt.indexOf('卡通') !== -1 && zhPrompt.indexOf('不要写实照片') !== -1, 'ZH prompt must enforce cartoon style');
    const enPrompt = Images.buildFoodPrompt('红烧肉', 'braised pork belly', false);
    assert(/cartoon/i.test(enPrompt) && /NOT a photograph/i.test(enPrompt), 'EN prompt must enforce cartoon style');
  });

  // 14. Default dish dictionary, bundled Nano Banana cartoon art, priority & API key isolation
  runTest('14. Default dishes have EN prompts & SVG fallback; 12 bundled Nano Banana arts; cache > builtin > SVG', function () {
    Core.MEAL_TYPES.forEach(function (meal) {
      Core.DEFAULT_DISHES[meal].forEach(function (name) {
        assert(Boolean(Images.DISH_EN_DICT[name]), 'Missing EN prompt dict entry for ' + name);
        const svgUrl = Images.getFallbackIllustrationDataUrl(name, meal);
        assert(svgUrl.indexOf('data:image/svg+xml') === 0, 'Invalid SVG fallback for ' + name);
      });
    });

    const builtinKeys = Object.keys(Images.BUILTIN_CARTOON_IMAGES);
    assert(builtinKeys.length >= 12, 'Expected at least 12 bundled Nano Banana cartoon images');
    builtinKeys.forEach(function (name) {
      const builtinPath = Images.BUILTIN_CARTOON_IMAGES[name];
      assert(typeof builtinPath === 'string' && /^images\/(bf|ln|dn)_\d{2}\.jpg$/.test(builtinPath), 'Invalid builtin cartoon image path for ' + name);
    });

    // Resolution priority: builtin -> SVG for unbundled/unknown dishes
    const rBuiltin1 = Images.getResolvedDishImage('豆浆油条', 'breakfast');
    assertEqual(rBuiltin1.isBuiltin, true);
    assertEqual(rBuiltin1.source, 'builtin');
    assertEqual(rBuiltin1.src, 'images/bf_01.jpg');

    const rBuiltin2 = Images.getResolvedDishImage('番茄炒蛋盖饭', 'lunch');
    assertEqual(rBuiltin2.isBuiltin, true);
    assertEqual(rBuiltin2.source, 'builtin');
    assertEqual(rBuiltin2.src, 'images/ln_01.jpg');

    const rFallback = Images.getResolvedDishImage('神秘外星料理', 'lunch');
    assertEqual(rFallback.isBuiltin, false);
    assertEqual(rFallback.isCached, false);
    assertEqual(rFallback.source, 'fallback');
    assert(rFallback.src.indexOf('data:image/svg+xml') === 0);

    const defState = Core.createDefaultState();
    const stateJson = JSON.stringify(defState);
    assert(stateJson.indexOf('geminiApiKey') === -1);
    assert(stateJson.indexOf('openaiApiKey') === -1);
    assert(stateJson.indexOf('pollinationsApiKey') === -1);
  });

  // 15. Image cache persistence & zero redundant regeneration
  runTest('15. Cached generated image resolves immediately and skips regeneration', function () {
    const testName = '测试缓存菜';
    const mockData = 'data:image/jpeg;base64,AAAA';
    return Images.saveCachedImage(testName, mockData, { source: 'ai' })
      .then(function (saveRes) {
        assertEqual(saveRes.ok, true, 'saveCachedImage must succeed');
        const resolved = Images.getResolvedDishImage(testName, 'lunch');
        assertEqual(resolved.isCached, true);
        assertEqual(resolved.source, 'ai');
        assertEqual(resolved.src, mockData);
        return Images.generateDishImage(testName, Images.DEFAULT_IMAGE_SETTINGS, { force: false });
      })
      .then(function (genRes) {
        assertEqual(genRes.ok, true);
        assertEqual(genRes.cached, true, 'Must serve cached image without regenerating');
        assertEqual(genRes.dataUrl, mockData);
        return Images.deleteCachedImage(testName);
      })
      .then(function () {
        const afterDel = Images.getResolvedDishImage(testName, 'lunch');
        assertEqual(afterDel.isCached, false);
        assertEqual(afterDel.source, 'fallback');
      });
  });

  // 16. Per-dish appearance description persistence, sync & migration
  runTest('16. Dish description sanitization, cross-meal sync, copy, and legacy migration', function () {
    assertEqual(Core.sanitizeDishDescription('  红油   汤底\n配香菜  '), '红油 汤底 配香菜');
    assertEqual(Core.sanitizeDishDescription(null), '');
    const tooLong = '菜'.repeat(250);
    assertEqual(Core.sanitizeDishDescription(tooLong).length, Core.MAX_DESCRIPTION_LENGTH);

    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'lunch', '酸辣粉', 3, '  红油宽粉  配花生米 ').state;
    assertEqual(state.dishes.lunch[0].description, '红油宽粉 配花生米');

    // Adding same dish name in dinner without explicit desc should inherit cross-meal description
    state = Core.addDishes(state, 'dinner', '酸辣粉', 3).state;
    assertEqual(state.dishes.dinner[0].description, '红油宽粉 配花生米', 'Should inherit cross-meal description');

    // Updating description by name syncs across all meals
    const syncRes = Core.setDishDescriptionByName(state, '酸辣粉', '白瓷大碗，红油发亮，加香菜和炸黄豆');
    assertEqual(syncRes.ok, true);
    assertEqual(syncRes.syncedCount, 2);
    state = syncRes.state;
    assertEqual(Core.getDishDescription(state, '酸辣粉', 'lunch'), '白瓷大碗，红油发亮，加香菜和炸黄豆');
    assertEqual(Core.getDishDescription(state, '酸辣粉', 'dinner'), '白瓷大碗，红油发亮，加香菜和炸黄豆');

    // copyDishesBetweenMeals preserves description
    const copied = Core.copyDishesBetweenMeals(state, 'lunch', 'breakfast');
    assertEqual(copied.addedCount, 1);
    assertEqual(copied.state.dishes.breakfast[0].description, '白瓷大碗，红油发亮，加香菜和炸黄豆');

    // Legacy state without description migrates cleanly to empty string
    const legacy = Core.sanitizeState({
      version: 1,
      dishes: {
        breakfast: [{ id: 'b1', name: '豆浆' }],
        lunch: [],
        dinner: []
      },
      history: []
    });
    assertEqual(legacy.dishes.breakfast[0].description, '');
  });

  // 17. Image prompt builder with description & promptBeforeGenerate default
  runTest('17. buildFoodPrompt embeds description in ZH/EN and promptBeforeGenerate defaults true', function () {
    const zhBase = Images.buildFoodPrompt('红烧肉', '', true);
    const zhBaseEmpty = Images.buildFoodPrompt('红烧肉', '', true, '   ');
    assertEqual(zhBaseEmpty, zhBase, 'Empty description must keep baseline ZH prompt');

    const zhDesc = Images.buildFoodPrompt('红烧肉', '', true, '色泽红亮方肉块，摆在白瓷盘上撒葱花');
    assert(zhDesc.indexOf('色泽红亮方肉块，摆在白瓷盘上撒葱花') !== -1, 'ZH prompt must embed description');
    assert(zhDesc.indexOf('绝对不要写实照片') !== -1, 'ZH prompt must keep cartoon guardrail');

    const enBase = Images.buildFoodPrompt('红烧肉', 'braised pork belly', false);
    const enBaseEmpty = Images.buildFoodPrompt('红烧肉', 'braised pork belly', false, '');
    assertEqual(enBaseEmpty, enBase, 'Empty description must keep baseline EN prompt');

    const enDesc = Images.buildFoodPrompt('红烧肉', 'braised pork belly', false, 'glossy cube pork with green onions on white plate');
    assert(enDesc.indexOf('glossy cube pork with green onions on white plate') !== -1, 'EN prompt must embed description');
    assert(/NOT a photograph/i.test(enDesc), 'EN prompt must keep cartoon guardrail');

    // promptBeforeGenerate defaults to true even on legacy settings objects, and respects explicit false
    assertEqual(Images.DEFAULT_IMAGE_SETTINGS.promptBeforeGenerate, true);
    assertEqual(Images.sanitizeImageSettings({}).promptBeforeGenerate, true);
    assertEqual(Images.sanitizeImageSettings({ promptBeforeGenerate: false }).promptBeforeGenerate, false);
    assertEqual(Images.sanitizeImageSettings({ promptBeforeGenerate: true }).promptBeforeGenerate, true);
  });

  // 18. Cross-device #sync=... URL codec round-trip (full & menu-only, WeChat text wrapper, key isolation)
  runTest('18. Cross-device #sync=... URL round-trip preserves menus, custom cooldowns, descriptions, and lock counts', function () {
    let state = Core.createEmptyState();
    state = Core.addDishes(state, 'breakfast', '煎饼果子', 0, '金黄酥脆加薄脆和生菜').state;
    state = Core.addDishes(state, 'lunch', '螺蛳粉', 7, '红油汤底配炸腐竹酸笋').state;
    state = Core.addDishes(state, 'lunch', '番茄炒蛋盖饭', 3).state;
    state = Core.addDishes(state, 'dinner', '寿喜锅', 5).state;

    // 1st pick + 1st change -> pickCount = 2 (locked)
    state = Core.recordMealSelection(state, '2026-12-29', 'lunch', '番茄炒蛋盖饭').state;
    state = Core.recordMealSelection(state, '2026-12-29', 'lunch', '螺蛳粉').state;

    const fakeLoc = { protocol: 'https:', origin: 'https://meal-picker.pages.dev', pathname: '/' };
    const fullUrl = Storage.encodeSyncUrl(state, { includeHistory: true }, fakeLoc);
    assert(fullUrl.indexOf('https://meal-picker.pages.dev/#sync=') === 0, 'Must build clean #sync= URL');
    assert(fullUrl.indexOf('geminiApiKey') === -1, 'Sync URL must never leak API keys');

    // Should parse even when surrounded by extra chat text
    const chatWrapped = '这是我的选饭同步链接：' + fullUrl + ' 点开或粘贴就能同步！';
    const parsedFull = Storage.parseSyncInput(chatWrapped);
    assertEqual(parsedFull.ok, true);
    assertEqual(parsedFull.mode, 'full');
    assertEqual(parsedFull.dishCount, 4);
    assertEqual(parsedFull.historyCount, 1);
    assertEqual(parsedFull.state.dishes.breakfast[0].cooldownDays, 0);
    assertEqual(parsedFull.state.dishes.breakfast[0].description, '金黄酥脆加薄脆和生菜');
    assertEqual(parsedFull.state.dishes.lunch[0].cooldownDays, 7);
    assertEqual(parsedFull.state.history[0].dishName, '螺蛳粉');
    assertEqual(parsedFull.state.history[0].pickCount, 2, 'Locked pickCount=2 must survive sync');

    // Menu-only mode excludes history
    const menuUrl = Storage.encodeSyncUrl(state, { includeHistory: false }, fakeLoc);
    const parsedMenu = Storage.parseSyncInput(menuUrl);
    assertEqual(parsedMenu.ok, true);
    assertEqual(parsedMenu.mode, 'menu');
    assertEqual(parsedMenu.dishCount, 4);
    assertEqual(parsedMenu.historyCount, 0);
  });

  // 19. applySyncState replace vs merge strategies & untouched default state detection
  runTest('19. applySyncState supports replace, menu-only replace (keeping local history), and non-destructive merge', function () {
    const defState = Core.createDefaultState();
    assertEqual(Storage.isUntouchedDefaultState(defState), true);

    let phoneState = Core.createEmptyState();
    phoneState = Core.addDishes(phoneState, 'lunch', '猪脚饭', 3).state;
    phoneState = Core.recordMealSelection(phoneState, '2026-12-29', 'breakfast', '豆浆油条').state;
    assertEqual(Storage.isUntouchedDefaultState(phoneState), false);

    let pcState = Core.createEmptyState();
    pcState = Core.addDishes(pcState, 'lunch', '猪脚饭', 3, '软糯酱香猪脚配卤蛋青菜').state;
    pcState = Core.addDishes(pcState, 'lunch', '兰州牛肉面', 5).state;
    pcState = Core.recordMealSelection(pcState, '2026-12-29', 'lunch', '兰州牛肉面').state;

    // Merge strategy keeps phone breakfast record +猪脚饭, enriches description, and adds PC's 兰州牛肉面 + lunch record
    const fullSyncParsed = Storage.parseSyncInput(Storage.encodeSyncUrl(pcState, { includeHistory: true }));
    const merged = Storage.applySyncState(phoneState, fullSyncParsed, 'merge');
    assertEqual(merged.dishes.lunch.length, 2);
    assertEqual(merged.dishes.lunch[0].description, '软糯酱香猪脚配卤蛋青菜', 'Merge should enrich empty description');
    assertEqual(merged.history.length, 2, 'Merge should keep non-conflicting meal slots from both devices');

    // Menu-only replace updates menus to PC's menus while preserving phone's breakfast history
    const menuSyncParsed = Storage.parseSyncInput(Storage.encodeSyncUrl(pcState, { includeHistory: false }));
    const menuReplaced = Storage.applySyncState(phoneState, menuSyncParsed, 'replace');
    assertEqual(menuReplaced.dishes.lunch.length, 2);
    assertEqual(menuReplaced.history.length, 1);
    assertEqual(menuReplaced.history[0].dishName, '豆浆油条');
  });

  function renderResults() {
    const summaryEl = document.getElementById('summary');
    const listEl = document.getElementById('testList');
    const passed = results.filter(function (r) { return r.ok; }).length;
    const failed = results.length - passed;

    summaryEl.textContent = '通过 ' + passed + ' / ' + results.length + '，失败 ' + failed;
    summaryEl.className = 'summary ' + (failed === 0 ? 'is-pass' : 'is-fail');

    listEl.textContent = '';
    results.forEach(function (r) {
      const li = document.createElement('li');
      li.className = 'test-item ' + (r.ok ? 'is-pass' : 'is-fail');
      const title = document.createElement('div');
      title.className = 'test-title';
      title.textContent = (r.ok ? 'PASS  ' : 'FAIL  ') + r.name;
      li.appendChild(title);
      if (!r.ok && r.error) {
        const err = document.createElement('div');
        err.className = 'test-error';
        err.textContent = r.error;
        li.appendChild(err);
      }
      listEl.appendChild(li);
    });

    root.__TEST_RESULTS__ = { total: results.length, passed: passed, failed: failed, results: results };
  }

  function startRenderWhenDone() {
    Promise.all(pendingPromises).then(renderResults);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startRenderWhenDone);
  } else {
    startRenderWhenDone();
  }
})(typeof window !== 'undefined' ? window : globalThis);
