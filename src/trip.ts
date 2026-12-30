import { dayOf, kst, type Break } from './calendar.ts';
import type { Place } from './places.ts';

const ICN = { lat: 37.47, lon: 126.45 }, HOUR = 3600000, STEP = HOUR / 4;
/** 계산에 쓰는 가정. 화면의 "어떻게 셌나"와 같은 값이어야 한다. */
export const RULE = { evening: 21.5, morning: 9, home: 22, arrive: 1.5, leave: 3, wake: 8, sleep: 23, stop: 3.5 } as const;

const rad = (x: number) => (x * Math.PI) / 180;
export function distance(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export interface Flight { out: number; back: number }
/** 거리로 어림한 비행시간(시간). 편서풍 때문에 서쪽으로 갈 때 더 오래 걸린다. */
const SUMMER = [dayOf('0328'), dayOf('1030')] as const;
export const stops = (place: Place, day: number) => !!place.stop || (!!place.summer && (day < SUMMER[0] || day > SUMMER[1]));
export function estimate(place: Place, day: number): Flight {
  const km = distance(ICN, place);
  const base = (km / (km < 5000 ? 800 : 860) + 0.8) * (place.detour ?? 1);
  const east = ((place.lon - ICN.lon + 540) % 360) - 180;
  const wind = 0.07 * Math.max(-1, Math.min(1, east / 60));
  const round = (h: number) => Math.round((h + (stops(place, day) ? RULE.stop : 0)) * 6) / 6;
  return { out: round(base * (1 - wind)), back: round(base * (1 + wind)) };
}

const clocks = new Map<string, Intl.DateTimeFormat>();
/** 그 시각 현지 시차(시간). 서머타임을 따른다. */
export function offset(tz: string, t: number): number {
  let f = clocks.get(tz);
  if (!f) clocks.set(tz, (f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })));
  const v = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value]));
  return (Date.UTC(v.year!, v.month! - 1, v.day!, v.hour!, v.minute!) - Math.floor(t / 60000) * 60000) / HOUR;
}

export type Kind = 'air' | 'port' | 'awake' | 'asleep';
export interface Span { kind: Kind; from: number; to: number }
export interface Trip { from: number; to: number; awake: number; spans: Span[]; flight: Flight; diff: number }
export interface Options { evening: boolean; rest: boolean; flight?: Flight }

/** 휴가 한 번을 비행, 공항, 깨어 있는 현지, 자는 현지로 나눈다. */
export function plan(b: Break, place: Place, o: Options): Trip {
  const flight = o.flight ?? estimate(place, b.start);
  const from = o.evening ? kst(b.start - 1, RULE.evening) : kst(b.start, RULE.morning);
  const to = kst(o.rest ? b.end - 1 : b.end, RULE.home);
  const land = from + flight.out * HOUR, takeoff = to - flight.back * HOUR;
  const free = land + RULE.arrive * HOUR, last = takeoff - RULE.leave * HOUR;
  const spans: Span[] = [];
  const push = (kind: Kind, s: number, e: number) => {
    const p = spans.at(-1);
    if (e <= s) return;
    if (p?.kind === kind) p.to = e;
    else spans.push({ kind, from: s, to: e });
  };
  const diff = offset(place.tz, Math.max(free, from)) - 9;
  if (last <= free) return { from, to, awake: 0, spans: [{ kind: 'air', from, to: Math.max(from, to) }], flight, diff };
  push('air', from, land);
  push('port', land, free);
  let awake = 0, off = 0, checked = -Infinity;
  for (let t = free; t < last; t += STEP) {
    if (t - checked >= HOUR) { off = offset(place.tz, t); checked = t; }
    const h = ((t / HOUR + off) % 24 + 24) % 24, e = Math.min(t + STEP, last);
    const up = h >= RULE.wake && h < RULE.sleep;
    if (up) awake += (e - t) / HOUR;
    push(up ? 'awake' : 'asleep', t, e);
  }
  push('port', last, takeoff);
  push('air', takeoff, to);
  return { from, to, awake: Math.round(awake), spans, flight, diff };
}
