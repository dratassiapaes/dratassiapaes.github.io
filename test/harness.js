// Ambiente de teste: serve uma build local e SIMULA o Firebase (nunca toca na nuvem real).
// uso: const { abrir } = require('./harness'); const { page, erros, fechar } = await abrir({ dir, demo:true, viewport:'ipad' })
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const VP = { ipad: { width: 1180, height: 820 }, ipadv: { width: 820, height: 1180 }, iphone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
const TIPOS = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/json' };
const SENHA = 'senha-de-teste';
// nuvem de mentira (Firebase): docs = Map(caminho → { fields, updateTime }). Para conferir nos testes: nuvem.rows → [{ col, id, deleted, data }]
function criarNuvem() {
  return { docs: new Map(), relogio: Date.now(), senha: SENHA, uid: 'u1', email: 'teste@teste.com', sessao: 1, falha: null, pedidos: [],
    hora() { this.relogio = Math.max(this.relogio + 1, Date.now()); return new Date(this.relogio).toISOString().replace('Z', '000Z'); },
    get rows() { const p = `/clinicas/${this.uid}/registros/`; return [...this.docs].filter(([k]) => k.includes(p) && !k.includes('/partes/')).map(([k, d]) => { const f = d.fields, n = +f.n.integerValue; const t = n ? Array.from({ length: n }, (_, i) => this.docs.get(`${k}/partes/${f.h.stringValue}_${i}`)?.fields.t.stringValue).join('') : f.dados.stringValue; return { col: f.col.stringValue, id: f.id.stringValue, deleted: f.del.booleanValue, data: t ? JSON.parse(t) : null, partes: n, updateTime: d.updateTime }; }); } };
}
const jwt = n => 'x.' + Buffer.from(JSON.stringify({ iat: Math.floor(Date.now() / 1000), sub: n.uid })).toString('base64url') + '.x';
async function ligarMock(ctx, nuvem) {
  await ctx.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url()), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return r.continue();
    if (!/^(identitytoolkit|securetoken|firestore)\.googleapis\.com$/.test(u.hostname)) return r.abort();
    const J = (o, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: H, body: JSON.stringify(o) }).catch(() => {});
    const E = (st, status, message = status) => J({ error: { code: st, status, message } }, st);
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: H });
    const acao = u.pathname.split(':').pop(); nuvem.pedidos.push(acao);
    if (nuvem.falha && await nuvem.falha({ acao, u, q, E, J, r })) return;
    const sess = () => ({ idToken: jwt(nuvem), refreshToken: 'r' + nuvem.sessao, expiresIn: '3600', localId: nuvem.uid, email: nuvem.email });
    if (u.hostname[0] === 'i') {
      const b = q.postDataJSON();
      if (acao === 'signInWithPassword') return b.password === nuvem.senha ? J(sess()) : E(400, 'INVALID_ARGUMENT', 'INVALID_LOGIN_CREDENTIALS');
      if (acao === 'update') { nuvem.senha = b.password; nuvem.sessao++; return J(sess()); }
      return J({ email: b.email });
    }
    if (u.hostname[0] === 's') { const t = new URLSearchParams(q.postData()).get('refresh_token'); return t === 'r' + nuvem.sessao ? J({ id_token: jwt(nuvem), refresh_token: t, expires_in: '3600', user_id: nuvem.uid }) : E(400, 'INVALID_ARGUMENT', 'TOKEN_EXPIRED'); }
    const b = q.postDataJSON(), D = nuvem.docs, doc = n => ({ name: n, ...D.get(n), createTime: D.get(n).updateTime }), meu = n => n.includes(`/documents/clinicas/${nuvem.uid}/`);
    if (acao === 'commit') {
      if (q.postDataBuffer().length > 10485760 || b.writes.length > 500) return E(400, 'INVALID_ARGUMENT', 'commit grande demais');
      for (const w of b.writes) {
        const n = w.delete || w.update.name, at = D.get(n), c = w.currentDocument; if (!meu(n)) return E(403, 'PERMISSION_DENIED');
        if (w.update && Object.values(w.update.fields).reduce((a, f) => a + Buffer.byteLength(f.stringValue || '') + 16, 0) > 1048576) return E(400, 'INVALID_ARGUMENT', 'documento grande demais');
        if (c?.exists === false && at) return E(409, 'ALREADY_EXISTS'); if (c?.updateTime && !at) return E(404, 'NOT_FOUND'); if (c?.updateTime && at.updateTime.slice(0, 26) !== c.updateTime.slice(0, 26)) return E(400, 'FAILED_PRECONDITION');
      }
      const t = nuvem.hora(); for (const w of b.writes) { if (w.delete) { D.delete(w.delete); continue; } const f = { ...w.update.fields }; for (const x of w.updateTransforms || []) f[x.fieldPath] = { timestampValue: t }; D.set(w.update.name, { fields: f, updateTime: t }); }
      return J({ writeResults: b.writes.map(() => ({ updateTime: t })), commitTime: t });
    }
    const readTime = new Date(Math.max(nuvem.relogio, Date.now())).toISOString();
    if (acao === 'batchGet') return J(b.documents.map(n => D.has(n) ? { found: doc(n), readTime } : { missing: n, readTime }));
    if (acao === 'runQuery') {
      const pai = decodeURIComponent(u.pathname).replace(/^\/v1\//, '').replace(/:runQuery$/, '') + '/registros/', s = b.structuredQuery; if (!meu(pai)) return E(403, 'PERMISSION_DENIED');
      let l = [...D.keys()].filter(n => n.startsWith(pai) && !n.slice(pai.length).includes('/')).map(doc); const em = d => d.fields.em.timestampValue.slice(0, 26), ig = s.where?.fieldFilter; if (ig) l = l.filter(d => d.fields[ig.field.fieldPath].booleanValue === ig.value.booleanValue);
      l.sort((x, y) => em(x) < em(y) ? -1 : em(x) > em(y) ? 1 : x.name < y.name ? -1 : 1);
      if (s.startAt) { const [t, n] = s.startAt.values, T = t.timestampValue.slice(0, 26); l = l.filter(d => em(d) > T || (em(d) === T && (n ? d.name > n.referenceValue : s.startAt.before))); }
      l = l.slice(0, s.limit); return J(l.length ? l.map(document => ({ document, readTime })) : [{ readTime }]);
    }
    return E(404, 'NOT_FOUND');
  });
}
async function abrir({ dir, demo = true, viewport = 'ipad', nuvem = criarNuvem(), escala = 1, tema, login = true, nuvemLigada = true, semear = null, sw = 'block' } = {}) {
  const srv = http.createServer((q, s) => { let f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TIPOS[f.split('.').pop()] || 'text/plain' }); if (!e && nuvemLigada && f.endsWith('index.html')) b = b.toString().replace(/const NUVEM = \{[^}]*\}/, "const NUVEM = { apiKey: 'chave-teste', projectId: 'teste' }"); s.end(e ? '' : b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch({ args: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1;localhost'] }); const ctx = await br.newContext({ viewport: VP[viewport] || viewport, deviceScaleFactor: escala, hasTouch: viewport !== 'desktop', locale: 'pt-BR', timezoneId: 'America/Belem', serviceWorkers: sw });
  await ligarMock(ctx, nuvem); const page = await ctx.newPage(); const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message)); page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && erros.push('console: ' + m.text()));
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; const o = window.open; window.open = (...a) => { (window.__opened = window.__opened || []).push(a[0]); return null; }; });
  if (semear) { await page.goto(url + 'icon-180.png'); await semear(page); } // prepara o aparelho antes de o app abrir
  await page.goto(url); await page.waitForSelector('.gate form, #main');
  if (login && nuvemLigada) {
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
