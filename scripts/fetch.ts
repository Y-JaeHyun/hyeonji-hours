import { writeFile } from 'node:fs/promises';
import { CATEGORY, type Question, type Rank } from '../src/rank.ts';

const KEY = process.env.GENRANK_API_KEY;
if (!KEY) throw new Error('GENRANK_API_KEY가 없습니다.');

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`https://www.genrank.com/api/v2${path}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}
interface Rankings { week_start: string; rankings: { id: string; name: string; rank: number }[] }
interface Questions { questions: { slug: string; text: string; status: string }[] }
interface Results { responses: { model_id: string; status: string; entities: { name: string; rank: number | null }[] }[] }

const ranking = await get<Rankings>(`/categories/${CATEGORY}/rankings?language=ko&limit=100`);
const list = await get<Questions>(`/categories/${CATEGORY}/questions?language=ko`);
const questions: Question[] = [];
for (const q of list.questions.filter((x) => x.status === 'active').slice(0, 10)) {
  const { responses } = await get<Results>(`/questions/${encodeURIComponent(q.slug)}/results?language=ko`);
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
const out: Rank = { week: ranking.week_start, category: CATEGORY, rankings: ranking.rankings.map(({ id, name, rank }) => ({ id, name, rank })), questions };
await writeFile(new URL('../data/genrank.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`${out.week}: 나라 ${out.rankings.length}곳, 질문 ${questions.length}개`);
