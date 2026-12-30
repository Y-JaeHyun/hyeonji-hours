import { dayText } from './calendar.ts';
import { best, low, type Body, type Line } from './body.ts';
import { write, type Glyphs } from './ink.ts';
import { place, type Ask, type Take } from './ai.ts';
import { modelName, shortName } from './facts.ts';
import { EMPTY } from './notice.ts';
import type { Place } from './places.ts';
import { brief, clock, esc, hours, josa, office } from './text.ts';

export const NOTES: Record<number, string> = {
  9: '지난주 매출 3% 늘었음', 10: '주간회의 다음 주 일정 확정', 11: '거래처 회신 오늘까지', 12: '점심 김치찌개 2인분부터', 13: '신규 기획안 1차 검토',
  14: '예산 다시 계산해서 공유', 15: '시안은 B안으로 가기로', 16: '회의실 예약 6명', 17: '내일 할 일 세 가지 적기',
};
const ROOM = 540, TALL = 104, SIZE = 66;
const how = (d: number) => (d < 0.12 ? '또박또박' : d < 0.42 ? '글씨가 기울어요' : d < 0.72 ? '줄 중간에서 지렁이' : '거의 다 지렁이');
export const state = (l: Line) => how(l.droop);
export function inkSvg(text: string, l: Line, g: Glyphs): string {
  const i = write(text, g, l.droop, SIZE, ROOM - 20, l.hour);
  return `<svg viewBox="0 0 ${ROOM} ${TALL}" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><g transform="translate(6 70)"><path class="ink" d="${i.letters}"/>${i.worm ? `<path class="worm" pathLength="1" d="${i.worm}"/>` : ''}</g></svg>`;
}
export function rows(all: Line[], notes: Record<number, string>, g: Glyphs, pick: number): string {
  return all.map((l) => `<li><button type="button" class="line" data-hour="${l.hour}" aria-pressed="${l.hour === pick}" aria-label="${office(l.hour)} 회의 고르기. 몸은 ${clock(l.hour + l.shift)}, ${how(l.droop)}">
<span class="when"><b>${office(l.hour)}</b><i>몸은 ${brief(l.hour + l.shift)}</i></span>${inkSvg(notes[l.hour]!, l, g)}</button></li>`).join('');
}
/** GenRank.com 질문 원문 쪽 */
export const source = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
/** 노트 위쪽: 한 질문에 AI마다 답한 나라를, 그 AI가 먼저 적은 나라에 다녀온 손으로 받아 적는다. */
export function answers(ask: Ask, at: (p: Place) => Line, g: Glyphs, pick: string): string {
  if (!ask.takes.length) return `<li class="none">${EMPTY}</li>`;
  return ask.takes.map((t, n) => {
    const p = place(t.picks[0])!, l = at(p), names = t.picks.map((x) => place(x)!.name).join(', ');
    return `<li><button type="button" class="line" data-take="${n}" aria-pressed="${t.model === pick}" aria-label="${modelName(t.model)} 답 고르기: ${names}. ${p.name}에 다녀오면 몸은 ${clock(l.hour + l.shift)}, ${how(l.droop)}">
<span class="when"><b>${shortName(t.model)}</b><i>몸은 ${brief(l.hour + l.shift)}</i></span>${inkSvg(names, { ...l, hour: n + 9 }, g)}</button></li>`;
  }).join('');
}
/** 고른 AI 답의 원래 문장과 GenRank.com 링크 */
export const quote = (ask: Ask, t: Take | undefined) => t?.say
  ? `“${esc(t.say)}” <small>${modelName(t.model)}, <a href="${source(ask.slug)}">GenRank.com 질문 원문</a>, ${ask.week} 주</small>`
  : `<small><a href="${source(ask.slug)}">GenRank.com 질문 원문</a>, ${ask.week} 주</small>`;
export const headline = (p: Place, day: string, l: Line) => `${p.name} 다녀온 ${day} ${l.hour % 12 || 12}시,<br>내 몸은 <em>${clock(l.hour + l.shift)}</em>`;
export function advice(all: Line[], pick: number): { text: string; to: Line; same: boolean } {
  const to = best(all), now = all.find((l) => l.hour === pick)!;
  const same = to.hour === pick || now.kss - to.kss < 0.12 || now.droop < 0.12;
  const text = same ? `${office(pick)}면 ${to.hour === pick ? '그날 가장 또렷한 때예요' : '또박또박 쓸 수 있어요'}.` : `${office(pick)}는 ${how(now.droop).includes('지렁이') ? '지렁이' : '기운 글씨'}, ${office(to.hour)}${to.droop < 0.12 ? '면 또박또박 써요.' : '가 그나마 나아요.'}`;
  return { text, to, same };
}
export function recovery(p: Place, b: Body, day: number): string {
  if (Math.abs(b.diff) < 1.5) return `${josa(p.name, '은', '는')} 시차가 ${b.diff ? hours(Math.abs(b.diff)) : '없'}${b.diff ? '이라' : '어'} 다음 날 회의록이 평소와 거의 같아요.`;
  const l = clock(low(b, day)), early = b.adapted < 0;
  return `${p.name}에서 몸 시계가 ${hours(Math.abs(b.adapted))} 옮겨 갔어요. 서울로 돌아오는 데 ${Math.max(1, Math.round(b.days))}일쯤 걸려요. ${early ? `첫 출근날은 ${l} 전까지 센 햇빛을 피하고, 그 뒤에 밖에 나가세요.` : `첫 출근날은 해 질 무렵까지 밖에서 빛을 쬐고, 늦게까지 버티지는 마세요.`}`;
}
/** 저장하고 보내는 회의록 한 장. 글자를 모두 경로로 그려 글꼴이 없어도 같다. */
export function sheet(p: Place, day: number, all: Line[], notes: Record<number, string>, g: Glyphs, wide: boolean): string {
  const W = wide ? 1200 : 1080, H = wide ? 630 : 1350, use = wide ? all.filter((l) => [9, 10, 11, 13, 14, 16, 17].includes(l.hour)) : all;
  const top = wide ? 158 : 270, gapY = (H - top - (wide ? 34 : 130)) / use.length, left = wide ? 250 : 270, size = wide ? 62 : 84;
  const put = (t: string, x: number, y: number, s: number, fill: string, l?: Line) => {
    const i = write(t, g, l?.droop ?? 0, s, W - x - 40, l?.hour ?? 3);
    return `<g transform="translate(${x} ${y})" fill="${fill}"><path d="${i.letters}" stroke="${fill}" stroke-width="${s / 90}"/>${i.worm ? `<path d="${i.worm}" fill="none" stroke="${fill}" stroke-width="${s / 15}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`;
  };
  let out = `<rect width="${W}" height="${H}" fill="#fdfdfb"/>`;
  out += put(`${p.name} 다녀온 ${dayText(day)}`, wide ? 44 : 50, wide ? 98 : 120, wide ? 84 : 100, '#17223f');
  if (!wide) out += put('내 회의록은 이렇게 됩니다', 50, 215, 66, '#c8372d');
  use.forEach((l, n) => {
    const y = top + gapY * (n + 1) - gapY * 0.22;
    out += `<path d="M0 ${(y + 14).toFixed(1)}H${W}" stroke="#a9c6d6" stroke-width="2"/>`;
    out += put(office(l.hour), 44, y, size * 0.62, '#5a6478') + put(notes[l.hour]!, left + 24, y, size, '#1d3a9e', l);
  });
  out += `<path d="M${left} 0V${H}" stroke="#d9544a" stroke-width="3"/>`;
  if (!wide) out += put('지렁이 회의록 출처 GenRank.com', 50, H - 40, 48, '#5a6478');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${out}</svg>`;
}
/** 질문 쪽의 공유 그림: AI마다 답한 나라 */
export function askSheet(ask: Ask, at: (p: Place) => Line, g: Glyphs): string {
  const W = 1200, H = 630, top = 160, gapY = (H - top - 30) / Math.max(1, ask.takes.length), left = 300;
  const put = (t: string, x: number, y: number, s: number, fill: string, l?: Line, seed = 3) => {
    const i = write(t, g, l?.droop ?? 0, s, W - x - 40, seed);
    return `<g transform="translate(${x} ${y})" fill="${fill}"><path d="${i.letters}" stroke="${fill}" stroke-width="${s / 90}"/>${i.worm ? `<path d="${i.worm}" fill="none" stroke="${fill}" stroke-width="${s / 15}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fdfdfb"/>${put(ask.text, 44, 100, 82, '#17223f')}${ask.takes.map((t, n) => {
    const y = top + gapY * (n + 1) - gapY * 0.25;
    return `<path d="M0 ${(y + 16).toFixed(1)}H${W}" stroke="#a9c6d6" stroke-width="2"/>${put(shortName(t.model), 44, y, 44, '#5a6478')}${put(t.picks.map((x) => place(x)!.name).join(', '), left + 26, y, 66, '#1d3a9e', at(place(t.picks[0])!), n + 9)}`;
  }).join('')}<path d="M${left} 130V${H}" stroke="#d9544a" stroke-width="3"/></svg>`;
}
export { esc };
export interface Said { rank: number | null; count: number; jetlag: number; url: string }
export const said = (p: Place, x: Said, week: string) => x.count
  ? `<a href="${x.url}">GenRank.com ${x.rank ? `국가 ${x.rank}위` : '순위 밖'}</a>, AI 답 ${x.count}편이 ${josa(p.name, '을', '를')} 권했고 시차를 말한 답은 ${x.jetlag}편 (${week})`
  : `이번 측정에서 ${josa(p.name, '을', '를')} 권한 AI 답은 없었어요. <a href="${x.url}">GenRank.com 국가 지수</a> (${week})`;
