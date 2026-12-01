/**
 * Automotive Sound Engine:
 * - BGM: "Hip Hop Trap Beat 2" by Auditone Music Library (136 BPM upbeat hip-hop, Openverse CC BY-NC-SA)
 * - Drive Engine: 3-layer real recorded sports car sample crossfade (Idle + Maserati V8 Mid + High-RPM Scream)
 *   driven by a live 6-speed sequential gearbox with exhaust shift pops & throttle valve opening.
 * - UI/Action SFX: Broadcast-grade 48kHz WAV cues rendered via Earshot MCP.
 */

const BGM_URL = '/audio/bgm-hiphop-trap.mp3';

const SFX_FILES = {
  shutter: '/audio/sfx-shutter.wav',
  click: '/audio/sfx-click.wav',
  mode: '/audio/sfx-mode.wav',
  explode: '/audio/sfx-explode.wav',
  assemble: '/audio/sfx-assemble.wav',
  thruster: '/audio/sfx-thruster.wav',
  bump: '/audio/sfx-bump.wav',
  ignition: '/audio/sfx-ignition.wav',
};

const ENGINE_FILES = {
  idle: { url: '/audio/engine-idle-raw.mp3', start: 0.25, end: 4.65, xfade: 0.16 },
  mid:  { url: '/audio/engine-maserati-raw.mp3', start: 6.75, end: 10.15, xfade: 0.18 },
  high: { url: '/audio/engine-rev-raw.mp3', start: 0.45, end: 2.15, xfade: 0.14 },
};

const SFX_VOLUMES = {
  shutter: 0.72,
  click: 0.42,
  mode: 0.56,
  explode: 0.74,
  assemble: 0.70,
  thruster: 0.68,
  bump: 0.64,
  ignition: 0.75,
};

/**
 * Slices [startSec, endSec] from a decoded AudioBuffer and bakes an equal-power
 * cosine/sine crossfade across the seam so AudioBufferSourceNode loops infinitely with zero clicks.
 */
function makeSeamlessLoopBuffer(ctx, srcBuffer, startSec, endSec, xfadeSec) {
  const sr = srcBuffer.sampleRate;
  const chCount = srcBuffer.numberOfChannels;
  const startSample = Math.max(0, Math.floor(startSec * sr));
  const endSample = Math.min(srcBuffer.length, Math.floor(endSec * sr));
  const rawLen = Math.max(1024, endSample - startSample);
  const fadeSamples = Math.min(Math.floor(xfadeSec * sr), Math.floor(rawLen / 3));
  const outLen = rawLen - fadeSamples;

  const outBuf = ctx.createBuffer(chCount, outLen, sr);
  for (let ch = 0; ch < chCount; ch++) {
    const src = srcBuffer.getChannelData(ch);
    const dst = outBuf.getChannelData(ch);

    for (let i = 0; i < outLen; i++) {
      dst[i] = src[startSample + i];
    }

    // Equal-power crossfade tail into head so loop boundary is completely seamless
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const headWeight = Math.sin(t * Math.PI * 0.5);
      const tailWeight = Math.cos(t * Math.PI * 0.5);
      const headSample = src[startSample + i];
      const tailSample = src[startSample + outLen + i];
      dst[i] = headSample * headWeight + tailSample * tailWeight;
    }
  }
  return outBuf;
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxBuffers = new Map();
    this.loadingPromises = new Map();

    // Real recorded sports car loop buffers
    this.engineBuffers = null;
    this.engineLoadingPromise = null;
    this.engineRig = null;

    // BGM state
    this.bgmAudio = null;
    this.bgmEnabled = false;
    this.sfxEnabled = true;
    this.bgmFadeRaf = null;

    // Cooldowns & gearbox state
    this.lastBumpTime = 0;
    this.lastGear = 1;
    this.shiftCutUntil = 0;
    this.prevThrottle = 0;
    this.lastPopTime = 0;
    this.smoothedRpm = 1050;
  }

  ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  preloadAllSfx() {
    Object.keys(SFX_FILES).forEach((key) => this.loadSfxBuffer(key));
    this.loadEngineBuffers();
  }

  async loadSfxBuffer(key) {
    if (this.sfxBuffers.has(key)) return this.sfxBuffers.get(key);
    if (this.loadingPromises.has(key)) return this.loadingPromises.get(key);

    const url = SFX_FILES[key];
    if (!url) return null;

    const promise = (async () => {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return null;
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.sfxBuffers.set(key, decoded);
        return decoded;
      } catch {
        return null;
      }
    })();

    this.loadingPromises.set(key, promise);
    return promise;
  }

  async loadEngineBuffers() {
    if (this.engineBuffers) return this.engineBuffers;
    if (this.engineLoadingPromise) return this.engineLoadingPromise;

    this.engineLoadingPromise = (async () => {
      const ctx = this.ensureContext();
      if (!ctx) return null;
      try {
        const entries = await Promise.all(
          Object.entries(ENGINE_FILES).map(async ([key, cfg]) => {
            const res = await fetch(cfg.url);
            if (!res.ok) throw new Error(`Failed ${cfg.url}`);
            const arr = await res.arrayBuffer();
            const raw = await ctx.decodeAudioData(arr);
            return [key, makeSeamlessLoopBuffer(ctx, raw, cfg.start, cfg.end, cfg.xfade)];
          })
        );
        this.engineBuffers = Object.fromEntries(entries);
        return this.engineBuffers;
      } catch {
        this.engineLoadingPromise = null;
        return null;
      }
    })();

    return this.engineLoadingPromise;
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
    if (!enabled) {
      this.stopDriveMotor();
    }
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = enabled;
    if (!this.bgmAudio && typeof Audio !== 'undefined') {
      this.bgmAudio = new Audio(BGM_URL);
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = 0;
      this.bgmAudio.preload = 'auto';
    }
    if (!this.bgmAudio) return;

    cancelAnimationFrame(this.bgmFadeRaf);
    const targetVol = enabled ? 0.40 : 0;

    if (enabled) {
      this.bgmAudio.play().catch(() => {});
    }

    const startVol = this.bgmAudio.volume;
    const startTs = performance.now();
    const duration = 380;

    const step = (now) => {
      const t = Math.min(1, (now - startTs) / duration);
      const s = t * t * (3 - 2 * t);
      this.bgmAudio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * s));
      if (t < 1) {
        this.bgmFadeRaf = requestAnimationFrame(step);
      } else if (!enabled) {
        this.bgmAudio.pause();
      }
    };
    this.bgmFadeRaf = requestAnimationFrame(step);
  }

  playSfx(key, volumeScale = 1.0, playbackRate = 1.0) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const playDecoded = (buf) => {
      if (!buf || !this.sfxEnabled) return;
      try {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = playbackRate;

        const gain = ctx.createGain();
        const baseVol = SFX_VOLUMES[key] ?? 0.6;
        gain.gain.value = Math.min(1.0, baseVol * volumeScale);

        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
      } catch {
        // ignore audio errors
      }
    };

    const existing = this.sfxBuffers.get(key);
    if (existing) {
      playDecoded(existing);
    } else {
      this.loadSfxBuffer(key).then(playDecoded);
    }
  }

  playBump(impactVelocity) {
    if (!this.sfxEnabled) return;
    const now = performance.now();
    if (now - this.lastBumpTime < 190) return;
    this.lastBumpTime = now;
    const scale = Math.min(1.0, Math.max(0.28, impactVelocity * 0.42));
    const rate = 0.88 + Math.random() * 0.24;
    this.playSfx('bump', scale, rate);
  }

  playExhaustPop(intensity = 0.55) {
    if (!this.sfxEnabled) return;
    const now = performance.now();
    if (now - this.lastPopTime < 180) return;
    this.lastPopTime = now;
    // Crisp high-energy sports car shift / overrun exhaust crack
    this.playSfx('bump', intensity, 1.38 + Math.random() * 0.28);
  }

  startEngineRig() {
    if (this.engineRig || !this.engineBuffers || !this.ctx) return;
    const ctx = this.ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    // Warm exhaust cabinet tone filter (opens wide when flooring throttle!)
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = 1400;
    toneFilter.Q.value = 1.1;

    // Low-end exhaust chest resonance boost
    const bassBoost = ctx.createBiquadFilter();
    bassBoost.type = 'lowshelf';
    bassBoost.frequency.value = 145;
    bassBoost.gain.value = 4.5;

    toneFilter.connect(bassBoost);
    bassBoost.connect(master);
    master.connect(ctx.destination);

    const makeLayer = (buffer) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      src.connect(gain);
      gain.connect(toneFilter);
      src.start(0);
      return { src, gain };
    };

    this.engineRig = {
      master,
      toneFilter,
      idle: makeLayer(this.engineBuffers.idle),
      mid: makeLayer(this.engineBuffers.mid),
      high: makeLayer(this.engineBuffers.high),
    };
  }

  /**
   * Computes realistic 6-speed sequential gearbox RPM & drives the 3-layer
   * real recorded sports car engine samples (Idle + Maserati V8 + High-RPM Scream).
   * Returns { gear, rpmNorm } for the live HUD tachometer.
   */
  updateDriveMotor(active, speedMps, throttle, braking) {
    if (!active || !this.sfxEnabled) {
      if (this.engineRig) this.stopDriveMotor();
      return { gear: 1, rpmNorm: 0 };
    }

    const ctx = this.ensureContext();
    if (!ctx) return { gear: 1, rpmNorm: 0 };

    // Lazy-load the 3 real recorded sports car samples on first drive frame
    if (!this.engineBuffers) {
      this.loadEngineBuffers();
    } else if (!this.engineRig && ctx.state === 'running') {
      this.startEngineRig();
    }

    const absMph = Math.abs(speedMps) * 2.23694;
    const isReverse = speedMps < -0.3;

    // 6-Speed Sequential Sports Car Gear Thresholds (MPH)
    const gearMaxMph = [28, 54, 82, 108, 130, 152];
    const gearMinMph = [0,  22, 46, 72,  98,  122];

    let gear = 1;
    if (!isReverse) {
      for (let g = 0; g < gearMaxMph.length; g++) {
        if (absMph <= gearMaxMph[g] || g === gearMaxMph.length - 1) {
          gear = g + 1;
          break;
        }
      }
    }

    const nowMs = performance.now();

    // Detect upshift -> crisp torque cut + exhaust crackle pop!
    if (!isReverse && gear > this.lastGear && throttle > 0.2) {
      this.shiftCutUntil = nowMs + 115;
      this.playExhaustPop(0.52);
    }
    this.lastGear = gear;

    // Detect sudden throttle lift at high RPM -> subtle overrun exhaust burble
    if (this.prevThrottle > 0.55 && throttle < 0.15 && this.smoothedRpm > 5100) {
      this.playExhaustPop(0.38);
    }
    this.prevThrottle = throttle;

    // Compute realistic target RPM inside current gear (1,050 idle -> 8,500 redline)
    let targetRpm = 1050;
    if (isReverse) {
      targetRpm = 1200 + Math.min(1, absMph / 28) * 4400 + throttle * 500;
    } else if (absMph < 0.8) {
      // Standing rev when pressing gas from zero!
      targetRpm = 1050 + throttle * 2600;
    } else {
      const lo = gear === 1 ? 0 : gearMinMph[gear - 1];
      const hi = gearMaxMph[gear - 1];
      const gearFrac = Math.max(0, Math.min(1, (absMph - lo) / Math.max(1, hi - lo)));
      const baseRpm = gear === 1 ? 1350 : 4750;
      targetRpm = baseRpm + gearFrac * (8450 - baseRpm) + throttle * 420;
    }

    const inShiftCut = nowMs < this.shiftCutUntil;
    if (inShiftCut) {
      targetRpm *= 0.86;
    }

    // Smooth RPM inertia (snappy rev up, natural engine braking down)
    const rpmAlpha = targetRpm > this.smoothedRpm ? 0.22 : 0.12;
    this.smoothedRpm += (targetRpm - this.smoothedRpm) * rpmAlpha;
    const rpmNorm = Math.max(0, Math.min(1, (this.smoothedRpm - 1050) / (8500 - 1050)));

    // Drive the 3 real recorded supercar engine layers!
    if (this.engineRig && ctx.state === 'running') {
      const r = this.engineRig;
      const now = ctx.currentTime;

      // Crossfade curves across RPM (0.0 -> 1.0):
      // Idle: strong 0.0..0.32, fades out by 0.50
      const idleW = Math.max(0, 1 - rpmNorm * 2.15);
      // Mid Maserati V8: blooms 0.10..0.85, rich throaty body
      const midW = Math.sin(Math.min(1, Math.max(0, (rpmNorm - 0.04) / 0.92)) * Math.PI) * (0.65 + throttle * 0.45);
      // High Racing Scream: kicks in above 0.32 and screams up to redline 1.0!
      const highW = Math.pow(Math.max(0, (rpmNorm - 0.26) / 0.74), 1.25) * (0.55 + throttle * 0.65);

      // Authentic playbackRate pitch curves (bounded so samples always sound natural, never chipmunky!)
      const idleRate = 0.88 + rpmNorm * 0.95;
      const midRate = 0.74 + rpmNorm * 0.92;
      const highRate = 0.64 + rpmNorm * 0.78;

      r.idle.src.playbackRate.setTargetAtTime(idleRate, now, 0.04);
      r.mid.src.playbackRate.setTargetAtTime(midRate, now, 0.04);
      r.high.src.playbackRate.setTargetAtTime(highRate, now, 0.04);

      r.idle.gain.gain.setTargetAtTime(idleW * 0.55, now, 0.05);
      r.mid.gain.gain.setTargetAtTime(midW * 0.78, now, 0.05);
      r.high.gain.gain.setTargetAtTime(highW * 0.48, now, 0.05);

      // Exhaust valve lowpass filter: snaps wide open under throttle for real supercar bark!
      const cutoff = 900 + rpmNorm * 3600 + throttle * 4600 - (braking ? 350 : 0);
      r.toneFilter.frequency.setTargetAtTime(Math.max(600, cutoff), now, 0.045);

      // Master volume with subtle shift torque-cut dip
      const baseMaster = 0.34 + rpmNorm * 0.28 + throttle * 0.22;
      const masterGain = inShiftCut ? baseMaster * 0.55 : baseMaster;
      r.master.gain.setTargetAtTime(masterGain, now, 0.035);
    }

    return { gear, rpmNorm };
  }

  stopDriveMotor() {
    this.lastGear = 1;
    this.smoothedRpm = 1050;
    if (!this.engineRig || !this.ctx) return;
    const r = this.engineRig;
    this.engineRig = null;
    try {
      const now = this.ctx.currentTime;
      r.master.gain.setTargetAtTime(0.0001, now, 0.05);
      setTimeout(() => {
        try {
          r.idle.src.stop();
          r.mid.src.stop();
          r.high.src.stop();
          r.master.disconnect();
        } catch {
          // ignore
        }
      }, 240);
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();
