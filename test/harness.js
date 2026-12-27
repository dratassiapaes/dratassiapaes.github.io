// Ambiente de teste: serve uma build local e SIMULA as duas nuvens, Supabase (padrão) e Firebase (nunca toca na nuvem real).
// uso: const { abrir } = require('./harness'); const { page, erros, fechar } = await abrir({ dir, demo:true, viewport:'ipad' })
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const VP = { ipad: { width: 1180, height: 820 }, ipadv: { width: 820, height: 1180 }, iphone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
const TIPOS = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/json' };
const SENHA = 'senha-de-teste';
// nuvem de mentira: criarNuvem('supabase' | 'firebase'). As duas existem sempre; "tipo" diz qual o app usa.
// Para conferir nos testes: nuvem.rows (ou nuvem.linhas(tipo)) → [{ col, id, deleted, data }] da conta atual
function criarNuvem(tipo = 'supabase') {
  return { tipo, supa: [], seq: 0, docs: new Map(), relogio: Date.now(), senha: SENHA, uid: 'u1', email: 'teste@teste.com', sessao: 1, falha: null, pedidos: [],
    hora() { this.relogio = Math.max(this.relogio + 1, Date.now()); return new Date(this.relogio).toISOString().replace('Z', '000Z'); },
    poe(x) { this.supa = this.supa.filter(y => !(y.user_id === x.user_id && y.col === x.col && y.id === x.id)); const l = { ...x, seq: ++this.seq, updated_at: this.hora() }; this.supa.push(l); return l; }, // como o servidor: toda gravação sobe seq
    get rows() { return this.linhas(this.tipo); },
    linhas(t) {
      if (t === 'supabase') return this.supa.filter(x => x.user_id === this.uid);
      const p = `/clinicas/${this.uid}/registros/`; return [...this.docs].filter(([k]) => k.includes(p) && !k.includes('/partes/')).map(([k, d]) => { const f = d.fields, n = +f.n.integerValue; const t = n ? Array.from({ length: n }, (_, i) => this.docs.get(`${k}/partes/${f.h.stringValue}_${i}`)?.fields.t.stringValue).join('') : f.dados.stringValue; return { col: f.col.stringValue, id: f.id.stringValue, deleted: f.del.booleanValue, data: t ? JSON.parse(t) : null, partes: n, updateTime: d.updateTime }; });
    } };
}
const jwt = n => 'x.' + Buffer.from(JSON.stringify({ iat: Math.floor(Date.now() / 1000), sub: n.uid })).toString('base64url') + '.x';
async function supabase(nuvem, r, q, u, H) {
  const J = (o, st = 200) => r.fulfill({ status: st, contentType: 'application/json', headers: H, body: o === null ? '' : JSON.stringify(o) }).catch(() => {}), E = (st, message, m2) => J(m2 ? { message: m2 } : { message, msg: message }, st), m = q.method(), P = u.searchParams;
  if (m === 'OPTIONS') return r.fulfill({ status: 200, headers: H });
  const acao = m + ' ' + u.pathname.split('/').pop(); nuvem.pedidos.push(acao); if (nuvem.falha && await nuvem.falha({ acao, u, q, E, J, r })) return;
  const user = { id: nuvem.uid, email: nuvem.email }, sess = () => ({ access_token: jwt(nuvem), refresh_token: 'r' + nuvem.sessao, expires_in: 3600, user }), b = q.postData() ? q.postDataJSON() : null, logado = q.headers().authorization?.startsWith('Bearer x.');
  if (u.pathname === '/auth/v1/token') {
    if (P.get('grant_type') === 'password') return b.password === nuvem.senha && b.email === nuvem.email ? J(sess()) : J({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
    return b.refresh_token === 'r' + nuvem.sessao ? J(sess()) : J({ error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }, 400);
  }
  if (u.pathname === '/auth/v1/recover') return J({});
  if (!logado) return J({ message: 'JWT' }, 401);
  if (u.pathname === '/auth/v1/user') { if (m === 'PUT') { if (b.password === nuvem.senha) return J({ error_code: 'same_password', msg: 'x' }, 422); nuvem.senha = b.password; } return J(user); }
  if (u.pathname === '/auth/v1/logout') return J(null, 204);
  if (u.pathname !== '/rest/v1/registros') return J({ message: 'rota' }, 404);
  const meu = { user_id: nuvem.uid }, sel = (P.get('select') || '').split(',').filter(Boolean), so = l => sel.length ? Object.fromEntries(sel.map(k => [k, l[k]])) : l;
  const cond = [...P].filter(([k]) => ['user_id', 'col', 'id', 'seq', 'deleted'].includes(k)).map(([k, v]) => { const i = v.indexOf('.'), op = v.slice(0, i), a = v.slice(i + 1); if (op === 'in') { const l = [...a.slice(1, -1).matchAll(/"((?:\\.|[^"\\])*)"|([^,]+)/g)].map(x => x[1]?.replace(/\\(.)/g, '$1') ?? x[2]); return x => l.includes(String(x[k])); } return x => op === 'eq' ? String(x[k]) === a : op === 'gt' ? x[k] > +a : op === 'lte' ? x[k] <= +a : (() => { throw new Error('filtro ' + v); })(); });
  const acha = () => nuvem.supa.filter(x => x.user_id === nuvem.uid && cond.every(f => f(x)));
  if (m === 'GET') return J(acha().sort((x, y) => x.seq - y.seq).slice(0, +(P.get('limit') || 1000)).map(so));
  if (m === 'PATCH') { const l = acha().map(x => nuvem.poe({ ...x, ...b })); return J(l.map(so)); }
  if (m === 'POST') {
    const pref = q.headers().prefer || '', out = []; if (b.some(x => x.user_id !== nuvem.uid)) return J({ message: 'row-level security' }, 403);
    for (const x of b) { const at = nuvem.supa.find(y => y.user_id === nuvem.uid && y.col === x.col && y.id === x.id); if (at && pref.includes('ignore-duplicates')) continue; if (at && !pref.includes('merge-duplicates')) return J({ message: 'duplicate key' }, 409); out.push(nuvem.poe({ ...meu, ...x })); }
    return pref.includes('representation') ? J(out.map(so), 201) : J(null, 201);
  }
}
async function ligarMock(ctx, nuvem) {
  await ctx.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url()), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return r.continue();
    if (u.hostname === 'teste.supabase.co') return supabase(nuvem, r, q, u, H);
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
      const pai = decodeURIComponent(u.pathname).replace(/^\/v1\//, '').replace(/:runQuery$/, '') + `/${b.structuredQuery.from[0].collectionId}/`, s = b.structuredQuery; if (!meu(pai)) return E(403, 'PERMISSION_DENIED');
      let l = [...D.keys()].filter(n => n.startsWith(pai) && !n.slice(pai.length).includes('/')).map(doc); const em = d => d.fields.em.timestampValue.slice(0, 26), ig = s.where?.fieldFilter; if (ig) l = l.filter(d => d.fields[ig.field.fieldPath].booleanValue === ig.value.booleanValue);
      l.sort((x, y) => em(x) < em(y) ? -1 : em(x) > em(y) ? 1 : x.name < y.name ? -1 : 1);
      if (s.startAt) { const [t, n] = s.startAt.values, T = t.timestampValue.slice(0, 26); l = l.filter(d => em(d) > T || (em(d) === T && (n ? d.name > n.referenceValue : s.startAt.before))); }
      l = l.slice(0, s.limit); return J(l.length ? l.map(document => ({ document, readTime })) : [{ readTime }]);
    }
    return E(404, 'NOT_FOUND');
  });
}
// troca a configuração real por uma de teste: o endereço da nuvem verdadeira nunca chega ao navegador de teste
function configurar(html, tipo) {
  const re = /const NUVEM = \{[\s\S]*?\n\};/; if (/const SYNC = \{ url: "https/.test(html)) return html.replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, 'https://teste.supabase.co'); // app anterior, usado para testar a passagem
  if (!re.test(html)) throw new Error('00-nuvem.js mudou de formato: ajuste configurar() no harness');
  const c = tipo ? { tipo, supabase: { url: 'https://teste.supabase.co', key: 'chave-teste' }, firebase: { apiKey: 'chave-teste', projectId: 'teste' } } : { tipo: 'supabase', supabase: { url: '', key: '' }, firebase: { apiKey: '', projectId: '' } };
  html = html.replace(re, () => `const NUVEM = ${JSON.stringify(c)};`).replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, 'https://teste.supabase.co'); return html;
}
async function abrir({ dir, demo = true, viewport = 'ipad', nuvem = criarNuvem(), escala = 1, tema, login = true, nuvemLigada = true, semear = null, sw = 'block', tipo = nuvem.tipo, toqueDuplo = false } = {}) {
  const serve = { tipo, dir }; // serve.tipo pode mudar no meio do teste, como numa atualização do app
  const srv = http.createServer((q, s) => { let f = path.join(serve.dir, decodeURIComponent(q.url.split('?')[0])); if (/[\\/]$/.test(f)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TIPOS[f.split('.').pop()] || 'text/plain' }); if (!e && f.endsWith('index.html')) b = configurar(b.toString(), nuvemLigada ? serve.tipo : ''); s.end(e ? '' : b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch({ args: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1;localhost'] }); const ctx = await br.newContext({ viewport: VP[viewport] || viewport, deviceScaleFactor: escala, hasTouch: viewport !== 'desktop', locale: 'pt-BR', timezoneId: 'America/Belem', serviceWorkers: sw });
  await ligarMock(ctx, nuvem); if (process.env.HOJE) await ctx.clock.install({ time: new Date(process.env.HOJE) }); /* domingo não tem agenda de exemplo: HOJE=2026-12-22T10:00 fixa um dia útil */ const page = await ctx.newPage(); const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message)); page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && erros.push('console: ' + m.text()));
  if (!toqueDuplo) await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { UI.toqueDuplo = 0; } catch {} })); // o robô toca mais rápido que uma pessoa; a proteção é testada em nucleo.js
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; const o = window.open; window.open = (...a) => { (window.__opened = window.__opened || []).push(a[0]); return null; }; });
  if (semear) { await page.goto(url + 'icon-180.png'); await semear(page); } // prepara o aparelho antes de o app abrir
  await page.goto(url); await page.waitForSelector('.gate form, #main');
  if (login && nuvemLigada) {
    await page.fill('.gate [name=email]', nuvem.email); await page.fill('.gate [name=senha]', nuvem.senha); await page.click('.gate [type=submit]'); await page.waitForSelector('.gate', { state: 'detached', timeout: 9000 }).catch(async () => { throw new Error('login travou: ' + await page.textContent('.gate').catch(() => '') + ' | ' + erros.join(' | ')); });
    await page.waitForTimeout(500);
    await page.evaluate(({ demo, tema }) => { S().onboarding = true; if (tema) S().tema = tema; saveS(); $$('#modals .overlay').forEach(o => o.remove()); applyTheme(); if (demo && !DB.all('patients').length) loadDemo(); render(); return Cloud.gravado?.(); }, { demo, tema }); // só segue com os exemplos já guardados no aparelho
  }
  const ir = async h => { await page.evaluate(h => { $$('#modals .overlay').forEach(o => o.remove()); location.hash = '#/' + h; }, h); await page.waitForTimeout(250); };
  // elementos que passam da borda direita da tela (fora de áreas com rolagem própria)
  const vazamentos = () => page.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#main *, #modals .modal *')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= W + 1) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) return false; return true; }).slice(0, 8).map(e => e.tagName + '.' + String(e.className.baseVal ?? e.className).slice(0, 40)); });
  return { page, ctx, url, erros, nuvem, serve, ir, vazamentos, fechar: async () => { await br.close(); srv.close(); } };
}
module.exports = { abrir, criarNuvem, VP };
