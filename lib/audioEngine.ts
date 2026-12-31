import { onStrike } from "./signals";

const TRACK_URL = "/audio/doom-theme.mp3";

/**
 * Soundtrack + Procedural Web Audio SFX engine for DoomReign.
 * Attaches synchronously to the mounted DOM <audio> element so browser
 * user-activation tokens never expire before .play() executes.
 */
class DoomAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgAudio: HTMLAudioElement | null = null;
  private fallbackBuffer: AudioBuffer | null = null;
  private fallbackSource: AudioBufferSourceNode | null = null;
  private fallbackGain: GainNode | null = null;
  private fallbackPlaying = false;
  private playing = false;
  private muted = false;
  private onStatusChange: ((playing: boolean) => void) | null = null;
  private unsubscribeStrike: (() => void) | null = null;
  private playPending = false;

  attachElement(el: HTMLAudioElement | null, onStatus?: (playing: boolean) => void): void {
    this.bgAudio = el;
    this.onStatusChange = onStatus ?? null;
    if (el) {
      el.loop = true;
      el.volume = 1.0;
      el.muted = this.muted;
    }
  }

  private notify(state: boolean): void {
    this.playing = state;
    this.onStatusChange?.(state);
  }

  private ensureWebAudio(): void {
    if (typeof window === "undefined") return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx && !this.ctx) {
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.14;
      this.masterGain.connect(this.ctx.destination);
      this.unsubscribeStrike = onStrike((detail) => {
        this.playStrikeCrack(detail.power, detail.mega);
      });
    }
    if (this.ctx?.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
  }

  private async startWebAudioFallback(): Promise<void> {
    if (this.muted || this.fallbackPlaying || !this.ctx || !this.masterGain) return;
    try {
      if (!this.fallbackBuffer) {
        const res = await fetch(TRACK_URL);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        this.fallbackBuffer = await this.ctx.decodeAudioData(arr);
      }
      if (!this.ctx || this.fallbackPlaying || (this.bgAudio && !this.bgAudio.paused)) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.fallbackBuffer;
      src.loop = true;
      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.85;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(0);
      this.fallbackSource = src;
      this.fallbackGain = gain;
      this.fallbackPlaying = true;
      this.notify(true);
    } catch {
      // ignore decode/network failure
    }
  }

  /**
   * Must be invoked synchronously inside user interaction listeners so Chrome/WebView
   * allows immediate unmuted audio playback without losing transient activation.
   */
  playFromGesture(allowFallback = true): void {
    if (this.muted) return;
    this.ensureWebAudio();

    if (!this.bgAudio && typeof Audio !== "undefined") {
      const a = new Audio(TRACK_URL);
      a.loop = true;
      a.preload = "auto";
      this.bgAudio = a;
    }

    const el = this.bgAudio;
    if (!el) return;

    el.muted = false;
    el.volume = 1.0;

    if (!el.paused || this.fallbackPlaying) {
      this.notify(true);
      return;
    }

    if (this.playPending) return;
    this.playPending = true;
    try {
      const res = el.play();
      if (res && typeof res.then === "function") {
        res
          .then(() => {
            this.playPending = false;
            this.notify(true);
          })
          .catch(() => {
            this.playPending = false;
            if (allowFallback && this.ctx?.state === "running") {
              void this.startWebAudioFallback();
            } else {
              this.notify(false);
            }
          });
      } else {
        this.playPending = false;
        this.notify(true);
      }
    } catch {
      this.playPending = false;
      if (allowFallback) void this.startWebAudioFallback();
      else this.notify(false);
    }
  }

  isPlaying(): boolean {
    return this.fallbackPlaying || Boolean(this.bgAudio && !this.bgAudio.paused && this.playing);
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.bgAudio) {
      this.bgAudio.muted = mute;
      if (!mute) {
        this.playFromGesture();
      }
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.14, this.ctx.currentTime, 0.12);
    }
    if (this.ctx && this.fallbackGain) {
      this.fallbackGain.gain.setTargetAtTime(mute ? 0 : 0.85, this.ctx.currentTime, 0.12);
    }
    if (mute) this.notify(false);
  }

  playStrikeCrack(power = 0.7, mega = false): void {
    if (this.muted || !this.playing || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = mega ? "square" : "sawtooth";
    osc.frequency.setValueAtTime(mega ? 220 : 145 + power * 150, now);
    osc.frequency.exponentialRampToValueAtTime(mega ? 28 : 36, now + (mega ? 0.5 : 0.3));

    env.gain.setValueAtTime(Math.min(0.24, 0.09 + power * 0.14), now);
    env.gain.exponentialRampToValueAtTime(0.001, now + (mega ? 0.54 : 0.34));

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.56);
  }

  dispose(): void {
    this.unsubscribeStrike?.();
    this.unsubscribeStrike = null;
    try {
      this.fallbackSource?.stop();
    } catch {
      // ignore
    }
    this.fallbackSource = null;
    this.fallbackGain = null;
    this.fallbackPlaying = false;
    if (this.bgAudio) {
      this.bgAudio.pause();
      this.bgAudio = null;
    }
    this.playPending = false;
    this.notify(false);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const audioEngine = new DoomAudioEngine();
