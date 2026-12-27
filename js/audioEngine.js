/**
 * Tenor Bel Canto Studio — Humanized Collaborative Piano Engine (Tone.js)
 *
 * Features:
 *  - Salamander Grand Piano CDN samples with progress & automatic warm synth fallback
 *  - Authentic accompaniment textures: broken chords, Alberti bass, lush rolled chords, staccato, Rossini
 *  - Humanization: phrase velocity arcs, ±0.04 random jitter, 15-25ms rolled chords, agogic peak rubato
 *  - Smooth V7 modulation bridges between keys & natural breathing pauses
 *  - Early 1.5–2 beat anticipation callbacks for Passaggio mixed-vowel alerts
 *  - Live BPM adjustment while playing & iOS Safari / WeChat audio unlock
 */
(function (global) {
  'use strict';

  const SALAMANDER_BASE = 'https://tonejs.github.io/audio/salamander/';
  const SALAMANDER_MAP = {
    'C2': 'C2.mp3',
    'D#2': 'Ds2.mp3',
    'F#2': 'Fs2.mp3',
    'A2': 'A2.mp3',
    'C3': 'C3.mp3',
    'D#3': 'Ds3.mp3',
    'F#3': 'Fs3.mp3',
    'A3': 'A3.mp3',
    'C4': 'C4.mp3',
    'D#4': 'Ds4.mp3',
    'F#4': 'Fs4.mp3',
    'A4': 'A4.mp3',
    'C5': 'C5.mp3',
    'D#5': 'Ds5.mp3',
    'F#5': 'Fs5.mp3',
    'A5': 'A5.mp3',
    'C6': 'C6.mp3'
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function humanVel(base, jitter = 0.04) {
    const delta = (Math.random() * 2 - 1) * jitter;
    return clamp(base + delta, 0.16, 0.96);
  }

  /**
   * Build musical chord voicings (MIDI notes) for left & right hand
   * Stratified for bright C4–C6 melody guide:
   *  - Left hand bass sits naturally in C2–G3 (MIDI 36–55), tracking smoothly up to C3–C4 when melody reaches C5–C6.
   *  - Inner harmonic cushion sits cleanly in C3–F4 (MIDI 48–65) beneath the C4–C6 right-hand melody.
   */
  function buildChordVoicing(rootMidi, chordType) {
    let bassRoot = rootMidi - 24;
    while (bassRoot < 36) bassRoot += 12;
    while (bassRoot > 55) bassRoot -= 12;

    let midRoot = rootMidi - 12;
    while (midRoot < 48) midRoot += 12;
    while (midRoot > 65) midRoot -= 12;

    switch (chordType) {
      case 'IV': {
        const b = bassRoot + 5 <= 58 ? bassRoot + 5 : bassRoot - 7;
        return {
          bass: b,
          lh: [b, b + 7, b + 12],
          rh: [midRoot, midRoot + 5, midRoot + 9]
        };
      }
      case 'V': {
        const b = bassRoot + 7 <= 59 ? bassRoot + 7 : bassRoot - 5;
        return {
          bass: b,
          lh: [b, b + 7, b + 12],
          rh: [midRoot - 1, midRoot + 2, midRoot + 7]
        };
      }
      case 'V7': {
        const b = bassRoot + 7 <= 59 ? bassRoot + 7 : bassRoot - 5;
        return {
          bass: b,
          lh: [b, b + 7, b + 10],
          rh: [midRoot - 1, midRoot + 2, midRoot + 5, midRoot + 7]
        };
      }
      case 'I':
      default:
        return {
          bass: bassRoot,
          lh: [bassRoot, bassRoot + 7, bassRoot + 12],
          rh: [midRoot, midRoot + 4, midRoot + 7]
        };
    }
  }

  class PianoAudioEngine {
    constructor(callbacks = {}) {
      this.cb = callbacks;
      this.initialized = false;
      this.samplerLoaded = false;
      this.samplerFailed = false;
      this.loadingProgress = 0;

      this.sampler = null;
      this.fallbackSynth = null;
      this.reverb = null;
      this.eq = null;
      this.master = null;

      // Playback state
      this.isPlaying = false;
      this.exercise = null;
      this.currentRootMidi = 60; // C4
      this.bpm = 92;
      this.melodyGuide = true;
      this.loopKey = false;
      this.direction = 'up'; // 'up' | 'down'
      this.minMidi = 60;     // C4
      this.maxMidi = 81;     // A5

      // Event queue & scheduler
      this._timerId = null;
      this._queue = [];
      this._nextEventTime = 0;
      this._phase = 'idle'; // 'intro' | 'phrase' | 'breath' | 'modulate'
      this._activeVisualTimers = new Set();
      this._lastPlayId = 0;
    }

    /**
     * Synchronous audio unlock for iOS Safari & WeChat built-in browser
     */
    async unlockAudio() {
      if (typeof Tone === 'undefined') {
        throw new Error('音频引擎未加载');
      }
      // Fire Tone.start() synchronously inside the tap gesture before any await
      const startPromise = Tone.start();
      try {
        const raw = Tone.context && (Tone.context.rawContext || Tone.context._context);
        if (raw) {
          if (raw.state === 'suspended' && raw.resume) {
            raw.resume();
          }
          // Silent 1-sample unlock for strict iOS Safari / WeChat WebView
          if (raw.createBuffer) {
            const buf = raw.createBuffer(1, 1, 22050);
            const src = raw.createBufferSource();
            src.buffer = buf;
            src.connect(raw.destination);
            if (src.start) src.start(0);
          }
        }
      } catch (e) {
        console.warn('Audio raw unlock warning:', e);
      }

      try {
        await startPromise;
      } catch (e) {
        console.warn('Tone.start warning:', e);
      }

      if (!this.initialized) {
        this._initGraph();
      }
    }

    _initGraph() {
      this.initialized = true;

      // Concert hall warmth chain
      const limiter = new Tone.Limiter(-1).toDestination();
      const compressor = new Tone.Compressor({
        threshold: -16,
        ratio: 2.5,
        attack: 0.01,
        release: 0.2
      }).connect(limiter);

      this.reverb = new Tone.Reverb({
        decay: 2.2,
        preDelay: 0.018,
        wet: 0.24
      }).connect(compressor);

      this.eq = new Tone.EQ3({
        low: 1.5,
        mid: 0.5,
        high: -1.5
      }).connect(this.reverb);

      // Immediate warm fallback piano synth (ready in 0ms, used while Salamander loads or offline)
      const fallbackFilter = new Tone.Filter({
        type: 'lowpass',
        frequency: 2600,
        Q: 0.7
      }).connect(this.eq);

      this.fallbackSynth = new Tone.PolySynth(Tone.Synth, {
        maxPolyphony: 24,
        oscillator: {
          type: 'triangle8'
        },
        envelope: {
          attack: 0.008,
          decay: 1.4,
          sustain: 0.22,
          release: 1.1
        }
      }).connect(fallbackFilter);
      this.fallbackSynth.volume.value = -6;

      this._loadSalamander();
    }

    _loadSalamander() {
      this._emitStatus('loading', 10);

      // Smooth visual progress while Tone.Sampler fetches mp3s
      const startTime = Date.now();
      const progressTimer = setInterval(() => {
        if (this.samplerLoaded || this.samplerFailed) {
          clearInterval(progressTimer);
          return;
        }
        const elapsed = (Date.now() - startTime) / 1000;
        const fakePct = Math.min(92, Math.round(12 + elapsed * 14));
        if (fakePct > this.loadingProgress) {
          this.loadingProgress = fakePct;
          this._emitStatus('loading', fakePct);
        }
      }, 250);

      // Weak network timeout fallback (14 seconds)
      const timeoutId = setTimeout(() => {
        if (!this.samplerLoaded) {
          this.samplerFailed = true;
          clearInterval(progressTimer);
          this._emitStatus('fallback', 100);
        }
      }, 14000);

      try {
        this.sampler = new Tone.Sampler({
          urls: SALAMANDER_MAP,
          baseUrl: SALAMANDER_BASE,
          release: 1.35,
          onload: () => {
            clearTimeout(timeoutId);
            clearInterval(progressTimer);
            this.samplerLoaded = true;
            this.samplerFailed = false;
            this.loadingProgress = 100;
            this._emitStatus('salamander', 100);
          },
          onerror: (err) => {
            console.warn('Salamander sample load error, using warm synth fallback:', err);
            clearTimeout(timeoutId);
            clearInterval(progressTimer);
            this.samplerFailed = true;
            this._emitStatus('fallback', 100);
          }
        }).connect(this.eq);
        this.sampler.volume.value = -2;
      } catch (e) {
        clearTimeout(timeoutId);
        clearInterval(progressTimer);
        this.samplerFailed = true;
        this._emitStatus('fallback', 100);
      }
    }

    _emitStatus(mode, progress) {
      if (this.cb.onAudioStatus) {
        this.cb.onAudioStatus({ mode, progress });
      }
    }

    _getInstrument() {
      if (this.samplerLoaded && this.sampler) {
        return this.sampler;
      }
      return this.fallbackSynth;
    }

    _triggerNote(midi, durSec, time, velocity, role = 'accomp') {
      const inst = this._getInstrument();
      if (!inst) return;
      const noteName = global.TenorStudio.Theory.midiToNote(midi);
      const safeDur = Math.max(0.06, durSec);
      const safeVel = clamp(velocity, 0.12, 0.96);

      try {
        inst.triggerAttackRelease(noteName, safeDur, time, safeVel);
      } catch (e) {
        // Ignore occasional polyphony overflow
      }

      // Schedule visual piano highlight synchronized with audio time
      const delayMs = Math.max(0, (time - Tone.now()) * 1000);
      const playId = this._lastPlayId;
      const t1 = setTimeout(() => {
        this._activeVisualTimers.delete(t1);
        if (playId !== this._lastPlayId) return;
        if (this.cb.onNoteOn) this.cb.onNoteOn(midi, role);
        const t2 = setTimeout(() => {
          this._activeVisualTimers.delete(t2);
          if (this.cb.onNoteOff) this.cb.onNoteOff(midi, role);
        }, Math.min(safeDur * 1000, 1400));
        this._activeVisualTimers.add(t2);
      }, delayMs);
      this._activeVisualTimers.add(t1);
    }

    /**
     * Play a rolled chord (15–25ms bottom-to-top stagger) like a real collaborative pianist
     */
    _triggerRolledChord(midis, durSec, startTime, baseVel, role = 'accomp') {
      const sorted = [...midis].sort((a, b) => a - b);
      sorted.forEach((m, idx) => {
        const stagger = idx * (0.015 + Math.random() * 0.010); // 15-25ms per voice
        // Slight top-voice voicing warmth
        const voiceBoost = idx === sorted.length - 1 ? 0.04 : 0;
        this._triggerNote(m, durSec, startTime + stagger, humanVel(baseVel + voiceBoost, 0.035), role);
      });
    }

    /**
     * Play a quick preview chord when the user taps a key or shifts semitone while paused
     */
    async previewKey(rootMidi) {
      await this.unlockAudio();
      const now = Tone.now() + 0.03;
      const voicing = buildChordVoicing(rootMidi, 'I');
      this._triggerRolledChord([voicing.bass, ...voicing.rh], 0.9, now, 0.56, 'accomp');
    }

    /**
     * Play a single piano note when user taps a piano key on screen
     */
    async previewSingleNote(midi) {
      await this.unlockAudio();
      const now = Tone.now() + 0.02;
      this._triggerNote(midi, 0.75, now, humanVel(0.72, 0.03), 'melody');
    }

    configure(opts) {
      if (opts.exercise !== undefined) this.exercise = opts.exercise;
      if (opts.rootMidi !== undefined) this.currentRootMidi = opts.rootMidi;
      if (opts.bpm !== undefined) this.bpm = opts.bpm;
      if (opts.melodyGuide !== undefined) this.melodyGuide = opts.melodyGuide;
      if (opts.loopKey !== undefined) this.loopKey = opts.loopKey;
      if (opts.direction !== undefined) this.direction = opts.direction;
      if (opts.minMidi !== undefined) this.minMidi = opts.minMidi;
      if (opts.maxMidi !== undefined) this.maxMidi = opts.maxMidi;
    }

    async start() {
      await this.unlockAudio();
      if (!this.exercise) return;

      this.stop(true);
      this.isPlaying = true;
      this._lastPlayId++;

      // Set reverb wetness subtly based on articulation
      if (this.reverb) {
        this.reverb.wet.value = this.exercise.articulation === 'staccato' ? 0.16 : 0.25;
      }

      this._queue = [];
      this._nextEventTime = Tone.now() + 0.08;
      // Start with a warm gentle tonic chord cue (2 beats) so the singer locks into the pitch
      this._enqueueIntroChord(this.currentRootMidi);
      this._enqueuePhrase(this.currentRootMidi, this.exercise);

      this._timerId = setInterval(() => this._tick(), 30);
    }

    stop(silent = false) {
      this.isPlaying = false;
      this._lastPlayId++;
      if (this._timerId) {
        clearInterval(this._timerId);
        this._timerId = null;
      }
      this._queue = [];
      this._activeVisualTimers.forEach((t) => clearTimeout(t));
      this._activeVisualTimers.clear();

      if (this.sampler && this.sampler.releaseAll) {
        try { this.sampler.releaseAll(); } catch (e) {}
      }
      if (this.fallbackSynth && this.fallbackSynth.releaseAll) {
        try { this.fallbackSynth.releaseAll(); } catch (e) {}
      }
      if (!silent && this.cb.onStop) {
        this.cb.onStop();
      }
    }

    /**
     * Jump immediately to a new key while playing (or update key when paused)
     */
    jumpToKey(newRootMidi) {
      this.currentRootMidi = newRootMidi;
      if (this.isPlaying) {
        this.start();
      }
    }

    _enqueueIntroChord(rootMidi) {
      const voicing = buildChordVoicing(rootMidi, 'I');
      this._queue.push({
        beats: 1.5,
        exec: (time, secPerBeat) => {
          if (this.cb.onKeyChange) this.cb.onKeyChange(rootMidi, 'intro');
          this._triggerRolledChord([voicing.bass, ...voicing.rh], secPerBeat * 1.4, time, 0.54, 'accomp');
        }
      });
    }

    _enqueuePhrase(rootMidi, ex) {
      const maxDeg = Math.max(1, ex.maxInterval);
      const peakMidi = rootMidi + ex.maxInterval;

      // Build beat-indexed timeline of accompaniment + melody events
      const rawEvents = [];

      // 1. Melody events + Passaggio early anticipation (1.5-2 beats ahead of peak)
      let beatCursor = 0;
      let peakBeat = -1;
      ex.notes.forEach((n, idx) => {
        if (n.deg === ex.maxInterval && peakBeat === -1) {
          peakBeat = beatCursor;
        }
        const midi = rootMidi + n.deg;
        const relHeight = n.deg / maxDeg;
        const isLast = idx === ex.notes.length - 1;
        const isPeak = n.deg === ex.maxInterval;

        // Expressive phrase arc: crescendo ascending, warm peak, gentle tapered cadence
        let baseVel = 0.64 + relHeight * 0.22;
        if (isPeak) baseVel += 0.04;
        if (isLast) baseVel = 0.54;
        if (n.messa) baseVel = 0.44;

        rawEvents.push({
          beat: beatCursor,
          kind: 'melody',
          note: n,
          midi,
          baseVel,
          noteIndex: idx,
          totalNotes: ex.notes.length
        });

        // Micro-rubato agogic stretch on fermata/peak notes
        const rubatoMult = n.fermata ? (1 + n.fermata) : 1;
        beatCursor += n.dur * rubatoMult;
      });

      // Schedule early Passaggio anticipation event 1.5–2 beats before peak note
      const anticipateBeat = Math.max(0, peakBeat - 1.75);
      rawEvents.push({
        beat: anticipateBeat,
        kind: 'anticipate',
        peakMidi,
        rootMidi
      });

      // 2. Accompaniment events based on exercise accompanimentStyle
      const style = ex.accompanimentStyle || 'broken';
      ex.chords.forEach((ch) => {
        const voicing = buildChordVoicing(rootMidi, ch.type);
        const chDyn = ch.dyn !== undefined ? ch.dyn : 0.48;

        if (style === 'staccato') {
          // Crisp bass on beat 0, light detached mid chord on offbeats
          for (let b = 0; b < ch.dur; b += 0.5) {
            const isDown = (b % 1 === 0);
            rawEvents.push({
              beat: ch.beat + b,
              kind: 'accomp',
              midis: isDown ? [voicing.bass] : voicing.rh,
              durBeats: 0.28,
              vel: isDown ? chDyn + 0.04 : chDyn - 0.04,
              rolled: false
            });
          }
        } else if (style === 'alberti') {
          // Flowing Alberti bass (Root - Fifth - Third - Fifth)
          const pattern = [
            voicing.lh[0],
            voicing.lh[1],
            voicing.rh[1] - 12 >= 40 ? voicing.rh[1] - 12 : voicing.lh[2],
            voicing.lh[1]
          ];
          let step = 0;
          for (let b = 0; b < ch.dur - 0.01; b += 0.5) {
            const note = pattern[step % pattern.length];
            const isDown = (step % 4 === 0);
            rawEvents.push({
              beat: ch.beat + b,
              kind: 'accomp',
              midis: [note],
              durBeats: 0.62,
              vel: isDown ? chDyn + 0.03 : chDyn - 0.06,
              rolled: false
            });
            step++;
          }
          // Subtle right-hand harmonic support on chord change
          rawEvents.push({
            beat: ch.beat,
            kind: 'accomp',
            midis: voicing.rh,
            durBeats: Math.min(ch.dur, 1.8) * 1.08,
            vel: chDyn - 0.05,
            rolled: true
          });
        } else if (style === 'broken') {
          // Warm flowing left-hand broken chord + gentle rolled right hand on downbeat
          const arp = [voicing.lh[0], voicing.lh[1], voicing.lh[2], voicing.lh[1]];
          let step = 0;
          for (let b = 0; b < ch.dur - 0.01; b += 0.5) {
            rawEvents.push({
              beat: ch.beat + b,
              kind: 'accomp',
              midis: [arp[step % arp.length]],
              durBeats: 0.85,
              vel: step === 0 ? chDyn + 0.03 : chDyn - 0.06,
              rolled: false
            });
            step++;
          }
          rawEvents.push({
            beat: ch.beat,
            kind: 'accomp',
            midis: voicing.rh,
            durBeats: ch.dur * 1.05,
            vel: chDyn - 0.04,
            rolled: true
          });
        } else if (style === 'rossini') {
          // Buoyant agile pulse
          for (let b = 0; b < ch.dur - 0.01; b += 1) {
            rawEvents.push({
              beat: ch.beat + b,
              kind: 'accomp',
              midis: [voicing.bass],
              durBeats: 0.45,
              vel: chDyn + 0.04,
              rolled: false
            });
            if (b + 0.5 < ch.dur) {
              rawEvents.push({
                beat: ch.beat + b + 0.5,
                kind: 'accomp',
                midis: voicing.rh,
                durBeats: 0.36,
                vel: chDyn - 0.06,
                rolled: false
              });
            }
          }
        } else {
          // 'lush' (rolled chords with warm sustained pedal blend)
          rawEvents.push({
            beat: ch.beat,
            kind: 'accomp',
            midis: [voicing.bass, ...voicing.rh],
            durBeats: ch.dur * 1.15,
            vel: chDyn,
            rolled: true
          });
          // Gentle inner ripple on longer lush chords (e.g. Messa di Voce)
          if (ch.dur >= 2) {
            rawEvents.push({
              beat: ch.beat + 1,
              kind: 'accomp',
              midis: [voicing.lh[1], voicing.rh[1]],
              durBeats: 1.2,
              vel: chDyn - 0.08,
              rolled: true
            });
          }
        }
      });

      // Sort all events by beat
      rawEvents.sort((a, b) => a.beat - b.beat);

      // Convert beat offsets into sequential delta-beat queue items
      let prevBeat = 0;
      rawEvents.forEach((ev) => {
        const delta = Math.max(0, ev.beat - prevBeat);
        prevBeat = ev.beat;

        this._queue.push({
          beats: delta,
          exec: (time, secPerBeat) => {
            if (ev.kind === 'anticipate') {
              if (this.cb.onAnticipate) {
                this.cb.onAnticipate({ peakMidi: ev.peakMidi, rootMidi: ev.rootMidi });
              }
              return;
            }

            if (ev.kind === 'melody') {
              const n = ev.note;
              const isStac = Boolean(n.staccato || ex.articulation === 'staccato');
              const rubatoMult = n.fermata ? (1 + n.fermata) : 1;
              const durMult = isStac ? 0.34 : 1.14; // Legato pedal overlap vs crisp staccato
              const durSec = n.dur * rubatoMult * secPerBeat * durMult;

              if (this.melodyGuide) {
                if (n.messa) {
                  // Messa di Voce: gentle pp cue at start, soft supportive pulse at peak (beat 4)
                  this._triggerNote(ev.midi, secPerBeat * 4.2, time, humanVel(0.45, 0.02), 'melody');
                  this._triggerNote(ev.midi, secPerBeat * 4.0, time + secPerBeat * 3.9, humanVel(0.66, 0.02), 'melody');
                } else {
                  this._triggerNote(ev.midi, durSec, time, humanVel(ev.baseVel, 0.035), 'melody');
                }
              }

              // Notify UI of active vocal note progression
              const delayMs = Math.max(0, (time - Tone.now()) * 1000);
              const playId = this._lastPlayId;
              const t = setTimeout(() => {
                this._activeVisualTimers.delete(t);
                if (playId !== this._lastPlayId) return;
                if (this.cb.onPhraseNote) {
                  this.cb.onPhraseNote({
                    midi: ev.midi,
                    noteIndex: ev.noteIndex,
                    totalNotes: ev.totalNotes,
                    label: n.label || null,
                    messa: Boolean(n.messa)
                  });
                }
              }, delayMs);
              this._activeVisualTimers.add(t);
              return;
            }

            if (ev.kind === 'accomp') {
              const durSec = ev.durBeats * secPerBeat;
              // Micro-timing humanization (±5ms) on inner accompaniment notes
              const microOffset = (Math.random() * 0.010) - 0.005;
              const t = Math.max(Tone.now(), time + microOffset);
              if (ev.rolled && ev.midis.length > 1) {
                this._triggerRolledChord(ev.midis, durSec, t, ev.vel, 'accomp');
              } else {
                ev.midis.forEach((m) => {
                  this._triggerNote(m, durSec, t, humanVel(ev.vel, 0.035), 'accomp');
                });
              }
            }
          }
        });
      });

      // Wait out remaining beats of the final note + natural breathing gap
      const remainingBeats = Math.max(0.5, beatCursor - prevBeat);
      this._queue.push({
        beats: remainingBeats,
        exec: () => {
          // End of phrase reached; prepare modulation or loop
          this._scheduleNextTransition();
        }
      });
    }

    _scheduleNextTransition() {
      if (!this.isPlaying || !this.exercise) return;

      const ex = this.exercise;
      let nextRoot = this.currentRootMidi;

      if (!this.loopKey) {
        const step = this.direction === 'up' ? 1 : -1;
        const candidate = this.currentRootMidi + step;
        const maxAllowedRoot = Math.max(this.minMidi, this.maxMidi - ex.maxInterval);

        if (this.direction === 'up' && candidate > maxAllowedRoot) {
          // Automatically reverse direction smoothly at the top of range!
          this.direction = 'down';
          nextRoot = Math.max(this.minMidi, this.currentRootMidi - 1);
          if (this.cb.onDirectionAutoSwitch) this.cb.onDirectionAutoSwitch('down');
        } else if (this.direction === 'down' && candidate < this.minMidi) {
          // Reached bottom of range: reverse or stop gently
          this.direction = 'up';
          nextRoot = Math.min(maxAllowedRoot, this.currentRootMidi + 1);
          if (this.cb.onDirectionAutoSwitch) this.cb.onDirectionAutoSwitch('up');
        } else {
          nextRoot = candidate;
        }
      }

      const targetRoot = nextRoot;
      const v7Voicing = buildChordVoicing(targetRoot, 'V7');
      const tonicVoicing = buildChordVoicing(targetRoot, 'I');

      // 1. Natural breathing gap (0.8 beats)
      this._queue.push({
        beats: 0.75,
        exec: (time, secPerBeat) => {
          if (this.cb.onBreath) this.cb.onBreath(targetRoot);
          // 2. Smooth V7 Modulation Bridge chord (rolled softly)
          this._triggerRolledChord(
            [v7Voicing.bass, ...v7Voicing.rh],
            secPerBeat * 1.15,
            time,
            this.loopKey ? 0.44 : 0.50,
            'accomp'
          );
        }
      });

      // 3. Resolve to new Tonic chord & breathe before singer enters
      this._queue.push({
        beats: 1.15,
        exec: (time, secPerBeat) => {
          this.currentRootMidi = targetRoot;
          if (this.cb.onKeyChange) this.cb.onKeyChange(targetRoot, 'modulate');
          this._triggerRolledChord(
            [tonicVoicing.bass, ...tonicVoicing.rh],
            secPerBeat * 1.1,
            time,
            0.52,
            'accomp'
          );
        }
      });

      // 4. Short upbeat breath (1.0 beat) then start next phrase
      this._queue.push({
        beats: 1.0,
        exec: () => {
          this._enqueuePhrase(targetRoot, this.exercise);
        }
      });
    }

    _tick() {
      if (!this.isPlaying) return;
      const now = Tone.now();
      const lookahead = 0.14; // 140ms lookahead for rock-solid mobile timing

      while (this._queue.length > 0) {
        const next = this._queue[0];
        const secPerBeat = 60 / clamp(this.bpm, 40, 190);
        const eventTime = this._nextEventTime + next.beats * secPerBeat;

        if (eventTime <= now + lookahead) {
          this._queue.shift();
          this._nextEventTime = Math.max(now, eventTime);
          next.exec(this._nextEventTime, secPerBeat);
        } else {
          break;
        }
      }
    }
  }

  global.TenorStudio = global.TenorStudio || {};
  global.TenorStudio.PianoAudioEngine = PianoAudioEngine;
})(window);
