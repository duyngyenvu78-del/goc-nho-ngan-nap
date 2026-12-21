/*
 * Cheerful, cozy, kid-friendly audio — 100% procedural Web Audio (zero external assets, works offline).
 * Mallet instruments (marimba / xylophone / kalimba / glockenspiel) are built from sine partials with
 * short ADSR envelopes, and every bus is low-passed + lightly reverbed so it stays warm on phone speakers.
 */
import { snapFx } from '../services/fx'
export type Material = 'wood' | 'glass' | 'metal' | 'soft' | 'clean'
export type UISound = 'pop_up' | 'click_rotate' | 'snap' | 'wrong' | 'tape_slice' | 'pen_scratch' | 'win_chime' | 'tick'

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
/** C major scale climbed by consecutive snap combos (C5 … E6). */
const SCALE = [72, 74, 76, 77, 79, 81, 83, 84, 86, 88].map(mtof)
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const rv = () => rnd(0.96, 1.05) // pitch variation
const vv = () => rnd(0.96, 1.05) // volume variation

type Kind = 'marimba' | 'xylo' | 'kalimba' | 'glock'
/** [frequency ratio, relative gain, decay fraction of the note length] */
const PARTIALS: Record<Kind, [number, number, number][]> = {
  marimba: [[1, 1, 1], [4, 0.26, 0.3]],
  xylo: [[1, 1, 1], [3, 0.34, 0.4], [6, 0.1, 0.18]],
  kalimba: [[1, 1, 1], [5, 0.16, 0.25]],
  glock: [[1, 1, 1], [2, 0.32, 0.55], [3, 0.2, 0.4], [4.2, 0.1, 0.22]],
}

// 96 BPM, 8-bar loop in C major (bars 1-4) then F major (5-8). null = rest; 8 eighth-notes per bar.
const BPM = 96
const BEAT = 60 / BPM
const MELODY: (number | null)[][] = [
  [76, null, 79, null, 81, 79, null, 76], // C
  [81, null, 79, 76, null, 74, 76, null], // Am
  [74, null, 76, null, 79, null, 76, 74], // F
  [76, 74, null, 72, 74, null, 79, null], // G
  [81, null, 84, null, 81, 79, null, 77], // F
  [79, null, 81, null, 77, null, 74, null], // Dm
  [76, null, 79, null, 84, null, 81, 79], // C
  [76, null, 74, 72, null, null, null, null], // C (breath before the loop)
]
const BASS: [number, number][] = [[48, 55], [45, 52], [53, 60], [55, 50], [53, 60], [50, 57], [48, 55], [48, 55]] // [root, fifth]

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
  private ambStop: (() => void)[] = []
  private lastSwish = 0
  masterVol = 0.85
  bgmVol = 0.65
  sfxVol = 0.95
  // Loudness trims so the default 80-90% sliders feel like a commercial casual game on a phone speaker.
  private readonly MASTER_BOOST = 1.9
  private readonly SFX_BOOST = 2.3
  private readonly BGM_BOOST = 1.15
  private unlockInstalled = false

  constructor() {
    if (typeof window === 'undefined') return
    // iOS 17+: let Web Audio play even when the hardware silent switch is on.
    try { const as = (navigator as any).audioSession; if (as) as.type = 'playback' } catch { /* unsupported */ }
    this.installUnlock()
  }

  /** Global gesture listeners: synchronously create/resume the context and play a 1-sample silent buffer (iOS). */
  private installUnlock() {
    if (this.unlockInstalled) return
    this.unlockInstalled = true
    const evs = ['pointerdown', 'touchend', 'click'] as const
    const handler = () => {
      this.unlock()
      this.kick()
      if (this.ctx && this.ctx.state === 'running') evs.forEach((e) => window.removeEventListener(e, handler, true))
    }
    evs.forEach((e) => window.addEventListener(e, handler, { capture: true, passive: true }))
    // Re-check after returning from background / lock screen / phone call.
    const recheck = () => { if (!document.hidden) { this.kick(); if (this.ctx) this.resumeIfNeeded() } }
    document.addEventListener('visibilitychange', recheck)
    window.addEventListener('pageshow', recheck)
    window.addEventListener('focus', recheck)
    window.setInterval(() => this.resumeIfNeeded(), 2000)
  }
  private resumeIfNeeded() {
    const c = this.ctx; if (!c || document.hidden) return
    const st = c.state as string
    if (st === 'suspended' || st === 'interrupted') void c.resume().catch(() => { /* needs gesture */ })
  }
  /** Tiny silent buffer: forces iOS to actually open the audio output. */
  private kick() {
    const c = this.ctx; if (!c) return
    try {
      const src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, 22050)
      src.connect(c.destination); src.start(0)
    } catch { /* ignore */ }
  }

  /** Must be called from a user gesture (first tap). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      this.ctx = new AC()
      const c = this.ctx
      // master: soft limiter so stacked sounds never get harsh
      const comp = c.createDynamicsCompressor()
      comp.threshold.value = -16; comp.knee.value = 24; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.22
      comp.connect(c.destination)
      this.master = c.createGain(); this.master.gain.value = this.masterVol * this.MASTER_BOOST; this.master.connect(comp)
      // small, warm room reverb shared by the buses
      const rev = c.createConvolver(); rev.buffer = this.impulse(c, 1.3)
      const revOut = c.createGain(); revOut.gain.value = 0.9; rev.connect(revOut); revOut.connect(this.master)
      const bus = (vol: number, lp: number, send: number) => {
        const g = c.createGain(); g.gain.value = vol
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5
        g.connect(f); f.connect(this.master)
        const s = c.createGain(); s.gain.value = send; g.connect(s); s.connect(rev)
        return g
      }
      this.sfxGain = bus(this.sfxVol * this.SFX_BOOST, 7500, 0.14)
      this.bgmGain = bus(this.bgmVol * this.BGM_BOOST, 3800, 0.26)
      this.ambGain = bus(0.7, 5000, 0.2)
      const len = c.sampleRate * 2
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate)
      const d = this.noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
      c.addEventListener('statechange', () => this.resumeIfNeeded())
    }
    // synchronous resume inside the gesture (also handles Safari's 'interrupted')
    const st = this.ctx.state as string
    if (st === 'suspended' || st === 'interrupted') void this.ctx.resume().catch(() => { /* retry on next gesture */ })
    this.kick()
    this.syncBgm()
    this.syncAmbience()
  }

  private impulse(c: AudioContext, secs: number) {
    const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, n, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0
      for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; d[i] = lp * Math.pow(1 - i / n, 2.6) }
    }
    return b
  }

  setSettings(s: { bgm: boolean; sfx: boolean; haptics: boolean; masterVolume?: number; bgmVolume?: number; sfxVolume?: number }) {
    this.sfxOn = s.sfx; this.bgmOn = s.bgm; this.hapticsOn = s.haptics
    this.setVolumes({ master: s.masterVolume, bgm: s.bgmVolume, sfx: s.sfxVolume })
    this.syncBgm()
  }

  setVolumes(v: { master?: number; bgm?: number; sfx?: number }) {
    const cl = (x: number) => Math.min(1, Math.max(0, x))
    if (v.master != null) this.masterVol = cl(v.master)
    if (v.bgm != null) this.bgmVol = cl(v.bgm)
    if (v.sfx != null) this.sfxVol = cl(v.sfx)
    const c = this.ctx; if (!c) return
    const t = c.currentTime
    this.master.gain.setTargetAtTime(this.masterVol * this.MASTER_BOOST, t, 0.02)
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * this.SFX_BOOST, t, 0.02)
    this.bgmGain.gain.setTargetAtTime(this.bgmTarget(), t, 0.05)
  }
  private bgmTarget() { return this.bgmVol * this.BGM_BOOST * (this.ducked ? 0.3 : 1) }

  private lastPreview = 0
  /** Short marimba blip while dragging a volume slider (pitch follows the level). */
  preview(level = 0.5) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.masterVol <= 0) return
    const now = performance.now(); if (now - this.lastPreview < 110) return
    this.lastPreview = now
    const f = mtof(72 + Math.round(level * 12))
    const keep = this.sfxOn; this.sfxOn = true
    this.mallet(f, 0.3, 0.3, 0, 'marimba')
    this.sfxOn = keep
  }

  /** Lower BGM to 30% during modals / ads */
  duck(on: boolean) {
    this.ducked = on
    if (this.ctx) this.bgmGain.gain.setTargetAtTime(this.bgmTarget(), this.ctx.currentTime, 0.15)
  }

  vibrate(pattern: number | number[]) {
    if (this.hapticsOn && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(pattern) } catch { /* ignore */ }
    }
  }

  // ---------- primitives ----------
  /** One oscillator with an attack/decay envelope (optionally gliding). */
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number, dest?: AudioNode, attack = 0.008) {
    const c = this.ctx!; const t = Math.max(c.currentTime, c.currentTime + when)
    const o = c.createOscillator(); const g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(dest ?? this.sfxGain)
    o.start(t); o.stop(t + dur + 0.05)
  }
  /** Struck-bar instrument: sine partials with a soft attack and a naturally ringing decay. */
  private mallet(freq: number, dur: number, vol: number, when = 0, kind: Kind = 'marimba', dest?: AudioNode) {
    const c = this.ctx!; const t = Math.max(c.currentTime, c.currentTime + when)
    for (const [ratio, gain, frac] of PARTIALS[kind]) {
      const f = freq * ratio; if (f > 9000) continue
      const o = c.createOscillator(); const g = c.createGain(); const d = dur * frac
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * gain), t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g); g.connect(dest ?? this.sfxGain)
      o.start(t); o.stop(t + d + 0.05)
    }
  }
  private noise(dur: number, ftype: BiquadFilterType, f: number, q: number, vol: number, when = 0, sweepTo?: number, dest?: AudioNode) {
    const c = this.ctx!; const t = Math.max(c.currentTime, c.currentTime + when)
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

  // ---------- materials (tactile thuds, kept round and friendly) ----------
  material(m: Material) {
    if (!this.ok()) return
    const p = rv(), v = vv()
    switch (m) {
      case 'wood': // woodblock "tok"
        this.tone(520 * p, 0.09, 'sine', 0.42 * v, 0, 300 * p, undefined, 0.003)
        this.noise(0.03, 'bandpass', 1500 * p, 1.5, 0.12 * v)
        break
      case 'glass': // tiny glass "ting"
        this.tone(1760 * p, 0.35, 'sine', 0.16 * v)
        this.tone(2637 * p, 0.2, 'sine', 0.07 * v)
        break
      case 'metal': // soft triangle "tink"
        this.tone(988 * p, 0.28, 'triangle', 0.14 * v)
        this.tone(1480 * p, 0.16, 'sine', 0.06 * v)
        break
      case 'soft': // pillowy thump
        this.noise(0.08, 'lowpass', 600 * p, 0.7, 0.26 * v)
        this.tone(170 * p, 0.1, 'sine', 0.28 * v, 0, 110 * p)
        break
      case 'clean': { // bubbly squeaky-clean sparkle sweep
        this.noise(0.18, 'bandpass', 2200 * p, 1.6, 0.07 * v, 0, 5600)
        const b = rnd(1100, 2000) * p
        this.tone(b, 0.07, 'sine', 0.07 * v, rnd(0, 0.05), b * 1.6)
        this.tone(rnd(3200, 5200), 0.12, 'sine', 0.03 * v, rnd(0.04, 0.12))
        break
      }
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
    if (s === 'snap') snapFx.emit() // drives the equipped "Hiệu ứng xếp đúng" burst, even when muted
    if (!this.ok()) return
    const p = rv(), v = vv()
    switch (s) {
      case 'pop_up': // cute upward bubble chirp
        this.tone(480 * p, 0.1, 'sine', 0.26 * v, 0, 1050 * p, undefined, 0.004)
        this.tone(1900 * p, 0.05, 'sine', 0.05 * v, 0.07)
        break
      case 'click_rotate': // wooden click + tiny pitch hop
        this.tone(1250 * p, 0.05, 'sine', 0.3 * v, 0, 800 * p, undefined, 0.002)
        this.noise(0.025, 'bandpass', 2000, 2, 0.1 * v)
        this.tone(1250 * p * 1.26, 0.06, 'sine', 0.2 * v, 0.055, 900 * p, undefined, 0.002)
        break
      case 'snap': { // happy marimba chime climbing the major scale on combos
        const now = performance.now()
        this.combo = now - this.lastSnap < 2400 ? Math.min(this.combo + 1, SCALE.length - 1) : 0
        this.lastSnap = now
        this.tone(190, 0.08, 'sine', 0.2 * v, 0, 120, undefined, 0.003) // soft "tok" of the item landing
        const f = SCALE[this.combo] * rnd(0.998, 1.002)
        this.mallet(f, 0.7, 0.3 * v, 0.02, 'marimba')
        this.mallet(f * 2, 0.35, 0.09 * v, 0.045, 'xylo') // sparkle overtone
        if (this.combo >= 4) this.mallet(f * 4, 0.3, 0.04 * v, 0.07, 'glock')
        break
      }
      case 'wrong': { // friendly cartoon bloop / boing
        const c = this.ctx!, t = c.currentTime
        const o = c.createOscillator(), g = c.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(430 * p, t)
        o.frequency.exponentialRampToValueAtTime(250 * p, t + 0.09)
        o.frequency.exponentialRampToValueAtTime(340 * p, t + 0.2)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.26 * v, t + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26)
        o.connect(g); g.connect(this.sfxGain); o.start(t); o.stop(t + 0.3)
        this.tone(860 * p, 0.08, 'sine', 0.05 * v, 0.01, 500 * p)
        break
      }
      case 'tick': // soft wooden tock (gentle countdown warning)
        this.tone(700 * p, 0.05, 'sine', 0.16 * v, 0, 520 * p, undefined, 0.002)
        this.noise(0.02, 'bandpass', 1800, 2, 0.05 * v)
        break
      case 'tape_slice': // fun rip + magic chime
        this.noise(0.34, 'highpass', 1400, 0.7, 0.16 * v, 0, 4600)
        this.noise(0.3, 'bandpass', 3000, 4, 0.04 * v)
        ;[84, 88, 91, 96].forEach((m, i) => this.mallet(mtof(m), 0.7, 0.16 * v, 0.3 + i * 0.07, 'glock'))
        break
      case 'pen_scratch': // pencil ticks + ding
        for (let i = 0; i < 3; i++) {
          this.noise(0.035, 'bandpass', (3200 + (i % 2) * 800) * p, 3, 0.1 * v, i * 0.05)
          this.tone((1500 + i * 120) * p, 0.03, 'sine', 0.06 * v, i * 0.05, undefined, undefined, 0.002)
        }
        this.mallet(mtof(88), 0.6, 0.2 * v, 0.2, 'glock')
        break
      case 'win_chime': { // glockenspiel fanfare + sparkle/applause burst
        const arp = [72, 76, 79, 84, 88, 91]
        arp.forEach((m, i) => this.mallet(mtof(m), 0.9, 0.22 * v, i * 0.085, 'glock'))
        const t0 = 0.62
        ;[72, 79, 84, 88, 96].forEach((m) => this.mallet(mtof(m), 1.5, 0.15 * v, t0, 'glock'))
        this.mallet(mtof(60), 1.0, 0.22 * v, t0, 'marimba')
        for (let i = 0; i < 14; i++) this.tone(rnd(2600, 6200), rnd(0.1, 0.22), 'sine', rnd(0.02, 0.05) * v, t0 + 0.05 + i * 0.07 + rnd(0, 0.05))
        for (let i = 0; i < 18; i++) this.noise(0.03, 'bandpass', rnd(1800, 4200), 1.2, rnd(0.03, 0.07) * v, t0 + rnd(0, 1.0))
        break
      }
    }
  }
  resetCombo() { this.combo = 0 }

  // ---------- BGM (cheerful marimba loop, 96 BPM) ----------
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
    const out = this.bgmGain
    const eighth = BEAT / 2
    while (this.nextBar < c.currentTime + 1.4) {
      if (this.nextBar < c.currentTime) this.nextBar = c.currentTime + 0.05
      const t0 = this.nextBar - c.currentTime
      const bar = this.barIdx % MELODY.length
      // marimba melody (+ occasional kalimba echo an octave up for sparkle)
      MELODY[bar].forEach((m, i) => {
        if (m == null) return
        const w = t0 + i * eighth + rnd(0, 0.008)
        this.mallet(mtof(m), 0.55, 0.15 * rnd(0.85, 1), w, 'marimba', out)
        if (Math.random() < 0.28) this.mallet(mtof(m + 12), 0.5, 0.045, w + eighth * 0.75, 'kalimba', out)
      })
      // gentle bass bounce (triangle, round)
      const [root, fifth] = BASS[bar]
      ;[[0, root, 0.16, 0.42], [3, fifth, 0.1, 0.25], [4, root, 0.14, 0.4], [7, fifth, 0.08, 0.22]].forEach(([step, m, vol, d]) =>
        this.tone(mtof(m), d, 'triangle', vol, t0 + step * eighth, undefined, out, 0.01))
      // woodblock on beats 2 & 4, shaker on every eighth (accented offbeats)
      for (let b = 1; b < 4; b += 2) {
        this.tone(1000, 0.04, 'sine', 0.05, t0 + b * BEAT, 700, out, 0.002)
        this.noise(0.02, 'bandpass', 1900, 2, 0.025, t0 + b * BEAT, undefined, out)
      }
      for (let i = 0; i < 8; i++) this.noise(0.04, 'highpass', 6500, 0.8, i % 2 ? 0.02 : 0.01, t0 + i * eighth, undefined, out)
      if (this.ambience === 'musicbox') {
        for (let b = 0; b < 4; b++) if (Math.random() < 0.7) {
          const m = [84, 86, 88, 91, 93][Math.floor(Math.random() * 5)]
          this.mallet(mtof(m), 1.2, 0.07, t0 + b * BEAT + rnd(0, 0.2), 'glock', this.ambGain)
        }
      }
      this.nextBar += BEAT * 4; this.barIdx++
    }
  }

  // ---------- ASMR ambience packs ----------
  setAmbience(id: string | null) {
    this.ambience = id && id !== 'none' ? id : null
    this.syncAmbience()
  }
  private syncAmbience() {
    if (!this.ctx) return
    this.ambStop.forEach((f) => { try { f() } catch { /* */ } }); this.ambStop = []
    const c = this.ctx, a = this.ambience
    /** looping filtered noise bed → ambience bus; returns its gain so it can be modulated */
    const bed = (type: BiquadFilterType, freq: number, q: number, vol: number) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
      const g = c.createGain(); g.gain.value = vol
      s.connect(f); f.connect(g); g.connect(this.ambGain); s.start()
      this.ambStop.push(() => s.stop())
      return g
    }
    const every = (ms: number, fn: () => void) => { const id = window.setInterval(fn, ms); this.ambStop.push(() => clearInterval(id)) }
    if (a === 'rain') bed('bandpass', 1400, 0.4, 0.07)
    else if (a === 'ocean') { // slow swelling waves
      const g = bed('lowpass', 520, 0.5, 0.06)
      const lfo = c.createOscillator(); lfo.frequency.value = 0.12
      const d = c.createGain(); d.gain.value = 0.05
      lfo.connect(d); d.connect(g.gain); lfo.start(); this.ambStop.push(() => lfo.stop())
      bed('highpass', 3800, 0.3, 0.008)
    } else if (a === 'forest') { // leaf rustle + soft bird chirps
      bed('bandpass', 2600, 0.5, 0.012)
      every(2200, () => {
        if (Math.random() > 0.65) return
        const f = rnd(2300, 3400), n = 2 + Math.floor(Math.random() * 3)
        for (let i = 0; i < n; i++) this.tone(f * rnd(0.95, 1.1), 0.08, 'sine', 0.05, i * 0.11, f * 1.35, this.ambGain, 0.005)
      })
    } else if (a === 'tea') { // warm room murmur + faint cup clinks
      bed('lowpass', 360, 0.6, 0.05)
      every(3600, () => {
        if (Math.random() > 0.55) return
        const f = rnd(2300, 2900)
        this.tone(f, 0.28, 'sine', 0.035, 0, undefined, this.ambGain, 0.002)
        this.tone(f * 1.5, 0.18, 'sine', 0.018, 0.02, undefined, this.ambGain, 0.002)
      })
    }
  }
}

export const sound = new SoundEngine()
