import { writeFile } from 'node:fs/promises';
import { CATEGORY, plain, type Answer, type Question, type Rank } from '../src/rank.ts';

const KEY = process.env.GENRANK_API_KEY;
if (!KEY) throw new Error('GENRANK_API_KEY가 없습니다.');

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`https://www.genrank.com/api/v2${path}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}
interface Rankings { week_start: string; rankings: { id: string; slug: string; name: string; rank: number }[] }
interface Questions { questions: { slug: string; text: string; status: string }[] }
interface Results { week_start: string; responses: { model_id: string; status: string; response_text: string | null; entities: { slug: string; name: string; rank: number | null }[] }[] }
const WEEKS = 4;
/** 답 원문에서 낱말이 든 문장만 짧게 남긴다. 원문 전체는 저장하지 않는다. */
const sentence = (text: string, word: string) => {
  const s = text.replace(/[*#|_`>]+/g, ' ').replace(/\[[^\]]*\]\([^)]*\)/g, ' ').split(/(?<=[.!?。])\s+|\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).find((x) => x.includes(word));
  return s ? (s.length > 110 ? s.slice(0, 109) + '…' : s) : null;
};
const back = (week: string, n: number) => new Date(Date.parse(week) - n * 7 * 86400000).toISOString().slice(0, 10);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ranking = await get<Rankings>(`/categories/${CATEGORY}/rankings?language=ko&limit=100`);
const list = await get<Questions>(`/categories/${CATEGORY}/questions?language=ko`);
const questions: Question[] = [];
const answers: Answer[] = [];
for (const q of list.questions.filter((x) => x.status === 'active').slice(0, 10)) {
  let responses: Results['responses'] = [];
  for (let n = 0; n < WEEKS; n++) {
    await wait(2200); // 분당 30건 한도
    const week = back(ranking.week_start, n);
    const got = await get<Results>(`/questions/${encodeURIComponent(q.slug)}/results?language=ko&week=${week}`);
    if (n === 0) responses = got.responses;
    for (const r of got.responses) {
      if (r.status !== 'ok' || !r.response_text) continue;
      const text = r.response_text;
      answers.push({ q: q.slug, week, model: r.model_id, names: [...new Set(r.entities.map((e) => e.name))], jetlag: sentence(text, '시차'), flight: sentence(text, '비행시간') ?? sentence(text, '비행 시간'), says: Object.fromEntries(r.entities.flatMap((e) => { const x = sentence(text, plain(e.name)); return x ? [[e.name, x]] : []; })) });
    }
  }
  const ok = responses.filter((r) => r.status === 'ok');
  const picks = new Map<string, Question['picks'][number]>();
  for (const r of ok) for (const e of r.entities) {
    const x = picks.get(e.name) ?? { name: e.name, models: [], best: 99 };
    if (!x.models.includes(r.model_id)) x.models.push(r.model_id);
    x.best = Math.min(x.best, e.rank ?? 99);
    picks.set(e.name, x);
  }
  questions.push({ slug: q.slug, text: q.text, models: ok.length, picks: [...picks.values()].sort((a, b) => b.models.length - a.models.length || a.best - b.best) });
}
// 비어 있는 자료로 지난주 자료를 덮어쓰지 않는다.
if (!ranking.rankings.length || !questions.some((q) => q.picks.length)) throw new Error('받은 순위가 비어 있습니다.');
const out: Rank = { week: ranking.week_start, category: CATEGORY, rankings: ranking.rankings.map(({ id, slug, name, rank }) => ({ id, slug, name, rank })), questions, answers };
await writeFile(new URL('../data/genrank.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`${out.week}: 나라 ${out.rankings.length}곳, 질문 ${questions.length}개, 답 ${answers.length}편, 시차를 말한 답 ${answers.filter((a) => a.jetlag).length}편`);
