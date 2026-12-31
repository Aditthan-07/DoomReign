import { describe, expect, it, vi } from "vitest";
import { emitStrike, onStrike, signals } from "../lib/signals";
import { SCROLL_VH_TOTAL, TIMELINE_UNITS } from "../lib/constants";
import { audioEngine } from "../lib/audioEngine";

describe("signals & scroll timeline", () => {
  it("dispatches strike events and clamps impulse channels", () => {
    const spy = vi.fn();
    const unsub = onStrike(spy);
    const beforeSeq = signals.strikeSeq;

    emitStrike({ x: 0.25, y: -0.1, power: 0.9, mega: true });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(signals.strikeSeq).toBe(beforeSeq + 1);
    expect(signals.shake).toBeGreaterThan(0);
    expect(signals.flash).toBeGreaterThan(0);
    unsub();
  });

  it("sanitizes negative or NaN strike power without poisoning impulse channels", () => {
    signals.shake = 0.2;
    signals.flash = 0.1;

    emitStrike({ x: 0, y: 0, power: Number.NaN });
    expect(signals.shake).toBe(0.2);
    expect(signals.flash).toBe(0.1);

    emitStrike({ x: 0, y: 0, power: -5 });
    expect(signals.shake).toBe(0.2);
    expect(signals.flash).toBe(0.1);
  });

  it("reports paused status cleanly when muted via audioEngine", () => {
    const statusSpy = vi.fn();
    const audioEl = document.createElement("audio");
    audioEngine.attachElement(audioEl, statusSpy);

    audioEngine.setMuted(true);
    expect(audioEngine.isMuted()).toBe(true);
    expect(audioEngine.isPlaying()).toBe(false);
    expect(statusSpy).toHaveBeenCalledWith(false);

    audioEngine.dispose();
  });

  it("derives timeline units up to THE END BEGINS cleanly", () => {
    expect(SCROLL_VH_TOTAL).toBe(1200);
    expect(TIMELINE_UNITS).toBe(12);
  });
});
