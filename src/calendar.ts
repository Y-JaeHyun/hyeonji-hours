/** 2027년 월력요항의 공휴일과 대체공휴일. 임시공휴일이 정해지면 여기에 추가한다. */
const HOLIDAYS = new Set([
  '0101', '0206', '0207', '0208', '0209', '0301', '0501', '0503', '0505', '0513', '0606',
  '0717', '0719', '0815', '0816', '0914', '0915', '0916', '1003', '1004', '1009', '1011', '1225', '1227',
]);
/** 고를 수 있는 연휴. at은 연휴에 꼭 들어가야 하는 날이다. */
export const SEASONS = [
  { id: 'seollal', name: '설날', at: '0208' }, { id: 'samil', name: '삼일절', at: '0301' },
  { id: 'children', name: '어린이날', at: '0505' }, { id: 'buddha', name: '부처님오신날', at: '0513' },
  { id: 'jeheon', name: '제헌절', at: '0719' }, { id: 'gwangbok', name: '광복절', at: '0816' },
  { id: 'chuseok', name: '추석', at: '0915' }, { id: 'gaecheon', name: '개천절', at: '1004' },
  { id: 'hangeul', name: '한글날', at: '1011' }, { id: 'christmas', name: '성탄절', at: '1227' },
] as const;
export type Season = (typeof SEASONS)[number];
export const MAX_LEAVE = 5;

/** 날짜는 2027년 1월 1일을 0으로 센 번호. 한국 시간 자정의 UTC 시각은 kst(day, 0)이다. */
const DAY = 86400000, HOUR = 3600000, BASE = Date.UTC(2027, 0, 1), DAYS = 365;
const at = (d: number) => new Date(BASE + d * DAY);
export const kst = (d: number, hour: number) => BASE + d * DAY + (hour - 9) * HOUR;
export const dayOf = (mmdd: string) => (Date.UTC(2027, +mmdd.slice(0, 2) - 1, +mmdd.slice(2)) - BASE) / DAY;
const isOff = (d: number) => {
  const t = at(d), w = t.getUTCDay();
  if (w === 0 || w === 6) return true;
  const key = String(t.getUTCMonth() + 1).padStart(2, '0') + String(t.getUTCDate()).padStart(2, '0');
  return d === DAYS || (d >= 0 && d < DAYS && HOLIDAYS.has(key));
};
export const dayText = (d: number) => `${at(d).getUTCMonth() + 1}월 ${at(d).getUTCDate()}일(${'일월화수목금토'[at(d).getUTCDay()]})`;
export const shortDay = (d: number) => `${at(d).getUTCMonth() + 1}/${at(d).getUTCDate()}`;

export interface Break { start: number; end: number; leave: number[] }
/** 연휴를 포함하고 연차를 max일까지 쓰는 가장 긴 휴가. 길이가 같으면 연차가 적은 쪽, 그다음 이른 쪽. */
export function longest(season: Season, max: number): Break {
  const mid = dayOf(season.at);
  let top: Break | null = null;
  for (let start = mid - 16; start <= mid; start++) {
    const leave: number[] = [];
    for (let end = start; end <= mid + 16; end++) {
      if (!isOff(end) && leave.push(end) > max) break;
      if (end < mid) continue;
      const len = end - start, best = top ? top.end - top.start : -1;
      if (len > best || (len === best && leave.length < top!.leave.length)) top = { start, end, leave: [...leave] };
    }
  }
  return top!;
}
export const code = (d: number) => { const t = at(d); return String(t.getUTCMonth() + 1).padStart(2, '0') + String(t.getUTCDate()).padStart(2, '0'); };
export const iso = (d: number) => at(d).toISOString().slice(0, 10);
export const fromIso = (s: string) => Math.round((Date.parse(s) - BASE) / DAY);
export const weekday = (d: number) => `${'일월화수목금토'[at(d).getUTCDay()]}요일`;
/** 휴가가 끝난 뒤 출근하는 날 n개 */
export function workdays(end: number, n: number): number[] {
  const out: number[] = [];
  for (let d = end + 1; out.length < n; d++) if (!isOff(d)) out.push(d);
  return out;
}
