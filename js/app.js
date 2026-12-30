(function (root) {
  'use strict';

  const Core = root.MealPicker.Core;
  const Images = root.MealPicker.Images;
  const Storage = root.MealPicker.Storage;

  const CONFETTI_COLORS = ['#e05a2b', '#eb9a28', '#6d4ea0', '#2e9e68', '#f06292'];
  const MEAL_THEME_COLORS = {
    breakfast: '#fdf6ea',
    lunch: '#faf6f0',
    dinner: '#f6f2fb'
  };

  function isCoarsePointer() {
    return Boolean(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
  }

  let ui = {
    state: null,
    imageSettings: null,
    selectedDate: Core.getLocalToday(),
    selectedMeal: Core.getDefaultMealByHour(),
    filterMode: 'all', // 'all' | 'eligible' | 'blocked'
    editingDishId: null,
    isRolling: false,
    batchOpen: false,
    newDescOpen: false,
    dataMenuOpen: false,
    copyMenuOpen: false,
    justLanded: false,
    storageWarningShown: false,
    pendingConfirm: null,
    rollTimer: null,
    // Hero image async control
    heroGenToken: 0,
    heroImageDishKey: '',
    heroImageLoading: false,
    heroImageStatus: '',
    heroImageShowKeyBtn: false,
    heroCountdownTimer: null,
    // Stage description panel
    stageDescOpen: false,
    stageDescDishKey: '',
    stageDescDraft: '',
    // Per-dish cooldown modal
    cooldownTarget: null, // { mealType, dishId, dishName }
    // Dish photo modal
    photoModalDishName: '',
    photoModalMealType: 'lunch',
    photoModalToken: 0,
    photoModalBusy: false
  };

  let el = {};

  function cacheElements() {
    el = {
      body: document.body,
      themeColorMeta: document.getElementById('themeColorMeta'),
      prevDateBtn: document.getElementById('prevDateBtn'),
      nextDateBtn: document.getElementById('nextDateBtn'),
      dateInput: document.getElementById('dateInput'),
      dateLabelText: document.getElementById('dateLabelText'),
      dateWeekdayText: document.getElementById('dateWeekdayText'),
      todayBtn: document.getElementById('todayBtn'),
      imageSettingsBtn: document.getElementById('imageSettingsBtn'),
      dataMenuBtn: document.getElementById('dataMenuBtn'),
      exportBtn: document.getElementById('exportBtn'),
      importBtn: document.getElementById('importBtn'),
      importFileInput: document.getElementById('importFileInput'),
      // Sync / Share modal
      syncModalBackdrop: document.getElementById('syncModalBackdrop'),
      syncModalSummary: document.getElementById('syncModalSummary'),
      syncModalStatus: document.getElementById('syncModalStatus'),
      syncUrlHint: document.getElementById('syncUrlHint'),
      syncUrlInput: document.getElementById('syncUrlInput'),
      copyFullSyncBtn: document.getElementById('copyFullSyncBtn'),
      copyMenuSyncBtn: document.getElementById('copyMenuSyncBtn'),
      nativeShareSyncBtn: document.getElementById('nativeShareSyncBtn'),
      syncPasteInput: document.getElementById('syncPasteInput'),
      syncReplaceBtn: document.getElementById('syncReplaceBtn'),
      syncMergeBtn: document.getElementById('syncMergeBtn'),
      copyJsonTextBtn: document.getElementById('copyJsonTextBtn'),
      syncCloseBtn: document.getElementById('syncCloseBtn'),
      mealStrip: document.getElementById('mealStrip'),
      pickerSlotBadge: document.getElementById('pickerSlotBadge'),
      pickerStats: document.getElementById('pickerStats'),
      dishStage: document.getElementById('dishStage'),
      stagePhotoBox: document.getElementById('stagePhotoBox'),
      stagePhotoImg: document.getElementById('stagePhotoImg'),
      stagePhotoLoading: document.getElementById('stagePhotoLoading'),
      stagePhotoLoadingText: document.getElementById('stagePhotoLoadingText'),
      stagePhotoSource: document.getElementById('stagePhotoSource'),
      stageRegenPhotoBtn: document.getElementById('stageRegenPhotoBtn'),
      stageEditPhotoBtn: document.getElementById('stageEditPhotoBtn'),
      stagePhotoStatus: document.getElementById('stagePhotoStatus'),
      stagePhotoStatusText: document.getElementById('stagePhotoStatusText'),
      stageOpenKeyBtn: document.getElementById('stageOpenKeyBtn'),
      stageDescPanel: document.getElementById('stageDescPanel'),
      stageDescInput: document.getElementById('stageDescInput'),
      stageDescCount: document.getElementById('stageDescCount'),
      stageDescChips: document.getElementById('stageDescChips'),
      stageDescCancelBtn: document.getElementById('stageDescCancelBtn'),
      stageDescSaveBtn: document.getElementById('stageDescSaveBtn'),
      stageDescGenBtn: document.getElementById('stageDescGenBtn'),
      stageEyebrow: document.getElementById('stageEyebrow'),
      stageDishName: document.getElementById('stageDishName'),
      stageNote: document.getElementById('stageNote'),
      stageMetaActions: document.getElementById('stageMetaActions'),
      stageCooldownBtn: document.getElementById('stageCooldownBtn'),
      stageDescBtn: document.getElementById('stageDescBtn'),
      stageInlineActions: document.getElementById('stageInlineActions'),
      confettiLayer: document.getElementById('confettiLayer'),
      drawBtn: document.getElementById('drawBtn'),
      rerollTip: document.getElementById('rerollTip'),
      menuTitle: document.getElementById('menuTitle'),
      menuMeta: document.getElementById('menuMeta'),
      addDishForm: document.getElementById('addDishForm'),
      singleDishInput: document.getElementById('singleDishInput'),
      newDishCooldownSelect: document.getElementById('newDishCooldownSelect'),
      toggleNewDescBtn: document.getElementById('toggleNewDescBtn'),
      newDishDescPanel: document.getElementById('newDishDescPanel'),
      newDishDescInput: document.getElementById('newDishDescInput'),
      toggleBatchBtn: document.getElementById('toggleBatchBtn'),
      batchPanel: document.getElementById('batchPanel'),
      batchDishInput: document.getElementById('batchDishInput'),
      batchCancelBtn: document.getElementById('batchCancelBtn'),
      batchSubmitBtn: document.getElementById('batchSubmitBtn'),
      filterBar: document.getElementById('filterBar'),
      dishList: document.getElementById('dishList'),
      copyMenuBtn: document.getElementById('copyMenuBtn'),
      copyPopover: document.getElementById('copyPopover'),
      restoreDefaultBtn: document.getElementById('restoreDefaultBtn'),
      clearMealBtn: document.getElementById('clearMealBtn'),
      historyMeta: document.getElementById('historyMeta'),
      historyGroups: document.getElementById('historyGroups'),
      // Generic confirm modal
      modalBackdrop: document.getElementById('modalBackdrop'),
      modalTitle: document.getElementById('modalTitle'),
      modalDesc: document.getElementById('modalDesc'),
      modalCancelBtn: document.getElementById('modalCancelBtn'),
      modalConfirmBtn: document.getElementById('modalConfirmBtn'),
      // Cooldown modal
      cooldownModalBackdrop: document.getElementById('cooldownModalBackdrop'),
      cooldownModalDishName: document.getElementById('cooldownModalDishName'),
      cooldownPresetGrid: document.getElementById('cooldownPresetGrid'),
      cooldownDecBtn: document.getElementById('cooldownDecBtn'),
      cooldownIncBtn: document.getElementById('cooldownIncBtn'),
      cooldownDaysInput: document.getElementById('cooldownDaysInput'),
      cooldownPreviewText: document.getElementById('cooldownPreviewText'),
      cooldownCancelBtn: document.getElementById('cooldownCancelBtn'),
      cooldownSaveBtn: document.getElementById('cooldownSaveBtn'),
      // Photo modal
      photoModalBackdrop: document.getElementById('photoModalBackdrop'),
      photoModalDishName: document.getElementById('photoModalDishName'),
      photoModalSourceBadge: document.getElementById('photoModalSourceBadge'),
      photoModalImg: document.getElementById('photoModalImg'),
      photoModalLoading: document.getElementById('photoModalLoading'),
      photoModalLoadingText: document.getElementById('photoModalLoadingText'),
      photoModalStatus: document.getElementById('photoModalStatus'),
      photoDescInput: document.getElementById('photoDescInput'),
      photoDescCount: document.getElementById('photoDescCount'),
      photoDescChips: document.getElementById('photoDescChips'),
      photoDescClearBtn: document.getElementById('photoDescClearBtn'),
      photoDescSaveBtn: document.getElementById('photoDescSaveBtn'),
      photoAiGenBtn: document.getElementById('photoAiGenBtn'),
      photoUploadBtn: document.getElementById('photoUploadBtn'),
      photoFileInput: document.getElementById('photoFileInput'),
      photoUrlForm: document.getElementById('photoUrlForm'),
      photoUrlInput: document.getElementById('photoUrlInput'),
      photoResetBtn: document.getElementById('photoResetBtn'),
      photoCloseBtn: document.getElementById('photoCloseBtn'),
      // Image settings modal
      imageSettingsBackdrop: document.getElementById('imageSettingsBackdrop'),
      imgProviderSelect: document.getElementById('imgProviderSelect'),
      pollKeyInput: document.getElementById('pollKeyInput'),
      pollModelInput: document.getElementById('pollModelInput'),
      geminiKeyInput: document.getElementById('geminiKeyInput'),
      geminiModelInput: document.getElementById('geminiModelInput'),
      openaiBaseUrlInput: document.getElementById('openaiBaseUrlInput'),
      openaiKeyInput: document.getElementById('openaiKeyInput'),
      openaiModelInput: document.getElementById('openaiModelInput'),
      imgAutoGenCheckbox: document.getElementById('imgAutoGenCheckbox'),
      imgPromptBeforeGenCheckbox: document.getElementById('imgPromptBeforeGenCheckbox'),
      cacheCountText: document.getElementById('cacheCountText'),
      clearImageCacheBtn: document.getElementById('clearImageCacheBtn'),
      imgSettingsCancelBtn: document.getElementById('imgSettingsCancelBtn'),
      imgSettingsSaveBtn: document.getElementById('imgSettingsSaveBtn'),
      toastContainer: document.getElementById('toastContainer')
    };
  }

  function anyModalOpen() {
    return !el.modalBackdrop.hidden ||
      !el.cooldownModalBackdrop.hidden ||
      !el.photoModalBackdrop.hidden ||
      !el.imageSettingsBackdrop.hidden ||
      (el.syncModalBackdrop && !el.syncModalBackdrop.hidden);
  }

  function showToast(message, type) {
    const node = document.createElement('div');
    node.className = 'toast' + (type ? ' is-' + type : '');
    node.textContent = message;
    el.toastContainer.appendChild(node);
    setTimeout(function () {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    }, 2700);
  }

  function persistState() {
    const res = Storage.saveState(ui.state);
    if (!res.ok && !ui.storageWarningShown) {
      ui.storageWarningShown = true;
      showToast('当前环境无法自动保存，关闭页面前可点击右上角导出备份', 'error');
    }
  }

  function stopHeroCountdown() {
    if (ui.heroCountdownTimer) {
      clearInterval(ui.heroCountdownTimer);
      ui.heroCountdownTimer = null;
    }
  }

  function cancelHeroAsync() {
    ui.heroGenToken += 1;
    ui.heroImageLoading = false;
    ui.heroImageStatus = '';
    ui.heroImageShowKeyBtn = false;
    stopHeroCountdown();
  }

  function openConfirmModal(title, desc, confirmText, onConfirm) {
    ui.pendingConfirm = onConfirm;
    el.modalTitle.textContent = title;
    el.modalDesc.textContent = desc;
    el.modalConfirmBtn.textContent = confirmText || '确定';
    el.modalBackdrop.hidden = false;
    if (!isCoarsePointer()) {
      el.modalConfirmBtn.focus();
    }
  }

  function closeConfirmModal() {
    ui.pendingConfirm = null;
    el.modalBackdrop.hidden = true;
  }

  function triggerConfetti() {
    el.confettiLayer.textContent = '';
    const count = 16;
    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement('span');
      dot.className = 'confetti-dot';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const distance = 68 + Math.random() * 68;
      const tx = Math.round(Math.cos(angle) * distance);
      const ty = Math.round(Math.sin(angle) * distance);
      const rot = Math.round((Math.random() - 0.5) * 260);
      dot.style.backgroundColor = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      dot.style.setProperty('--tx', tx + 'px');
      dot.style.setProperty('--ty', ty + 'px');
      dot.style.setProperty('--rot', rot + 'deg');
      el.confettiLayer.appendChild(dot);
    }
    setTimeout(function () {
      if (el.confettiLayer) {
        el.confettiLayer.textContent = '';
      }
    }, 800);
  }

  function getRefYear() {
    const parts = Core.parseDateParts(ui.selectedDate);
    return parts ? parts.y : new Date().getFullYear();
  }

  function formatRelativeDateLabel(dateStr) {
    const today = Core.getLocalToday();
    const diff = Core.diffCalendarDays(dateStr, today);
    const base = Core.formatDateCN(dateStr, new Date().getFullYear());
    if (diff === 0) {
      return '今天 · ' + base;
    }
    if (diff === -1) {
      return '昨天 · ' + base;
    }
    if (diff === 1) {
      return '明天 · ' + base;
    }
    return base + ' ' + Core.getWeekdayCN(dateStr);
  }

  function getEffectiveDishDescription(dishName, mealType) {
    const fromState = Core.getDishDescription(ui.state, dishName, mealType);
    if (fromState) {
      return fromState;
    }
    const cached = Images.getCachedImage(dishName);
    if (cached && typeof cached.description === 'string' && cached.description) {
      return Core.sanitizeDishDescription(cached.description);
    }
    return '';
  }

  function saveDishDescriptionForName(dishName, rawDesc) {
    const clean = Core.sanitizeDishDescription(rawDesc);
    const res = Core.setDishDescriptionByName(ui.state, dishName, clean);
    if (res.ok) {
      ui.state = res.state;
      persistState();
      return { clean: clean, syncedCount: res.syncedCount };
    }
    return { clean: clean, syncedCount: 0 };
  }

  function updateDescCounter(inputEl, countEl, clearBtnEl) {
    if (!inputEl || !countEl) {
      return;
    }
    const len = inputEl.value.length;
    countEl.textContent = len + '/' + Core.MAX_DESCRIPTION_LENGTH;
    if (clearBtnEl) {
      clearBtnEl.hidden = inputEl.value.trim().length === 0;
    }
  }

  function appendChipToTextarea(textareaEl, chipText) {
    if (!textareaEl || !chipText) {
      return;
    }
    const current = textareaEl.value.trim();
    if (current.indexOf(chipText) !== -1) {
      textareaEl.focus();
      return;
    }
    let next;
    if (!current) {
      next = chipText;
    } else if (/[，,、;；。.\s]$/.test(current)) {
      next = current + chipText;
    } else {
      next = current + '、' + chipText;
    }
    textareaEl.value = next.slice(0, Core.MAX_DESCRIPTION_LENGTH);
    textareaEl.focus();
  }

  function openStageDescPanel(dishName, shouldFocus) {
    const clean = String(dishName || '').trim();
    if (!clean) {
      return;
    }
    const dishKey = Core.normalizeDishName(clean);
    const needInit = !ui.stageDescOpen || ui.stageDescDishKey !== dishKey;
    ui.stageDescOpen = true;
    ui.stageDescDishKey = dishKey;
    if (needInit) {
      const saved = getEffectiveDishDescription(clean, ui.selectedMeal);
      ui.stageDescDraft = saved;
      el.stageDescInput.value = saved;
      updateDescCounter(el.stageDescInput, el.stageDescCount);
    }
    el.stageDescPanel.hidden = false;
    el.stageDescGenBtn.disabled = ui.heroImageLoading;
    if (shouldFocus) {
      el.stageDescInput.focus();
      const end = el.stageDescInput.value.length;
      if (typeof el.stageDescInput.setSelectionRange === 'function') {
        el.stageDescInput.setSelectionRange(end, end);
      }
    }
  }

  function closeStageDescPanel() {
    ui.stageDescOpen = false;
    ui.stageDescDraft = '';
    if (el.stageDescPanel) {
      el.stageDescPanel.hidden = true;
    }
  }

  function applyHeroPhotoDom(dishName) {
    const info = Images.getResolvedDishImage(dishName, ui.selectedMeal);
    const savedDesc = getEffectiveDishDescription(dishName, ui.selectedMeal);
    const hasActiveDesc = Boolean(savedDesc || ui.stageDescDraft.trim());
    el.stagePhotoBox.hidden = false;
    el.stagePhotoImg.src = info.src;
    el.stagePhotoImg.alt = dishName + ' 卡通插画';
    el.stagePhotoSource.textContent = info.label;
    el.stagePhotoLoading.hidden = !ui.heroImageLoading;
    el.stagePhotoLoadingText.textContent = hasActiveDesc
      ? '✨ 正在按描述绘制「' + dishName + '」卡通图…'
      : '✨ 正在为「' + dishName + '」绘制卡通图…';
    el.stageRegenPhotoBtn.textContent = info.source === 'fallback' ? '✨ 描述生图' : '🔄 描述重画';
    el.stageRegenPhotoBtn.disabled = ui.heroImageLoading;
    if (el.stageDescGenBtn) {
      el.stageDescGenBtn.disabled = ui.heroImageLoading;
    }

    if (ui.heroImageStatus) {
      el.stagePhotoStatus.hidden = false;
      el.stagePhotoStatusText.textContent = ui.heroImageStatus;
      el.stageOpenKeyBtn.hidden = !ui.heroImageShowKeyBtn;
    } else {
      el.stagePhotoStatus.hidden = true;
      el.stageOpenKeyBtn.hidden = true;
    }
  }

  function startHeroRateLimitCountdown(dishName, retrySeconds, token, description) {
    stopHeroCountdown();
    let remaining = Math.max(1, Math.trunc(retrySeconds));
    ui.heroImageStatus = '免费卡通生图限流，' + remaining + ' 秒后自动重试';
    ui.heroImageShowKeyBtn = ui.imageSettings.provider === 'pollinations_free';
    applyHeroPhotoDom(dishName);

    ui.heroCountdownTimer = setInterval(function () {
      if (token !== ui.heroGenToken) {
        stopHeroCountdown();
        return;
      }
      remaining -= 1;
      if (remaining <= 0) {
        stopHeroCountdown();
        ui.heroImageStatus = '';
        ui.heroImageShowKeyBtn = false;
        requestHeroImage(dishName, true, description);
        return;
      }
      ui.heroImageStatus = '免费卡通生图限流，' + remaining + ' 秒后自动重试';
      applyHeroPhotoDom(dishName);
    }, 1000);
  }

  function requestHeroImage(dishName, forceAi, explicitDescription) {
    const clean = String(dishName || '').trim();
    if (!clean) {
      return;
    }

    const desc = explicitDescription !== undefined
      ? Core.sanitizeDishDescription(explicitDescription)
      : getEffectiveDishDescription(clean, ui.selectedMeal);

    stopHeroCountdown();
    const token = ui.heroGenToken + 1;
    ui.heroGenToken = token;
    ui.heroImageDishKey = Core.normalizeDishName(clean);

    // Always wait for local cache hydration first so an early click never triggers redundant generation
    Images.waitUntilReady().then(function () {
      if (token !== ui.heroGenToken) {
        return;
      }
      const resolved = Images.getResolvedDishImage(clean, ui.selectedMeal);
      if (!forceAi && (resolved.isCached || resolved.isBuiltin)) {
        ui.heroImageLoading = false;
        ui.heroImageStatus = '';
        ui.heroImageShowKeyBtn = false;
        applyHeroPhotoDom(clean);
        return;
      }
      if (!forceAi && !ui.imageSettings.autoGenerate) {
        return;
      }

      ui.heroImageLoading = true;
      ui.heroImageStatus = '';
      ui.heroImageShowKeyBtn = false;
      applyHeroPhotoDom(clean);

      Images.generateDishImage(clean, ui.imageSettings, { force: Boolean(forceAi), description: desc })
        .then(function (res) {
          if (token !== ui.heroGenToken) {
            return;
          }
          ui.heroImageLoading = false;
          if (res.ok) {
            ui.heroImageStatus = '';
            ui.heroImageShowKeyBtn = false;
            renderDishList();
            applyHeroPhotoDom(clean);
            if (forceAi) {
              showToast('已为「' + clean + '」生成新的卡通美食图', 'success');
            }
            return;
          }

          if (res.code === 'RATE_LIMITED') {
            startHeroRateLimitCountdown(clean, res.retryAfter || 30, token, desc);
            return;
          }

          ui.heroImageStatus = res.message || '卡通图生成失败，可点「换图」手动上传或重试';
          ui.heroImageShowKeyBtn = res.code === 'MISSING_KEY' || ui.imageSettings.provider === 'pollinations_free';
          applyHeroPhotoDom(clean);
        });
    });
  }

  function renderHeader() {
    const today = Core.getLocalToday();
    const refYear = new Date().getFullYear();
    el.dateInput.value = ui.selectedDate;
    el.dateLabelText.textContent = Core.formatDateCN(ui.selectedDate, refYear);
    el.dateWeekdayText.textContent = ui.selectedDate === today
      ? '今天'
      : Core.getWeekdayCN(ui.selectedDate);
    el.todayBtn.hidden = ui.selectedDate === today;
    el.body.setAttribute('data-meal', ui.selectedMeal);
    if (el.themeColorMeta) {
      el.themeColorMeta.setAttribute('content', MEAL_THEME_COLORS[ui.selectedMeal] || '#faf6f0');
    }
  }

  function renderMealStrip() {
    el.mealStrip.textContent = '';
    Core.MEAL_TYPES.forEach(function (mealKey) {
      const meta = Core.MEAL_META[mealKey];
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, mealKey);
      const total = ui.state.dishes[mealKey].length;
      const picked = info.currentSlotRecord;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'meal-tab' + (ui.selectedMeal === mealKey ? ' is-active' : '');
      btn.setAttribute('data-meal', mealKey);
      btn.setAttribute('aria-pressed', ui.selectedMeal === mealKey ? 'true' : 'false');

      const top = document.createElement('div');
      top.className = 'meal-tab-top';

      const title = document.createElement('span');
      title.className = 'meal-tab-title';
      title.textContent = meta.icon + ' ' + meta.label;

      const count = document.createElement('span');
      count.className = 'meal-tab-count';
      count.textContent = total === 0 ? '未添加' : info.eligible.length + '/' + total + ' 可选';

      top.appendChild(title);
      top.appendChild(count);

      const pickLine = document.createElement('div');
      pickLine.className = 'meal-tab-pick' + (picked ? '' : ' is-empty');
      pickLine.textContent = picked ? picked.dishName : '待抽取';

      btn.appendChild(top);
      btn.appendChild(pickLine);

      btn.addEventListener('click', function () {
        if (ui.isRolling || ui.selectedMeal === mealKey) {
          return;
        }
        cancelHeroAsync();
        closeStageDescPanel();
        ui.selectedMeal = mealKey;
        ui.editingDishId = null;
        ui.copyMenuOpen = false;
        ui.justLanded = false;
        renderAll();
      });

      el.mealStrip.appendChild(btn);
    });
  }

  function renderPickerCard() {
    const meta = Core.MEAL_META[ui.selectedMeal];
    const total = ui.state.dishes[ui.selectedMeal].length;
    const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
    const slotStatus = Core.getSlotPickStatus(ui.state.history, ui.selectedDate, ui.selectedMeal);
    const refYear = getRefYear();
    const dateShortCN = Core.formatDateCN(ui.selectedDate, new Date().getFullYear());
    const currentRecord = info.currentSlotRecord;

    el.pickerSlotBadge.textContent = meta.icon + ' ' + dateShortCN + ' · ' + meta.label;

    el.pickerStats.textContent = '';
    const okChip = document.createElement('span');
    okChip.className = 'stat-chip is-ok';
    okChip.textContent = info.eligible.length + ' 可选';
    el.pickerStats.appendChild(okChip);

    if (info.blocked.length > 0) {
      const lockChip = document.createElement('span');
      lockChip.className = 'stat-chip is-lock';
      lockChip.textContent = info.blocked.length + ' 冷却中';
      el.pickerStats.appendChild(lockChip);
    }

    el.stageInlineActions.textContent = '';
    el.dishStage.classList.remove('has-result', 'is-warning', 'is-rolling');
    el.stageDishName.classList.remove('is-placeholder', 'is-pop');

    if (ui.isRolling) {
      el.stagePhotoBox.hidden = true;
      el.stagePhotoStatus.hidden = true;
      el.stageDescPanel.hidden = true;
      el.stageMetaActions.hidden = true;
      closeStageDescPanel();
      el.dishStage.classList.add('is-rolling');
      el.stageEyebrow.textContent = slotStatus.record
        ? ('正在帮你换一道' + meta.label + '…')
        : ('正在帮你挑选' + meta.label + '…');
      el.drawBtn.classList.remove('is-locked');
      el.drawBtn.disabled = true;
      el.drawBtn.textContent = '🎲 正在抽取…';
      el.rerollTip.hidden = true;
      return;
    }

    if (currentRecord) {
      const dishKey = Core.normalizeDishName(currentRecord.dishName);
      if (ui.heroImageDishKey !== dishKey) {
        cancelHeroAsync();
        ui.heroImageDishKey = dishKey;
      }
      if (ui.stageDescDishKey !== dishKey) {
        closeStageDescPanel();
        ui.stageDescDishKey = dishKey;
      }

      const dishDays = Core.getDishCooldownDays(ui.state, currentRecord.dishName, ui.selectedMeal);
      const savedDesc = getEffectiveDishDescription(currentRecord.dishName, ui.selectedMeal);

      el.dishStage.classList.add('has-result');
      applyHeroPhotoDom(currentRecord.dishName);
      el.stageDescPanel.hidden = !ui.stageDescOpen;

      el.stageEyebrow.textContent = slotStatus.isLocked ? '本顿已最终敲定' : '本顿就吃它啦';
      el.stageDishName.textContent = currentRecord.dishName;
      if (ui.justLanded) {
        el.stageDishName.classList.add('is-pop');
      }

      el.stageNote.textContent = '';
      if (dishDays === 0) {
        el.stageNote.textContent = '已记录为 ' + dateShortCN + ' ' + meta.label + ' · 本菜设为不限冷却，随时可再抽到';
      } else {
        const lockStart = Core.addDays(ui.selectedDate, 1);
        const lockEnd = Core.addDays(ui.selectedDate, dishDays);
        const unlockDate = Core.addDays(ui.selectedDate, dishDays + 1);
        el.stageNote.appendChild(document.createTextNode('已记录为 ' + dateShortCN + ' ' + meta.label + ' · '));
        const strong = document.createElement('strong');
        strong.textContent =
          Core.formatDateCN(lockStart, refYear) + '–' +
          Core.formatDateCN(lockEnd, refYear) + ' 冷却（' + dishDays + '天）';
        el.stageNote.appendChild(strong);
        el.stageNote.appendChild(
          document.createTextNode('，' + Core.formatDateCN(unlockDate, refYear) + ' 恢复可选')
        );
      }

      el.stageMetaActions.hidden = false;
      el.stageCooldownBtn.textContent = dishDays === 0
        ? '⏱ 本菜不限冷却 ✎'
        : '⏱ 本菜冷却 ' + dishDays + ' 天 ✎';
      el.stageDescBtn.textContent = savedDesc ? '📝 已填特征 ✎' : '📝 添加外观描述';
      el.stageDescBtn.classList.toggle('has-desc', Boolean(savedDesc));
      el.stageDescBtn.title = savedDesc ? ('外观特征：' + savedDesc) : '添加外观或特征描述';

      if (slotStatus.isLocked) {
        el.drawBtn.disabled = true;
        el.drawBtn.classList.add('is-locked');
        el.drawBtn.textContent = '🔒 本顿已锁定（已换过 1 次）';
        el.rerollTip.hidden = false;
        el.rerollTip.textContent = '每顿最多选 1 次、换 1 次，第三次不可再换哦';
      } else {
        const otherEligible = info.eligible.filter(function (d) {
          return Core.normalizeDishName(d.name) !== dishKey;
        });
        el.rerollTip.hidden = false;
        if (otherEligible.length > 0) {
          el.drawBtn.disabled = false;
          el.drawBtn.classList.remove('is-locked');
          el.drawBtn.textContent = '🔄 不满意，换一次（仅剩 1 次）';
          el.rerollTip.textContent = '每顿可选 1 次、再换 1 次，换完后本顿即锁定';
        } else {
          el.drawBtn.disabled = true;
          el.drawBtn.classList.add('is-locked');
          el.drawBtn.textContent = '🔄 暂无其他可选菜可换';
          el.rerollTip.textContent = '本顿还有 1 次换菜机会，添加新菜或调整冷却后即可更换';
        }
      }
      return;
    }

    cancelHeroAsync();
    closeStageDescPanel();
    ui.heroImageDishKey = '';
    ui.stageDescDishKey = '';
    el.stagePhotoBox.hidden = true;
    el.stagePhotoStatus.hidden = true;
    el.stageDescPanel.hidden = true;
    el.stageMetaActions.hidden = true;
    el.drawBtn.classList.remove('is-locked');
    el.rerollTip.hidden = true;

    if (total === 0) {
      el.dishStage.classList.add('is-warning');
      el.stageEyebrow.textContent = meta.label + '菜单还是空的';
      el.stageDishName.textContent = '先加几道想吃的菜吧';
      el.stageDishName.classList.add('is-placeholder');
      el.stageNote.textContent = '在右侧输入饭名后回车或点「添加」，支持一次性粘贴多道菜。';

      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'btn-secondary-sm';
      focusBtn.textContent = '去添加菜品';
      focusBtn.addEventListener('click', function () {
        if (isCoarsePointer() && typeof el.singleDishInput.scrollIntoView === 'function') {
          el.singleDishInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        el.singleDishInput.focus();
      });
      el.stageInlineActions.appendChild(focusBtn);

      el.drawBtn.disabled = true;
      el.drawBtn.textContent = '🎲 开始随机选饭';
      return;
    }

    if (info.eligible.length === 0) {
      const earliest = info.earliestUnlock;
      el.dishStage.classList.add('is-warning');
      el.stageEyebrow.textContent = '暂时没有符合条件的菜';
      el.stageDishName.textContent = '本餐菜单都在冷却中';
      el.stageDishName.classList.add('is-placeholder');
      el.stageNote.textContent = earliest
        ? '最早将在 ' + Core.formatDateCN(earliest.unlockDate, refYear) + ' 恢复可选（' + earliest.dish.name + '）。'
        : '你可以先添加新菜品、调低部分菜品的冷却天数，或删除不需要的历史记录。';

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn-secondary-sm';
      addBtn.textContent = '添加新菜品';
      addBtn.addEventListener('click', function () {
        if (isCoarsePointer() && typeof el.singleDishInput.scrollIntoView === 'function') {
          el.singleDishInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        el.singleDishInput.focus();
      });
      el.stageInlineActions.appendChild(addBtn);

      const overrideBtn = document.createElement('button');
      overrideBtn.type = 'button';
      overrideBtn.className = 'btn-secondary-sm';
      overrideBtn.textContent = '忽略冷却临时抽一次';
      overrideBtn.addEventListener('click', function () {
        startDraw(true);
      });
      el.stageInlineActions.appendChild(overrideBtn);

      el.drawBtn.disabled = true;
      el.drawBtn.textContent = '🎲 暂无可选菜品';
      return;
    }

    el.stageEyebrow.textContent = meta.desc;
    el.stageDishName.textContent = '点击下方按钮随机选饭';
    el.stageDishName.classList.add('is-placeholder');
    el.stageNote.textContent = info.blocked.length > 0
      ? '已自动排除冷却中的 ' + info.blocked.length + ' 道菜，从剩余 ' + info.eligible.length + ' 道中随机抽取。'
      : '当前 ' + info.eligible.length + ' 道' + meta.label + '全部可选，抽中即展示可爱的卡通美食图。';

    el.drawBtn.disabled = false;
    el.drawBtn.textContent = '🎲 开始随机选饭';
  }

  function renderDishList() {
    const meta = Core.MEAL_META[ui.selectedMeal];
    const dishes = ui.state.dishes[ui.selectedMeal];
    const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
    const slotStatus = Core.getSlotPickStatus(ui.state.history, ui.selectedDate, ui.selectedMeal);
    const currentRecord = info.currentSlotRecord;
    const currentKey = currentRecord ? Core.normalizeDishName(currentRecord.dishName) : '';
    const refYear = getRefYear();

    el.menuTitle.textContent = meta.icon + ' ' + meta.label + '菜单';
    el.menuMeta.textContent = '共 ' + dishes.length + ' 道 · 可选 ' + info.eligible.length + ' 道';
    el.clearMealBtn.disabled = dishes.length === 0;

    const counts = {
      all: dishes.length,
      eligible: info.eligible.length,
      blocked: info.blocked.length
    };
    const filterButtons = el.filterBar.querySelectorAll('.filter-btn');
    filterButtons.forEach(function (btn) {
      const mode = btn.getAttribute('data-filter');
      const label = mode === 'all' ? '全部' : (mode === 'eligible' ? '可选' : '冷却中');
      btn.textContent = label + ' ' + counts[mode];
      btn.classList.toggle('is-active', ui.filterMode === mode);
    });

    el.copyPopover.hidden = !ui.copyMenuOpen;
    el.copyPopover.textContent = '';
    Core.MEAL_TYPES.forEach(function (otherMeal) {
      if (otherMeal === ui.selectedMeal) {
        return;
      }
      const otherMeta = Core.MEAL_META[otherMeal];
      const otherCount = ui.state.dishes[otherMeal].length;
      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = 'popover-item';
      itemBtn.textContent = '从' + otherMeta.icon + otherMeta.label + '复制（' + otherCount + ' 道）';
      itemBtn.disabled = otherCount === 0;
      itemBtn.addEventListener('click', function () {
        const res = Core.copyDishesBetweenMeals(ui.state, otherMeal, ui.selectedMeal);
        ui.state = res.state;
        ui.copyMenuOpen = false;
        persistState();
        renderAll();
        if (res.addedCount > 0) {
          showToast('已从' + otherMeta.label + '导入 ' + res.addedCount + ' 道菜' +
            (res.duplicateCount > 0 ? '（跳过 ' + res.duplicateCount + ' 道重复）' : ''), 'success');
        } else {
          showToast(otherMeta.label + '里的菜品都已经存在啦');
        }
      });
      el.copyPopover.appendChild(itemBtn);
    });

    const rows = [];
    dishes.forEach(function (dish) {
      const key = Core.normalizeDishName(dish.name);
      const dishDays = Core.sanitizeCooldownDays(dish.cooldownDays);
      const lockInfo = dishDays === 0 ? null : (info.cooldownMap.get(key) || null);
      const isPicked = Boolean(currentKey && key === currentKey);
      if (ui.filterMode === 'eligible' && lockInfo) {
        return;
      }
      if (ui.filterMode === 'blocked' && !lockInfo) {
        return;
      }
      rows.push({
        dish: dish,
        dishDays: dishDays,
        lockInfo: lockInfo,
        isPicked: isPicked
      });
    });

    el.dishList.textContent = '';
    if (dishes.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-list';
      empty.textContent = '当前还没有' + meta.label + '菜品，在上方输入即可添加，也可点下方「从其他餐次复制」。';
      el.dishList.appendChild(empty);
      return;
    }
    if (rows.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-list';
      empty.textContent = ui.filterMode === 'blocked'
        ? '太棒了，本餐目前没有处于冷却中的菜品。'
        : '本餐菜品目前全部在冷却中。';
      el.dishList.appendChild(empty);
      return;
    }

    rows.forEach(function (item) {
      const dish = item.dish;
      const dishDays = item.dishDays;
      const lockInfo = item.lockInfo;
      const li = document.createElement('li');
      li.className = 'dish-row' +
        (lockInfo ? ' is-blocked' : '') +
        (item.isPicked ? ' is-picked' : '');

      if (ui.editingDishId === dish.id) {
        const form = document.createElement('form');
        form.className = 'inline-edit-form';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'inline-edit-input';
        input.value = dish.name;
        input.maxLength = 60;
        input.setAttribute('aria-label', '编辑菜品名称');

        const saveBtn = document.createElement('button');
        saveBtn.type = 'submit';
        saveBtn.className = 'btn-primary-sm';
        saveBtn.style.padding = '5px 10px';
        saveBtn.textContent = '保存';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-secondary-sm';
        cancelBtn.textContent = '取消';
        cancelBtn.addEventListener('click', function () {
          ui.editingDishId = null;
          renderDishList();
        });

        input.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape') {
            ui.editingDishId = null;
            renderDishList();
          }
        });

        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          const oldName = dish.name;
          const res = Core.renameDish(ui.state, ui.selectedMeal, dish.id, input.value);
          if (!res.ok) {
            if (res.error === 'empty') {
              showToast('菜品名称不能为空', 'error');
            } else if (res.error === 'duplicate') {
              showToast('菜单中已经有这道菜啦', 'error');
            }
            return;
          }
          const oldImg = Images.getCachedImage(oldName);
          if (oldImg && !Images.getCachedImage(res.dish.name)) {
            Images.saveCachedImage(res.dish.name, oldImg.dataUrl, { source: oldImg.source });
          }
          ui.state = res.state;
          ui.editingDishId = null;
          persistState();
          renderAll();
          showToast('已更新菜品名称', 'success');
        });

        form.appendChild(input);
        form.appendChild(saveBtn);
        form.appendChild(cancelBtn);
        li.appendChild(form);
        el.dishList.appendChild(li);
        setTimeout(function () {
          input.focus();
          input.select();
        }, 0);
        return;
      }

      // Thumbnail button resolved via cache -> built-in Nano Banana cartoon -> SVG fallback
      const resolvedImg = Images.getResolvedDishImage(dish.name, ui.selectedMeal);
      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'dish-thumb-btn';
      thumbBtn.title = '查看 / 更换「' + dish.name + '」卡通配图';
      thumbBtn.setAttribute('aria-label', '更换 ' + dish.name + ' 图片');
      const thumbImg = document.createElement('img');
      thumbImg.className = 'dish-thumb-img';
      thumbImg.src = resolvedImg.src;
      thumbImg.alt = dish.name;
      thumbBtn.appendChild(thumbImg);
      thumbBtn.addEventListener('click', function () {
        openPhotoModal(dish.name, ui.selectedMeal);
      });

      const main = document.createElement('div');
      main.className = 'dish-main';

      const nameLine = document.createElement('div');
      nameLine.className = 'dish-name-line';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'dish-name';
      nameSpan.textContent = (lockInfo ? '🔒 ' : '') + dish.name;
      nameLine.appendChild(nameSpan);

      if (item.isPicked) {
        const tag = document.createElement('span');
        tag.className = 'dish-tag';
        tag.textContent = '本顿已选';
        nameLine.appendChild(tag);
      }

      main.appendChild(nameLine);

      const subLine = document.createElement('div');
      subLine.className = 'dish-sub-line';

      const cdBtn = document.createElement('button');
      cdBtn.type = 'button';
      cdBtn.className = 'dish-cd-btn' +
        (dishDays === 0 ? ' is-unlimited' : (dishDays !== Core.DEFAULT_COOLDOWN_DAYS ? ' is-custom' : ''));
      cdBtn.textContent = '⏱ ' + Core.formatCooldownBadge(dishDays);
      cdBtn.title = '点击调整「' + dish.name + '」的不重复天数';
      cdBtn.setAttribute('aria-label', '设置 ' + dish.name + ' 冷却天数');
      cdBtn.addEventListener('click', function () {
        openCooldownModal({
          mealType: ui.selectedMeal,
          dishId: dish.id,
          dishName: dish.name,
          cooldownDays: dishDays
        });
      });
      subLine.appendChild(cdBtn);

      const dishDesc = Core.sanitizeDishDescription(dish.description);
      if (dishDesc) {
        const descBtn = document.createElement('button');
        descBtn.type = 'button';
        descBtn.className = 'dish-desc-pill';
        descBtn.textContent = '📝 特征';
        descBtn.title = '外观描述：' + dishDesc;
        descBtn.setAttribute('aria-label', '编辑 ' + dish.name + ' 的外观特征');
        descBtn.addEventListener('click', function () {
          openPhotoModal(dish.name, ui.selectedMeal, true);
        });
        subLine.appendChild(descBtn);
      }

      if (lockInfo) {
        const reasonMeta = Core.MEAL_META[lockInfo.reasonRecord.mealType];
        const metaLine = document.createElement('span');
        metaLine.className = 'dish-cooldown-meta';
        metaLine.textContent =
          Core.formatDateShort(lockInfo.reasonRecord.date) + ' ' +
          reasonMeta.label + ' · ' +
          Core.formatDateCN(lockInfo.unlockDate, refYear) + '恢复';
        subLine.appendChild(metaLine);
      }

      main.appendChild(subLine);

      const actions = document.createElement('div');
      actions.className = 'dish-actions';

      if (!lockInfo && !item.isPicked && !slotStatus.isLocked) {
        const pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'icon-btn is-pick';
        if (slotStatus.canChange) {
          pickBtn.textContent = '换它';
          pickBtn.title = '使用本顿仅有 1 次更换机会，换为这道菜';
        } else {
          pickBtn.textContent = '选它';
          pickBtn.title = '直接选为本顿饭菜';
        }
        pickBtn.addEventListener('click', function () {
          selectDishForCurrentSlot(dish.name, true, true);
        });
        actions.appendChild(pickBtn);
      }

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn';
      editBtn.textContent = '✎';
      editBtn.title = '修改名称';
      editBtn.setAttribute('aria-label', '修改 ' + dish.name);
      editBtn.addEventListener('click', function () {
        ui.editingDishId = dish.id;
        renderDishList();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn is-danger';
      delBtn.textContent = '×';
      delBtn.title = '从本餐菜单删除';
      delBtn.setAttribute('aria-label', '删除 ' + dish.name);
      delBtn.addEventListener('click', function () {
        const res = Core.removeDish(ui.state, ui.selectedMeal, dish.id);
        ui.state = res.state;
        persistState();
        renderAll();
        showToast('已删除「' + dish.name + '」');
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      li.appendChild(thumbBtn);
      li.appendChild(main);
      li.appendChild(actions);
      el.dishList.appendChild(li);
    });
  }

  function renderHistory() {
    const history = ui.state.history;
    el.historyMeta.textContent = history.length === 0 ? '暂无记录' : '共 ' + history.length + ' 条';
    el.historyGroups.textContent = '';

    if (history.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-list';
      empty.textContent = '还没有选饭记录，点击抽饭按钮选一顿，这里会自动记住并按各菜设定计算冷却。';
      el.historyGroups.appendChild(empty);
      return;
    }

    const groups = [];
    const groupMap = new Map();
    history.slice(0, 40).forEach(function (record) {
      let group = groupMap.get(record.date);
      if (!group) {
        group = { date: record.date, records: [] };
        groupMap.set(record.date, group);
        groups.push(group);
      }
      group.records.push(record);
    });

    const refYear = getRefYear();

    groups.forEach(function (group) {
      const groupDiv = document.createElement('div');
      groupDiv.className = 'history-day-group';

      const dayLabel = document.createElement('div');
      dayLabel.className = 'history-day-label';
      const labelLeft = document.createElement('span');
      labelLeft.textContent = formatRelativeDateLabel(group.date);
      dayLabel.appendChild(labelLeft);

      if (group.date === ui.selectedDate) {
        const viewingTag = document.createElement('span');
        viewingTag.textContent = '当前查看';
        dayLabel.appendChild(viewingTag);
      }
      groupDiv.appendChild(dayLabel);

      group.records.forEach(function (record) {
        const meta = Core.MEAL_META[record.mealType];
        const row = document.createElement('div');
        row.className = 'history-item';

        const main = document.createElement('div');
        main.className = 'history-item-main';

        const pill = document.createElement('span');
        pill.className = 'history-meal-pill';
        pill.setAttribute('data-meal', record.mealType);
        pill.textContent = meta.label;

        const dishSpan = document.createElement('span');
        dishSpan.className = 'history-dish-name';
        dishSpan.textContent = record.dishName;

        main.appendChild(pill);
        main.appendChild(dishSpan);

        const diff = Core.diffCalendarDays(ui.selectedDate, record.date);
        const dishDays = Core.getDishCooldownDays(ui.state, record.dishName, record.mealType);
        const isCurrentSlot = record.date === ui.selectedDate && record.mealType === ui.selectedMeal;
        if (isCurrentSlot) {
          const badge = document.createElement('span');
          badge.className = 'history-status-badge is-today';
          badge.textContent = '本顿';
          main.appendChild(badge);
        } else if (dishDays === 0) {
          const badge = document.createElement('span');
          badge.className = 'history-status-badge is-unlimited';
          badge.textContent = '不限';
          main.appendChild(badge);
        } else if (diff >= 0 && diff <= dishDays) {
          const unlockDate = Core.addDays(record.date, dishDays + 1);
          const badge = document.createElement('span');
          badge.className = 'history-status-badge';
          badge.textContent = '冷却至 ' + Core.formatDateCN(unlockDate, refYear);
          main.appendChild(badge);
        }

        if (record.date === Core.getLocalToday()) {
          const lockIcon = document.createElement('span');
          lockIcon.className = 'history-lock-icon';
          const isFinal = Core.sanitizePickCount(record.pickCount) >= Core.MAX_SLOT_PICKS;
          lockIcon.title = isFinal
            ? '本顿已锁定（已用完换菜机会）'
            : '今日记录不可删除（可在左侧使用 1 次换菜机会）';
          lockIcon.setAttribute('aria-label', isFinal ? '本顿已锁定' : '今日记录不可删除');
          lockIcon.textContent = '🔒';
          row.appendChild(main);
          row.appendChild(lockIcon);
        } else {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'icon-btn is-danger';
          delBtn.textContent = '×';
          delBtn.title = '删除记录并立即解除冷却';
          delBtn.setAttribute('aria-label', '删除记录 ' + record.dishName);
          delBtn.addEventListener('click', function () {
            const res = Core.deleteHistoryEntry(ui.state, record.id);
            ui.state = res.state;
            persistState();
            renderAll();
            showToast('已删除「' + record.dishName + '」的记录并解除对应冷却');
          });

          row.appendChild(main);
          row.appendChild(delBtn);
        }
        groupDiv.appendChild(row);
      });

      el.historyGroups.appendChild(groupDiv);
    });
  }

  function renderAll() {
    el.batchPanel.hidden = !ui.batchOpen;
    el.toggleBatchBtn.textContent = ui.batchOpen ? '收起批量输入' : '批量输入';
    el.newDishDescPanel.hidden = !ui.newDescOpen;
    el.toggleNewDescBtn.textContent = ui.newDescOpen ? '收起特征' : '📝 外观特征';
    renderHeader();
    renderMealStrip();
    renderPickerCard();
    renderDishList();
    renderHistory();
  }

  function selectDishForCurrentSlot(dishName, withCelebrate, triggerAutoImage) {
    const slotStatus = Core.getSlotPickStatus(ui.state.history, ui.selectedDate, ui.selectedMeal);
    if (slotStatus.isLocked) {
      return;
    }
    if (slotStatus.record && Core.normalizeDishName(slotStatus.record.dishName) === Core.normalizeDishName(dishName)) {
      return;
    }
    cancelHeroAsync();
    closeStageDescPanel();
    const res = Core.recordMealSelection(ui.state, ui.selectedDate, ui.selectedMeal, dishName);
    if (res.limitReached || res.alreadySelected) {
      return;
    }
    ui.state = res.state;
    ui.justLanded = Boolean(withCelebrate);
    ui.heroImageDishKey = Core.normalizeDishName(dishName);
    ui.stageDescDishKey = ui.heroImageDishKey;
    persistState();
    renderAll();
    if (withCelebrate) {
      triggerConfetti();
    }
    const meta = Core.MEAL_META[ui.selectedMeal];
    if (res.replaced) {
      showToast('已更换' + meta.label + '为：' + dishName + '（本顿已锁定，不可再换）', 'success');
    } else {
      showToast('已选定' + meta.label + '：' + dishName + '（不满意还可换 1 次）', 'success');
    }

    // For custom dishes without cache or built-in art, prompt for visual description first when enabled
    const resolved = Images.getResolvedDishImage(dishName, ui.selectedMeal);
    if (triggerAutoImage && !resolved.isCached && !resolved.isBuiltin) {
      const savedDesc = getEffectiveDishDescription(dishName, ui.selectedMeal);
      if (ui.imageSettings.promptBeforeGenerate && !savedDesc) {
        openStageDescPanel(dishName, false);
      } else if (ui.imageSettings.autoGenerate) {
        requestHeroImage(dishName, false, savedDesc);
      }
    }
  }

  function startDraw(ignoreCooldown) {
    if (ui.isRolling) {
      return;
    }
    const slotStatus = Core.getSlotPickStatus(ui.state.history, ui.selectedDate, ui.selectedMeal);
    if (slotStatus.isLocked) {
      return;
    }
    const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
    const basePool = ignoreCooldown ? ui.state.dishes[ui.selectedMeal] : info.eligible;

    if (!basePool || basePool.length === 0) {
      return;
    }

    let pool = basePool;
    if (slotStatus.record) {
      const curKey = Core.normalizeDishName(slotStatus.record.dishName);
      const switchPool = basePool.filter(function (d) {
        return Core.normalizeDishName(d.name) !== curKey;
      });
      if (switchPool.length === 0) {
        showToast('当前菜单暂无其他可选菜品，添加新菜或调整冷却后再换吧', 'error');
        return;
      }
      pool = switchPool;
    }

    const excludeName = slotStatus.record ? slotStatus.record.dishName : '';
    const pick = Core.pickRandomDish(pool, { excludeName: excludeName });
    if (!pick.dish) {
      return;
    }

    cancelHeroAsync();
    const finalDishName = pick.dish.name;
    const stepDelays = pool.length === 1
      ? [160]
      : [48, 52, 58, 65, 74, 86, 102, 120];
    let stepIndex = 0;

    ui.isRolling = true;
    ui.justLanded = false;
    renderPickerCard();

    const prefersReduced =
      root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      ui.isRolling = false;
      selectDishForCurrentSlot(finalDishName, true, true);
      return;
    }

    function runStep() {
      if (stepIndex >= stepDelays.length) {
        ui.isRolling = false;
        selectDishForCurrentSlot(finalDishName, true, true);
        return;
      }
      const preview = pool[Math.floor(Math.random() * pool.length)];
      el.stageDishName.textContent = preview.name;
      el.stageDishName.classList.remove('is-placeholder');
      const delay = stepDelays[stepIndex];
      stepIndex += 1;
      ui.rollTimer = setTimeout(runStep, delay);
    }

    runStep();
  }

  function handleAddDishesFromRaw(rawText, clearInputFn, rawDesc) {
    const selectedDays = Core.sanitizeCooldownDays(el.newDishCooldownSelect.value, Core.DEFAULT_COOLDOWN_DAYS);
    const parsedList = Core.parseDishInputList(rawText);
    const cleanDesc = Core.sanitizeDishDescription(rawDesc);
    const applyDesc = parsedList.length === 1 ? cleanDesc : '';
    const skippedDescForMulti = parsedList.length > 1 && Boolean(cleanDesc);
    const res = Core.addDishes(ui.state, ui.selectedMeal, rawText, selectedDays, applyDesc);
    if (res.added.length === 0 && res.duplicates.length === 0) {
      showToast('请输入至少一道菜名', 'error');
      return;
    }
    ui.state = res.state;
    persistState();
    if (clearInputFn) {
      clearInputFn();
    }
    renderAll();

    if (res.added.length > 0 && res.duplicates.length > 0) {
      showToast('已添加 ' + res.added.length + ' 道菜，跳过重复 ' + res.duplicates.length + ' 道', 'success');
    } else if (res.added.length > 0) {
      if (skippedDescForMulti) {
        showToast('已添加 ' + res.added.length + ' 道菜（批量添加已跳过单菜外观描述，可点缩略图单独补充）', 'success');
      } else {
        showToast('已添加 ' + res.added.length + ' 道菜（冷却：' + Core.formatCooldownBadge(selectedDays) +
          (applyDesc ? ' · 已附带外观描述' : '') + '）', 'success');
      }
    } else {
      showToast('输入的菜品都已在当前菜单中啦', 'error');
    }
  }

  /* ===== Per-Dish Cooldown Modal ===== */
  function updateCooldownPreview(days) {
    const clamped = Core.sanitizeCooldownDays(days, Core.DEFAULT_COOLDOWN_DAYS);
    const chips = el.cooldownPresetGrid.querySelectorAll('.cd-preset-chip');
    chips.forEach(function (chip) {
      chip.classList.toggle('is-active', Number(chip.getAttribute('data-days')) === clamped);
    });
    if (clamped === 0) {
      el.cooldownPreviewText.textContent = '设为 0 天（不限）：选上这道菜后不会进入冷却，当天其他餐次与之后每天都随时可能再次抽到。';
    } else {
      el.cooldownPreviewText.textContent =
        '选上这道菜后，当天其他餐次及往后 ' + clamped + ' 天内（跨三餐）都不会再抽到，第 ' + (clamped + 1) + ' 天恢复可选。';
    }
  }

  function openCooldownModal(target) {
    ui.cooldownTarget = target;
    el.cooldownModalDishName.textContent = '菜品：' + target.dishName;
    const days = Core.sanitizeCooldownDays(target.cooldownDays, Core.DEFAULT_COOLDOWN_DAYS);
    el.cooldownDaysInput.value = String(days);
    updateCooldownPreview(days);
    el.cooldownModalBackdrop.hidden = false;
    if (!isCoarsePointer()) {
      el.cooldownDaysInput.focus();
    }
  }

  function closeCooldownModal() {
    ui.cooldownTarget = null;
    el.cooldownModalBackdrop.hidden = true;
  }

  function saveCooldownModal() {
    if (!ui.cooldownTarget) {
      return;
    }
    const rawVal = el.cooldownDaysInput.value;
    if (rawVal === '' || !Number.isFinite(Number(rawVal))) {
      showToast('请输入 0–365 之间的整数', 'error');
      return;
    }
    const target = ui.cooldownTarget;
    let res;
    if (target.dishId) {
      res = Core.setDishCooldown(ui.state, target.mealType, target.dishId, rawVal);
    } else {
      res = Core.setDishCooldownByName(ui.state, target.dishName, rawVal);
    }
    if (!res.ok) {
      showToast('未找到对应菜品，可能已被删除', 'error');
      closeCooldownModal();
      return;
    }
    ui.state = res.state;
    persistState();
    closeCooldownModal();
    renderAll();
    const label = res.cooldownDays === 0 ? '不限冷却' : (res.cooldownDays + ' 天');
    showToast('已将「' + target.dishName + '」设为' + label +
      (res.syncedCount > 1 ? '（已同步 ' + res.syncedCount + ' 个餐次）' : ''), 'success');
  }

  /* ===== Dish Photo Modal ===== */
  function setPhotoModalStatus(message, type) {
    if (!message) {
      el.photoModalStatus.hidden = true;
      el.photoModalStatus.textContent = '';
      el.photoModalStatus.className = 'photo-modal-status';
      return;
    }
    el.photoModalStatus.hidden = false;
    el.photoModalStatus.textContent = message;
    el.photoModalStatus.className = 'photo-modal-status' + (type ? ' is-' + type : '');
  }

  function setPhotoModalBusy(busy, loadingText) {
    ui.photoModalBusy = busy;
    el.photoModalLoading.hidden = !busy;
    if (loadingText) {
      el.photoModalLoadingText.textContent = loadingText;
    }
    el.photoAiGenBtn.disabled = busy;
    el.photoUploadBtn.disabled = busy;
    el.photoResetBtn.disabled = busy;
  }

  function refreshPhotoModalPreview() {
    const name = ui.photoModalDishName;
    if (!name) {
      return;
    }
    const resolved = Images.getResolvedDishImage(name, ui.photoModalMealType);
    el.photoModalImg.src = resolved.src;
    el.photoModalSourceBadge.textContent = resolved.label;
    el.photoModalImg.alt = name + ' 卡通配图';
  }

  function openPhotoModal(dishName, mealType, focusDesc) {
    ui.photoModalDishName = dishName;
    ui.photoModalMealType = mealType || ui.selectedMeal;
    ui.photoModalToken += 1;
    el.photoModalDishName.textContent = dishName;
    el.photoUrlInput.value = '';
    el.photoDescInput.value = getEffectiveDishDescription(dishName, ui.photoModalMealType);
    updateDescCounter(el.photoDescInput, el.photoDescCount, el.photoDescClearBtn);
    setPhotoModalStatus('', '');
    setPhotoModalBusy(false);
    refreshPhotoModalPreview();
    el.photoModalBackdrop.hidden = false;
    if (focusDesc) {
      el.photoDescInput.focus();
      const end = el.photoDescInput.value.length;
      if (typeof el.photoDescInput.setSelectionRange === 'function') {
        el.photoDescInput.setSelectionRange(end, end);
      }
    }
  }

  function closePhotoModal() {
    ui.photoModalToken += 1;
    ui.photoModalDishName = '';
    setPhotoModalBusy(false);
    el.photoModalBackdrop.hidden = true;
  }

  function syncAfterImageUpdated(dishName) {
    refreshPhotoModalPreview();
    renderDishList();
    if (ui.heroImageDishKey === Core.normalizeDishName(dishName)) {
      stopHeroCountdown();
      ui.heroImageStatus = '';
      ui.heroImageShowKeyBtn = false;
      applyHeroPhotoDom(dishName);
    }
  }

  function handlePhotoFileOrBlob(blob, source, successText) {
    const dishName = ui.photoModalDishName;
    if (!dishName || !blob) {
      return;
    }
    const token = ui.photoModalToken;
    setPhotoModalBusy(true, '正在压缩并缓存图片…');
    Images.compressBlobToDataUrl(blob, 640, 480, 0.85)
      .then(function (dataUrl) {
        return Images.saveCachedImage(dishName, dataUrl, { source: source || 'upload' });
      })
      .then(function () {
        if (token !== ui.photoModalToken) {
          return;
        }
        setPhotoModalBusy(false);
        setPhotoModalStatus(successText || '已保存到本地缓存', 'success');
        syncAfterImageUpdated(dishName);
        showToast('已更新「' + dishName + '」的配图', 'success');
      })
      .catch(function () {
        if (token !== ui.photoModalToken) {
          return;
        }
        setPhotoModalBusy(false);
        setPhotoModalStatus('读取或压缩图片失败，请换一张图片试试', 'error');
      });
  }

  /* ===== Image Settings Modal ===== */
  function updateProviderPanels(provider) {
    const panels = el.imageSettingsBackdrop.querySelectorAll('[data-provider-panel]');
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-provider-panel') !== provider;
    });
  }

  function openImageSettingsModal() {
    const s = Images.sanitizeImageSettings(ui.imageSettings);
    el.imgProviderSelect.value = s.provider;
    el.pollKeyInput.value = s.pollinationsApiKey;
    el.pollModelInput.value = s.pollinationsModel;
    el.geminiKeyInput.value = s.geminiApiKey;
    el.geminiModelInput.value = s.geminiModel;
    el.openaiBaseUrlInput.value = s.openaiBaseUrl;
    el.openaiKeyInput.value = s.openaiApiKey;
    el.openaiModelInput.value = s.openaiModel;
    el.imgAutoGenCheckbox.checked = s.autoGenerate;
    el.imgPromptBeforeGenCheckbox.checked = s.promptBeforeGenerate;
    el.cacheCountText.textContent = '已缓存 ' + Images.getCacheCount() + ' 张自定义生成图片';
    updateProviderPanels(s.provider);
    el.imageSettingsBackdrop.hidden = false;
  }

  function closeImageSettingsModal() {
    el.imageSettingsBackdrop.hidden = true;
  }

  function saveImageSettingsModal() {
    const nextSettings = Images.sanitizeImageSettings({
      provider: el.imgProviderSelect.value,
      autoGenerate: el.imgAutoGenCheckbox.checked,
      promptBeforeGenerate: el.imgPromptBeforeGenCheckbox.checked,
      pollinationsApiKey: el.pollKeyInput.value,
      pollinationsModel: el.pollModelInput.value,
      geminiApiKey: el.geminiKeyInput.value,
      geminiModel: el.geminiModelInput.value,
      openaiBaseUrl: el.openaiBaseUrlInput.value,
      openaiApiKey: el.openaiKeyInput.value,
      openaiModel: el.openaiModelInput.value
    });
    ui.imageSettings = nextSettings;
    Storage.saveImageSettings(nextSettings);
    closeImageSettingsModal();
    showToast('已保存生图设置', 'success');

    const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
    if (info.currentSlotRecord && nextSettings.autoGenerate) {
      const dishName = info.currentSlotRecord.dishName;
      const resolved = Images.getResolvedDishImage(dishName, ui.selectedMeal);
      const savedDesc = getEffectiveDishDescription(dishName, ui.selectedMeal);
      if (!resolved.isCached && !resolved.isBuiltin) {
        if (nextSettings.promptBeforeGenerate && !savedDesc) {
          openStageDescPanel(dishName, false);
        } else {
          requestHeroImage(dishName, false, savedDesc);
        }
      }
    }
  }

  /* ===== Import / Share & Cross-Device Sync Modal ===== */
  function setSyncModalStatus(message, type) {
    if (!el.syncModalStatus) {
      return;
    }
    if (!message) {
      el.syncModalStatus.hidden = true;
      el.syncModalStatus.textContent = '';
      el.syncModalStatus.className = 'photo-modal-status';
      return;
    }
    el.syncModalStatus.hidden = false;
    el.syncModalStatus.textContent = message;
    el.syncModalStatus.className = 'photo-modal-status' + (type ? ' is-' + type : '');
  }

  function copyTextWithFallback(text, successMsg) {
    const fallbackCopy = function () {
      try {
        const prev = el.syncUrlInput.value;
        el.syncUrlInput.value = text;
        el.syncUrlInput.focus();
        el.syncUrlInput.select();
        document.execCommand('copy');
        el.syncUrlInput.value = prev;
        setSyncModalStatus(successMsg, 'success');
        showToast(successMsg, 'success');
      } catch (err) {
        setSyncModalStatus('自动复制受限，请长按链接框手动全选复制', 'error');
      }
    };

    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () {
        setSyncModalStatus(successMsg, 'success');
        showToast(successMsg, 'success');
      }).catch(fallbackCopy);
      return;
    }
    fallbackCopy();
  }

  function refreshSyncModalUrls(includeHistory) {
    const totalDishes = Storage.countTotalDishes(ui.state);
    const totalHistory = ui.state.history.length;
    el.syncModalSummary.textContent =
      '当前本机共 ' + totalDishes + ' 道菜 · ' + totalHistory + ' 条选饭记录，可一键同步至手机或电脑。';
    const url = Storage.encodeSyncUrl(ui.state, { includeHistory: includeHistory !== false });
    el.syncUrlInput.value = url;

    const isFileProtocol = typeof location !== 'undefined' && location.protocol === 'file:';
    el.syncUrlHint.textContent = isFileProtocol
      ? '当前为本地文件打开，已生成 #sync=... 同步口令，复制后粘贴到另一端下方第 2 栏即可同步（部署到 GitHub / Cloudflare Pages 后会自动生成可点击的 https:// 同步链接）。'
      : '复制同步链接发到微信或隔空投送，在另一端浏览器打开即可同步；若使用 iPhone 桌面全屏图标（主屏幕 App），复制链接后在下方第 2 栏粘贴同步即可。';

    const canNativeShare = !isFileProtocol &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function';
    el.nativeShareSyncBtn.hidden = !canNativeShare;
  }

  function openSyncModal(prefillText, statusMessage, statusType) {
    refreshSyncModalUrls(true);
    el.syncPasteInput.value = prefillText || '';
    setSyncModalStatus(statusMessage || '', statusType || '');
    el.syncModalBackdrop.hidden = false;
  }

  function closeSyncModal() {
    if (el.syncModalBackdrop) {
      el.syncModalBackdrop.hidden = true;
    }
    setSyncModalStatus('', '');
  }

  function applyParsedSyncAndRender(parsedRes, strategy) {
    cancelHeroAsync();
    closeStageDescPanel();
    ui.state = Storage.applySyncState(ui.state, parsedRes, strategy);
    ui.editingDishId = null;
    ui.justLanded = false;
    persistState();
    closeSyncModal();
    renderAll();

    if (strategy === 'merge') {
      showToast(
        '已合并导入（当前共 ' + Storage.countTotalDishes(ui.state) + ' 道菜、' + ui.state.history.length + ' 条记录）',
        'success'
      );
    } else if (parsedRes.mode === 'menu') {
      showToast('已同步更新三餐菜单（共 ' + parsedRes.dishCount + ' 道菜，本机历史记录已保留）', 'success');
    } else {
      showToast(
        '已同步更新（共 ' + parsedRes.dishCount + ' 道菜、' + parsedRes.historyCount + ' 条选饭记录）',
        'success'
      );
    }
  }

  function handlePasteSyncAction(strategy) {
    const raw = el.syncPasteInput.value;
    const parsed = Storage.parseSyncInput(raw);
    if (!parsed.ok) {
      setSyncModalStatus(parsed.error || '解析失败，请检查粘贴内容', 'error');
      showToast(parsed.error || '解析失败', 'error');
      return;
    }
    applyParsedSyncAndRender(parsed, strategy);
  }

  function consumeIncomingLocationHash() {
    if (typeof location === 'undefined' || !location.hash) {
      return;
    }
    const hash = String(location.hash);
    if (hash.indexOf('#sync=') !== 0 || hash.length <= 6) {
      return;
    }
    const parsed = Storage.parseSyncInput(hash);
    try {
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
        history.replaceState(null, '', location.pathname + location.search);
      }
    } catch (err) {
      // Ignore history API restrictions
    }

    if (!parsed.ok) {
      showToast(parsed.error || '同步链接无效或已截断', 'error');
      return;
    }

    // Fresh/default browser state auto-imports in zero clicks; customized device asks Replace vs Merge
    if (Storage.isUntouchedDefaultState(ui.state)) {
      applyParsedSyncAndRender(parsed, 'replace');
      return;
    }

    const summary = '🔗 检测到同步链接（含 ' + parsed.dishCount + ' 道菜' +
      (parsed.mode === 'menu' ? '，仅菜单' : '、' + parsed.historyCount + ' 条选饭记录') +
      '），请选择下方「覆盖同步」或「合并导入」：';
    openSyncModal(hash, summary, '');
  }

  function bindEvents() {
    el.prevDateBtn.addEventListener('click', function () {
      if (ui.isRolling) {
        return;
      }
      cancelHeroAsync();
      closeStageDescPanel();
      ui.selectedDate = Core.addDays(ui.selectedDate, -1);
      ui.justLanded = false;
      renderAll();
    });

    el.nextDateBtn.addEventListener('click', function () {
      if (ui.isRolling) {
        return;
      }
      cancelHeroAsync();
      closeStageDescPanel();
      ui.selectedDate = Core.addDays(ui.selectedDate, 1);
      ui.justLanded = false;
      renderAll();
    });

    el.dateInput.addEventListener('change', function () {
      if (ui.isRolling) {
        return;
      }
      if (Core.parseDateParts(el.dateInput.value)) {
        cancelHeroAsync();
        closeStageDescPanel();
        ui.selectedDate = el.dateInput.value;
        ui.justLanded = false;
        renderAll();
      }
    });

    el.todayBtn.addEventListener('click', function () {
      if (ui.isRolling) {
        return;
      }
      cancelHeroAsync();
      closeStageDescPanel();
      ui.selectedDate = Core.getLocalToday();
      ui.justLanded = false;
      renderAll();
    });

    el.imageSettingsBtn.addEventListener('click', function () {
      openImageSettingsModal();
    });

    el.dataMenuBtn.addEventListener('click', function () {
      ui.copyMenuOpen = false;
      el.copyPopover.hidden = true;
      openSyncModal('', '', '');
    });

    el.syncUrlInput.addEventListener('click', function () {
      el.syncUrlInput.select();
    });

    el.copyFullSyncBtn.addEventListener('click', function () {
      const fullUrl = Storage.encodeSyncUrl(ui.state, { includeHistory: true });
      el.syncUrlInput.value = fullUrl;
      copyTextWithFallback(fullUrl, '已复制完整同步链接（菜单+记录），发到另一端打开或粘贴即可');
    });

    el.copyMenuSyncBtn.addEventListener('click', function () {
      const menuUrl = Storage.encodeSyncUrl(ui.state, { includeHistory: false });
      el.syncUrlInput.value = menuUrl;
      copyTextWithFallback(menuUrl, '已复制三餐菜单链接（不含选饭记录）');
    });

    el.nativeShareSyncBtn.addEventListener('click', function () {
      if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
        return;
      }
      const fullUrl = Storage.encodeSyncUrl(ui.state, { includeHistory: true });
      el.syncUrlInput.value = fullUrl;
      navigator.share({
        title: '今天吃什么 · 菜单同步',
        text: '打开链接即可同步三餐菜单与选饭记录',
        url: fullUrl
      }).catch(function () {
        // User cancelled native share sheet
      });
    });

    el.syncReplaceBtn.addEventListener('click', function () {
      handlePasteSyncAction('replace');
    });

    el.syncMergeBtn.addEventListener('click', function () {
      handlePasteSyncAction('merge');
    });

    el.copyJsonTextBtn.addEventListener('click', function () {
      const jsonText = Storage.serializeStateJson(ui.state);
      copyTextWithFallback(jsonText, '已复制全部 JSON 备份文本，可在另一端粘贴同步');
    });

    el.exportBtn.addEventListener('click', function () {
      const filename = Storage.exportStateToJson(ui.state);
      setSyncModalStatus('已下载 JSON 备份文件：' + filename, 'success');
      showToast('已导出菜单备份（不含 API Key）：' + filename, 'success');
    });

    el.importBtn.addEventListener('click', function () {
      el.importFileInput.value = '';
      el.importFileInput.click();
    });

    el.importFileInput.addEventListener('change', function () {
      const file = el.importFileInput.files && el.importFileInput.files[0];
      if (!file) {
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        const res = Storage.parseSyncInput(String(reader.result || ''));
        if (!res.ok) {
          setSyncModalStatus(res.error || '导入失败', 'error');
          showToast(res.error || '导入失败', 'error');
          return;
        }
        closeSyncModal();
        openConfirmModal(
          '导入备份数据',
          '确定用该备份覆盖当前的菜单与历史记录吗？如需保留现有菜品可使用「粘贴同步 → 合并导入」。',
          '确认覆盖导入',
          function () {
            applyParsedSyncAndRender(res, 'replace');
          }
        );
      };
      reader.onerror = function () {
        showToast('读取文件失败', 'error');
      };
      reader.readAsText(file, 'utf-8');
    });

    el.syncCloseBtn.addEventListener('click', closeSyncModal);
    el.syncModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === el.syncModalBackdrop) {
        closeSyncModal();
      }
    });

    if (typeof root.addEventListener === 'function') {
      root.addEventListener('hashchange', consumeIncomingLocationHash);
    }

    // Hero photo actions
    el.stageRegenPhotoBtn.addEventListener('click', function () {
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (info.currentSlotRecord) {
        openStageDescPanel(info.currentSlotRecord.dishName, true);
      }
    });

    el.stageDescBtn.addEventListener('click', function () {
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (!info.currentSlotRecord) {
        return;
      }
      if (ui.stageDescOpen) {
        closeStageDescPanel();
      } else {
        openStageDescPanel(info.currentSlotRecord.dishName, true);
      }
    });

    el.stageDescInput.addEventListener('input', function () {
      ui.stageDescDraft = el.stageDescInput.value;
      updateDescCounter(el.stageDescInput, el.stageDescCount);
    });

    el.stageDescInput.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        el.stageDescGenBtn.click();
      }
    });

    el.stageDescChips.addEventListener('click', function (ev) {
      const chip = ev.target.closest('.desc-chip');
      if (!chip) {
        return;
      }
      appendChipToTextarea(el.stageDescInput, chip.getAttribute('data-chip'));
      ui.stageDescDraft = el.stageDescInput.value;
      updateDescCounter(el.stageDescInput, el.stageDescCount);
    });

    el.stageDescCancelBtn.addEventListener('click', closeStageDescPanel);

    el.stageDescSaveBtn.addEventListener('click', function () {
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (!info.currentSlotRecord) {
        return;
      }
      const dishName = info.currentSlotRecord.dishName;
      const saved = saveDishDescriptionForName(dishName, el.stageDescInput.value);
      ui.stageDescDraft = saved.clean;
      el.stageDescInput.value = saved.clean;
      updateDescCounter(el.stageDescInput, el.stageDescCount);
      renderDishList();
      renderPickerCard();
      if (saved.clean) {
        showToast('已保存「' + dishName + '」的外观描述' +
          (saved.syncedCount > 1 ? '（已同步 ' + saved.syncedCount + ' 个餐次）' : ''), 'success');
      } else {
        showToast('已清空「' + dishName + '」的外观描述');
      }
    });

    el.stageDescGenBtn.addEventListener('click', function () {
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (!info.currentSlotRecord || ui.heroImageLoading) {
        return;
      }
      const dishName = info.currentSlotRecord.dishName;
      const saved = saveDishDescriptionForName(dishName, el.stageDescInput.value);
      closeStageDescPanel();
      renderDishList();
      renderPickerCard();
      requestHeroImage(dishName, true, saved.clean);
    });

    el.stageEditPhotoBtn.addEventListener('click', function () {
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (info.currentSlotRecord) {
        openPhotoModal(info.currentSlotRecord.dishName, ui.selectedMeal);
      }
    });

    el.stageOpenKeyBtn.addEventListener('click', openImageSettingsModal);

    el.stageCooldownBtn.addEventListener('click', function () {
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (!info.currentSlotRecord) {
        return;
      }
      const dishName = info.currentSlotRecord.dishName;
      const dish = ui.state.dishes[ui.selectedMeal].find(function (d) {
        return Core.normalizeDishName(d.name) === Core.normalizeDishName(dishName);
      });
      const currentDays = Core.getDishCooldownDays(ui.state, dishName, ui.selectedMeal);
      openCooldownModal({
        mealType: ui.selectedMeal,
        dishId: dish ? dish.id : null,
        dishName: dishName,
        cooldownDays: currentDays
      });
    });

    el.drawBtn.addEventListener('click', function () {
      startDraw(false);
    });

    el.addDishForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      handleAddDishesFromRaw(el.singleDishInput.value, function () {
        el.singleDishInput.value = '';
        el.newDishDescInput.value = '';
        if (isCoarsePointer()) {
          el.singleDishInput.blur();
        } else {
          el.singleDishInput.focus();
        }
      }, el.newDishDescInput.value);
    });

    el.toggleNewDescBtn.addEventListener('click', function () {
      ui.newDescOpen = !ui.newDescOpen;
      el.newDishDescPanel.hidden = !ui.newDescOpen;
      el.toggleNewDescBtn.textContent = ui.newDescOpen ? '收起特征' : '📝 外观特征';
      if (ui.newDescOpen) {
        el.newDishDescInput.focus();
      }
    });

    el.toggleBatchBtn.addEventListener('click', function () {
      ui.batchOpen = !ui.batchOpen;
      el.batchPanel.hidden = !ui.batchOpen;
      el.toggleBatchBtn.textContent = ui.batchOpen ? '收起批量输入' : '批量输入';
      if (ui.batchOpen) {
        el.batchDishInput.focus();
      }
    });

    el.batchCancelBtn.addEventListener('click', function () {
      ui.batchOpen = false;
      el.batchPanel.hidden = true;
      el.toggleBatchBtn.textContent = '批量输入';
    });

    el.batchSubmitBtn.addEventListener('click', function () {
      handleAddDishesFromRaw(el.batchDishInput.value, function () {
        el.batchDishInput.value = '';
        ui.batchOpen = false;
      });
    });

    el.filterBar.addEventListener('click', function (ev) {
      const btn = ev.target.closest('.filter-btn');
      if (!btn) {
        return;
      }
      ui.filterMode = btn.getAttribute('data-filter') || 'all';
      renderDishList();
    });

    el.copyMenuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      ui.copyMenuOpen = !ui.copyMenuOpen;
      el.copyPopover.hidden = !ui.copyMenuOpen;
    });

    el.restoreDefaultBtn.addEventListener('click', function () {
      const meta = Core.MEAL_META[ui.selectedMeal];
      openConfirmModal(
        '恢复' + meta.label + '示例菜单',
        '这会将「' + meta.label + '」菜单重置为内置示例菜品，历史选饭记录会保留。',
        '恢复示例',
        function () {
          ui.state = Core.restoreDefaultDishesForMeal(ui.state, ui.selectedMeal);
          ui.editingDishId = null;
          persistState();
          renderAll();
          showToast('已恢复' + meta.label + '示例菜单', 'success');
        }
      );
    });

    el.clearMealBtn.addEventListener('click', function () {
      const meta = Core.MEAL_META[ui.selectedMeal];
      openConfirmModal(
        '清空' + meta.label + '菜单',
        '确定要清空「' + meta.label + '」中的全部菜品吗？历史选饭记录仍会保留以维持冷却规则。',
        '确认清空',
        function () {
          ui.state = Core.clearMealDishes(ui.state, ui.selectedMeal);
          ui.editingDishId = null;
          persistState();
          renderAll();
          showToast('已清空' + meta.label + '菜单');
        }
      );
    });

    // Generic confirm modal
    el.modalCancelBtn.addEventListener('click', closeConfirmModal);
    el.modalConfirmBtn.addEventListener('click', function () {
      const fn = ui.pendingConfirm;
      closeConfirmModal();
      if (typeof fn === 'function') {
        fn();
      }
    });
    el.modalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === el.modalBackdrop) {
        closeConfirmModal();
      }
    });

    // Cooldown modal events
    el.cooldownPresetGrid.addEventListener('click', function (ev) {
      const chip = ev.target.closest('.cd-preset-chip');
      if (!chip) {
        return;
      }
      const d = chip.getAttribute('data-days');
      el.cooldownDaysInput.value = d;
      updateCooldownPreview(d);
    });
    el.cooldownDecBtn.addEventListener('click', function () {
      const cur = Core.sanitizeCooldownDays(el.cooldownDaysInput.value, 3);
      const next = Math.max(0, cur - 1);
      el.cooldownDaysInput.value = String(next);
      updateCooldownPreview(next);
    });
    el.cooldownIncBtn.addEventListener('click', function () {
      const cur = Core.sanitizeCooldownDays(el.cooldownDaysInput.value, 3);
      const next = Math.min(365, cur + 1);
      el.cooldownDaysInput.value = String(next);
      updateCooldownPreview(next);
    });
    el.cooldownDaysInput.addEventListener('input', function () {
      if (el.cooldownDaysInput.value !== '') {
        updateCooldownPreview(el.cooldownDaysInput.value);
      }
    });
    el.cooldownDaysInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        saveCooldownModal();
      }
    });
    el.cooldownCancelBtn.addEventListener('click', closeCooldownModal);
    el.cooldownSaveBtn.addEventListener('click', saveCooldownModal);
    el.cooldownModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === el.cooldownModalBackdrop) {
        closeCooldownModal();
      }
    });

    // Photo modal events
    el.photoDescInput.addEventListener('input', function () {
      updateDescCounter(el.photoDescInput, el.photoDescCount, el.photoDescClearBtn);
    });

    el.photoDescInput.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        el.photoAiGenBtn.click();
      }
    });

    el.photoDescChips.addEventListener('click', function (ev) {
      const chip = ev.target.closest('.desc-chip');
      if (!chip) {
        return;
      }
      appendChipToTextarea(el.photoDescInput, chip.getAttribute('data-chip'));
      updateDescCounter(el.photoDescInput, el.photoDescCount, el.photoDescClearBtn);
    });

    el.photoDescClearBtn.addEventListener('click', function () {
      el.photoDescInput.value = '';
      updateDescCounter(el.photoDescInput, el.photoDescCount, el.photoDescClearBtn);
      el.photoDescInput.focus();
    });

    el.photoDescSaveBtn.addEventListener('click', function () {
      const dishName = ui.photoModalDishName;
      if (!dishName) {
        return;
      }
      const saved = saveDishDescriptionForName(dishName, el.photoDescInput.value);
      el.photoDescInput.value = saved.clean;
      updateDescCounter(el.photoDescInput, el.photoDescCount, el.photoDescClearBtn);
      renderDishList();
      if (ui.heroImageDishKey === Core.normalizeDishName(dishName)) {
        renderPickerCard();
      }
      setPhotoModalStatus(saved.clean ? '外观描述已保存，点下方按钮即可按此生图' : '已清空外观描述', saved.clean ? 'success' : '');
    });

    el.photoAiGenBtn.addEventListener('click', function () {
      const dishName = ui.photoModalDishName;
      if (!dishName || ui.photoModalBusy) {
        return;
      }
      const saved = saveDishDescriptionForName(dishName, el.photoDescInput.value);
      el.photoDescInput.value = saved.clean;
      updateDescCounter(el.photoDescInput, el.photoDescCount, el.photoDescClearBtn);
      renderDishList();
      if (ui.heroImageDishKey === Core.normalizeDishName(dishName)) {
        renderPickerCard();
      }
      const token = ui.photoModalToken;
      setPhotoModalStatus('', '');
      setPhotoModalBusy(true, saved.clean
        ? '✨ 正在按描述绘制「' + dishName + '」卡通图…'
        : '✨ 正在为「' + dishName + '」绘制卡通美食图…');
      Images.generateDishImage(dishName, ui.imageSettings, { force: true, description: saved.clean }).then(function (res) {
        if (token !== ui.photoModalToken) {
          return;
        }
        setPhotoModalBusy(false);
        if (res.ok) {
          setPhotoModalStatus('卡通插画生成成功，已永久缓存到本地', 'success');
          syncAfterImageUpdated(dishName);
          return;
        }
        setPhotoModalStatus(res.message || '生成失败，可稍后重试或改用本地图片', 'error');
      });
    });

    el.photoUploadBtn.addEventListener('click', function () {
      el.photoFileInput.value = '';
      el.photoFileInput.click();
    });

    el.photoFileInput.addEventListener('change', function () {
      const file = el.photoFileInput.files && el.photoFileInput.files[0];
      if (!file) {
        return;
      }
      handlePhotoFileOrBlob(file, 'upload', '本地图片已压缩并缓存');
    });

    el.photoUrlForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const rawUrl = el.photoUrlInput.value.trim();
      if (!/^https?:\/\//i.test(rawUrl)) {
        setPhotoModalStatus('请输入以 http:// 或 https:// 开头的图片链接', 'error');
        return;
      }
      const dishName = ui.photoModalDishName;
      if (!dishName || ui.photoModalBusy) {
        return;
      }
      const token = ui.photoModalToken;
      setPhotoModalBusy(true, '正在读取并缓存网络图片…');
      Images.fetchAndCacheExternalUrl(dishName, rawUrl, 'url').then(function (res) {
        if (token !== ui.photoModalToken) {
          return;
        }
        setPhotoModalBusy(false);
        if (res.ok) {
          el.photoUrlInput.value = '';
          setPhotoModalStatus(
            res.directUrl ? '已保存图片链接（受跨域限制未能离线压缩）' : '已下载并缓存到本地',
            'success'
          );
          syncAfterImageUpdated(dishName);
        }
      });
    });

    el.photoResetBtn.addEventListener('click', function () {
      const dishName = ui.photoModalDishName;
      if (!dishName) {
        return;
      }
      Images.deleteCachedImage(dishName).then(function () {
        const hasBuiltin = Boolean(Images.getBuiltinCartoonUrl(dishName));
        setPhotoModalStatus(hasBuiltin ? '已恢复为内置 Nano Banana 3 手绘卡通图' : '已恢复为默认分类卡通插画', '');
        syncAfterImageUpdated(dishName);
      });
    });

    el.photoCloseBtn.addEventListener('click', closePhotoModal);
    el.photoModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === el.photoModalBackdrop) {
        closePhotoModal();
      }
    });

    document.addEventListener('paste', function (ev) {
      if (el.photoModalBackdrop.hidden || ui.photoModalBusy) {
        return;
      }
      const items = ev.clipboardData && ev.clipboardData.items;
      if (!items) {
        return;
      }
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          const blob = items[i].getAsFile();
          if (blob) {
            ev.preventDefault();
            handlePhotoFileOrBlob(blob, 'paste', '已从剪贴板粘贴并缓存图片');
          }
          break;
        }
      }
    });

    // Image settings modal events
    el.imgProviderSelect.addEventListener('change', function () {
      updateProviderPanels(el.imgProviderSelect.value);
    });
    el.imageSettingsBackdrop.addEventListener('click', function (ev) {
      const toggleBtn = ev.target.closest('.secret-toggle-btn');
      if (toggleBtn) {
        const inputEl = document.getElementById(toggleBtn.getAttribute('data-target'));
        if (inputEl) {
          const show = inputEl.type === 'password';
          inputEl.type = show ? 'text' : 'password';
          toggleBtn.textContent = show ? '隐藏' : '显示';
        }
        return;
      }
      if (ev.target === el.imageSettingsBackdrop) {
        closeImageSettingsModal();
      }
    });
    el.clearImageCacheBtn.addEventListener('click', function () {
      Images.clearImageCache().then(function () {
        el.cacheCountText.textContent = '已缓存 0 张自定义生成图片';
        renderDishList();
        const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
        if (info.currentSlotRecord) {
          applyHeroPhotoDom(info.currentSlotRecord.dishName);
        }
        showToast('已清空全部自定义图片缓存');
      });
    });
    el.imgSettingsCancelBtn.addEventListener('click', closeImageSettingsModal);
    el.imgSettingsSaveBtn.addEventListener('click', saveImageSettingsModal);

    // Popover outside clicks
    document.addEventListener('click', function (ev) {
      if (ui.copyMenuOpen && !ev.target.closest('.copy-menu-wrap')) {
        ui.copyMenuOpen = false;
        el.copyPopover.hidden = true;
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (!el.modalBackdrop.hidden) {
          closeConfirmModal();
          return;
        }
        if (!el.cooldownModalBackdrop.hidden) {
          closeCooldownModal();
          return;
        }
        if (!el.photoModalBackdrop.hidden) {
          closePhotoModal();
          return;
        }
        if (!el.imageSettingsBackdrop.hidden) {
          closeImageSettingsModal();
          return;
        }
        if (!el.syncModalBackdrop.hidden) {
          closeSyncModal();
          return;
        }
        if (ui.copyMenuOpen) {
          ui.copyMenuOpen = false;
          el.copyPopover.hidden = true;
          return;
        }
        if (ui.stageDescOpen) {
          closeStageDescPanel();
          return;
        }
      }

      if (ev.code === 'Space' && !ev.repeat && !anyModalOpen()) {
        const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'button' || tag === 'select' ||
            (ev.target && ev.target.isContentEditable)) {
          return;
        }
        if (!el.drawBtn.disabled && !ui.isRolling) {
          ev.preventDefault();
          startDraw(false);
        }
      }
    });
  }

  function init() {
    cacheElements();
    const loaded = Storage.loadState();
    ui.state = loaded.state;
    ui.imageSettings = Storage.loadImageSettings();
    if (!loaded.storageAvailable) {
      ui.storageWarningShown = true;
      showToast('当前环境不支持本地自动保存，请使用右上角备份导出', 'error');
    } else if (loaded.corrupted) {
      showToast('检测到本地数据损坏，已自动恢复默认示例菜单', 'error');
    }
    bindEvents();
    renderAll();
    consumeIncomingLocationHash();

    Images.initCache().then(function () {
      renderDishList();
      const info = Core.getEligibleDishes(ui.state, ui.selectedDate, ui.selectedMeal);
      if (info.currentSlotRecord) {
        applyHeroPhotoDom(info.currentSlotRecord.dishName);
      }
    });

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && root.isSecureContext &&
        typeof location !== 'undefined' &&
        (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {
        // Ignore registration error in restricted browser contexts
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  root.MealPicker = root.MealPicker || {};
  root.MealPicker.App = {
    getState: function () {
      return ui.state;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
