import { body, lines, type Trip } from './body.ts';
import { PLACES, type Place } from './places.ts';
import { plain, type Answer, type Rank } from './rank.ts';

/** GenRank.com 답 한 편을 화면에 쓸 만큼 줄인 것. 첫 나라가 "이 AI 말을 들으면 가는 나라"다. */
export interface Take { model: string; picks: string[]; say: string }
export interface Ask { slug: string; text: string; week: string; takes: Take[] }
export const place = (slug: string | null | undefined): Place | undefined => PLACES.find((p) => p.slug === slug);
/** 답에 나온 이름 가운데 나라만, 답에 적힌 차례대로. "유럽"이나 앱 이름은 뺀다. */
export const countries = (a: Answer): Place[] => a.names.flatMap((n) => PLACES.find((p) => p.name === plain(n)) ?? []);
const ORDER = ['openai/', 'anthropic/', 'google/', 'serpapi/google', 'serpapi/naver-ai-mode', 'serpapi/naver-ai-overview'];
const order = (id: string) => { const n = ORDER.findIndex((x) => id.startsWith(x)); return n < 0 ? 99 : n; };
/** 질문마다 가장 새 측정 주에 AI들이 답한 나라 */
export function asks(r: Rank): Ask[] {
  return r.questions.map((q) => ({
    slug: q.slug, text: q.text, week: r.week,
    takes: (r.answers ?? []).filter((a) => a.q === q.slug && a.week === r.week).sort((a, b) => order(a.model) - order(b.model)).flatMap((a) => {
      const picks = countries(a), key = a.names.find((n) => plain(n) === picks[0]?.name);
      return picks.length ? [{ model: a.model, picks: picks.slice(0, 3).map((p) => p.slug), say: (key && a.says[key]?.replace(/^[-\s\d.]+/, '').replace(/\s+([:,.]|(?:를|을|가|이|입니다)(?= ))/g, '$1')) || '' }] : [];
    }),
  }));
}
/** 줄 중간에서 글씨가 끊기기 시작하는 정도 */
export const WORM = 0.42;
export interface Score { key: string; total: number; worm: number }
/** AI마다 또는 질문마다, 먼저 적은 나라에 다녀온 첫 출근날 그 시각에 글씨가 끊기는 답이 몇 편인지 */
export function scores(r: Rank, when: Omit<Trip, 'place'>, day: number, hour: number, by: 'model' | 'q'): Score[] {
  const bad = new Map(PLACES.map((p) => [p.slug, lines(body({ place: p, ...when }), day, 5).find((l) => l.hour === hour)!.droop >= WORM]));
  const sum = new Map<string, Score>();
  for (const a of r.answers ?? []) {
    const p = countries(a)[0];
    if (!p) continue;
    const x = sum.get(a[by]) ?? { key: a[by], total: 0, worm: 0 };
    x.total++; if (bad.get(p.slug)) x.worm++;
    sum.set(a[by], x);
  }
  return [...sum.values()].sort((a, b) => b.worm / b.total - a.worm / a.total || order(a.key) - order(b.key));
}
