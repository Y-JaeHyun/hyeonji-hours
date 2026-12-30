import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asks, countries, scores } from '../src/ai.ts';
import { RATE, best, body, gap, kss, lines, low } from '../src/body.ts';
import { SEASONS, code, dayOf, kst, longest, workdays } from '../src/calendar.ts';
import { facts } from '../src/facts.ts';
import { ics } from '../src/ics.ts';
import { bundle, write, type Glyphs } from '../src/ink.ts';
import { EMPTY } from '../src/notice.ts';
import { PLACES } from '../src/places.ts';
import { plain, type Rank } from '../src/rank.ts';
import { answers } from '../src/view.ts';
import { brief, clock, josa, office } from '../src/text.ts';

const place = (slug: string) => PLACES.find((p) => p.slug === slug)!;
const nine = longest(SEASONS[0], 3), first = workdays(nine.end, 1)[0]!;

test('설날에 연차 사흘이면 2/6~14, 첫 출근은 2/15', () => assert.deepEqual([nine.start, nine.end, first], [dayOf('0206'), dayOf('0214'), dayOf('0215')]));
test('출근일은 공휴일을 건너뛴다', () => assert.deepEqual(workdays(dayOf('0912'), 2).map(code), ['0913', '0917']));
test('시차는 서머타임을 따르고 가까운 쪽으로 센다', () => {
  assert.equal(gap(place('italy'), Date.UTC(2027, 1, 10)), -8);
  assert.equal(gap(place('italy'), Date.UTC(2027, 6, 10)), -7);
  assert.equal(gap(place('usa'), Date.UTC(2027, 1, 10)), 7);
});
test('이탈리아 9일이면 8시간을 다 옮기고, 돌아와 하루 57분씩 당겨진다', () => {
  const b = body({ place: place('italy'), ...nine });
  assert.equal(b.adapted, -8);
  const h = (d: number, t: number) => b.at(kst(nine.end + d, t));
  assert.ok(Math.abs(h(1, 22) - (-8 + RATE.earlier)) < 1e-9);
  assert.equal(h(12, 9), 0);
});
test('짧게 다녀오면 덜 옮겨 간다', () => {
  const b = body({ place: place('italy'), ...longest(SEASONS[0], 0) });
  assert.ok(b.adapted > -8 && b.adapted < -4);
});
test('일본은 몸 시계가 그대로다', () => assert.equal(body({ place: place('japan'), ...nine }).at(kst(first, 10)), 0));
test('졸음은 1~9점 안이고, 평소 낮에는 글씨가 무너지지 않는다', () => {
  for (const p of PLACES) for (const z of [3, 5, 7]) for (const l of lines(body({ place: p, ...nine }), first, z)) assert.ok(l.kss >= 1 && l.kss <= 9 && l.droop >= 0 && l.droop <= 1);
  assert.ok(lines(body({ place: place('japan'), ...nine }), first, 5).every((l) => l.droop === 0));
  assert.ok(kss(10, 0, 3) > kss(10, 0, 7));
});
test('가장 덜 졸린 시간은 점심이 아니다', () => { for (const p of PLACES) assert.notEqual(best(lines(body({ place: p, ...nine }), first, 5)).hour, 12); });
test('몸이 새벽 5시인 때를 서울 시각으로', () => { const b = body({ place: place('italy'), ...nine }); assert.ok(Math.abs(low(b, first) + b.at(kst(first, 12)) - 5) < 1e-9); });
test('글씨는 졸릴수록 끊기고 줄 밖으로 나가지 않는다', () => {
  const g: Glyphs = Object.fromEntries([...'주간회의다음일정확'].map((c) => [c, [100, 'M0 0L50 -100Z'] as [number, string]]));
  assert.equal(write('주간회의', g, 0, 60, 500).worm, '');
  const w = write('주간회의 다음 주 일정 확정', g, 1, 60, 500);
  assert.ok(w.worm && w.width <= 501 && !/NaN/.test(w.letters + w.worm));
});
test('시각을 말로 적는다', () => {
  assert.deepEqual([clock(2.4), clock(0), clock(12), clock(23.9), clock(-3), office(17), brief(2.5)], ['새벽 2시 30분', '밤 12시', '낮 12시', '밤 12시', '밤 9시', '오후 5시', '새벽 2:30']);
  assert.deepEqual([josa('일본', '을', '를'), josa('페루', '을', '를'), josa('오전 9시', '으로', '로')], ['일본을', '페루를', '오전 9시로']);
  assert.deepEqual([bundle('가'), bundle('힣'), bundle('A')], ['0', '18', 'x']);
});
test('시차를 말한 답을 센다', () => {
  const a = (names: string[], jetlag: string | null) => ({ q: 'q', week: '2026-12-27', model: 'm', names, jetlag, flight: null, says: {} });
  const f = facts({ week: '2026-12-27', category: '', rankings: [], questions: [], answers: [a(['일본'], '시차가 없어요.'), a(['이탈리아'], null), a(['스페인', '일본'], '시차가 8시간이라 힘들어요.')] });
  assert.deepEqual([f.total, f.said, f.easy, f.far, f.farSaid], [3, 2, 1, 2, 1]);
});
test('저장한 자료에서 시차를 말한 문장은 모두 시차라는 말이 있다', () => {
  const r: Rank = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8'));
  assert.ok(facts(r).total > 0 && facts(r).quotes.every((x) => x.jetlag!.includes('시차')));
  assert.equal(plain('조지아 (국가)'), '조지아');
});
test('질문마다 여섯 AI의 답을 나라로 옮기고, 나라가 아닌 이름은 뺀다', () => {
  const r: Rank = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8')), all = asks(r);
  assert.equal(all.length, r.questions.length);
  for (const a of all) for (const t of a.takes) assert.ok(t.picks.length && t.picks.every((x) => PLACES.some((p) => p.slug === x)));
  const x = { q: 'q', week: 'w', model: 'm', names: ['유럽', '조지아 (국가)'], jetlag: null, flight: null, says: {} };
  assert.deepEqual(countries(x).map((p) => p.slug), ['georgia']);
});
test('답이 없는 질문은 빈 목록이고 안내가 나온다', () => {
  const [a] = asks({ week: 'w', category: '', rankings: [], questions: [{ slug: 'q', text: 'q', models: 0, picks: [] }], answers: [] });
  assert.deepEqual(a!.takes, []);
  assert.ok(answers(a!, () => { throw new Error(); }, {}, '').includes(EMPTY));
});
test('글씨가 끊기는 답은 먼저 적은 나라로 센다', () => {
  const a = (model: string, names: string[]) => ({ q: 'q', week: 'w', model, names, jetlag: null, flight: null, says: {} });
  const s = scores({ week: 'w', category: '', rankings: [], questions: [], answers: [a('m', ['일본', '이탈리아']), a('m', ['이탈리아'])] }, nine, first, 10, 'model');
  assert.deepEqual(s, [{ key: 'm', total: 2, worm: 1 }]);
});
test('달력 파일의 회의 시각은 한국 시간과 맞는다', () => assert.match(ics(place('italy'), body({ place: place('italy'), ...nine }), first, first, 9, 'https://x'), /DTSTART:20270215T000000Z/));
