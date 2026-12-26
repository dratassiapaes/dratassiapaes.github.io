/* ================= Adaptadores de nuvem =================
   02-sync.js cuida de junção, sombra e pendências sem saber qual é o servidor; aqui ficam só as diferenças.
   Cada adaptador tem: pronto, entrar, renovar, senhaNova, sair, esqueci, ler, buscar, montar, enviar, vazia.
   Um registro lido é { col, id, deleted, data, seq, ed, em, tam }: seq cresce a cada gravação; ed é a hora da edição; de, só na nuvem nova, diz de onde partiu (Cloud.ehMarco). */
const Rede = {
  async pedir(url, opt = {}, ms = 40000) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); // sem isto, um pedido travado parava a sincronização
    // informa só o endereço do site (sem a página), para que a chave possa ser restrita a este domínio
    try { const r = await fetch(url, { ...opt, signal: ac.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'strict-origin' }); const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch {} return { ok: r.ok, status: r.status, j }; }
    catch (e) { const x = new Error('Sem conexão com a internet. Conecte e tente de novo.'); x.rede = true; throw x; }
    finally { clearTimeout(t); }
  },
};
const Nuvens = {
  /* Supabase: tabela registros(user_id, col, id, data, deleted, updated_at, seq). O servidor sobe seq a cada gravação.
     Mesmo formato do app anterior: os dois podem conviver enquanto os aparelhos se atualizam. */
  supabase: {
    chave: 'cs_sess', ESPACO: 524288000, espacoTxt: '500 MB', LOTE: 2000000, MAX: 200, negado: 'A nuvem recusou o acesso a estes dados.', _volta: 0,
    pronto: () => !!(NUVEM.supabase?.url && NUVEM.supabase?.key),
    async auth(path, body, { method = 'POST', token } = {}) {
      const c = NUVEM.supabase, r = await Rede.pedir(c.url + '/auth/v1/' + path, { method, headers: { apikey: c.key, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), j = r.j || {};
      if (r.ok) return j;
      const x = (j.error_code || j.code || '') + ' ' + (j.error_description || j.msg || j.message || '');
      const e = new Error(/invalid_credentials|invalid login/i.test(x) ? 'E-mail ou senha incorretos.' : /same_password|different from the old/i.test(x) ? 'A senha nova precisa ser diferente da atual.' : /weak_password|at least|pwned/i.test(x) ? 'Essa senha é fraca ou já apareceu em vazamentos. Escolha outra.' : /reauth/i.test(x) ? 'Por segurança, saia, entre de novo e troque a senha em seguida.' : /banned/i.test(x) ? 'Esta conta foi desativada.' : r.status === 429 ? 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.' : r.status >= 500 ? 'O servidor está indisponível no momento. Tente de novo em instantes.' : 'Não foi possível entrar (' + (x.trim() || r.status) + ').');
      e.status = r.status; throw e;
    },
    sess: j => ({ id: j.access_token, refresh: j.refresh_token, dura: j.expires_in, email: j.user?.email, uid: j.user?.id }),
    async entrar(email, password) { return this.sess(await this.auth('token?grant_type=password', { email, password })); },
    async renovar(refresh_token) { try { return this.sess(await this.auth('token?grant_type=refresh_token', { refresh_token })); } catch (e) { e.recusada = [400, 401, 403].includes(e.status); throw e; } },
    async senhaNova(token, password) { await this.auth('user', { password }, { method: 'PUT', token }); try { await this.auth('logout?scope=others', undefined, { token }); return { outras: true }; } catch { return { outras: false }; } },
    sair(token) { this.auth('logout?scope=local', undefined, { token }).catch(() => {}); },
    esqueci(email) { return this.auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email }); },
    // link do e-mail: confere e devolve a sessão
    async doLink(d) { const u = await this.auth('user', undefined, { method: 'GET', token: d.access }); return { id: d.access, refresh: d.refresh, dura: d.dura, email: u.email, uid: u.id }; },
    async api(C, path, opt = {}) {
      const c = NUVEM.supabase, r = await C.comToken(t => Rede.pedir(c.url + '/rest/v1/' + path, { ...opt, headers: { apikey: c.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opt.headers || {}) } }, 90000));
      if (r.ok) return r.j;
      const e = new Error('Servidor ' + r.status + ': ' + String(r.j?.message || '').slice(0, 160)); e.status = r.status; if (r.status === 403) e.cod = 'PERMISSION_DENIED';
      e.recusado = r.status >= 400 && r.status < 500 && ![401, 403, 408, 429].includes(r.status); throw e;
    },
    linha(C, r) {
      const { _b, ...data } = r.data || {}, feito = Date.parse(data.atualizadoEm) || 0;
      return { col: r.col, id: r.id, deleted: !!r.deleted, data: r.deleted ? null : data, seq: +r.seq, ed: feito && !r.deleted ? Math.min(feito, C.agora()) : Date.parse(r.updated_at) || 0, tam: r.deleted ? 0 : JSON.stringify(data).length };
    },
    /* Primeiro lê só a lista do que mudou e depois baixa o conteúdo do que ainda não é conhecido (fotos em grupos pequenos).
       Gravações simultâneas podem aparecer fora de ordem: de tempos em tempos confere também as 400 posições já passadas. */
    async ler(C, meta, lim) {
      const c = meta.cursor || 0, volta = c && Date.now() - this._volta > 180000 ? 400 : 0, max = lim + volta;
      const idx = (await this.api(C, `registros?select=col,id,seq&seq=gt.${Math.max(0, c - volta)}&order=seq.asc&limit=${max}`)) || [], { novos, rows } = await C.inedito(idx.map(r => ({ ...r, seq: +r.seq })));
      for (const [l, n] of [[novos.filter(r => r.col !== 'photos'), Math.min(150, lim)], [novos.filter(r => r.col === 'photos'), Math.min(6, lim)]])
        for (let i = 0; i < l.length; i += n) rows.push(...((await this.api(C, `registros?select=col,id,data,deleted,seq,updated_at&seq=in.(${l.slice(i, i + n).map(r => r.seq).join()})`)) || []).map(r => this.linha(C, r)));
      if (idx.length || !volta) this._volta ||= Date.now(); if (volta) this._volta = Date.now();
      return { rows, lidas: novos.length, acabou: idx.length < max, meta: { cursor: Math.max(c, ...idx.map(r => +r.seq)) } };
    },
    async buscar(C, ks) {
      const por = {}, rows = []; ks.forEach(k => { const i = k.indexOf('|'); (por[k.slice(0, i)] ||= []).push(k.slice(i + 1)); });
      for (const [col, ids] of Object.entries(por)) for (let i = 0, n = col === 'photos' ? 6 : 50; i < ids.length; i += n) rows.push(...((await this.api(C, `registros?select=col,id,data,deleted,seq,updated_at&col=eq.${encodeURIComponent(col)}&id=in.(${encodeURIComponent(ids.slice(i, i + n).map(x => '"' + x.replace(/[\\"]/g, '\\$&') + '"').join())})`)) || []).map(r => this.linha(C, r)));
      const tem = new Set(rows.map(r => r.col + '|' + r.id)); return { rows, faltam: ks.filter(k => !tem.has(k)) };
    },
    montar(C, b) { b.corpo = { data: b.data, deleted: !b.data }; b.tam = b.peso = JSON.stringify(b.data || '').length; b.q = 1; },
    /* Nunca grava às cegas: registro novo só entra se ainda não existir lá; registro conhecido só muda se o servidor
       continuar na versão que este aparelho viu (seq). O que não entrar volta para a junção. */
    async enviar(C, l, confirma) {
      const mudou = [], recusados = [], dono = C.sess.uid;
      const poe = async g => {
        const rep = (await this.api(C, 'registros?on_conflict=user_id,col,id&select=col,id,seq', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(g.map(b => ({ user_id: dono, col: b.col, id: b.oid, ...b.corpo }))) })) || [];
        const m = new Map(rep.map(r => [r.col + '|' + r.id, +r.seq])), ok = g.filter(b => m.has(b.k)); ok.forEach(b => { b.seq = m.get(b.k); }); if (ok.length) await confirma(ok); mudou.push(...g.filter(b => !m.has(b.k)));
      };
      const troca = async ([b]) => {
        const rep = (await this.api(C, `registros?user_id=eq.${encodeURIComponent(dono)}&col=eq.${encodeURIComponent(b.col)}&id=eq.${encodeURIComponent(b.oid)}&seq=eq.${b.sh.seq}&select=seq`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(b.corpo) })) || [];
        if (rep.length) { b.seq = +rep[0].seq; await confirma([b]); } else mudou.push(b);
      };
      const cada = async (f, b) => { try { await f([b]); } catch (e) { if (!e.recusado) throw e; recusados.push([b, e.message]); } }; // um registro recusado não trava os outros
      const novos = l.filter(b => !b.sh?.seq), fila = l.filter(b => b.sh?.seq);
      if (novos.length) try { await poe(novos); } catch (e) { if (!e.recusado) throw e; for (const b of novos) await cada(poe, b); }
      const fim = await Promise.allSettled(Array.from({ length: 5 }, async () => { while (fila.length) await cada(troca, fila.shift()); })), erro = fim.find(x => x.status === 'rejected'); if (erro) throw erro.reason;
      return { mudou, recusados };
    },
    async vazia(C) { return !((await this.api(C, 'registros?select=id&deleted=eq.false&limit=1')) || []).length; },
  },

  /* Firebase (Firestore por REST): clinicas/{uid}/registros/{col|id} com col, id, del, dados (JSON), em (hora do servidor),
     ed (hora da edição), h (conferência do conteúdo), n (número de partes) e tam. Conteúdo grande vai em .../partes/{h_0..}. */
  firebase: {
    chave: 'cs_conta', ESPACO: 1073741824, espacoTxt: '1 GB', LOTE: 6000000, MAX: 400, JUNTO: 100000, negado: 'A nuvem recusou o acesso: falta publicar as regras de segurança do projeto.',
    DADOS: 'https://firestore.googleapis.com/v1/',
    pronto: () => !!(NUVEM.firebase?.apiKey && NUVEM.firebase?.projectId),
    erroDe(r) { const o = (Array.isArray(r.j) ? r.j[0] : r.j)?.error || {}; const e = new Error(o.message || (typeof o === 'string' ? o : '') || 'Erro ' + r.status); e.status = r.status; e.cod = o.status || ''; return e; },
    async auth(acao, body) {
      const r = await Rede.pedir(`https://identitytoolkit.googleapis.com/v1/accounts:${acao}?key=${encodeURIComponent(NUVEM.firebase.apiKey)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(acao === 'sendOobCode' ? { 'X-Firebase-Locale': 'pt-BR' } : {}) }, body: JSON.stringify(body) });
      if (r.ok) return r.j || {};
      const e = this.erroDe(r), c = e.message; e.cod = c.split(/[ :]/)[0];
      const T = { INVALID_LOGIN_CREDENTIALS: 'E-mail ou senha incorretos.', INVALID_PASSWORD: 'E-mail ou senha incorretos.', EMAIL_NOT_FOUND: 'E-mail ou senha incorretos.', INVALID_EMAIL: 'Confira o e-mail digitado.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.', RESET_PASSWORD_EXCEED_LIMIT: 'Muitos pedidos de link. Espere um pouco e tente de novo.', USER_DISABLED: 'Esta conta foi desativada.', WEAK_PASSWORD: 'Essa senha é fraca. Escolha outra.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Essa senha é fraca. Escolha outra.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Por segurança, saia, entre de novo e troque a senha em seguida.', TOKEN_EXPIRED: 'Sua sessão terminou. Entre de novo.', INVALID_ID_TOKEN: 'Sua sessão terminou. Entre de novo.', OPERATION_NOT_ALLOWED: 'A entrada por e-mail e senha não está ligada na nuvem.', PASSWORD_LOGIN_DISABLED: 'A entrada por e-mail e senha não está ligada na nuvem.' };
      e.message = T[e.cod] || (r.status === 429 ? T.TOO_MANY_ATTEMPTS_TRY_LATER : r.status >= 500 ? 'O servidor está indisponível no momento. Tente de novo em instantes.' : /api key/i.test(c) ? 'A chave da nuvem não foi aceita. Confira a configuração.' : 'Não foi possível entrar (' + e.cod + ').');
      throw e;
    },
    sess: j => ({ id: j.idToken, refresh: j.refreshToken, dura: j.expiresIn, email: j.email, uid: j.localId }),
    async entrar(email, password) { return this.sess(await this.auth('signInWithPassword', { email, password, returnSecureToken: true })); },
    async renovar(refresh) {
      const r = await Rede.pedir(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(NUVEM.firebase.apiKey)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refresh)}` });
      if (!r.ok) { const e = this.erroDe(r); e.recusada = /TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.message); throw e; }
      return { id: r.j.id_token, refresh: r.j.refresh_token, dura: r.j.expires_in, uid: r.j.user_id };
    },
    // o Google encerra as sessões dos outros aparelhos quando a senha muda; a resposta traz a sessão nova deste
    async senhaNova(token, password) { const j = await this.auth('update', { idToken: token, password, returnSecureToken: true }); return { outras: true, sess: j.idToken ? this.sess(j) : null }; },
    sair() {},
    esqueci(email) { return this.auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }).catch(e => { if (e.cod !== 'EMAIL_NOT_FOUND') throw e; }); },
    raiz: () => `projects/${NUVEM.firebase.projectId}/databases/(default)/documents`,
    casa(C) { return `${this.raiz()}/clinicas/${C.sess.uid}`; },
    async api(C, caminho, body) {
      for (let v = 0; ; v++) {
        const r = await C.comToken(t => Rede.pedir(this.DADOS + caminho, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, 90000));
        const e = r.ok && !(Array.isArray(r.j) && r.j[0]?.error) ? null : this.erroDe(r); if (!e) return r.j;
        if (e.status === 429 || e.cod === 'RESOURCE_EXHAUSTED') C.semCota(e);
        if (e.cod === 'ABORTED' && v < 3) { await new Promise(s => setTimeout(s, 400 * (v + 1))); continue; }
        e.recusado = e.cod === 'INVALID_ARGUMENT' || e.status === 413; e.mudou = ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND'].includes(e.cod); throw e;
      }
    },
    // hora do servidor com 9 casas, para comparar como texto
    hora: t => t ? t.replace(/(?:\.(\d+))?Z$/, (m, d) => '.' + (d || '').padEnd(9, '0') + 'Z') : '',
    nomeDoc(C, k) { return `${this.casa(C)}/registros/${k.replace(/[\/%]/g, encodeURIComponent)}`; },
    deDoc(d) { const f = d.fields || {}, n = x => +(f[x]?.integerValue || 0); return { col: f.col?.stringValue || '', id: f.id?.stringValue || '', deleted: !!f.del?.booleanValue, txt: f.dados?.stringValue || '', em: this.hora(f.em?.timestampValue || d.updateTime), ed: n('ed'), de: n('de'), h: f.h?.stringValue || '', n: n('n'), tam: n('tam'), seq: this.hora(d.updateTime), nome: d.name }; },
    // junta as partes e confere o conteúdo. O que não conferir fica anotado para nova tentativa: nunca some em silêncio
    async completar(C, rows) {
      const s = DB.db.transaction('sombra').objectStore('sombra'), sh = await Promise.all(rows.map(r => DB.req(s.get(r.col + '|' + r.id)))), out = [], tx = new Map();
      rows = rows.filter((r, i) => C.ehMarco(r) || !(sh[i]?.seq >= r.seq)); // já conhecidos: não baixa de novo
      const pedacos = rows.flatMap(r => r.deleted || !COLS.includes(r.col) ? [] : Array.from({ length: r.n }, (_, i) => `${r.nome}/partes/${r.h}_${i}`));
      for (let i = 0; i < pedacos.length; i += 8) for (const x of (await this.api(C, this.raiz() + ':batchGet', { documents: pedacos.slice(i, i + 8) })) || []) if (x.found) tx.set(x.found.name, x.found.fields?.t?.stringValue || '');
      C.meta.refazer ||= [];
      for (const r of rows) {
        const k = r.col + '|' + r.id;
        if (COLS.includes(r.col) && !r.deleted) {
          if (r.n) r.txt = Array.from({ length: r.n }, (_, i) => tx.get(`${r.nome}/partes/${r.h}_${i}`) || '').join('');
          try { if (SyncMerge.hash(r.txt) !== r.h) throw 0; r.data = JSON.parse(r.txt); } catch { if (!C.meta.refazer.includes(k)) C.meta.refazer.push(k); continue; }
        }
        C.meta.refazer = C.meta.refazer.filter(x => x !== k); delete r.txt; out.push(r);
      }
      return out;
    },
    consulta(C, ini, limite) {
      return this.api(C, this.casa(C) + ':runQuery', { structuredQuery: { from: [{ collectionId: 'registros' }], orderBy: [{ field: { fieldPath: 'em' }, direction: 'ASCENDING' }, { field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], ...(ini ? { startAt: { values: [{ timestampValue: ini.em }, ...(ini.nome ? [{ referenceValue: ini.nome }] : [])], before: !ini.nome } } : {}), limit: limite } });
    },
    /* A hora "em" é do servidor, mas duas gravações simultâneas podem aparecer fora de ordem. Por isso a próxima leitura
       recomeça 60 s antes da anterior (meta.lo); o que já é conhecido é ignorado. Dentro de uma leitura longa, a posição
       exata (em, nome) fica em meta.pg, para continuar de onde parou sem pular empates. */
    async ler(C, meta, lim) {
      const pg = meta.pg, res = (await this.consulta(C, pg || (meta.lo ? { em: meta.lo } : null), lim)) || [];
      const rows = res.filter(x => x.document).map(x => this.deDoc(x.document)), t1 = pg?.t1 || res.find(x => x.readTime)?.readTime || '', acabou = rows.length < lim, ult = rows[rows.length - 1];
      const lo = acabou && t1 ? [meta.lo || '', this.hora(new Date(Date.parse(t1) - 60000).toISOString())].sort()[1] : meta.lo;
      return { rows: await this.completar(C, rows), lidas: rows.length, acabou, meta: acabou ? { lo, pg: null } : { pg: { em: ult.em, nome: ult.nome, t1 } } };
    },
    async buscar(C, ks) {
      const res = [], nomes = ks.map(k => this.nomeDoc(C, k)); for (let i = 0; i < nomes.length; i += 100) res.push(...((await this.api(C, this.raiz() + ':batchGet', { documents: nomes.slice(i, i + 100) })) || []));
      const some = new Set(res.filter(x => x.missing).map(x => x.missing)); return { rows: await this.completar(C, res.filter(x => x.found).map(x => this.deDoc(x.found))), faltam: ks.filter((k, i) => some.has(nomes[i])) };
    },
    // corta sem partir um emoji ao meio; cada parte fica abaixo do limite de 1 MiB por documento
    fatias(s) { const max = /^[\x00-\x7f]*$/.test(s) ? 900000 : 300000, l = []; for (let i = 0; i < s.length;) { let f = Math.min(s.length, i + max); if (f < s.length && (s.charCodeAt(f - 1) & 0xfc00) === 0xd800) f--; l.push(s.slice(i, f)); i = f; } return l; },
    montar(C, b) {
      const T = v => ({ stringValue: v }), I = v => ({ integerValue: String(Math.round(v)) }), nome = this.nomeDoc(C, b.k), txt = b.data ? JSON.stringify(b.data) : '', h = txt ? SyncMerge.hash(txt) : '', pt = txt.length > this.JUNTO ? this.fatias(txt) : [], bytes = x => new Blob([typeof x === 'string' ? x : JSON.stringify(x)]).size;
      Object.assign(b, { h, n: pt.length, tam: bytes(txt) });
      b.partes = pt.map((t, i) => ({ update: { name: `${nome}/partes/${h}_${i}`, fields: { t: T(t) } } }));
      b.sobra = b.sh?.n && b.sh.h !== h ? Array.from({ length: b.sh.n }, (_, i) => ({ delete: `${nome}/partes/${b.sh.h}_${i}` })) : [];
      b.principal = { update: { name: nome, fields: { col: T(b.col), id: T(b.oid), del: { booleanValue: !b.data }, dados: T(pt.length ? '' : txt), h: T(h), n: I(pt.length), tam: I(b.tam), ed: I(b.ed ?? b.t + (C.sess?.skew || 0)), ...(b.de ? { de: I(b.de) } : {}) } }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }], currentDocument: b.sh?.seq ? { updateTime: b.sh.seq } : { exists: false } };
      b.pesos = b.partes.map(bytes); b.peso = b.pesos.reduce((a, x) => a + x, 0) + bytes(b.principal); b.q = 1 + b.partes.length + b.sobra.length;
    },
    async enviar(C, l, confirma) {
      const commit = w => this.api(C, this.raiz() + ':commit', { writes: w }), mudou = [], recusados = [];
      const grava = async g => {
        const w = [];
        for (const b of g) {
          // registro maior que um envio: manda as partes antes; ele só passa a valer com o principal, no último envio
          if (b.peso > this.LOTE) { let x = [], p = 0; for (const [i, y] of b.partes.entries()) { if (x.length && p + b.pesos[i] > this.LOTE) { await commit(x); x = []; p = 0; } x.push(y); p += b.pesos[i]; } if (x.length) await commit(x); } else w.push(...b.partes);
          b.pos = w.length; w.push(b.principal, ...b.sobra);
        }
        const rep = await commit(w); g.forEach(b => { b.seq = this.hora(rep.writeResults?.[b.pos]?.updateTime || rep.commitTime); }); await confirma(g);
      };
      try { await grava(l); }
      catch (e) {
        if (e.mudou) mudou.push(...l); else if (!e.recusado) throw e;
        else for (const b of l) try { await grava([b]); } catch (x) { if (x.mudou) mudou.push(b); else if (x.recusado) recusados.push([b, x.message]); else throw x; } // um registro recusado não trava os outros
      }
      return { mudou, recusados };
    },
    async vazia(C) { return !((await this.api(C, this.casa(C) + ':runQuery', { structuredQuery: { from: [{ collectionId: 'registros' }], where: { fieldFilter: { field: { fieldPath: 'del' }, op: 'EQUAL', value: { booleanValue: false } } }, limit: 1 } })) || []).some(x => x.document); },
  },
};
