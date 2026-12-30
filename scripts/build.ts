import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { build } from 'esbuild';
import { body, lines, type Line } from '../src/body.ts';
import { asks as readAsks, place, scores, type Ask } from '../src/ai.ts';
import { SEASONS, code, dayText, longest, weekday, workdays } from '../src/calendar.ts';
import { FAR, about, facts, modelName } from '../src/facts.ts';
import { bundle, write } from '../src/ink.ts';
import { PLACES, type Place } from '../src/places.ts';
import { SOURCE, plain, type Rank } from '../src/rank.ts';
import { clock, esc, hours, josa, office } from '../src/text.ts';
import { NOTES, advice, answers, askSheet, headline, quote, recovery, rows, said, sheet, source as ask, type Said } from '../src/view.ts';
import { common, face, outline } from './fonts.ts';

const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
const site = (process.env.SITE_URL ?? '').replace(/\/?$/, '/');
const rank: Rank = JSON.parse(await readFile(new URL('data/genrank.json', root), 'utf8'));
const f = facts(rank);
if (!f.total) throw new Error('AI 답이 비어 있습니다.');
const css = await readFile(new URL('src/style.css', root), 'utf8');
const js = (await build({ entryPoints: [new URL('src/main.ts', root).pathname], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022' })).outputFiles[0]!.text;
const NAME = '지렁이 회의록', WHAT = 'AI가 권한 나라에 다녀온 첫 출근날, 내 회의록이 몇 시에 지렁이 글씨가 되는지 미리 봅니다.';
const all = outline(common());
const has = (s: string) => Object.fromEntries([...new Set(s)].filter((c) => all[c]).map((c) => [c, all[c]!]));
const starter = has(Object.values(NOTES).join('') + PLACES.map((p) => p.name).join('') + NAME + '다녀온월화수목금토일요()0123456789오전후시내회의록은이렇게됩니다출처GenRank.com,');
const trip = longest(SEASONS[0], 3), firstDay = workdays(trip.end, 1)[0]!, HOUR = 10;
const measured = `${f.from}~${f.to} 주`;
const entity = (name: string) => rank.rankings.find((r) => plain(r.name) === name);
const gen = (name: string) => { const e = entity(name); return e?.slug ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(e.slug)}` : SOURCE; };
const asks = readAsks(rank);
/** 색인표에 적는 짧은 이름. 새 질문이 생기면 질문 앞부분을 쓴다. */
const TAB: Record<string, string> = { 'travel-countries-best-general-6': '신혼여행', 'travel-countries-best-general': '역사와 문화', 'countries-visit-ko': '가장 좋은', 'travel-countries-best-general-5': '겨울에 따뜻한', 'travel-countries-best-general-3': '효도여행', 'travel-countries-best-general-2': '첫 해외여행', 'travel-countries-best-general-4': '물가 싼' };
const tabs = [...asks].sort((a, b) => { const k = Object.keys(TAB), n = (x: Ask) => (k.indexOf(x.slug) + 99) % 99; return n(a) - n(b); });
const tabName = (a: Ask) => TAB[a.slug] ?? a.text.slice(0, 7);
const index = (base: string, now: string) => `<nav class="tabs" id="asks" aria-label="AI에게 물은 질문">${tabs.map((a) => `<a href="${base}q/${a.slug}/" data-q="${a.slug}"${a.slug === now ? ' aria-current="true"' : ''}>${tabName(a)}</a>`).join('')}</nav>`;
const qText = (slug: string) => rank.questions.find((q) => q.slug === slug)?.text ?? slug;
const says: Record<string, Said> = Object.fromEntries(PLACES.map((p) => { const x = about(rank, p.name); return [p.slug, { rank: entity(p.name)?.rank ?? null, count: x.count, jetlag: x.jetlag, url: gen(p.name) }]; }));
const mark = write(NAME, all, 0, 100, 900);
const logo = (base: string) => `<a class="mark" href="${base || './'}" aria-label="${NAME} 처음으로"><svg viewBox="0 -74 ${Math.ceil(mark.width)} 100" aria-hidden="true"><path d="${mark.letters}"/></svg></a>`;
const footer = `<footer><p>출처: <a href="${SOURCE}">GenRank.com 국가 지수</a>, ${measured} 측정. 답은 각 AI 서비스가 만든 것이고 사실과 다를 수 있어요. 졸음과 몸 시계는 이 사이트가 평균값으로 어림했어요. 의학 조언이 아니고, 운전해도 되는지 판단하는 데 쓰지 마세요.</p></footer>`;
const slugs: string[] = [];
const files: { path: string; html: string }[] = [];
async function og(path: string, svg: string) {
  await mkdir(new URL(path, dist), { recursive: true });
  await writeFile(new URL(`${path}og.png`, dist), new Resvg(svg).render().asPng());
}
function page(o: { title: string; desc: string; path: string; body: string; script?: string }) {
  slugs.push(o.path);
  files.push({ path: o.path, html: `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#17223f">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><link rel="canonical" href="${site}${o.path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="${site}${o.path}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:image" content="${site}${o.path}og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%23fdfdfb' d='M0 0h32v32H0z'/%3E%3Cpath fill='none' stroke='%231d3a9e' stroke-width='4' stroke-linecap='round' d='M4 14q3-8 6 0t6 0 6 3 5 10'/%3E%3C/svg%3E">
<style>@@FONT@@${css}</style></head><body><div class="book">${o.body}</div>${o.script ?? ''}</body></html>` });
}

const HOME = tabs[0]!;
const atTen = (p: Place): Line => lines(body({ place: p, ...trip }), firstDay, 5).find((x) => x.hour === HOUR)!;
/** 그 질문에서 글씨가 가장 무너지는 답 */
const worstOf = (a: Ask) => [...a.takes].sort((x, y) => atTen(place(y.picks[0])!).droop - atTen(place(x.picks[0])!).droop)[0];
function app(p: Place, base: string, a0: Ask, own: { ask?: string; country?: string }): { html: string; script: string } {
  const b = body({ place: p, ...trip }), l = lines(b, firstDay, 5), now = l.find((x) => x.hour === HOUR)!, a = advice(l, HOUR);
  const seasons = SEASONS.flatMap((s) => [0, 3].map((n) => { const t = longest(s, n); return `<option value="${code(t.start)}-${code(t.end)}"${t.start === trip.start && t.end === trip.end ? ' selected' : ''}>${s.name} ${t.end - t.start + 1}일${n ? ` (연차 ${t.leave.length})` : ''}</option>`; }));
  const sorted = [...PLACES].sort((x, y) => (entity(x.name)?.rank ?? 999) - (entity(y.name)?.rank ?? 999));
  const take = a0.takes.find((t) => t.picks[0] === p.slug);
  const html = `<div class="trip" id="trip" hidden><p id="trip-text"></p><button type="button" id="trip-open">내 회의록 보기</button><button type="button" id="trip-drop">지우기</button></div>
<header class="top pad">${logo(base)}</header>
<main><div class="pad"><p class="what">AI 답대로 여행하면 월요일 회의록이 이렇게 돼요.</p><h1 id="head">${headline(p, weekday(firstDay), now)}</h1>
<div class="pick"><label>AI가 권한 나라<select id="country">${sorted.map((x) => `<option value="${x.slug}"${x === p ? ' selected' : ''}>${x.name}</option>`).join('')}</select></label>
<label>2027년 휴가<select id="when">${[...new Set(seasons)].join('')}<option value="own">날짜 직접 고르기</option></select></label></div>
<div class="own" id="own" hidden><label>떠나는 날<input type="date" id="from" min="2027-01-01" max="2027-12-20"></label><label>돌아오는 날<input type="date" id="to" min="2027-01-01" max="2027-12-26"></label></div>
</div>
<section class="ask"><div class="pad">${index(base, a0.slug)}<h2 id="asked">“${esc(a0.text)}”</h2><p class="hint">AI 답을 <b id="ai-when">${weekday(firstDay)} ${office(HOUR)}의 손</b>으로 받아 적었어요.</p></div>
<ol class="page" id="ai">${answers(a0, atTen, starter, take?.model ?? '')}</ol>
<div class="pad"><p class="quote" id="quote">${quote(a0, take)}</p><p class="said" id="said">${said(p, says[p.slug]!, measured)}</p></div></section>
<div class="pad"><h2 class="next">그날 내 회의록</h2><div class="days" id="days" role="group" aria-label="돌아온 뒤 출근하는 날">${workdays(trip.end, 5).map((d, n) => `<button type="button" data-n="${n}" aria-pressed="${!n}"><b>${weekday(d)[0]}</b>${dayText(d).replace(/\(.*/, '')}</button>`).join('')}</div></div>
<ol class="page" id="page">${rows(l, NOTES, starter, HOUR)}</ol>
<div class="do"><p id="advice" aria-live="polite">${a.text}</p><button type="button" id="move">${a.same ? '이 회의록 보내기' : `${office(a.to.hour)}로 옮기자고 보내기`}</button></div>
<div class="pad"><div class="mine"><label for="mine" id="mine-label">${office(HOUR)}에 할 회의를 직접 적어 보세요</label><input id="mine" maxlength="18" autocomplete="off" value="${NOTES[HOUR]}"><p class="state" id="ink-state" role="status"></p></div>
<div class="more"><button type="button" id="cal">달력에 담기</button><button type="button" id="pic">그림 저장</button><button type="button" id="keep">여행 담아 두기</button></div>
<h2>언제 다시 또박또박 쓰나</h2><p id="recover">${recovery(p, b, firstDay)}</p><p><small id="span">${dayText(trip.start)} 출발, ${dayText(trip.end)} 밤 도착</small></p>
<label>전날 밤 잔 시간<select id="sleep">${[3, 4, 5, 6, 7].map((n) => `<option value="${n}"${n === 5 ? ' selected' : ''}>${n}시간</option>`).join('')}</select></label>
<p class="state" id="fresh" role="status"></p>`;
  const script = `<div id="toast" role="status"></div><script type="application/json" id="boot">${JSON.stringify({ glyphs: starter, week: rank.week, base, path: own.ask ? `q/${own.ask}/` : own.country ? `${own.country}/` : '', ask: a0.slug, country: own.country ?? '', span: measured, asks, said: says }).replace(/</g, '\\u003c')}</script><script>${js.replace(/<\/script/g, '<\\/script')}</script>`;
  return { html, script };
}
const quotes = (list = f.quotes) => `<ul class="quotes">${list.map((a) => `<li>“${esc(a.jetlag!.replace(/^[-\s]+/, ''))}”<br><small>${modelName(a.model)}, <a href="${ask(a.q)}">${esc(qText(a.q))}</a>, ${a.week} 주</small></li>`).join('')}</ul>`;
const verdict = f.easy === f.said ? `모두 “시차가 없다”거나 “작다”고 안심시키는 말이었어요` : `그중 ${f.easy}편은 “시차가 없다”거나 “작다”는 말이었어요`;
const found = `<h2>AI는 시차를 말해 주지 않았어요</h2><p class="count">시차 ${FAR}시간 이상인 나라를 권한 답 ${f.far}편 중 시차가 크다고 알려 준 답은 <em>${f.farSaid}편</em></p>
<p><a href="${SOURCE}">GenRank.com 국가 질문</a> ${rank.questions.length}개에 AI 6곳이 ${f.weeks}주 동안 한 답 ${f.total}편을 셌어요(${measured}). 시차라는 말이 나온 답은 ${f.said}편이고, ${verdict}. 질문에서 시차를 따로 묻지는 않았어요.</p>`;
const method = `<h2>어떻게 어림했나</h2><p>몸 시계는 서쪽으로 가면 하루 92분, 동쪽으로 가면 하루 57분씩 옮겨 간다는 <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2829880">시차 연구의 평균값</a>을 써요. 여행지에서 옮겨 간 만큼 돌아와서 되돌아오고, 두 방향 중 먼저 끝나는 쪽으로 움직인다고 봐요. 마지막 날 밤 10시에 도착해 아침 7시에 일어난다고 쳤어요.</p>
<p>졸음은 깨어 있은 시간, 잔 시간, 몸 시계를 더하는 <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4203690">세 과정 모형</a>으로 1~9점(KSS)을 내요. 점수가 4.3을 넘으면 글씨가 기울고 5.75면 거의 다 지렁이가 돼요. 이 기준은 그림을 위해 이 사이트가 정했어요. 커피, 나이, 비행기에서 잔 잠은 넣지 않았어요. 나라마다 대표 공항이 있는 도시의 시차를 써요.</p>`;
const tenAt = (p: Place) => { const l: Line = lines(body({ place: p, ...trip }), firstDay, 5)[1]!; return clock(HOUR + l.shift); };
const lands = (base: string) => `<h2>나라마다, 월요일 오전 10시에 내 몸은</h2><p>설날에 ${trip.end - trip.start + 1}일 다녀온 다음 날이에요. 순위는 <a href="${SOURCE}">GenRank.com 국가 지수</a> ${rank.week} 주예요.</p><ul class="lands">${[...PLACES].sort((x, y) => (entity(x.name)?.rank ?? 999) - (entity(y.name)?.rank ?? 999)).map((p) => `<li><a href="${base}${p.slug}/">${p.name}</a><small>${tenAt(p)}</small><small><a class="src" href="${gen(p.name)}">GenRank.com ${entity(p.name) ? `${entity(p.name)!.rank}위` : '국가 지수'}</a></small></li>`).join('')}</ul>`;

const italy = PLACES.find((p) => p.slug === 'italy')!;
const sheetOf = (p: Place) => sheet(p, firstDay, lines(body({ place: p, ...trip }), firstDay, 5), NOTES, all, true);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
const byAsk = scores(rank, trip, firstDay, HOUR, 'q'), byModel = scores(rank, trip, firstDay, HOUR, 'model');
const bar = (x: { total: number; worm: number }) => `<span class="tally"><i style="width:${Math.round((x.worm / x.total) * 100)}%"></i></span><b>${x.total}편 중 ${x.worm}편</b>`;
const topAsk = byAsk[0]!, noAsk = byAsk.filter((x) => !x.worm).length;
const blame = (base: string) => `<h2>월요일을 망치는 건 어떤 질문일까</h2><p>${f.weeks}주 동안 AI가 <b>먼저 적은 나라</b>에 설날 ${trip.end - trip.start + 1}일을 다녀오면, 첫 출근날 오전 10시에 글씨가 끊기는 답을 셌어요. “${esc(qText(topAsk.key))}”는 ${topAsk.total}편 중 ${topAsk.worm}편이에요.${noAsk ? ` ${noAsk}개 질문은 한 편도 없어요.` : ''}</p>
<ul class="bars">${byAsk.map((x) => `<li><a href="${base}q/${x.key}/">${esc(qText(x.key))}</a>${bar(x)}<small><a href="${ask(x.key)}">GenRank.com 질문 원문</a>, ${measured}</small></li>`).join('')}</ul><h3>AI마다 세면</h3><ul class="bars">${byModel.map((x) => `<li><span>${modelName(x.key)}</span>${bar(x)}</li>`).join('')}</ul><p><small>출처: <a href="${SOURCE}">GenRank.com 국가 질문</a>, ${measured}. 답에 먼저 적힌 나라를 셌고, 글씨가 끊기는 기준은 이 사이트가 정했어요.</small></p>`;
const home = app(place(worstOf(HOME)?.picks[0]) ?? italy, '', HOME, {});
page({ title: `${NAME}: 여행 다녀온 첫 출근날, 몇 시에 졸릴까`, desc: WHAT, path: '', body: `${home.html}${blame('')}${found}${quotes()}${lands('')}${method}${footer}</div></main>`, script: home.script });
await og('', askSheet(HOME, atTen, all));
for (const p of PLACES) {
  const mineAsk = tabs.find((q) => q.takes.some((t) => t.picks[0] === p.slug)) ?? tabs.find((q) => q.takes.some((t) => t.picks.includes(p.slug))) ?? HOME, a = app(p, '../', mineAsk, { country: p.slug }), x = about(rank, p.name), b = body({ place: p, ...trip }), l = lines(b, firstDay, 5), top = advice(l, HOUR);
  const asked = rank.questions.filter((q) => q.picks.some((k) => plain(k.name) === p.name));
  const e = entity(p.name);
  page({ title: `${p.name} 다녀온 월요일 10시, 내 몸은 ${tenAt(p)} | ${NAME}`, desc: `${p.name} 시차 때문에 돌아온 첫 출근날 회의록이 언제 지렁이가 되는지 보여 줍니다. ${top.text}`, path: `${p.slug}/`, body: `${a.html}
<h2>AI가 ${josa(p.name, '을', '를')} 권하며 한 말</h2>${x.count ? `<p><a href="${gen(p.name)}">GenRank.com에서 ${josa(p.name, '은', '는')} 국가 지수 ${e ? `${e.rank}위` : '순위 밖'}</a>이고, ${measured}에 AI 답 ${x.count}편이 권했어요. 그 가운데 시차라는 말이 나온 답은 ${x.jetlag}편이에요.</p>${x.quote ? `<ul class="quotes"><li>“${esc(x.quote.text)}”<br><small>${modelName(x.quote.a.model)}, <a href="${ask(x.quote.a.q)}">${esc(qText(x.quote.a.q))}</a>, ${x.quote.a.week} 주</small></li></ul>` : ''}` : `<p>${measured}에 이 나라를 권한 AI 답은 없었어요. <a href="${SOURCE}">국가 지수</a>에서 다른 나라를 볼 수 있어요.</p>`}
${asked.length ? `<p>${asked.map((q) => `<a href="../q/${q.slug}/">${esc(q.text)}</a>`).join(', ')}</p>` : ''}${lands('../')}${method}${footer}</div></main>`, script: a.script });
  await og(`${p.slug}/`, sheetOf(p));
}
for (const q of rank.questions) {
  const picks = q.picks.flatMap((k) => { const p = PLACES.find((x) => x.name === plain(k.name)); return p ? [{ p, n: k.models.length }] : []; });
  const mine = (rank.answers ?? []).filter((a) => a.q === q.slug), jet = mine.filter((a) => a.jetlag);
  const worst = picks.reduce((a, x) => { const d = (p: Place) => Math.abs(body({ place: p, ...trip }).adapted); return d(x.p) > d(a.p) ? x : a; }, picks[0]!);
  const a0 = asks.find((a) => a.slug === q.slug)!, bad = byAsk.find((x) => x.key === q.slug), a = app(place(worstOf(a0)?.picks[0]) ?? worst?.p ?? italy, '../../', a0, { ask: q.slug });
  page({ title: `“${q.text}” AI 답대로 다녀온 월요일 | ${NAME}`, desc: `AI 6곳이 답한 나라에 다녀오면 첫 출근날 오전 10시에 내 몸은 몇 시일까요. ${bad ? `${bad.total}편 중 ${bad.worm}편은 회의록이 지렁이가 됩니다.` : ''}`, path: `q/${q.slug}/`, body: `${a.html}
<h2>“${esc(q.text)}”에 나온 나라</h2><p><a href="${ask(q.slug)}">GenRank.com 질문 원문</a>에 ${f.weeks}주 동안 AI가 한 답 ${mine.length}편 중 시차를 말한 답은 ${jet.length}편이에요. 아래 시각은 설날에 ${trip.end - trip.start + 1}일 다녀온 첫 출근날 오전 10시의 몸 시계예요. ${worst ? `${worst.p.name}에서 돌아온 몸이 가장 많이(${hours(Math.abs(body({ place: worst.p, ...trip }).adapted))}) 어긋나 있어요.` : ''}</p>
<ul class="quotes">${picks.map(({ p, n }) => `<li><a href="../../${p.slug}/"><b>${p.name}</b></a> 내 몸은 ${tenAt(p)}<br><small>AI 6곳 중 ${n}곳이 답함, <a href="${gen(p.name)}">GenRank.com ${p.name}</a>, ${rank.week} 주</small></li>`).join('')}</ul>${jet.length ? `<h2>시차를 말한 답</h2>${quotes(jet)}` : ''}${blame('../../')}${method}${footer}</div></main>`, script: a.script });
  await og(`q/${q.slug}/`, askSheet(a0, atTen, all));
}
if (existsSync(new URL('docs/demo.mp4', root))) {
  page({ title: `시연 영상 | ${NAME}`, desc: `${NAME}을 휴대폰 화면에서 직접 써 보는 영상입니다.`, path: 'demo/', body: `<header class="top pad">${logo('../')}</header><main class="pad"><h1>시연 영상</h1><p>이탈리아에 9일 다녀온 월요일의 회의록을 직접 써 봅니다.</p><video controls playsinline preload="metadata" poster="og.png" src="demo.mp4"></video><p><a href="../">직접 써 보기</a></p>${footer}</main>` });
  await og('demo/', sheetOf(italy));
  await copyFile(new URL('docs/demo.mp4', root), new URL('demo/demo.mp4', dist));
}
// 화면에 나오는 글자만 글꼴에 남긴다. 직접 적는 칸은 손글씨로 그리므로 기본 글꼴이면 된다.
const used = [...new Set(files.map((x) => x.html.replace(/<style>[\s\S]*?<\/style>/, '')).join('') + js + '일월화수목금토 0123456789밤새벽아침낮저녁')].filter((c) => c.charCodeAt(0) >= 32).join('');
const font = (await face('Regular', used)) + (await face('Bold', used));
await writeFile(new URL('font.css', dist), font);
for (const x of files) {
  const up = '../'.repeat(x.path.split('/').length - 1);
  await mkdir(new URL(x.path, dist), { recursive: true });
  await writeFile(new URL(`${x.path}index.html`, dist), x.html.replace('<style>@@FONT@@', `<link rel="stylesheet" href="${up}font.css"><style>`));
}
await mkdir(new URL('glyphs/', dist), { recursive: true });
for (const id of new Set(Object.keys(all).map(bundle))) await writeFile(new URL(`glyphs/${id}.json`, dist), JSON.stringify(Object.fromEntries(Object.entries(all).filter(([c]) => bundle(c) === id))));
await writeFile(new URL('latest.json', dist), JSON.stringify({ week: rank.week, total: f.total, span: measured, asks, said: says }));
await writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${slugs.map((u) => `<url><loc>${site}${u}</loc></url>`).join('')}</urlset>`);
await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`);
console.log(`${files.length}쪽, GenRank ${rank.week}, 글꼴 ${Math.round(font.length / 1024)}KB, 손글씨 ${Math.round(JSON.stringify(all).length / 1024)}KB, 처음 글자 ${Math.round(JSON.stringify(starter).length / 1024)}KB`);
