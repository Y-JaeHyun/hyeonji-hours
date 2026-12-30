import { dayText, kst, shortDay, type Break } from './calendar.ts';
import type { Place } from './places.ts';
import type { Question } from './rank.ts';
import type { Kind, Trip } from './trip.ts';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const hm = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`; };
export const gap = (h: number) => (h === 0 ? '시차 없음' : `한국보다 ${hm(Math.abs(h))} ${h > 0 ? '빠름' : '늦음'}`);
export const breakText = (b: Break) => `${dayText(b.start)}부터 ${dayText(b.end)}까지 ${b.end - b.start + 1}일`;
const NAME: Record<Kind, string> = { air: '비행', port: '공항', awake: '현지에서 깨어 있음', asleep: '현지에서 잠' };

/** 휴가 전체를 한 줄로 그린다. 눈금은 한국 시간 자정. */
export function strip(t: Trip, b: Break, from: number, to: number): string {
  const x = (v: number) => (((v - from) / (to - from)) * 1000).toFixed(1);
  const w = (a: number, z: number) => (((z - a) / (to - from)) * 1000).toFixed(1);
  let ticks = '';
  for (let d = b.start; d <= b.end; d++) ticks += `<line x1="${x(kst(d, 0))}" x2="${x(kst(d, 0))}" y1="0" y2="40"/>`;
  const label = t.awake ? `비행 ${hm(t.flight.out + t.flight.back)}, 현지에서 깨어 있는 시간 ${t.awake}시간` : '이 일정으로는 현지에 머물 시간이 없음';
  return `<svg class="strip" viewBox="0 0 1000 40" preserveAspectRatio="none" role="img" aria-label="${label}">${t.spans
    .map((s) => `<rect class="${s.kind}" x="${x(s.from)}" width="${w(s.from, s.to)}" height="40"><title>${NAME[s.kind]} ${hm((s.to - s.from) / 3600000)}</title></rect>`)
    .join('')}<g class="ticks">${ticks}</g></svg>`;
}
export const axis = (b: Break, from: number, to: number) => {
  const n = b.end - b.start + 1, every = n > 7 ? 2 : 1;
  let out = '';
  for (let d = b.start; d <= b.end; d += every) out += `<span style="left:${(((kst(d, 0) - from) / (to - from)) * 100).toFixed(2)}%">${shortDay(d)}</span>`;
  return `<div class="axis" aria-hidden="true">${out}</div>`;
};

export interface Row { place: Place; trip: Trip; said: number }
/** 고른 질문에서 AI가 가장 많이 말한 나라와, 같은 질문의 답 가운데 현지 시간이 가장 긴 나라를 견준다. */
export function finding(rows: Row[], q: Question | null): string {
  const open = rows.filter((r) => r.trip.awake > 0);
  if (!open.length) return '이 휴가로는 어느 나라에 가도 깨어 있을 시간이 없어요. 연차를 하루 더 넣어 보세요.';
  const long = open.reduce((a, r) => (r.trip.awake > a.trip.awake ? r : a));
  if (q) {
    const first = rows.reduce((a, r) => (r.said > a.said ? r : a));
    const who = first.said === q.models ? `AI ${q.models}곳이 모두` : `AI ${q.models}곳 중 ${first.said}곳이`;
    if (first.trip.awake === 0) return `${who} ${first.place.name}${josa(first.place.name, '을', '를')} 말했지만, 이 휴가로는 도착하자마자 돌아와야 해요.`;
    if (long.trip.awake > first.trip.awake) return `${who} 말한 ${first.place.name}에서는 ${first.trip.awake}시간, ${long.said}곳만 말한 ${long.place.name}에서는 ${long.trip.awake}시간을 깨어서 보내요.`;
    return `${who} 말한 ${first.place.name}${josa(first.place.name, '이', '가')} 현지 시간도 ${first.trip.awake}시간으로 가장 길어요.`;
  }
  const far = open.reduce((a, r) => (r.trip.flight.out + r.trip.flight.back > a.trip.flight.out + a.trip.flight.back ? r : a));
  return `${long.place.name}에 가면 ${long.trip.awake}시간, 가장 멀리 ${far.place.name}에 가면 ${far.trip.awake}시간을 깨어서 보내요.`;
}
export function josa(word: string, closed: string, open: string): string {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 ? closed : open;
}
