/** 손글씨 글꼴의 윤곽을 졸린 만큼 무너뜨려 SVG 경로로 만든다. 글꼴 좌표는 한 글자 높이가 GRID, 아래가 +. */
export type Glyphs = Record<string, [advance: number, path: string]>;
export const GRID = 250;
/** 글자가 든 묶음 파일 번호. 한글은 첫소리 19묶음, 나머지는 x. */
export const bundle = (c: string) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? String(Math.floor(n / 588)) : 'x'; };
export const needs = (text: string, g: Glyphs) => [...text].filter((c) => c !== ' ' && !g[c]);

function noise(seed: number) {
  let x = seed | 0;
  return () => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
}
export interface Ink { letters: string; worm: string; width: number }
/** size는 글자 크기, room은 줄 너비. droop 0이면 또박또박, 1이면 첫 글자부터 지렁이. */
export function write(text: string, g: Glyphs, droop: number, size: number, room: number, seed = 7): Ink {
  const rnd = noise(seed * 7919 + text.length), k = size / GRID;
  const chars = [...text], plain = chars.reduce((a, c) => a + (g[c]?.[0] ?? 75), 0) * k;
  const fit = Math.min(1, room / plain);
  // 졸음이 깊으면 줄 중간에서 글씨가 끊기고 펜이 미끄러진다.
  const cut = droop < 0.42 ? 1 : Math.max(0.14, 1 - (droop - 0.42) * 1.45);
  const whole = plain * fit, slope = droop ** 1.6 * size * 0.5, end = whole * cut;
  let x = 0, letters = '';
  const wave = rnd() * 6;
  const base = (at: number) => { const u = Math.min(1, at / whole); return slope * u ** 1.5 + droop * size * 0.06 * Math.sin(at / 19 + wave); };
  for (const c of chars) {
    const [adv, d] = g[c] ?? [75, ''];
    if (x >= end && droop >= 0.42) break;
    const u = x / Math.max(1, end), weak = droop * u ** 1.6;
    const turn = (rnd() - 0.42) * droop * 0.55, tall = 1 - weak * 0.62, wide = 1 + weak * 0.35;
    const cos = Math.cos(turn), sin = Math.sin(turn), dy = base(x) + (rnd() - 0.5) * droop * size * 0.12;
    letters += d.replace(/(-?\d+) (-?\d+)/g, (_, a: string, b: string) => {
      const px = +a * k * fit * wide, py = +b * k * fit * tall + weak * size * 0.07 * Math.sin(+a / 22 + wave);
      return `${(x + px * cos - py * sin).toFixed(1)} ${(px * sin + py * cos + dy).toFixed(1)}`;
    });
    x += adv * k * fit * (1 - weak * 0.12);
  }
  let worm = '';
  if (cut < 1) {
    // 지렁이: 획이 뭉개진 물결로 시작해 띄엄띄엄 늘어지다가, 졸음이 깊으면 줄 아래로 떨어진다.
    const len = Math.min(room - x, Math.max(size * 1.4, whole * (1 - cut) * (0.8 + rnd() * 0.35))), x0 = x, y0 = base(x) - size * 0.12;
    const f = (v: number) => v.toFixed(1);
    const run = (at: number) => y0 + slope * 0.6 * ((at - x0) / whole) ** 1.4;
    worm = `M${f(x0)} ${f(y0)}`;
    let at = x0, up = true;
    while (at < x0 + len) {
      const u = (at - x0) / len, step = size * (0.09 + u * 0.26 + rnd() * 0.13), amp = size * (0.34 * (1 - u) ** 1.7 + 0.02) * (0.35 + rnd() * 0.95);
      const next = Math.min(x0 + len, at + step), lean = up ? size * 0.09 * (1 - u) : 0;
      worm += `C${f(at + step * 0.2 + lean)} ${f(run(at) + (up ? -amp : amp))} ${f(at + step * 0.8 + lean)} ${f(run(next) + (up ? -amp : amp))} ${f(next)} ${f(run(next))}`;
      at = next; up = !up;
    }
    if (droop > 0.7) { const drop = size * (droop - 0.3); worm += `c${f(size * 0.22)} ${f(size * 0.03)} ${f(size * 0.3)} ${f(drop * 0.4)} ${f(size * 0.2)} ${f(drop)}`; }
    x += len;
  }
  return { letters, worm, width: x };
}
