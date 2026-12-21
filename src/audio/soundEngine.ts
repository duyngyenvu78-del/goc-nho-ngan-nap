/* Procedural ASMR audio built with the Web Audio API – zero external assets, fully offline. */
export type Material = 'wood' | 'glass' | 'metal' | 'soft' | 'clean'
export type UISound = 'pop_up' | 'click_rotate' | 'snap' | 'tape_slice' | 'pen_scratch' | 'win_chime'

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]
const CHORDS = [
  [174.61, 220, 261.63, 329.63], // Fmaj7
  [164.81, 196, 246.94, 293.66], // Em7
  [146.83, 174.61, 220, 261.63], // Dm7
  [130.81, 164.81, 196, 246.94], // Cmaj7
]
const rv = () => 0.94 + Math.random() * 0.12 // pitch variation
const vv = () => 0.85 + Math.random() * 0.15 // volume variation

class SoundEngine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private sfxGain!: GainNode
  private bgmGain!: GainNode
  private ambGain!: GainNode
  private noiseBuf!: AudioBuffer
  sfxOn = true
  bgmOn = true
  hapticsOn = true
  private ducked = false
  private combo = 0
  private lastSnap = 0
  private bgmTimer: number | null = null
  private nextBar = 0
  private barIdx = 0
  private ambience: string | null = null
  private rainSrc: AudioBufferSourceNode | null = null
  private lastSwish = 0

  /** Must be called from a user gesture (first tap). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      this.ctx = new AC()
      const c = this.ctx
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination)
      this.sfxGain = c.createGain(); this.sfxGain.gain.value = 1; this.sfxGain.connect(this.master)
      this.bgmGain = c.createGain(); this.bgmGain.gain.value = 0.5; this.bgmGain.connect(this.master)
      this.ambGain = c.createGain(); this.ambGain.gain.value = 0.7; this.ambGain.connect(this.master)
      const len = c.sampleRate * 2
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate)
      const d = this.noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return
        if (document.hidden) this.ctx.suspend(); else this.ctx.resume()
      })
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    this.syncBgm()
    this.syncAmbience()
  }

  setSettings(s: { bgm: boolean; sfx: boolean; haptics: boolean }) {
    this.sfxOn = s.sfx; this.bgmOn = s.bgm; this.hapticsOn = s.haptics
    this.syncBgm()
  }

  /** Lower BGM to 30% during modals / ads */
  duck(on: boolean) {
    this.ducked = on
    if (this.ctx) this.bgmGain.gain.setTargetAtTime(on ? 0.5 * 0.3 : 0.5, this.ctx.currentTime, 0.15)
  }

  vibrate(pattern: number | number[]) {
    if (this.hapticsOn && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(pattern) } catch { /* ignore */ }
    }
  }

  // ---------- primitives ----------
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number, dest?: AudioNode) {
    const c = this.ctx!; const t = c.currentTime + when
    const o = c.createOscillator(); const g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(dest ?? this.sfxGain)
    o.start(t); o.stop(t + dur + 0.05)
  }
  private noise(dur: number, ftype: BiquadFilterType, f: number, q: number, vol: number, when = 0, sweepTo?: number, dest?: AudioNode) {
    const c = this.ctx!; const t = c.currentTime + when
    const s = c.createBufferSource(); s.buffer = this.noiseBuf
    s.playbackRate.value = 0.8 + Math.random() * 0.4
    const flt = c.createBiquadFilter(); flt.type = ftype; flt.Q.value = q
    flt.frequency.setValueAtTime(f, t)
    if (sweepTo) flt.frequency.exponentialRampToValueAtTime(sweepTo, t + dur)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.01, dur / 3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(flt); flt.connect(g); g.connect(dest ?? this.sfxGain)
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05)
  }
  private ok() { return this.ctx && this.sfxOn && this.ctx.state === 'running' }

  // ---------- materials ----------
  material(m: Material) {
    if (!this.ok()) return
    const p = rv(), v = vv()
    switch (m) {
      case 'wood':
        this.tone(190 * p, 0.14, 'sine', 0.55 * v, 0, 90 * p)
        this.noise(0.05, 'bandpass', 900 * p, 1.2, 0.25 * v)
        break
      case 'glass':
        this.tone(1850 * p, 0.38, 'sine', 0.2 * v)
        this.tone(2790 * p, 0.26, 'sine', 0.1 * v)
        this.noise(0.03, 'highpass', 6000, 1, 0.08 * v)
        break
      case 'metal':
        this.tone(880 * p, 0.32, 'triangle', 0.14 * v)
        this.tone(1325 * p, 0.22, 'square', 0.04 * v)
        this.noise(0.04, 'highpass', 4000, 1, 0.07 * v)
        break
      case 'soft':
        this.noise(0.1, 'lowpass', 520 * p, 0.8, 0.4 * v)
        this.tone(110 * p, 0.09, 'sine', 0.22 * v)
        break
      case 'clean':
        this.noise(0.2, 'bandpass', 1800 * p, 1.4, 0.16 * v, 0, 5200)
        break
    }
  }
  /** throttled swish used while wiping */
  swish() {
    const now = performance.now()
    if (now - this.lastSwish < 140) return
    this.lastSwish = now
    this.material('clean')
  }

  // ---------- UI ----------
  ui(s: UISound, mat: Material = 'wood') {
    if (!this.ok()) return
    const p = rv(), v = vv()
    switch (s) {
      case 'pop_up': this.tone(420 * p, 0.12, 'sine', 0.25 * v, 0, 820 * p); break
      case 'click_rotate':
        this.tone(1400 * p, 0.04, 'square', 0.07 * v)
        this.noise(0.04, 'bandpass', 2400, 2, 0.12 * v)
        break
      case 'snap': {
        const now = performance.now()
        this.combo = now - this.lastSnap < 2400 ? Math.min(this.combo + 1, PENTA.length - 1) : 0
        this.lastSnap = now
        this.material(mat)
        const f = PENTA[this.combo]
        this.tone(f, 0.55, 'sine', 0.22 * v, 0.02)
        this.tone(f * 4.01, 0.12, 'sine', 0.05 * v, 0.02) // kalimba tine
        break
      }
      case 'tape_slice':
        this.noise(0.45, 'highpass', 1200, 0.7, 0.28 * v, 0, 4800)
        this.noise(0.4, 'bandpass', 3200, 5, 0.07 * v)
        break
      case 'pen_scratch':
        for (let i = 0; i < 5; i++) this.noise(0.07, 'bandpass', (2400 + (i % 2) * 900) * p, 3, 0.16 * v, i * 0.06)
        break
      case 'win_chime':
        ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(f, 0.7, 'sine', 0.2 * v, i * 0.09)
          this.tone(f * 2, 0.4, 'triangle', 0.05 * v, i * 0.09)
        })
        break
    }
  }
  resetCombo() { this.combo = 0 }

  // ---------- BGM (lo-fi loop) ----------
  private syncBgm() {
    if (!this.ctx) return
    if (this.bgmOn && this.bgmTimer == null) {
      this.nextBar = this.ctx.currentTime + 0.1
      this.bgmTimer = window.setInterval(() => this.scheduleBgm(), 300)
      this.scheduleBgm()
    } else if (!this.bgmOn && this.bgmTimer != null) {
      clearInterval(this.bgmTimer); this.bgmTimer = null
    }
  }
  private scheduleBgm() {
    const c = this.ctx; if (!c || c.state !== 'running') return
    const beat = 0.8
    while (this.nextBar < c.currentTime + 1.2) {
      const t0 = this.nextBar - c.currentTime
      const chord = CHORDS[this.barIdx % CHORDS.length]
      // warm pad with lowpass
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(this.bgmGain)
      chord.forEach((f, i) => {
        const o = c.createOscillator(); const g = c.createGain()
        o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004)
        const t = c.currentTime + t0
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.5)
        g.gain.linearRampToValueAtTime(0.0001, t + beat * 4 + 0.3)
        o.connect(g); g.connect(lp); o.start(t); o.stop(t + beat * 4 + 0.4)
      })
      // soft kick & hat
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0) this.tone(120, 0.2, 'sine', 0.22, t0 + b * beat, 45, this.bgmGain)
        else this.noise(0.05, 'highpass', 7000, 1, 0.025, t0 + b * beat + beat / 2, undefined, this.bgmGain)
        this.noise(0.03, 'highpass', 8000, 1, 0.012, t0 + b * beat, undefined, this.bgmGain)
      }
      // sparse pentatonic melody
      for (let b = 0; b < 8; b++) {
        if (Math.random() < 0.38) {
          const f = PENTA[Math.floor(Math.random() * 6)] / 2
          this.tone(f, 0.9, 'sine', 0.05, t0 + b * beat / 2, undefined, this.bgmGain)
        }
      }
      // vinyl hiss
      this.noise(beat * 4, 'highpass', 5000, 0.5, 0.006, t0, undefined, this.bgmGain)
      if (this.ambience === 'musicbox') {
        for (let b = 0; b < 4; b++) if (Math.random() < 0.7) {
          const f = PENTA[3 + Math.floor(Math.random() * 6)]
          this.tone(f, 1.4, 'sine', 0.06, t0 + b * beat + Math.random() * 0.2, undefined, this.ambGain)
          this.tone(f * 3, 0.3, 'sine', 0.02, t0 + b * beat, undefined, this.ambGain)
        }
      }
      this.nextBar += beat * 4; this.barIdx++
    }
  }

  // ---------- ASMR ambience packs ----------
  setAmbience(id: string | null) {
    this.ambience = id && id !== 'none' ? id : null
    this.syncAmbience()
    // music box needs scheduler running even if BGM is off
    if (this.ambience === 'musicbox' && this.ctx && this.bgmTimer == null && this.sfxOn) {
      // handled in scheduleBgm only when BGM on; fall back to a light gentle timer
    }
  }
  private syncAmbience() {
    if (!this.ctx) return
    if (this.rainSrc) { try { this.rainSrc.stop() } catch { /* */ } this.rainSrc = null }
    if (this.ambience === 'rain') {
      const c = this.ctx
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.4
      const g = c.createGain(); g.gain.value = 0.07
      s.connect(f); f.connect(g); g.connect(this.ambGain); s.start()
      this.rainSrc = s
    }
  }
}

export const sound = new SoundEngine()
