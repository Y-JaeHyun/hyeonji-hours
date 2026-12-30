import { place, type Ask } from './ai.ts';
import { SEASONS, code, dayOf, dayText, fromIso, iso, kst, longest, weekday, workdays } from './calendar.ts';
import { body, lines } from './body.ts';
import { ics } from './ics.ts';
import { bundle, needs, type Glyphs } from './ink.ts';
import { EMPTY_WEEK, INK_FAILED, INK_NONE, INK_SLOW, SLOW, changed, failed } from './notice.ts';
import { PLACES, type Place } from './places.ts';
import { clock, josa, office } from './text.ts';
import { NOTES, advice, answers, headline, recovery, rows, said, sheet, state as legible, quote, type Said } from './view.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const first = JSON.parse($('boot').textContent!) as { glyphs: Glyphs; week: string; base: string; path: string; ask: string; country: string; span: string; asks: Ask[]; said: Record<string, Said> };
// 주소가 /italy/, /q/질문/ 으로 바뀌어도 쪽 안의 링크는 처음 연 자리에서 센다.
const root = new URL(first.base || './', location.href.split(/[?#]/)[0]).href;
document.head.append(Object.assign(document.createElement('base'), { href: location.href.split(/[?#]/)[0] }));
let glyphs = first.glyphs;
const KEY = 'jireongi-trip';
const q = new URLSearchParams(location.search);
const spring = longest(SEASONS[0], 3);
const okDay = (s: string | null, or: number) => (s && /^\d{4}$/.test(s) && dayOf(s) >= 0 && dayOf(s) < 365 ? dayOf(s) : or);
const s = {
  place: place(q.get('c') ?? (first.country || $<HTMLSelectElement>('country').value)) ?? PLACES[0]!,
  ask: first.asks.find((a) => a.slug === (q.get('q') ?? first.ask)) ?? first.asks[0]!, model: '',
  start: okDay(q.get('s'), spring.start), end: okDay(q.get('e'), spring.end),
  n: Math.min(4, Math.max(0, +(q.get('d') ?? 0) || 0)), hour: Math.min(17, Math.max(9, Math.round(+(q.get('h') ?? 10)) || 10)), sleep: 5,
  notes: { ...NOTES } as Record<number, string>,
};
if (s.end < s.start) s.end = s.start;
const follow = () => { s.model = s.ask.takes.find((t) => t.picks[0] === s.place.slug)?.model ?? ''; };
follow();
// 지금 보는 것이 나라인지 질문인지에 따라 주소가 /italy/ 나 /q/질문/ 이 된다.
let path = first.path;
const mine = q.get('m')?.slice(0, 18);
if (mine) s.notes[s.hour] = mine;

const link = () => {
  const u = new URL(path, root), at = path.startsWith('q/') || !path;
  u.search = new URLSearchParams({ ...(at ? { c: s.place.slug } : { q: s.ask.slug }), s: code(s.start), e: code(s.end), d: String(s.n), h: String(s.hour), ...(s.notes[s.hour] !== NOTES[s.hour] ? { m: s.notes[s.hour]! } : {}) }).toString();
  return u.href;
};
const now = () => {
  const b = body({ place: s.place, start: s.start, end: s.end }), days = workdays(s.end, 5), day = days[s.n]!;
  return { b, days, day, all: lines(b, day, s.sleep) };
};
const say = (t: string) => { $('toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => ($('toast').textContent = ''), 5000); };
let timer: ReturnType<typeof setTimeout>;

const at = (p: Place) => lines(body({ place: p, start: s.start, end: s.end }), workdays(s.end, 5)[s.n]!, s.sleep).find((l) => l.hour === s.hour)!;
function draw(ink = true) {
  const { b, days, day, all } = now(), line = all.find((l) => l.hour === s.hour)!, a = advice(all, s.hour);
  $('head').innerHTML = headline(s.place, weekday(day), line);
  $('said').innerHTML = said(s.place, first.said[s.place.slug]!, first.span);
  $('days').innerHTML = days.map((d, n) => `<button type="button" data-n="${n}" aria-pressed="${n === s.n}"><b>${weekday(d)[0]}</b>${dayText(d).replace(/\(.*/, '')}</button>`).join('');
  document.querySelectorAll<HTMLElement>('#asks a').forEach((x) => (x.dataset.q === s.ask.slug ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
  $('asked').innerHTML = `“${s.ask.text}”`;
  $('ai').innerHTML = answers(s.ask, at, glyphs, s.model);
  $('ai-when').textContent = `${weekday(day)} ${office(s.hour)}의 손`;
  $('quote').innerHTML = quote(s.ask, s.ask.takes.find((t) => t.model === s.model));
  $('page').innerHTML = rows(all, s.notes, glyphs, s.hour);
  for (const id of ['ai', 'page']) { $(id).classList.remove('ink-in'); if (ink) { void $(id).offsetWidth; $(id).classList.add('ink-in'); } }
  $('advice').textContent = a.text;
  $('move').textContent = a.same ? '이 회의록 보내기' : `${office(a.to.hour)}로 옮기자고 보내기`;
  $('recover').textContent = recovery(s.place, b, days[0]!);
  $('mine-label').textContent = `${office(s.hour)}에 할 회의를 직접 적어 보세요`;
  const box = $<HTMLInputElement>('mine');
  if (document.activeElement !== box) box.value = s.notes[s.hour]!;
  $('span').textContent = `${dayText(s.start)} 출발, ${dayText(s.end)} 밤 도착`;
  history.replaceState(null, '', link());
}

// 고르기
const country = $<HTMLSelectElement>('country'), when = $<HTMLSelectElement>('when');
country.value = s.place.slug;
country.onchange = () => { s.place = place(country.value)!; path = `${s.place.slug}/`; follow(); draw(); };
$('asks').onclick = (e) => {
  const a = (e.target as HTMLElement).closest('a'), next = first.asks.find((x) => x.slug === a?.dataset.q);
  if (!next || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  s.ask = next; path = `q/${next.slug}/`;
  // 질문이 바뀌면 글씨가 가장 무너지는 답을 먼저 보여 준다.
  const t = [...next.takes].sort((x, y) => at(place(y.picks[0])!).droop - at(place(x.picks[0])!).droop)[0];
  if (t) { s.place = place(t.picks[0])!; s.model = t.model; country.value = s.place.slug; } else s.model = '';
  draw();
};
$('ai').onclick = (e) => {
  const n = (e.target as HTMLElement).closest('button')?.dataset.take, t = n ? s.ask.takes[+n] : undefined;
  if (!t) return;
  s.model = t.model; s.place = place(t.picks[0])!; country.value = s.place.slug;
  draw(false);
  $('ai').querySelector<HTMLElement>(`[data-take="${n}"]`)!.focus({ preventScroll: true });
};
const known = [...when.options].find((o) => o.value === `${code(s.start)}-${code(s.end)}`);
when.value = known ? known.value : 'own';
$('own').hidden = !!known;
const from = $<HTMLInputElement>('from'), to = $<HTMLInputElement>('to');
from.value = iso(s.start); to.value = iso(s.end);
when.onchange = () => {
  $('own').hidden = when.value !== 'own';
  if (when.value === 'own') return from.focus();
  [s.start, s.end] = when.value.split('-').map(dayOf) as [number, number];
  s.n = 0; from.value = iso(s.start); to.value = iso(s.end);
  draw();
};
from.onchange = to.onchange = () => {
  const a = fromIso(from.value), z = fromIso(to.value);
  if (!(a >= 0 && z < 360)) return say('2027년 날짜로 골라 주세요.');
  if (z < a) return say('돌아오는 날이 떠나는 날보다 빨라요.');
  s.start = a; s.end = z; s.n = 0;
  draw();
};
$('sleep').onchange = (e) => { s.sleep = +(e.target as HTMLSelectElement).value; draw(); };
$('days').onclick = (e) => { const n = (e.target as HTMLElement).closest('button')?.dataset.n; if (n) { s.n = +n; draw(); } };
$('page').onclick = (e) => {
  const h = (e.target as HTMLElement).closest('button')?.dataset.hour;
  if (!h) return;
  s.hour = +h; draw(false);
  $('page').querySelector<HTMLElement>(`[data-hour="${h}"]`)!.focus({ preventScroll: true });
};

// 직접 적기: 처음 보는 글자가 나오면 그때 손글씨 전체를 받는다.
const asked = new Set<string>();
async function letters(text: string): Promise<void> {
  const ids = [...new Set(needs(text, glyphs).map(bundle))].filter((id) => !asked.has(id));
  if (!ids.length) return;
  const slow = setTimeout(() => ($('ink-state').textContent = INK_SLOW), 3000);
  try {
    await Promise.all(ids.map(async (id) => {
      const r = await fetch(`${root}glyphs/${id}.json`, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(String(r.status));
      glyphs = { ...(await r.json()), ...glyphs };
      asked.add(id);
    }));
    $('ink-state').textContent = needs(text, glyphs).length ? INK_NONE : '';
  } catch {
    $('ink-state').innerHTML = `${INK_FAILED} <button type="button" id="retry">다시 받기</button>`;
    $('retry').onclick = () => { $('ink-state').textContent = ''; void letters(text).then(() => draw(false)); };
  } finally { clearTimeout(slow); }
}
$('mine').oninput = async (e) => {
  const v = (e.target as HTMLInputElement).value.trim();
  s.notes[s.hour] = v || NOTES[s.hour]!;
  await letters(v);
  draw(false);
};

// 이어서 할 일
async function png(): Promise<Blob> {
  const { day, all } = now();
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sheet(s.place, day, all, s.notes, glyphs, false))}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  c.getContext('2d')!.drawImage(img, 0, 0);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'));
}
const save = (b: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
$('move').onclick = async () => {
  const { day, all } = now(), a = advice(all, s.hour), l = all.find((x) => x.hour === s.hour)!;
  const body = `${dayText(day)} ${office(s.hour)}에는 제 몸이 아직 ${josa(clock(l.hour + l.shift), '이에요', '예요')}. `;
  const text = a.same ? `${body}그래도 그날 제일 또렷한 때라 회의록은 제가 쓸게요.` : `${body}회의를 ${josa(office(a.to.hour), '으로', '로')} 옮겨도 될까요? 그대로 하면 회의록이 이렇게 됩니다.`;
  try {
    if (navigator.share) return await navigator.share({ text, url: link() });
    await navigator.clipboard.writeText(`${text}\n${link()}`);
    say('보낼 말을 복사했어요. 회의 채팅방에 붙여 넣으세요.');
  } catch (e) { if ((e as Error).name !== 'AbortError') say(`복사하지 못했어요. 직접 적어 보내세요: ${text}`); }
};
$('cal').onclick = () => {
  const { b, days, day, all } = now(), a = advice(all, s.hour);
  save(new Blob([ics(s.place, b, days[0]!, day, a.same ? s.hour : a.to.hour, link())], { type: 'text/calendar' }), 'jireongi.ics');
  say('달력 파일을 받았어요. 열면 회의 시간, 빛 볼 시간, 전날 알림이 들어가요.');
};
$('pic').onclick = async () => { try { save(await png(), `${s.place.name}-회의록.png`); say('회의록 그림을 저장했어요.'); } catch { say('이 브라우저에서는 그림을 만들지 못했어요. 화면을 캡처해 주세요.'); } };

// 담아 둔 여행: 다시 열면 떠나기 전에는 남은 날, 다녀와서는 지금 몸 시계를 알린다.
const store = { get: () => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as { c: string; s: string; e: string; seen: number } | null; } catch { return null; } }, set: (v: object | null) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); return true; } catch { return false; } } };
function welcome() {
  const t = store.get(), p = place(t?.c);
  $('trip').hidden = !t || !p;
  if (!t || !p) return;
  const start = dayOf(t.s), end = dayOf(t.e), time = Date.now(), b = body({ place: p, start, end }), left = Math.ceil((kst(start, 0) - time) / 86400000);
  const seoul = ((time / 3600000 + 9) % 24 + 24) % 24, back = time > kst(end, 22);
  const text = left > 0 ? `${p.name}까지 ${left}일. 돌아온 첫 출근날은 ${dayText(workdays(end, 1)[0]!)}이에요.`
    : !back ? `지금 ${p.name} 여행 중이에요. 돌아오는 날 밤에 다시 열어 보세요.`
    : (time - kst(end, 22)) / 86400000 < b.days ? `지금 서울은 ${clock(seoul)}, 내 몸은 ${clock(seoul + b.at(time))}. ${legible(lines(b, Math.floor((time - kst(0, 0)) / 86400000), s.sleep).reduce((a, l) => (Math.abs(l.hour - seoul) < Math.abs(a.hour - seoul) ? l : a)))}일 때예요.`
    : `몸 시계가 서울로 다 돌아왔어요. 다음 여행을 골라 보세요.`;
  $('trip-text').textContent = text;
  $('trip-open').onclick = () => { s.place = p; path = `${p.slug}/`; follow(); s.start = start; s.end = end; s.n = 0; country.value = p.slug; when.value = 'own'; from.value = iso(start); to.value = iso(end); draw(); };
  $('trip-drop').onclick = () => { store.set(null); welcome(); };
}
$('keep').onclick = () => {
  if (!store.set({ c: s.place.slug, s: code(s.start), e: code(s.end) })) return say('이 브라우저는 저장을 막아 두었어요. 주소를 즐겨찾기에 넣어 주세요.');
  welcome(); say('이 휴대폰에 담아 뒀어요. 다시 열면 맨 위에 남은 날이 나와요.');
};

// 새 측정 주가 나왔는지 확인한다.
async function fresh() {
  const el = $('fresh'), slow = setTimeout(() => (el.textContent = SLOW), 4000);
  try {
    const r = await fetch(`${root}latest.json`, { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(String(r.status));
    const d = (await r.json()) as { week: string; total: number; span: string; asks: Ask[]; said: Record<string, Said> };
    if (!d.total) el.textContent = EMPTY_WEEK;
    else if (d.week > first.week) {
      Object.assign(first, { week: d.week, span: d.span, asks: d.asks, said: d.said });
      s.ask = d.asks.find((a) => a.slug === s.ask.slug) ?? d.asks[0]!;
      follow(); draw(false);
      el.textContent = changed(d.week);
    } else el.textContent = '';
  } catch {
    el.innerHTML = `${failed(first.week)} <button type="button" id="again">다시 확인</button>`;
    $('again').onclick = () => { el.textContent = ''; void fresh(); };
  } finally { clearTimeout(slow); }
}
draw();
welcome();
void fresh();
if (mine) void letters(mine).then(() => draw(false));
