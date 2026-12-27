/**
 * Tenor Bel Canto Studio — Interactive Horizontal Piano Strip (C3 – C5)
 * Highlights active melody/accompaniment notes and tints Passaggio keys.
 */
(function (global) {
  'use strict';

  const BLACK_SEMITONES = new Set([1, 3, 6, 8, 10]);

  class PianoStrip {
    constructor(containerEl, opts = {}) {
      this.container = containerEl;
      this.minMidi = opts.minMidi || 48; // C3
      this.maxMidi = opts.maxMidi || 72; // C5
      this.onKeyTap = opts.onKeyTap || null;
      this.keyEls = new Map();
      this.activeRoles = new Map(); // midi -> Set of roles
      this._render();
    }

    _render() {
      this.container.innerHTML = '';
      const whiteWrap = document.createElement('div');
      whiteWrap.className = 'piano-keys';

      // Count white keys first for precise black-key percentage placement
      const whiteMidis = [];
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        if (!BLACK_SEMITONES.has(m % 12)) whiteMidis.push(m);
      }
      const whiteCount = whiteMidis.length;

      // Render white keys
      whiteMidis.forEach((midi, idx) => {
        const key = document.createElement('button');
        key.type = 'button';
        key.className = 'piano-key white-key';
        key.dataset.midi = midi;
        key.setAttribute('aria-label', global.TenorStudio.Theory.midiToNote(midi));

        if (midi % 12 === 0) {
          const lbl = document.createElement('span');
          lbl.className = 'key-label';
          lbl.textContent = global.TenorStudio.Theory.midiToNote(midi);
          key.appendChild(lbl);
        }

        this._bindTap(key, midi);
        whiteWrap.appendChild(key);
        this.keyEls.set(midi, key);
      });

      // Render black keys overlaid accurately between adjacent white keys
      let whiteIndex = 0;
      for (let m = this.minMidi; m <= this.maxMidi; m++) {
        const semi = m % 12;
        if (!BLACK_SEMITONES.has(semi)) {
          whiteIndex++;
        } else {
          const key = document.createElement('button');
          key.type = 'button';
          key.className = 'piano-key black-key';
          key.dataset.midi = m;
          key.setAttribute('aria-label', global.TenorStudio.Theory.midiToNote(m));
          const leftPct = (whiteIndex / whiteCount) * 100;
          key.style.left = `calc(${leftPct}% - ${(100 / whiteCount) * 0.31}%)`;
          key.style.width = `${(100 / whiteCount) * 0.62}%`;

          this._bindTap(key, m);
          whiteWrap.appendChild(key);
          this.keyEls.set(m, key);
        }
      }

      this.container.appendChild(whiteWrap);
    }

    _bindTap(el, midi) {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (this.onKeyTap) this.onKeyTap(midi);
      });
    }

    /**
     * Tint keys belonging to the 1st Passaggio (amber) and 2nd Passaggio / High (orange-red)
     */
    updatePassaggioZones(config) {
      const Theory = global.TenorStudio.Theory;
      this.keyEls.forEach((el, midi) => {
        el.classList.remove('zone-key-transition', 'zone-key-cover');
        const zone = Theory.getZoneForMidi(midi, config);
        if (zone === 'transition') {
          el.classList.add('zone-key-transition');
        } else if (zone === 'cover' || zone === 'high') {
          el.classList.add('zone-key-cover');
        }
      });
    }

    noteOn(midi, role = 'accomp') {
      const el = this.keyEls.get(midi);
      if (!el) return;
      if (!this.activeRoles.has(midi)) this.activeRoles.set(midi, new Set());
      this.activeRoles.get(midi).add(role);
      this._syncKeyClass(midi, el);
    }

    noteOff(midi, role = 'accomp') {
      const el = this.keyEls.get(midi);
      if (!el) return;
      const set = this.activeRoles.get(midi);
      if (set) {
        set.delete(role);
      }
      this._syncKeyClass(midi, el);
    }

    clearAll() {
      this.activeRoles.clear();
      this.keyEls.forEach((el) => {
        el.classList.remove('active-melody', 'active-accomp');
      });
    }

    _syncKeyClass(midi, el) {
      const set = this.activeRoles.get(midi);
      el.classList.remove('active-melody', 'active-accomp');
      if (!set || set.size === 0) return;
      if (set.has('melody')) {
        el.classList.add('active-melody');
      } else if (set.has('accomp')) {
        el.classList.add('active-accomp');
      }
    }
  }

  global.TenorStudio = global.TenorStudio || {};
  global.TenorStudio.PianoStrip = PianoStrip;
})(window);
