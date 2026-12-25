// Ambiente de teste: serve uma build local e SIMULA o Supabase (nunca toca na nuvem real).
// uso: const { abrir } = require('./harness'); const { page, erros, fechar } = await abrir({ dir, demo:true, viewport:'ipad' })
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const VP = { ipad: { width: 1180, height: 820 }, ipadv: { width: 820, height: 1180 }, iphone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
const TIPOS = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/json' };
const SENHA = 'senha-de-teste';
function criarNuvem() { return { rows: [], seq: 0, senha: SENHA }; }
async function ligarMock(ctx, nuvem) {
  await ctx.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url());
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return r.continue();
    if (!u.hostname.endsWith('.supabase.co')) return r.abort();
    const J = (o, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const user = { id: 'u1', email: 'teste@teste.com' }, sess = { access_token: 't', refresh_token: 'r', expires_in: 3600, user };
    if (u.pathname.includes('/auth/v1/token')) { const b = q.postDataJSON(); if (u.search.includes('password') && b.password !== nuvem.senha) return J({ error_description: 'Invalid login credentials' }, 400); return J(sess); }
    if (u.pathname.includes('/auth/v1/user')) { if (q.method() === 'PUT') { const b = q.postDataJSON(); if (b.password) nuvem.senha = b.password; } return J(user); }
    if (u.pathname.includes('/auth/v1/')) return J({});
    if (u.pathname.includes('/rest/v1/registros')) {
      if (q.method() === 'POST') { for (const x of q.postDataJSON()) { nuvem.rows = nuvem.rows.filter(y => !(y.col === x.col && y.id === x.id)); nuvem.rows.push({ ...x, seq: ++nuvem.seq }); } return r.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' }, body: '' }); }
      const m = (u.searchParams.get('seq') || '').match(/gt\.(\d+)/); let l = nuvem.rows.filter(x => !m || x.seq > +m[1]).sort((a, b) => a.seq - b.seq);
      if (u.searchParams.get('deleted') === 'eq.false') l = l.filter(x => !x.deleted);
      return J(l.slice(0, +(u.searchParams.get('limit') || 250)));
    }
    return J({});
  });
}
async function abrir({ dir, demo = true, viewport = 'ipad', nuvem = criarNuvem(), escala = 1, tema, login = true } = {}) {
  const srv = http.createServer((q, s) => { let f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TIPOS[f.split('.').pop()] || 'text/plain' }); s.end(e ? '' : b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: VP[viewport] || viewport, deviceScaleFactor: escala, hasTouch: viewport !== 'desktop', locale: 'pt-BR', timezoneId: 'America/Belem', serviceWorkers: 'block' });
  await ligarMock(ctx, nuvem); const page = await ctx.newPage(); const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message)); page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && erros.push('console: ' + m.text()));
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; const o = window.open; window.open = (...a) => { (window.__opened = window.__opened || []).push(a[0]); return null; }; });
  await page.goto(url); await page.waitForSelector('.gate form, #main');
  if (login) {
    await page.fill('.gate [name=email]', 'teste@teste.com'); await page.fill('.gate [name=senha]', nuvem.senha); await page.click('.gate [type=submit]'); await page.waitForSelector('.gate', { state: 'detached', timeout: 9000 }).catch(async () => { throw new Error('login travou: ' + await page.textContent('.gate').catch(() => '') + ' | ' + erros.join(' | ')); });
    await page.waitForTimeout(500);
    await page.evaluate(({ demo, tema }) => { S().onboarding = true; if (tema) S().tema = tema; saveS(); $$('#modals .overlay').forEach(o => o.remove()); applyTheme(); if (demo && !DB.all('patients').length) loadDemo(); render(); }, { demo, tema });
  }
  const ir = async h => { await page.evaluate(h => { $$('#modals .overlay').forEach(o => o.remove()); location.hash = '#/' + h; }, h); await page.waitForTimeout(250); };
  // elementos que passam da borda direita da tela (fora de áreas com rolagem própria)
  const vazamentos = () => page.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#main *, #modals .modal *')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= W + 1) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) return false; return true; }).slice(0, 8).map(e => e.tagName + '.' + String(e.className.baseVal ?? e.className).slice(0, 40)); });
  return { page, ctx, url, erros, nuvem, ir, vazamentos, fechar: async () => { await br.close(); srv.close(); } };
}
module.exports = { abrir, criarNuvem, VP };
