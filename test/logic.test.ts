import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEASONS, dayOf, longest } from '../src/calendar.ts';
import { PLACES } from '../src/places.ts';
import { plain } from '../src/rank.ts';
import { estimate, offset, plan } from '../src/trip.ts';

const season = (id: string) => SEASONS.find((s) => s.id === id)!;
const place = (slug: string) => PLACES.find((p) => p.slug === slug)!;
const o = { evening: false, rest: false };

test('추석은 연차 없이 9/14~16, 이틀 쓰면 9/11~16', () => {
  assert.deepEqual(longest(season('chuseok'), 0), { start: dayOf('0914'), end: dayOf('0916'), leave: [] });
  const two = longest(season('chuseok'), 1);
  assert.deepEqual([two.start, two.end], [dayOf('0911'), dayOf('0916')]);
});
test('연차를 더 써서 휴가가 짧아지지 않는다', () => {
  for (const s of SEASONS) for (let n = 1; n <= 5; n++) {
    const a = longest(s, n - 1), b = longest(s, n);
    assert.ok(b.end - b.start >= a.end - a.start && b.leave.length <= n);
  }
});
test('어림한 비행시간이 실제 운항과 크게 다르지 않다', () => {
  const real: Record<string, [number, number]> = { japan: [2.4, 2.6], thailand: [5.8, 5.4], singapore: [6.4, 6.3], france: [14.1, 11.9], switzerland: [13.2, 11.2], usa: [11, 13], mexico: [14, 15], australia: [10.3, 10.5] };
  for (const [slug, [out, back]] of Object.entries(real)) {
    const e = estimate(place(slug), 180);
    assert.ok(Math.abs(e.out - out) < 1 && Math.abs(e.back - back) < 1, `${slug} ${e.out} ${e.back}`);
  }
});
test('취리히는 겨울에 환승 시간을 더한다', () => {
  assert.ok(estimate(place('switzerland'), dayOf('0206')).out - estimate(place('switzerland'), dayOf('0914')).out > 3);
});
test('시차는 서머타임을 따른다', () => {
  assert.equal(offset('Europe/Paris', Date.UTC(2027, 0, 5)), 1);
  assert.equal(offset('Europe/Paris', Date.UTC(2027, 6, 5)), 2);
  assert.equal(offset('Asia/Kathmandu', Date.UTC(2027, 0, 5)), 5.75);
});
test('구간은 빈틈없이 이어지고, 합이 깨어 있는 시간과 맞는다', () => {
  for (const s of SEASONS) for (const n of [0, 3]) for (const p of PLACES) {
    const t = plan(longest(s, n), p, o);
    let at = t.from;
    for (const x of t.spans) { assert.equal(x.from, at); assert.ok(x.to > x.from); at = x.to; }
    assert.equal(at, t.to);
    const sum = t.spans.filter((x) => x.kind === 'awake').reduce((a, x) => a + (x.to - x.from) / 3600000, 0);
    assert.ok(Math.abs(sum - t.awake) <= 0.5);
  }
});
test('도쿄 사흘을 손으로 센 값과 같다', () => {
  // 9/14 09:00 출발, 2시간 비행+1.5시간, 9/16 22:00 귀국. 현지 시차 0.
  const t = plan(longest(season('chuseok'), 0), place('japan'), { ...o, flight: { out: 2, back: 2 } });
  // 첫날 12:30~23시 10.5, 둘째 날 15, 셋째 날 8~17시 9
  assert.equal(t.awake, Math.round(34.5));
});
test('지수의 나라 이름을 맞춘다', () => {
  assert.equal(plain('조지아 (국가)'), '조지아');
  assert.equal(plain('조지아(국가)'), '조지아');
});
test('갈 수 없는 일정은 0시간', () => {
  assert.equal(plan(longest(season('children'), 0), place('peru'), o).awake, 0);
});
