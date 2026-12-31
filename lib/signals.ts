/**
 * Per-frame mutable signal bus read by useFrame and useRaf loops.
 */
export interface Signals {
  time: number;
  mx: number;
  my: number;
  mtx: number;
  mty: number;
  shake: number;
  flash: number;
  energy: number;
  portal: number;
  dolly: number;
  reveal: number;
  collapse: number;
  scroll: number;
  marvelT: number;
  heroT: number;
  marvelOp: number;
  heroOp: number;
  voidOp: number;
  header: number;
  strikeSeq: number;
  lastStrike: number;
}

export const signals: Signals = {
  time: 0,
  mx: 0,
  my: 0,
  mtx: 0,
  mty: 0,
  shake: 0,
  flash: 0,
  energy: 0,
  portal: 0,
  dolly: 0,
  reveal: 0,
  collapse: 0,
  scroll: 0,
  marvelT: 0,
  heroT: 0,
  marvelOp: 0,
  heroOp: 0,
  voidOp: 1,
  header: 0,
  strikeSeq: 0,
  lastStrike: -999,
};

export type StrikeDetail = {
  x: number;
  y: number;
  power: number;
  mega?: boolean;
};

export const bus =
  typeof EventTarget !== "undefined" ? new EventTarget() : null;

export function emitStrike(detail: StrikeDetail): void {
  const safePower = Number.isFinite(detail.power)
    ? Math.max(0, Math.min(2, detail.power))
    : 0;
  signals.strikeSeq += 1;
  signals.lastStrike = signals.time;
  signals.shake = Math.min(1.4, Math.max(0, signals.shake + safePower * (detail.mega ? 1.4 : 0.7)));
  signals.flash = Math.min(0.95, Math.max(0, signals.flash + safePower * (detail.mega ? 0.9 : 0.32)));
  bus?.dispatchEvent(
    new CustomEvent<StrikeDetail>("strike", {
      detail: { ...detail, power: safePower },
    }),
  );
}

export function onStrike(fn: (d: StrikeDetail) => void): () => void {
  if (!bus) return () => {};
  const handler = (e: Event) => fn((e as CustomEvent<StrikeDetail>).detail);
  bus.addEventListener("strike", handler);
  return () => bus.removeEventListener("strike", handler);
}

export function onCue(name: string, fn: (detail: unknown) => void): () => void {
  if (!bus) return () => {};
  const handler = (e: Event) => fn((e as CustomEvent).detail);
  bus.addEventListener(name, handler);
  return () => bus.removeEventListener(name, handler);
}
