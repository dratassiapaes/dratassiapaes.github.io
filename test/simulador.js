// simulador: vários aparelhos, IndexedDB e nuvens em memória, código real do app
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = process.env.SRC || path.join(__dirname, '../src/js');
const arqs = fs.readdirSync(SRC).filter(f => f.endsWith('.js') && f !== '99-boot.js' && f !== '00-brand.js').sort();
const brand = fs.readFileSync(SRC + '/00-brand.js', 'utf8');
let CODE = brand + '\n' + arqs.map(f => fs.readFileSync(SRC + '/' + f, 'utf8')).join('\n') + '\n;globalThis.__x={DB,Cloud,Gate,Nuvens,SyncMerge,S,proc,AgProc,ensureSettings,seedProcedures,NUVEM,UI,Lock,procFab};';
const SCRIPT = new vm.Script(CODE, { filename: 'app.js' });
const sc = v => v === undefined ? undefined : structuredClone(v);
class Req { constructor() { this.onsuccess = this.onerror = null; } }
function mkIDB(lojas, ap) {
  const ger = ap.geracao = (ap.geracao || 0) + 1; ap.vida = undefined;
  const db = { objectStoreNames: { contains: n => n in lojas }, close() {}, createObjectStore(n) { lojas[n] ||= new Map(); return { createIndex() {} }; },
    transaction(ns, modo) {
      const q = [], tx = { error: null, objectStore(n) { return loja(n); }, abort() { morto = true; tx.onabort?.(); } }; let morto = false, fim = false;
      const ped = f => { const r = new Req(); q.push([r, f]); return r; };
      const passo = () => { if (morto || fim) return; const x = q.shift(); if (!x) { fim = true; tx.oncomplete?.(); return; } x[0].result = x[1](); x[0].onsuccess?.({ target: x[0] }); setImmediate(passo); };
      if (ap.vida !== undefined && ap.geracao === ger && --ap.vida < 0) ap.morreu?.(); else if (ap.geracao === ger) setImmediate(passo);
      const dentro = (k, rg) => !rg || (typeof rg === 'string' ? k === rg : k >= rg.a && k <= rg.b);
      const loja = n => { const m = lojas[n]; if (!m) throw new Error('loja ' + n); const ks = rg => [...m.keys()].filter(k => dentro(k, rg)).sort();
        const cur = (rg, campo) => { let l, i = 0; const r = new Req(); const vai = () => { l ||= ks(rg); const k = l[i++]; if (k === undefined) return null; return { key: campo ? m.get(k)[campo] : k, primaryKey: k, get value() { return sc(m.get(k)); }, delete() { m.delete(k); }, continue() { q.push([r, vai]); } }; }; q.push([r, vai]); return r; };
        return { get: k => ped(() => sc(m.get(k))), getKey: k => ped(() => m.has(k) ? k : undefined), getAll: rg => ped(() => ks(rg).map(k => sc(m.get(k)))), getAllKeys: rg => ped(() => ks(rg)), count: () => ped(() => m.size), put: o => { const c = sc(JSON.parse(JSON.stringify(o))); return ped(() => { m.set(c.id, c); return c.id; }); }, delete: k => ped(() => { m.delete(k); }), clear: () => ped(() => m.clear()), openCursor: rg => cur(rg), index: f => ({ getAll: v => ped(() => [...m.values()].filter(x => x[f] === v).map(sc)), openKeyCursor: () => cur(null, f) }) }; };
      return tx;
    } };
  return db;
}
function dom() { const f = function () {}; const p = new Proxy(f, { get(t, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === Symbol.iterator) return function* () {}; if (k === 'length') return 0; if (k === 'then') return undefined; if (k === 'querySelectorAll') return () => []; if (k === 'children' || k === 'childNodes') return []; if (k === 'activeElement' || k === 'firstChild') return null; if (k === 'textContent' || k === 'innerHTML' || k === 'tagName') return ''; if (k === 'hidden') return false; return k in t && typeof k === 'string' && ['prototype'].includes(k) ? t[k] : p; }, set: () => true, apply: () => p, construct: () => p, has: () => true }); return p; }
let agora = Date.parse('2026-12-20T10:00:00Z'); const rel = { set(s) { agora = Date.parse(s); }, get: () => agora };
class Nuvem { constructor(tipo) { this.tipo = tipo; this.m = new Map(); this.n = 0; this.falha = null; }
  prox() { this.n++; return this.tipo === 'supabase' ? this.n : new Date(agora).toISOString().replace('Z', '') + String(this.n).padStart(6, '0') + 'Z'; } }
class Aparelho {
  constructor(nome, sup, fb) { this.nome = nome; this.ls = {}; this.lojas = {}; this.nuv = { supabase: sup, firebase: fb }; this.skew = 0; }
  async abre(tipo) {
    const ls = this.ls, eu = this, lsP = new Proxy({ getItem: k => k in ls ? ls[k] : null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } }, { ownKeys: () => Object.keys(ls), getOwnPropertyDescriptor: (t, k) => k in ls ? { enumerable: true, configurable: true, value: ls[k] } : undefined });
    const D = dom(); const doc = new Proxy({ querySelector: s => /overlay|viewer|lock|gate/.test(s) ? null : D, querySelectorAll: () => [], activeElement: null, hidden: false, getElementById: () => D, createElement: () => D, addEventListener() {}, body: D, documentElement: D, scripts: [] }, { get: (t, k) => k in t ? t[k] : D, set: () => true });
    class Dt extends Date { constructor(...a) { a.length ? super(...a) : super(agora + eu.skew); } static now() { return agora + eu.skew; } }
    const ctx = { console: { log: console.log, warn: process.env.V ? console.log : () => {}, error: console.log }, document: doc, localStorage: lsP, sessionStorage: lsP, navigator: { onLine: true, userAgent: '', storage: {} }, location: { hash: '', pathname: '/', origin: 'x', protocol: 'https:', reload() {} }, history: { replaceState() {}, pushState() {} }, setTimeout: (f, ms) => { const t = setTimeout(f, ms > 1000 ? 1e8 : ms); t.unref?.(); return t; }, clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), MutationObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} }, ResizeObserver: class { observe() {} disconnect() {} }, Image: class {}, Blob, TextEncoder, TextDecoder, URL, URLSearchParams, crypto: globalThis.crypto, structuredClone, atob, btoa, fetch: async () => { throw new Error('sem rede'); }, IDBKeyRange: { bound: (a, b) => ({ a, b }) }, indexedDB: null, requestAnimationFrame: f => 0, innerHeight: 800, innerWidth: 1000, scrollY: 0, scrollTo() {}, AbortController, Date: Dt, Intl, getComputedStyle: () => D, confirm: () => true, alert() {}, HTMLElement: class {}, Element: class {}, Node: class {}, Event: class {}, CustomEvent: class {}, KeyboardEvent: class {}, performance };
    ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx); SCRIPT.runInContext(ctx); const x = ctx.__x; Object.assign(this, x); this.ctx = ctx;
    const { DB, Cloud, Nuvens, NUVEM } = x; NUVEM.tipo = tipo; ['patients', 'appointments', 'procedures', 'budgets', 'transactions', 'products', 'stockMoves', 'records', 'documents', 'facemaps', 'photos', 'settings', 'waitlist', 'tasks', 'plans', 'perio', 'packages', 'labs', 'sterilizations', 'leads', 'surveys', 'suppliers', 'cashClosings', 'logs', 'outbox', 'sombra', 'chegadas', 'conflitos', 'copias', 'atividades'].forEach(n => { this.lojas[n] ||= new Map(); }); DB.db = mkIDB(this.lojas, this); DB.open = async () => {};
    for (const t of ['supabase', 'firebase']) this.adap(Nuvens[t], this.nuv[t], t, x);
    vm.runInContext('UI.toast=()=>{};buildShell=()=>{};render=()=>{};applyTheme=()=>{};refresh=()=>{};onboarding=()=>{};Lock.show=()=>{};Lock.novaObrigatoria=async()=>{};Perfil.conferir=()=>{};Senha.vazada=async()=>false;Cloud.soon=()=>{};Cloud.setStatus=()=>{};Cloud.avisos=()=>{};', ctx);
    const T = D; x.Gate.tela = function () { this.el = T; return T; }; x.Gate.hide = function () { this.el = null; }; x.Gate.show = function () { eu.telaShow = (eu.telaShow || 0) + 1; }; x.Gate.perguntar = async (s) => { (eu.perg ||= []).push(s); return true; };
    await DB.loadAll(); const first = !DB.get('settings', 'main'); x.ensureSettings(); if (first) x.seedProcedures(); await Cloud.preparar(); await Cloud.gravado(); return this;
  }
  adap(ad, nv, tipo, x) {
    const eu = this, { Cloud, SyncMerge, COLS } = x, fb = tipo === 'firebase', chk = () => { if (nv.falha?.(eu)) { const e = new Error('rede'); e.rede = true; throw e; } };
    ad.pronto = () => true; ad.entrar = async email => { chk(); return { id: 'a.e30.b', refresh: 'r', dura: 1e9, email, uid: 'u-' + tipo + (email === 'x' ? '' : email) }; }; ad.sair = () => {}; ad.vazia = async () => { chk(); return ![...nv.m.values()].some(r => !r.deleted); };
    const linha = r => fb ? { col: r.col, id: r.id, deleted: r.deleted, txt: r.txt, em: r.em, ed: r.ed, de: r.de, h: r.h, n: 0, tam: 1, seq: r.seq } : ad.linha(Cloud, { col: r.col, id: r.id, data: r.txt ? JSON.parse(r.txt) : null, deleted: r.deleted, seq: r.seq, updated_at: r.em });
    ad.ler = async (C, meta, lim) => { chk(); const c = fb ? meta.pgs || '' : meta.cursor || 0, l = [...nv.m.values()].filter(r => r.seq > c).sort((a, b) => a.seq > b.seq ? 1 : -1).slice(0, lim); let rows = l.map(linha); if (fb) rows = await ad.completar(C, rows); return { rows, lidas: l.length, acabou: l.length < lim, meta: fb ? { pgs: l.at(-1)?.seq || c } : { cursor: Math.max(c, ...l.map(r => r.seq)) } }; };
    ad.buscar = async (C, ks) => { chk(); let rows = ks.map(k => nv.m.get(k)).filter(Boolean).map(linha); if (fb) rows = await ad.completar(C, rows); return { rows, faltam: ks.filter(k => !nv.m.has(k)) }; };
    ad.montar = (C, b) => { b.txt = b.data ? JSON.stringify(b.data) : ''; b.h = b.txt ? SyncMerge.hash(b.txt) : ''; b.n = 0; b.tam = b.peso = b.txt.length; b.q = 1; b.edf = b.ed ?? b.t + (C.sess?.skew || 0); };
    ad.enviar = async (C, l, conf) => { const mudou = [], ok = []; for (const b of l) { chk(); const at = nv.m.get(b.k); if (b.sh?.seq ? at?.seq !== b.sh.seq : at) { mudou.push(b); continue; } b.seq = nv.prox(); nv.m.set(b.k, { col: b.col, id: b.oid, deleted: !b.data, txt: b.txt, em: new Date(agora).toISOString(), ed: Math.round(b.edf), de: b.de, h: b.h, seq: b.seq }); ok.push(b); } if (ok.length) await conf(ok); return { mudou, recusados: [] }; };
  }
  put(c, o) { this.DB.put(c, JSON.parse(JSON.stringify(o))); return this.Cloud.gravado(); }
  async edita(c, id, m) { const o = JSON.parse(JSON.stringify(this.DB.get(c, id))); Object.assign(o, m); await this.put(c, o); }
  del(c, id) { this.DB.del(c, id); return this.Cloud.gravado(); }
  async sinc() { this.Gate.el = null; await this.Cloud.sync({ forcar: true }); if (this.Cloud.erro) throw new Error(this.nome + ': ' + this.Cloud.erro); }
  // primeira entrada numa nuvem já com a versão nova
  async entra(email = 'x') { await this.Cloud.login(email, 's'); this.Gate._antes = null; await this.Gate.concluir(dom()); await this.sinc(); await this.sinc(); }
  // troca de nuvem. buscar=false: "Seguir só com este aparelho"
  async muda({ buscar = true, entra = true } = {}) { await this.abre('firebase'); const C = this.Cloud; if (!C.mudou) throw new Error('não mudou'); if (buscar) { C.meta.dono ||= C.sess.uid; await C.salvarMeta(); await C.ciclo({ espera: true, soReceber: true }); await C.cfgAnterior?.().catch(() => {}); } await C.mudarNuvem(); this.ls.cs_mudou = '1'; if (entra) await this.entra(); }
  // deixa o aparelho como o app antigo deixava: sem sombra, só cs_seq
  comoAntigo() { this.ls.cs_seq = String(this.lojas.sombra.get('_meta').cursor || 0); delete this.ls.cs_nuvem; this.lojas.sombra.clear(); }
  conf() { return [...this.lojas.conflitos.values()].map(c => [c.col, c.oid, c.tipo, JSON.stringify(c.campos || '')].join(' ')); }
  v(c, id) { const o = this.lojas[c].get(id); return o && Object.fromEntries(Object.entries(o).filter(([k]) => !['id', 'atualizadoEm'].includes(k))); }
}
module.exports = { Aparelho, Nuvem, rel };
