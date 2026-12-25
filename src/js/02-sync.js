/* ================= Nuvem: login + sincronização (Firebase por REST) =================
   Como a sincronização evita perder dados:
   - cada gravação entra no aparelho JUNTO com a pendência de envio (mesma transação);
   - a "sombra" guarda a última versão que o servidor e este aparelho tinham em comum;
   - o envio só é aceito se o servidor ainda estiver nessa versão (precondição updateTime). Se outro aparelho
     mudou o registro antes, o app baixa a versão dele, junta campo a campo (sombra x aqui x lá) e reenvia.
     Só quando o MESMO campo mudou nos dois é que fica o mais recente, e o outro valor vai para
     "Alterações para conferir", de onde pode ser recuperado;
   - registro apagado num aparelho e editado em outro é mantido;
   - a posição de leitura é gravada na mesma transação dos dados recebidos.
   Servidor: clinicas/{uid}/registros/{col|id} com col, id, del, dados (JSON), em (hora do servidor), ed (hora da edição),
   h (conferência do conteúdo), n (número de partes) e tam. Conteúdo grande vai em .../partes/{h_0..}. */
const SYNC = { get key() { return NUVEM.apiKey; }, get projeto() { return NUVEM.projectId; }, auth: 'https://identitytoolkit.googleapis.com/v1/accounts:', renova: 'https://securetoken.googleapis.com/v1/token', dados: 'https://firestore.googleapis.com/v1/', ESPACO: 1073741824, JUNTO: 100000, LOTE: 6000000 };
const SYNC_NOMES = { patients: ['paciente', 'pacientes'], appointments: ['agendamento', 'agendamentos'], procedures: ['procedimento', 'procedimentos'], budgets: ['orçamento', 'orçamentos'], transactions: ['lançamento financeiro', 'lançamentos financeiros'], products: ['produto do estoque', 'produtos do estoque'], stockMoves: ['movimento de estoque', 'movimentos de estoque'], records: ['evolução', 'evoluções'], documents: ['documento', 'documentos'], facemaps: ['mapa facial', 'mapas faciais'], photos: ['foto', 'fotos'], settings: ['configuração', 'configurações'], waitlist: ['item da lista de espera', 'lista de espera'], tasks: ['tarefa', 'tarefas'], plans: ['plano de tratamento', 'planos de tratamento'], perio: ['periograma', 'periogramas'], packages: ['pacote', 'pacotes'], labs: ['serviço de laboratório', 'serviços de laboratório'], sterilizations: ['esterilização', 'esterilizações'], leads: ['contato', 'contatos'], surveys: ['pesquisa', 'pesquisas'], suppliers: ['fornecedor', 'fornecedores'], cashClosings: ['fechamento de caixa', 'fechamentos de caixa'] };
const SYNC_CAMPOS = { nome: 'Nome', celular: 'Celular', telefone: 'Telefone', email: 'E-mail', obs: 'Observações', data: 'Data', hora: 'Hora', status: 'Situação', valor: 'Valor', descricao: 'Descrição', duracao: 'Duração', nascimento: 'Nascimento', cpf: 'CPF', texto: 'Texto', titulo: 'Título', preco: 'Preço', custo: 'Custo', minimo: 'Mínimo', pagoEm: 'Pago em', forma: 'Forma de pagamento', vencimento: 'Vencimento', endereco: 'Endereço', anamnese: 'Anamnese', odontograma: 'Odontograma', itens: 'Itens', clinica: 'Clínica', agenda: 'Agenda', msgs: 'Mensagens', lotes: 'Lotes', qtd: 'Quantidade', tags: 'Etiquetas', regiao: 'Região', pontos: 'Pontos', r: 'Resposta', v: 'Resposta', d: 'Detalhe', faces: 'Faces', procedimentos: 'Procedimentos', autoLock: 'Bloqueio automático', tema: 'Aparência', pin: 'Senha do aparelho' };

/* ---------- comparação e junção de versões ---------- */
const SyncMerge = {
  hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); },
  obj: v => !!v && typeof v === 'object' && !Array.isArray(v),
  // textos enormes (imagens) viram uma impressão digital: a sombra fica pequena e continua comparável
  resumo(v) { if (typeof v === 'string') return v.length > 1500 ? `§${v.length}·${this.hash(v)}` : v; if (Array.isArray(v)) return v.map(x => this.resumo(x)); if (this.obj(v)) { const o = {}; for (const k of Object.keys(v).sort()) if (v[k] !== undefined) o[k] = this.resumo(v[k]); return o; } return v; },
  chave(v) { return JSON.stringify(this.resumo(v)); },
  igual(a, b) { return a === b || this.chave(a) === this.chave(b); },
  limpo(o) { if (!o) return null; const { atualizadoEm, _b, ...r } = o; return r; },
  mesmo(a, b) { return this.igual(this.limpo(a), this.limpo(b)); },
  chaveLista(...ls) {
    const todos = ls.flat(); if (!todos.length || !todos.every(x => this.obj(x))) return null;
    for (const f of [x => x.id, x => 'lote' in x && 'validade' in x ? (x.lote || '') + '|' + (x.validade || '') : undefined, x => x.nome]) if (ls.every(l => { const c = l.map(f); return c.every(k => k !== undefined && k !== null && k !== '') && new Set(c).size === c.length; })) return f;
    return null;
  },
  // cx: { base: há versão comum?, local: vence o local?, perdas: [] }
  junta(b, l, r, cx, cam = []) {
    if (this.igual(l, r)) return r;
    if (cx.base) { if (this.igual(b, l)) return r; if (this.igual(b, r)) return l; }
    else { if (l === undefined) return r; if (r === undefined) return l; }
    if (this.obj(l) && this.obj(r)) {
      const bo = this.obj(b) ? b : {}, out = {};
      for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = this.junta(bo[k], l[k], r[k], cx, [...cam, k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r)) {
      const ba = Array.isArray(b) ? b : [], f = this.chaveLista(l, r, ba);
      if (f) {
        const mb = new Map(ba.map(x => [f(x), x])), mr = new Map(r.map(x => [f(x), x])), out = [], vistos = new Set();
        for (const x of l) { const k = f(x); vistos.add(k); if (mr.has(k)) out.push(this.junta(mb.get(k), x, mr.get(k), cx, [...cam, { k }])); else if (!mb.has(k) || !this.igual(mb.get(k), x)) out.push(x); }
        for (const x of r) { const k = f(x); if (!vistos.has(k) && (!mb.has(k) || !this.igual(mb.get(k), x))) out.push(x); }
        return out;
      }
      const cj = a => new Set(a.map(x => this.chave(x))), sb = cj(ba), sl = cj(l), sr = cj(r);
      if ([...l, ...r].every(x => !x || typeof x !== 'object')) return [...l.filter(x => sr.has(this.chave(x)) || !sb.has(this.chave(x))), ...r.filter(x => !sl.has(this.chave(x)) && !sb.has(this.chave(x)))];
      if (cx.base && [...sb].every(k => sl.has(k) && sr.has(k))) return [...l, ...r.filter(x => !sl.has(this.chave(x)))]; // os dois só acrescentaram
    }
    // saldo de lote: soma as duas baixas em vez de escolher uma
    if (cam.length === 3 && cam[0] === 'lotes' && cam[2] === 'qtd' && [b, l, r].every(x => typeof x === 'number')) return +(l + r - b).toFixed(3);
    if (cam[0] === 'atualizadoEm') return String(l) > String(r) ? l : r;
    const [fica, sai] = cx.local ? [l, r] : [r, l];
    cx.perdas.push({ p: cam, ficou: fica ?? null, saiu: sai ?? null });
    return fica;
  },
  passo(o, k) { if (o == null) return undefined; if (!this.obj(k)) return o[k]; const f = Array.isArray(o) && this.chaveLista(o); return f ? o.find(x => f(x) === k.k) : undefined; },
};

const Cloud = {
  sess: null, busy: false, again: false, status: '', lastOk: '', pendentes: 0, conflitos: 0, vencida: false, erro: '', temNova: false, desconhecidas: 0,
  meta: { id: '_meta' }, _t: null, _ger: {}, _falhas: new Map(), _suja: false, _pend: null, _abas: new Map(), _pagina: 150, _canal: null, _uso: Date.now(),
  enabled: () => !!(SYNC.key && SYNC.projeto),
  on() { return this.enabled() && !!this.sess; },
  // anota pendências sempre que os dados pertencem a uma conta, mesmo com a sessão vencida
  rastreia() { return this.enabled() && !!(this.sess || this.meta.dono); },
  load() { try { this.sess = JSON.parse(localStorage.getItem('cs_conta') || 'null'); } catch { this.sess = null; } this.lastOk = localStorage.getItem('cs_ok') || ''; },
  persist() { this.sess ? localStorage.setItem('cs_conta', JSON.stringify(this.sess)) : localStorage.removeItem('cs_conta'); },
  async preparar() {
    if (localStorage.getItem('cs_sess')) { localStorage.removeItem('cs_sess'); localStorage.removeItem('cs_ok'); } // sessão da nuvem antiga: os dados do aparelho ficam
    localStorage.removeItem('cs_seq'); this.load();
    this.meta = (await DB.req(DB.db.transaction('sombra').objectStore('sombra').get('_meta'))) || { id: '_meta' };
    const sig = COLS.join();
    if (this.meta.cols !== sig) { this.meta.cols = sig; this.meta.lo = ''; this.meta.pg = null; } // esta versão conhece coleções novas: relê tudo
    await this.salvarMeta();
    try { this._canal = new BroadcastChannel('clinica-studio'); this._canal.onmessage = e => this.deOutraAba(e.data); } catch {}
    addEventListener('storage', e => { if (e.key !== 'cs_conta') return; this.load(); if (!this.sess) this.venceu(); });
    await this.contar();
  },
  salvarMeta() { const tx = DB.db.transaction('sombra', 'readwrite'); tx.objectStore('sombra').put(this.meta); return DB.done(tx); },

  /* ---------- rede e autenticação ---------- */
  async pedir(url, opt = {}, ms = 40000) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); // sem isto, um pedido travado parava a sincronização
    // informa só o endereço do site (sem a página), para que a chave possa ser restrita a este domínio
    try { const r = await fetch(url, { ...opt, signal: ac.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'strict-origin' }); const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch {} return { ok: r.ok, status: r.status, j }; }
    catch (e) { const x = new Error('Sem conexão com a internet. Conecte e tente de novo.'); x.rede = true; throw x; }
    finally { clearTimeout(t); }
  },
  erroDe(r) { const o = (Array.isArray(r.j) ? r.j[0] : r.j)?.error || {}; const e = new Error(o.message || (typeof o === 'string' ? o : '') || 'Erro ' + r.status); e.status = r.status; e.cod = o.status || ''; return e; },
  async auth(acao, body) {
    const r = await this.pedir(`${SYNC.auth}${acao}?key=${encodeURIComponent(SYNC.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(acao === 'sendOobCode' ? { 'X-Firebase-Locale': 'pt-BR' } : {}) }, body: JSON.stringify(body) });
    if (r.ok) return r.j || {};
    const e = this.erroDe(r), c = e.message; e.cod = c.split(/[ :]/)[0];
    const T = { INVALID_LOGIN_CREDENTIALS: 'E-mail ou senha incorretos.', INVALID_PASSWORD: 'E-mail ou senha incorretos.', EMAIL_NOT_FOUND: 'E-mail ou senha incorretos.', INVALID_EMAIL: 'Confira o e-mail digitado.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.', RESET_PASSWORD_EXCEED_LIMIT: 'Muitos pedidos de link. Espere um pouco e tente de novo.', USER_DISABLED: 'Esta conta foi desativada.', WEAK_PASSWORD: 'Essa senha é fraca. Escolha outra.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Essa senha é fraca. Escolha outra.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Por segurança, saia, entre de novo e troque a senha em seguida.', TOKEN_EXPIRED: 'Sua sessão terminou. Entre de novo.', INVALID_ID_TOKEN: 'Sua sessão terminou. Entre de novo.', OPERATION_NOT_ALLOWED: 'A entrada por e-mail e senha não está ligada na nuvem.', PASSWORD_LOGIN_DISABLED: 'A entrada por e-mail e senha não está ligada na nuvem.' };
    e.message = T[e.cod] || (r.status === 429 ? T.TOO_MANY_ATTEMPTS_TRY_LATER : r.status >= 500 ? 'O servidor está indisponível no momento. Tente de novo em instantes.' : /api key/i.test(c) ? 'A chave da nuvem não foi aceita. Confira a configuração.' : 'Não foi possível entrar (' + e.cod + ').');
    throw e;
  },
  setSess({ id, refresh, dura, email, uid: u }) {
    // diferença entre o relógio do aparelho e o do servidor
    let skew = 0; try { const iat = JSON.parse(atob(id.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).iat; if (iat) skew = iat * 1000 - Date.now(); } catch {}
    this.sess = { access: id, refresh, exp: Date.now() + ((+dura || 3600) - 60) * 1000, email: email || this.sess?.email, uid: u || this.sess?.uid, skew: Math.abs(skew) > 5000 ? skew : 0 };
    this.vencida = false; this.persist();
  },
  async login(email, password) { const j = await this.auth('signInWithPassword', { email, password, returnSecureToken: true }); this.setSess({ id: j.idToken, refresh: j.refreshToken, dura: j.expiresIn, email: j.email || email, uid: j.localId }); },
  async token() {
    if (!this.sess) throw new Error('Sem login');
    if (Date.now() <= this.sess.exp) return this.sess.access;
    this._renova ||= (async () => {
      const velho = this.sess.refresh; this.load(); if (this.sess && this.sess.refresh !== velho && Date.now() <= this.sess.exp) return; // outra aba já renovou
      const r = await this.pedir(`${SYNC.renova}?key=${encodeURIComponent(SYNC.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(velho)}` });
      if (!r.ok) { const e = this.erroDe(r); if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.message)) this.venceu(); throw e; } // só sai quando o servidor recusa; falha passageira não derruba
      this.setSess({ id: r.j.id_token, refresh: r.j.refresh_token, dura: r.j.expires_in, uid: r.j.user_id });
    })().finally(() => { this._renova = null; });
    await this._renova; if (!this.sess) throw new Error('Sem login'); return this.sess.access;
  },
  venceu() {
    this.sess = null; this.vencida = true; this.persist(); this.setStatus();
    if (!this.ocupado()) Gate.show('Sua sessão terminou. Entre de novo para continuar: nada do que você fez se perdeu.');
  },
  // o Google encerra as sessões dos outros aparelhos quando a senha muda; a resposta traz a sessão nova deste
  async trocarSenha(nova) {
    const j = await this.auth('update', { idToken: await this.token(), password: nova, returnSecureToken: true });
    if (j.idToken) this.setSess({ id: j.idToken, refresh: j.refreshToken, dura: j.expiresIn, email: j.email, uid: j.localId });
    localStorage.removeItem('cs_trocar'); Ativ.add('Senha da conta trocada');
  },
  logout() { this.sess = null; this.vencida = false; this.persist(); },
  raiz() { return `projects/${SYNC.projeto}/databases/(default)/documents`; },
  casa() { return `${this.raiz()}/clinicas/${this.sess.uid}`; },
  async api(caminho, body) {
    for (let v = 0; ; v++) {
      const t = await this.token(), r = await this.pedir(SYNC.dados + caminho, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, 90000);
      if (r.status === 401 && !v && this.sess) { this.sess.exp = 0; continue; }
      const e = r.ok && !(Array.isArray(r.j) && r.j[0]?.error) ? null : this.erroDe(r); if (!e) return r.j;
      if (e.status === 429 || e.cod === 'RESOURCE_EXHAUSTED') { const n = Math.min(4, (this._cotaN || 0) + 1); this._cotaN = n; localStorage.setItem('cs_cota', Date.now() + n * 15 * 60000); e.cota = true; } // espera 15, 30, 45 e 60 min
      if (e.cod === 'ABORTED' && v < 3) { await new Promise(s => setTimeout(s, 400 * (v + 1))); continue; }
      throw e;
    }
  },
  vinculado() { return !!this.sess && this.meta.dono === this.sess.uid; },
  cota() { return Math.max(0, (+localStorage.getItem('cs_cota') || 0) - Date.now()); },

  /* ---------- gravação local ---------- */
  item: (col, oid, del) => ({ id: col + '|' + oid, col, oid, del: !!del, t: Date.now() + Math.random() }),
  // grava (ou apaga, com obj nulo) o registro e a pendência na mesma transação
  gravar(c, id, obj, resta = 1) {
    const k = c + '|' + id; this._ger[k] = (this._ger[k] || 0) + 1; this._suja = false;
    const falhou = e => {
      if (resta) { DB.open().then(() => this.gravar(c, id, obj, 0), () => this.gravar(c, id, obj, 0)); return; }
      console.error('gravar', c, e); this._falhas.set(k, { c, id, obj }); this.setStatus();
      UI.toast(/quota/i.test(e?.name || '') ? 'A memória do aparelho está cheia: a última alteração ainda não foi salva.' : 'A última alteração ainda não foi salva neste aparelho. Vou tentar de novo.', 'err');
    };
    try {
      const marca = this.rastreia(), tx = DB.db.transaction(marca ? [c, 'outbox'] : [c], 'readwrite');
      obj ? tx.objectStore(c).put(obj) : tx.objectStore(c).delete(id);
      if (marca) tx.objectStore('outbox').put(this.item(c, id, !obj));
      tx.onabort = () => falhou(tx.error);
      tx.oncomplete = () => { if (this._falhas.delete(k)) this.setStatus(); this._canal?.postMessage([k]); if (marca) this.contar(); };
      if (marca) this.soon();
    } catch (e) { if (e.name === 'DataCloneError' || e.name === 'DataError') throw e; falhou(e); }
  },
  async markAll() {
    const tx = DB.db.transaction([...COLS, 'outbox'], 'readwrite'), fim = DB.done(tx);
    for (const c of COLS) (await DB.req(tx.objectStore(c).getAllKeys())).forEach(id => tx.objectStore('outbox').put(this.item(c, id, false)));
    await fim;
  },
  async limparLocal() {
    const n = [...COLS, 'outbox', 'sombra', 'chegadas', 'conflitos', 'copias', 'atividades'], tx = DB.db.transaction(n, 'readwrite'), fim = DB.done(tx);
    n.forEach(c => tx.objectStore(c).clear()); this.meta = { id: '_meta', cols: COLS.join() }; tx.objectStore('sombra').put(this.meta);
    await fim; await DB.loadAll(); this._falhas.clear();
  },
  contar: debounce(async function () { try { const tx = DB.db.transaction(['outbox', 'conflitos']); Cloud.pendentes = await DB.req(tx.objectStore('outbox').count()); Cloud.conflitos = await DB.req(DB.db.transaction('conflitos').objectStore('conflitos').count()); Cloud.setStatus(); } catch {} }, 60),
  soon(ms = 1800) { clearTimeout(this._t); this._t = setTimeout(() => this.sync(), ms); },

  /* ---------- a tela está em uso? (janela aberta, campo em foco ou digitado e ainda não salvo) ---------- */
  ocupado() { const a = document.activeElement; return !!($('#modals .overlay') || $('.viewer,.an-tela,.crm-kiosk') || this._suja || (a?.closest?.('#main') && /INPUT|TEXTAREA|SELECT/.test(a.tagName))); },
  async ocioso() {
    if (this.ocupado()) return;
    if (this.vencida && !this.sess) return Gate.show('Sua sessão terminou. Entre de novo para continuar: nada do que você fez se perdeu.');
    if (this._abas.size) { const m = [...this._abas.keys()]; this._abas.clear(); await this.deOutraAba(m); }
    if (!this.busy && this.on() && await DB.req(DB.db.transaction('chegadas').objectStore('chegadas').count())) this.soon(50);
    if (this._pend) { const p = this._pend; this._pend = null; afterRemoteChange(p.cfg); }
  },
  async deOutraAba(chaves) {
    if (this.ocupado()) { chaves.forEach(k => this._abas.set(k, 1)); return; }
    let cfg = false;
    for (const k of chaves) { const i = k.indexOf('|'), c = k.slice(0, i), id = k.slice(i + 1); if (!COLS.includes(c) || LAZY.includes(c)) continue; this.noCache(c, id, await DB.req(DB.db.transaction(c).objectStore(c).get(id))); if (c === 'settings') cfg = true; }
    this.contar(); afterRemoteChange(cfg);
  },
  // atualiza o MESMO objeto em memória: quem já o tem em mãos não grava uma versão velha por cima
  noCache(c, id, o) {
    if (LAZY.includes(c)) return; const l = DB.cache[c], i = l.findIndex(x => x.id === id);
    if (!o) { if (i >= 0) l.splice(i, 1); return; }
    if (i < 0) { l.push(o); return; }
    const a = l[i]; for (const k of Object.keys(a)) if (!(k in o)) delete a[k]; Object.assign(a, o);
  },

  /* ---------- formato do servidor ---------- */
  // hora do servidor com 9 casas, para comparar como texto
  hora: t => t ? t.replace(/(?:\.(\d+))?Z$/, (m, d) => '.' + (d || '').padEnd(9, '0') + 'Z') : '',
  nomeDoc(k) { return `${this.casa()}/registros/${k.replace(/[\/%]/g, encodeURIComponent)}`; },
  deDoc(d) { const f = d.fields || {}, n = x => +(f[x]?.integerValue || 0); return { col: f.col?.stringValue || '', id: f.id?.stringValue || '', deleted: !!f.del?.booleanValue, txt: f.dados?.stringValue || '', em: this.hora(f.em?.timestampValue || d.updateTime), ed: n('ed'), h: f.h?.stringValue || '', n: n('n'), tam: n('tam'), seq: this.hora(d.updateTime), nome: d.name }; },
  async buscar(nomes) { const out = []; for (let i = 0; i < nomes.length; i += 100) out.push(...((await this.api(this.raiz() + ':batchGet', { documents: nomes.slice(i, i + 100) })) || [])); return out; },
  // junta as partes e confere o conteúdo. O que não conferir fica anotado para nova tentativa: nunca some em silêncio
  async completar(rows) {
    const s = DB.db.transaction('sombra').objectStore('sombra'), sh = await Promise.all(rows.map(r => DB.req(s.get(r.col + '|' + r.id)))), out = [], tx = new Map();
    rows = rows.filter((r, i) => !(sh[i]?.seq >= r.seq)); // já conhecidos: não baixa de novo
    const pedacos = rows.flatMap(r => r.deleted || !COLS.includes(r.col) ? [] : Array.from({ length: r.n }, (_, i) => `${r.nome}/partes/${r.h}_${i}`));
    for (let i = 0; i < pedacos.length; i += 8) for (const x of (await this.api(this.raiz() + ':batchGet', { documents: pedacos.slice(i, i + 8) })) || []) if (x.found) tx.set(x.found.name, x.found.fields?.t?.stringValue || '');
    this.meta.refazer ||= [];
    for (const r of rows) {
      const k = r.col + '|' + r.id;
      if (COLS.includes(r.col) && !r.deleted) {
        if (r.n) r.txt = Array.from({ length: r.n }, (_, i) => tx.get(`${r.nome}/partes/${r.h}_${i}`) || '').join('');
        try { if (SyncMerge.hash(r.txt) !== r.h) throw 0; r.data = JSON.parse(r.txt); } catch { if (!this.meta.refazer.includes(k)) this.meta.refazer.push(k); continue; }
      }
      this.meta.refazer = this.meta.refazer.filter(x => x !== k); delete r.txt; out.push(r);
    }
    return out;
  },

  /* ---------- recebimento ---------- */
  async aplicar(rows, { meta, usando = false } = {}) {
    this.desconhecidas += rows.filter(r => !COLS.includes(r.col)).length;
    rows = rows.filter(r => COLS.includes(r.col) && r.id); const M = SyncMerge, mudou = [];
    const tx = DB.db.transaction([...new Set(rows.map(r => r.col)), 'outbox', 'sombra', 'chegadas', 'conflitos'], 'readwrite'), fim = DB.done(tx); fim.catch(() => {});
    const st = n => tx.objectStore(n), ger = rows.map(r => this._ger[r.col + '|' + r.id] || 0);
    const lidos = await Promise.all(rows.map(r => { const k = r.col + '|' + r.id; return Promise.all([DB.req(st('sombra').get(k)), DB.req(st('outbox').get(k)), DB.req(st(r.col).get(r.id)), DB.req(st('chegadas').get(k))]); }));
    // daqui até o fim é tudo síncrono: nenhuma edição da tela entra no meio
    rows.forEach((r, i) => {
      const k = r.col + '|' + r.id, [sh, ob, loc, est] = lidos[i], seq = r.seq;
      if ((sh && sh.seq >= seq) || (est && est.seq > seq)) { if (est && est.seq <= (sh?.seq || '')) st('chegadas').delete(k); return; }
      const rem = r.deleted ? null : { ...(r.data || {}), id: r.id };
      const igualAqui = loc && rem ? M.mesmo(loc, rem) : !loc && !rem;
      // registro em uso na tela ou alterado neste instante: guarda a novidade e junta depois
      if (!igualAqui && ((usando && loc) || (this._ger[k] || 0) !== ger[i])) { st('chegadas').put({ ...r, id: k, oid: r.id }); return; }
      st('chegadas').delete(k);
      const grava = o => { o ? st(r.col).put(o) : st(r.col).delete(r.id); this.noCache(r.col, r.id, o); mudou.push(k); };
      const pronto = () => { if (ob) st('outbox').delete(k); };
      const anota = (tipo, x = {}) => st('conflitos').put({ id: uid(), quando: new Date().toISOString(), col: r.col, oid: r.id, tipo, nome: this.rotulo(r.col, loc || rem), ...x });
      const quandoLa = Math.min(r.ed || Infinity, Date.parse(r.em) || Infinity), base = sh?.data;
      if (igualAqui) pronto();
      else if (!ob) grava(rem);
      else if (!loc) { // apagado aqui
        if (base && M.mesmo(base, rem)) { /* lá continua igual: a exclusão segue para envio */ }
        else { grava(rem); pronto(); anota('apagado-aqui'); }
      } else if (!rem) { // editado aqui, apagado lá: mantém e reenvia, a não ser que a cópia daqui seja mais velha que a exclusão
        if (!sh && (Date.parse(loc.atualizadoEm) || 0) < quandoLa) { grava(null); pronto(); } else if (base) anota('apagado-la');
      } else {
        const cx = { base: !!base, local: !base && r.col === 'settings' ? false : (base ? ob.t : Date.parse(loc.atualizadoEm) || 0) + (this.sess?.skew || 0) >= quandoLa, perdas: [] }, m = M.junta(base, loc, rem, cx);
        const p = cx.perdas.filter(x => !['atualizadoEm', 'ultimoBackup'].includes(x.p[0])); if (p.length && (base || r.col !== 'settings')) anota('campos', { campos: p });
        if (!M.mesmo(m, loc)) grava(m); if (M.mesmo(m, rem)) pronto();
      }
      st('sombra').put({ id: k, seq, data: M.resumo(M.limpo(rem)), h: r.h, n: r.n, tam: r.tam });
    });
    const nova = { ...this.meta, ...(meta || {}) }; st('sombra').put(nova);
    await fim; this.meta = nova;
    if (mudou.length) this._canal?.postMessage(mudou);
    return { n: mudou.length, cfg: mudou.some(k => k.startsWith('settings|')) };
  },
  consulta(ini, limite) {
    return this.api(this.casa() + ':runQuery', { structuredQuery: { from: [{ collectionId: 'registros' }], orderBy: [{ field: { fieldPath: 'em' }, direction: 'ASCENDING' }, { field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], ...(ini ? { startAt: { values: [{ timestampValue: ini.em }, ...(ini.nome ? [{ referenceValue: ini.nome }] : [])], before: !ini.nome } } : {}), limit: limite } });
  },
  /* A hora "em" é do servidor, mas duas gravações simultâneas podem aparecer fora de ordem. Por isso a próxima leitura
     recomeça 60 s antes da anterior (meta.lo); o que já é conhecido é ignorado. Dentro de uma leitura longa, a posição
     exata (em, nome) fica em meta.pg, para continuar de onde parou sem pular empates. */
  async pull(onProgress) {
    const tot = { n: 0, cfg: false }, soma = r => { tot.n += r.n; tot.cfg ||= r.cfg; };
    if (!this.ocupado()) { const est = await DB.req(DB.db.transaction('chegadas').objectStore('chegadas').getAll()); if (est.length) soma(await this.aplicar(est.map(e => ({ ...e, id: e.oid })))); }
    if (this.meta.refazer?.length) { const l = await this.buscar(this.meta.refazer.slice(0, 20).map(k => this.nomeDoc(k))); soma(await this.aplicar(await this.completar(l.filter(x => x.found).map(x => this.deDoc(x.found))), { usando: this.ocupado() })); }
    for (let lidas = 0; ;) {
      const pg = this.meta.pg, lim = this._pagina; let res;
      try { res = (await this.consulta(pg || (this.meta.lo ? { em: this.meta.lo } : null), lim)) || []; }
      catch (e) { if (e.rede && navigator.onLine && lim > 8) { this._pagina = Math.ceil(lim / 3); continue; } throw e; } // página pesada demais para a conexão: pede menos
      const rows = res.filter(x => x.document).map(x => this.deDoc(x.document)), t1 = pg?.t1 || res.find(x => x.readTime)?.readTime || '', acabou = rows.length < lim, ult = rows[rows.length - 1];
      const lo = acabou && t1 ? [this.meta.lo || '', this.hora(new Date(Date.parse(t1) - 60000).toISOString())].sort()[1] : this.meta.lo;
      const l = await this.completar(rows);
      soma(await this.aplicar(l, { usando: this.ocupado(), meta: acabou ? { lo, pg: null, completo: true } : { pg: { em: ult.em, nome: ult.nome, t1 } } }));
      lidas += rows.length; if (rows.length) onProgress?.(lidas); if (acabou) break;
    }
    return tot;
  },

  /* ---------- envio ---------- */
  // corta sem partir um emoji ao meio; cada parte fica abaixo do limite de 1 MiB por documento
  fatias(s) { const max = /^[\x00-\x7f]*$/.test(s) ? 900000 : 300000, l = []; for (let i = 0; i < s.length;) { let f = Math.min(s.length, i + max); if (f < s.length && (s.charCodeAt(f - 1) & 0xfc00) === 0xd800) f--; l.push(s.slice(i, f)); i = f; } return l; },
  montar(b) {
    const T = v => ({ stringValue: v }), I = v => ({ integerValue: String(Math.round(v)) }), nome = this.nomeDoc(b.k), txt = b.data ? JSON.stringify(b.data) : '', h = txt ? SyncMerge.hash(txt) : '', pt = txt.length > SYNC.JUNTO ? this.fatias(txt) : [], tam = new Blob([txt]).size;
    Object.assign(b, { h, n: pt.length, tam });
    b.partes = pt.map((t, i) => ({ update: { name: `${nome}/partes/${h}_${i}`, fields: { t: T(t) } } }));
    b.sobra = b.sh?.n && b.sh.h !== h ? Array.from({ length: b.sh.n }, (_, i) => ({ delete: `${nome}/partes/${b.sh.h}_${i}` })) : [];
    b.principal = { update: { name: nome, fields: { col: T(b.col), id: T(b.oid), del: { booleanValue: !b.data }, dados: T(pt.length ? '' : txt), h: T(h), n: I(pt.length), tam: I(tam), ed: I(b.t + (this.sess?.skew || 0)) } }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }], currentDocument: b.sh?.seq ? { updateTime: b.sh.seq } : { exists: false } };
    const bytes = x => new Blob([JSON.stringify(x)]).size; b.pesos = b.partes.map(bytes); b.peso = b.pesos.reduce((a, x) => a + x, 0) + bytes(b.principal); return b;
  },
  // devolve quantos registros precisaram de nova junção (outro aparelho gravou antes)
  async push({ forcar = false } = {}) {
    const lk = DB.db.transaction(['outbox', 'chegadas']), [fila, espera] = await Promise.all([DB.req(lk.objectStore('outbox').getAll()), DB.req(lk.objectStore('chegadas').getAllKeys())]);
    const M = SyncMerge, presos = new Set(espera), commit = w => this.api(this.raiz() + ':commit', { writes: w }); let lote = [], peso = 0, nw = 0, juntar = 0;
    const confirma = async (l, rep) => {
      const tx = DB.db.transaction(['outbox', 'sombra'], 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox');
      for (const b of l) {
        const cur = await DB.req(o.get(b.k)); if (cur && cur.t === b.t) o.delete(b.k); // editado durante o envio: continua pendente
        tx.objectStore('sombra').put({ id: b.k, seq: this.hora(rep.writeResults?.[b.pos]?.updateTime || rep.commitTime), data: b.res, h: b.h, n: b.n, tam: b.tam });
      }
      await fim; this.pendentes = Math.max(0, this.pendentes - l.length); this._cotaN = 0; this.setStatus();
    };
    const grava = async l => {
      const w = [];
      for (const b of l) {
        // registro maior que um envio: manda as partes antes; ele só passa a valer com o principal, no último envio
        if (b.peso > SYNC.LOTE) { let g = [], p = 0; for (const [i, x] of b.partes.entries()) { if (g.length && p + b.pesos[i] > SYNC.LOTE) { await commit(g); g = []; p = 0; } g.push(x); p += b.pesos[i]; } if (g.length) await commit(g); } else w.push(...b.partes);
        b.pos = w.length; w.push(b.principal, ...b.sobra);
      }
      await confirma(l, await commit(w));
    };
    const mudouLa = e => ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND'].includes(e.cod);
    const resolve = async l => {
      const res = await this.buscar(l.map(b => this.nomeDoc(b.k))), rows = await this.completar(res.filter(x => x.found).map(x => this.deDoc(x.found))); await this.aplicar(rows, { usando: this.ocupado() });
      const some = new Set(res.filter(x => x.missing).map(x => x.missing)), tx = DB.db.transaction('sombra', 'readwrite'), fim = DB.done(tx); l.forEach(b => { if (some.has(this.nomeDoc(b.k))) tx.objectStore('sombra').delete(b.k); }); await fim; juntar += l.length;
    };
    const envia = async () => {
      const l = lote; lote = []; peso = 0; nw = 0; if (!l.length) return;
      try { await grava(l); }
      catch (e) {
        if (mudouLa(e)) return resolve(l);
        if (e.cod !== 'INVALID_ARGUMENT' && e.status !== 413) throw e;
        // um registro recusado não pode travar os outros
        for (const b of l) try { await grava([b]); } catch (x) {
          if (mudouLa(x)) { await resolve([b]); continue; } if (x.cod !== 'INVALID_ARGUMENT' && x.status !== 413) throw x;
          const tx = DB.db.transaction('outbox', 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox'), cur = await DB.req(o.get(b.k)); if (cur && cur.t === b.t) o.put({ ...cur, erro: x.message, ate: Date.now() + 6e5 }); await fim;
        }
      }
    };
    // primeiro os dados, depois as fotos, que são pesadas
    for (const it of fila.sort((a, b) => (a.col === 'photos') - (b.col === 'photos') || a.t - b.t)) {
      if (presos.has(it.id) || !COLS.includes(it.col) || (it.ate > Date.now() && !forcar)) continue;
      const tx = DB.db.transaction([it.col, 'outbox', 'sombra']), [data, ob, sh] = await Promise.all([DB.req(tx.objectStore(it.col).get(it.oid)), DB.req(tx.objectStore('outbox').get(it.id)), DB.req(tx.objectStore('sombra').get(it.id))]);
      if (!ob) continue;
      const res = data ? M.resumo(M.limpo(data)) : null;
      if (sh ? M.igual(res, sh.data) : !data) { const t2 = DB.db.transaction('outbox', 'readwrite'), fim = DB.done(t2), o = t2.objectStore('outbox'), cur = await DB.req(o.get(it.id)); if (cur && cur.t === ob.t) o.delete(it.id); await fim; continue; } // nada mudou de fato, ou nunca chegou à nuvem
      const b = this.montar({ k: it.id, col: it.col, oid: it.oid, t: ob.t, data, res, sh }), q = 1 + b.partes.length + b.sobra.length;
      if (lote.length && (peso + b.peso > SYNC.LOTE || nw + q > 400)) await envia();
      lote.push(b); peso += b.peso; nw += q;
    }
    await envia();
    return juntar;
  },
  async remoteEmpty() { return !((await this.api(this.casa() + ':runQuery', { structuredQuery: { from: [{ collectionId: 'registros' }], where: { fieldFilter: { field: { fieldPath: 'del' }, op: 'EQUAL', value: { booleanValue: false } } }, limit: 1 } })) || []).some(x => x.document); },
  // espaço aproximado: conteúdo + folga por registro
  async espaco() { return (await DB.req(DB.db.transaction('sombra').objectStore('sombra').getAll())).reduce((a, x) => a + (x.id === '_meta' ? 0 : (x.tam || 0) + 3000), 0); },

  // um ciclo por vez, também entre janelas do mesmo navegador
  async ciclo({ onProgress, espera = false, forcar = false, soReceber = false } = {}) {
    while (this._ciclo) await this._ciclo.catch(() => {});
    const roda = async () => { for (const f of [...this._falhas.values()]) this.gravar(f.c, f.id, f.obj, 0); const r = await this.pull(onProgress); if (!soReceber) for (let i = 0; i < 4 && await this.push({ forcar }); i++) { r.n++; r.cfg = true; } return r; };
    const comTrava = async () => {
      if (!navigator.locks) return roda();
      for (let i = 0; ; i++) { let ok = false; const r = await navigator.locks.request('cs-sync', { ifAvailable: true }, async l => { if (!l && !(espera && i > 20)) return null; ok = true; return roda(); }); if (ok) return r; if (!espera) return null; await new Promise(s => setTimeout(s, 500)); }
    };
    this._ciclo = comTrava(); try { return await this._ciclo; } finally { this._ciclo = null; }
  },
  async sync({ forcar = false } = {}) {
    if (!this.on() || Gate.el || !this.vinculado()) return; // conta ainda não confirmada para este aparelho: não envia nem recebe
    if (this.busy) { this.again = true; return; }
    if (!navigator.onLine) { this.setStatus('offline'); return; }
    if (this.cota() && !forcar) { this.setStatus('cota'); return; }
    this.busy = true; this.setStatus('sync');
    try {
      const r = await this.ciclo({ forcar });
      if (r) { if (r.n) afterRemoteChange(r.cfg); this.lastOk = new Date().toISOString(); localStorage.setItem('cs_ok', this.lastOk); }
      this.erro = ''; this.setStatus('ok');
    } catch (e) { console.warn('sync', e.message); this.erro = e.message; this.setStatus(e.cota ? 'cota' : e.rede ? 'offline' : 'erro'); }
    finally { this.busy = false; this.contar(); if (this.again) { this.again = false; this.soon(800); } }
  },

  /* ---------- indicador ---------- */
  situacao() {
    const n = this.pendentes, p = n ? `${n} ${n > 1 ? 'alterações' : 'alteração'} para enviar` : '', h = this.lastOk ? new Date(this.lastOk).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    if (this._falhas.size) return ['err', 'Alteração não salva no aparelho'];
    if (!this.enabled()) return ['', 'Só neste aparelho: nuvem ainda não configurada'];
    if (!this.sess) return ['err', 'Nuvem desconectada'];
    if (this.status === 'sync') return ['sync', n ? `Enviando ${n}…` : 'Sincronizando…'];
    if (this.status === 'offline' || !navigator.onLine) return ['warn', p ? `Sem internet · ${p}` : 'Sem internet'];
    if (this.status === 'cota') return ['warn', p ? `Limite de hoje da nuvem · ${p}` : 'Limite de hoje da nuvem atingido'];
    if (this.status === 'erro') return ['err', p ? `Falha no envio · ${p}` : 'Falha ao sincronizar'];
    if (n) return ['warn', p];
    return ['ok', `Tudo salvo na nuvem${h ? ' · ' + h : ''}`];
  },
  setStatus(st = this.status) {
    this.status = st; const [c, t] = this.situacao();
    $$('[data-sync]').forEach(el => { el.innerHTML = `<button type="button" class="cfg-st ${c}" onclick="Cloud.painel()" title="Ver detalhes da sincronização"><i></i><span>${esc(t)}</span></button>`; });
    this.avisos();
  },
  avisos() {
    let el = $('#cfg-avisos'); if (!el) { el = document.createElement('div'); el.id = 'cfg-avisos'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const parado = this.pendentes && Date.now() - (Date.parse(this.lastOk) || 0) > 3600e3 && this.status !== 'sync', a = [];
    if (this._falhas.size) a.push(['err', 'falha', 'Há alteração que ainda não foi salva neste aparelho. Não feche o app.', 'Resolver', 'Cloud.painel()']);
    if (this.vencida && !this.sess && !Gate.el) a.push(['err', 'sessao', 'Sua sessão terminou. O que você fizer fica guardado aqui até entrar de novo.', 'Entrar', 'Gate.show()']);
    if (this.status === 'cota' && this.sess) a.push(['warn', 'cota', 'O limite gratuito da nuvem foi atingido por hoje. Tudo fica guardado aqui e segue sozinho mais tarde.', 'Ver', 'Cloud.painel()']);
    else if (parado && this.sess) a.push(['warn', 'parado', `${this.pendentes} ${this.pendentes > 1 ? 'alterações aguardam' : 'alteração aguarda'} envio há mais de uma hora.`, 'Ver', 'Cloud.painel()']);
    if (this.conflitos) a.push(['info', 'conf' + this.conflitos, `${this.conflitos} ${this.conflitos > 1 ? 'registros mudaram' : 'registro mudou'} em dois aparelhos ao mesmo tempo. Confira.`, 'Conferir', 'Cloud.painel()']);
    if (this.temNova) a.push(['info', 'nova', 'Nova versão disponível.', 'Atualizar', 'Atualizador.aplicar()']);
    const ver = a.filter(x => x[0] === 'err' || !this._vistos?.has(x[1])), h = ver.map(([c, k, m, b, f]) => `<div class="cfg-aviso ${c}">${icon(c === 'info' ? 'refresh' : 'alert', 18)}<span>${m}</span><button type="button" class="btn sm" onclick="${f}">${b}</button>${c === 'err' ? '' : `<button type="button" class="btn sm ghost icon" aria-label="Dispensar" onclick="(Cloud._vistos||=new Set()).add('${k}');Cloud.avisos()">${icon('x', 16)}</button>`}</div>`).join('');
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  },
  rotulo(col, o) {
    if (!o) return ''; if (col === 'settings') return 'Configurações';
    const p = o.pacienteId ? DB.get('patients', o.pacienteId)?.nome : '';
    return [o.nome || o.titulo || p || o.pacienteNome || o.descricao || '', o.data || o.vencimento ? fmtDate(o.data || o.vencimento) : ''].filter(Boolean).join(' · ').slice(0, 90);
  },
  async painel() {
    const tx = DB.db.transaction(['outbox', 'conflitos']), [fila, conf] = await Promise.all([DB.req(tx.objectStore('outbox').getAll()), DB.req(tx.objectStore('conflitos').getAll())]);
    const uso = await this.espaco(); fila.sort((a, b) => b.t - a.t); conf.sort((a, b) => b.quando.localeCompare(a.quando));
    const [c, t] = this.situacao(), val = v => v === null || v === '' || v === undefined ? '<i>vazio</i>' : typeof v === 'object' ? esc(JSON.stringify(v)).slice(0, 160) : /^data:/.test(v) ? '<i>imagem</i>' : esc(String(v)).slice(0, 240);
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1), onde = p => p.map(k => SyncMerge.obj(k) ? '' : SYNC_CAMPOS[k] || k).filter(Boolean).join(' › ');
    const cHtml = conf.map(x => `<div class="cfg-conf"><div class="cfg-conf-h"><b>${esc(cap(SYNC_NOMES[x.col]?.[0] || x.col))}${x.nome ? ': ' + esc(x.nome) : ''}</b><span class="tiny muted">${new Date(x.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span></div>
      ${x.tipo === 'campos' ? x.campos.map((f, i) => `<div class="cfg-dif"><div class="small muted">${esc(onde(f.p))}</div><div>Ficou: <b>${val(f.ficou)}</b></div><div>Outro aparelho ou versão anterior: ${val(f.saiu)}</div>${f.usado ? '<span class="pill ok">Trocado</span>' : `<button type="button" class="btn sm" data-usar="${x.id}|${i}">Usar este outro valor</button>`}</div>`).join('')
        : x.tipo === 'apagado-aqui' ? '<div class="small">Você apagou aqui, mas ele foi alterado em outro aparelho. Foi mantido para não perder a alteração.</div>'
        : x.tipo === 'apagado-la' ? '<div class="small">Foi apagado em outro aparelho, mas alterado aqui. Foi mantido para não perder a alteração.</div>'
        : `<div class="small">Este aparelho tinha uma versão diferente da nuvem. Ficou a da nuvem.</div><button type="button" class="btn sm mt" data-versao="${x.id}">Usar a versão deste aparelho</button>`}
      <div class="btns" style="justify-content:flex-end"><button type="button" class="btn sm ghost" data-ok="${x.id}">${icon('check', 16)} Conferido</button></div></div>`).join('');
    const nomes = await Promise.all(fila.slice(0, 40).map(f => f.del ? '' : f.col === 'photos' ? DB.req(DB.db.transaction('photos').objectStore('photos').get(f.oid)) : DB.get(f.col, f.oid)));
    const m = UI.modal({ title: 'Sincronização', body: `<div class="cfg-sit"><span class="cfg-st ${c}"><i></i><span>${esc(t)}</span></span>${this.erro && this.status === 'erro' ? `<div class="small muted">${/PERMISSION_DENIED|insufficient permissions/i.test(this.erro) ? 'A nuvem recusou o acesso: falta publicar as regras de segurança do projeto.' : 'Resposta: ' + esc(this.erro)}</div>` : ''}${this.meta.refazer?.length ? `<div class="alert warn mt">${this.meta.refazer.length} ${this.meta.refazer.length > 1 ? 'registros da nuvem chegaram incompletos' : 'registro da nuvem chegou incompleto'}. O app vai tentar de novo na próxima sincronização.</div>` : ''}${this.on() ? `<div class="cfg-uso"><i style="width:${Math.max(1, Math.min(100, uso / SYNC.ESPACO * 100)).toFixed(1)}%"></i></div><div class="small muted">Espaço usado na nuvem: cerca de ${cfgTam(uso)} de 1 GB</div>` : ''}${this.desconhecidas ? '<div class="alert warn mt">Há informações gravadas por uma versão mais nova do app. Elas estão guardadas na nuvem: atualize este aparelho para vê-las.</div>' : ''}</div>
      ${conf.length ? `<div class="sec-t">Alterações para conferir (${conf.length})</div><p class="small muted">O mesmo registro foi mexido em dois aparelhos. As mudanças foram juntadas; confira só o que está abaixo.</p>${cHtml}` : ''}
      <div class="sec-t mt">Aguardando envio (${fila.length + this._falhas.size})</div>${fila.length || this._falhas.size ? `<div class="list">${[...this._falhas.values()].map(f => `<div class="li cfg-fila"><div class="grow"><div class="t">${esc(cap(SYNC_NOMES[f.c]?.[0] || f.c))}</div><div class="s err-t">Ainda não foi salva no aparelho</div></div></div>`).join('')}${fila.slice(0, 40).map((f, i) => `<div class="li cfg-fila"><div class="grow"><div class="t">${f.del ? 'Exclusão de ' + esc(SYNC_NOMES[f.col]?.[0] || f.col) : esc(cap(SYNC_NOMES[f.col]?.[0] || f.col)) + (this.rotulo(f.col, nomes[i]) ? ': ' + esc(this.rotulo(f.col, nomes[i])) : '')}</div><div class="s">${new Date(f.t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${f.erro ? ` · <span class="err-t">recusado pelo servidor (${esc(f.erro).slice(0, 80)})</span>` : ''}</div></div></div>`).join('')}</div>${fila.length > 40 ? `<div class="small muted">e mais ${fila.length - 40}</div>` : ''}<p class="small muted">Tudo isto já está guardado neste aparelho e segue para a nuvem assim que houver internet.</p>` : `<p class="small muted">${this._falhas.size ? '' : 'Nada pendente. Os outros aparelhos já podem ver tudo.'}</p>`}`,
      actions: [{ label: 'Fechar', cls: 'ghost' }, ...(this.on() ? [{ label: 'Sincronizar agora', cls: 'primary', icon: 'refresh', onClick: () => { setTimeout(() => this.sync({ forcar: true }), 50); } }] : this.enabled() ? [{ label: 'Entrar na nuvem', cls: 'primary', onClick: () => { Gate.show(); } }] : [])] });
    const muda = async (id, f) => { const t2 = DB.db.transaction('conflitos', 'readwrite'), s = t2.objectStore('conflitos'); f ? s.put(f) : s.delete(id); await DB.done(t2); await this.contar(); UI.close(m); this._vistos?.clear(); if (await DB.req(DB.db.transaction('conflitos').objectStore('conflitos').count())) this.painel(); refresh(); };
    m.addEventListener('click', async e => {
      const d = e.target.closest('button')?.dataset || {};
      if (d.ok) return muda(d.ok);
      if (d.versao) { const x = conf.find(y => y.id === d.versao); if (x.dados) DB.put(x.col, x.dados); return muda(x.id); }
      if (d.usar) {
        const [id, i] = d.usar.split('|'), x = conf.find(y => y.id === id), f = x.campos[+i]; const rec = x.col === 'photos' ? await DB.req(DB.db.transaction('photos').objectStore('photos').get(x.oid)) : DB.get(x.col, x.oid);
        const pai = f.p.slice(0, -1).reduce((o, k) => SyncMerge.passo(o, k), rec), ult = f.p[f.p.length - 1];
        if (!pai || SyncMerge.obj(ult)) return UI.toast('Este registro mudou depois disso. Abra e ajuste por lá.', 'err');
        pai[ult] = f.saiu; DB.put(x.col, rec); [f.ficou, f.saiu] = [f.saiu, f.ficou]; f.usado = true; UI.toast('Valor trocado'); return muda(id, x);
      }
    });
  },
  start() {
    // economia da cota: 1 min em uso, 5 min com o app parado, nada com a tela escondida
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (Date.now() - this._uso > 300000) this.soon(200); this._uso = Date.now(); }, { passive: true, capture: true }));
    const roda = () => { setTimeout(async () => { if (!document.hidden) await this.sync(); roda(); }, Date.now() - this._uso > 300000 ? 300000 : 60000); }; roda();
    addEventListener('online', () => this.sync());
    addEventListener('offline', () => this.setStatus('offline'));
    document.addEventListener('visibilitychange', () => { if (!document.hidden || this.pendentes) this.sync(); }); // ao sair do app, já tenta enviar
    addEventListener('beforeunload', e => { if (this._falhas.size) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('input', e => { if (e.target.closest?.('#main') && e.target.type !== 'search' && !e.target.closest('[data-skip]')) this._suja = true; }, true);
    const livre = () => setTimeout(() => this.ocioso(), 300);
    document.addEventListener('focusout', livre);
    new MutationObserver(livre).observe($('#modals'), { childList: true });
    let principal = null; new MutationObserver(() => { if ($('#main') !== principal) liga(); }).observe($('#app'), { childList: true });
    const liga = () => { principal = $('#main'); if (principal) new MutationObserver(() => { this._suja = false; livre(); }).observe(principal, { childList: true }); }; liga();
    this.sync();
  },
};
function afterRemoteChange(mudouCfg) {
  if (Cloud.ocupado()) { Cloud._pend = { cfg: mudouCfg || !!Cloud._pend?.cfg }; return; }
  if (mudouCfg) { ensureSettings(); applyTheme(); buildShell(); }
  refresh();
}

/* ================= Senhas ================= */
// impressão digital (não a senha) de senhas que já ficaram expostas e não podem mais ser usadas
const SENHAS_VAZADAS = ['948febd24658a7922b798ea2939dd0940ca61c7af1fbbb7a661314a3db5e835b'];
const Senha = {
  MIN: 10,
  async vazada(p) { if (!window.crypto?.subtle) return false; for (const x of new Set([p, p.trim()])) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('clinica-studio:' + x)); if (SENHAS_VAZADAS.includes([...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''))) return true; } return false; },
  pinVazado: () => SENHAS_VAZADAS.includes(String(S()?.pin || '').slice(1)),
  forca(p) {
    const l = p.toLowerCase(), tipos = [/[a-zà-ÿ]/, /[A-ZÀ-Ý]/, /\d/, /[^\wÀ-ÿ]/].filter(r => r.test(p)).length;
    if (p.length < this.MIN) return [0, `Faltam ${this.MIN - p.length} ${this.MIN - p.length > 1 ? 'caracteres' : 'caractere'}`];
    if (new Set(l).size < 5 || /^(0?123456789|abcdefghij|qwertyuiop)/.test(l) || /senha|password/.test(l)) return [1, 'Fraca: fácil de adivinhar', true];
    const n = (p.length >= 14) + (p.length >= 18) + (tipos >= 2) + (tipos >= 3);
    return n >= 3 ? [4, 'Forte'] : n === 2 ? [3, 'Boa'] : [2, 'Razoável: use mais letras ou uma frase'];
  },
  campos: (rot = 'Senha nova') => `<label class="fld"><span>${rot}</span><span class="cfg-olho"><input name="p1" type="password" autocomplete="new-password" minlength="10" required oninput="Senha.medir(this)"><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label>
    <div class="cfg-forca"><b></b><b></b><b></b><b></b><span class="tiny muted">Mínimo de 10 caracteres. Uma frase curta funciona bem.</span></div>
    <label class="fld"><span>Repita a senha nova</span><input name="p2" type="password" autocomplete="new-password" required></label>`,
  medir(i) { const el = i.closest('form,.modal').querySelector('.cfg-forca'), [n, t] = i.value ? this.forca(i.value) : [0, 'Mínimo de 10 caracteres. Uma frase curta funciona bem.']; el.dataset.n = n; $('span', el).textContent = t; },
  ver(b) { const i = b.parentElement.querySelector('input'), m = i.type === 'password'; i.type = m ? 'text' : 'password'; b.textContent = m ? 'Ocultar' : 'Mostrar'; },
  async validar(p1, p2) { const [n, t, ruim] = this.forca(p1); if (!n || ruim) return t; if (p1 !== p2) return 'As duas senhas não estão iguais.'; if (await this.vazada(p1)) return 'Essa senha já foi exposta. Escolha outra.'; return ''; },
};

/* ================= Tela de entrada da nuvem ================= */
const Gate = {
  el: null,
  base(sub) { const c = S()?.clinica || {}; return `<div class="brand" style="flex-direction:column;text-align:center">${c.logoCompleto ? `<img class="logo-full" src="${esc(c.logoCompleto)}" alt="${esc(c.nome)}">` : `<b style="font-size:20px">${esc(c.nome || '')}</b>`}<small style="margin-top:10px">${sub}</small></div>`; },
  tela(sub, form) {
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'lock gate'; document.body.appendChild(this.el); }
    this.el.innerHTML = `${this.base(sub)}<form class="card cfg-gate" novalidate>${form}</form>`; Cloud.avisos(); return $('form', this.el);
  },
  // trata o envio: trava o botão, mostra o andamento e o erro
  envio(f, fn) {
    const msg = $('[data-msg]', f), bt = $('[type=submit]', f), rot = bt.innerHTML;
    f.onsubmit = async e => {
      e.preventDefault(); if (bt.disabled) return; msg.className = 'small cfg-msg'; msg.textContent = ''; bt.disabled = true; bt.textContent = 'Aguarde…';
      try { await fn(msg); } catch (err) { console.warn('entrada', err.message); msg.className = 'small cfg-msg err-t'; msg.textContent = err.message; }
      finally { bt.disabled = false; bt.innerHTML = rot; }
    };
  },
  show(aviso = '', erro = false) {
    if (!Cloud.enabled() || this.el) return;
    const f = this.tela('Entre para acessar seus pacientes em qualquer aparelho', `${aviso ? `<div class="alert ${erro ? 'warn' : 'info'}" style="margin:0">${icon(erro ? 'alert' : 'shield', 18)}<div>${esc(aviso)}</div></div>` : ''}
        <label class="fld"><span>E-mail</span><input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" required value="${esc(Cloud.sess?.email || localStorage.getItem('cs_email') || '')}"></label>
        <label class="fld"><span>Senha</span><span class="cfg-olho"><input name="senha" type="password" autocomplete="current-password" required><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label>
        <div class="small cfg-msg" data-msg role="alert"></div>
        <button class="btn primary" type="submit">Entrar</button>
        <button class="btn ghost" type="button" data-rec>Esqueci minha senha</button>`);
    const msg = $('[data-msg]', f);
    this.envio(f, async () => {
      const email = f.email.value.trim(), senha = f.senha.value; if (!email || !senha) throw new Error('Preencha o e-mail e a senha.');
      await Cloud.login(email, senha); localStorage.setItem('cs_email', email);
      if (await Senha.vazada(senha)) { localStorage.setItem('cs_trocar', '1'); return this.trocar(); }
      await this.concluir(msg);
    });
    $('[data-rec]', f).onclick = async () => {
      const email = f.email.value.trim(), diz = (t, c) => { msg.className = 'small cfg-msg ' + c; msg.textContent = t; }; if (!/.+@.+\..+/.test(email)) { f.email.focus(); return diz('Digite seu e-mail acima e toque de novo.', 'err-t'); }
      try { diz('Enviando…', 'muted'); await Cloud.auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }).catch(e => { if (e.cod !== 'EMAIL_NOT_FOUND') throw e; }); localStorage.setItem('cs_email', email); diz(`Se ${email} tiver cadastro, chega em alguns minutos um link para criar a senha nova. Depois volte aqui e entre com ela. Veja também o spam.`, 'ok-t'); } catch (e) { diz(e.message, 'err-t'); }
    };
  },
  hide() { this.el?.remove(); this.el = null; Cloud.avisos(); },
  // troca obrigatória: a senha usada está na lista das que ficaram expostas
  trocar() {
    const f = this.tela('Antes de continuar, crie uma senha nova', `<div class="alert warn" style="margin:0">${icon('shield', 18)}<div>A senha usada até hoje ficou exposta e não é mais segura. Escolha outra para proteger os dados dos seus pacientes.</div></div>
      <input type="email" autocomplete="username" value="${esc(Cloud.sess?.email || '')}" hidden>${Senha.campos()}<div class="small cfg-msg" data-msg role="alert"></div><button class="btn primary" type="submit">Salvar senha nova</button><button class="btn ghost" type="button" data-sair>Agora não, sair</button>`);
    $('[data-sair]', f).onclick = () => { Cloud.logout(); this.hide(); this.show(); };
    let feita = false;
    this.envio(f, async msg => {
      if (!feita) { const e = await Senha.validar(f.p1.value, f.p2.value); if (e) throw new Error(e); await Cloud.trocarSenha(f.p1.value); feita = true; }
      msg.textContent = 'Senha salva.'; await this.concluir(msg); UI.toast('Senha nova salva. Os outros aparelhos vão pedir a senha.');
    });
  },
  perguntar(sub, html, ok, nao) { return new Promise(res => { const f = this.tela(sub, `${html}<button class="btn primary" type="submit">${ok}</button><button class="btn ghost" type="button" data-nao>${nao}</button>`); f.onsubmit = e => { e.preventDefault(); res(true); }; $('[data-nao]', f).onclick = () => res(false); }); },
  // depois de autenticar: confere de quem são os dados do aparelho, sincroniza e abre o app
  async concluir(msg) {
    const uidc = Cloud.sess.uid, dono = Cloud.meta.dono, novo = !DB.all('patients').length && !DB.all('appointments').length && !DB.all('transactions').length;
    if (dono && dono !== uidc) {
      const n = Cloud.pendentes + Cloud._falhas.size;
      const vai = await this.perguntar('Este aparelho tem dados de outra conta', `<div class="alert warn" style="margin:0">${icon('alert', 18)}<div>Para entrar como <b>${esc(Cloud.sess.email)}</b>, os dados da outra conta serão retirados deste aparelho. Eles continuam na nuvem dela.${n ? `<br><br><b>Atenção:</b> ${n} ${n > 1 ? 'alterações ainda não foram enviadas e serão perdidas' : 'alteração ainda não foi enviada e será perdida'}. Se forem importantes, volte e entre com a conta anterior.` : ''}</div></div>`, 'Retirar e entrar', 'Voltar');
      if (!vai) { Cloud.logout(); this.hide(); return this.show(); }
      await Cloud.limparLocal();
      msg = $('[data-msg]', this.tela('Preparando o aparelho', '<div class="small cfg-msg" data-msg>Aguarde…</div>'));
    }
    msg.className = 'small cfg-msg muted'; msg.textContent = 'Conectando à nuvem…';
    const chegou = n => { msg.textContent = `Baixando seus dados… ${n} registros`; };
    try {
      if (dono !== uidc) {
        const vazia = await Cloud.remoteEmpty(), temAqui = !novo || await DB.req(DB.db.transaction('photos').objectStore('photos').count()) > 0;
        if (!vazia && !temAqui) await Cloud.limparLocal(); // aparelho novo: só recebe
        Cloud.meta.dono = uidc; Cloud.meta.completo = vazia; if (vazia || temAqui) await Cloud.markAll(); // o que existe aqui sobe, inclusive as fotos
        await Cloud.salvarMeta();
      }
      Cloud.meta.email = Cloud.sess.email; await Cloud.salvarMeta(); await Cloud.ciclo({ onProgress: chegou, espera: true, soReceber: true });
      Cloud.lastOk = new Date().toISOString(); localStorage.setItem('cs_ok', Cloud.lastOk); Cloud.status = 'ok';
    } catch (e) {
      if (!Cloud.sess) throw new Error('A sessão terminou. Entre de novo.');
      if (Cloud.meta.dono !== uidc || !Cloud.meta.completo) { Cloud.logout(); const m = e.cota ? 'O limite gratuito da nuvem foi atingido por hoje. Tente de novo mais tarde.' : e.cod === 'PERMISSION_DENIED' ? 'A nuvem recusou o acesso: falta publicar as regras de segurança do projeto.' : e.message; if (!$('[name=senha]', this.el)) { this.hide(); this.show(m, true); return; } throw new Error(m); }
      Cloud.erro = e.message; Cloud.status = e.cota ? 'cota' : e.rede ? 'offline' : 'erro'; // os dados já estavam aqui: entra e sincroniza depois
    }
    ensureSettings(); if (!DB.all('procedures').length) seedProcedures();
    Ativ.add('Entrada na conta'); applyTheme(); buildShell(); this.hide(); render(); Cloud.contar(); Cloud.soon(100);
    if (Lock.on) Lock.liberar();
    if (Senha.pinVazado() || localStorage.getItem('cs_esqueci')) await Lock.novaObrigatoria(!!localStorage.getItem('cs_esqueci'));
    if (!S().onboarding) setTimeout(onboarding, 200);
  },
};
