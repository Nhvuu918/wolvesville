/**
 * Wolvesville — Dark Fantasy Web Audio SFX Engine
 * Procedural audio synthesis (zero external MP3 dependencies, works offline/same-origin).
 * Supports all character-specific SFX from the design catalog + gameplay flow SFX.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'wv_sfx_muted';
  const BGM_STORAGE_KEY = 'wv_ingame_bgm_muted';
  let ctx = null;
  let muted = false;
  let bgmMuted = false;
  let currentBgmMode = 'off'; // 'off' | 'night' | 'day'
  let bgmTimer = null;
  let bgmStep = 0;
  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
    bgmMuted = localStorage.getItem(BGM_STORAGE_KEY) === '1';
  } catch {
    muted = false;
    bgmMuted = false;
  }

  function ensureContext(ignoreSfxMute = false) {
    if (!ignoreSfxMute && muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(c, { freq = 440, endFreq = null, type = 'sine', start = 0, dur = 0.25, gain = 0.14 } = {}) {
    const now = c.currentTime + start;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Soft classical felt-piano / celesta / chamber-string voice (gentle, haunting, zero harshness)
  function classicalNote(c, { freq = 440, start = 0, dur = 1.1, gain = 0.055, warm = false } = {}) {
    const now = c.currentTime + start;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(warm ? 900 : 1850, now);
    filter.Q.setValueAtTime(0.7, now);

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(warm ? freq * 0.5 : freq * 2, now);

    const g1 = c.createGain();
    const g2 = c.createGain();
    const attack = warm ? 0.18 : 0.045;
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(gain, now + attack);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(gain * (warm ? 0.35 : 0.18), now + attack);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.72);

    osc1.connect(g1).connect(filter).connect(c.destination);
    osc2.connect(g2).connect(filter);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  function noise(c, { start = 0, dur = 0.2, gain = 0.14, filterType = 'bandpass', freq = 1000, q = 1.2 } = {}) {
    const now = c.currentTime + start;
    const size = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, size, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // Realistic bronze church/village bell synthesis using acoustic bell partials + clapper strike
  function churchBell(c, { freq = 587.33, start = 0, dur = 1.9, gain = 0.16 } = {}) {
    const partials = [
      { mult: 0.5,  amp: 0.45, decay: dur * 1.15 }, // hum
      { mult: 1.0,  amp: 1.0,  decay: dur },        // prime
      { mult: 1.2,  amp: 0.52, decay: dur * 0.72 }, // tierce
      { mult: 1.5,  amp: 0.36, decay: dur * 0.62 }, // quint
      { mult: 2.0,  amp: 0.48, decay: dur * 0.52 }, // nominal
      { mult: 2.76, amp: 0.22, decay: dur * 0.34 }  // upper metallic shimmer
    ];
    for (const p of partials) {
      tone(c, { freq: freq * p.mult, type: 'sine', start, dur: p.decay, gain: gain * p.amp });
    }
    // Crisp bronze clapper impact
    noise(c, { start, dur: 0.035, gain: gain * 0.75, filterType: 'bandpass', freq: Math.min(4200, freq * 3.5), q: 3.2 });
  }

  const SFX_SYNTH = {
    // --- Core Gameplay Flow SFX ---
    sfx_card_flip(c) {
      noise(c, { dur: 0.11, gain: 0.12, filterType: 'highpass', freq: 1800 });
      tone(c, { freq: 392, endFreq: 587, type: 'triangle', start: 0.04, dur: 0.24, gain: 0.11 });
      tone(c, { freq: 784, type: 'sine', start: 0.12, dur: 0.34, gain: 0.08 });
    },
    sfx_night_fall(c) {
      // Deep midnight tower bell toll + eerie sweeping wind + distant nocturnal sigh + dark minor strings
      const now = c.currentTime;
      churchBell(c, { freq: 196.0, start: 0, dur: 2.4, gain: 0.15 });
      // Sweeping cold night wind
      const size = Math.floor(c.sampleRate * 1.7);
      const buf = c.createBuffer(1, size, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < size; i++) ch[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(760, now + 0.65);
      bp.frequency.exponentialRampToValueAtTime(220, now + 1.65);
      bp.Q.setValueAtTime(2.6, now);
      const gn = c.createGain();
      gn.gain.setValueAtTime(0.001, now);
      gn.gain.linearRampToValueAtTime(0.1, now + 0.45);
      gn.gain.exponentialRampToValueAtTime(0.0001, now + 1.68);
      src.connect(bp).connect(gn).connect(c.destination);
      src.start(now);

      // Haunting classical minor chord + distant nocturnal wolf/owl sigh
      classicalNote(c, { freq: 146.83, start: 0.12, dur: 2.1, gain: 0.075, warm: true });
      classicalNote(c, { freq: 174.61, start: 0.22, dur: 1.9, gain: 0.055, warm: true });
      classicalNote(c, { freq: 220.0,  start: 0.32, dur: 1.7, gain: 0.048, warm: true });
      tone(c, { freq: 310, endFreq: 420, type: 'sine', start: 0.55, dur: 0.42, gain: 0.05 });
      tone(c, { freq: 420, endFreq: 265, type: 'sine', start: 0.94, dur: 0.72, gain: 0.05 });
    },
    sfx_dawn_rise(c) {
      SFX_SYNTH.sfx_morning_wakeup(c);
    },
    sfx_morning_wakeup(c) {
      // Prominent 3-chime bronze village council bell + classical morning harp awakening
      churchBell(c, { freq: 523.25, start: 0.0,  dur: 1.55, gain: 0.16 });
      churchBell(c, { freq: 659.25, start: 0.46, dur: 1.65, gain: 0.17 });
      churchBell(c, { freq: 783.99, start: 0.92, dur: 2.15, gain: 0.20 });
      [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        classicalNote(c, { freq: f, start: 0.28 + i * 0.13, dur: 1.15, gain: 0.058 })
      );
    },
    sfx_skill_cast(c) {
      noise(c, { dur: 0.16, gain: 0.1, filterType: 'bandpass', freq: 1500, q: 1.5 });
      tone(c, { freq: 330, endFreq: 740, type: 'triangle', dur: 0.24, gain: 0.11 });
    },
    sfx_vote_open(c) {
      tone(c, { freq: 220, endFreq: 170, type: 'square', dur: 0.12, gain: 0.11 });
      tone(c, { freq: 440, type: 'triangle', start: 0.14, dur: 0.35, gain: 0.1 });
    },
    sfx_vote_cast(c) {
      tone(c, { freq: 523.25, type: 'sine', dur: 0.14, gain: 0.1 });
      tone(c, { freq: 659.25, type: 'sine', start: 0.08, dur: 0.18, gain: 0.1 });
    },
    sfx_vote_end(c) {
      // Heavy double council gavel bang + seal thud when voting closes
      tone(c, { freq: 155, endFreq: 52, type: 'triangle', dur: 0.16, gain: 0.22 });
      noise(c, { dur: 0.09, gain: 0.16, filterType: 'lowpass', freq: 700 });
      tone(c, { freq: 148, endFreq: 48, type: 'triangle', start: 0.24, dur: 0.2, gain: 0.24 });
      noise(c, { start: 0.24, dur: 0.12, gain: 0.18, filterType: 'lowpass', freq: 620 });
      tone(c, { freq: 293.66, type: 'sine', start: 0.44, dur: 0.55, gain: 0.09 });
    },
    sfx_kill_strike(c) {
      // Sweeping dark-fantasy claw slash + sharp bite snap + deep cinematic sub-thud
      const now = c.currentTime;
      const size = Math.floor(c.sampleRate * 0.22);
      const buf = c.createBuffer(1, size, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < size; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / size);
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      bp.Q.setValueAtTime(1.8, now);
      const gn = c.createGain();
      gn.gain.setValueAtTime(0.001, now);
      gn.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      src.connect(bp).connect(gn).connect(c.destination);
      src.start(now);

      // Sharp fang snap + deep clean sub-impact
      noise(c, { start: 0.045, dur: 0.06, gain: 0.18, filterType: 'highpass', freq: 2600 });
      tone(c, { freq: 145, endFreq: 38, type: 'sine', start: 0.05, dur: 0.28, gain: 0.24 });
      classicalNote(c, { freq: 110, start: 0.09, dur: 0.42, gain: 0.05, warm: true });
      classicalNote(c, { freq: 116.54, start: 0.11, dur: 0.36, gain: 0.04, warm: true });
    },
    sfx_eliminated(c) {
      SFX_SYNTH.sfx_kill_strike(c);
    },
    sfx_victory_dan(c) {
      // Phe Dân Làng: Gentle classical harp & string chord resolution in C major
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, i) => {
        classicalNote(c, { freq: f, start: i * 0.18, dur: i === 5 ? 1.8 : 0.9, gain: 0.075 });
        if (i % 2 === 0) classicalNote(c, { freq: f * 0.5, start: i * 0.18, dur: 1.2, gain: 0.05, warm: true });
      });
    },
    sfx_victory_soi(c) {
      // Phe Ma Sói: Haunting classical minor cello & piano nocturne in D minor
      [146.83, 174.61, 220.0, 233.08, 220.0, 146.83].forEach((f, i) => {
        classicalNote(c, { freq: f, start: i * 0.26, dur: 1.25, gain: 0.075, warm: true });
        classicalNote(c, { freq: f * 2, start: i * 0.26 + 0.05, dur: 0.9, gain: 0.045 });
      });
    },
    sfx_victory_phe3(c) {
      // Phe Ba / Solo: Eerie classical waltz celesta in G harmonic minor
      [392.0, 466.16, 587.33, 622.25, 587.33, 739.99, 783.99].forEach((f, i) => {
        classicalNote(c, { freq: f, start: i * 0.19, dur: i === 6 ? 1.6 : 0.85, gain: 0.068 });
      });
    },
    sfx_victory(c) {
      SFX_SYNTH.sfx_victory_dan(c);
    },
    sfx_defeat(c) {
      [329.63, 293.66, 261.63, 196].forEach((f, i) =>
        tone(c, { freq: f, type: 'sine', start: i * 0.14, dur: 0.5, gain: 0.11 })
      );
    },

    // --- Character Signature SFX ---
    sfx_seer_inspect(c) {
      [880, 1174.66, 1567.98].forEach((f, i) =>
        tone(c, { freq: f, type: 'sine', start: i * 0.08, dur: 0.52, gain: 0.09 })
      );
    },
    sfx_evil_seer(c) {
      [622.25, 466.16, 311.13].forEach((f, i) =>
        tone(c, { freq: f, type: 'triangle', start: i * 0.1, dur: 0.45, gain: 0.1 })
      );
    },
    sfx_bell_chime(c) {
      tone(c, { freq: 784, type: 'sine', dur: 0.85, gain: 0.13 });
      tone(c, { freq: 1568, type: 'sine', dur: 0.55, gain: 0.06 });
    },
    sfx_violin_sad(c) {
      tone(c, { freq: 440, endFreq: 415.3, type: 'sawtooth', dur: 0.65, gain: 0.06 });
      tone(c, { freq: 349.23, endFreq: 329.63, type: 'triangle', start: 0.35, dur: 0.6, gain: 0.08 });
    },
    sfx_shield_up(c) {
      // Gentle, soothing healing/protection harp chime
      [440, 554.37, 659.25, 880].forEach((f, i) =>
        classicalNote(c, { freq: f, start: i * 0.085, dur: 0.85, gain: 0.055 })
      );
    },
    sfx_heavy_armor(c) {
      tone(c, { freq: 180, endFreq: 95, type: 'square', dur: 0.28, gain: 0.13 });
      noise(c, { dur: 0.14, gain: 0.14, filterType: 'bandpass', freq: 1200 });
    },
    sfx_ice_shield(c) {
      [880, 1174.66, 1318.5].forEach((f, i) =>
        classicalNote(c, { freq: f, start: i * 0.09, dur: 0.78, gain: 0.048 })
      );
    },
    sfx_blizzard_wind(c) {
      noise(c, { dur: 0.65, gain: 0.11, filterType: 'bandpass', freq: 900, q: 2.5 });
      tone(c, { freq: 640, endFreq: 420, type: 'sine', dur: 0.6, gain: 0.06 });
    },
    sfx_bear_trap(c) {
      noise(c, { dur: 0.1, gain: 0.2, filterType: 'highpass', freq: 1400 });
      tone(c, { freq: 240, endFreq: 70, type: 'sawtooth', dur: 0.18, gain: 0.16 });
    },
    sfx_anvil_hammer(c) {
      tone(c, { freq: 1046, endFreq: 980, type: 'triangle', dur: 0.35, gain: 0.13 });
      tone(c, { freq: 1568, type: 'sine', start: 0.16, dur: 0.3, gain: 0.09 });
    },
    sfx_potion_bubble(c) {
      // Soft ethereal elixir shimmer
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        classicalNote(c, { freq: f, start: i * 0.08, dur: 0.65, gain: 0.046 })
      );
    },
    sfx_gunshot(c) {
      noise(c, { dur: 0.22, gain: 0.24, filterType: 'lowpass', freq: 1800 });
      tone(c, { freq: 160, endFreq: 42, type: 'sawtooth', dur: 0.2, gain: 0.18 });
    },
    sfx_bow_arrow(c) {
      tone(c, { freq: 280, endFreq: 680, type: 'triangle', dur: 0.12, gain: 0.1 });
      noise(c, { start: 0.06, dur: 0.18, gain: 0.12, filterType: 'highpass', freq: 2400 });
    },
    sfx_angel_bless(c) {
      [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
        tone(c, { freq: f, type: 'sine', start: i * 0.07, dur: 0.55, gain: 0.08 })
      );
    },
    sfx_cupid_arrow(c) {
      [784, 987.77, 1174.66].forEach((f, i) =>
        tone(c, { freq: f, type: 'triangle', start: i * 0.06, dur: 0.3, gain: 0.09 })
      );
    },
    sfx_wolf_claw(c) {
      SFX_SYNTH.sfx_kill_strike(c);
    },
    sfx_alpha_howl(c) {
      tone(c, { freq: 220, endFreq: 440, type: 'sawtooth', dur: 0.35, gain: 0.11 });
      tone(c, { freq: 440, endFreq: 190, type: 'triangle', start: 0.32, dur: 0.55, gain: 0.12 });
    },
    sfx_cub_cry(c) {
      tone(c, { freq: 520, endFreq: 340, type: 'triangle', dur: 0.32, gain: 0.11 });
    },
    sfx_dog_bark(c) {
      tone(c, { freq: 290, endFreq: 160, type: 'sawtooth', dur: 0.12, gain: 0.14 });
      tone(c, { freq: 310, endFreq: 150, type: 'sawtooth', start: 0.15, dur: 0.13, gain: 0.14 });
    },
    sfx_fire_burst(c) {
      noise(c, { dur: 0.42, gain: 0.18, filterType: 'bandpass', freq: 650, q: 0.7 });
      tone(c, { freq: 140, endFreq: 55, type: 'sawtooth', dur: 0.35, gain: 0.12 });
    },
    sfx_evil_laugh(c) {
      [520, 440, 560, 400].forEach((f, i) =>
        tone(c, { freq: f, endFreq: f * 0.85, type: 'square', start: i * 0.09, dur: 0.09, gain: 0.07 })
      );
    },
    sfx_cult_chant(c) {
      tone(c, { freq: 164.8, type: 'sawtooth', dur: 0.6, gain: 0.07 });
      tone(c, { freq: 246.9, type: 'triangle', start: 0.08, dur: 0.55, gain: 0.08 });
    },
    sfx_magic_poof(c) {
      noise(c, { dur: 0.2, gain: 0.13, filterType: 'bandpass', freq: 1400 });
      tone(c, { freq: 660, endFreq: 1320, type: 'sine', dur: 0.25, gain: 0.09 });
    },
    sfx_gavel_bang(c) {
      tone(c, { freq: 170, endFreq: 60, type: 'triangle', dur: 0.14, gain: 0.2 });
      tone(c, { freq: 170, endFreq: 60, type: 'triangle', start: 0.18, dur: 0.14, gain: 0.18 });
    },
    sfx_knife_slash(c) {
      noise(c, { dur: 0.14, gain: 0.18, filterType: 'highpass', freq: 2600 });
      tone(c, { freq: 900, endFreq: 220, type: 'sawtooth', dur: 0.16, gain: 0.11 });
    },
    sfx_vampire_bite(c) {
      noise(c, { dur: 0.12, gain: 0.16, filterType: 'bandpass', freq: 1900 });
      tone(c, { freq: 340, endFreq: 120, type: 'sawtooth', start: 0.06, dur: 0.25, gain: 0.12 });
    },
    sfx_hypno_pendulum(c) {
      [520, 460, 520, 460].forEach((f, i) =>
        tone(c, { freq: f, type: 'sine', start: i * 0.14, dur: 0.18, gain: 0.08 })
      );
    },
    sfx_acid_drip(c) {
      noise(c, { dur: 0.3, gain: 0.12, filterType: 'highpass', freq: 2200 });
      tone(c, { freq: 720, endFreq: 300, type: 'sine', dur: 0.18, gain: 0.08 });
    },
    sfx_snoring_sleep(c) {
      tone(c, { freq: 160, endFreq: 210, type: 'sine', dur: 0.38, gain: 0.08 });
    },
    sfx_page_turn(c) {
      noise(c, { dur: 0.16, gain: 0.1, filterType: 'highpass', freq: 1600 });
    },
    sfx_time_rewind(c) {
      tone(c, { freq: 260, endFreq: 880, type: 'triangle', dur: 0.42, gain: 0.1 });
    }
  };

  // Alias additional table SFX names to rich procedural counterparts
  const SFX_ALIASES = {
    sfx_shaman_chant: 'sfx_cult_chant',
    sfx_old_magic: 'sfx_angel_bless',
    sfx_drunk_hiccup: 'sfx_potion_bubble',
    sfx_villager_talk: 'sfx_page_turn',
    sfx_wolf_spell: 'sfx_evil_seer',
    sfx_dynamite_explode: 'sfx_fire_burst',
    sfx_stealth_vanish: 'sfx_magic_poof',
    sfx_demon_roar: 'sfx_alpha_howl',
    sfx_ancient_curse: 'sfx_cult_chant',
    sfx_frenzy_rage: 'sfx_wolf_claw',
    sfx_snow_avalanche: 'sfx_blizzard_wind',
    sfx_flamethrower: 'sfx_fire_burst',
    sfx_zombie_groan: 'sfx_eliminated',
    sfx_axe_chop: 'sfx_knife_slash',
    sfx_card_shuffle: 'sfx_card_flip',
    sfx_judge_gavel: 'sfx_gavel_bang',
    sfx_tanner_win: 'sfx_evil_laugh',
    sfx_slime_absorb: 'sfx_acid_drip'
  };

  // Map character.json ID -> { sfx, vfx }
  const CHARACTER_FX_MAP = {
    1:  { sfx: 'sfx_wolf_claw', vfx: 'attack' },
    2:  { sfx: 'sfx_magic_poof', vfx: 'inspect' },
    3:  { sfx: 'sfx_evil_seer', vfx: 'inspect' },
    5:  { sfx: 'sfx_judge_gavel', vfx: 'inspect' },
    8:  { sfx: 'sfx_knife_slash', vfx: 'attack' },
    9:  { sfx: 'sfx_ice_shield', vfx: 'protect' },
    10: { sfx: 'sfx_anvil_hammer', vfx: 'attack' },
    11: { sfx: 'sfx_anvil_hammer', vfx: 'protect' },
    20: { sfx: 'sfx_acid_drip', vfx: 'attack' },
    21: { sfx: 'sfx_frenzy_rage', vfx: 'attack' },
    25: { sfx: 'sfx_seer_inspect', vfx: 'inspect' },
    27: { sfx: 'sfx_cupid_arrow', vfx: 'protect' },
    28: { sfx: 'sfx_evil_laugh', vfx: 'inspect' },
    29: { sfx: 'sfx_potion_bubble', vfx: 'protect' },
    30: { sfx: 'sfx_blizzard_wind', vfx: 'attack' },
    31: { sfx: 'sfx_shield_up', vfx: 'protect' },
    32: { sfx: 'sfx_gunshot', vfx: 'attack' },
    34: { sfx: 'sfx_snoring_sleep', vfx: 'protect' },
    36: { sfx: 'sfx_old_magic', vfx: 'inspect' },
    37: { sfx: 'sfx_magic_poof', vfx: 'inspect' },
    48: { sfx: 'sfx_alpha_howl', vfx: 'attack' },
    52: { sfx: 'sfx_dog_bark', vfx: 'protect' },
    53: { sfx: 'sfx_angel_bless', vfx: 'protect' },
    61: { sfx: 'sfx_bow_arrow', vfx: 'attack' },
    64: { sfx: 'sfx_bell_chime', vfx: 'inspect' },
    65: { sfx: 'sfx_acid_drip', vfx: 'attack' },
    66: { sfx: 'sfx_shield_up', vfx: 'protect' },
    73: { sfx: 'sfx_fire_burst', vfx: 'attack' },
    74: { sfx: 'sfx_seer_inspect', vfx: 'inspect' },
    75: { sfx: 'sfx_frenzy_rage', vfx: 'attack' },
    77: { sfx: 'sfx_bear_trap', vfx: 'protect' },
    79: { sfx: 'sfx_bell_chime', vfx: 'inspect' },
    80: { sfx: 'sfx_violin_sad', vfx: 'inspect' },
    85: { sfx: 'sfx_hypno_pendulum', vfx: 'inspect' },
    86: { sfx: 'sfx_cub_cry', vfx: 'attack' },
    87: { sfx: 'sfx_potion_bubble', vfx: 'protect' },
    88: { sfx: 'sfx_gunshot', vfx: 'attack' },
    90: { sfx: 'sfx_cult_chant', vfx: 'inspect' },
    91: { sfx: 'sfx_vampire_bite', vfx: 'attack' }
  };

  function play(name) {
    const c = ensureContext();
    if (!c || !name) return false;
    const key = SFX_SYNTH[name] ? name : SFX_ALIASES[name];
    const fn = SFX_SYNTH[key];
    if (!fn) return false;
    try {
      fn(c);
      return true;
    } catch {
      return false;
    }
  }

  function getCharacterFX(characterId, team) {
    const found = CHARACTER_FX_MAP[Number(characterId)];
    if (found) return found;
    if (team === 'soi') return { sfx: 'sfx_wolf_claw', vfx: 'attack' };
    if (team === 'dan') return { sfx: 'sfx_seer_inspect', vfx: 'protect' };
    return { sfx: 'sfx_magic_poof', vfx: 'inspect' };
  }

  function playCharacter(characterId, team) {
    const fx = getCharacterFX(characterId, team);
    return play(fx.sfx);
  }

  function setMuted(next) {
    muted = Boolean(next);
    try {
      localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage failures in private browsing.
    }
  }

  // =========================================================================
  // IN-GAME CLASSICAL HAUNTING DAY / NIGHT BGM ENGINE (Felt Piano / Celesta / Strings)
  // =========================================================================
  // 3/4 Haunting Classical Nocturne in A minor (Eerie, gentle, Satie/Chopin-inspired)
  const NIGHT_MELODY = [440.0, 523.25, 659.25, 622.25, 659.25, 523.25, 493.88, 392.0, 440.0, 329.63, 415.30, 329.63];
  const NIGHT_BASS   = [110.0, 110.0, 130.81, 130.81, 98.0, 98.0, 82.41, 82.41];
  // Gentle Classical Baroque Chamber Harp in D minor / F major for Day Council
  const DAY_MELODY   = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63, 349.23, 440.0, 587.33, 523.25];
  const DAY_BASS     = [146.83, 174.61, 196.0, 130.81, 146.83, 164.81];

  function playBgmTick() {
    if (bgmMuted || currentBgmMode === 'off' || document.hidden) return;
    const c = ensureContext(true);
    if (!c || c.state !== 'running') return;

    if (currentBgmMode === 'night') {
      const note = NIGHT_MELODY[bgmStep % NIGHT_MELODY.length];
      classicalNote(c, { freq: note, dur: 1.45, gain: 0.032 });
      if (bgmStep % 3 === 0) {
        const bass = NIGHT_BASS[Math.floor(bgmStep / 3) % NIGHT_BASS.length];
        classicalNote(c, { freq: bass, dur: 2.6, gain: 0.036, warm: true });
      }
      if (bgmStep % 6 === 3) {
        classicalNote(c, { freq: note * 0.5, start: 0.14, dur: 1.5, gain: 0.02, warm: true });
      }
    } else if (currentBgmMode === 'day') {
      const note = DAY_MELODY[bgmStep % DAY_MELODY.length];
      classicalNote(c, { freq: note, dur: 1.15, gain: 0.034 });
      if (bgmStep % 2 === 0) {
        const bass = DAY_BASS[Math.floor(bgmStep / 2) % DAY_BASS.length];
        classicalNote(c, { freq: bass, dur: 1.8, gain: 0.03, warm: true });
      }
      if (bgmStep % 4 === 2) {
        classicalNote(c, { freq: note * 1.25, start: 0.12, dur: 0.9, gain: 0.016 });
      }
    }
    bgmStep += 1;
  }

  function setInGameMusic(mode) {
    const normalized = mode === 'night' || mode === 'day' ? mode : 'off';
    if (normalized === currentBgmMode && (normalized === 'off' || bgmTimer)) return;
    currentBgmMode = normalized;
    clearInterval(bgmTimer);
    bgmTimer = null;
    if (normalized === 'off' || bgmMuted) return;
    bgmStep = 0;
    const intervalMs = normalized === 'night' ? 920 : 720;
    playBgmTick();
    bgmTimer = setInterval(playBgmTick, intervalMs);
  }

  function setMusicMuted(next) {
    bgmMuted = Boolean(next);
    try {
      localStorage.setItem(BGM_STORAGE_KEY, bgmMuted ? '1' : '0');
    } catch {}
    if (bgmMuted) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    } else if (currentBgmMode !== 'off') {
      const m = currentBgmMode;
      currentBgmMode = 'off';
      setInGameMusic(m);
    }
  }

  // Unlock AudioContext smoothly on first user interaction so BGM/SFX play reliably
  document.addEventListener('pointerdown', () => {
    if (currentBgmMode !== 'off' && !bgmMuted) ensureContext(true);
  }, { passive: true });

  function playVictoryMusic(faction) {
    setInGameMusic('off');
    const key = faction === 'soi' || faction === 'WOLF' ? 'sfx_victory_soi'
      : faction === 'phe3' || faction === 'SOLO' || faction === 'THIRD' ? 'sfx_victory_phe3'
      : 'sfx_victory_dan';
    return play(key);
  }

  window.WolvesSFX = Object.freeze({
    play,
    playCharacter,
    playVictoryMusic,
    getCharacterFX,
    setMuted,
    isMuted: () => muted,
    setInGameMusic,
    setMusicMuted,
    isMusicMuted: () => bgmMuted,
    getMusicMode: () => currentBgmMode,
    CHARACTER_FX_MAP
  });
})();
