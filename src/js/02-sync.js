/* ================= Nuvem: login + sincronização (Supabase REST) ================= */
const SYNC = { url: "https://fkrlcsdjhxwwyvmrdvxr.supabase.co", key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZrcmxjc2RqaHh3d3l2bXJkdnhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MDA3MzMsImV4cCI6MjEwODk3NjczM30.YEKePuzpJ2qX5yFxYz3qmnRKKArlAZU8dHb8SV6Gj78" };
const Cloud = {
  sess: null, busy: false, again: false, status: '', lastOk: '', pendentes: 0, _t: null,
  enabled: () => !!(SYNC.url && SYNC.key),
  on() { return this.enabled() && !!this.sess; },
  load() { try { this.sess = JSON.parse(localStorage.getItem('cs_sess') || 'null'); } catch { this.sess = null; } this.lastOk = localStorage.getItem('cs_ok') || ''; },
  persist() { this.sess ? localStorage.setItem('cs_sess', JSON.stringify(this.sess)) : localStorage.removeItem('cs_sess'); },

  /* ---------- autenticação ---------- */
  async auth(path, body) {
    const r = await fetch(SYNC.url + '/auth/v1/' + path, { method: 'POST', headers: { apikey: SYNC.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const m = j.error_description || j.msg || j.message || ''; throw new Error(/invalid login|invalid_grant|credentials/i.test(m) ? 'E-mail ou senha incorretos' : (m || 'Erro ' + r.status)); }
    return j;
  },
  setSess(j) { this.sess = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000, email: j.user?.email || this.sess?.email, uid: j.user?.id || this.sess?.uid }; this.persist(); },
  async login(email, password) { const j = await this.auth('token?grant_type=password', { email, password }); this.setSess(j); },
  async token() {
    if (!this.sess) throw new Error('Sem login');
    if (Date.now() > this.sess.exp) {
      try { this.setSess(await this.auth('token?grant_type=refresh_token', { refresh_token: this.sess.refresh })); }
      catch (e) { if (navigator.onLine && !/fetch|network|load/i.test(e.message)) { this.sess = null; this.persist(); Gate.show(); } throw e; }
    }
    return this.sess.access;
  },
  logout() { this.sess = null; this.persist(); localStorage.removeItem('cs_seq'); },
  async api(path, opt = {}) {
    const t = await this.token();
    const r = await fetch(SYNC.url + '/rest/v1/' + path, { ...opt, headers: { apikey: SYNC.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
    if (r.status === 401) this.sess.exp = 0;
    if (!r.ok) throw new Error('Servidor ' + r.status + ': ' + (await r.text()).slice(0, 160));
    const txt = await r.text(); return txt ? JSON.parse(txt) : null;
  },

  /* ---------- fila de alterações locais ---------- */
  mark(col, oid, del) {
    if (!this.on() || !DB.db) return;
    DB.db.transaction('outbox', 'readwrite').objectStore('outbox').put({ id: col + '|' + oid, col, oid, del: !!del, t: Date.now() + Math.random() });
    this.soon();
  },
  async markMany(list) {
    if (!this.on()) return;
    const tx = DB.db.transaction('outbox', 'readwrite'); const s = tx.objectStore('outbox');
    list.forEach(([col, oid, del]) => s.put({ id: col + '|' + oid, col, oid, del: !!del, t: Date.now() + Math.random() }));
    await DB.done(tx); this.soon(500);
  },
  async markAll() { const l = []; for (const c of COLS) (await DB.req(DB.db.transaction(c).objectStore(c).getAllKeys())).forEach(id => l.push([c, id, false])); await this.markMany(l); },
  soon(ms = 2500) { clearTimeout(this._t); this._t = setTimeout(() => this.sync(), ms); },

  async push() {
    const items = await DB.req(DB.db.transaction('outbox').objectStore('outbox').getAll());
    this.pendentes = items.length; if (!items.length) return 0;
    let batch = [], size = 0, n = 0;
    const flush = async () => {
      if (!batch.length) return;
      await this.api('registros?on_conflict=user_id,col,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(batch.map(b => b.row)) });
      const tx = DB.db.transaction('outbox', 'readwrite'); const s = tx.objectStore('outbox');
      for (const b of batch) { const cur = await DB.req(s.get(b.key)); if (cur && cur.t === b.t) s.delete(b.key); }
      await DB.done(tx); n += batch.length; this.pendentes -= batch.length; this.setStatus(); batch = []; size = 0;
    };
    for (const it of items) {
      let data = null;
      if (!it.del) data = it.col === 'photos' ? await DB.req(DB.db.transaction('photos').objectStore('photos').get(it.oid)) : DB.get(it.col, it.oid);
      const row = { user_id: this.sess.uid, col: it.col, id: it.oid, data: data || null, deleted: !data };
      const sz = JSON.stringify(row).length;
      if (batch.length && (size + sz > 2_000_000 || batch.length >= 300)) await flush();
      batch.push({ key: it.id, t: it.t, row }); size += sz;
    }
    await flush(); return n;
  },
  async pull(onProgress) {
    let seq = +localStorage.getItem('cs_seq') || 0, total = 0, mudouCfg = false;
    const pend = new Set((await DB.req(DB.db.transaction('outbox').objectStore('outbox').getAllKeys())));
    for (;;) {
      const rows = await this.api(`registros?select=col,id,data,deleted,seq&seq=gt.${seq}&order=seq.asc&limit=250`);
      for (const r of rows) {
        if (COLS.includes(r.col) && !pend.has(r.col + '|' + r.id)) { await DB.applyRemote(r.col, r.id, r.deleted ? null : r.data); if (r.col === 'settings') mudouCfg = true; }
        seq = Math.max(seq, +r.seq);
      }
      localStorage.setItem('cs_seq', seq); total += rows.length; onProgress?.(total);
      if (rows.length < 250) break;
    }
    return { total, mudouCfg };
  },
  async remoteEmpty() { return !(await this.api('registros?select=id&deleted=eq.false&limit=1')).length; },

  async sync() {
    if (!this.on()) return;
    if (this.busy) { this.again = true; return; }
    if (!navigator.onLine) { this.setStatus('offline'); return; }
    this.busy = true; this.setStatus('sync');
    try {
      await this.push();
      const { total, mudouCfg } = await this.pull();
      if (total) afterRemoteChange(mudouCfg);
      this.lastOk = new Date().toISOString(); localStorage.setItem('cs_ok', this.lastOk); this.setStatus('ok');
    } catch (e) { console.warn('sync', e); this.setStatus('erro', e.message); }
    finally { this.busy = false; if (this.again) { this.again = false; this.soon(800); } }
  },
  setStatus(st = this.status, msg = '') {
    this.status = st;
    const hora = this.lastOk ? new Date(this.lastOk).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    const t = !this.enabled() ? '' : !this.sess ? '☁️ Nuvem desconectada' : st === 'sync' ? '☁️ Sincronizando...' : st === 'offline' ? `☁️ Sem internet${this.pendentes ? ` · ${this.pendentes} alteração(ões) aguardando` : ''}` : st === 'erro' ? '⚠️ Falha ao sincronizar — tentará de novo' : `☁️ Sincronizado${hora ? ' às ' + hora : ''}`;
    $$('[data-sync]').forEach(el => { el.textContent = t; el.title = msg; });
  },
  start() {
    setInterval(() => this.sync(), 45000);
    addEventListener('online', () => this.sync());
    addEventListener('offline', () => this.setStatus('offline'));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.sync(); });
    this.sync();
  },
};
function afterRemoteChange(mudouCfg) {
  if (mudouCfg) { ensureSettings(); applyTheme(); buildShell(); render(); return; }
  const ae = document.activeElement;
  if ($('#modals .overlay') || (ae && ae.closest && ae.closest('#main') && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) { Cloud._pendRender = true; return; }
  refresh();
}
document.addEventListener('focusout', () => setTimeout(() => { if (Cloud._pendRender && !$('#modals .overlay') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) { Cloud._pendRender = false; refresh(); } }, 300));

/* ================= Tela de login da nuvem ================= */
const Gate = {
  el: null,
  show() {
    if (!Cloud.enabled() || this.el) return;
    const c = S()?.clinica || {};
    const el = this.el = document.createElement('div'); el.className = 'lock gate';
    el.innerHTML = `<div class="brand" style="flex-direction:column;text-align:center">${c.logoCompleto ? `<img class="logo-full" src="${c.logoCompleto}">` : ''}<small style="margin-top:10px">Entre para acessar seus pacientes em qualquer aparelho</small></div>
      <form class="card" style="width:min(380px,90vw);display:flex;flex-direction:column;gap:12px">
        <label class="fld"><span>E-mail</span><input name="email" type="email" autocomplete="username" required value="${esc(Cloud.sess?.email || localStorage.getItem('cs_email') || '')}"></label>
        <label class="fld"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
        <div class="err-t small" data-msg></div>
        <button class="btn primary" type="submit">Entrar</button>
        <button class="btn ghost sm" type="button" data-rec>Esqueci minha senha</button>
      </form>`;
    const f = $('form', el), msg = $('[data-msg]', el);
    f.onsubmit = async e => {
      e.preventDefault(); const email = f.email.value.trim(), senha = f.senha.value; msg.textContent = ''; const btn = $('[type=submit]', f); btn.disabled = true; btn.textContent = 'Entrando...';
      try { await Cloud.login(email, senha); localStorage.setItem('cs_email', email); await this.firstSync(msg); this.hide(); }
      catch (err) { Cloud.logout(); msg.textContent = /fetch|network|load/i.test(err.message) ? 'Sem conexão com a internet. Conecte e tente de novo.' : err.message; }
      finally { btn.disabled = false; btn.textContent = 'Entrar'; }
    };
    $('[data-rec]', el).onclick = async () => { const email = f.email.value.trim(); if (!email) { msg.textContent = 'Digite seu e-mail acima'; return; } try { await Cloud.auth('recover', { email }); msg.style.color = 'var(--ok)'; msg.textContent = 'Enviamos um link de nova senha para ' + email; } catch (e) { msg.textContent = e.message; } };
    document.body.appendChild(el);
  },
  hide() { this.el?.remove(); this.el = null; },
  async firstSync(msg) {
    msg.style.color = 'var(--muted)'; msg.textContent = 'Conectando à nuvem...';
    const vazio = await Cloud.remoteEmpty();
    if (vazio) { await Cloud.markAll(); msg.textContent = 'Enviando os dados deste aparelho...'; await Cloud.push(); }
    else {
      const temLocal = DB.all('patients').length > 0;
      if (!temLocal) { await DB.importAll({}, { silent: true }); localStorage.setItem('cs_seq', 0); }
      else await Cloud.markAll();
      await Cloud.push();
      await Cloud.pull(n => msg.textContent = `Baixando seus dados... ${n} registro(s)`);
    }
    ensureSettings(); if (!DB.all('procedures').length) seedProcedures();
    Cloud.lastOk = new Date().toISOString(); localStorage.setItem('cs_ok', Cloud.lastOk);
    applyTheme(); buildShell(); render(); Cloud.setStatus('ok');
    if (!S().onboarding) setTimeout(onboarding, 200);
  },
};
