export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function josa(word: string, closed: string, open: string): string {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  const end = c >= 0 && c < 11172 ? c % 28 : 0;
  return word + (end && !(closed === '으로' && end === 8) ? closed : open);
}
const mod = (h: number) => ((h % 24) + 24) % 24;
const PART = [[1, '밤'], [6, '새벽'], [12, '아침'], [18, '낮'], [21, '저녁'], [25, '밤']] as const;
/** 10.5 → 아침 10시 30분. 30분 단위로 적는다. */
export function clock(hour: number): string {
  const half = mod(Math.round(hour * 2) / 2), h = Math.floor(half);
  const part = PART.find(([end]) => half < end)![1];
  return `${half === 0 ? '밤 12시' : half === 12 ? '낮 12시' : `${part} ${h % 12 || 12}시`}${half % 1 ? ' 30분' : ''}`;
}
/** 회의 시각처럼 짧게: 오전 10시 */
export const office = (h: number) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시`;
export const hours = (h: number) => { const v = Math.round(h * 2) / 2; return `${Math.floor(v)}시간${v % 1 ? ' 30분' : ''}`; };
/** 좁은 칸에 적는 시각: 새벽 2:30 */
export const brief = (h: number) => clock(h).replace(/(\d+)시 30분/, '$1:30');
