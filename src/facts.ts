import { gap } from './body.ts';
import { PLACES } from './places.ts';
import { plain, type Answer, type Rank } from './rank.ts';

export const FAR = 5;
/** 시차가 없거나 작다고 안심시키는 문장 */
const EASY = /시차[가는도]?\s*(거의\s*)?(없|적|작|크지|1시간|2시간)/;
export interface Facts { total: number; weeks: number; from: string; to: string; said: number; easy: number; far: number; farSaid: number; quotes: Answer[] }
/** AI 답에서 시차가 큰 나라를 권한 답과 시차를 말한 답을 센다. 시차는 측정 주의 값. */
export function facts(r: Rank): Facts {
  const all = r.answers ?? [], weeks = [...new Set(all.map((a) => a.week))].sort();
  const t = Date.parse(r.week), away = new Set(PLACES.filter((p) => Math.abs(gap(p, t)) >= FAR).map((p) => p.name));
  const far = all.filter((a) => a.names.some((n) => away.has(plain(n)))), said = all.filter((a) => a.jetlag);
  return {
    total: all.length, weeks: weeks.length, from: weeks[0] ?? r.week, to: weeks.at(-1) ?? r.week, said: said.length,
    easy: said.filter((a) => EASY.test(a.jetlag!)).length, far: far.length, farSaid: far.filter((a) => a.jetlag && !EASY.test(a.jetlag)).length, quotes: said,
  };
}
export const MODEL: Record<string, string> = {
  'openai/gpt-6-luna': 'ChatGPT', 'anthropic/claude-haiku-5.5': 'Claude', 'google/gemini-3.5-flash-lite': 'Gemini',
  'serpapi/google-ai-overview': '구글 AI 개요', 'serpapi/naver-ai-mode': '네이버 AI탭', 'serpapi/naver-ai-overview': '네이버 AI 브리핑',
};
/** 노트 여백에 들어가는 짧은 이름 */
export const shortName = (id: string) => modelName(id).replace('네이버 AI ', '네이버 ').replace('구글 AI ', '구글 ');
export const modelName = (id: string) => MODEL[id] ?? id.split('/').at(-1)!;
/** 한 나라를 권한 답: 몇 편이고, 그 답에서 시차를 말했는지, 그리고 보기로 보여 줄 문장 하나 */
export function about(r: Rank, name: string) {
  const list = (r.answers ?? []).filter((a) => a.names.some((n) => plain(n) === name));
  const pick = list.flatMap((a) => { const key = a.names.find((n) => plain(n) === name)!; const s = a.says[key]?.replace(/^[-\s\d.]+/, ''); return s && s.length > 24 && /[다요]\.?$/.test(s) ? [{ text: s, a }] : []; })
    .sort((x, y) => y.a.week.localeCompare(x.a.week) || Math.abs(x.text.length - 60) - Math.abs(y.text.length - 60))[0];
  return { count: list.length, jetlag: list.filter((a) => a.jetlag).length, quote: pick ?? null };
}
