/**
 * Tenor Bel Canto Studio — Main Application Controller
 */
(function (global) {
  'use strict';

  const { Theory, STAGES, EXERCISES, PianoAudioEngine, PianoStrip } = global.TenorStudio;
  const STORAGE_KEY = 'tenor_belcanto_prefs_v2';

  // ==================== State ====================
  const state = {
    exerciseIndex: 0,
    stageFilter: 0, // 0 = all, 1..5 = stage id
    currentRootMidi: 60, // C4
    bpm: EXERCISES[0].defaultBpm,
    direction: 'up', // 'up' | 'down'
    loopKey: false,
    melodyGuide: true,
    vowel: 'a',
    isPlaying: false,
    anticipating: false,

    // Voice & Range settings (C4 – C6 system)
    voicePresetId: 'lyric',
    primoMidi: Theory.VOICE_PRESETS.lyric.primoMidi,
    secondoMidi: Theory.VOICE_PRESETS.lyric.secondoMidi,
    minMidi: Theory.noteToMidi('C4'), // 60
    maxMidi: Theory.noteToMidi('A5'), // 81

    // Loudness settings
    volumePct: 150,
    speakerBoost: true,

    wakeLock: null
  };

  // ==================== DOM References ====================
  const dom = {
    app: document.getElementById('app'),
    audioStatusPill: document.getElementById('audioStatusPill'),
    audioStatusText: document.getElementById('audioStatusText'),
    btnSettings: document.getElementById('btnSettings'),
    voicePresetShort: document.getElementById('voicePresetShort'),

    btnOpenExercises: document.getElementById('btnOpenExercises'),
    exStageBadge: document.getElementById('exStageBadge'),
    exTitleDisplay: document.getElementById('exTitleDisplay'),
    exNotationDisplay: document.getElementById('exNotationDisplay'),

    stageCard: document.getElementById('stageCard'),
    zoneBadge: document.getElementById('zoneBadge'),
    wakeLockBadge: document.getElementById('wakeLockBadge'),
    currentKeyDisplay: document.getElementById('currentKeyDisplay'),
    peakNoteDisplay: document.getElementById('peakNoteDisplay'),
    liveNoteBadge: document.getElementById('liveNoteBadge'),
    phraseProgressFill: document.getElementById('phraseProgressFill'),
    formulaBox: document.getElementById('formulaBox'),
    anticipationTag: document.getElementById('anticipationTag'),
    formulaMain: document.getElementById('formulaMain'),
    formulaDetail: document.getElementById('formulaDetail'),
    coachingTip: document.getElementById('coachingTip'),

    vowelButtons: Array.from(document.querySelectorAll('.vowel-btn')),
    pianoContainer: document.getElementById('pianoContainer'),

    btnPrevKey: document.getElementById('btnPrevKey'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    iconPlay: document.getElementById('iconPlay'),
    iconPause: document.getElementById('iconPause'),
    btnNextKey: document.getElementById('btnNextKey'),

    btnDirection: document.getElementById('btnDirection'),
    directionIcon: document.getElementById('directionIcon'),
    directionText: document.getElementById('directionText'),
    btnLoopKey: document.getElementById('btnLoopKey'),
    btnMelody: document.getElementById('btnMelody'),

    btnBpmMinus: document.getElementById('btnBpmMinus'),
    btnBpmPlus: document.getElementById('btnBpmPlus'),
    bpmSlider: document.getElementById('bpmSlider'),
    bpmDisplay: document.getElementById('bpmDisplay'),
    rangeQuickDisplay: document.getElementById('rangeQuickDisplay'),

    btnSpeakerBoost: document.getElementById('btnSpeakerBoost'),
    speakerBoostLabel: document.getElementById('speakerBoostLabel'),
    volumeSlider: document.getElementById('volumeSlider'),
    volumeDisplay: document.getElementById('volumeDisplay'),

    // Exercise Drawer
    exerciseDrawer: document.getElementById('exerciseDrawer'),
    btnCloseExercises: document.getElementById('btnCloseExercises'),
    stageTabs: document.getElementById('stageTabs'),
    exerciseList: document.getElementById('exerciseList'),

    // Settings Drawer
    settingsDrawer: document.getElementById('settingsDrawer'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    voicePresetList: document.getElementById('voicePresetList'),
    btnPrimoDown: document.getElementById('btnPrimoDown'),
    btnPrimoUp: document.getElementById('btnPrimoUp'),
    primoNoteValue: document.getElementById('primoNoteValue'),
    btnSecondoDown: document.getElementById('btnSecondoDown'),
    btnSecondoUp: document.getElementById('btnSecondoUp'),
    secondoNoteValue: document.getElementById('secondoNoteValue'),
    selectMinNote: document.getElementById('selectMinNote'),
    selectMaxNote: document.getElementById('selectMaxNote'),
    btnResetSettings: document.getElementById('btnResetSettings')
  };

  // ==================== Persistence ====================
  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.voicePresetId && Theory.VOICE_PRESETS[saved.voicePresetId]) {
        state.voicePresetId = saved.voicePresetId;
      }
      if (typeof saved.primoMidi === 'number') state.primoMidi = saved.primoMidi;
      if (typeof saved.secondoMidi === 'number') state.secondoMidi = saved.secondoMidi;
      if (typeof saved.minMidi === 'number') state.minMidi = saved.minMidi;
      if (typeof saved.maxMidi === 'number') state.maxMidi = saved.maxMidi;
      if (typeof saved.volumePct === 'number') state.volumePct = saved.volumePct;
      if (typeof saved.speakerBoost === 'boolean') state.speakerBoost = saved.speakerBoost;
    } catch (e) {
      // Ignore storage errors in private browsing
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        voicePresetId: state.voicePresetId,
        primoMidi: state.primoMidi,
        secondoMidi: state.secondoMidi,
        minMidi: state.minMidi,
        maxMidi: state.maxMidi,
        volumePct: state.volumePct,
        speakerBoost: state.speakerBoost
      }));
    } catch (e) {}
  }

  function getPassaggioConfig() {
    return {
      primoMidi: state.primoMidi,
      secondoMidi: state.secondoMidi,
      highMidi: state.secondoMidi + 3
    };
  }

  function getCurrentExercise() {
    return EXERCISES[state.exerciseIndex];
  }

  function getMaxRootForExercise(ex) {
    return Math.max(state.minMidi, state.maxMidi - ex.maxInterval);
  }

  // ==================== Wake Lock API ====================
  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      if (state.wakeLock) return;
      state.wakeLock = await navigator.wakeLock.request('screen');
      dom.wakeLockBadge.classList.remove('hidden');
      state.wakeLock.addEventListener('release', () => {
        state.wakeLock = null;
        dom.wakeLockBadge.classList.add('hidden');
      });
    } catch (e) {
      // Wake lock denied or unsupported
    }
  }

  async function releaseWakeLock() {
    if (state.wakeLock) {
      try {
        await state.wakeLock.release();
      } catch (e) {}
      state.wakeLock = null;
      dom.wakeLockBadge.classList.add('hidden');
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.isPlaying) {
      requestWakeLock();
    }
  });

  // ==================== Audio Engine & Piano Setup ====================
  let anticipateClearTimer = null;

  const engine = new PianoAudioEngine({
    onAudioStatus: ({ mode, progress }) => {
      dom.audioStatusPill.classList.remove('ready', 'fallback');
      if (mode === 'loading') {
        dom.audioStatusText.textContent = `加载钢琴 ${progress}%`;
      } else if (mode === 'salamander') {
        dom.audioStatusPill.classList.add('ready');
        dom.audioStatusText.textContent = '真实三角钢琴';
      } else if (mode === 'fallback') {
        dom.audioStatusPill.classList.add('fallback');
        dom.audioStatusText.textContent = '柔和兜底音色';
      }
    },
    onNoteOn: (midi, role) => {
      piano.noteOn(midi, role);
    },
    onNoteOff: (midi, role) => {
      piano.noteOff(midi, role);
    },
    onKeyChange: (newRootMidi, phase) => {
      state.currentRootMidi = newRootMidi;
      clearAnticipation();
      dom.phraseProgressFill.style.width = '0%';
      dom.liveNoteBadge.textContent = phase === 'intro' ? '预备起音' : '新调起音';
      renderStage();
    },
    onBreath: (nextRootMidi) => {
      clearAnticipation();
      dom.phraseProgressFill.style.width = '100%';
      if (state.loopKey) {
        dom.liveNoteBadge.textContent = '换气 · 重复本调';
      } else {
        dom.liveNoteBadge.textContent = `换气 → ${Theory.midiToKeyLabel(nextRootMidi)}`;
      }
    },
    onAnticipate: ({ peakMidi }) => {
      const cfg = getPassaggioConfig();
      const zone = Theory.getZoneForMidi(peakMidi, cfg);
      if (zone === 'transition' || zone === 'cover' || zone === 'high') {
        triggerAnticipation(zone, peakMidi);
      }
    },
    onPhraseNote: ({ midi, noteIndex, totalNotes, label, messa }) => {
      const pct = Math.round(((noteIndex + 1) / totalNotes) * 100);
      dom.phraseProgressFill.style.width = `${pct}%`;
      const noteStr = Theory.midiToDisplayNote(midi);
      if (messa) {
        dom.liveNoteBadge.textContent = `长音 ${noteStr} pp＜f＞pp`;
      } else if (label) {
        dom.liveNoteBadge.textContent = `${noteStr} · [${label}]`;
        // For Italian 5-vowel legato exercise, sync vowel display dynamically
        if (['a', 'e', 'i', 'o', 'u'].includes(label)) {
          setVowel(label, true);
        }
      } else {
        dom.liveNoteBadge.textContent = `当前音 ${noteStr}`;
      }
    },
    onDirectionAutoSwitch: (newDir) => {
      state.direction = newDir;
      renderControls();
    },
    onStop: () => {
      piano.clearAll();
      clearAnticipation();
      dom.liveNoteBadge.textContent = '已暂停';
      dom.phraseProgressFill.style.width = '0%';
    }
  });

  const piano = new PianoStrip(dom.pianoContainer, {
    minMidi: 60, // C4
    maxMidi: 84, // C6
    onKeyTap: (midi) => {
      engine.previewSingleNote(midi);
    }
  });

  function triggerAnticipation(zone, peakMidi) {
    state.anticipating = true;
    dom.stageCard.classList.add('anticipate-pulse');
    dom.formulaBox.classList.add('anticipate-active');
    dom.anticipationTag.classList.remove('hidden');
    const peakName = Theory.midiToDisplayNote(peakMidi);
    if (zone === 'transition') {
      dom.anticipationTag.textContent = `⚡ 即将到达过渡音 ${peakName} · 准备关闭`;
    } else {
      dom.anticipationTag.textContent = `🔥 即将到达关闭高音 ${peakName} · 立即转换母音`;
    }

    if (anticipateClearTimer) clearTimeout(anticipateClearTimer);
    anticipateClearTimer = setTimeout(() => {
      clearAnticipation();
    }, 3600);
  }

  function clearAnticipation() {
    state.anticipating = false;
    if (anticipateClearTimer) {
      clearTimeout(anticipateClearTimer);
      anticipateClearTimer = null;
    }
    dom.stageCard.classList.remove('anticipate-pulse');
    dom.formulaBox.classList.remove('anticipate-active');
    dom.anticipationTag.classList.add('hidden');
  }

  // ==================== Exercise Selection ====================
  function selectExercise(index, autoKeepPlaying = false) {
    const wasPlaying = state.isPlaying;
    if (wasPlaying && !autoKeepPlaying) {
      stopPlayback();
    }

    state.exerciseIndex = index;
    const ex = getCurrentExercise();
    state.bpm = ex.defaultBpm;
    state.direction = ex.defaultDirection || 'up';
    state.vowel = ex.defaultVowel || 'a';

    // Set smart starting root key based on exercise direction and range (C4 – C6)
    const exDefaultMin = Theory.noteToMidi(ex.defaultMinNote || 'C4');

    // Special case: Exercise 17 (Cooldown) starts from E5 (top) going down to C4
    if (ex.id === 'ex-17') {
      state.direction = 'down';
      // 5 4 3 2 1 where top note (5 = +7 semitones) starts at E5 (76) => root = A4 (69)
      state.currentRootMidi = Math.max(state.minMidi, 76 - ex.maxInterval);
    } else {
      const startRoot = Math.max(state.minMidi, exDefaultMin);
      const maxRoot = getMaxRootForExercise(ex);
      state.currentRootMidi = Math.min(startRoot, maxRoot);
    }

    // Update slider bounds gently while allowing wide range
    dom.bpmSlider.min = Math.min(48, ex.minBpm);
    dom.bpmSlider.max = Math.max(168, ex.maxBpm);
    dom.bpmSlider.value = state.bpm;

    syncEngineConfig();
    renderAll();

    if (wasPlaying && autoKeepPlaying) {
      startPlayback();
    }
  }

  function syncEngineConfig() {
    engine.configure({
      exercise: getCurrentExercise(),
      rootMidi: state.currentRootMidi,
      bpm: state.bpm,
      melodyGuide: state.melodyGuide,
      loopKey: state.loopKey,
      direction: state.direction,
      minMidi: state.minMidi,
      maxMidi: state.maxMidi
    });
    engine.setLoudness(state.volumePct, state.speakerBoost);
  }

  // ==================== Playback Control ====================
  async function startPlayback() {
    try {
      syncEngineConfig();
      state.isPlaying = true;
      renderPlayButton();
      // IMPORTANT: Start audio FIRST synchronously inside user gesture for iOS Safari & WeChat
      await engine.start();
      // Request Wake Lock AFTER audio is unlocked so it never breaks iOS gesture chain
      requestWakeLock();
    } catch (err) {
      state.isPlaying = false;
      renderPlayButton();
      const msg = (err && err.message) ? err.message.slice(0, 18) : '请刷新重试';
      dom.liveNoteBadge.textContent = `启动失败: ${msg}`;
      console.error(err);
    }
  }

  function stopPlayback() {
    state.isPlaying = false;
    engine.stop();
    releaseWakeLock();
    renderPlayButton();
  }

  function togglePlayback() {
    if (state.isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  function shiftSemitone(delta) {
    const ex = getCurrentExercise();
    const minRoot = 55; // G3 hard floor
    const maxRoot = 84 - ex.maxInterval; // Keep peak <= C6 (84)
    const next = Math.max(minRoot, Math.min(maxRoot, state.currentRootMidi + delta));
    state.currentRootMidi = next;
    clearAnticipation();
    renderStage();
    if (state.isPlaying) {
      engine.jumpToKey(next);
    } else {
      engine.previewKey(next);
    }
  }

  function setBpm(newBpm) {
    const clamped = Math.max(48, Math.min(172, Math.round(newBpm)));
    state.bpm = clamped;
    dom.bpmSlider.value = clamped;
    dom.bpmDisplay.textContent = `${clamped} BPM`;
    engine.configure({ bpm: clamped });
  }

  function setVowel(v, silentBtn = false) {
    state.vowel = v;
    dom.vowelButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.vowel === v);
    });
    if (!silentBtn) {
      renderStage();
    } else {
      renderFormulaOnly();
    }
  }

  // ==================== Rendering ====================
  function renderAll() {
    renderExerciseBar();
    renderStage();
    renderControls();
    piano.updatePassaggioZones(getPassaggioConfig());
    renderSettingsSummary();
  }

  function renderExerciseBar() {
    const ex = getCurrentExercise();
    const stageObj = STAGES.find((s) => s.id === ex.stage);
    dom.exStageBadge.textContent = `阶段${['一', '二', '三', '四', '五'][ex.stage - 1]}`;
    dom.exTitleDisplay.textContent = `${ex.num}. ${ex.title}`;
    dom.exNotationDisplay.textContent = `${ex.notation} · 推荐 ${ex.recommendedVowel}`;
    dom.coachingTip.textContent = ex.tip;
    if (stageObj) {
      dom.exStageBadge.title = stageObj.fullName;
    }
  }

  function renderStage() {
    const ex = getCurrentExercise();
    const peakMidi = state.currentRootMidi + ex.maxInterval;
    const cfg = getPassaggioConfig();
    const info = Theory.getZoneInfo(peakMidi, cfg, state.vowel);

    // Apply dynamic theme class to app shell
    dom.app.classList.remove('zone-natural', 'zone-transition', 'zone-cover');
    dom.app.classList.add(info.themeClass);

    dom.zoneBadge.textContent = `${info.badge} · ${info.rangeNote}`;
    dom.currentKeyDisplay.textContent = Theory.midiToKeyLabel(state.currentRootMidi);
    dom.peakNoteDisplay.textContent = Theory.midiToDisplayNote(peakMidi);

    renderFormulaOnly();

    // Update coaching tip with dynamic passaggio guidance when entering transition/cover
    if (info.zone === 'natural') {
      dom.coachingTip.textContent = ex.tip;
    } else {
      dom.coachingTip.textContent = `${info.headline}｜${ex.tip}`;
    }
  }

  function renderFormulaOnly() {
    const ex = getCurrentExercise();
    const peakMidi = state.currentRootMidi + ex.maxInterval;
    const info = Theory.getZoneInfo(peakMidi, getPassaggioConfig(), state.vowel);
    dom.formulaMain.textContent = info.formulaMain;
    dom.formulaDetail.textContent = info.formulaDetail;
  }

  function renderPlayButton() {
    dom.iconPlay.classList.toggle('hidden', state.isPlaying);
    dom.iconPause.classList.toggle('hidden', !state.isPlaying);
  }

  function renderControls() {
    renderPlayButton();
    dom.bpmDisplay.textContent = `${state.bpm} BPM`;
    dom.bpmSlider.value = state.bpm;
    dom.rangeQuickDisplay.textContent = `${Theory.midiToDisplayNote(state.minMidi)} – ${Theory.midiToDisplayNote(state.maxMidi)}`;

    // Direction button
    if (state.direction === 'up') {
      dom.directionIcon.textContent = '↑';
      dom.directionText.textContent = '自动上行';
    } else {
      dom.directionIcon.textContent = '↓';
      dom.directionText.textContent = '自动下行';
    }

    // Loop key button
    dom.btnLoopKey.classList.toggle('active-lock', state.loopKey);

    // Melody guide button
    dom.btnMelody.classList.toggle('active-soft', state.melodyGuide);

    // Speaker boost & volume controls
    dom.btnSpeakerBoost.classList.toggle('active', state.speakerBoost);
    dom.btnSpeakerBoost.setAttribute('aria-pressed', String(state.speakerBoost));
    dom.speakerBoostLabel.textContent = state.speakerBoost ? '外放增强' : '耳机标准';
    dom.volumeSlider.value = state.volumePct;
    dom.volumeDisplay.textContent = `${state.volumePct}%`;

    // Vowel active state
    dom.vowelButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.vowel === state.vowel);
    });
  }

  function renderSettingsSummary() {
    const preset = Theory.VOICE_PRESETS[state.voicePresetId] || Theory.VOICE_PRESETS.lyric;
    dom.voicePresetShort.textContent = preset.name.replace('男高音', '');
    dom.primoNoteValue.textContent = Theory.midiToDisplayNote(state.primoMidi);
    dom.secondoNoteValue.textContent = Theory.midiToDisplayNote(state.secondoMidi);
    dom.rangeQuickDisplay.textContent = `${Theory.midiToDisplayNote(state.minMidi)} – ${Theory.midiToDisplayNote(state.maxMidi)}`;
  }

  // ==================== Exercise Drawer Rendering ====================
  function renderExerciseDrawer() {
    // Stage tabs
    dom.stageTabs.innerHTML = '';
    const allTab = document.createElement('button');
    allTab.type = 'button';
    allTab.className = `stage-tab ${state.stageFilter === 0 ? 'active' : ''}`;
    allTab.textContent = '全部 (17)';
    allTab.addEventListener('click', () => {
      state.stageFilter = 0;
      renderExerciseDrawer();
    });
    dom.stageTabs.appendChild(allTab);

    STAGES.forEach((st) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-tab ${state.stageFilter === st.id ? 'active' : ''}`;
      btn.textContent = `${st.id}. ${st.name}`;
      btn.addEventListener('click', () => {
        state.stageFilter = st.id;
        renderExerciseDrawer();
      });
      dom.stageTabs.appendChild(btn);
    });

    // Exercise list
    dom.exerciseList.innerHTML = '';
    const filtered = state.stageFilter === 0
      ? EXERCISES
      : EXERCISES.filter((e) => e.stage === state.stageFilter);

    filtered.forEach((ex) => {
      const idx = EXERCISES.findIndex((item) => item.id === ex.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `ex-item ${idx === state.exerciseIndex ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="ex-item-top">
          <span class="ex-item-title">${ex.num}. ${ex.title}</span>
          <span class="ex-item-meta">${ex.defaultBpm} BPM · ${ex.recommendedVowel}</span>
        </div>
        <div class="ex-item-notation">${ex.notation}</div>
        <div class="ex-item-tip">${ex.tip}</div>
      `;
      card.addEventListener('click', () => {
        selectExercise(idx, false);
        closeDrawer(dom.exerciseDrawer);
      });
      dom.exerciseList.appendChild(card);
    });
  }

  // ==================== Settings Drawer Rendering ====================
  function populateRangeSelects() {
    // Min note options: A3 (57) to C5 (72)
    dom.selectMinNote.innerHTML = '';
    for (let m = 57; m <= 72; m++) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = Theory.midiToDisplayNote(m);
      if (m === state.minMidi) opt.selected = true;
      dom.selectMinNote.appendChild(opt);
    }

    // Max note options: E5 (76) to C6 (84)
    dom.selectMaxNote.innerHTML = '';
    for (let m = 76; m <= 84; m++) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = Theory.midiToDisplayNote(m);
      if (m === state.maxMidi) opt.selected = true;
      dom.selectMaxNote.appendChild(opt);
    }
  }

  function renderSettingsDrawer() {
    dom.voicePresetList.innerHTML = '';
    Object.values(Theory.VOICE_PRESETS).forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-card ${state.voicePresetId === preset.id ? 'active' : ''}`;
      btn.innerHTML = `
        <strong>${preset.name}</strong>
        <span>${Theory.midiToDisplayNote(preset.primoMidi)} / ${Theory.midiToDisplayNote(preset.secondoMidi)}</span>
      `;
      btn.addEventListener('click', () => {
        state.voicePresetId = preset.id;
        state.primoMidi = preset.primoMidi;
        state.secondoMidi = preset.secondoMidi;
        savePrefs();
        renderSettingsDrawer();
        renderAll();
      });
      dom.voicePresetList.appendChild(btn);
    });

    populateRangeSelects();
    renderSettingsSummary();
  }

  function openDrawer(el) {
    el.classList.remove('hidden');
  }

  function closeDrawer(el) {
    el.classList.add('hidden');
  }

  // ==================== Event Bindings ====================
  function bindEvents() {
    // Transport
    dom.btnPlayPause.addEventListener('click', togglePlayback);
    dom.btnPrevKey.addEventListener('click', () => shiftSemitone(-1));
    dom.btnNextKey.addEventListener('click', () => shiftSemitone(1));

    // Toggles
    dom.btnDirection.addEventListener('click', () => {
      state.direction = state.direction === 'up' ? 'down' : 'up';
      engine.configure({ direction: state.direction });
      renderControls();
    });

    dom.btnLoopKey.addEventListener('click', () => {
      state.loopKey = !state.loopKey;
      engine.configure({ loopKey: state.loopKey });
      renderControls();
    });

    dom.btnMelody.addEventListener('click', () => {
      state.melodyGuide = !state.melodyGuide;
      engine.configure({ melodyGuide: state.melodyGuide });
      renderControls();
    });

    // Tempo
    dom.bpmSlider.addEventListener('input', (e) => {
      setBpm(parseInt(e.target.value, 10));
    });
    dom.btnBpmMinus.addEventListener('click', () => setBpm(state.bpm - 5));
    dom.btnBpmPlus.addEventListener('click', () => setBpm(state.bpm + 5));

    // Volume & Speaker Boost
    dom.volumeSlider.addEventListener('input', (e) => {
      state.volumePct = parseInt(e.target.value, 10);
      dom.volumeDisplay.textContent = `${state.volumePct}%`;
      engine.setLoudness(state.volumePct, state.speakerBoost);
      savePrefs();
    });

    dom.btnSpeakerBoost.addEventListener('click', () => {
      state.speakerBoost = !state.speakerBoost;
      // When switching to headphone standard mode, gently adjust default if still at 150%
      if (!state.speakerBoost && state.volumePct === 150) {
        state.volumePct = 100;
      } else if (state.speakerBoost && state.volumePct === 100) {
        state.volumePct = 150;
      }
      engine.setLoudness(state.volumePct, state.speakerBoost);
      savePrefs();
      renderControls();
    });

    // Vowels
    dom.vowelButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setVowel(btn.dataset.vowel);
      });
    });

    // Exercise Drawer
    dom.btnOpenExercises.addEventListener('click', () => {
      renderExerciseDrawer();
      openDrawer(dom.exerciseDrawer);
    });
    dom.btnCloseExercises.addEventListener('click', () => closeDrawer(dom.exerciseDrawer));
    dom.exerciseDrawer.addEventListener('click', (e) => {
      if (e.target === dom.exerciseDrawer) closeDrawer(dom.exerciseDrawer);
    });

    // Settings Drawer
    dom.btnSettings.addEventListener('click', () => {
      renderSettingsDrawer();
      openDrawer(dom.settingsDrawer);
    });
    dom.btnCloseSettings.addEventListener('click', () => closeDrawer(dom.settingsDrawer));
    dom.settingsDrawer.addEventListener('click', (e) => {
      if (e.target === dom.settingsDrawer) closeDrawer(dom.settingsDrawer);
    });

    // Manual Passaggio tuning (C4 – C6 system)
    dom.btnPrimoDown.addEventListener('click', () => {
      if (state.primoMidi > 70) {
        state.primoMidi -= 1;
        savePrefs();
        renderAll();
      }
    });
    dom.btnPrimoUp.addEventListener('click', () => {
      if (state.primoMidi < state.secondoMidi - 1) {
        state.primoMidi += 1;
        savePrefs();
        renderAll();
      }
    });
    dom.btnSecondoDown.addEventListener('click', () => {
      if (state.secondoMidi > state.primoMidi + 1) {
        state.secondoMidi -= 1;
        savePrefs();
        renderAll();
      }
    });
    dom.btnSecondoUp.addEventListener('click', () => {
      if (state.secondoMidi < 82) {
        state.secondoMidi += 1;
        savePrefs();
        renderAll();
      }
    });

    // Range selects
    dom.selectMinNote.addEventListener('change', (e) => {
      state.minMidi = parseInt(e.target.value, 10);
      if (state.currentRootMidi < state.minMidi) {
        state.currentRootMidi = state.minMidi;
      }
      savePrefs();
      syncEngineConfig();
      renderAll();
    });
    dom.selectMaxNote.addEventListener('change', (e) => {
      state.maxMidi = parseInt(e.target.value, 10);
      const maxRoot = getMaxRootForExercise(getCurrentExercise());
      if (state.currentRootMidi > maxRoot) {
        state.currentRootMidi = maxRoot;
      }
      savePrefs();
      syncEngineConfig();
      renderAll();
    });

    dom.btnResetSettings.addEventListener('click', () => {
      state.voicePresetId = 'lyric';
      state.primoMidi = Theory.VOICE_PRESETS.lyric.primoMidi;
      state.secondoMidi = Theory.VOICE_PRESETS.lyric.secondoMidi;
      state.minMidi = Theory.noteToMidi('C4');
      state.maxMidi = Theory.noteToMidi('A5');
      savePrefs();
      syncEngineConfig();
      renderSettingsDrawer();
      renderAll();
    });

    // Keyboard shortcuts (convenient on desktop)
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayback();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        shiftSemitone(1);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        shiftSemitone(-1);
      }
    });
  }

  // ==================== Boot ====================
  function init() {
    loadPrefs();
    bindEvents();
    selectExercise(0, false);
  }

  init();
})(window);
