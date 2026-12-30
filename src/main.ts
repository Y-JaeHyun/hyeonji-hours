import { MAX_LEAVE, SEASONS, longest, dayText } from './calendar.ts';
import { PLACES } from './places.ts';
import { SOURCE, plain, type Rank } from './rank.ts';
import { plan, stops } from './trip.ts';
import { axis, breakText, esc, finding, gap, hm, strip, type Row } from './view.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const rank = JSON.parse($('rank').textContent || 'null') as Rank | null;
const q0 = new URLSearchParams(location.search);
const today = Date.now();
const upcoming = SEASONS.filter((s) => Date.UTC(2027, +s.at.slice(0, 2) - 1, +s.at.slice(2)) > today);
const seasons = upcoming.length ? upcoming : SEASONS;
const clamp = (n: number) => (Number.isInteger(n) && n >= 0 && n <= MAX_LEAVE ? n : 1);
const state = {
  season: seasons.find((s) => s.id === q0.get('s')) ?? seasons[0]!,
  leave: q0.has('l') ? clamp(Number(q0.get('l'))) : 1,
  evening: q0.get('e') !== '0',
  rest: q0.get('r') === '1',
  ask: rank?.questions.find((q) => q.slug === q0.get('q')) ?? null,
  all: false,
};

function save() {
  const q = new URLSearchParams({ s: state.season.id, l: String(state.leave), e: state.evening ? '1' : '0', r: state.rest ? '1' : '0' });
  if (state.ask) q.set('q', state.ask.slug);
  try { history.replaceState(null, '', `?${q}`); } catch { /* 주소를 바꿀 수 없는 틀 안에서는 그대로 둔다. */ }
}
function draw() {
  const b = longest(state.season, state.leave);
  let rows: Row[] = PLACES.map((place) => ({ place, trip: plan(b, place, state), said: state.ask?.picks.find((p) => plain(p.name) === place.name)?.models.length ?? 0 }));
  if (state.ask) rows = rows.filter((r) => r.said > 0);
  const ask = state.ask && rows.length ? state.ask : null;
  rows.sort((a, z) => z.trip.awake - a.trip.awake || z.said - a.said);
  const { from, to } = rows[0]?.trip ?? { from: 0, to: 1 };
  $('when').textContent = breakText(b);
  $('spend').textContent = b.leave.length ? `연차 쓰는 날: ${b.leave.map(dayText).join(', ')}` : '연차를 쓰지 않아요';
  $('leave').textContent = `${state.leave}일`;
  ($('less') as HTMLButtonElement).disabled = state.leave === 0;
  ($('more') as HTMLButtonElement).disabled = state.leave === MAX_LEAVE;
  $('finding').textContent = rows.length ? finding(rows, ask) : 'AI가 이 질문에 답한 나라 가운데 계산할 수 있는 곳이 없어요.';
  const shown = state.all ? rows : rows.slice(0, 12);
  $('list').innerHTML = axis(b, from, to) + shown.map(({ place, trip, said }) => `<li>
    <a href="${place.slug}/"><b>${place.name}</b> <span>${place.city}${stops(place, b.start) ? ', 환승' : ''}</span></a>
    <strong>${trip.awake ? `${trip.awake}<small>시간</small>` : '<small>못 머물러요</small>'}</strong>
    ${strip(trip, b, from, to)}
    <p>${ask ? `AI ${ask.models}곳 중 ${said}곳이 추천 · ` : ''}가는 데 ${hm(trip.flight.out)} · ${gap(trip.diff)}</p></li>`).join('');
  $('all').hidden = state.all || rows.length <= 12;
  $('all').textContent = `나머지 ${rows.length - 12}곳도 보기`;
}
const update = () => { save(); draw(); };

$('seasons').innerHTML = seasons.map((s) => `<label><input type="radio" name="s" value="${s.id}"${s === state.season ? ' checked' : ''}><span>${s.name}</span></label>`).join('');
$('seasons').addEventListener('change', (e) => { state.season = seasons.find((s) => s.id === (e.target as HTMLInputElement).value)!; update(); });
$('less').addEventListener('click', () => { state.leave--; update(); });
$('more').addEventListener('click', () => { state.leave++; update(); });
$('all').addEventListener('click', () => { state.all = true; draw(); });
for (const [id, key] of [['evening', 'evening'], ['rest', 'rest']] as const) {
  const box = $<HTMLInputElement>(id);
  box.checked = state[key];
  box.addEventListener('change', () => { state[key] = box.checked; update(); });
}
if (rank) {
  const box = $<HTMLSelectElement>('ask');
  box.innerHTML = `<option value="">모든 나라</option>${rank.questions.map((q) => `<option value="${esc(q.slug)}">${esc(q.text)}</option>`).join('')}`;
  box.value = state.ask?.slug ?? '';
  box.addEventListener('change', () => { state.ask = rank.questions.find((q) => q.slug === box.value) ?? null; state.all = false; update(); });
  $('asks').hidden = false;
  $<HTMLAnchorElement>('source').href = SOURCE;
}
draw();
