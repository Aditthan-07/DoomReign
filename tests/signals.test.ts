import { describe, expect, it, vi } from "vitest";
import { emitStrike, onStrike, signals } from "../lib/signals";
import { SCROLL_VH_TOTAL, TIMELINE_UNITS } from "../lib/constants";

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

  it("derives timeline units up to THE END BEGINS cleanly", () => {
    expect(SCROLL_VH_TOTAL).toBe(1200);
    expect(TIMELINE_UNITS).toBe(12);
  });
});
