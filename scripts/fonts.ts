import { readFile } from 'node:fs/promises';
import opentype from 'opentype.js';
import subset from 'subset-font';
import { GRID, type Glyphs } from '../src/ink.ts';

const file = (n: string) => new URL(`../assets/${n}`, import.meta.url);
const buf = await readFile(file('NanumPenScript-Regular.ttf'));
const pen = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
const r = Math.round;
/** 손글씨 글꼴에서 글자 윤곽을 꺼내 GRID 단위 경로로 바꾼다. */
export function outline(chars: Iterable<string>): Glyphs {
  const out: Glyphs = {}, k = GRID / pen.unitsPerEm;
  for (const c of new Set(chars)) {
    if (c === ' ') continue;
    const g = pen.charToGlyph(c);
    if (!g.index) continue;
    let d = '';
    for (const m of g.getPath(0, 0, GRID).commands) {
      if (m.type === 'Z') d += 'Z';
      else if (m.type === 'Q') d += `Q${r(m.x1)} ${r(m.y1)} ${r(m.x)} ${r(m.y)}`;
      else if (m.type === 'C') d += `C${r(m.x1)} ${r(m.y1)} ${r(m.x2)} ${r(m.y2)} ${r(m.x)} ${r(m.y)}`;
      else d += `${m.type}${r(m.x)} ${r(m.y)}`;
    }
    out[c] = [r((g.advanceWidth ?? pen.unitsPerEm * 0.3) * k), d];
  }
  return out;
}
/** KS X 1001 한글 2,350자와 자주 쓰는 기호 */
export function common(): string {
  const d = new TextDecoder('euc-kr');
  let s = '';
  for (let a = 0xb0; a <= 0xc8; a++) for (let b = 0xa1; b <= 0xfe; b++) s += d.decode(new Uint8Array([a, b]));
  for (let c = 33; c < 127; c++) s += String.fromCharCode(c);
  return s;
}
export async function face(weight: 'Regular' | 'Bold', text: string): Promise<string> {
  const b = await subset(await readFile(file(`GothicA1-${weight}.ttf`)), text, { targetFormat: 'woff2' });
  return `@font-face{font-family:"Gothic A1";font-weight:${weight === 'Bold' ? 700 : 400};font-display:swap;src:url(data:font/woff2;base64,${b.toString('base64')}) format("woff2")}`;
}
