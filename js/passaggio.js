/**
 * Tenor Bel Canto Studio — Music Theory & Passaggio Smart Alert System (C4 – C6 Treble-Clef Tenor System)
 */
(function (global) {
  'use strict';

  const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const KEY_DISPLAY_NAMES = [
    'C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'
  ];

  function midiToNote(midi) {
    const m = Math.round(midi);
    const octave = Math.floor(m / 12) - 1;
    const name = NOTE_NAMES_SHARP[((m % 12) + 12) % 12];
    return `${name}${octave}`;
  }

  function midiToDisplayNote(midi) {
    const m = Math.round(midi);
    const octave = Math.floor(m / 12) - 1;
    const name = KEY_DISPLAY_NAMES[((m % 12) + 12) % 12];
    return `${name}${octave}`;
  }

  function midiToKeyLabel(midi) {
    const idx = ((Math.round(midi) % 12) + 12) % 12;
    return `${KEY_DISPLAY_NAMES[idx]} 大调`;
  }

  function noteToMidi(noteStr) {
    const match = /^([A-Ga-g])([#b♯♭]?)(-?\d)$/.exec(String(noteStr).trim());
    if (!match) return 60;
    const letter = match[1].toUpperCase();
    const acc = match[2];
    const octave = parseInt(match[3], 10);
    const baseMap = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    let semi = baseMap[letter];
    if (acc === '#' || acc === '♯') semi += 1;
    if (acc === 'b' || acc === '♭') semi -= 1;
    return (octave + 1) * 12 + semi;
  }

  // Tenor voice subtype presets (C4 – C6 system, +1 octave aligned with treble-clef tenor vocalise)
  // primoMidi: start of 1st passaggio (transition zone)
  // secondoMidi: start of 2nd passaggio (core cover zone)
  // highMidi: start of high register above 2nd passaggio
  const VOICE_PRESETS = {
    lyric: {
      id: 'lyric',
      name: '抒情男高音',
      sub: 'Tenore Lirico（默认）',
      primoMidi: 74,   // D5 (Transition: D5 - E5)
      secondoMidi: 77, // F5 (Core Cover: F5 - G5)
      highMidi: 80     // G#5 - C6
    },
    leggero: {
      id: 'leggero',
      name: '轻型男高音',
      sub: 'Tenore di Grazia / 轻巧抒情',
      primoMidi: 75,   // D#5 (Transition: D#5 - F5)
      secondoMidi: 78, // F#5 (Core Cover: F#5 - G#5)
      highMidi: 81     // A5 - C6
    },
    dramatic: {
      id: 'dramatic',
      name: '戏剧男高音',
      sub: 'Tenore Drammatico / 强力男高音',
      primoMidi: 73,   // C#5 (Transition: C#5 - D#5)
      secondoMidi: 76, // E5  (Core Cover: E5 - F#5)
      highMidi: 79     // G5 - B5
    }
  };

  // Mixed Vowel Modification Formulas for Bel Canto Tenor Passaggio (Copertura)
  const VOWEL_FORMULAS = {
    a: {
      vowel: 'a',
      ipa: '[a]',
      naturalTip: '自然明亮的意大利纯母音 [a]，下巴松弛垂落',
      transitionFormula: 'a → 微收向 o',
      transitionTip: '提前在口腔后部竖起空间，防止嘴角横拉唱白',
      coverFormula: 'a → a + o/u',
      coverDetail: '偏向 [ɔ]，口内竖立防唱白',
      coverShort: 'a + o/u · [ɔ]'
    },
    e: {
      vowel: 'e',
      ipa: '[e]',
      naturalTip: '清晰靠前的意大利纯母音 [e]，舌尖轻抵下齿',
      transitionFormula: 'e → 柔和趋向 ø',
      transitionTip: '保持舌尖位置，嘴唇微向内拢，避免扁平',
      coverFormula: 'e → e + ø',
      coverDetail: '轻度撮口，舌尖抵下齿',
      coverShort: 'e + ø · 轻度撮口'
    },
    i: {
      vowel: 'i',
      ipa: '[i]',
      naturalTip: '集中明亮的面罩母音 [i]，核心共鸣聚焦眉心',
      transitionFormula: 'i → 融入 y 空间',
      transitionTip: '切忌咧嘴，在咽腔内预留“淤”的圆润竖直感',
      coverFormula: 'i → i + y',
      coverDetail: '保持汉语“淤”的内部空间，不咧嘴',
      coverShort: 'i + y · “淤”空间'
    },
    o: {
      vowel: 'o',
      ipa: '[o]',
      naturalTip: '圆润通透的纯母音 [o]，双唇自然微拢',
      transitionFormula: 'o → 聚拢趋向 u',
      transitionTip: '共鸣点逐渐向软腭后上方引导，喉位安稳',
      coverFormula: 'o → o → u',
      coverDetail: '往头腔后上方走',
      coverShort: 'o → u · 头腔后上'
    },
    u: {
      vowel: 'u',
      ipa: '[u]',
      naturalTip: '深邃集中的母音 [u]，保持面罩前部明亮芯',
      transitionFormula: 'u → 带 o 内腔感',
      transitionTip: '外部柔和撮口，内部如含热鸡蛋般打开防发闷',
      coverFormula: 'u → 纯 u 带 o 空间',
      coverDetail: '保持面罩穿透力不发闷',
      coverShort: '纯 u 带 o · 防发闷'
    }
  };

  /**
   * Determine vocal register zone for a given MIDI pitch
   * @param {number} midi
   * @param {{primoMidi: number, secondoMidi: number, highMidi?: number}} config
   * @returns {'natural'|'transition'|'cover'|'high'}
   */
  function getZoneForMidi(midi, config) {
    const primo = config.primoMidi;
    const secondo = config.secondoMidi;
    const high = config.highMidi !== undefined ? config.highMidi : secondo + 3;
    if (midi < primo) return 'natural';
    if (midi < secondo) return 'transition';
    if (midi < high) return 'cover';
    return 'high';
  }

  /**
   * Build rich UI metadata for a zone + vowel
   */
  function getZoneInfo(midi, config, vowel) {
    const zone = getZoneForMidi(midi, config);
    const v = VOWEL_FORMULAS[vowel] || VOWEL_FORMULAS.a;
    const primoName = midiToDisplayNote(config.primoMidi);
    const secondoName = midiToDisplayNote(config.secondoMidi);
    const highMidi = config.highMidi !== undefined ? config.highMidi : config.secondoMidi + 3;

    if (zone === 'natural') {
      return {
        zone: 'natural',
        themeClass: 'zone-natural',
        badge: '自然声区',
        rangeNote: `C4 – ${midiToDisplayNote(config.primoMidi - 1)}`,
        headline: '纯正明亮的意大利母音',
        formulaMain: `纯母音 [${v.vowel}]`,
        formulaDetail: v.naturalTip,
        alertText: '保持松弛的自然通道与均匀气息支持'
      };
    }

    if (zone === 'transition') {
      return {
        zone: 'transition',
        themeClass: 'zone-transition',
        badge: '第一换声点 · 过渡区',
        rangeNote: `${primoName} – ${midiToDisplayNote(config.secondoMidi - 1)}`,
        headline: '进入过渡区：喉位自然下沉，切勿横拉嘴角，提前准备关闭',
        formulaMain: v.transitionFormula,
        formulaDetail: v.transitionTip,
        alertText: '喉位稳住下沉 · 软腭微提 · 准备母音关闭'
      };
    }

    if (zone === 'cover') {
      return {
        zone: 'cover',
        themeClass: 'zone-cover',
        badge: '第二换声点 · 核心关闭区',
        rangeNote: `${secondoName} – ${midiToDisplayNote(highMidi - 1)}`,
        headline: '核心关闭区（Copertura）：立即应用混合母音转换',
        formulaMain: v.coverFormula,
        formulaDetail: v.coverDetail,
        alertText: '气息沉入小腹 · 提前关闭母音 · 禁撑大声'
      };
    }

    return {
      zone: 'high',
      themeClass: 'zone-cover',
      badge: '高声区 · 头腔关闭',
      rangeNote: `${midiToDisplayNote(highMidi)} – C6`,
      headline: '高声区释放：保持关闭空间与头腔高位置穿透力',
      formulaMain: v.coverFormula,
      formulaDetail: v.coverDetail,
      alertText: '通道竖直集中 · 气息稳托 · 轻松挂住头腔'
    };
  }

  global.TenorStudio = global.TenorStudio || {};
  global.TenorStudio.Theory = {
    NOTE_NAMES_SHARP,
    KEY_DISPLAY_NAMES,
    midiToNote,
    midiToDisplayNote,
    midiToKeyLabel,
    noteToMidi,
    VOICE_PRESETS,
    VOWEL_FORMULAS,
    getZoneForMidi,
    getZoneInfo
  };
})(window);
