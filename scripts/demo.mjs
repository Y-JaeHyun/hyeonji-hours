// 시연 영상과 README 그림을 dist/로 녹화한다. 쓰기: PW=<playwright가 있는 node_modules> node scripts/demo.mjs
import { createServer } from 'node:http';
import { readFile, readdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(process.env.PW + '/')('playwright');
const root = new URL('../', import.meta.url).pathname, type = { html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png' };
const host = `<!DOCTYPE html><meta charset="utf-8"><style>@import url(/font.css);body{margin:0;background:#17223f;overflow:hidden}#cap{height:210px;display:flex;align-items:center;padding:0 48px;color:#fff;font:700 46px/1.32 "Gothic A1";letter-spacing:-.03em;word-break:keep-all}iframe{border:0;width:470px;height:744px;transform:scale(2.298);transform-origin:0 0;background:#fdfdfb}#tap{position:fixed;width:70px;height:70px;margin:-35px;border-radius:50%;background:#c8372d66;border:5px solid #c8372d;opacity:0;transition:opacity .2s}</style><div id="cap"></div><iframe src="/" allow="clipboard-write"></iframe><div id="tap"></div>`;
const srv = createServer(async (q, r) => {
  let p = decodeURI(q.url.split('?')[0]);
  if (p === '/host') { r.setHeader('content-type', 'text/html'); return r.end(host); }
  if (p.endsWith('/')) p += 'index.html';
  try { const b = await readFile(root + 'dist' + p); r.setHeader('content-type', type[p.split('.').at(-1)] ?? 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); }
}).listen(8125);
const b = await chromium.launch(), dir = '/tmp/jireongi-video';
await rm(dir, { recursive: true, force: true });
for (const [name, w, h, u] of [['phone', 390, 844, '/'], ['small', 320, 568, '/peru/'], ['wide', 1280, 900, '/']]) {
  const g = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w > 1000 ? 1 : 2 });
  await g.goto('http://localhost:8125' + u); await g.waitForTimeout(1200);
  await g.screenshot({ path: `${root}docs/${name}.png` }); await g.close();
}
const size = { width: 1080, height: 1920 };
const c = await b.newContext({ viewport: size, recordVideo: { dir, size }, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'] });
const p = await c.newPage(), t0 = Date.now();
await p.goto('http://localhost:8125/host');
const f = p.frameLocator('iframe'), frame = () => p.frames()[1];
const say = async (t, ms) => { await p.evaluate((t) => { document.getElementById('cap').textContent = t; }, t); await p.waitForTimeout(ms); };
const tap = async (sel) => {
  const box = await f.locator(sel).boundingBox();
  await p.evaluate(([x, y]) => { const e = document.getElementById('tap'); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.opacity = 1; setTimeout(() => (e.style.opacity = 0), 450); }, [box.x + box.width / 2, box.y + box.height / 2]);
  await p.waitForTimeout(300);
};
// 확대한 iframe에서는 좌표 클릭이 어긋나 요소를 직접 누른다.
const press = (sel) => frame().evaluate((s) => document.querySelector(s).click(), sel);
const scroll = (sel, top) => frame().evaluate(([s, top]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - top, behavior: 'smooth' }), [sel, top]);
await say('설날에 이탈리아 9일. 돌아온 월요일 10시에 회의가 있어요.', 4200);
await scroll('#days', 8); await say('그 시간 내 몸은 새벽 2시 30분. 회의록이 지렁이가 됩니다.', 5200);
await say('시간을 누르면 그 줄의 회의를 직접 적을 수 있어요.', 900);
await tap('[data-hour="13"]'); await press('[data-hour="13"]'); await p.waitForTimeout(900);
await scroll('.mine', 60); await p.waitForTimeout(700);
await f.locator('#mine').fill(''); await f.locator('#mine').pressSequentially('본부장님 보고 자료', { delay: 110 }); await p.waitForTimeout(500);
await scroll('#days', 8); await say('본부장님 보고도 1시에는 이렇게 됩니다.', 3600);
await tap('#move'); await say('덜 졸린 시간으로 옮기자는 말을 바로 보내요.', 700); await press('#move'); await p.waitForTimeout(2600);
await say('목요일이면 오후부터 읽을 만해져요.', 500); await tap('[data-n="3"]'); await press('[data-n="3"]'); await p.waitForTimeout(3000);
await scroll('.book', 0); await say('미국은 반대예요. 아침이 또렷하고 저녁에 졸려요.', 900); await f.locator('#country').selectOption('usa'); await press('[data-n="0"]'); await p.waitForTimeout(700); await scroll('#days', 8); await p.waitForTimeout(3600);
await scroll('.count', 60); await say('AI는 이런 나라를 권하면서 시차가 크다고 말해 주지 않았어요.', 5200);
await scroll('.book', 0); await say('지렁이 회의록. 출처: GenRank.com', 3600);
console.log(((Date.now() - t0) / 1000).toFixed(1), '초');
await c.close(); await b.close(); srv.close();
const [v] = await readdir(dir);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${dir}/${v}`, '-ss', '0.4', '-c:v', 'libx264', '-crf', '24', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', `${root}docs/demo.mp4`]);
