/** Áudio 100% procedural (WebAudio): efeitos sintetizados e música ambiente generativa. */

export type SfxName =
  | 'swing' | 'thrust' | 'hit' | 'crit' | 'hurt' | 'pickup' | 'mine' | 'chop' | 'break' | 'place' | 'craft' | 'roll'
  | 'bow' | 'throw' | 'death' | 'nexus' | 'horn' | 'eat' | 'harvest' | 'essence' | 'equip' | 'clink' | 'victory';

export type MusicMood = 'day' | 'night' | 'cave' | 'battle';

const SCALES: Record<MusicMood, number[]> = {
  day: [0, 2, 4, 7, 9, 12, 14],
  night: [0, 3, 5, 7, 10, 12],
  cave: [0, 1, 5, 7, 8, 12],
  battle: [0, 3, 5, 6, 7, 10, 12],
};
const ROOT: Record<MusicMood, number> = { day: 57, night: 52, cave: 45, battle: 50 };
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private nextNote = 0;
  private step = 0;
  private lastPlayed = new Map<string, number>();
  muted = false;
  musicOn = true;

  constructor() {
    try {
      this.muted = localStorage.getItem('forja:muted') === '1';
    } catch {
      /* armazenamento indisponível */
    }
  }

  /** Precisa de um gesto do usuário para iniciar. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.55;
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.16;
      this.musicBus.connect(this.master);
      const len = ctx.sampleRate;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.nextNote = ctx.currentTime + 0.5;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
    try {
      localStorage.setItem('forja:muted', m ? '1' : '0');
    } catch {
      /* ignore */
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, bus = this.sfxBus, at = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, filter: number, type: BiquadFilterType = 'bandpass', at = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = filter;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxBus!);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }

  /** vol: 0..1 (atenuação por distância já aplicada) */
  play(name: SfxName, vol = 1) {
    if (!this.ctx || this.muted || vol <= 0.02) return;
    const now = this.ctx.currentTime;
    if ((this.lastPlayed.get(name) ?? -1) > now - 0.04) return;
    this.lastPlayed.set(name, now);
    const v = Math.min(1, vol);
    const r = 0.92 + Math.random() * 0.16;
    switch (name) {
      case 'swing': this.noise(0.12, 0.35 * v, 1800 * r, 'bandpass'); break;
      case 'thrust': this.noise(0.08, 0.3 * v, 3000 * r, 'highpass'); break;
      case 'hit': this.tone(180 * r, 0.1, 'square', 0.18 * v, 70); this.noise(0.06, 0.25 * v, 900); break;
      case 'crit': this.tone(520 * r, 0.12, 'square', 0.15 * v, 260); this.tone(780 * r, 0.1, 'triangle', 0.12 * v, 390, this.sfxBus, 0.03); break;
      case 'hurt': this.tone(240, 0.22, 'sawtooth', 0.2 * v, 90); break;
      case 'pickup': this.tone(880 * r, 0.06, 'triangle', 0.12 * v); this.tone(1320 * r, 0.08, 'triangle', 0.1 * v, undefined, this.sfxBus, 0.05); break;
      case 'mine': this.tone(1400 * r, 0.05, 'square', 0.08 * v, 900); this.noise(0.08, 0.3 * v, 2500); break;
      case 'chop': this.noise(0.1, 0.4 * v, 500 * r, 'lowpass'); this.tone(130 * r, 0.08, 'triangle', 0.2 * v, 80); break;
      case 'break': this.noise(0.3, 0.45 * v, 700, 'lowpass'); break;
      case 'clink': this.tone(2200 * r, 0.08, 'square', 0.07 * v, 1800); break;
      case 'place': this.tone(220 * r, 0.07, 'triangle', 0.2 * v, 160); break;
      case 'craft': [0, 0.08, 0.16].forEach((at, i) => this.tone(1100 + i * 120, 0.12, 'square', 0.06 * v, 700, this.sfxBus, at)); break;
      case 'roll': this.noise(0.18, 0.25 * v, 400, 'lowpass'); break;
      case 'bow': this.tone(300 * r, 0.12, 'triangle', 0.18 * v, 900); this.noise(0.05, 0.2 * v, 4000, 'highpass'); break;
      case 'throw': this.noise(0.25, 0.2 * v, 2400 * r, 'bandpass'); break;
      case 'death': [0, 0.15, 0.3].forEach((at, i) => this.tone(330 - i * 70, 0.35, 'sawtooth', 0.15 * v, 120, this.sfxBus, at)); break;
      case 'nexus': [0, 4, 7, 12, 16].forEach((n, i) => this.tone(midi(64 + n), 0.9, 'sine', 0.12 * v, undefined, this.sfxBus, i * 0.09)); break;
      case 'horn': this.tone(110, 1.2, 'sawtooth', 0.15 * v, 98); this.tone(165, 1.2, 'sawtooth', 0.1 * v, 147); break;
      case 'eat': this.noise(0.08, 0.25 * v, 1200, 'bandpass'); this.noise(0.08, 0.25 * v, 1000, 'bandpass', 0.12); break;
      case 'harvest': this.tone(660, 0.08, 'triangle', 0.12 * v); this.tone(990, 0.1, 'triangle', 0.1 * v, undefined, this.sfxBus, 0.07); break;
      case 'essence': [0, 7, 12, 19].forEach((n, i) => this.tone(midi(72 + n), 0.5, 'sine', 0.1 * v, undefined, this.sfxBus, i * 0.07)); break;
      case 'equip': this.tone(400, 0.06, 'square', 0.08 * v); this.tone(600, 0.08, 'square', 0.08 * v, undefined, this.sfxBus, 0.05); break;
      case 'victory': [0, 4, 7, 12].forEach((n, i) => this.tone(midi(60 + n), 0.5, 'triangle', 0.14 * v, undefined, this.sfxBus, i * 0.14)); break;
    }
  }

  /** Agenda notas da música ambiente (chamar a cada quadro). */
  updateMusic(mood: MusicMood) {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.musicOn) return;
    const beat = mood === 'battle' ? 0.22 : mood === 'day' ? 0.42 : 0.6;
    while (this.nextNote < ctx.currentTime + 0.2) {
      const at = this.nextNote - ctx.currentTime;
      const sc = SCALES[mood];
      const root = ROOT[mood];
      const s = this.step++;
      // bordão a cada compasso
      if (s % 8 === 0) {
        const chord = [0, 7, 12].map((n) => root - 12 + n + (Math.floor(s / 32) % 2 ? 5 : 0));
        for (const n of chord) this.tone(midi(n), beat * 8, 'sine', mood === 'battle' ? 0.25 : 0.18, undefined, this.musicBus, Math.max(0, at));
      }
      // melodia esparsa
      const density = mood === 'battle' ? 0.8 : mood === 'day' ? 0.55 : 0.35;
      if (Math.random() < density) {
        const n = root + sc[Math.floor(Math.random() * sc.length)] + (Math.random() < 0.2 ? 12 : 0);
        this.tone(midi(n), beat * (mood === 'battle' ? 0.9 : 1.8), mood === 'battle' ? 'square' : 'triangle', mood === 'battle' ? 0.08 : 0.14, undefined, this.musicBus, Math.max(0, at));
      }
      if (mood === 'battle' && s % 2 === 0) this.noiseMusic(at);
      this.nextNote += beat;
    }
  }

  private noiseMusic(at: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + Math.max(0, at);
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 160;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    s.connect(f).connect(g).connect(this.musicBus!);
    s.start(t);
    s.stop(t + 0.2);
  }
}
