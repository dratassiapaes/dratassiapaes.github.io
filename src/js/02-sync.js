/* ================= Nuvem: login + sincronização =================
   O servidor é escolhido em 00-nuvem.js e acessado por um adaptador (02-nuvens.js). Como a sincronização evita perder dados:
   - cada gravação entra no aparelho JUNTO com a pendência de envio (mesma transação);
   - a "sombra" guarda a última versão que o servidor e este aparelho tinham em comum;
   - o envio só é aceito se o servidor ainda estiver nessa versão. Se outro aparelho mudou o registro antes, o app baixa a
     versão dele, junta campo a campo (sombra x aqui x lá) e reenvia. Só quando o MESMO campo mudou nos dois é que fica o
     mais recente, e o outro valor vai para "Alterações para conferir", de onde pode ser recuperado;
   - registro apagado num aparelho e editado em outro é mantido;
   - a posição de leitura é gravada na mesma transação dos dados recebidos. */
const SYNC_NOMES = { logs: ['atividade', 'atividades'], patients: ['paciente', 'pacientes'], appointments: ['agendamento', 'agendamentos'], procedures: ['procedimento', 'procedimentos'], budgets: ['orçamento', 'orçamentos'], transactions: ['lançamento financeiro', 'lançamentos financeiros'], products: ['produto do estoque', 'produtos do estoque'], stockMoves: ['movimento de estoque', 'movimentos de estoque'], records: ['evolução', 'evoluções'], documents: ['documento', 'documentos'], facemaps: ['mapa facial', 'mapas faciais'], photos: ['foto', 'fotos'], settings: ['configuração', 'configurações'], waitlist: ['item da lista de espera', 'lista de espera'], tasks: ['tarefa', 'tarefas'], plans: ['plano de tratamento', 'planos de tratamento'], perio: ['periograma', 'periogramas'], packages: ['pacote', 'pacotes'], labs: ['serviço de laboratório', 'serviços de laboratório'], sterilizations: ['esterilização', 'esterilizações'], leads: ['contato', 'contatos'], surveys: ['pesquisa', 'pesquisas'], suppliers: ['fornecedor', 'fornecedores'], cashClosings: ['fechamento de caixa', 'fechamentos de caixa'] };
const SYNC_CAMPOS = { usos: 'Repartido entre atendimentos', fechadoPor: 'Fechado por', antes: 'Fechamentos anteriores', assCond: 'Pagamento assinado', parcelasMax: 'Máximo de parcelas da recepção', lancadoEm: 'Lançado em', refValor: 'Preço antes da mudança', refProcs: 'Procedimentos antes da mudança', estorno: 'Estorno na maquininha', temEstorno: 'Teve estorno', sesRef: 'Sessões de referência', voltouDe: 'Voltou de', doOrc: 'Veio do orçamento', venc: 'Vencimentos', visto: 'Visto pela dentista', emitido: 'Impresso ou enviado em', pacDados: 'Paciente como saiu no documento', anamneseRascPac: 'Anamnese em preenchimento pelo paciente', alertaConf: 'Alertas conferidos', abat: 'Desconto no atendimento', adendos: 'Adendos', alertaAntes: 'Alertas a conferir', repLegal: 'Representado por outra pessoa', representanteHist: 'Representantes anteriores', descontoMax: 'Desconto máximo da recepção', representante: 'Representante indicado', tabela: 'Preço de tabela', condRec: 'Condições escritas pela recepção', nome: 'Nome', celular: 'Celular', telefone: 'Telefone', email: 'E-mail', obs: 'Observações', data: 'Data', hora: 'Hora', status: 'Situação', valor: 'Valor', descricao: 'Descrição', duracao: 'Duração', nascimento: 'Nascimento', cpf: 'CPF', texto: 'Texto', titulo: 'Título', preco: 'Preço', custo: 'Custo', minimo: 'Mínimo', pagoEm: 'Pago em', forma: 'Forma de pagamento', vencimento: 'Vencimento', endereco: 'Endereço', anamnese: 'Anamnese', odontograma: 'Odontograma', itens: 'Itens', clinica: 'Clínica', agenda: 'Agenda', msgs: 'Mensagens', lotes: 'Lotes', qtd: 'Quantidade', tags: 'Etiquetas', regiao: 'Região', pontos: 'Pontos', r: 'Resposta', v: 'Resposta', d: 'Detalhe', faces: 'Faces', procedimentos: 'Procedimentos', procNomes: 'Procedimentos', anestesia: 'Anestésico', intercorrencias: 'Intercorrências', orientacoes: 'Orientações', profissional: 'Profissional', produtos: 'Produtos', opcoes: 'Opções', desconto: 'Desconto', descontoTipo: 'Desconto em', condicoes: 'Condições', pag: 'Pagamento', diluicao: 'Diluição', entrada: 'Entrada', formaEntrada: 'Forma da entrada', parcelas: 'Parcelas', autoLock: 'Bloqueio automático', tema: 'Aparência', pin: 'Senha do aparelho', equipe: 'Equipe', recepcao: 'Recepção', ativo: 'Ligado', ve: 'O que vê' };

/* ---------- registro assinado, aprovado ou trancado: nunca se mistura com a edição feita em outro aparelho ----------
   ok: está selado?  so: campos protegidos (sem isso, todos menos os "livres")  fixo(x): depois de selado o conteúdo não muda por nenhum caminho (documento só impresso ou enviado ainda aceita correção com motivo)
   mostra: o que aparece para conferir quando algo fica de fora */
const SELO = {
  records: { fixo: () => true, ok: r => Pront.trancado(r), conteudo: r => Pront.conteudo(r), livres: ['adendos', 'anulado'], mostra: ['data', 'regiao', 'procNomes', 'descricao', 'anestesia', 'intercorrencias', 'orientacoes', 'profissional', 'produtos'] },
  documents: { fixo: d => Docs.congelado(d), ok: d => Docs.congelado(d) || !!d.emitido?.em, conteudo: d => Docs.conteudo(d), livres: ['anulado'], mostra: ['titulo', 'data', 'texto'] },
  budgets: { ok: b => !!(b.assinatura || b.aprovadoEm), conteudo: b => SELO.budgets.so.slice(0, 11).map(k => b[k] ?? null), mostra: ['data', 'itens', 'opcoes', 'desconto', 'descontoTipo', 'condicoes', 'obs', 'pag', 'status'],
    so: ['pacienteId', 'data', 'validade', 'itens', 'desconto', 'descontoTipo', 'opcoes', 'opcao', 'condicoes', 'obs', 'pag', 'status', 'assinatura', 'assinadoEm', 'aprovadoEm', 'recusadoEm', 'motivoRecusa', 'recusaObs'] },
};
['facemaps', 'perio'].forEach(c => SELO[c] = { ok: f => !!f.trancado, livres: ['anulado', 'baixas', 'historico'], conteudo: f => { const { id, atualizadoEm, trancado, trancadoEm, trancadoPor, historico, anulado, baixas, ...o } = f; return o; }, mostra: ['data', 'obs', 'diluicao', 'regiao', 'pontos'] });

/* ---------- saldo de lote que soma entre aparelhos ----------
   products.sl = { 'lote|validade': { q: saldo de partida, c: { aparelho: [nº da mudança, soma do que ele pôs e tirou] } } }.
   Cada aparelho só mexe na conta dele. Por isso duas baixas iguais, feitas ao mesmo tempo, continuam sendo duas, e a mesma baixa recebida de volta não conta de novo.
   products.lotes continua sendo o que as telas leem; aqui ele é conferido e refeito a partir de sl. */
const Lote = {
  eu: 'p' + Math.random().toString(36).slice(2, 8),
  r3: n => +(+n || 0).toFixed(3),
  ch: l => (l.lote || '') + '|' + (l.validade || ''),
  soma(e) { return this.r3(Object.values(e.c || {}).reduce((s, x) => s + x[1], +e.q || 0)); },
  porChave(ls) { const m = {}; (ls || []).forEach(l => { const k = this.ch(l); m[k] = this.r3((m[k] || 0) + (+l.qtd || 0)); }); return m; },
  de(ls) { const o = {}; Object.entries(this.porChave(ls)).forEach(([k, q]) => { o[k] = { q, c: {} }; }); return o; },
  // põe na conta de "quem" a diferença entre os lotes e a conta de partida, somada sobre a conta atual
  lanca(ls, partida, atual, quem) {
    const at = this.porChave(ls), sl = clone(atual);
    for (const k of new Set([...Object.keys(at), ...Object.keys(partida)])) {
      const d = this.r3((at[k] || 0) - (partida[k] ? this.soma(partida[k]) : 0)); if (!d) continue;
      const e = sl[k] = sl[k] || { q: 0, c: {} }, [n, v] = e.c[quem] || [0, 0]; e.c[quem] = [n + 1, this.r3(v + d)];
    }
    return sl;
  },
  // refaz os lotes pela conta. Lote zerado que tem número sai da lista
  refaz(ls, sl) {
    const out = (ls || []).map(l => ({ ...l })), vi = new Set();
    for (let i = 0; i < out.length; i++) { const k = this.ch(out[i]); if (vi.has(k)) { out.splice(i--, 1); continue; } vi.add(k); if (sl[k]) out[i].qtd = this.soma(sl[k]); }
    Object.entries(sl).forEach(([k, e]) => { const q = this.soma(e), i = k.lastIndexOf('|'); if (q && !vi.has(k)) out.push({ lote: k.slice(0, i), validade: k.slice(i + 1), qtd: q }); });
    return out.filter(l => l.qtd !== 0 || !l.lote);
  },
  inicia(p) { if (p && !p.sl) p.sl = this.de(p.lotes); return p; },
  // chamado em toda gravação de produto; "ant" é o que está em memória
  antesDeGravar(o, ant) {
    const at = ant?.sl || o.sl; if (!at) { this.inicia(o); return; }
    const m = o.lotes || [], novo = this.lanca(m, o.sl || at, at, this.eu), z = new Set(m.filter(l => !l.qtd).map(this.ch)); // o zerado que a tela quis manter fica
    o.sl = novo; const r = this.refaz(m, novo); m.forEach(l => { if (z.has(this.ch(l)) && !r.some(x => this.ch(x) === this.ch(l))) r.push({ ...l, qtd: 0 }); }); if (JSON.stringify(r) !== JSON.stringify(m)) o.lotes = r;
  },
  conta(o, b, quem) { const p = o.sl || b?.sl || this.de(b ? b.lotes : o.lotes); return this.lanca(o.lotes, p, p, quem); }, // versão gravada pelo app antigo entra pela diferença
  junta(b, l, r, cx) {
    const L = this.conta(l, b, 'xa' + (localStorage.getItem('cs_ap') || '')), R = this.conta(r, b, 'xn'), B = b ? b.sl || this.de(b.lotes) : {}, M = SyncMerge, out = {};
    for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
      // conta recomeçada (cópia recuperada): sumiu dela alguém que estava na versão comum. O outro lado só soma o que fez depois da versão comum
      const z = B[k], zc = Object.keys(z?.c || {}), nova = e => !!z && (!e || zc.some(a => !e.c[a])), nx = nova(L[k]), ny = nova(R[k]), vazia = { q: 0, c: {} };
      if (nx && ny) { const e = cx.local ? L[k] : R[k]; if (e || L[k] || R[k]) out[k] = e || { q: 0, c: {} }; continue; }
      if (nx || ny) {
        const [n, v] = nx ? [L[k] || vazia, R[k]] : [R[k] || vazia, L[k]], e = out[k] = { q: this.r3(n.q + v.q - z.q), c: { ...n.c } };
        for (const a of Object.keys(v.c)) { const i = v.c[a], o = z.c?.[a], d = this.r3(i[1] - (o?.[1] || 0)); if (d) { const m = e.c[a]; e.c[a] = [Math.max(i[0], m?.[0] || 0), this.r3((m?.[1] || 0) + d)]; } }
        continue;
      }
      const x = L[k], y = R[k]; if (!x || !y) { out[k] = x || y; continue; }
      if (!z && this.r3(x.q - y.q)) { const [f, s] = cx.local ? [x, y] : [y, x], a = this.soma(f), c = this.soma(s); out[k] = f; if (a !== c) cx.perdas?.push({ p: ['lotes', { k }, 'qtd'], ficou: a, saiu: c }); continue; } // partidas diferentes e sem versão comum: fica uma, e a outra aparece para conferir
      const e = out[k] = { q: z ? this.r3(x.q + y.q - (x.q === y.q ? x.q : z.q)) : x.q, c: {} };
      for (const a of new Set([...Object.keys(x.c), ...Object.keys(y.c)])) { const i = x.c[a], j = y.c[a], o = z?.c?.[a]; e.c[a] = !i ? j : !j ? i : M.igual(i, j) || M.igual(i, o) ? j : M.igual(j, o) ? i : i[0] >= j[0] ? i : j; }
    }
    return { sl: out, lotes: this.refaz([...(l.lotes || []), ...(r.lotes || [])], out) };
  },
};
/* ---------- representante indicado: encerrado não volta, e quem perde a vez vai para o histórico ---------- */
const Repr = {
  id: x => x.ini || x.reg || '', nome: x => String(x?.nome || '').trim().toLowerCase(),
  mesma(x, y) { return this.id(x) && this.id(x) === this.id(y) || (!(x.ini && y.ini) && this.nome(x) === this.nome(y) && (x.em || '') === (y.em || '')); },
  junta(b, l, r, cx) {
    const M = SyncMerge, h = [], tem = o => (o?.representante?.nome ? o.representante : null), x = tem(l), y = tem(r), z = tem(b);
    [...(r.representanteHist || []), ...(l.representanteHist || [])].forEach(i => { const j = h.findIndex(k => this.mesma(k, i)); if (j < 0) h.push(i); else if (i.ate && (!h[j].ate || i.ate < h[j].ate)) h[j] = i; });
    const vale = o => o && !h.some(k => k.ate && this.mesma(k, o)); let a = null; const vx = vale(x), vy = vale(y), quando = o => String(o.reg || o.em || '');
    if (vx && vy) {
      if (this.mesma(x, y)) a = z && M.igual(x, z) ? y : z && M.igual(y, z) ? x : quando(x) > quando(y) ? x : y;
      else { a = quando(x) > quando(y) ? x : y; const p = a === x ? y : x; h.push({ ...p, ate: String(a.reg || '').slice(0, 10) || a.em || todayISO(), ateAutor: 'Duas indicações em aparelhos diferentes' }); cx.perdas.push({ p: ['representante'], ficou: a, saiu: p }); }
    } else { a = vx ? x : vy ? y : null; if (a && z && M.igual(a, z)) a = null; } // o outro lado tirou e aqui nada mudou
    return { representante: a, ...(h.length ? { representanteHist: h.sort((p, q) => String(p.ate || '').localeCompare(String(q.ate || ''))) } : {}) };
  },
};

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
  // os dois lados mudaram e não há versão comum: o que só um deles tem fica, e aparece para conferir (o outro pode ter retirado)
  so1(cx, p, v) { if (cx.duas && v !== undefined && v !== null && v !== '' && v !== false && !(typeof v === 'object' && !Object.keys(v).length)) cx.perdas.push({ p, ficou: v, saiu: null, so: true }); },
  // cx: { base: há versão comum?, local: vence o local?, duas: ver so1, perdas: [] }
  junta(b, l, r, cx, cam = []) {
    if (this.igual(l, r)) return r;
    const vz = x => x === undefined || x === null || x === ''; // campo que o formulário só passou a gravar vazio não é edição
    if (cx.base) { if (this.igual(b, l) || vz(b) && vz(l)) return r; if (this.igual(b, r) || vz(b) && vz(r)) return l; }
    else { if (l === undefined) { this.so1(cx, cam, r); return r; } if (r === undefined) { this.so1(cx, cam, l); return l; } }
    if (this.obj(l) && this.obj(r)) {
      const bo = this.obj(b) ? b : {}, out = {};
      for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = this.junta(bo[k], l[k], r[k], cx, [...cam, k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r)) {
      const ba = Array.isArray(b) ? b : [], f = this.chaveLista(l, r, ba);
      if (f) {
        const mb = new Map(ba.map(x => [f(x), x])), mr = new Map(r.map(x => [f(x), x])), out = [], vistos = new Set();
        for (const x of l) { const k = f(x); vistos.add(k); if (mr.has(k)) out.push(this.junta(mb.get(k), x, mr.get(k), cx, [...cam, { k }])); else if (!mb.has(k) || !this.igual(mb.get(k), x)) { out.push(x); this.so1(cx, [...cam, { k }], x); } }
        for (const x of r) { const k = f(x); if (!vistos.has(k) && (!mb.has(k) || !this.igual(mb.get(k), x))) { out.push(x); this.so1(cx, [...cam, { k }], x); } }
        return out;
      }
      const cj = a => new Set(a.map(x => this.chave(x))), sb = cj(ba), sl = cj(l), sr = cj(r);
      if (cx.duas && [...l, ...r].every(x => !x || typeof x !== 'object')) [...l.filter(x => !sr.has(this.chave(x))), ...r.filter(x => !sl.has(this.chave(x)))].forEach(x => this.so1(cx, [...cam, { k: x }], x));
      if ([...l, ...r].every(x => !x || typeof x !== 'object')) return [...l.filter(x => sr.has(this.chave(x)) || !sb.has(this.chave(x))), ...r.filter(x => !sl.has(this.chave(x)) && !sb.has(this.chave(x)))];
      if (cx.base && [...sb].every(k => sl.has(k) && sr.has(k))) return [...l, ...r.filter(x => !sl.has(this.chave(x)))]; // os dois só acrescentaram
    }
    if (cam[0] === 'atualizadoEm') return String(l) > String(r) ? l : r;
    // sem versão comum, um texto preenchido vale mais que o campo vazio do outro. Os dois aparecem para conferir
    const cheio = !cx.base && typeof (l ?? '') === 'string' && typeof (r ?? '') === 'string' && !l !== !r, [fica, sai] = (cheio ? !!l : cx.local) ? [l, r] : [r, l];
    cx.perdas.push({ p: cam, ficou: fica ?? null, saiu: sai ?? null });
    return fica;
  },
  // junta duas versões do mesmo registro respeitando o que está selado. Em cx.selo volta o que ficou de fora
  registro(col, b, l, r, cx) {
    if (col === 'products' && !this.igual(l, r)) { const sem = x => { if (!x) return x; const { lotes, sl, ...k } = x; return k; }; return { ...this.junta(sem(b), sem(l), sem(r), cx), ...Lote.junta(b, l, r, cx), id: l.id }; }
    if (col === 'patients' && (l.representante !== undefined || r.representante !== undefined) && !(this.igual(l.representante, r.representante) && this.igual(l.representanteHist, r.representanteHist))) {
      const rep = Repr.junta(b, l, r, cx), sem = x => { if (!x) return x; const { representante, representanteHist, ...k } = x; return k; }; return { ...this._registro(col, sem(b), sem(l), sem(r), cx), ...rep };
    }
    const o = this._registro(col, b, l, r, cx); if (col === 'budgets' && o.anulado) o.status = 'Cancelado'; // cancelado num aparelho vence a situação mudada no outro
    return o;
  },
  _registro(col, b, l, r, cx) {
    const s = SELO[col], id = l.id;
    // a mesma cobrança recebida em dois aparelhos: fica a baixa de maior valor, inteira, e as duas aparecem para conferir
    if (col === 'transactions' && l.pagoEm && r.pagoEm && !b?.pagoEm) {
      const ks = ['valor', 'pagoEm', 'forma', 'desconto', 'juros', 'multa'], pg = x => this.chave(ks.map(k => x[k] || 0)); if (pg(l) !== pg(r)) {
        const [w, y] = +l.valor > +r.valor ? [l, r] : [r, l]; cx.pago = { campos: ks.filter(k => !this.igual(w[k] || 0, y[k] || 0)).map(k => ({ p: [k], ficou: w[k] ?? null, saiu: y[k] ?? null })) }; return { ...w, id };
      }
    }
    // recebida num aparelho e com o valor mudado no outro: vale o que foi recebido de verdade, e a mudança aparece para conferir
    if (col === 'transactions' && !b?.pagoEm && !l.pagoEm !== !r.pagoEm) {
      const [w, y] = l.pagoEm ? [l, r] : [r, l], PG = ['valor', 'pagoEm', 'forma', 'desconto', 'juros', 'multa', 'taxaPct', 'cartaoParcelas', 'baixadoPor', 'descontoPor', 'lancadoEm', 'temEstorno'], c = { ...cx, perdas: [] }, out = this.junta(b, l, r, c);
      PG.forEach(k => { if (w[k] === undefined) delete out[k]; else out[k] = w[k]; }); cx.perdas.push(...c.perdas.filter(x => !PG.includes(x.p[0])));
      const campos = ['valor', 'forma'].filter(k => !this.igual(w[k] || 0, y[k] || 0) && !(b && this.igual(b[k] || 0, y[k] || 0))).map(k => ({ p: [k], ficou: w[k] ?? null, saiu: y[k] ?? null }));
      if (campos.length) cx.pago = { campos, mudou: true }; return { ...out, id };
    }
    if (s && !this.mesmo(l, r)) {
      const L = s.ok(l), R = s.ok(r), c = x => this.chave(s.conteudo(x)), cl = c(l), cr = c(r);
      if ((L || R) && cl !== cr) {
        const B = b && s.ok(b), cb = b && c(b); let vence = R ? 'r' : 'l';
        if (B && s.fixo?.(b)) vence = cr === cb ? 'r' : cl === cb ? 'l' : vence;
        else if (B && (cb === cr || cb === cl)) vence = ''; // só um lado mexeu, e mexeu de propósito num registro já selado
        else if (!b && L && R) vence = cx.local ? 'l' : 'r';
        if (vence) {
          const [w, y] = vence === 'l' ? [l, r] : [r, l], out = this.junta(b, l, r, { ...cx, perdas: [] }), protege = s.so || [...new Set([...Object.keys(w), ...Object.keys(y)])].filter(k => k !== 'id' && k !== 'atualizadoEm' && !s.livres.includes(k));
          for (const k of protege) if (w[k] === undefined) delete out[k]; else out[k] = w[k];
          const campos = s.mostra.filter(k => !this.igual(w[k] || '', y[k] || '') && !(b && this.igual(b[k] || '', y[k] || ''))).map(k => ({ p: [k], ficou: w[k] ?? null, saiu: y[k] ?? null })), duas = s.ok(y);
          if (campos.length || duas) cx.selo = { campos, ...(duas ? { duas, dados: y } : {}) };
          out.id = id; return out;
        }
      }
    }
    // anamnese: cada preenchimento é um documento inteiro. Dois diferentes não se misturam: o mais novo é o atual e o outro vai para o histórico
    const an = o => o?.anamnese?.data ? o.anamnese : null, x = an(l), y = an(r), ac = a => a && this.chave([a.r, a.meds, a.obs]);
    if (col === 'patients' && x && y && ac(x) !== ac(y) && !(b && (this.igual(b.anamnese, x) || this.igual(b.anamnese, y)))) {
      const local = String(x.em || x.data) >= String(y.em || y.data), [w, z] = local ? [x, y] : [y, x], sem = o => { const { anamnese, ...k } = o || {}; return k; };
      const out = this.junta(b && sem(b), sem(l), sem(r), cx), h = [...(out.anamneseHist || [])]; if (!h.some(a => a.em === z.em && ac(a) === ac(z) && !a.assinatura === !z.assinatura)) h.push(z);
      // o "sim" da outra que a atual nega ou não responde continua como alerta até a dentista conferir
      out.alertaAntes = JSON.parse(JSON.stringify(out.alertaAntes || {})); if (typeof Anam !== 'undefined') { const n = Anam.somaAntes(out, z, w); if (n.length) cx.risco = n.length; } else if (!Object.keys(out.alertaAntes).length) delete out.alertaAntes;
      cx.anam = true; return { ...out, id, anamnese: w, anamneseHist: h.filter(a => !(a.em === w.em && ac(a) === ac(w))).sort((p, q) => String(q.em || q.data).localeCompare(String(p.em || p.data))) };
    }
    return this.junta(b, l, r, cx);
  },
  passo(o, k) { if (o == null) return undefined; if (!this.obj(k)) return o[k]; const f = Array.isArray(o) && this.chaveLista(o); return f ? o.find(x => f(x) === k.k) : undefined; },
};

const Cloud = {
  sess: null, busy: false, again: false, status: '', lastOk: '', pendentes: 0, conflitos: 0, vencida: false, erro: '', temNova: false, desconhecidas: 0,
  meta: { id: '_meta' }, _t: null, _ger: {}, _falhas: new Map(), _suja: false, _pend: null, _abas: new Map(), _pagina: 150, _canal: null, _uso: Date.now(),
  mudou: false, _usa: null, // nuvem anterior, só enquanto se muda de uma para outra
  get ad() { return Nuvens[this._usa || NUVEM.tipo]; },
  enabled: () => !!Nuvens[NUVEM.tipo]?.pronto(),
  on() { return this.enabled() && !!this.sess; },
  // anota pendências sempre que os dados pertencem a uma conta, mesmo com a sessão vencida
  rastreia() { return this.enabled() && !!(this.sess || this.meta.dono || this.depois()); },
  // no meio da troca de nuvem, a pessoa escolheu usar só este aparelho e entrar na conta nova depois
  depois: () => !!localStorage.getItem('cs_depois'),
  load() { try { this.sess = JSON.parse(localStorage.getItem(this.ad.chave) || 'null'); } catch { this.sess = null; } this.lastOk = localStorage.getItem('cs_ok') || ''; },
  persist() { this.sess ? localStorage.setItem(this.ad.chave, JSON.stringify(this.sess)) : localStorage.removeItem(this.ad.chave); },
  async preparar() {
    const meta = this.meta = (await DB.req(DB.db.transaction('sombra').objectStore('sombra').get('_meta'))) || { id: '_meta' }, ls = k => localStorage.getItem(k);
    if (!meta.nuvem) { // primeira abertura desta versão, ou o navegador apagou o banco e deixou o resto
      if (ls('cs_nuvem')) meta.nuvem = ls('cs_nuvem');
      else if (ls('cs_seq') !== null || ls('cs_sess') || ls('cs_ok')) { // o app anterior já usava a nuvem neste aparelho
        meta.nuvem = 'supabase'; if (ls('cs_seq') !== null) meta.legado = +ls('cs_seq') || 0; // até onde o app anterior tinha lido
        try { meta.dono = JSON.parse(ls('cs_sess'))?.uid; } catch {}
      } else meta.nuvem = NUVEM.tipo;
    }
    localStorage.setItem('cs_nuvem', meta.nuvem); this.mudou = this.enabled() && meta.nuvem !== NUVEM.tipo; if (this.mudou) this._usa = meta.nuvem;
    this.load();
    const sig = COLS.join();
    if (meta.cols !== sig) Object.assign(meta, { cols: sig, cursor: 0, lo: '', pg: null, varrido: false }); // esta versão conhece coleções novas: relê tudo
    await this.salvarMeta(); localStorage.removeItem('cs_seq');
    try { this._canal = new BroadcastChannel('clinica-studio'); this._canal.onmessage = e => this.deOutraAba(e.data); } catch {}
    addEventListener('storage', e => { if (e.key !== this.ad.chave) return; this.load(); if (!this.sess) this.venceu(); });
    await this.contar(); this.vaga();
    { const tx = DB.db.transaction('sombra', 'readwrite'); tx.objectStore('sombra').openCursor(IDBKeyRange.bound('x:', 'x:\uffff')).onsuccess = e => { const c = e.target.result; if (!c) return; if (Date.now() - c.value.quando > 30 * 864e5) c.delete(); c.continue(); }; }
  },
  // nome curto desta aba na conta do estoque: "aparelho + vaga". A vaga fica presa enquanto a aba está aberta; assim a conta não cresce a cada abertura
  vaga() {
    let ap = localStorage.getItem('cs_ap'); if (!ap) localStorage.setItem('cs_ap', ap = Math.random().toString(36).slice(2, 7)); if (!navigator.locks) return;
    const tenta = i => { if (i < 12) navigator.locks.request('cs-vaga' + i, { ifAvailable: true }, l => l ? (Lote.eu = ap + i, new Promise(() => {})) : tenta(i + 1)).catch(() => {}); }; tenta(0);
  },
  salvarMeta() { const tx = DB.db.transaction('sombra', 'readwrite'); tx.objectStore('sombra').put(this.meta); return DB.done(tx); },

  /* ---------- conta ---------- */
  setSess({ id, refresh, dura, email, uid: u }) {
    // diferença entre o relógio do aparelho e o do servidor
    let skew = 0; try { const iat = JSON.parse(atob(id.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).iat; if (iat) skew = iat * 1000 - Date.now(); } catch {}
    this.sess = { access: id, refresh, exp: Date.now() + ((+dura || 3600) - 60) * 1000, email: email || this.sess?.email, uid: u || this.sess?.uid, skew: Math.abs(skew) > 5000 ? skew : 0 };
    this.vencida = false; this.persist();
  },
  agora() { return Date.now() + (this.sess?.skew || 0); },
  async login(email, senha) { const s = await this.ad.entrar(email, senha); this.setSess({ ...s, email: s.email || email }); },
  async token() {
    if (!this.sess) throw new Error('Sem login');
    if (Date.now() <= this.sess.exp) return this.sess.access;
    this._renova ||= (async () => {
      const velho = this.sess.refresh; this.load(); if (this.sess && this.sess.refresh !== velho && Date.now() <= this.sess.exp) return; // outra aba já renovou
      try { this.setSess(await this.ad.renovar(velho)); } catch (e) { if (e.recusada) this.venceu(); throw e; } // só sai quando o servidor recusa; falha passageira não derruba
    })().finally(() => { this._renova = null; });
    await this._renova; if (!this.sess) throw new Error('Sem login'); return this.sess.access;
  },
  // faz o pedido com a sessão atual e renova uma vez se o servidor disser que venceu
  async comToken(f) { for (let v = 0; ; v++) { const r = await f(await this.token()); if (r.status === 401 && !v && this.sess) { this.sess.exp = 0; continue; } return r; } },
  venceu() {
    this.sess = null; this.vencida = true; this.persist(); this.setStatus();
    if (!this.ocupado()) Gate.show('Sua sessão terminou. Entre de novo para continuar: nada do que você fez se perdeu.');
  },
  // troca a senha e encerra as outras sessões; devolve se os outros aparelhos foram desconectados
  async trocarSenha(nova) {
    const r = await this.ad.senhaNova(await this.token(), nova); if (r.sess) this.setSess(r.sess);
    localStorage.removeItem('cs_trocar'); Ativ.add('Senha da conta trocada', r.outras ? 'Outros aparelhos desconectados' : ''); return r.outras;
  },
  logout() { const t = this.sess?.access; this.sess = null; this.vencida = false; this.persist(); if (t) this.ad.sair(t); },
  vinculado() { return !!this.sess && !this.mudou && this.meta.dono === this.sess.uid; },
  semCota(e) { const n = Math.min(4, (this._cotaN || 0) + 1); this._cotaN = n; localStorage.setItem('cs_cota', Date.now() + n * 15 * 60000); e.cota = true; }, // espera 15, 30, 45 e 60 min
  cota() { const f = (+localStorage.getItem('cs_cota') || 0) - Date.now(); if (f > 65 * 6e4) { localStorage.removeItem('cs_cota'); return 0; } return Math.max(0, f); },
  // esquece o que se referia à nuvem anterior; dados, pendências e conferências do aparelho ficam
  // e a última versão comum de cada registro ("v:") serve de base: sem ela, o que outro aparelho já removeu na nuvem nova voltaria
  /* As configurações como estão na nuvem anterior. Se este aparelho já as tinha lido antes de existir a "sombra", elas não chegam de novo.
     E o app antigo as reenvia a toda hora: podem ter subido de novo logo depois da leitura, e aí entram como uma leitura normal.
     Sem isto, o que outro aparelho mudou nas configurações perderia para o valor antigo e iria para conferência */
  async cfgAnterior() {
    const k = 'settings|main', sh = await DB.req(DB.db.transaction('sombra').objectStore('sombra').get(k)), ate = +this.meta.cursor || +this.meta.legado || 0; if (sh?.data || !ate) return;
    const r = (await this.ad.buscar(this, [k])).rows.find(x => x.id === 'main'); if (!r?.data || r.deleted) return; if (+r.seq > ate) return this.aplicar([r]);
    const tx = DB.db.transaction('sombra', 'readwrite'), fim = DB.done(tx); tx.objectStore('sombra').put({ id: k, seq: r.seq, data: SyncMerge.resumo(SyncMerge.limpo(r.data)), em: r.data.atualizadoEm || new Date(0).toISOString() }); await fim;
  },
  async mudarNuvem() {
    const emailAnt = this.sess?.email || this.meta.email || localStorage.getItem('cs_email') || ''; this.logout(); const cheg = await DB.req(DB.db.transaction('chegadas').objectStore('chegadas').getAll()), visto = Math.max(0, Math.min(+this.meta.cursor || +this.meta.legado || 0, ...cheg.map(x => +x.seq - 1 || Infinity))), tx = DB.db.transaction(['sombra', 'chegadas'], 'readwrite'), fim = DB.done(tx), so = tx.objectStore('sombra'); this.meta = { id: '_meta', cols: COLS.join(), nuvem: NUVEM.tipo, veio: true, ...(visto ? { visto } : {}), ...(emailAnt && this.meta.dono ? { emailAnt } : {}) }; // visto: até onde este aparelho leu a nuvem anterior; veio: passou pela troca, mesmo sem saber até onde leu
    const l = await DB.req(so.getAll()); so.clear(); tx.objectStore('chegadas').clear(); so.put(this.meta);
    l.forEach(x => { if (x.id !== '_meta' && !/^[vex]:/.test(x.id) && (x.data ? x.em : x.data === null)) so.put({ id: 'v:' + x.id, data: x.data, em: x.em || '', seq: +x.seq || 0 }); }); await fim; // sem dados: já tinha sido excluído
    localStorage.setItem('cs_nuvem', NUVEM.tipo); this.mudou = false; this._usa = null; ['cs_ok', 'cs_cota', 'cs_trocar'].forEach(k => localStorage.removeItem(k)); this.load();
  },

  /* ---------- gravação local ---------- */
  item: (col, oid, del) => ({ id: col + '|' + oid, col, oid, del: !!del, t: Date.now() + Math.random() }),
  // grava (ou apaga, com obj nulo) o registro e a pendência na mesma transação
  _emCurso: 0, _esperam: [],
  _gravou() { if (--this._emCurso <= 0) { this._emCurso = 0; this._esperam.splice(0).forEach(f => f(!this._falhas.size)); } },
  // espera tudo o que foi mandado gravar chegar ao aparelho. Devolve se deu certo
  gravado() { return this._emCurso ? new Promise(r => this._esperam.push(r)) : Promise.resolve(!this._falhas.size); },
  gravar(c, id, obj, resta = 1, nova = true) {
    if (nova) this._emCurso++; const k = c + '|' + id; this._ger[k] = (this._ger[k] || 0) + 1; this._suja = false;
    const falhou = e => {
      if (resta) { const de = () => this.gravar(c, id, obj, 0, false); DB.open().then(de, de); return; }
      console.error('gravar', c, e); this._falhas.set(k, { c, id, obj: obj && clone(obj) }); this._gravou(); this.setStatus();
      UI.toast(/quota/i.test(e?.name || '') ? 'A memória do aparelho está cheia: a última alteração ainda não foi salva.' : 'A última alteração ainda não foi salva neste aparelho. Vou tentar de novo.', 'err');
    };
    try {
      const marca = this.rastreia(), ab = obj && this._abas.get(k)?.b, copia = marca && !obj && c === 'patients'; this._abas.delete(k); const tx = DB.db.transaction([c, ...(marca ? ['outbox'] : []), ...(copia ? ['sombra'] : []), ...(ab ? ['conflitos'] : [])], 'readwrite'), so = tx.objectStore(c);
      if (ab) so.get(id).onsuccess = e => { // outra aba gravou este registro com esta tela aberta: soma as duas edições
        const la = e.target.result, M = SyncMerge; if (!la || M.mesmo(la, ab)) return so.put(obj);
        const cx = { base: true, local: true, perdas: [] }, m = { ...M.registro(c, M.resumo(M.limpo(ab)), obj, la, cx), atualizadoEm: obj.atualizadoEm }, p = cx.perdas.filter(x => x.p[0] !== 'atualizadoEm'), an = (tipo, x = {}) => tx.objectStore('conflitos').put({ id: uid(), quando: new Date().toISOString(), col: c, oid: id, tipo, nome: this.rotulo(c, obj), ...x });
        so.put(m); this.noCache(c, id, m); if (p.length) an('campos', { campos: p }); if (cx.selo) an('selado', cx.selo); if (cx.anam) an('anamnese'); if (cx.pago) an('pago', cx.pago); if (cx.risco) this._risco.add(id); if (!marca) this.contar();
      };
      else if (copia) so.get(id).onsuccess = e => { if (e.target.result) tx.objectStore('sombra').put(this.apagado(e.target.result)); so.delete(id); };
      else obj ? so.put(obj) : so.delete(id);
      if (marca) { const o = tx.objectStore('outbox'), it = this.item(c, id, !obj); if (this._fabrica) o.get(it.id).onsuccess = e => { if (!e.target.result) o.put({ ...it, cp: true }); }; else o.put(it); }
      tx.onabort = () => falhou(tx.error);
      tx.oncomplete = () => { if (this._falhas.delete(k)) this.setStatus(); this._canal?.postMessage([k]); if (marca) this.contar(); this._gravou(); };
      if (marca) this.soon();
    } catch (e) { if (e.name === 'DataCloneError' || e.name === 'DataError') { this._gravou(); throw e; } falhou(e); }
  },
  async markAll() {
    const tx = DB.db.transaction([...COLS, 'outbox'], 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox'), ja = new Map((await DB.req(o.getAll())).map(x => [x.id, x])), cp = this.meta.visto ? { cp: true } : {}; // cp: não estava pendente, é só cópia do que a nuvem anterior tinha
    for (const c of COLS) (await DB.req(tx.objectStore(c).getAllKeys())).forEach(id => { const { erro, ate, ...x } = ja.get(c + '|' + id) || { ...this.item(c, id, false), ...cp }; o.put(x); });
    await fim;
  },
  async limparLocal() {
    const n = [...COLS, 'outbox', 'sombra', 'chegadas', 'conflitos', 'copias', 'atividades'], tx = DB.db.transaction(n, 'readwrite'), fim = DB.done(tx);
    n.forEach(c => tx.objectStore(c).clear()); this.meta = { id: '_meta', cols: COLS.join(), nuvem: this.meta.nuvem }; tx.objectStore('sombra').put(this.meta);
    await fim; await DB.loadAll(); this._falhas.clear(); Rasc.limpar(); Object.keys(localStorage).filter(k => /^(ce_rascunho_|crm_pend$|crm_quem$|cs_email$)/.test(k)).forEach(k => localStorage.removeItem(k)); limpaPapel();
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
    if (this.ocupado()) { chaves.forEach(k => { if (this._abas.has(k)) return; const i = k.indexOf('|'), c = k.slice(0, i), o = COLS.includes(c) && !LAZY.includes(c) && DB.get(c, k.slice(i + 1)); this._abas.set(k, { b: o ? clone(o) : null }); }); return; }
    let cfg = false;
    for (const k of chaves) { const i = k.indexOf('|'), c = k.slice(0, i), id = k.slice(i + 1); if (!COLS.includes(c) || LAZY.includes(c)) continue; this.noCache(c, id, await DB.req(DB.db.transaction(c).objectStore(c).get(id))); if (c === 'settings') cfg = true; }
    this.contar(); afterRemoteChange(cfg);
  },
  // atualiza o MESMO objeto em memória: quem já o tem em mãos não grava uma versão velha por cima
  noCache(c, id, o) {
    if (LAZY.includes(c)) return; const l = DB.cache[c], i = l.findIndex(x => x.id === id); if (o && c === 'products') o = Lote.inicia({ ...o });
    if (!o) { if (i >= 0) l.splice(i, 1); return; }
    if (i < 0) { l.push(o); return; }
    const a = l[i]; for (const k of Object.keys(a)) if (!(k in o)) delete a[k]; Object.assign(a, o);
  },

  /* ---------- recebimento ---------- */
  // do que o servidor listou, separa o que falta baixar. Foto que o app anterior já tinha baixado não é baixada de novo
  async inedito(l) {
    const tx = DB.db.transaction(['sombra', 'chegadas', 'outbox', 'photos']), novos = [], rows = [], tem = (s, k) => DB.req(tx.objectStore(s).get(k));
    const inf = await Promise.all(l.map(r => { const k = r.col + '|' + r.id; return Promise.all([tem('sombra', k), tem('chegadas', k), tem('outbox', k), r.col === 'photos' && r.seq <= this.meta.legado ? DB.req(tx.objectStore('photos').getKey(r.id)) : null]); }));
    l.forEach((r, i) => {
      const [sh, est, ob, foto] = inf[i]; if (sh?.seq >= r.seq || est?.seq >= r.seq) return;
      if (!COLS.includes(r.col)) rows.push(r); else if (foto && !ob && !sh) rows.push({ ...r, adota: true }); else novos.push(r);
    });
    return { novos, rows };
  },
  // entrou outra conta no meio de um ciclo: o que faltava dele para aqui, para nada de uma conta ir para a outra
  mesmaConta() { if (this._de && this.sess?.uid !== this._de) throw new Error('A conta mudou no meio da sincronização.'); },
  async aplicar(rows, { meta, usando = false } = {}) {
    this.mesmaConta();
    this.desconhecidas += rows.filter(r => !COLS.includes(r.col)).length;
    const marco = rows.find(this.ehMarco); rows = rows.filter(r => COLS.includes(r.col) && r.id && !this.ehMarco(r)); const M = SyncMerge, mudou = [];
    const tx = DB.db.transaction([...new Set(rows.map(r => r.col)), 'outbox', 'sombra', 'chegadas', 'conflitos'], 'readwrite'), fim = DB.done(tx); fim.catch(() => {});
    const st = n => tx.objectStore(n), ger = rows.map(r => this._ger[r.col + '|' + r.id] || 0);
    const lidos = await Promise.all(rows.map(r => { const k = r.col + '|' + r.id; return Promise.all([DB.req(st('sombra').get(k)), DB.req(st('outbox').get(k)), DB.req(st(r.col).get(r.id)), DB.req(st('chegadas').get(k)), DB.req(st('sombra').get('v:' + k)), DB.req(st('sombra').get('e:' + k))]); }));
    // daqui até o fim é tudo síncrono: nenhuma edição da tela entra no meio
    rows.forEach((r, i) => {
      const k = r.col + '|' + r.id, [sh, ob, loc, est, vel, env] = lidos[i], seq = r.seq;
      if ((sh && sh.seq >= seq) || (est && est.seq > seq)) { if (est && est.seq <= (sh?.seq || '')) st('chegadas').delete(k); return; }
      if (r.adota && !loc) { st('sombra').put({ id: k, seq, data: { id: r.id }, tam: 0 }); return; }
      const rem = r.adota ? loc : r.deleted ? null : { ...(r.data || {}), id: r.id }, vista = r.vista || (!sh && seq <= this.meta.legado); // versão que o app anterior já tinha lido
      const igualAqui = loc && rem ? M.mesmo(loc, rem) : !loc && !rem;
      // registro em uso na tela, alterado neste instante ou com edição que não coube no aparelho e só existe na memória: guarda a novidade e junta depois
      if (!igualAqui && ((usando && loc) || this._falhas.has(k) || (this._ger[k] || 0) !== ger[i])) { st('chegadas').put({ ...r, vista, id: k, oid: r.id }); return; }
      st('chegadas').delete(k);
      const grava = o => { if (!o && loc && r.col === 'patients') st('sombra').put(this.apagado(loc)); o ? st(r.col).put(o) : st(r.col).delete(r.id); this.noCache(r.col, r.id, o); mudou.push(k); };
      const pronto = () => { if (ob) st('outbox').delete(k); };
      const anota = (tipo, x = {}) => st('conflitos').put({ id: uid(), quando: new Date().toISOString(), col: r.col, oid: r.id, tipo, nome: this.rotulo(r.col, loc || rem), ...x });
      /* troca de nuvem (ver ehMarco): q é até onde tinha lido a nuvem anterior quem mandou este registro (-1: nunca leu), e w até onde este aparelho leu (ou enviou, neste registro).
         copia: subiu como veio da anterior. mexi: foi alterado aqui desde a última leitura da anterior */
      const T = o => Date.parse(o?.atualizadoEm) || 0, ate = !sh && !vista && this.meta.ate || 0, w = Math.max(this.meta.visto || 0, vel?.seq || 0), q = r.de ? Math.floor(r.de / 2) - 1 : -1, copia = !!ate && r.de % 2 === 1,
        quandoLa = Math.min(r.ed || Infinity, Date.parse(r.em) || Infinity, ate && T(rem) || Infinity), // a hora do envio é a da entrada: vale a da edição
        mexi = !!ate && (vel ? !(vel.data && loc && M.igual(M.resumo(M.limpo(loc)), vel.data)) : !!ob && !ob.cp), deriva = vel?.seq > 0 && vel.seq <= q, // deriva: quem mandou já conhecia a versão daqui
        cede = !!ate && !!loc && !mexi && r.col !== 'settings' && (vel || !rem || T(loc) <= T(rem)) && /* sem vel e com data mais nova: o app antigo pode ter enviado e não lido de volta */ (copia ? q > w || (q === w && T(loc) <= T(rem)) : q >= w || deriva || (!rem && !vel && T(loc) < quandoLa)), // não foi mexido aqui, e o de lá é mais novo
        intacta = copia && !cede && q <= w, // subiu como estava, e este aparelho tinha lido até ali ou mais: o que há de diferente aqui é mais novo
        velha = !!ate && !!rem && !cede && !intacta && !!vel?.data && deriva, // a última versão lida por este aparelho é a versão comum
        duas = !!(ate || (!sh && !vista && this.meta.veio)) && !cede && !velha && !intacta, // sem versão comum certa: junta e pede conferência
        meu = !!env && !!rem && env.v.includes(M.hash(M.chave(M.limpo(rem)))), // é o que este aparelho mandou e a resposta se perdeu
        base0 = meu ? M.resumo(M.limpo(rem)) : sh ? sh.data : (vista || intacta) && rem ? M.resumo(M.limpo(rem)) : velha ? vel.data : undefined,
        semBase = base0 === undefined && !!loc && !!rem, fab = semBase && r.col === 'settings', pf = semBase && r.col === 'procedures', // sem versão comum, o que ainda está como veio de fábrica não vence o que alguém preencheu
        base = pf && procFab(rem) ? M.resumo(M.limpo(rem)) : base0;
      // sem pendência anotada, mas mais novo que o da nuvem: trata como alteração daqui
      const selou = () => loc && rem && SELO[r.col]?.fixo?.(loc) && SELO[r.col].ok(loc) && M.chave(SELO[r.col].conteudo(loc)) !== M.chave(SELO[r.col].conteudo(rem)) ? this.item(r.col, r.id, false) : null;
      const aqui = pf && procFab(loc) ? null : cede ? selou() : ob || (!sh && loc && rem && r.col !== 'settings' && String(loc.atualizadoEm || '') > String(rem.atualizadoEm || '') ? this.item(r.col, r.id, false) : null)
        // a nuvem perdeu a assinatura ou o texto assinado (aparelho com o app antigo): o assinado volta
        || selou();
      if (igualAqui) pronto();
      else if (!aqui) { grava(rem); pronto(); if (copia && !loc && !ob && !vel && this.meta.visto && q <= w) anota('voltou'); /* este aparelho tinha lido até ali e não tem: pode ter sido excluído no app antigo, que não guarda isso */ if (r.col === 'patients' && !loc && rem && sh && sh.data === null) anota('voltou'); } // tinha sido excluído e outro aparelho trouxe de volta
      else if (!loc) { // apagado aqui
        if (base && M.mesmo(base, rem)) { /* lá continua igual: a exclusão segue para envio */ }
        else { grava(rem); pronto(); anota('apagado-aqui'); }
      } else if (!rem) { // editado aqui, apagado lá: mantém e reenvia, a não ser que a cópia daqui seja mais velha que a exclusão
        if (!sh && !ate && T(loc) < quandoLa) { grava(null); pronto(); } else if (base || ate) anota('apagado-la');
      } else {
        const cx = { base: !!base || fab, duas: duas && !base, local: !base && r.col === 'settings' ? false : (base && !velha && !intacta ? aqui.t : Date.parse(loc.atualizadoEm) || 0) + (this.sess?.skew || 0) >= quandoLa, perdas: [] }, m = fab ? M.registro(r.col, M.resumo(M.limpo(cfgCheia({}))), cfgCheia(loc), cfgCheia(rem), cx) : r.col === 'settings' && velha ? M.registro(r.col, M.resumo(M.limpo(cfgCheia(base))), cfgCheia(loc), cfgCheia(rem), cx) : M.registro(r.col, base, loc, rem, cx);
        const p = cx.perdas.filter(x => !['atualizadoEm', 'ultimoBackup', 'parcialEm', 'nuvemAnt', 'onboarding', 'docsVersao'].includes(x.p[0])); if (p.length) anota('campos', { campos: p }); if (cx.selo) anota('selado', cx.selo); if (cx.anam) anota('anamnese'); if (cx.risco) this._risco.add(r.id); if (cx.pago) anota('pago', cx.pago);
        if (!M.mesmo(m, loc)) grava(m); if (M.mesmo(m, rem)) pronto(); else if (!ob) st('outbox').put(aqui);
      }
      st('sombra').put({ id: k, seq, data: M.resumo(M.limpo(rem)), em: rem?.atualizadoEm || '', h: r.h, n: r.n, tam: r.tam, ...(r.de ? { de: r.de } : {}) }); if (vel) st('sombra').delete('v:' + k); if (env) st('sombra').delete('e:' + k);
    });
    const nova = { ...this.meta, ...(meta || {}) }; if (marco) { st('sombra').put({ id: 'settings|nuvem', seq: marco.seq, data: {}, em: '', h: marco.h, n: marco.n, tam: marco.tam }); if (!nova.em && marco.data) nova.em = +marco.data.em || 0; } if (nova.refazer?.length) { const tem = new Set(rows.map(r => r.col + '|' + r.id)); nova.refazer = nova.refazer.filter(k => !tem.has(k)); } st('sombra').put(nova);
    await fim; this.meta = nova;
    if (mudou.length) this._canal?.postMessage(mudou);
    return { n: mudou.length, cfg: mudou.some(k => k.startsWith('settings|')) };
  },
  // memória do aparelho cheia (não é a cota da nuvem)
  semEspaco: e => !!e && !e.cota && !e.status && /quota/i.test((e.name || '') + ' ' + (e.message || '')),
  _cheioEm: 0,
  // grava o que chegou. Se não couber, divide até achar o que não cabe, anota para buscar de novo depois e segue com o resto
  async cabe(rows, op = {}) {
    try { return await this.aplicar(rows, op); } catch (e) { if (!this.semEspaco(e) || !rows.length) throw e; }
    this._cheioEm = Date.now();
    if (rows.length === 1) { const k = rows[0].col + '|' + (rows[0].id); this.meta.refazer = [...new Set([...(this.meta.refazer || []), k])]; return this.aplicar([], op); }
    const n = Math.ceil(rows.length / 2), a = await this.cabe(rows.slice(0, n), { ...op, meta: undefined }), b = await this.cabe(rows.slice(n), op); return { n: a.n + b.n, cfg: a.cfg || b.cfg };
  },
  async pull(onProgress, forcar) {
    const tot = { n: 0, cfg: false }, soma = r => { tot.n += r.n; tot.cfg ||= r.cfg; };
    if (!this.ocupado()) { const est = await DB.req(DB.db.transaction('chegadas').objectStore('chegadas').getAll()); if (est.length) soma(await this.cabe(est.map(e => ({ ...e, id: e.oid })))); }
    if (this.meta.refazer?.length && (forcar || Date.now() - this._cheioEm > 6e5)) { this._cheioEm = 0; soma(await this.cabe((await this.ad.buscar(this, this.meta.refazer.slice(0, 20))).rows, { usando: this.ocupado() })); } // aparelho cheio: tenta de 10 em 10 minutos
    for (let lidas = 0; ;) {
      const lim = this._pagina; let p;
      try { p = await this.ad.ler(this, this.meta, lim); }
      catch (e) { if (e.rede && navigator.onLine && lim > 1) { this._pagina = Math.ceil(lim / 3); continue; } throw e; } // página pesada demais para a conexão: pede menos
      soma(await this.cabe(p.rows, { usando: this.ocupado(), meta: p.meta }));
      lidas += p.lidas; if (p.lidas) onProgress?.(lidas); if (p.acabou) break;
    }
    if (!this.meta.varrido) await this.varrer();
    return tot;
  },
  /* Registro que chegou de outro aparelho preso a um cadastro que aqui já foi unido ou excluído.
     Unido: passa para o cadastro que ficou. Excluído: o cadastro volta, com aviso, porque há coisa nova dele. Sem isso a evolução existiria sem aparecer em lugar nenhum. */
  apagado: p => ({ id: 'x:patients|' + p.id, dados: p, quando: Date.now() }), // cópia só deste aparelho, por 30 dias
  // duas anamneses juntadas e uma dizia "sim" onde a atual diz "não": vira tarefa, com código fixo para não dobrar entre aparelhos
  _risco: new Set(),
  async riscos() {
    let n = 0; for (const id of this._risco) { const p = DB.get('patients', id); this._risco.delete(id); if (!p || !Anam.aConferir(p).length || DB.all('tasks').some(t => t.origem === 'anamnese' && t.pacienteId === id && !t.feitaEm)) continue;
      DB.put('tasks', { id: 'cf' + id + (p.anamnese.em || '').replace(/\D/g, ''), criadoEm: new Date().toISOString(), responsavel: '', repetir: '', titulo: `Conferir a anamnese de ${p.nome}: duas respostas diferentes, de aparelhos diferentes`, pacienteId: id, prazo: todayISO(), prioridade: 'alta', origem: 'anamnese' }); n++; }
    if (n) await this.gravado(); return n;
  },
  async orfaos() {
    if (!this.meta.varrido) return 0;
    const unidos = await this.reunir();
    const tem = new Set(DB.all('patients').map(p => p.id)), para = new Map(); DB.all('patients').forEach(p => (p.unidos || []).forEach(u => { if (u.dados?.id && !tem.has(u.dados.id)) para.set(u.dados.id, p.id); }));
    const solto = x => x.pacienteId && !tem.has(x.pacienteId), l = []; for (const c of COLS) if (!LAZY.includes(c) && !['patients', 'settings'].includes(c)) DB.all(c).forEach(x => { if (solto(x)) l.push([c, x]); });
    const tx = DB.db.transaction(['chegadas', 'photos', 'sombra']), ks = new Set(await DB.req(tx.objectStore('chegadas').getAllKeys())), fotos = new Set();
    await new Promise((ok, erro) => { const q = tx.objectStore('photos').index('pacienteId').openKeyCursor(null, 'nextunique'); q.onsuccess = () => { const c = q.result; if (!c) return ok(); if (c.key && !tem.has(c.key)) fotos.add(c.key); c.continue(); }; q.onerror = () => erro(q.error); });
    const semNome = [], vol = new Set(), espera = id => ks.has('patients|' + id); let n = 0;
    for (const [c, x] of l) {
      const de = x.pacienteId, fica = para.get(de); if (espera(de) || ks.has(c + '|' + x.id)) continue;
      if (fica) { this.passaPara(c, x, de, fica); n++; } else if (typeof PAC_APAGA !== 'undefined' && PAC_APAGA[c]) vol.add(de); else if (['transactions', 'stockMoves'].includes(c) && !x.pacienteNome) semNome.push([c, x]);
    }
    for (const de of fotos) { if (espera(de)) continue; const fica = para.get(de); if (!fica) { vol.add(de); continue; } for (const f of await DB.photosOf(de)) { DB.put('photos', { ...f, pacienteId: fica }); n++; } }
    // lançado em outro aparelho para quem já tinha sido excluído: continua valendo, com o nome
    for (const [c, x] of semNome) {
      if (vol.has(x.pacienteId)) continue; const p = (await DB.req(DB.db.transaction('sombra').objectStore('sombra').get('x:patients|' + x.pacienteId)))?.dados; if (!p?.nome) continue; DB.put(c, { ...x, pacienteNome: p.nome }); n++; if (c !== 'transactions') continue;
      const t2 = DB.db.transaction('conflitos', 'readwrite'), fim = DB.done(t2); t2.objectStore('conflitos').put({ id: uid(), quando: new Date().toISOString(), col: c, oid: x.id, tipo: 'sem-paciente', nome: [p.nome, x.descricao].filter(Boolean).join(' · ') }); await fim;
    }
    for (const id of vol) {
      const x = await DB.req(DB.db.transaction('sombra').objectStore('sombra').get('x:patients|' + id)); if (!x?.dados || DB.get('patients', id)) continue;
      DB.put('patients', { ...x.dados }); n++; const t2 = DB.db.transaction('conflitos', 'readwrite'), fim = DB.done(t2); t2.objectStore('conflitos').put({ id: uid(), quando: new Date().toISOString(), col: 'patients', oid: id, tipo: 'voltou', nome: x.dados.nome || '' }); await fim;
    }
    if (n) { await this.gravado(); this.contar(); } return n + unidos;
  },
  /* cadastro já unido a outro que reapareceu, porque alguém o editou em outro aparelho sem saber da união: o que mudou nele passa para o que ficou.
     Só entra o que é diferente do que ele tinha na hora da união; alergia e doença novas viram alerta a conferir (regra de Pacs.unir). */
  async reunir() {
    if (this.ocupado()) return 0; const M = SyncMerge; let n = 0;
    for (const s of [...DB.all('patients')]) {
      const f = DB.all('patients').find(p => p.id !== s.id && (p.unidos || []).some(u => u.dados?.id === s.id)); if (!f || !DB.get('patients', s.id)) continue;
      if ((s.unidos || []).some(u => u.dados?.id === f.id) && s.id < f.id) continue; // unidos um no outro, em aparelhos diferentes: fica sempre o mesmo dos dois
      // o que ele já teve em alguma das vezes em que foi unido não é novidade: só está vindo de um aparelho atrasado
      const eras = f.unidos.filter(u => u.dados?.id === s.id).map(u => u.dados), era = eras[0], novo = { id: s.id, nome: s.nome }, esc = {}, jaTem = a => [f.anamnese, ...(f.anamneseHist || [])].some(z => z && M.igual([z.r, z.meds, z.obs], [a.r, a.meds, a.obs]));
      for (const k of Object.keys(s)) {
        if (['id', 'nome', 'atualizadoEm', 'unidos', 'anamnese', 'anamneseHist', 'criadoEm'].includes(k) || eras.some((e, i) => (!i || k in e) && M.igual(s[k] ?? '', e[k] ?? ''))) continue;
        novo[k] = clone(s[k]); if (f[k] !== undefined && M.igual(f[k], era[k])) esc[k] = 'b'; // o que ficou ainda mostrava o valor antigo dele: vale o novo
      }
      if (s.anamnese?.data && !jaTem(s.anamnese)) novo.anamnese = clone(s.anamnese); const h = (s.anamneseHist || []).filter(a => !jaTem(a)); if (h.length) novo.anamneseHist = clone(h);
      if (norm(s.nome) !== norm(era.nome || '')) novo.obs = [novo.obs, `Nome no cadastro unido: ${s.nome}`].filter(Boolean).join('\n');
      await Pacs.unir(f.id, s.id, esc, novo); await this.gravado(); n++;
      const tx = DB.db.transaction('conflitos', 'readwrite'), fim = DB.done(tx), st = tx.objectStore('conflitos'); (await DB.req(st.getAll())).filter(c => c.oid === s.id && /^(apagado-la|voltou)$/.test(c.tipo)).forEach(c => st.delete(c.id));
      if (Object.keys(novo).length > 2) st.put({ id: uid(), quando: new Date().toISOString(), col: 'patients', oid: f.id, tipo: 'unido', nome: f.nome, era: s.nome }); await fim;
    }
    if (n) this.contar(); return n;
  },
  // troca o cadastro de um registro. O que está assinado só muda de cadastro: Pront.confere usa os cadastros guardados em "unidos"
  passaPara(c, x, de, fica) {
    const selado = c === 'records' ? Pront.trancado(x) : c === 'documents' && Docs.congelado(x), n = JSON.parse(JSON.stringify(x).split(de).join(fica));
    if (n.pacienteNome && !selado) n.pacienteNome = DB.get('patients', fica).nome;
    if (n.id !== x.id) { if (DB.get(c, n.id)) n.id = x.id; else DB.del(c, x.id); } // registro cujo código deriva do paciente
    DB.put(c, n);
  },
  async arruma() { const j = this.meta.junta; if (!j || !this.meta.varrido) return; await this.limpaFabrica(j[0], j[1]); delete this.meta.junta; await this.salvarMeta(); },
  // dois aparelhos que começaram separados: a lista de fábrica de um sai quando o outro tem lista de verdade. O que já foi usado fica
  async limpaFabrica(meus, real) {
    meus = new Set(meus); const usado = JSON.stringify(COLS.filter(c => !['procedures', 'settings', 'logs', ...LAZY].includes(c)).map(c => DB.all(c))), l = DB.all('procedures'), deLa = !!S().semFabrica || l.some(p => !meus.has(p.id) && !procFab(p)), so = DB.db.transaction('sombra').objectStore('sombra');
    const cand = l.filter(p => procFab(p) && !usado.includes(`"${p.id}"`)), naNuvem = new Set((await Promise.all(cand.map(p => DB.req(so.getKey('procedures|' + p.id))))).filter(Boolean));
    cand.filter(p => meus.has(p.id) ? deLa && !naNuvem.has('procedures|' + p.id) : real).forEach(p => DB.del('procedures', p.id));
  },
  /* Marco da troca de nuvem (settings|nuvem, só na nuvem, nunca nas configurações do aparelho). Quem leva os dados para a nuvem nova anota:
     ate: até onde tinha lido a anterior; em: quando entrou; cfg e cfgSeq: as configurações como estavam lá, e em que posição.
     Cada registro leva também o campo "de" = 2 x (visto + 1), mais 1 se subiu como veio da nuvem anterior, sem ter sido mexido.
     visto: até onde o aparelho que mandou tinha lido a anterior. Quem altera depois mantém o maior dos dois.
     Assim quem chega mais tarde sabe qual dos dois é o mais novo e de que versão partiram. O que só um lado mudou ou excluiu vale;
     o que os dois mudaram, ou não dá para saber, vai para conferência. */
  ehMarco: r => r.col === 'settings' && r.id === 'nuvem',
  async gravaMarco(data, sh) {
    const b = { k: 'settings|nuvem', col: 'settings', oid: 'nuvem', t: Date.now(), data: { id: 'nuvem', atualizadoEm: new Date().toISOString(), ...data }, res: null, sh }; this.ad.montar(this, b);
    const { mudou, recusados } = await this.ad.enviar(this, [b], async () => {}); return recusados.length ? 'recusado' : mudou.length ? 'mudou' : 'ok';
  },
  async leMarco() { const { rows } = await this.ad.buscar(this, ['settings|nuvem']); return rows[0]?.data ? rows[0] : null; },
  async funda() {
    const m = this.meta; if (!m.fundar) return; const r = await this.gravaMarco({ ate: m.visto, em: m.em, cfg: m.fundar.cfg || null, cfgSeq: m.fundar.seq || 0 }); if (r === 'recusado') return;
    const la = r === 'mudou' ? (await this.leMarco())?.data : null; // outro aparelho chegou no mesmo instante: vale o dele
    if (la && +la.em !== m.em) await this.segueMarco(la); else { /* em igual: era o meu, e a resposta tinha se perdido */ Object.assign(m, { ate: m.visto, em: m.em }); await this.filaExcluidos(); }
    delete this.meta.fundar; await this.salvarMeta();
  },
  // já havia um marco: passa a contar a partir dele
  async segueMarco(marco) {
    const v = this.meta, k = 'v:settings|main', velS = await DB.req(DB.db.transaction('sombra').objectStore('sombra').get(k)); Object.assign(v, { em: +marco.em || v.em || 0, ate: +marco.ate || 0 });
    if (marco.cfg && (v.visto || 0) >= Math.max(v.ate, +marco.cfgSeq || 0) && !(velS?.data && velS.seq <= v.ate)) { const tx = DB.db.transaction('sombra', 'readwrite'), fim = DB.done(tx); tx.objectStore('sombra').put({ id: k, data: marco.cfg, em: '', seq: v.ate }); await fim; }
    await this.filaExcluidos();
  },
  // excluído na nuvem anterior, e a nova ainda não sabe: sem isso, um aparelho atrasado traria de volta
  async filaExcluidos() {
    const tx = DB.db.transaction(['sombra', 'outbox'], 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox');
    for (const x of await DB.req(tx.objectStore('sombra').getAll(IDBKeyRange.bound('v:', 'v:\uffff')))) if (x.data === null) { const k = x.id.slice(2), p = k.indexOf('|'); if (!(await DB.req(o.get(k)))) o.put(this.item(k.slice(0, p), k.slice(p + 1), true)); }
    await fim;
  },
  // este aparelho tinha lido mais da nuvem anterior que os outros, e já mandou tudo: o marco avança para os que ainda vão chegar
  async marcaVisto() {
    const m = this.meta; if (!m.visto || !m.ate || m.fundar || m.ate >= m.visto || await DB.req(DB.db.transaction('outbox').objectStore('outbox').count())) return;
    const r = await this.leMarco(); if (!r) return; if (+r.data.ate < m.visto && await this.gravaMarco({ ate: m.visto, em: r.data.em, cfg: r.data.cfg || null, cfgSeq: r.data.cfgSeq || 0 }, { seq: r.seq, h: r.h, n: r.n }) !== 'ok') return; m.ate = m.visto; await this.salvarMeta();
  },
  // depois da primeira leitura completa: o que existe aqui e a nuvem nunca teve entra na fila de envio
  async varrer() {
    const tx = DB.db.transaction([...COLS, 'outbox', 'sombra', 'chegadas'], 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox'), ks = n => DB.req(tx.objectStore(n).getAllKeys());
    const tem = new Set([...await ks('sombra'), ...await ks('chegadas'), ...await ks('outbox'), ...(this.meta.refazer || [])]);
    for (const c of COLS) for (const id of await ks(c)) if (!tem.has(c + '|' + id)) o.put(this.item(c, id, false));
    const esp = new Set(await ks('chegadas')), fila = new Set(await ks('outbox')); (await ks('sombra')).forEach(k => { if (k.startsWith('v:') && !esp.has(k.slice(2)) && !fila.has(k.slice(2))) tx.objectStore('sombra').delete(k); });
    const nova = { ...this.meta, varrido: true, completo: true }; delete nova.legado; tx.objectStore('sombra').put(nova); await fim; this.meta = nova;
  },

  /* ---------- envio ---------- */
  // devolve quantos registros precisaram de nova junção (outro aparelho gravou antes)
  async push({ forcar = false } = {}) {
    const lk = DB.db.transaction(['outbox', 'chegadas']), [fila, espera] = await Promise.all([DB.req(lk.objectStore('outbox').getAll()), DB.req(lk.objectStore('chegadas').getAllKeys())]);
    if (this.meta.fundar && !this.mudou) await this.funda();
    const M = SyncMerge, ad = this.ad, presos = new Set(espera), em = this.meta.em || 0, trocou = !!this.meta.veio; let lote = [], peso = 0, nw = 0, juntar = 0;
    const confirma = async l => {
      const tx = DB.db.transaction(['outbox', 'sombra'], 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox');
      for (const b of l) {
        const cur = await DB.req(o.get(b.k)); if (cur && cur.t === b.t) o.delete(b.k); // editado durante o envio: continua pendente
        tx.objectStore('sombra').delete('e:' + b.k); tx.objectStore('sombra').delete('v:' + b.k); tx.objectStore('sombra').put({ id: b.k, seq: b.seq, data: b.res, em: b.data?.atualizadoEm || '', h: b.h, n: b.n, tam: b.tam, ...(b.de ? { de: b.de } : {}) });
      }
      await fim; this.pendentes = Math.max(0, this.pendentes - l.length); this._cotaN = 0; this.setStatus();
    };
    const envia = async () => {
      const l = lote; lote = []; peso = 0; nw = 0; if (!l.length) return;
      { // marca o que está indo: se a nuvem gravar e a resposta se perder, o que voltar é reconhecido como daqui, e não como edição de outro aparelho
        const tx = DB.db.transaction('sombra', 'readwrite'), fim = DB.done(tx), s = tx.objectStore('sombra');
        l.forEach(b => { if (b.res) s.get('e:' + b.k).onsuccess = e => { const h = M.hash(M.chave(b.res)), v = (e.target.result?.v || []).filter(x => x !== h); s.put({ id: 'e:' + b.k, v: [...v, h].slice(-6) }); }; }); await fim;
      }
      const { mudou, recusados } = await ad.enviar(this, l, confirma);
      if (mudou.length) {
        const { rows, faltam } = await ad.buscar(this, mudou.map(b => b.k)); await this.aplicar(rows, { usando: this.ocupado() });
        if (faltam.length) { const tx = DB.db.transaction('sombra', 'readwrite'), fim = DB.done(tx); faltam.forEach(k => tx.objectStore('sombra').delete(k)); await fim; }
        juntar += mudou.length;
      }
      for (const [b, erro] of recusados) { const tx = DB.db.transaction('outbox', 'readwrite'), fim = DB.done(tx), o = tx.objectStore('outbox'), cur = await DB.req(o.get(b.k)); if (cur && cur.t === b.t) o.put({ ...cur, erro, ate: Date.now() + 6e5 }); await fim; }
    };
    // primeiro os dados, depois as fotos, que são pesadas
    for (const it of fila.sort((a, b) => (a.col === 'photos') - (b.col === 'photos') || (b.col === 'settings') - (a.col === 'settings') || a.t - b.t)) {
      if (presos.has(it.id) || !COLS.includes(it.col) || (it.ate > Date.now() && !forcar)) continue;
      const tx = DB.db.transaction([it.col, 'outbox', 'sombra']), [data, ob, sh] = await Promise.all([DB.req(tx.objectStore(it.col).get(it.oid)), DB.req(tx.objectStore('outbox').get(it.id)), DB.req(tx.objectStore('sombra').get(it.id))]);
      if (!ob) continue;
      const res = data ? M.resumo(M.limpo(data)) : null;
      if (sh ? M.igual(res, sh.data) : !data && !trocou && !(await DB.req(DB.db.transaction('sombra').objectStore('sombra').get('v:' + it.id)))) { // exclusão do que a nuvem anterior tinha: a nova precisa saber, senão outro aparelho traz de volta
        const t2 = DB.db.transaction('outbox', 'readwrite'), fim = DB.done(t2), o = t2.objectStore('outbox'), cur = await DB.req(o.get(it.id)); if (cur && cur.t === ob.t) o.delete(it.id); await fim; continue; } // nada mudou de fato, ou nunca chegou à nuvem
      const b = { k: it.id, col: it.col, oid: it.oid, t: ob.t, data: data || null, res, sh };
      if (!this.mudou && (sh ? sh.de : em)) { // troca de nuvem: diz de onde partiu (ver ehMarco)
        const vel = !sh && await DB.req(DB.db.transaction('sombra').objectStore('sombra').get('v:' + it.id)), w = Math.max(this.meta.visto || 0, vel?.seq || 0), copia = !sh && data && w > 0 && !!(vel ? vel.data && M.igual(res, vel.data) : ob.cp);
        b.de = 2 * Math.max(w, sh ? Math.floor(sh.de / 2) - 1 : 0) + 2 + (copia ? 1 : 0); if (copia) b.ed = Date.parse(data.atualizadoEm) || em;
      }
      this.mesmaConta(); ad.montar(this, b);
      if (lote.length && (peso + b.peso > ad.LOTE || nw + b.q > ad.MAX)) await envia();
      lote.push(b); peso += b.peso; nw += b.q;
    }
    await envia();
    await this.direto();
    return juntar;
  },
  // o que não coube no aparelho vai direto da memória para a nuvem
  async direto() {
    const ad = this.ad; if (!ad) return;
    for (const [k, f] of [...this._falhas]) if (f.obj) {
      const tx = DB.db.transaction(['sombra', 'chegadas']), M = SyncMerge; let [sh, est] = await Promise.all(['sombra', 'chegadas'].map(s => DB.req(tx.objectStore(s).get(k)))), obj = f.obj; const perdas = [];
      // outro aparelho mudou o mesmo registro: soma as duas edições antes de enviar
      const junta = r => { const rem = r.deleted ? null : { ...(r.data || {}), id: f.id }; if (rem) { const cx = { base: !!sh?.data, local: true, perdas: [] }; obj = { ...M.registro(f.c, sh?.data || undefined, obj, rem, cx) }; perdas.push(...cx.perdas.filter(x => x.p[0] !== 'atualizadoEm')); if (cx.risco) this._risco.add(f.id); } sh = { id: k, seq: r.seq, data: M.resumo(M.limpo(rem)), h: r.h, n: r.n, tam: r.tam }; };
      if (est && !(sh?.seq >= est.seq)) junta(est);
      for (let v = 0; v < 3; v++) {
        const b = { k, col: f.c, oid: f.id, t: Date.now(), data: obj, sh }; this.mesmaConta(); ad.montar(this, b);
        const { mudou } = await ad.enviar(this, [b], async () => { if (this._falhas.get(k) === f) this._falhas.delete(k); if (obj !== f.obj && !this.ocupado()) this.noCache(f.c, f.id, clone(obj)); this.setStatus(); });
        if (!mudou.length) break; const { rows } = await ad.buscar(this, [k]); if (rows[0]) junta(rows[0]); else sh = null;
      }
      if (perdas.length) try { const t2 = DB.db.transaction('conflitos', 'readwrite'), fim = DB.done(t2); t2.objectStore('conflitos').put({ id: uid(), quando: new Date().toISOString(), col: f.c, oid: f.id, tipo: 'campos', nome: this.rotulo(f.c, obj), campos: perdas }); await fim; this.contar(); } catch {}
    }
  },
  // espaço aproximado: conteúdo + folga por registro
  async espaco() { return (await DB.req(DB.db.transaction('sombra').objectStore('sombra').getAll())).reduce((a, x) => a + (x.id === '_meta' || /^[vex]:/.test(x.id) ? 0 : (x.tam || 0) + 3000), 0); },

  // um ciclo por vez, também entre janelas do mesmo navegador
  async ciclo({ onProgress, espera = false, forcar = false, soReceber = false } = {}) {
    while (this._ciclo) await this._ciclo.catch(() => {});
    const roda = async () => { for (const f of [...this._falhas.values()]) this.gravar(f.c, f.id, f.obj, 0); let r; if (this.meta.fundar && !this.mudou && !soReceber) await this.funda(); try { r = await this.pull(onProgress, forcar); } catch (e) { if (!soReceber && this.semEspaco(e)) await this.push({ forcar }).catch(() => {}); throw e; } // sem espaço para receber: o que foi feito aqui ainda sai. A nuvem só aceita se ninguém mudou antes
      if (await this.orfaos()) { r.n++; } if (await this.riscos()) r.n++; if (!soReceber) for (let i = 0; i < 4 && await this.push({ forcar }); i++) { r.n++; r.cfg = true; } return r; };
    const comTrava = async () => {
      if (!navigator.locks) return roda();
      for (let i = 0; ; i++) { let ok = false; const r = await navigator.locks.request('cs-sync', { ifAvailable: true }, async l => { if (!l && !(espera && i > 20)) return null; ok = true; return roda(); }); if (ok) return r; if (!espera) return null; await new Promise(s => setTimeout(s, 500)); }
    };
    this._de = this.sess?.uid; this._ciclo = comTrava(); try { return await this._ciclo; } finally { this._ciclo = null; this._de = null; }
  },
  async sync({ forcar = false } = {}) {
    if (!this.on() || Gate.el || !this.vinculado()) return; // conta ainda não confirmada para este aparelho: não envia nem recebe
    if (this.busy) { this.again = true; return; }
    if (!navigator.onLine) { this.setStatus('offline'); return; }
    if (this.cota() && !forcar) { this.setStatus('cota'); return; }
    this.busy = true; this.setStatus('sync');
    try {
      const r = await this.ciclo({ forcar });
      if (r) { if (r.n) afterRemoteChange(r.cfg); this.lastOk = new Date().toISOString(); localStorage.setItem('cs_ok', this.lastOk); await this.arruma(); await this.marcaVisto(); await Fichas.receber().catch(e => console.warn('fichas', e.message)); }
      this.erro = ''; this._erroN = 0; this.setStatus('ok');
    } catch (e) { console.warn('sync', e.message); if (DB.caiu(e)) await DB.reabre(); if (!e.rede && !e.cota) { this._erroN = (this._erroN || 0) + 1; this.anota(e); if (this._erroN < 3) this.soon(this._erroN * 4000); } this.erro = this.semEspaco(e) ? 'cheio' : e.cod === 'PERMISSION_DENIED' ? 'PERMISSION_DENIED' : e.message; this.setStatus(e.cota ? 'cota' : e.rede ? 'offline' : 'erro'); }
    finally { this.busy = false; this.contar(); if (this.again) { this.again = false; this.soon(800); } }
  },

  // últimas falhas, para saber o motivo depois que passou (só neste aparelho; sem dados de paciente)
  falhas() { try { const l = JSON.parse(localStorage.getItem('cs_sync_falhas')); return Array.isArray(l) ? l : []; } catch { return []; } },
  anota(e) { try { localStorage.setItem('cs_sync_falhas', JSON.stringify([...this.falhas(), { em: new Date().toISOString(), m: String(e.cod || e.name || '').slice(0, 40) + (e.status ? ' ' + e.status : ''), t: String(e.message || '').replace(/projects\/\S+/g, '').slice(0, 120) }].slice(-5))); } catch {} },
  /* ---------- indicador ---------- */
  situacao() {
    const n = this.pendentes, p = n ? `${n} ${n > 1 ? 'alterações' : 'alteração'} para enviar` : '', h = this.lastOk ? new Date(this.lastOk).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    if (this._falhas.size) return ['err', 'Alteração não salva no aparelho'];
    if (!this.enabled()) return ['', 'Só neste aparelho: nuvem ainda não configurada'];
    if (!this.sess) return this.depois() ? ['warn', 'Só neste aparelho: falta entrar na nuvem'] : ['err', 'Nuvem desconectada'];
    if (this.status === 'sync') return ['sync', n ? `Enviando ${n}…` : 'Sincronizando…'];
    if (this.status === 'offline' || !navigator.onLine) return ['warn', p ? `Sem internet · ${p}` : 'Sem internet'];
    if (this.status === 'cota') return ['warn', p ? `Limite de hoje da nuvem · ${p}` : 'Limite de hoje da nuvem atingido'];
    if (this.erro === 'cheio' || this._cheioEm && this.meta.refazer?.length) return ['warn', `Memória deste aparelho cheia${p ? ' · ' + p : ''}`];
    if (this.status === 'erro' && this._erroN < 3) return ['sync', p ? `Tentando de novo · ${p}` : 'Tentando de novo…']; // falha passageira: só vira aviso na terceira seguida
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
    if (this.depois() && !this.sess && !this.vencida && !Gate.el) a.push(['warn', 'depois', 'Falta entrar na nuvem nova. O que você fizer fica só neste aparelho até lá.', 'Entrar', 'Gate.show()']);
    if (this.status === 'cota' && this.sess) a.push(['warn', 'cota', 'O limite gratuito da nuvem foi atingido por hoje. Tudo fica guardado aqui e segue sozinho mais tarde.', 'Ver', 'Cloud.painel()']);
    else if (parado && this.sess) a.push(['warn', 'parado', `${this.pendentes} ${this.pendentes > 1 ? 'alterações aguardam' : 'alteração aguarda'} envio há mais de uma hora.`, 'Ver', 'Cloud.painel()']);
    if (this.conflitos) a.push(['info', 'conf' + this.conflitos, `${this.conflitos} ${this.conflitos > 1 ? 'registros mudaram' : 'registro mudou'} em dois aparelhos ao mesmo tempo. Confira.`, 'Conferir', 'Cloud.painel()']);
    Atualizador.barra();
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
    const escondidas = Perfil.recepcao() ? conf.splice(0).length : 0; const uso = await this.espaco(); fila.sort((a, b) => b.t - a.t); conf.sort((a, b) => b.quando.localeCompare(a.quando));
    const [c, t] = this.situacao(), val = (v, p = []) => ['pin', 'chave'].includes(p.at(-1)) || (v && typeof v === 'object' && /"(pin|chave)":/.test(JSON.stringify(v))) || /^p2[6nt]\$/.test(v) ? '<i>senha (não é mostrada)</i>' : v === null || v === '' || v === undefined ? '<i>vazio</i>' : typeof v === 'object' ? longo(v) : typeof v === 'number' && /^(valor|desconto|juros|multa|preco|custo|custoOutros|refValor)$/.test(p.at(-1)) ? brl(v) : /^data:/.test(v) ? '<i>imagem</i>' : esc(String(v).slice(0, 240));
    // o que não entrou num registro assinado aparece inteiro, em palavras
    const lista = i => [i.nome, i.dente, i.lote && 'lote ' + i.lote, i.reg, i.u !== undefined && i.u !== '' && `${i.u} ${i.un || ''}`, i.qtd > 0 && 'qtd ' + i.qtd, i.valor !== undefined && brl(i.valor)].filter(Boolean).join(', '), longo = v => Array.isArray(v) ? v.map(i => esc(i && typeof i === 'object' ? lista(i) || 'item' : i)).join('<br>') || '<i>vazio</i>' : SyncMerge.obj(v) ? esc(Object.entries(v).filter(([, z]) => z !== '' && z !== null && typeof z !== 'object').map(([k, z]) => `${SYNC_CAMPOS[k] || k}: ${z}`).join(' · ')) : v === null || v === '' || v === undefined ? '<i>vazio</i>' : esc(fmtSeData(v));
    const fmtSeData = v => /^\d{4}-\d\d-\d\d$/.test(v) ? fmtDate(v) : String(v), nomeC = k => SYNC_CAMPOS[k] || k;
    const deCopia = x => `<div class="small">A cópia de segurança${x.copiaDe ? ' de ' + fmtDate(String(x.copiaDe).slice(0, 10)) : ''} tinha uma versão diferente deste registro, que já está fechado. <b>Ficou a de hoje.</b> Veja o que havia na cópia:</div>`;
    const selado = x => `${x.origem === 'copia' ? deCopia(x) : `<div class="small">${x.col === 'budgets' ? 'Este orçamento já estava aprovado ou assinado' : x.duas ? 'Este registro foi assinado nos dois aparelhos, com conteúdos diferentes' : x.col === 'facemaps' || x.col === 'perio' ? 'Este registro já estava trancado' : 'Este registro já estava assinado'} quando chegou uma alteração feita em outro aparelho. <b>${x.duas ? 'Ficou a primeira versão que chegou à nuvem.' : 'O que estava valendo não mudou.'}</b> Veja o que ficou de fora:</div>`}
      ${x.campos.map(f => `<div class="cfg-dif"><div class="small muted">${esc(nomeC(f.p[0]))}</div><div class="prewrap">${longo(f.saiu)}</div></div>`).join('')}
      ${x.duas && x.dados ? ['assinatura', 'assinaturaProf'].filter(k => /^data:/.test(x.dados[k] || '')).map(k => `<img class="sig-img" alt="Assinatura da versão que ficou de fora" src="${esc(x.dados[k])}">`).join('') : ''}
      ${x.col === 'records' && DB.get('records', x.oid) && x.campos.length ? `<button type="button" class="btn sm mt" data-adendo="${x.id}">${icon('prontAdendo', 16)} Incluir como adendo</button>` : ''}`;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1), onde = p => p.map(k => SyncMerge.obj(k) ? '' : SYNC_CAMPOS[k] || k).filter(Boolean).join(' › ');
    const cHtml = conf.map(x => `<div class="cfg-conf"><div class="cfg-conf-h"><b>${esc(cap(SYNC_NOMES[x.col]?.[0] || x.col))}${x.nome ? ': ' + esc(x.nome) : ''}</b><span class="tiny muted">${new Date(x.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span></div>
      ${x.tipo === 'campos' ? x.campos.map((f, i) => `<div class="cfg-dif"><div class="small muted">${esc(onde(f.p))}</div><div>Ficou: <b>${val(f.ficou, f.p)}</b></div>${f.so ? '<div>Só estava em um dos aparelhos. Foi mantido: se já tinha sido retirado, retire de novo no registro.</div>' : `<div>Outro aparelho ou versão anterior: ${val(f.saiu, f.p)}</div>`}${f.so ? '' : f.usado ? '<span class="pill ok">Trocado</span>' : `<button type="button" class="btn sm" data-usar="${x.id}|${i}">Usar este outro valor</button>`}</div>`).join('')
        : x.tipo === 'selado' ? selado(x)
        : x.tipo === 'pago' ? `<div class="small">${x.mudou ? 'Esta cobrança foi <b>recebida num aparelho</b> e <b>alterada em outro</b>. Ficou o que foi recebido. Se ainda falta cobrar a diferença, lance no Financeiro.' : DB.get('transactions', x.oid)?.devolucaoDe ? 'Esta devolução foi <b>registrada em dois aparelhos</b>. Ficou a de maior valor. Confira se o dinheiro saiu uma vez ou duas.' : DB.get('transactions', x.oid)?.tipo === 'despesa' ? 'Esta conta foi <b>paga em dois aparelhos</b>. Ficou o pagamento de maior valor. Confira se ela foi paga uma vez ou duas.' : 'Esta cobrança foi <b>recebida em dois aparelhos</b>. Ficou o recebimento de maior valor. Confira no caixa se entrou um pagamento ou dois.'}</div>${x.campos.map(f => { const v = z => /^(valor|desconto|juros|multa)$/.test(f.p[0]) ? brl(z || 0) : esc(fmtSeData(z || '')) || '<i>vazio</i>'; return `<div class="cfg-dif"><div class="small muted">${esc(nomeC(f.p[0]))}</div><div>Ficou: <b>${v(f.ficou)}</b></div><div>No outro aparelho: <b>${v(f.saiu)}</b></div></div>`; }).join('')}${(s => s ? `<div class="alert warn mt">${icon('alert')}<div>Há um saldo de <b>${brl(s.valor)}</b> em aberto desta cobrança. Se o paciente já pagou tudo, exclua esse saldo no Financeiro.</div></div>` : '')(DB.all('transactions').find(t => t.saldoDe === x.oid && !t.pagoEm))}`
        : x.tipo === 'anamnese' ? '<div class="small">Duas anamneses deste paciente foram salvas em aparelhos diferentes. A mais recente é a atual, e a outra está guardada no histórico da anamnese. <b>Compare alergias e remédios das duas.</b></div>'
        : x.tipo === 'apagado-aqui' ? '<div class="small">Você apagou aqui, mas ele foi alterado em outro aparelho. Foi mantido para não perder a alteração.</div>'
        : x.tipo === 'voltou' && x.col !== 'patients' ? '<div class="small">Não estava neste aparelho e voltou de outro. Se tinha sido excluído aqui, confira e exclua de novo.</div>'
        : x.tipo === 'voltou' ? '<div class="small">Este paciente tinha sido excluído, mas outro aparelho ainda registrou algo dele. O cadastro voltou só com o que era novo: as evoluções, fotos e documentos excluídos não voltaram. Confira e, se for o caso, exclua de novo.</div>'
        : x.tipo === 'sem-paciente' ? '<div class="small">Este lançamento foi feito em um aparelho sem internet, para um paciente que já tinha sido excluído em outro. Ele continua no Financeiro, com o nome do paciente. Se não vale mais, exclua por lá.</div>'
        : x.tipo === 'unido' ? `<div class="small">Outro aparelho mexeu no cadastro <b>${esc(x.era || '')}</b>, que já tinha sido unido a este. O que era novo passou para cá. <b>Confira alergias, telefone e observações na ficha.</b></div>`
        : x.tipo === 'apagado-la' ? `<div class="small">Foi apagado em outro aparelho, mas alterado aqui. Foi mantido para não perder a alteração.${x.col === 'patients' ? ' <b>Só o cadastro ficou:</b> evoluções, fotos e documentos excluídos lá não voltam. Se a exclusão estava certa, exclua de novo.' : ''}</div>`
        : `<div class="small">Este aparelho tinha uma versão diferente da nuvem. Ficou a da nuvem.</div><button type="button" class="btn sm mt" data-versao="${x.id}">Usar a versão deste aparelho</button>`}
      <div class="btns" style="justify-content:flex-end"><button type="button" class="btn sm ghost" data-ok="${x.id}">${icon('check', 16)} Conferido</button></div></div>`).join('');
    const nomes = await Promise.all(fila.slice(0, 40).map(f => f.del ? '' : f.col === 'photos' ? DB.req(DB.db.transaction('photos').objectStore('photos').get(f.oid)) : DB.get(f.col, f.oid)));
    const m = UI.modal({ title: 'Sincronização', body: `<div class="cfg-sit"><span class="cfg-st ${c}"><i></i><span>${esc(t)}</span></span>${this.erro && this.status === 'erro' ? `<div class="small muted">${/PERMISSION_DENIED|insufficient permissions/i.test(this.erro) ? this.ad.negado : this.erro === 'cheio' ? '' : 'Resposta: ' + esc(this.erro)}</div>` : ''}${this.erro === 'cheio' || this._cheioEm && this.meta.refazer?.length ? `<div class="alert warn mt">${icon('alert')}<div><b>A memória deste aparelho está cheia.</b> O que você faz aqui continua indo para a nuvem, mas parte do que vem dos outros aparelhos não coube e não aparece aqui ainda. Libere espaço no aparelho e toque em “Sincronizar agora”.</div></div>` : this.meta.refazer?.length ? `<div class="alert warn mt">${this.meta.refazer.length} ${this.meta.refazer.length > 1 ? 'registros da nuvem chegaram incompletos' : 'registro da nuvem chegou incompleto'}. O app vai tentar de novo na próxima sincronização.</div>` : ''}${this.on() ? `<div class="cfg-uso"><i style="width:${Math.max(1, Math.min(100, uso / this.ad.ESPACO * 100)).toFixed(1)}%"></i></div><div class="small muted">Espaço usado na nuvem: cerca de ${cfgTam(uso)} de ${this.ad.espacoTxt}</div>` : ''}${this.desconhecidas ? '<div class="alert warn mt">Há informações gravadas por uma versão mais nova do app. Elas estão guardadas na nuvem: atualize este aparelho para vê-las.</div>' : ''}</div>
      ${escondidas ? `<div class="alert info mt">${icon('refresh')}<div>${escondidas > 1 ? `${escondidas} registros mudaram` : 'Um registro mudou'} em dois aparelhos ao mesmo tempo. A dentista confere ao entrar com a senha dela.</div></div>` : ''}${conf.length ? `<div class="sec-t">Alterações para conferir (${conf.length})</div><p class="small muted">O mesmo registro foi mexido em dois aparelhos. As mudanças foram juntadas; confira só o que está abaixo.</p>${cHtml}` : ''}
      <div class="sec-t mt">Aguardando envio (${fila.length + this._falhas.size})</div>${fila.length || this._falhas.size ? `<div class="list">${[...this._falhas.values()].map(f => `<div class="li cfg-fila"><div class="grow"><div class="t">${esc(cap(SYNC_NOMES[f.c]?.[0] || f.c))}</div><div class="s err-t">Ainda não foi salva no aparelho</div></div></div>`).join('')}${fila.slice(0, 40).map((f, i) => `<div class="li cfg-fila"><div class="grow"><div class="t">${f.del ? 'Exclusão de ' + esc(SYNC_NOMES[f.col]?.[0] || f.col) : esc(cap(SYNC_NOMES[f.col]?.[0] || f.col)) + (this.rotulo(f.col, nomes[i]) ? ': ' + esc(this.rotulo(f.col, nomes[i])) : '')}</div><div class="s">${new Date(f.t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${f.erro ? ` · <span class="err-t">recusado pelo servidor (${esc(f.erro).slice(0, 80)})</span>` : ''}</div></div></div>`).join('')}</div>${fila.length > 40 ? `<div class="small muted">e mais ${fila.length - 40}</div>` : ''}<p class="small muted">Tudo isto já está guardado neste aparelho e segue para a nuvem assim que houver internet.</p>` : `<p class="small muted">${this._falhas.size ? '' : 'Nada pendente. Os outros aparelhos já podem ver tudo.'}</p>`}${this.falhas().length ? `<details class="mt"><summary class="small muted">Falhas recentes neste aparelho</summary>${this.falhas().reverse().map(f => `<div class="small muted">${new Date(f.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · ${esc(f.m)} ${esc(f.t)}</div>`).join('')}</details>` : ''}`,
      actions: [{ label: 'Fechar', cls: 'ghost' }, ...(this.on() ? [{ label: 'Sincronizar agora', cls: 'primary', icon: 'refresh', onClick: () => { setTimeout(() => this.sync({ forcar: true }), 50); } }] : this.enabled() ? [{ label: 'Entrar na nuvem', cls: 'primary', onClick: () => { Gate.show(); } }] : [])] });
    const muda = async (id, f) => { const t2 = DB.db.transaction('conflitos', 'readwrite'), s = t2.objectStore('conflitos'); f ? s.put(f) : s.delete(id); await DB.done(t2); await this.contar(); UI.close(m); this._vistos?.clear(); if (await DB.req(DB.db.transaction('conflitos').objectStore('conflitos').count())) this.painel(); refresh(); };
    m.addEventListener('click', async e => {
      const d = e.target.closest('button')?.dataset || {};
      if (d.ok) return muda(d.ok);
      const preso = (c, o) => { if (!o || !SELO[c]?.ok(o)) return false; UI.toast('Este registro já foi assinado, aprovado ou trancado. Abra e corrija por lá.', 'err'); return true; };
      if (d.adendo) {
        const x = conf.find(y => y.id === d.adendo), rec = clone(DB.get('records', x.oid)); if (!Pront.fechado(rec)) return UI.toast('Este registro mudou depois disso. Abra e ajuste por lá.', 'err');
        const tx = v => Array.isArray(v) ? v.map(i => typeof i === 'object' ? lista(i) : i).join('; ') : fmtSeData(v ?? '');
        (rec.adendos = rec.adendos || []).push({ id: 'ad' + uid(), em: new Date().toISOString(), autor: Pront.autor(), texto: (x.origem === 'copia' ? `Estava na cópia de segurança${x.copiaDe ? ' de ' + fmtDate(String(x.copiaDe).slice(0, 10)) : ''} e não entrou no registro fechado.\n` : 'Anotado em outro aparelho e não incluído no registro assinado.\n') + x.campos.map(f => `${nomeC(f.p[0])}: ${tx(f.saiu) || '(vazio)'}`).join('\n') });
        DB.put('records', rec); UI.toast('Incluído como adendo'); return muda(x.id);
      }
      if (d.versao) { const x = conf.find(y => y.id === d.versao); if (preso(x.col, DB.get(x.col, x.oid))) return; if (x.dados) DB.put(x.col, x.dados); return muda(x.id); }
      if (d.usar) {
        const [id, i] = d.usar.split('|'), x = conf.find(y => y.id === id), f = x.campos[+i]; const rec = x.col === 'photos' ? await DB.req(DB.db.transaction('photos').objectStore('photos').get(x.oid)) : DB.get(x.col, x.oid); if (preso(x.col, rec)) return;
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
    addEventListener('beforeunload', e => { if (this._falhas.size || this._emCurso > 20) { e.preventDefault(); e.returnValue = ''; } });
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

/* ================= Recuperação de senha (Supabase; no Firebase a página é do Google): o link do e-mail volta com os dados depois do # =================
   Lê e limpa o endereço antes de o roteador ver, inclusive se o link abrir numa janela já aberta. */
const Recupera = {
  dados: null,
  ler() {
    const h = location.hash.replace(/^#\/?/, ''); if (!/(^|&)(access_token|error|error_code|error_description)=/.test(h)) return false;
    const q = new URLSearchParams(h); history.replaceState(null, '', location.pathname + '#/inicio');
    this.dados = q.get('access_token') ? (/^(recovery|invite)$/.test(q.get('type') || '') ? { access: q.get('access_token'), refresh: q.get('refresh_token'), dura: +q.get('expires_in') || 3600 } : null) : { erro: q.get('error_code') || q.get('error') || 'erro' };
    return true;
  },
};
Recupera.ler();
addEventListener('hashchange', e => { if (Recupera.ler()) { e.stopImmediatePropagation(); if (Recupera.dados) Gate.recuperar(); } });

/* ================= Tela de entrada da nuvem ================= */
const Gate = {
  el: null,
  base(sub) { const c = S()?.clinica || {}; return `<div class="brand" style="flex-direction:column;text-align:center">${c.logoCompleto ? `<img class="logo-full" src="${esc(c.logoCompleto)}" alt="${esc(c.nome)}">` : `<b style="font-size:20px">${esc(c.nome || '')}</b>`}<small style="margin-top:10px">${sub}</small></div>`; },
  tela(sub, form) {
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'lock gate'; document.body.appendChild(this.el); limpaPapel(); this._presos = [...document.body.children].filter(e => !e.inert && !e.matches('.lock,#lock-capa,#toasts,script,style')); this._presos.forEach(e => { e.inert = true; }); }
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
  // esq: aberta por cima do bloqueio, por quem esqueceu a senha do app. O bloqueio e a sessão só caem depois que a senha da nuvem é aceita
  show(aviso = '', erro = false, { esq = false } = {}) {
    if (!Cloud.enabled() || this.el) return; const fica = !esq && localStorage.getItem('cs_mudou') && temDados();
    const f = this.tela('Entre para acessar seus pacientes em qualquer aparelho', `${aviso ? `<div class="alert ${erro ? 'warn' : 'info'}" style="margin:0">${icon(erro ? 'alert' : 'shield', 18)}<div>${esc(aviso)}</div></div>` : ''}
        <label class="fld"><span>E-mail</span><input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" required value="${esc(Cloud.sess?.email || localStorage.getItem('cs_email') || '')}"></label>
        <label class="fld"><span>Senha</span><span class="cfg-olho"><input name="senha" type="password" autocomplete="current-password" required><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label>
        <div class="small cfg-msg" data-msg role="alert"></div>
        <button class="btn primary" type="submit">Entrar</button>
        <button class="btn ghost" type="button" data-rec>Esqueci minha senha</button>${esq ? '<button class="btn ghost" type="button" data-volta>Voltar</button>' : fica ? `<button class="btn ghost" type="button" data-depois>${Cloud.depois() ? 'Continuar só neste aparelho' : 'Usar este aparelho e entrar depois'}</button>` : ''}`);
    const msg = $('[data-msg]', f); if (esq && Lock.el) Lock.el.inert = true; if (esq) { this._antes = { sess: Cloud.sess }; $('[data-volta]', f).onclick = () => this.volta(); } else this._antes = null;
    if (fica && !esq) $('[data-depois]', f).onclick = async () => {
      if (!Cloud.depois() && !(await this.perguntar('Entrar depois?', `<div class="alert info" style="margin:0">${icon('shield', 18)}<div>Seus pacientes e a agenda estão neste aparelho e continuam funcionando. O que você fizer fica <b>só aqui</b> até entrar na nuvem: os outros aparelhos não veem. Entre assim que puder.</div></div>`, 'Usar este aparelho', 'Voltar'))) { this.hide(); return this.show(aviso, erro); }
      localStorage.setItem('cs_depois', '1'); this.hide(); Lock.show(); buildShell(); render(); Cloud.setStatus();
    };
    this.envio(f, async () => {
      const email = f.email.value.trim(), senha = f.senha.value; if (!email || !senha) throw new Error('Preencha o e-mail e a senha.');
      await Cloud.login(email, senha); localStorage.setItem('cs_email', email); if (esq) localStorage.setItem('cs_esqueci', '1');
      localStorage.removeItem('cs_trocar'); if (await Senha.vazada(senha)) { localStorage.setItem('cs_trocar', '1'); return this.trocar(); }
      await this.concluir(msg);
    });
    $('[data-rec]', f).onclick = async () => {
      const email = f.email.value.trim(), diz = (t, c) => { msg.className = 'small cfg-msg ' + c; msg.textContent = t; }; if (!/.+@.+\..+/.test(email)) { f.email.focus(); return diz('Digite seu e-mail acima e toque de novo.', 'err-t'); }
      try { diz('Enviando…', 'muted'); await Cloud.ad.esqueci(email); localStorage.setItem('cs_email', email); diz(`Se ${email} tiver cadastro, chega em alguns minutos um link para criar a senha nova. Depois volte aqui e entre com ela. Veja também o spam.`, 'ok-t'); } catch (e) { diz(e.message, 'err-t'); }
    };
  },
  hide() { this.el?.remove(); this.el = null; this._presos?.forEach(e => { e.inert = false; }); this._presos = null; if (Lock.el) Lock.el.inert = false; Cloud.avisos(); },
  // troca obrigatória (a senha usada está na lista das expostas) ou depois do link de recuperação
  trocar({ recuperacao = localStorage.getItem('cs_trocar') === '2' } = {}) {
    const f = this.tela(recuperacao ? 'Crie uma senha nova para a sua conta' : 'Antes de continuar, crie uma senha nova', `<div class="alert ${recuperacao ? 'info' : 'warn'}" style="margin:0">${icon('shield', 18)}<div>${recuperacao ? 'Link confirmado. A senha nova vale para todos os seus aparelhos.' : 'A senha usada até hoje ficou exposta e não é mais segura. Escolha outra para proteger os dados dos seus pacientes.'}</div></div>
      <input type="email" autocomplete="username" value="${esc(Cloud.sess?.email || '')}" hidden>${Senha.campos()}<div class="small cfg-msg" data-msg role="alert"></div><button class="btn primary" type="submit">Salvar senha nova</button><button class="btn ghost" type="button" data-sair>Agora não, sair</button>`);
    $('[data-sair]', f).onclick = () => { Cloud.logout(); localStorage.removeItem('cs_trocar'); this.hide(); this.show(); };
    let feita = false, outras = true;
    this.envio(f, async msg => {
      if (!feita) { const e = await Senha.validar(f.p1.value, f.p2.value); if (e) throw new Error(e); outras = await Cloud.trocarSenha(f.p1.value); feita = true; }
      msg.textContent = 'Senha salva.'; await this.concluir(msg); UI.toast(outras ? 'Senha nova salva. Os outros aparelhos vão pedir a senha.' : 'Senha nova salva.');
    });
  },
  // abriu pelo link do e-mail
  async recuperar() {
    const d = Recupera.dados; Recupera.dados = null; if (!d) return;
    const vencido = 'Este link venceu ou já foi usado. Digite seu e-mail e toque em "Esqueci minha senha" para receber outro.', sem = m => Cloud.sess && localStorage.getItem('cs_trocar') ? this.trocar() /* troca obrigatória pendente continua valendo */ : Cloud.sess ? this.hide() || UI.modal({ title: 'Link de senha', size: 'sm', body: '<p style="margin:0">Este link venceu ou já foi usado. Você continua conectada; para trocar a senha, use Configurações › Conta e segurança.</p>', actions: [{ label: 'Entendi', cls: 'primary' }] }) : this.hide() || this.show(m, true);
    if (d.erro) return sem(vencido);
    try { const x = await Cloud.ad.doLink(d); Cloud.setSess(x); localStorage.setItem('cs_email', x.email || ''); localStorage.setItem('cs_trocar', '2'); this.trocar(); }
    catch (e) { sem(e.rede ? 'Sem internet para confirmar o link. Conecte e abra o link do e-mail de novo.' : vencido); }
  },
  /* A nuvem mudou (00-nuvem.js): antes de passar para a nova, busca na anterior o que faltar neste aparelho.
     Sem sessão, oferece entrar na conta anterior ou seguir só com o que está aqui. */
  async mudanca() {
    const C = Cloud, da = C.lastOk ? new Date(C.lastOk).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : ''; let motivo = 'É preciso entrar mais uma vez na conta anterior para buscar o que foi feito em outros aparelhos.', rede = false;
    this.tela('Mudando para a nova nuvem', '<div class="small cfg-msg muted" data-msg role="status">Guardando uma cópia neste aparelho…</div>'); await CfgCopias.antesDaTroca();
    const pronto = async b => { await C.mudarNuvem(); localStorage.setItem('cs_mudou', '1'); if (!b && S()) { S().parcialEm = new Date().toISOString(); saveS(); } /* os outros aparelhos ficam sabendo que daqui pode ter subido versão antiga */ Ativ.add('Mudança de nuvem', b ? 'Dados da nuvem anterior conferidos' : 'Sem buscar na nuvem anterior'); this.hide(); this.show(b ? 'Tudo o que estava na nuvem anterior já está neste aparelho. Entre na conta da nova nuvem para guardar uma cópia lá.' : 'Entre na conta da nova nuvem. O que está neste aparelho será guardado lá.'); };
    if (C.sess && C.ad.pronto()) {
      const msg = $('[data-msg]', this.tela('Mudando para a nova nuvem', '<div class="small cfg-msg muted" data-msg role="status">Buscando o que falta na nuvem anterior…</div>'));
      try { C.meta.dono ||= C.sess.uid; await C.salvarMeta(); await C.ciclo({ espera: true, soReceber: true, onProgress: n => { msg.textContent = `Buscando na nuvem anterior… ${n} registros`; } }); if (C.meta.refazer?.length) throw new Error('Alguns registros chegaram incompletos.'); await C.cfgAnterior().catch(e => console.warn('configurações anteriores', e.message)); return pronto(true); }
      catch (e) { console.warn('mudança', e.message); if (C.sess) { rede = true; motivo = 'Não consegui buscar os dados na nuvem anterior. ' + e.message; } }
    }
    const f = this.tela('O app mudou de nuvem', `<div class="alert ${rede ? 'warn' : 'info'}" style="margin:0">${icon(rede ? 'alert' : 'shield', 18)}<div>${esc(motivo)}<br>Os dados deste aparelho estão guardados.${da ? ` Última sincronização: <b>${da}</b>.` : ''}</div></div>
      ${rede || !C.ad.pronto() ? '' : `<label class="fld"><span>E-mail da conta anterior</span><input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" value="${esc(C.meta.email || localStorage.getItem('cs_email') || '')}"></label><label class="fld"><span>Senha anterior</span><span class="cfg-olho"><input name="senha" type="password" autocomplete="current-password"><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label>`}
      <div class="small cfg-msg" data-msg role="alert"></div>${C.ad.pronto() ? `<button class="btn primary" type="submit">${rede ? 'Tentar de novo' : 'Entrar e buscar'}</button>` : ''}<button class="btn ghost" type="button" data-seguir>Seguir só com este aparelho</button>`);
    if (C.ad.pronto()) this.envio(f, async () => {
      if (!rede) {
        if (!f.email.value.trim() || !f.senha.value) throw new Error('Preencha o e-mail e a senha.'); await C.login(f.email.value.trim(), f.senha.value);
        if (C.meta.dono && C.meta.dono !== C.sess.uid) { C.logout(); throw new Error('Esta não é a conta que estava neste aparelho.'); }
      }
      await this.mudanca();
    });
    $('[data-seguir]', f).onclick = async () => {
      const vai = await this.perguntar('Seguir sem buscar?', `<div class="alert warn" style="margin:0">${icon('alert', 18)}<div>O que foi feito em outros aparelhos${da ? ` depois de <b>${da}</b>` : ''} pode não aparecer aqui. Continua guardado na nuvem anterior, mas este app deixa de consultá-la.</div></div>`, 'Seguir mesmo assim', 'Voltar');
      return vai ? pronto(false) : this.mudanca();
    };
  },
  perguntar(sub, html, ok, nao) { return new Promise(res => { const f = this.tela(sub, `${html}<button class="btn primary" type="submit">${ok}</button><button class="btn ghost" type="button" data-nao>${nao}</button>`); f.onsubmit = e => { e.preventDefault(); res(true); }; $('[data-nao]', f).onclick = () => res(false); }); },
  // desiste da conta que acabou de entrar. Vindo do bloqueio, a sessão que já valia continua, e o bloqueio também
  volta() { const a = this._antes; if (a) { if (a.sess) { Cloud.sess = a.sess; Cloud.persist(); } else Cloud.logout(); localStorage.removeItem('cs_esqueci'); this._antes = null; return this.hide(); } Cloud.logout(); this.hide(); this.show(); },
  // depois de autenticar: confere de quem são os dados do aparelho, sincroniza e abre o app
  async concluir(msg) {
    const uidc = Cloud.sess.uid, dono = Cloud.meta.dono, novo = !Cloud.meta.visto && !DB.all('patients').length && !DB.all('appointments').length && !DB.all('transactions').length;
    if (dono && dono !== uidc) {
      const n = Cloud.pendentes + Cloud._falhas.size;
      const vai = await this.perguntar('Este aparelho tem dados de outra conta', `<div class="alert warn" style="margin:0">${icon('alert', 18)}<div>Para entrar como <b>${esc(Cloud.sess.email)}</b>, os dados da outra conta serão retirados deste aparelho. Eles continuam na nuvem dela.${n ? `<br><br><b>Atenção:</b> ${n} ${n > 1 ? 'alterações ainda não foram enviadas e serão perdidas' : 'alteração ainda não foi enviada e será perdida'}. Se forem importantes, volte e entre com a conta anterior.` : ''}</div></div>`, 'Retirar e entrar', 'Voltar');
      if (!vai) return this.volta();
      while (Cloud._ciclo) await Cloud._ciclo.catch(() => {}); // o ciclo da conta anterior termina antes da limpeza
      await Cloud.limparLocal();
      msg = $('[data-msg]', this.tela('Preparando o aparelho', '<div class="small cfg-msg" data-msg>Aguarde…</div>'));
    }
    const ant = !dono && !novo && Cloud.meta.emailAnt; // no meio da troca de nuvem: os dados daqui eram de outro e-mail
    if (ant && ant.trim().toLowerCase() !== String(Cloud.sess.email || '').trim().toLowerCase()) {
      if (!(await this.perguntar('Confira a conta', `<div class="alert warn" style="margin:0">${icon('alert', 18)}<div>Este aparelho usava a conta <b>${esc(ant)}</b>, e você entrou como <b>${esc(Cloud.sess.email)}</b>. Os pacientes deste aparelho vão para esta conta. Só continue se ela for sua.</div></div>`, 'É a minha conta', 'Voltar'))) return this.volta();
      msg = $('[data-msg]', this.tela('Preparando o aparelho', '<div class="small cfg-msg" data-msg>Aguarde…</div>'));
    }
    msg.className = 'small cfg-msg muted'; msg.textContent = 'Conectando à nuvem…';
    const chegou = n => { msg.textContent = `Baixando seus dados… ${n} registros`; };
    try {
      if (dono !== uidc) {
        const vazia = await Cloud.ad.vazia(Cloud), temAqui = !novo || await DB.req(DB.db.transaction('photos').objectStore('photos').count()) > 0;
        if (!vazia && !temAqui) await Cloud.limparLocal(); // aparelho novo: só recebe
        // tudo o que depende da internet vem antes: se cair aqui, a próxima tentativa recomeça do mesmo ponto
        const marco = !vazia && temAqui ? (await Cloud.leMarco())?.data : null, v = Cloud.meta, le = k => DB.req(DB.db.transaction('sombra').objectStore('sombra').get(k)), velS = await le('v:settings|main');
        if (temAqui && v.visto && !marco) Object.assign(v, { em: Cloud.agora(), fundar: { cfg: velS?.data || null, seq: velS?.seq || 0 } });
        else if (marco) await Cloud.segueMarco(marco);
        if (!vazia && temAqui) v.junta = [DB.all('procedures').map(p => p.id), DB.all('procedures').some(p => !procFab(p))];
        v.varrido = false; v.completo = vazia; if (vazia || (temAqui && v.legado === undefined)) await Cloud.markAll(); // o que existe aqui sobe, inclusive as fotos
        v.dono = uidc; delete v.emailAnt;
        await Cloud.salvarMeta();
      }
      Cloud.meta.email = Cloud.sess.email; await Cloud.salvarMeta(); if (Cloud.meta.fundar) await Cloud.funda(); /* antes de tudo: outro aparelho pode estar entrando agora */ await Cloud.ciclo({ onProgress: chegou, espera: true, soReceber: true }); await Cloud.arruma(); Cloud.lastOk = new Date().toISOString(); localStorage.setItem('cs_ok', Cloud.lastOk); Cloud.status = 'ok';
    } catch (e) {
      if (!Cloud.sess) throw new Error('A sessão terminou. Entre de novo.');
      if (Cloud.meta.dono !== uidc || !Cloud.meta.completo) { if (this._antes?.sess) { Cloud.sess = this._antes.sess; Cloud.persist(); } else Cloud.logout(); const m = e.cota ? 'O limite gratuito da nuvem foi atingido por hoje. Tente de novo mais tarde.' : e.cod === 'PERMISSION_DENIED' ? Cloud.ad.negado : e.message; if (!$('[name=senha]', this.el)) { this.hide(); this.show(m, true); return; } throw new Error(m); }
      Cloud.erro = e.message; Cloud.status = e.cota ? 'cota' : e.rede ? 'offline' : 'erro'; // os dados já estavam aqui: entra e sincroniza depois
    }
    ['cs_mudou', 'cs_depois'].forEach(k => localStorage.removeItem(k)); this._antes = null;
    ensureSettings(); if (!DB.all('procedures').length && !S().semFabrica) seedProcedures();
    Ativ.add('Entrada na conta'); applyTheme(); buildShell(); this.hide(); render(); Cloud.contar(); Cloud.soon(100);
    if (Lock.on) Lock.liberar();
    if (Senha.pinVazado() || localStorage.getItem('cs_esqueci')) await Lock.novaObrigatoria(!!localStorage.getItem('cs_esqueci'));
    if (!S().onboarding) setTimeout(onboarding, 200);
  },
};
