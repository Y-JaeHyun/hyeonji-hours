import { kst } from './calendar.ts';
import type { Place } from './places.ts';

const HOUR = 3600000, DAY = 24;
/** 몸 시계가 하루에 옮겨 가는 폭(시간). 서쪽으로 가면 92분씩 늦어지고 동쪽으로 가면 57분씩 당겨진다.
 *  Eastman & Burgess (2009), https://pmc.ncbi.nlm.nih.gov/articles/PMC2829880 */
export const RATE = { later: 92 / 60, earlier: 57 / 60 } as const;
/** 돌아오는 비행기는 휴가 마지막 날 밤 10시에 닿는다고 본다. */
export const LAND = 22;
export const DESK = [9, 10, 11, 12, 13, 14, 15, 16, 17] as const;

const clocks = new Map<string, Intl.DateTimeFormat>();
/** 그 시각 UTC와의 차이(시간). 서머타임을 따른다. */
export function offset(tz: string, t: number): number {
  let f = clocks.get(tz);
  if (!f) clocks.set(tz, (f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })));
  const v = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value]));
  return (Date.UTC(v.year!, v.month! - 1, v.day!, v.hour!, v.minute!) - Math.floor(t / 60000) * 60000) / HOUR;
}
/** 서울과의 시차를 -12~12시간으로. 유럽 겨울 -8, 로스앤젤레스 겨울 +7. */
export const gap = (place: Place, t: number) => { const d = offset(place.tz, t) - 9; return d > 12 ? d - DAY : d <= -12 ? d + DAY : d; };

/** 남은 어긋남을 없애는 두 방향 가운데 먼저 끝나는 쪽. 날수와 부호를 준다. */
function route(need: number): { days: number; step: number } {
  const n = ((need % DAY) + DAY) % DAY;
  if (n < 1e-9) return { days: 0, step: 0 };
  const forward = n / RATE.earlier, backward = (DAY - n) / RATE.later;
  return forward <= backward ? { days: forward, step: RATE.earlier } : { days: backward, step: -RATE.later };
}
export interface Trip { place: Place; start: number; end: number }
export interface Body { diff: number; adapted: number; days: number; at(t: number): number }
/** 여행 동안 몸 시계가 현지로 옮겨 간 만큼, 돌아온 뒤 다시 서울로 옮겨 온다. at(t)는 서울 시계보다 몸 시계가 앞선 시간. */
export function body(trip: Trip): Body {
  const away = kst(trip.start, 12), land = kst(trip.end, LAND);
  const diff = gap(trip.place, (away + land) / 2);
  const out = route(diff), stay = Math.max(0, (land - away) / HOUR / DAY);
  const adapted = out.step * Math.min(out.days, stay);
  const home = route(-adapted);
  const at = (t: number) => {
    const p = adapted + home.step * Math.min(home.days, Math.max(0, (t - land) / HOUR / DAY));
    const q = ((p % DAY) + DAY) % DAY;
    return q > 12 ? q - DAY : q;
  };
  return { diff, adapted, days: home.days, at };
}

/** 세 과정 모형의 졸음(KSS 1~9). 상수는 FIPS 패키지의 기본값(Ingre 외 2014).
 *  https://pmc.ncbi.nlm.nih.gov/articles/PMC4203690 */
const WAKE = 7, UP = 17;
export function kss(hour: number, shift: number, sleep: number): number {
  const g = Math.log((14.3 - 14) / (14.3 - 7.96)) / 8, slope = g * (12.2 - 14.3);
  const tired = 2.4 + (14 - 2.4) * Math.exp(-0.0353 * UP);
  const turn = (12.2 - tired) / slope;
  const rested = sleep <= turn ? tired + sleep * slope : 14.3 - 2.1 * Math.exp(g * (sleep - turn));
  const s = 2.4 + (rested - 2.4) * Math.exp(-0.0353 * Math.max(0, hour - WAKE));
  const tod = hour + shift;
  const c = 2.5 * Math.cos((Math.PI / 12) * (tod - 16.8)), u = -0.5 + 0.5 * Math.cos((Math.PI / 6) * (tod - 19.8));
  return 10.6 - 0.6 * (s + c + u);
}
/** 회의록 한 줄. droop은 글씨가 무너지는 정도 0~1. */
export interface Line { hour: number; shift: number; kss: number; droop: number }
const LEGIBLE = 4.3, GONE = 5.75;
export function lines(b: Body, day: number, sleep: number): Line[] {
  return DESK.map((hour) => {
    const shift = b.at(kst(day, hour)), k = kss(hour, shift, sleep);
    return { hour, shift, kss: k, droop: Math.max(0, Math.min(1, (k - LEGIBLE) / (GONE - LEGIBLE))) };
  });
}
/** 점심시간을 뺀 가장 덜 졸린 시각. 거의 같으면 이른 쪽. */
export const best = (all: Line[]) => all.filter((l) => l.hour !== 12).reduce((a, l) => (l.kss < a.kss - 0.05 ? l : a));
/** 몸 시계로 새벽 5시 무렵(체온이 가장 낮은 때)이 서울 몇 시인지. 이보다 앞선 빛은 몸을 늦추고 뒤의 빛은 당긴다. */
export const low = (b: Body, day: number) => (((5 - b.at(kst(day, 12))) % DAY) + DAY) % DAY;
