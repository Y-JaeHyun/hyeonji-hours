import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { SEASONS, dayOf, longest, shortDay } from '../src/calendar.ts';
import { PLACES, type Place } from '../src/places.ts';
import { SOURCE, plain, type Rank } from '../src/rank.ts';
import { RULE, estimate, plan } from '../src/trip.ts';
import { esc, gap, hm, josa } from '../src/view.ts';

const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
const site = (process.env.SITE_URL ?? '').replace(/\/?$/, '/');
const rank: Rank | null = await readFile(new URL('data/genrank.json', root), 'utf8').then(JSON.parse, (e) => { if (e.code === 'ENOENT') return null; throw e; });
const css = await readFile(new URL('src/style.css', root), 'utf8');
const js = (await build({ entryPoints: [new URL('src/main.ts', root).pathname], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022' })).outputFiles[0]!.text;

const page = (title: string, desc: string, path: string, body: string, script = '') => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">${site === '/' ? '' : `<link rel="canonical" href="${site}${path}">`}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath fill='%23ffc21a' d='M0 0h10v10H0z'/%3E%3Cpath fill='%2333456f' d='M6 0h4v10H6z'/%3E%3C/svg%3E">
<style>${css}</style></head><body>${body}${script}</body></html>`;
const source = rank
  ? `<p>출처: <a id="source" href="${SOURCE}">GenRank.com</a> 국가 지수, ${rank.week} 주. AI 서비스가 추천 질문에 답한 나라를 그대로 쓰고, 현지 시간은 이 사이트가 계산했어요. 유럽처럼 한 나라가 아닌 답과 공항 정보를 넣지 않은 나라는 목록에 없어요.</p>`
  : '<p>GenRank.com 자료를 아직 연결하지 않은 빌드예요. 추천 정보 없이 계산만 보여 줘요.</p>';
const how = `<h2>어떻게 셌나</h2><p>인천에서 저녁 9시 30분(퇴근 후) 또는 아침 ${RULE.morning}시에 떠나 마지막 날 밤 ${RULE.home}시까지 돌아온다고 봐요. 도착 뒤 1시간 30분과 귀국편 ${RULE.leave}시간 전부터는 공항 시간으로 빼고, 현지 시각 아침 ${RULE.wake}시부터 밤 ${RULE.sleep}시까지를 깨어 있는 시간으로 세요.</p>
<p>비행시간은 대표 공항까지의 거리로 어림한 값이고 실제 항공편과 달라요. 환승으로 표시한 곳은 갈아타는 ${hm(RULE.stop)}을 더했어요. 직항은 계절마다 바뀌니 예매 전에 확인하세요. 시차 적응에 드는 시간은 빼지 않았어요.</p>`;

const home = page('연차 하루, 현지 몇 시간?', '2027년 연휴에 연차를 며칠 붙이면 여행지에서 깨어 있는 시간이 몇 시간인지, AI가 추천한 나라끼리 견줘 봅니다.', '', `<main>
<h1>연차 하루,<br>현지 몇 시간?</h1>
<p class="lead">며칠 쉬는지보다 거기서 몇 시간 깨어 있는지가 궁금할 때. 비행기와 공항, 자는 시간을 빼고 셌어요.</p>
<fieldset><legend>2027년 어느 연휴에 가나요?</legend><div id="seasons"></div></fieldset>
<div class="row"><div><span class="label">붙일 연차</span><div class="step"><button id="less" type="button" aria-label="연차 하루 빼기">−</button><output id="leave" aria-live="polite"></output><button id="more" type="button" aria-label="연차 하루 더하기">+</button></div></div>
<div class="checks"><label><input type="checkbox" id="evening">전날 퇴근하고 바로 떠나기</label><label><input type="checkbox" id="rest">마지막 날은 집에서 쉬기</label></div></div>
<div id="asks" hidden><label class="label" for="ask">AI에게 뭐라고 물었을 때?</label><select id="ask"></select></div>
<section class="result"><p id="when"></p><p id="spend"></p><p id="finding" aria-live="polite"></p>
<ul class="key"><li><i class="awake"></i>깨어 있는 현지</li><li><i class="asleep"></i>자는 현지</li><li><i class="port"></i>공항</li><li><i class="air"></i>비행</li></ul>
<ol id="list"></ol><button id="all" type="button" hidden></button></section>
${how}<h2>나라별 2027년 표</h2><p>${PLACES.map((p) => `<a href="${p.slug}/">${p.name}</a>`).join(', ')}</p></main><footer>${source}</footer>`,
  `<script type="application/json" id="rank">${JSON.stringify(rank).replace(/</g, '\\u003c')}</script><script>${js.replace(/<\/script/g, '<\\/script')}</script>`);

function country(p: Place): string {
  const f = estimate(p, dayOf('0701')), all = rank?.rankings.find((r) => plain(r.name) === p.name);
  const said = rank?.questions.flatMap((q) => { const x = q.picks.find((k) => plain(k.name) === p.name); return x ? [`<li>“${esc(q.text)}”에 AI ${q.models}곳 중 ${x.models.length}곳</li>`] : []; }) ?? [];
  const rows = SEASONS.map((s) => `<tr><th scope="row">${s.name}</th>${[0, 1, 2, 3].map((n) => { const b = longest(s, n), t = plan(b, p, { evening: true, rest: false }); return `<td>${t.awake ? `${t.awake}시간` : '-'}<br><small>${shortDay(b.start)}~${shortDay(b.end)}</small></td>`; }).join('')}</tr>`).join('');
  const name = `${p.name}${josa(p.name, '은', '는')}`;
  return page(`${p.name} 여행, 2027년 연휴에 가면 현지 몇 시간?`, `${name} 인천에서 ${p.city}까지 약 ${hm(f.out)}. 2027년 연휴마다 연차 0~3일로 현지에서 깨어 있는 시간을 계산했습니다.`, `${p.slug}/`, `<main>
<p style="margin-top:28px"><a href="../">다른 나라와 견주기</a></p><h1>${p.name}, 연휴에 가면 현지 몇 시간?</h1>
<p class="lead">${p.city}까지 약 ${hm(f.out)}${p.stop ? '(환승 포함)' : p.summer ? '(여름 직항 기준, 겨울에는 환승)' : ''}, 돌아올 때 약 ${hm(f.back)}. 1월 기준 ${gap(plan(longest(SEASONS[0], 0), p, { evening: false, rest: false }).diff)}. 전날 퇴근하고 떠날 때 현지에서 깨어 있는 시간이에요.</p>
<div class="scroll"><table><thead><tr><th scope="col">2027년</th>${[0, 1, 2, 3].map((n) => `<th scope="col">연차 ${n}일</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
${said.length ? `<h2>AI는 언제 ${p.name}${josa(p.name, '을', '를')} 추천하나</h2>${all ? `<p>국가 지수 ${all.rank}위예요.</p>` : ''}<ul>${said.join('')}</ul>` : ''}${how}</main><footer>${source}</footer>`);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await writeFile(new URL('index.html', dist), home);
for (const p of PLACES) {
  await mkdir(new URL(`${p.slug}/`, dist), { recursive: true });
  await writeFile(new URL(`${p.slug}/index.html`, dist), country(p));
}
await mkdir(new URL('demo/', dist), { recursive: true });
await copyFile(new URL('docs/demo.mp4', root), new URL('demo/demo.mp4', dist));
await writeFile(new URL('demo/index.html', dist), page('시연 영상: 연차 하루, 현지 몇 시간?', '연휴와 연차를 고르고 AI가 추천한 나라의 현지 시간을 견주는 39초 시연 영상입니다.', 'demo/', `<main>
<p style="margin-top:28px"><a href="../">직접 써 보기</a></p><h1>시연 영상</h1><p class="lead">추석 사흘과 연차 이틀을 더한 아흐레를 견줘 봅니다. 39초, 소리는 없어요.</p>
<video controls playsinline preload="metadata" src="demo.mp4" style="display:block;width:100%;max-width:420px;aspect-ratio:9/16;background:var(--ink)"></video></main><footer>${source}</footer>`));
if (site !== '/') {
  await writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'demo/', ...PLACES.map((p) => `${p.slug}/`)].map((u) => `<url><loc>${site}${u}</loc></url>`).join('')}</urlset>`);
  await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`);
}
console.log(`${PLACES.length + 2}쪽, GenRank ${rank ? rank.week : '연결 전'}`);
