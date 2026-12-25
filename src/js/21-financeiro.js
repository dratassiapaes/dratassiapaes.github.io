/* ======================= FINANCEIRO ======================= */
ICONS.finUndo = '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>';
ICONS.finQr = '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><path d="M14 14h3v3M20.5 14v.01M14 20.5h.01M17.5 20.5h3v-3"/>';
ICONS.finRepete = '<path d="M17 2.5 21 6l-4 3.5"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 21.5 3 18l4-3.5"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>';
const FIN_ABAS = [['', 'Lançamentos', 'layers'], ['receber', 'A receber', 'up'], ['pagar', 'A pagar', 'down'], ['caixa', 'Fechar caixa', 'money'], ['fluxo', 'Próximos 90 dias', 'chart'], ['resultado', 'Resultado', 'star'], ['ajustes', 'Taxas e Pix', 'settings']];
const FIN_TIPOS = [['variavel', 'Custo variável'], ['fixa', 'Fixa do mês'], ['invest', 'Investimento'], ['pessoal', 'Minha retirada'], ['devolucao', 'Devolução']];
const FIN_TIPO_PADRAO = { 'Materiais e insumos': 'variavel', 'Laboratório de prótese': 'variavel', 'Impostos e taxas': 'variavel', Equipamentos: 'invest', 'Pró-labore': 'pessoal', 'Retirada pessoal': 'pessoal', 'Devolução a paciente': 'devolucao' };
const FIN_INICIO = new Date().toISOString();
const finCent = v => Math.round((Number(v) || 0) * 100 + (v < 0 ? -1e-6 : 1e-6));
const finR = v => finCent(v) / 100;
const finMesNome = ym => `${MESES[+ym.slice(5, 7) - 1]} de ${ym.slice(0, 4)}`;
const finInt = (v, min, max) => Math.min(max, Math.max(min, Math.round(+v) || min));
async function finCopiar(txt, msg = 'Copiado') {
  try { await navigator.clipboard.writeText(txt); } catch { const a = document.createElement('textarea'); a.value = txt; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
  UI.toast(msg);
}

const Fin = {
  /* ---------- formas de pagamento, taxas e prazos ---------- */
  credito: f => /credito/.test(norm(f)),
  cartao: f => /cartao|credito|debito/.test(norm(f)),
  cfg(forma) { const c = S().taxasCartao?.[forma] || {}; return { prazo: c.prazo ?? (this.credito(forma) ? 30 : this.cartao(forma) ? 1 : 0), modo: c.modo || 'mes', faixas: c.faixas || [] }; },
  taxa(forma, n = 1) {
    const base = +(S().formas.find(f => f.nome === forma) || {}).taxa || 0; if (!(n > 1)) return base;
    const fx = this.cfg(forma).faixas.find(x => n >= x.de && n <= x.ate); if (fx) return +fx.taxa || 0;
    const parc = this.credito(forma) && S().formas.find(f => norm(f.nome) === 'credito parcelado'); return parc ? +parc.taxa || 0 : base;
  },
  taxaDe(x) { return x.pagoEm && x.taxaPct != null ? +x.taxaPct : this.taxa(x.forma, x.cartaoParcelas || 1); },
  valorTaxa(x) { return x.tipo === 'receita' ? finR(x.valor * this.taxaDe(x) / 100) : 0; },
  liquido(x) { return finR(x.valor - this.valorTaxa(x)); },
  // quando o dinheiro cai na conta (cartão pode cair em várias datas)
  recebiveis(x) {
    const c = this.cfg(x.forma), base = x.pagoEm || x.vencimento, n = c.modo === 'mes' && this.credito(x.forma) ? x.cartaoParcelas || 1 : 1;
    const b = finCent(x.valor), t = finCent(this.valorTaxa(x)), out = [];
    for (let i = 0; i < n; i++) {
      let d = addDays(base, c.prazo * (i + 1)); if (c.prazo) { const w = parseISO(d).getDay(); if (w === 6) d = addDays(d, 2); else if (w === 0) d = addDays(d, 1); }
      const q = v => i === n - 1 ? v - Math.floor(v / n) * (n - 1) : Math.floor(v / n); const bruto = q(b), taxa = q(t);
      out.push({ data: d, bruto: bruto / 100, taxa: taxa / 100, liquido: (bruto - taxa) / 100, i: i + 1, n });
    }
    return out;
  },
  parcelar(valor, n) { const c = finCent(valor), b = Math.floor(c / n); return Array.from({ length: n }, (_, i) => (i === n - 1 ? c - b * (n - 1) : b) / 100); },
  resumoParcelas(valor, n) { const p = this.parcelar(valor, n); return n === 1 ? brl(p[0]) : `${n}x de ${brl(p[0])}${p[n - 1] !== p[0] ? ` (a última de ${brl(p[n - 1])})` : ''}`; },
  lancarParcelas({ tipo, descricao, categoria, valor, forma, pacienteId = '', parcelas = 1, venc, pagoPrimeira = false, orcamentoId = '', agendamentoId = '', obs = '', idBase = '', competencia = '' }) {
    const hoje = todayISO(); venc = venc || hoje; parcelas = finInt(parcelas, 1, 60);
    competencia = competencia || (parcelas === 1 || venc < hoje ? venc : hoje);
    // cartão de crédito já passado: para o paciente está quitado; quem parcela o repasse é a operadora
    const noCartao = tipo === 'receita' && pagoPrimeira && this.credito(forma) ? parcelas : 0; if (noCartao) parcelas = 1;
    const vals = this.parcelar(valor, parcelas), grupo = parcelas > 1 ? idBase || uid() : '', out = [];
    vals.forEach((v, i) => {
      const id = idBase ? `${idBase}-${i + 1}` : undefined; if (id && DB.get('transactions', id)) return;
      const vc = addMonths(venc, i), x = { ...(id ? { id } : {}), tipo, descricao: descricao + (parcelas > 1 ? ` (${i + 1}/${parcelas})` : ''), categoria, valor: v, vencimento: vc, pagoEm: i === 0 && pagoPrimeira ? (vc > hoje ? hoje : vc) : null, forma, pacienteId, pacienteNome: pacienteId ? pacNome(pacienteId) : '', parcela: parcelas > 1 ? `${i + 1}/${parcelas}` : '', grupo, orcamentoId, agendamentoId, obs, competencia };
      if (noCartao > 1) x.cartaoParcelas = noCartao; if (x.pagoEm && tipo === 'receita') x.taxaPct = this.taxa(forma, x.cartaoParcelas || 1);
      out.push(DB.put('transactions', x));
    });
    return out;
  },

  /* ---------- baixa, desfazer e devolução ---------- */
  baixar(id, { pagoEm, forma, recebido, juros = 0, multa = 0, desconto = 0, cartaoParcelas = 1, vencSaldo = '' }) {
    const x = DB.get('transactions', id); if (!x || x.pagoEm) return null;
    const devido = finCent(x.valor) + finCent(juros) + finCent(multa) - finCent(desconto), rec = finCent(recebido), resto = devido - rec;
    if (rec <= 0 || resto < 0) return null;
    if (resto > 0) DB.put('transactions', { ...clone(x), id: x.id + '-s', valor: resto / 100, vencimento: vencSaldo || x.vencimento, pagoEm: null, saldoDe: x.id, competencia: x.competencia || x.vencimento, descricao: x.descricao.replace(/ \(saldo\)$/, '') + ' (saldo)' });
    const y = { ...x, valor: rec / 100, pagoEm: pagoEm || todayISO(), forma, juros: finR(juros), multa: finR(multa), desconto: finR(desconto) };
    if (x.tipo === 'receita') { if (this.credito(forma) && cartaoParcelas > 1) y.cartaoParcelas = cartaoParcelas; else delete y.cartaoParcelas; y.taxaPct = this.taxa(forma, y.cartaoParcelas || 1); }
    return DB.put('transactions', y);
  },
  desfazer(id) {
    const x = DB.get('transactions', id); if (!x || !x.pagoEm) return null;
    let c = finCent(x.valor) - finCent(x.juros) - finCent(x.multa) + finCent(x.desconto); const s = DB.get('transactions', id + '-s');
    if (s && s.saldoDe === id && !s.pagoEm) { c += finCent(s.valor); DB.del('transactions', s.id); }
    const y = { ...x, valor: Math.max(0, c) / 100, pagoEm: null }; ['juros', 'multa', 'desconto', 'taxaPct', 'cartaoParcelas'].forEach(k => delete y[k]);
    return DB.put('transactions', y);
  },
  devolucoes: id => DB.all('transactions').filter(d => d.devolucaoDe === id),
  devolver(id, { valor, data, forma, obs = '' }) {
    const x = DB.get('transactions', id), ja = this.devolucoes(id); if (!x || finCent(valor) <= 0 || finCent(valor) + finCent(sum(ja, 'valor')) > finCent(x.valor)) return null;
    return DB.put('transactions', { id: `${id}-dev-${ja.length + 1}`, tipo: 'despesa', categoria: 'Devolução a paciente', descricao: 'Devolução: ' + x.descricao, valor: finR(valor), vencimento: data, pagoEm: data, competencia: data, forma, pacienteId: x.pacienteId || '', pacienteNome: x.pacienteNome || '', devolucaoDe: id, obs });
  },

  /* ---------- categorias ---------- */
  cats(tipo) { const l = tipo === 'receita' ? S().catReceita : S().catDespesa; return [...new Set([...l, ...(tipo === 'despesa' ? ['Pró-labore', 'Retirada pessoal', 'Devolução a paciente'] : [])])]; },
  tipoCat: c => S().finCatTipo?.[c] || FIN_TIPO_PADRAO[c] || 'fixa',
  comp: x => x.competencia || x.vencimento || x.pagoEm || '',

  /* ---------- despesas fixas (código fixo por mês: dois aparelhos geram o mesmo registro) ---------- */
  fixas: () => S().finFixas || [],
  fixaId: (f, ym) => `fix-${f.id}-${ym}`,
  fixaData(f, ym) { const u = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(); return `${ym}-${String(Math.min(+f.dia || 1, u)).padStart(2, '0')}`; },
  fixaLanc(f, ym) { return { id: this.fixaId(f, ym), tipo: 'despesa', descricao: f.descricao, categoria: f.categoria, valor: +f.valor, forma: f.forma || 'Pix', vencimento: this.fixaData(f, ym), competencia: this.fixaData(f, ym), pagoEm: null, fixaId: f.id, obs: '' }; },
  fixasFaltando(ateYm) {
    const out = []; this.fixas().filter(f => f.ativo !== false).forEach(f => { for (let ym = f.inicio, k = 0; ym <= ateYm && k < 60; k++, ym = addMonths(ym + '-01', 1).slice(0, 7)) if (!(f.fim && ym > f.fim) && !(f.pular || []).includes(ym) && !DB.get('transactions', this.fixaId(f, ym))) out.push(this.fixaLanc(f, ym)); }); return out;
  },
  garantirFixas() {
    // com nuvem ligada, espera baixar as novidades antes, para nunca passar por cima de uma conta já paga em outro aparelho
    if (Cloud.enabled() && !(Cloud.on() && Cloud.lastOk > FIN_INICIO)) return 0;
    const l = this.fixasFaltando(addMonths(todayISO().slice(0, 7) + '-01', 1).slice(0, 7)); l.forEach(x => DB.put('transactions', x)); return l.length;
  },
  excluir(id) {
    const x = DB.get('transactions', id); if (!x) return;
    if (x.fixaId) { const f = this.fixas().find(f => f.id === x.fixaId), ym = id.slice(-7); if (f && !(f.pular || []).includes(ym)) { f.pular = [...(f.pular || []), ym]; saveS(); } }
    DB.del('transactions', id);
  },

  /* ---------- projeção ---------- */
  previstos() {
    const t = todayISO(), ev = [];
    DB.all('transactions').forEach(x => {
      if (x.tipo === 'receita') { const atraso = !x.pagoEm && x.vencimento < t; if (atraso) return; this.recebiveis(x).forEach(r => ev.push({ data: r.data, valor: r.liquido, x, aberto: !x.pagoEm, r })); }
      else if (x.tipo === 'despesa') ev.push({ data: x.pagoEm || (x.vencimento < t ? t : x.vencimento), valor: -x.valor, x, aberto: !x.pagoEm });
    });
    return ev;
  },
  saldoHoje(ev = this.previstos()) { const s = S().finSaldo; if (!s) return null; const t = todayISO(); return finR(+s.valor + sum(ev.filter(e => !e.aberto && e.data > s.data && e.data <= t), 'valor')); },
  fluxo(dias = 90) {
    const t = todayISO(), fim = addDays(t, dias), ev = this.previstos(), ini = this.saldoHoje(ev) ?? 0;
    const fut = ev.filter(e => e.data <= fim && (e.aberto ? e.data >= t : e.data > t));
    this.fixasFaltando(fim.slice(0, 7)).filter(x => x.vencimento >= t && x.vencimento <= fim).forEach(x => fut.push({ data: x.vencimento, valor: -x.valor, x, aberto: true, virtual: true }));
    fut.sort((a, b) => a.data.localeCompare(b.data)); let c = finCent(ini); const dia = [];
    for (let i = 0; i <= dias; i++) { const d = addDays(t, i), es = fut.filter(e => e.data === d); const e = sum(es.filter(z => z.valor > 0), 'valor'), s = -sum(es.filter(z => z.valor < 0), 'valor'); c += finCent(e) - finCent(s); dia.push({ d, e: finR(e), s: finR(s), saldo: c / 100 }); }
    const sem = []; for (let i = 0; i < dia.length; i += 7) { const w = dia.slice(i, i + 7); sem.push({ de: w[0].d, ate: w[w.length - 1].d, e: finR(sum(w, 'e')), s: finR(sum(w, 's')), saldo: w[w.length - 1].saldo }); }
    return { ini, dia, sem, ev: fut, min: dia.reduce((a, b) => b.saldo < a.saldo ? b : a), fim: dia[dia.length - 1].saldo };
  },

  /* ---------- resultado do mês ---------- */
  dre(ym, regime = 'comp') {
    const r = { bruto: 0, taxas: 0, devolucao: 0, variavel: 0, fixa: 0, invest: 0, pessoal: 0, cats: {} };
    DB.all('transactions').forEach(x => {
      if (x.tipo === 'receita') {
        if (regime === 'comp') { if (this.comp(x).startsWith(ym)) { r.bruto += finCent(x.valor); r.taxas += finCent(this.valorTaxa(x)); } }
        else if (x.pagoEm) this.recebiveis(x).forEach(p => { if (p.data.startsWith(ym)) { r.bruto += finCent(p.bruto); r.taxas += finCent(p.taxa); } });
      } else if (x.tipo === 'despesa' && (regime === 'comp' ? this.comp(x) : x.pagoEm || '').startsWith(ym)) {
        const k = this.tipoCat(x.categoria); r[k] += finCent(x.valor); (r.cats[k] = r.cats[k] || {})[x.categoria || 'Outros'] = (r.cats[k][x.categoria || 'Outros'] || 0) + finCent(x.valor);
      }
    });
    r.receita = r.bruto - r.devolucao; r.contrib = r.receita - r.taxas - r.variavel; r.resultado = r.contrib - r.fixa; r.sobra = r.resultado - r.invest - r.pessoal;
    ['bruto', 'taxas', 'devolucao', 'variavel', 'fixa', 'invest', 'pessoal', 'receita', 'contrib', 'resultado', 'sobra'].forEach(k => r[k] /= 100); Object.values(r.cats).forEach(o => Object.keys(o).forEach(k => o[k] /= 100));
    r.margem = r.receita > 0 ? r.resultado / r.receita : null; const mc = r.receita > 0 ? r.contrib / r.receita : null;
    r.mc = mc; r.equilibrio = mc > 0 ? Math.ceil(finCent(r.fixa) / mc - 1e-6) / 100 : null; r.equilibrioPes = mc > 0 ? Math.ceil(finCent(r.fixa + r.pessoal) / mc - 1e-6) / 100 : null;
    return r;
  },

  /* ---------- caixa do dia ---------- */
  caixaDia(data, troco = 0) {
    const m = {}; const g = f => m[f || 'Outro'] = m[f || 'Outro'] || { forma: f || 'Outro', entradas: 0, saidas: 0, n: 0 }; g('Dinheiro');
    DB.all('transactions').filter(x => x.pagoEm === data).forEach(x => { const l = g(x.forma); l.n++; if (x.tipo === 'receita') l.entradas += finCent(x.valor); else l.saidas += finCent(x.valor); });
    return Object.values(m).map(l => { const din = l.forma === 'Dinheiro'; return { forma: l.forma, n: l.n, entradas: l.entradas / 100, saidas: l.saidas / 100, sistema: (l.entradas + (din ? finCent(troco) - l.saidas : 0)) / 100 }; }).filter(l => l.forma === 'Dinheiro' || l.entradas > 0 || l.saidas > 0);
  },

  /* ---------- tabela (vira cartões em telas estreitas) ---------- */
  status(x) {
    const t = todayISO();
    if (x.pagoEm) { const dev = x.tipo === 'receita' ? sum(this.devolucoes(x.id), 'valor') : 0; return `<span class="pill ok">${x.tipo === 'receita' ? 'Recebido' : 'Pago'}</span>${dev ? ` <span class="pill warn">${dev >= x.valor ? 'Devolvido' : 'Devolvido em parte'}</span>` : ''}`; }
    if (x.vencimento < t) { const d = diffDays(x.vencimento, t); return `<span class="pill err">Venceu há ${d} dia${d > 1 ? 's' : ''}</span>`; }
    if (x.vencimento === t) return '<span class="pill warn">Vence hoje</span>'; return '<span class="pill">Em aberto</span>';
  },
  table(list, showP = true) {
    return `<table class="tbl fin-tbl ${showP ? '' : 'sem-pac'}"><thead><tr><th>Data</th><th>Descrição</th><th>Forma</th><th class="right">Valor</th><th>Situação</th><th></th></tr></thead><tbody>${list.map(x => {
      const rec = x.tipo === 'receita', nome = showP ? x.pacienteNome || (x.pacienteId ? pacNome(x.pacienteId) : '') : '', cai = rec && x.pagoEm && this.cfg(x.forma).prazo ? this.recebiveis(x) : null, prox = cai && cai.find(r => r.data > todayISO());
      return `<tr class="click ${!x.pagoEm && x.vencimento < todayISO() ? 'atraso' : ''}" onclick="App.editTrans('${x.id}')"><td class="fin-dt nowrap">${fmtDate(x.pagoEm || x.vencimento)}</td><td class="fin-ds"><b>${esc(nome || x.descricao)}</b><div class="tiny muted">${[nome ? esc(x.descricao) : '', esc(x.categoria || ''), x.pagoEm && x.pagoEm !== x.vencimento ? 'venc. ' + fmtDate(x.vencimento) : '', x.cobradoEm && !x.pagoEm ? 'cobrado em ' + fmtDate(x.cobradoEm) : ''].filter(Boolean).join(' · ')}</div></td><td class="fin-fm small">${esc(x.forma || '')}${x.cartaoParcelas > 1 ? ` ${x.cartaoParcelas}x` : ''}${prox ? `<div class="tiny muted">cai ${fmtDate(prox.data).slice(0, 5)}${prox.n > 1 ? ` (${prox.i}/${prox.n})` : ''}</div>` : ''}</td><td class="fin-vl right nowrap bold ${rec ? 'ok-t' : 'err-t'}">${rec ? '' : '- '}${brl(x.valor)}</td><td class="fin-st">${this.status(x)}</td><td class="fin-ac nowrap" onclick="event.stopPropagation()">${!x.pagoEm ? `${rec && x.pacienteId && x.vencimento <= todayISO() ? `<button class="btn icon" title="Cobrar por WhatsApp" aria-label="Cobrar por WhatsApp" onclick="App.finCobrar('${x.id}')">${icon('wa', 18)}</button> ` : ''}<button class="btn fin-bx" onclick="App.baixar('${x.id}')">${icon('check', 16)} ${rec ? 'Receber' : 'Pagar'}</button>` : rec ? `<button class="btn ghost icon" title="Recibo" aria-label="Imprimir recibo" onclick="App.reciboTrans('${x.id}')">${icon('print', 18)}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
  },
};

/* ======================= PIX (BR Code) e QR Code, tudo local ======================= */
const FinPix = {
  crc(s) { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? (c << 1 ^ 0x1021) & 0xFFFF : c << 1 & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); },
  limpa: (s, n) => String(s || '').normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/[^A-Za-z0-9 .,()/-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim(),
  // números soltos que servem como CPF e como celular: devolve vazio, e a doutora escolhe (errar aqui mandaria o dinheiro para outra pessoa)
  tipo(k) { k = String(k || '').trim(); if (k.includes('@')) return 'email'; if (/^[0-9a-f]{8}-?([0-9a-f]{4}-?){3}[0-9a-f]{12}$/i.test(k)) return 'aleatoria'; const d = digits(k); if (/^\+/.test(k) || /\(/.test(k)) return 'telefone'; if (d.length === 14) return 'cnpj'; if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(k)) return 'cpf'; if (d.length === 11) return !cpfValido(d) ? 'telefone' : /^[1-9]{2}9/.test(d) ? '' : 'cpf'; return d.length === 10 ? 'telefone' : ''; },
  chave(k, tipo) {
    k = String(k || '').trim(); tipo = tipo || this.tipo(k); const d = digits(k);
    if (tipo === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k) ? k.toLowerCase() : '';
    if (tipo === 'aleatoria') { const h = k.replace(/-/g, '').toLowerCase(); return /^[0-9a-f]{32}$/.test(h) ? h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') : ''; }
    if (tipo === 'cpf') return cpfValido(d) ? d : ''; if (tipo === 'cnpj') return d.length === 14 ? d : '';
    if (tipo === 'telefone') return d.length === 10 || d.length === 11 ? '+55' + d : (d.length === 12 || d.length === 13) && d.startsWith('55') ? '+' + d : ''; return '';
  },
  dados() { const s = S(), c = s.clinica || {}; return { chave: this.chave(s.pixChave || c.pix, s.pixChave ? s.pixTipo : ''), nome: this.limpa(s.pixNome || c.profissional || c.nome, 25), cidade: this.limpa(s.pixCidade || String(c.cidade || '').split('/')[0], 15) }; },
  codigo(valor, txid = '***', d = this.dados()) {
    if (!d.chave || !d.nome || !d.cidade) return ''; const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
    const s = f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', d.chave)) + f('52', '0000') + f('53', '986') + (valor > 0 ? f('54', finR(valor).toFixed(2)) : '') + f('58', 'BR') + f('59', d.nome) + f('60', d.cidade) + f('62', f('05', String(txid).replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***')) + '6304';
    return s + this.crc(s);
  },
};
const FinQR = {
  ecc: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24], blocos: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10], // correção nível M, versões 1 a 15
  mul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; },
  matriz(txt) {
    const by = [...new TextEncoder().encode(txt)]; let v = 1, cap, raw;
    for (; ; v++) { if (v > 15) throw new Error('Texto longo demais para o QR Code'); raw = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; raw -= (25 * a - 10) * a - 55; if (v > 6) raw -= 36; } raw = raw >> 3; cap = raw - this.ecc[v] * this.blocos[v]; if (by.length + (v < 10 ? 2 : 3) <= cap) break; }
    const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); };
    put(4, 4); put(by.length, v < 10 ? 8 : 16); by.forEach(b => put(b, 8)); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const dt = []; for (let i = 0; i < bits.length; i += 8) dt.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0xEC; dt.length < cap; p ^= 0xFD) dt.push(p);
    const E = this.ecc[v], B = this.blocos[v], curtos = B - raw % B, tam = Math.floor(raw / B); let g = Array(E - 1).fill(0).concat(1), root = 1;
    for (let i = 0; i < E; i++) { for (let j = 0; j < E; j++) { g[j] = this.mul(g[j], root); if (j + 1 < E) g[j] ^= g[j + 1]; } root = this.mul(root, 2); }
    const bl = []; for (let i = 0, k = 0; i < B; i++) { const d = dt.slice(k, k += tam - E + (i < curtos ? 0 : 1)); const r = Array(E).fill(0); d.forEach(b => { const f = b ^ r.shift(); r.push(0); g.forEach((c, j) => r[j] ^= this.mul(c, f)); }); bl.push([d, r]); }
    const cw = []; for (let i = 0; i <= tam - E; i++) bl.forEach(b => { if (i < b[0].length) cw.push(b[0][i]); }); for (let i = 0; i < E; i++) bl.forEach(b => cw.push(b[1][i]));
    const N = v * 4 + 17, M = Array.from({ length: N }, () => Array(N).fill(0)), R = M.map(l => l.map(() => 0)); const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < N && y < N) { M[y][x] = d ? 1 : 0; R[y][x] = 1; } };
    for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(([cx, cy]) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); } });
    if (v > 1) { const a = Math.floor(v / 7) + 2, st = Math.ceil((N - 13) / (a * 2 - 2)) * 2, ps = [6]; for (let i = a - 2; i >= 0; i--) ps.push(N - 7 - i * st); ps.forEach((x, i) => ps.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === a - 1) || (i === a - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >>> i & 1); set(c, a, b >>> i & 1); } }
    const formato = m => { let r = m; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (m << 10 | r) ^ 0x5412, q = i => b >>> i & 1; for (let i = 0; i <= 5; i++) set(8, i, q(i)); set(8, 7, q(6)); set(8, 8, q(7)); set(7, 8, q(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, q(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, q(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, q(i)); set(8, N - 8, 1); };
    formato(0); let i = 0;
    for (let r = N - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? N - 1 - k : k; if (!R[y][x] && i < cw.length * 8) { M[y][x] = cw[i >> 3] >>> 7 - (i & 7) & 1; i++; } } }
    const mk = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const aplica = m => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!R[y][x] && mk[m](x, y) === 0) M[y][x] ^= 1; };
    const nota = () => { let p = 0, esc1 = 0; for (let a = 0; a < N; a++) for (const f of [b => M[a][b], b => M[b][a]]) { let run = 0, c = -1, s = ''; for (let b = 0; b < N; b++) { const z = f(b); s += z; if (z === c) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { c = z; run = 1; } } p += 40 * ((s.match(/(?=10111010000)/g) || []).length + (s.match(/(?=00001011101)/g) || []).length); } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { esc1 += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; } return p + Math.floor(Math.abs(esc1 * 20 - N * N * 10) / (N * N)) * 10; };
    let best = 0, bp = Infinity; for (let m = 0; m < 8; m++) { aplica(m); formato(m); const p = nota(); if (p < bp) { bp = p; best = m; } aplica(m); } aplica(best); formato(best); return M;
  },
  svg(txt, tam = 260) { const M = this.matriz(txt), N = M.length + 8; let d = ''; M.forEach((l, y) => l.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return `<svg class="fin-qr" viewBox="0 0 ${N} ${N}" width="${tam}" height="${tam}" shape-rendering="crispEdges" role="img" aria-label="QR Code do Pix"><rect width="${N}" height="${N}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; },
};

/* ======================= Telas ======================= */
const FinTela = {
  kpi: (cls, l, v, s = '') => `<div class="card kpi ${cls}"><span class="lbl">${l}</span><span class="val">${v}</span>${s ? `<span class="sub">${s}</span>` : ''}</div>`,
  mes(ym) { return `<div class="fin-mes"><button class="btn icon" aria-label="Mês anterior" onclick="state.finMes=addMonths(state.finMes+'-01',-1).slice(0,7);refresh()">${icon('left')}</button><h3>${MESES[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}</h3><button class="btn icon" aria-label="Próximo mês" onclick="state.finMes=addMonths(state.finMes+'-01',1).slice(0,7);refresh()">${icon('right')}</button></div>`; },
  botoes: () => `<button class="btn fin-desp" onclick="App.editTrans(null,{tipo:'despesa'})">${icon('down', 18)} Despesa</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'receita'})">${icon('up', 18)} Receita</button>`,
  barras(obj, tot, cor = '') { const e = Object.entries(obj).sort((a, b) => b[1] - a[1]); return e.map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)}</span><b>${brl(v)}</b></div><div class="track"><div class="fill" style="${cor ? `background:${cor};` : ''}width:${tot ? v / tot * 100 : 0}%"></div></div></div>`).join(''); },

  lancamentos() {
    const ym = state.finMes, t = todayISO(), f = state.finFiltro, all = DB.all('transactions');
    const doMes = all.filter(x => (x.pagoEm || x.vencimento || '').startsWith(ym)), pg = doMes.filter(x => x.pagoEm);
    const rec = pg.filter(x => x.tipo === 'receita'), desp = pg.filter(x => x.tipo === 'despesa'), R = sum(rec, 'valor'), D = sum(desp, 'valor'), taxas = sum(rec.map(x => Fin.valorTaxa(x)));
    const aRec = all.filter(x => x.tipo === 'receita' && !x.pagoEm && x.vencimento?.startsWith(ym)), aPag = all.filter(x => x.tipo === 'despesa' && !x.pagoEm && x.vencimento?.startsWith(ym));
    const venc = all.filter(x => !x.pagoEm && x.vencimento < t), vr = venc.filter(x => x.tipo === 'receita'), vp = venc.filter(x => x.tipo === 'despesa'), sobra = finR(R - taxas - D);
    let list = f === 'vencidos' ? venc : f === 'abertos' ? all.filter(x => !x.pagoEm) : doMes; if (f === 'receitas') list = list.filter(x => x.tipo === 'receita'); if (f === 'despesas') list = list.filter(x => x.tipo === 'despesa');
    list = [...list].sort((a, b) => (f === 'vencidos' || f === 'abertos' ? 1 : -1) * (a.pagoEm || a.vencimento || '').localeCompare(b.pagoEm || b.vencimento || ''));
    const pf = {}; rec.forEach(x => pf[x.forma || 'Outro'] = (pf[x.forma || 'Outro'] || 0) + x.valor); const pc = {}; desp.forEach(x => pc[x.categoria || 'Outros'] = (pc[x.categoria || 'Outros'] || 0) + x.valor);
    return `<div class="toolbar">${this.mes(ym)}<div class="grow"></div><button class="btn icon" title="Baixar planilha" aria-label="Baixar planilha" onclick="App.exportFin()">${icon('download', 18)}</button>${this.botoes()}</div>
    ${venc.length ? `<div class="alert err fin-alerta">${icon('alert')}<div>${[vr.length ? `<a href="#/financeiro/receber"><b>${brl(sum(vr, 'valor'))}</b> de pacientes em atraso (${vr.length})</a>` : '', vp.length ? `<a href="#/financeiro/pagar"><b>${brl(sum(vp, 'valor'))}</b> em contas suas vencidas (${vp.length})</a>` : ''].filter(Boolean).join('<br>')}</div></div>` : ''}
    <div class="grid g4 mb">${this.kpi('ok', 'Recebido no mês', brl(R), taxas ? `${brl(R - taxas)} depois das taxas` : '')}${this.kpi('err', 'Despesas pagas', brl(D), `Ainda a pagar no mês: ${brl(sum(aPag, 'valor'))}`)}${this.kpi(sobra >= 0 ? 'p' : 'err', 'Sobrou no mês', brl(sobra), 'já sem as taxas de cartão')}${this.kpi('warn', 'A receber no mês', brl(sum(aRec, 'valor')), `${aRec.length} parcela(s)`)}</div>
    <div class="toolbar"><div class="seg fin-seg">${[['todos', 'Mês'], ['receitas', 'Receitas'], ['despesas', 'Despesas'], ['abertos', 'Em aberto'], ['vencidos', `Vencidos${venc.length ? ` (${venc.length})` : ''}`]].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="state.finFiltro='${k}';refresh()">${l}</button>`).join('')}</div></div>
    <div class="card fin-lista mb">${list.length ? Fin.table(state.finTudo ? list : list.slice(0, 30)) + (list.length > 30 && !state.finTudo ? `<button class="btn ghost" style="width:100%;min-height:48px" onclick="state.finTudo=1;refresh()">Mostrar todos (${list.length})</button>` : '') : empty(f === 'vencidos' ? 'Nada vencido. Tudo em dia.' : 'Nenhum lançamento aqui.', 'wallet')}</div>
    <div class="grid g2"><div class="card"><h3>${icon('money')} Recebido por forma de pagamento</h3>${rec.length ? this.barras(pf, R) : '<div class="muted small">Sem recebimentos no mês.</div>'}</div><div class="card"><h3>${icon('chart')} Despesas por categoria</h3>${desp.length ? this.barras(pc, D, 'var(--accent)') : '<div class="muted small">Sem despesas pagas no mês.</div>'}</div></div>`;
  },
  grupos(list, rec) {
    const t = todayISO(), s7 = addDays(t, 7), fm = addMonths(t.slice(0, 8) + '01', 1);
    return [['Vencidas', x => x.vencimento < t, 'err-t'], ['Hoje e próximos 7 dias', x => x.vencimento >= t && x.vencimento <= s7], ['Ainda este mês', x => x.vencimento > s7 && x.vencimento < fm], ['Depois', x => x.vencimento > s7 && x.vencimento >= fm]].map(([n, q, c]) => { const l = list.filter(q); return l.length ? `<div class="fin-gt ${c || ''}"><span>${n} · ${l.length}</span><b>${brl(sum(l, 'valor'))}</b></div><div class="card fin-lista mb">${Fin.table(l, rec)}</div>` : ''; }).join('') || `<div class="card">${empty(rec ? 'Nenhum paciente devendo. Tudo recebido.' : 'Nenhuma conta em aberto.', 'check')}</div>`;
  },
  receber() {
    const t = todayISO(), ab = DB.all('transactions').filter(x => x.tipo === 'receita' && !x.pagoEm).sort((a, b) => a.vencimento.localeCompare(b.vencimento)), vc = ab.filter(x => x.vencimento < t);
    const cart = DB.all('transactions').filter(x => x.tipo === 'receita' && x.pagoEm && Fin.cfg(x.forma).prazo).flatMap(x => Fin.recebiveis(x).filter(r => r.data > t).map(r => ({ ...r, x }))).sort((a, b) => a.data.localeCompare(b.data)); const dias = {}; cart.forEach(r => dias[r.data] = finR((dias[r.data] || 0) + r.liquido));
    return `<div class="toolbar"><div class="grow"></div><button class="btn" onclick="App.finPix()">${icon('finQr', 18)} Cobrar no Pix</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'receita',pagoEm:null})">${icon('plus', 18)} Conta a receber</button></div>
    <div class="grid g3 mb">${this.kpi('err', 'Em atraso', brl(sum(vc, 'valor')), `${new Set(vc.map(x => x.pacienteId || x.id)).size} paciente(s)`)}${this.kpi('warn', 'Total a receber de pacientes', brl(sum(ab, 'valor')), `${ab.length} parcela(s)`)}${this.kpi('ok', 'Cartão que ainda vai cair', brl(sum(cart, 'liquido')), 'já sem a taxa da maquininha')}</div>
    ${this.grupos(ab, true)}
    ${cart.length ? `<div class="card"><h3>${icon('calendar')} Quando o cartão cai na conta</h3>${Object.entries(dias).slice(0, 12).map(([d, v]) => `<div class="fin-linha"><span>${fmtDiaSemana(d)}</span><b class="ok-t">${brl(v)}</b></div>`).join('')}${Object.keys(dias).length > 12 ? `<div class="muted small mt">e mais ${Object.keys(dias).length - 12} data(s) depois.</div>` : ''}<div class="muted tiny mt">Previsão pelo prazo configurado em Taxas e Pix. Confira com o extrato da sua maquininha.</div></div>` : ''}`;
  },
  pagar() {
    const t = todayISO(), ab = DB.all('transactions').filter(x => x.tipo === 'despesa' && !x.pagoEm).sort((a, b) => a.vencimento.localeCompare(b.vencimento)), vc = ab.filter(x => x.vencimento < t), fx = Fin.fixas(), at = fx.filter(f => f.ativo !== false);
    return `<div class="toolbar"><div class="grow"></div><button class="btn" onclick="App.finRetirada()">${icon('user', 18)} Minha retirada</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'despesa',pagoEm:null})">${icon('plus', 18)} Conta a pagar</button></div>
    <div class="grid g3 mb">${this.kpi('err', 'Vencidas', brl(sum(vc, 'valor')), `${vc.length} conta(s)`)}${this.kpi('warn', 'Próximos 7 dias', brl(sum(ab.filter(x => x.vencimento >= t && x.vencimento <= addDays(t, 7)), 'valor')))}${this.kpi('', 'Despesas fixas por mês', brl(sum(at, 'valor')), `${at.length} cadastrada(s)`)}</div>
    ${this.grupos(ab, false)}
    <div class="card"><h3><span class="grow">${icon('finRepete')} Despesas fixas</span><button class="btn" onclick="App.finFixa()">${icon('plus', 16)} Nova</button></h3>${fx.length ? fx.map(f => `<div class="li" onclick="App.finFixa('${f.id}')"><div class="grow"><div class="t">${esc(f.descricao)}</div><div class="s">Todo dia ${f.dia} · ${esc(f.categoria)}${f.fim ? ' · até ' + finMesNome(f.fim).toLowerCase() : ''}</div></div><b class="nowrap">${brl(f.valor)}</b>${f.ativo === false ? '<span class="pill">Pausada</span>' : ''}</div>`).join('') : '<div class="muted small">Aluguel, contador, internet: cadastre uma vez e a conta aparece sozinha todo mês.</div>'}</div>`;
  },
  caixa() {
    const d = state.finCaixaDia || todayISO(), fc = DB.get('cashClosings', 'cx-' + d), aberto = !fc || state.finCaixaRefaz === d, troco = fc ? fc.troco : (DB.all('cashClosings').filter(c => c.data < d).sort((a, b) => b.data.localeCompare(a.data))[0]?.trocoProximo ?? 0);
    const ls = Fin.caixaDia(d, troco), ult = [...DB.all('cashClosings')].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 15), agora = fc && JSON.stringify(ls.map(l => [l.forma, l.sistema])) !== JSON.stringify(fc.linhas.map(l => [l.forma, l.sistema]));
    const cont = l => fc?.linhas.find(z => z.forma === l.forma)?.contado ?? '';
    return `<div class="toolbar"><div class="fin-mes"><button class="btn icon" aria-label="Dia anterior" onclick="App.finDiaCaixa(-1)">${icon('left')}</button><input type="date" value="${d}" aria-label="Dia do caixa" onchange="state.finCaixaDia=this.value||todayISO();refresh()"><button class="btn icon" aria-label="Próximo dia" onclick="App.finDiaCaixa(1)">${icon('right')}</button></div><div class="grow"></div>${fc ? `<button class="btn" onclick="App.finCaixaPrint('${fc.id}')">${icon('print', 18)} Imprimir</button>` : ''}</div>
    ${fc && !aberto ? `<div class="alert ${agora ? 'warn' : 'ok'}">${icon(agora ? 'alert' : 'check')}<div>${agora ? '<b>O movimento deste dia mudou depois do fechamento.</b> Confira e feche de novo.' : `<b>Caixa fechado</b> em ${new Date(fc.fechadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`}</div></div>` : ''}
    <div class="card mb" id="finCaixa"><h3>${icon('money')} Caixa de ${fmtDiaSemana(d)}</h3>
      <div class="form" style="margin-bottom:14px">${F.money('Troco que já estava na gaveta', 'troco', troco || '', { col: 'c6', attrs: `oninput="FinTela.caixaConta()" ${aberto ? '' : 'disabled'}` })}</div>
      <div class="fin-cx fin-cxh"><span>Forma</span><span>No sistema</span><span>Contado</span><span>Diferença</span></div>
      ${ls.map(l => `<div class="fin-cx" data-forma="${esc(l.forma)}" data-ent="${l.entradas}" data-sai="${l.saidas}"><div><b>${esc(l.forma)}</b><div class="tiny muted">${[l.entradas ? 'entrou ' + brl(l.entradas) : '', l.saidas ? 'saiu ' + brl(l.saidas) : ''].filter(Boolean).join(' · ') || 'sem movimento'}</div></div><div><small>No sistema</small><b data-sis></b></div><label><small>Contado</small><input type="number" step="0.01" min="0" inputmode="decimal" aria-label="Contado em ${esc(l.forma)}" value="${cont(l)}" oninput="FinTela.caixaConta()" ${aberto ? '' : 'disabled'}></label><div><small>Diferença</small><b data-dif>—</b></div></div>`).join('')}
      <div class="total-box mt"><span id="finCxT">Diferença</span><span id="finCxD">—</span></div>
      <div class="form mt">${F.money('Troco que fica para o próximo dia', 'trocoProximo', fc?.trocoProximo ?? '', { col: 'c6', attrs: aberto ? '' : 'disabled' })}${F.textarea('Observação', 'obs', fc?.obs || '', { rows: 2, ph: 'Ex.: faltou lançar o táxi do protético', attrs: aberto ? '' : 'disabled' })}</div>
      <div class="muted tiny mt">Dinheiro: conte a gaveta inteira. Cartão: use o total do relatório da maquininha. Pix: some o que caiu no extrato.</div>
      <div class="btns mt" style="justify-content:flex-end">${aberto ? `<button class="btn primary" onclick="App.finFecharCaixa('${d}')">${icon('lock', 18)} Fechar caixa do dia</button>` : `<button class="btn" onclick="state.finCaixaRefaz='${d}';refresh()">${icon('edit', 18)} Corrigir fechamento</button>`}</div></div>
    ${ult.length ? `<div class="card"><h3>${icon('history')} Últimos fechamentos</h3>${ult.map(c => `<div class="li" onclick="state.finCaixaDia='${c.data}';state.finCaixaRefaz='';refresh();scrollTo(0,0)"><div class="grow"><div class="t">${fmtDiaSemana(c.data)}</div><div class="s">${esc(c.obs || 'Sem observação')}</div></div>${this.dif(c.diferenca)}</div>`).join('')}</div>` : ''}`;
  },
  dif: v => Math.abs(v) < .005 ? '<span class="pill ok">Bateu certinho</span>' : v > 0 ? `<span class="pill warn">Sobrou ${brl(v)}</span>` : `<span class="pill err">Faltou ${brl(-v)}</span>`,
  caixaLer() { const b = $('#finCaixa'), troco = num($('[name=troco]', b).value); return { troco, linhas: $$('.fin-cx[data-forma]', b).map(l => { const din = l.dataset.forma === 'Dinheiro', sis = finR(+l.dataset.ent + (din ? troco - +l.dataset.sai : 0)), i = $('input', l).value; return { el: l, forma: l.dataset.forma, entradas: +l.dataset.ent, saidas: +l.dataset.sai, sistema: sis, contado: i === '' ? null : num(i) }; }) }; },
  caixaConta() {
    const r = this.caixaLer(); let tot = 0, falta = 0;
    r.linhas.forEach(l => { $('[data-sis]', l.el).textContent = brl(l.sistema); const d = $('[data-dif]', l.el); if (l.contado == null) { d.textContent = '—'; d.className = ''; falta++; } else { const v = finR(l.contado - l.sistema); tot += v; d.textContent = Math.abs(v) < .005 ? 'Certo' : (v > 0 ? '+' : '') + brl(v); d.className = Math.abs(v) < .005 ? 'ok-t' : v > 0 ? 'warn-t' : 'err-t'; } });
    $('#finCxT').textContent = falta ? `Falta contar ${falta} forma(s)` : Math.abs(tot) < .005 ? 'Caixa certinho' : tot > 0 ? 'Sobrou' : 'Faltou'; $('#finCxD').textContent = falta ? '' : brl(Math.abs(tot));
  },
  fluxo() {
    const f = Fin.fluxo(90), s = S().finSaldo, W = 720, H = 210, P = 12, mx = Math.max(0, ...f.dia.map(d => d.saldo)), mn = Math.min(0, ...f.dia.map(d => d.saldo)), rg = mx - mn || 1, X = i => P + i / 90 * (W - P * 2), Y = v => P + (mx - v) / rg * (H - P * 2 - 16);
    const pts = f.dia.map((d, i) => `${X(i).toFixed(1)},${Y(d.saldo).toFixed(1)}`).join(' '), im = f.dia.indexOf(f.min), atr = DB.all('transactions').filter(x => x.tipo === 'receita' && !x.pagoEm && x.vencimento < todayISO());
    return `${s ? '' : `<div class="alert info">${icon('wallet')}<div><b>Quanto tem na conta hoje?</b> Informe o saldo para a previsão começar do valor certo. <button class="btn" style="margin-top:8px" onclick="App.finSaldo()">Informar saldo</button></div></div>`}
    <div class="grid g3 mb"><div class="card kpi p"><span class="lbl">Saldo estimado hoje</span><span class="val">${s ? brl(f.ini) : '—'}</span><span class="sub">${s ? `<button class="fin-link" onclick="App.finSaldo()">${icon('edit', 14)} Acertar com o banco</button>` : 'não informado'}</span></div>${this.kpi(f.min.saldo < 0 ? 'err' : 'ok', 'Ponto mais baixo', brl(f.min.saldo), `em ${fmtDate(f.min.d)}`)}${this.kpi(f.fim < 0 ? 'err' : '', 'Em 90 dias', brl(f.fim), fmtDate(f.dia[90].d))}</div>
    ${f.min.saldo < 0 && s ? `<div class="alert err">${icon('alert')}<div><b>Atenção:</b> do jeito que está, a conta fica negativa por volta de ${fmtDate(f.dia.find(d => d.saldo < 0).d)}. Vale adiar uma despesa ou cobrar os atrasados.</div></div>` : ''}
    <div class="card mb"><h3>${icon('chart')} Saldo previsto dia a dia</h3><svg class="fin-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Saldo previsto nos próximos 90 dias"><polygon points="${X(0)},${Y(0)} ${pts} ${X(90)},${Y(0)}" class="area"/><line x1="${P}" x2="${W - P}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/><polyline points="${pts}" class="lin"/><circle cx="${X(im)}" cy="${Y(f.min.saldo)}" r="6" class="min ${f.min.saldo < 0 ? 'neg' : ''}"/>${[0, 30, 60, 90].map(i => `<text x="${X(i)}" y="${H - 2}" text-anchor="${i === 0 ? 'start' : i === 90 ? 'end' : 'middle'}">${i ? fmtDate(f.dia[i].d).slice(0, 5) : 'hoje'}</text>`).join('')}</svg></div>
    <div class="card mb"><h3>${icon('calendar')} Semana a semana</h3><div class="fin-sem fin-semh"><span>Semana</span><span>Entra</span><span>Sai</span><span>Saldo</span></div>${f.sem.map(w => `<div class="fin-sem"><span>${fmtDate(w.de).slice(0, 5)} a ${fmtDate(w.ate).slice(0, 5)}</span><span class="ok-t">${w.e ? brl(w.e) : '—'}</span><span class="err-t">${w.s ? brl(w.s) : '—'}</span><b class="${w.saldo < 0 ? 'err-t' : ''}">${brl(w.saldo)}</b></div>`).join('')}</div>
    <div class="muted small">Entram na conta: parcelas a vencer, cartão que ainda vai cair (sem a taxa), contas a pagar e despesas fixas. ${atr.length ? `<b>${brl(sum(atr, 'valor'))}</b> de pacientes em atraso ficaram de fora, por segurança. ` : ''}Consultas ainda não aprovadas não são contadas.</div>`;
  },
  resultado() {
    const ym = state.finMes, reg = state.finRegime || 'comp', r = Fin.dre(ym, reg), a = Fin.dre(addMonths(ym + '-01', -1).slice(0, 7), reg), pct = r.equilibrio ? Math.min(100, r.receita / r.equilibrio * 100) : 0;
    return `<div class="toolbar">${this.mes(ym)}<div class="seg"><button class="${reg === 'comp' ? 'on' : ''}" onclick="state.finRegime='comp';refresh()">O que foi vendido</button><button class="${reg === 'caixa' ? 'on' : ''}" onclick="state.finRegime='caixa';refresh()">O que caiu na conta</button></div><div class="grow"></div><button class="btn" onclick="App.finDrePrint()">${icon('print', 18)} Imprimir</button></div>
    <p class="muted small" style="margin:0 0 14px">${reg === 'comp' ? 'Conta a venda e a despesa no mês em que aconteceram, mesmo que o pagamento venha depois (regime de competência).' : 'Conta só o dinheiro que entrou ou saiu de verdade no mês, com o cartão na data em que cai (regime de caixa).'}</p>
    <div class="grid g3 mb">${this.kpi(r.resultado >= 0 ? 'ok' : 'err', 'Resultado da clínica', brl(r.resultado), r.margem == null ? '' : `margem de ${numBR(Math.round(r.margem * 1000) / 10)}%`)}${this.kpi('', 'Minha retirada', brl(r.pessoal), 'pró-labore e gastos pessoais')}${this.kpi(r.sobra >= 0 ? 'p' : 'err', 'Sobrou no fim', brl(r.sobra), 'depois da retirada e dos investimentos')}</div>
    <div class="grid g-main"><div class="card"><h3>${icon('star')} Conta do mês</h3>${this.dreLinhas(r, a)}</div>
    <div class="grid" style="align-content:start"><div class="card"><h3>${icon('chart')} Ponto de equilíbrio</h3>${r.equilibrio == null ? `<div class="muted small">${r.receita > 0 ? 'Neste mês, taxas e materiais consumiram toda a receita. Revise os preços ou os custos.' : 'Precisa de alguma receita no mês para calcular.'}</div>` : `<div class="fin-eq">${brl(r.equilibrio)}</div><div class="small muted">é o que a clínica precisa faturar no mês para pagar as despesas fixas.</div><div class="track fin-eqt"><div class="fill" style="width:${pct}%"></div></div><div class="small">${r.receita >= r.equilibrio ? `<b class="ok-t">Passou em ${brl(r.receita - r.equilibrio)}.</b>` : `<b class="warn-t">Faltam ${brl(r.equilibrio - r.receita)}.</b>`} De cada R$ 100,00, sobram ${brl(r.mc * 100)} para as fixas.</div>${r.pessoal ? `<div class="small mt">Para cobrir também a sua retirada: <b>${brl(r.equilibrioPes)}</b>.</div>` : ''}`}</div>
    <div class="card"><h3>${icon('user')} Clínica e pessoal separados</h3><div class="small muted">Gasto seu pago com o dinheiro da clínica entra como retirada, e não como custo do consultório. Assim o resultado mostra se a clínica dá lucro.</div><button class="btn mt" onclick="App.finRetirada()">${icon('plus', 16)} Registrar retirada</button></div></div></div>`;
  },
  dreLinhas(r, a) {
    const c = k => Object.entries(r.cats[k] || {}).sort((x, y) => y[1] - x[1]).map(([n, v]) => `<div class="fin-dre sub"><span>${esc(n)}</span><span>${brl(v)}</span><span></span></div>`).join(''), L = (n, v, w, cls = '', s = '') => `<div class="fin-dre ${cls}"><span>${s}${n}</span><b>${brl(v)}</b><span class="muted">${w == null ? '' : brl(w)}</span></div>`;
    return `<div class="fin-dre cab"><span></span><span>Este mês</span><span>Mês anterior</span></div>${L('Receita', r.bruto, a.bruto)}${r.devolucao || a.devolucao ? L('Devoluções a pacientes', r.devolucao, a.devolucao, '', '− ') : ''}${L('Taxas de cartão', r.taxas, a.taxas, '', '− ')}${L('Material e custos que variam', r.variavel, a.variavel, '', '− ')}${c('variavel')}${L('Sobra para pagar as fixas', r.contrib, a.contrib, 'tot')}${L('Despesas fixas', r.fixa, a.fixa, '', '− ')}${c('fixa')}${L('Resultado da clínica', r.resultado, a.resultado, 'tot forte')}${L('Equipamentos e investimentos', r.invest, a.invest, '', '− ')}${L('Minha retirada', r.pessoal, a.pessoal, '', '− ')}${L('Sobrou no fim', r.sobra, a.sobra, 'tot')}`;
  },
  ajustes() {
    const s = S(), d = FinPix.dados(), cod = FinPix.codigo(0);
    return `<div class="grid g2" style="align-items:start"><div class="card" id="finPixCfg"><h3>${icon('finQr')} Meu Pix</h3><div class="form">
      ${F.select('Tipo da chave', 'pixTipo', [['', 'Descobrir sozinho'], ['cpf', 'CPF'], ['cnpj', 'CNPJ'], ['telefone', 'Celular'], ['email', 'E-mail'], ['aleatoria', 'Chave aleatória']], s.pixTipo || '')}${F.input('Chave Pix', 'pixChave', s.pixChave || s.clinica.pix || '', { ph: 'CPF, CNPJ, celular, e-mail ou aleatória', attrs: 'autocapitalize="off" autocomplete="off"' })}
      ${F.input('Nome de quem recebe', 'pixNome', s.pixNome || d.nome, { col: 'c6', attrs: 'maxlength="25"' })}${F.input('Cidade', 'pixCidade', s.pixCidade || d.cidade, { col: 'c6', attrs: 'maxlength="15"' })}</div>
      ${cod ? `<div class="alert ok mt">${icon('check')}<div>Pix pronto. Faça um teste: leia o código com o app do seu banco e confira se aparece o seu nome.</div></div>` : ''}
      <div class="btns mt" style="justify-content:flex-end">${cod ? `<button class="btn" onclick="App.finPix()">${icon('finQr', 18)} Ver QR Code</button>` : ''}<button class="btn primary" onclick="App.finPixSalvar()">Salvar Pix</button></div></div>
    <div class="card" id="finTx"><h3>${icon('wallet')} Taxas e prazos</h3><p class="muted small" style="margin-top:0">Copie da tabela da sua maquininha. Os valores iniciais são só exemplo. O paciente nunca vê isso.</p>
      ${s.formas.map((f, i) => { const c = Fin.cfg(f.nome), cr = Fin.credito(f.nome); return `<div class="fin-tx" data-i="${i}"><b>${esc(f.nome)}</b><label class="fld"><span>Taxa %</span><input data-k="taxa" type="number" step="0.01" min="0" max="100" inputmode="decimal" value="${f.taxa || 0}"></label><label class="fld"><span>Cai em (dias)</span><input data-k="prazo" type="number" min="0" max="365" inputmode="numeric" value="${c.prazo}"></label>${cr ? `<label class="fld fin-txl"><span>Venda parcelada</span><select data-k="modo"><option value="mes" ${c.modo === 'mes' ? 'selected' : ''}>Cai uma parcela por vez</option><option value="unico" ${c.modo === 'unico' ? 'selected' : ''}>Cai tudo de uma vez (antecipado)</option></select></label>${[[2, 6], [7, 12], [13, 18]].map(([de, ate]) => `<label class="fld"><span>${de} a ${ate}x, taxa %</span><input data-fx="${de}-${ate}" type="number" step="0.01" min="0" max="100" inputmode="decimal" placeholder="${Fin.taxa(f.nome, 60)}" value="${c.faixas.find(z => z.de === de)?.taxa ?? ''}"></label>`).join('')}` : ''}</div>`; }).join('')}
      <div class="btns mt" style="justify-content:flex-end"><button class="btn primary" onclick="App.finTaxasSalvar()">Salvar taxas</button></div></div>
    <div class="card" id="finCat"><h3>${icon('layers')} Como cada despesa entra no resultado</h3>${Fin.cats('despesa').map(c => `<label class="fin-cat"><span>${esc(c)}</span><select data-cat="${esc(c)}" onchange="App.finCatSalvar(this)">${FIN_TIPOS.map(([v, l]) => `<option value="${v}" ${Fin.tipoCat(c) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}<div class="muted tiny mt">Para criar ou renomear categorias e formas de pagamento, vá em Configurações.</div></div></div>`;
  },
};
Pages.financeiro = {
  title: () => 'Financeiro',
  render(aba = '') {
    if (!FIN_ABAS.some(a => a[0] === aba)) aba = '';
    return `<nav class="tabs fin-abas">${FIN_ABAS.map(([k, l, ic]) => `<a href="#/financeiro${k ? '/' + k : ''}" class="${k === aba ? 'on' : ''}">${icon(ic, 17)} ${l}</a>`).join('')}</nav>${FinTela[aba || 'lancamentos']()}`;
  },
  after(aba = '') {
    const n = $('.fin-abas'), on = n && $('.on', n); if (on) n.scrollLeft = on.offsetLeft - n.clientWidth / 2 + on.clientWidth / 2;
    if (aba === 'caixa') FinTela.caixaConta();
    if (Fin.garantirFixas()) refresh();
  },
  tx: f => Fin.taxa(f),
};
setTimeout(() => { if (DB.db && S()) Fin.garantirFixas(); }, 9000);

/* ======================= Lançamentos ======================= */
App.editTrans = (id, pre = {}) => {
  const x = id ? clone(DB.get('transactions', id)) : { tipo: 'receita', vencimento: todayISO(), pagoEm: todayISO(), forma: 'Pix', categoria: '', ...pre };
  const rec = x.tipo === 'receita', devs = id && rec ? Fin.devolucoes(id) : [], formas = [...new Set([...S().formas.map(f => f.nome), x.forma].filter(Boolean))], cats = t => [...new Set([...Fin.cats(t), ...(t === x.tipo && x.categoria ? [x.categoria] : [])])];
  const abrirDepois = fn => () => { setTimeout(fn, 0); };
  const m = UI.modal({ title: id ? (rec ? 'Receita' : 'Despesa') : rec ? 'Nova receita' : 'Nova despesa',
    body: `${id && x.pagoEm ? `<div class="alert ok">${icon('check')}<div><b>${rec ? 'Recebido' : 'Pago'} em ${fmtDate(x.pagoEm)}</b>${rec && Fin.valorTaxa(x) ? `<br>Taxa ${brl(Fin.valorTaxa(x))} · líquido ${brl(Fin.liquido(x))} · cai ${Fin.recebiveis(x).map(r => fmtDate(r.data)).slice(0, 3).join(', ')}${(x.cartaoParcelas || 1) > 3 ? '…' : ''}` : ''}${x.juros || x.multa ? `<br>Inclui ${brl((x.juros || 0) + (x.multa || 0))} de juros e multa` : ''}${devs.length ? `<br>Devolvido ao paciente: ${brl(sum(devs, 'valor'))}` : ''}</div></div>` : ''}<div class="form">${F.select('Tipo', 'tipo', [['receita', 'Receita (entrada)'], ['despesa', 'Despesa (saída)']], x.tipo, { col: 'c6' })}${F.select('Categoria', 'categoria', cats(x.tipo), x.categoria, { col: 'c6' })}
      ${F.input('Descrição *', 'descricao', x.descricao, { ph: rec ? 'Ex.: Toxina botulínica' : 'Ex.: Aluguel' })}
      ${F.money('Valor total (R$) *', 'valor', x.valor ?? '', { col: 'c6' })}${F.select('Forma de pagamento', 'forma', formas, x.forma, { col: 'c6' })}
      ${F.input('Vencimento', 'vencimento', x.vencimento, { type: 'date', col: 'c6' })}${id ? (x.pagoEm ? F.input('Data do pagamento', 'pagoEm', x.pagoEm, { type: 'date', col: 'c6' }) : '') : `<div class="c6 fld"><span>Já foi pago?</span><div style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="_pago" aria-label="Já foi pago" ${x.pagoEm ? 'checked' : ''} style="width:28px;height:28px"><input type="date" name="pagoEm" aria-label="Data do pagamento" value="${x.pagoEm || todayISO()}" style="flex:1"></div></div>`}
      ${patientSelect('pacienteId', x.pacienteId)}
      ${id ? '' : `<div class="fin-fixa">${F.check('Despesa fixa: repetir todo mês até eu parar', '_fixa', false)}</div>`}
      <details class="fin-mais"><summary>Mais opções</summary><div class="form">${id ? '' : `${F.input('Parcelar em (vezes)', '_parc', 1, { type: 'number', col: 'c6', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.input('Repetir por (meses)', '_rep', 1, { type: 'number', col: 'c6', attrs: 'min="1" max="36" inputmode="numeric"' })}<div class="muted tiny">Parcelar divide o valor. Repetir cria o mesmo valor em cada mês. No cartão de crédito já pago, o parcelamento fica com a operadora e o paciente aparece como quitado.</div>`}${F.input('Mês a que pertence (para o Resultado)', 'competencia', x.competencia || '', { type: 'date' })}</div></details>
      ${x.parcela ? `<div class="muted small">Parcela ${esc(x.parcela)}</div>` : ''}
      ${F.textarea('Observações', 'obs', x.obs, { rows: 2 })}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => {
      const grp = x.grupo ? DB.all('transactions').filter(t => t.grupo === x.grupo && !t.pagoEm && t.id !== x.id) : []; if (!(await UI.confirm(x.pagoEm ? 'Este lançamento já foi pago. Excluir apaga o registro do caixa. Se o pagamento foi devolvido, prefira "Devolver". Excluir mesmo assim?' : 'Excluir este lançamento?', { danger: true, ok: 'Excluir' }))) return false;
      Fin.excluir(id); if (grp.length && await UI.confirm(`Excluir também as outras ${grp.length} parcela(s) em aberto deste parcelamento?`, { danger: true, ok: 'Excluir parcelas' })) grp.forEach(t => Fin.excluir(t.id)); refresh();
    } }, ...(x.pagoEm ? [{ icon: 'finUndo', label: 'Desfazer', cls: 'ghost', onClick: async () => { if (devs.length) { UI.toast('Já houve devolução: exclua a devolução antes', 'err'); return false; } if (!(await UI.confirm(`Marcar como não ${rec ? 'recebido' : 'pago'}? Use quando a baixa foi feita por engano.`, { ok: 'Desfazer' }))) return false; Fin.desfazer(id); UI.toast('Voltou para em aberto'); refresh(); } }, ...(rec && sum(devs, 'valor') < x.valor ? [{ icon: 'down', label: 'Devolver', cls: 'ghost', onClick: abrirDepois(() => App.finDevolver(id)) }] : [])] : [])] : [],
    actions: [...(id && rec && !x.pagoEm ? [...(x.pacienteId ? [{ icon: 'wa', label: 'Cobrar', onClick: abrirDepois(() => App.finCobrar(id)) }] : []), { icon: 'finQr', label: 'Pix', onClick: abrirDepois(() => App.finPix(id)) }] : []), ...(id && rec && x.pagoEm ? [{ icon: 'print', label: 'Recibo', onClick: () => App.reciboTrans(id) }] : []), ...(id && !x.pagoEm ? [{ icon: 'check', label: rec ? 'Receber' : 'Pagar', cls: 'accent', onClick: abrirDepois(() => App.baixar(id)) }] : []), { label: 'Salvar', cls: 'primary', onClick: mm => {
      const f = F.read(mm); if (!f.descricao || !(f.valor > 0)) { UI.toast('Informe descrição e valor', 'err'); return false; } if (!f.vencimento) { UI.toast('Informe o vencimento', 'err'); return false; }
      const pago = f._pago, parc = finInt(f._parc, 1, 48), rep = finInt(f._rep, 1, 36), fixa = f._fixa && f.tipo === 'despesa'; ['_pago', '_parc', '_rep', '_fixa'].forEach(k => delete f[k]);
      f.valor = finR(f.valor); f.pacienteNome = f.pacienteId ? pacNome(f.pacienteId) : ''; if (!f.competencia) delete f.competencia;
      if (id) {
        const y = { ...DB.get('transactions', id), ...f }; if (y.pagoEm !== undefined && !y.pagoEm) y.pagoEm = x.pagoEm || null; if (!f.competencia) delete y.competencia;
        if (y.pagoEm && y.tipo === 'receita' && (y.forma !== x.forma || y.taxaPct == null)) { if (!Fin.credito(y.forma)) delete y.cartaoParcelas; y.taxaPct = Fin.taxa(y.forma, y.cartaoParcelas || 1); }
        DB.put('transactions', y);
      } else {
        f.pagoEm = pago ? f.pagoEm || todayISO() : null; const snap = z => { if (z.pagoEm && z.tipo === 'receita') z.taxaPct = Fin.taxa(z.forma); return z; };
        if (fixa) { const fx = { id: uid(), descricao: f.descricao, categoria: f.categoria, valor: f.valor, forma: f.forma, dia: +f.vencimento.slice(8), inicio: f.vencimento.slice(0, 7), ativo: true }; S().finFixas = [...Fin.fixas(), fx]; saveS(); DB.put('transactions', { ...Fin.fixaLanc(fx, fx.inicio), ...f }); Fin.garantirFixas(); }
        else if (parc > 1) Fin.lancarParcelas({ ...f, parcelas: parc, venc: pago && Fin.credito(f.forma) ? f.pagoEm : f.vencimento, pagoPrimeira: pago });
        else for (let i = 0; i < rep; i++) DB.put('transactions', snap({ ...f, vencimento: addMonths(f.vencimento, i), pagoEm: i === 0 ? f.pagoEm : null, descricao: f.descricao + (rep > 1 ? ` (${i + 1}/${rep})` : '') }));
      }
      UI.toast('Lançamento salvo'); refresh();
    } }] });
  const vis = () => { const d = $('[name=tipo]', m).value === 'despesa'; $('.fin-fixa', m)?.classList.toggle('hide', !d); };
  $('[name=tipo]', m).onchange = e => { $('[name=categoria]', m).innerHTML = cats(e.target.value).map(c => `<option>${esc(c)}</option>`).join(''); vis(); }; vis();
};
App.finRetirada = () => App.editTrans(null, { tipo: 'despesa', categoria: 'Retirada pessoal', descricao: 'Retirada para a minha conta pessoal' });
App.baixar = id => {
  const x = DB.get('transactions', id); if (!x || x.pagoEm) return UI.toast('Este lançamento já foi baixado', 'err'); const rec = x.tipo === 'receita'; let tocou = false;
  const m = UI.modal({ title: rec ? 'Receber pagamento' : 'Pagar conta', size: 'sm', body: `<div class="total-box mb"><span style="font-size:15px;min-width:0">${esc(rec && x.pacienteNome || x.descricao)}<span class="tiny" style="display:block;font-weight:500">vence em ${fmtDate(x.vencimento)}</span></span><span class="nowrap">${brl(x.valor)}</span></div><div class="form">
      ${F.input(rec ? 'Recebido em' : 'Pago em', 'pagoEm', todayISO(), { type: 'date', col: 'c6' })}${F.select('Forma', 'forma', [...new Set([...S().formas.map(f => f.nome), x.forma].filter(Boolean))], x.forma, { col: 'c6' })}<div class="fin-nx">${F.input('Vezes no cartão', 'cartaoParcelas', x.cartaoParcelas || 1, { type: 'number', attrs: 'min="1" max="24" inputmode="numeric"' })}</div>
      <details class="fin-mais"><summary>Juros, multa ou desconto</summary><div class="form">${F.money('Juros', 'juros', '', { col: 'c4' })}${F.money('Multa', 'multa', '', { col: 'c4' })}${F.money('Desconto', 'desconto', '', { col: 'c4' })}</div></details>
      ${F.money(rec ? 'Valor recebido agora' : 'Valor pago agora', 'recebido', x.valor)}
      <div class="fin-resto hide">${F.input('O que falta vence em', 'vencSaldo', x.vencimento > todayISO() ? x.vencimento : addMonths(todayISO(), 1), { type: 'date' })}</div><div class="small" data-info></div></div>`,
    actions: [{ label: 'Confirmar', cls: 'primary', icon: 'check', onClick: mm => {
      const f = F.read(mm); if (!f.pagoEm) { UI.toast('Informe a data', 'err'); return false; } if (!(f.recebido > 0)) { UI.toast('Informe o valor', 'err'); return false; }
      if (finCent(f.recebido) > devido(f)) { UI.toast('Valor maior que o devido. Some a diferença em juros ou multa.', 'err'); return false; }
      const y = Fin.baixar(id, { ...f, cartaoParcelas: finInt(f.cartaoParcelas, 1, 24) }); if (!y) { UI.toast('Este lançamento já foi baixado', 'err'); return; } refresh();
      if (rec) App.finRecebido(id); else UI.toast('Conta paga');
    } }] });
  const devido = f => finCent(x.valor) + finCent(f.juros) + finCent(f.multa) - finCent(f.desconto);
  const calc = () => { const f = F.read(m); if (!tocou) { f.recebido = Math.max(0, devido(f)) / 100; $('[name=recebido]', m).value = f.recebido.toFixed(2); } const falta = devido(f) - finCent(f.recebido), cr = rec && Fin.credito(f.forma), n = cr ? finInt(f.cartaoParcelas, 1, 24) : 1, z = { tipo: x.tipo, valor: +f.recebido || 0, forma: f.forma, pagoEm: f.pagoEm || todayISO(), cartaoParcelas: n }; $('.fin-nx', m).classList.toggle('hide', !cr); $('.fin-resto', m).classList.toggle('hide', falta <= 0);
    $('[data-info]', m).innerHTML = [falta > 0 ? `<span class="warn-t"><b>Falta ${brl(falta / 100)}</b>, que continua em aberto.</span>` : '', rec && Fin.valorTaxa(z) ? `<span class="muted">Líquido ${brl(Fin.liquido(z))} · ${n > 1 && Fin.cfg(f.forma).modo === 'mes' ? 'primeira parte cai' : 'cai'} em ${fmtDate(Fin.recebiveis(z)[0].data)}</span>` : ''].filter(Boolean).join('<br>'); };
  $$('input,select', m).forEach(i => i.addEventListener('input', () => { if (i.name === 'recebido') tocou = true; calc(); })); calc();
};
App.finRecebido = id => { const x = DB.get('transactions', id), p = x.pacienteId && pac(x.pacienteId); UI.modal({ title: 'Pagamento registrado', size: 'sm', body: `<div class="center" style="padding:6px 0"><div class="fin-okc">${icon('check', 34, 2.4)}</div><div style="font-size:24px;font-weight:700">${brl(x.valor)}</div><div class="muted">${esc(x.pacienteNome || x.descricao)} · ${esc(x.forma)}</div></div>`, actions: [...(p?.celular ? [{ icon: 'wa', label: 'Avisar', onClick: () => openWA(p.celular, `Olá, ${p.nome.split(' ')[0]}! Confirmo o recebimento de ${brl(x.valor)} (${x.forma}) em ${fmtDate(x.pagoEm)}, referente a ${x.descricao}. Obrigada!\n${S().clinica.nome}`) }] : []), { icon: 'print', label: 'Recibo', onClick: () => App.reciboTrans(id) }, { label: 'Pronto', cls: 'primary' }] }); };
App.finDevolver = id => {
  const x = DB.get('transactions', id), max = finR(x.valor - sum(Fin.devolucoes(id), 'valor'));
  UI.modal({ title: 'Devolver dinheiro ao paciente', size: 'sm', body: `<p class="muted small" style="margin-top:0">O recebimento continua no histórico e a devolução entra como saída na data escolhida.</p><div class="form">${F.money('Valor devolvido', 'valor', max)}${F.input('Data', 'data', todayISO(), { type: 'date', col: 'c6' })}${F.select('Forma', 'forma', S().formas.map(f => f.nome), x.forma, { col: 'c6' })}${F.input('Motivo', 'obs', '')}</div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Registrar devolução', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.data || !Fin.devolver(id, f)) { UI.toast(`O valor deve ser de até ${brl(max)}`, 'err'); return false; } UI.toast('Devolução registrada'); refresh(); } }] });
};
/* ---------- Pix e cobrança ---------- */
App.finPix = (id, valor0) => {
  if (!FinPix.codigo(0)) { UI.modal({ title: 'Cadastre seu Pix', size: 'sm', body: '<p style="margin:0">Informe sua chave uma vez e o app gera o QR Code e o copia e cola de cada cobrança.</p>', actions: [{ label: 'Agora não', cls: 'ghost' }, { label: 'Cadastrar chave', cls: 'primary', onClick: () => { location.hash = '#/financeiro/ajustes'; } }] }); return; }
  const x = id ? DB.get('transactions', id) : null, tx = x ? x.id.replace(/[^A-Za-z0-9]/g, '').slice(-25) : '***'; let v = x ? x.valor : valor0 || 0, cod = '';
  const m = UI.modal({ title: 'Pagar com Pix', size: 'sm', body: `<div class="center">${x ? `<div class="muted">${esc(x.descricao)}</div>` : F.money('Valor (deixe vazio para o paciente digitar)', 'v', v || '')}<div class="fin-pv" data-v></div><div data-qr></div><div class="small muted">Abra o app do banco e aponte a câmera.<br>Recebedor: <b>${esc(FinPix.dados().nome)}</b></div></div>`,
    actions: [{ icon: 'copy', label: 'Copiar código', keep: true, onClick: () => finCopiar(cod, 'Pix copia e cola copiado') }, ...(x ? [{ icon: 'check', label: 'Já recebi', cls: 'primary', onClick: () => { setTimeout(() => App.baixar(id), 0); } }] : [])] });
  const des = () => { cod = FinPix.codigo(v, tx); $('[data-v]', m).textContent = v ? brl(v) : ''; $('[data-qr]', m).innerHTML = FinQR.svg(cod); m.dataset.pix = cod; }; des(); const i = $('[name=v]', m); if (i) i.oninput = () => { v = num(i.value); des(); };
};
Fin.textoCobranca = (xs, comPix) => {
  const p = pac(xs[0].pacienteId), tot = finR(sum(xs, 'valor')); let t = xs.length === 1 ? fillTpl(S().msgs.cobranca, msgVars(p, { valor: brl(tot), vencimento: fmtDate(xs[0].vencimento), descricao: xs[0].descricao })) : `Olá, ${(p?.nome || '').split(' ')[0]}! Tudo bem? Aqui é da ${S().clinica.nome}. Passando para lembrar destas parcelas em aberto:\n\n${xs.map(x => `• ${fmtDate(x.vencimento)}: ${brl(x.valor)} (${x.descricao})`).join('\n')}\n\nTotal: ${brl(tot)}. Se já pagou, por favor desconsidere. Se precisar combinar outra data, é só me responder. Obrigada!`;
  const c = comPix && FinPix.codigo(tot); return c ? `${t}\n\nPara pagar por Pix, copie o código abaixo e cole no app do seu banco:\n\n${c}` : t;
};
App.finCobrar = id => {
  const x = DB.get('transactions', id), p = pac(x.pacienteId), t = todayISO(), outras = DB.all('transactions').filter(z => z.id !== id && z.pacienteId === x.pacienteId && z.tipo === 'receita' && !z.pagoEm && z.vencimento <= t).sort((a, b) => a.vencimento.localeCompare(b.vencimento)), temPix = !!FinPix.codigo(0);
  if (!p?.celular) return UI.toast('Paciente sem celular cadastrado', 'err');
  const sel = m => ($('[name=todas]', m)?.checked ? [...outras, x].sort((a, b) => a.vencimento.localeCompare(b.vencimento)) : [x]);
  const m = UI.modal({ title: 'Cobrar por WhatsApp', body: `<div class="form">${outras.length ? F.check(`Juntar as outras ${outras.length} parcela(s) vencidas (${brl(sum(outras, 'valor'))})`, 'todas', true) : ''}${temPix ? F.check('Mandar o Pix copia e cola junto', 'pix', true) : `<div class="muted small">Dica: cadastre sua chave em Taxas e Pix para mandar o código junto.</div>`}${F.textarea(`Mensagem para ${esc(p.nome)}`, 'msg', '', { rows: 9 })}${x.cobradoEm ? `<div class="muted small">Última cobrança em ${fmtDate(x.cobradoEm)}.</div>` : ''}</div>`,
    actions: [{ label: 'Abrir WhatsApp', icon: 'wa', cls: 'wa', onClick: mm => { openWA(p.celular, $('[name=msg]', mm).value); sel(mm).forEach(z => { const a = DB.get('transactions', z.id); if (a) DB.put('transactions', { ...a, cobradoEm: t, cobrancas: (a.cobrancas || 0) + 1 }); }); refresh(); } }] });
  const up = () => { $('[name=msg]', m).value = Fin.textoCobranca(sel(m), $('[name=pix]', m)?.checked); }; $$('[type=checkbox]', m).forEach(c => c.onchange = up); up();
};
App.finPixSalvar = () => { const f = F.read($('#finPixCfg')), s = S(); if (f.pixChave && !FinPix.chave(f.pixChave, f.pixTipo)) return UI.toast(f.pixTipo ? 'Confira a chave Pix: ela não combina com o tipo' : 'Escolha o tipo da chave: CPF, celular…', 'err'); Object.assign(s, { pixTipo: f.pixTipo || (f.pixChave ? FinPix.tipo(f.pixChave) : ''), pixChave: f.pixChave, pixNome: f.pixNome, pixCidade: f.pixCidade }); saveS(); UI.toast('Pix salvo'); refresh(); };
App.finTaxasSalvar = () => { const s = S(), tx = { ...(s.taxasCartao || {}) }; $$('#finTx .fin-tx').forEach(l => { const f = s.formas[+l.dataset.i], g = k => $(`[data-k=${k}]`, l); f.taxa = Math.min(100, Math.max(0, num(g('taxa').value))); tx[f.nome] = { prazo: finInt(g('prazo').value, 0, 365), modo: g('modo')?.value || 'mes', faixas: $$('[data-fx]', l).filter(i => i.value !== '').map(i => { const [de, ate] = i.dataset.fx.split('-').map(Number); return { de, ate, taxa: num(i.value) }; }) }; }); s.taxasCartao = tx; saveS(); UI.toast('Taxas salvas'); refresh(); };
App.finCatSalvar = el => { const s = S(); s.finCatTipo = { ...(s.finCatTipo || {}), [el.dataset.cat]: el.value }; saveS(); UI.toast('Salvo'); };
App.finSaldo = () => { const s = S().finSaldo, h = Fin.saldoHoje(); UI.modal({ title: 'Quanto tem na conta hoje?', size: 'sm', body: `<p class="muted small" style="margin-top:0">Some o banco da clínica e o dinheiro da gaveta, no fim do dia. Daqui para frente o app calcula sozinho.</p><div class="form">${F.input('Saldo (R$)', 'valor', s ? h : '', { type: 'number', attrs: 'step="0.01" inputmode="decimal"' })}</div>`, actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const v = $('[name=valor]', m).value; if (v === '') { UI.toast('Informe o saldo', 'err'); return false; } S().finSaldo = { valor: finR(num(v)), data: todayISO() }; saveS(); refresh(); } }] }); };
App.finFixa = id => {
  const f = Fin.fixas().find(z => z.id === id) || { descricao: '', categoria: 'Aluguel / Condomínio', valor: '', dia: 5, forma: 'Pix', inicio: todayISO().slice(0, 7), ativo: true };
  const abertas = () => DB.all('transactions').filter(x => x.fixaId === id && !x.pagoEm && x.vencimento >= todayISO()), grava = g => { S().finFixas = id ? Fin.fixas().map(z => z.id === id ? g : z) : [...Fin.fixas(), g]; saveS(); };
  UI.modal({ title: id ? 'Despesa fixa' : 'Nova despesa fixa', body: `<div class="form">${F.input('Descrição', 'descricao', f.descricao, { ph: 'Ex.: Aluguel do consultório' })}${F.select('Categoria', 'categoria', [...new Set([...Fin.cats('despesa'), f.categoria])], f.categoria, { col: 'c6' })}${F.money('Valor por mês', 'valor', f.valor, { col: 'c6' })}${F.input('Vence todo dia', 'dia', f.dia, { type: 'number', col: 'c4', attrs: 'min="1" max="31" inputmode="numeric"' })}${F.select('Forma', 'forma', S().formas.map(z => z.nome), f.forma, { col: 'c4' })}${F.input('Último mês (opcional)', 'fim', f.fim || '', { type: 'month', col: 'c4' })}${F.check('Ativa', 'ativo', f.ativo !== false)}<div class="muted small">Dia 29, 30 ou 31: nos meses mais curtos, vence no último dia.${id ? ' Mudanças valem para as contas em aberto daqui para frente; as já pagas não mudam.' : ''}</div></div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Parar de repetir esta despesa? As contas em aberto daqui para frente também serão excluídas.', { danger: true, ok: 'Excluir' }))) return false; const l = abertas(); S().finFixas = Fin.fixas().filter(z => z.id !== id); saveS(); l.forEach(x => DB.del('transactions', x.id)); refresh(); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => {
      const g = { ...f, ...F.read(m) }; if (!g.descricao || !(g.valor > 0)) { UI.toast('Informe descrição e valor', 'err'); return false; } g.dia = finInt(g.dia, 1, 31); g.valor = finR(g.valor); if (!g.id) g.id = uid(); if (f.ativo === false && g.ativo) g.inicio = todayISO().slice(0, 7);
      grava(g); if (id) abertas().forEach(x => { const ym = x.id.slice(-7); if (!g.ativo || (g.fim && ym > g.fim)) DB.del('transactions', x.id); else DB.put('transactions', { ...x, descricao: g.descricao, categoria: g.categoria, valor: g.valor, forma: g.forma, vencimento: Fin.fixaData(g, ym), competencia: Fin.fixaData(g, ym) }); });
      Fin.garantirFixas(); UI.toast('Despesa fixa salva'); refresh();
    } }] });
};
/* ---------- Caixa ---------- */
App.finDiaCaixa = n => { state.finCaixaDia = addDays(state.finCaixaDia || todayISO(), n); state.finCaixaRefaz = ''; refresh(); };
App.finFecharCaixa = async d => {
  const r = FinTela.caixaLer(), b = $('#finCaixa'), falta = r.linhas.filter(l => l.contado == null); const f = F.read(b);
  if (falta.length) return UI.toast(`Falta contar: ${falta.map(l => l.forma).join(', ')} (use 0 se não houver)`, 'err'); const dif = finR(sum(r.linhas.map(l => l.contado - l.sistema)));
  if (Math.abs(dif) >= .005 && !f.obs && !(await UI.confirm(`O caixa ${dif > 0 ? 'sobrou' : 'faltou'} ${brl(Math.abs(dif))} e não há observação. Fechar assim mesmo?`, { ok: 'Fechar assim' }))) return;
  const a = DB.get('cashClosings', 'cx-' + d);
  DB.put('cashClosings', { ...(a || {}), id: 'cx-' + d, data: d, troco: r.troco, trocoProximo: f.trocoProximo === '' ? 0 : f.trocoProximo, linhas: r.linhas.map(({ el, ...l }) => ({ ...l, diferenca: finR(l.contado - l.sistema) })), diferenca: dif, obs: f.obs, fechadoEm: new Date().toISOString(), refeito: a ? (a.refeito || 0) + 1 : 0 });
  state.finCaixaRefaz = ''; UI.toast('Caixa fechado'); refresh();
};
App.finCaixaPrint = id => { const c = DB.get('cashClosings', id); printDoc('Fechamento de caixa', `<p><b>Data:</b> ${dataExtenso(c.data)} &nbsp; <b>Troco inicial:</b> ${brl(c.troco)}</p><table><tr><th>Forma</th><th>Entradas</th><th>Saídas</th><th>No sistema</th><th>Contado</th><th>Diferença</th></tr>${c.linhas.map(l => `<tr><td>${esc(l.forma)}</td><td>${brl(l.entradas)}</td><td>${brl(l.saidas)}</td><td>${brl(l.sistema)}</td><td>${brl(l.contado)}</td><td>${brl(l.diferenca)}</td></tr>`).join('')}<tr><th colspan="5">Diferença total</th><th>${brl(c.diferenca)}</th></tr></table><p><b>Troco para o próximo dia:</b> ${brl(c.trocoProximo)}</p>${c.obs ? `<p><b>Observação:</b> ${esc(c.obs)}</p>` : ''}<p style="font-size:10pt">Fechado em ${new Date(c.fechadoEm).toLocaleString('pt-BR')}.</p>`, { pacienteNome: null }); };
App.finDrePrint = () => { const reg = state.finRegime || 'comp', r = Fin.dre(state.finMes, reg), L = (n, v, b) => `<tr>${b ? `<th>${n}</th><th style="text-align:right">${brl(v)}</th>` : `<td>${n}</td><td style="text-align:right">${brl(v)}</td>`}</tr>`, C = k => Object.entries(r.cats[k] || {}).map(([n, v]) => L('&nbsp;&nbsp;&nbsp;' + esc(n), v)).join('');
  printDoc('Resultado de ' + finMesNome(state.finMes), `<p>${reg === 'comp' ? 'Regime de competência (data da venda ou da despesa).' : 'Regime de caixa (data em que o dinheiro entrou ou saiu).'}</p><table>${L('Receita', r.bruto, 1)}${r.devolucao ? L('(−) Devoluções', r.devolucao) : ''}${L('(−) Taxas de cartão', r.taxas)}${L('(−) Custos variáveis', r.variavel)}${C('variavel')}${L('Margem para as despesas fixas', r.contrib, 1)}${L('(−) Despesas fixas', r.fixa)}${C('fixa')}${L('Resultado da clínica', r.resultado, 1)}${L('(−) Equipamentos e investimentos', r.invest)}${L('(−) Retiradas e pró-labore', r.pessoal)}${L('Saldo final', r.sobra, 1)}</table><p>${r.margem == null ? '' : `Margem: ${numBR(Math.round(r.margem * 1000) / 10)}%. `}${r.equilibrio == null ? '' : `Ponto de equilíbrio: ${brl(r.equilibrio)}.`}</p><p style="font-size:9pt">Relatório gerencial. Não substitui a contabilidade.</p>`, { semAssinatura: true }); };
App.exportFin = () => {
  const v2 = v => (Number(v) || 0).toFixed(2).replace('.', ','), rows = [['Tipo', 'Descrição', 'Categoria', 'Paciente', 'Forma', 'Vencimento', 'Pago em', 'Valor', 'Parcela', 'Taxa', 'Líquido', 'Previsão de cair', 'Observações']], seg = s => /^[=+@\t-]/.test(s || '') ? "'" + s : s || '';
  [...DB.all('transactions')].sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || '')).forEach(x => rows.push([x.tipo, seg(x.descricao), x.categoria, seg(x.pacienteNome), x.forma, fmtDate(x.vencimento), fmtDate(x.pagoEm), v2(x.valor), x.parcela || (x.cartaoParcelas > 1 ? x.cartaoParcelas + 'x cartão' : ''), v2(Fin.valorTaxa(x)), v2(x.tipo === 'receita' ? Fin.liquido(x) : x.valor), x.tipo === 'receita' ? Fin.recebiveis(x).map(r => fmtDate(r.data)).join(' ') : '', seg(x.obs)]));
  downloadFile(`financeiro-${todayISO()}.csv`, toCSV(rows), 'text/csv');
};
function extenso(v) {
  const tot = finCent(v), int = Math.floor(tot / 100), cent = tot % 100;
  const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const tri = n => { if (!n) return ''; if (n === 100) return 'cem'; const c = Math.floor(n / 100), r = n % 100, p = []; if (c) p.push(C[c]); if (r) p.push(r < 20 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' e ' + U[r % 10] : '')); return p.join(' e '); };
  // o "e" entre as classes só entra antes da última, quando ela é menor que 100 ou centena redonda
  const g = [[Math.floor(int / 1e9), n => tri(n) + (n === 1 ? ' bilhão' : ' bilhões')], [Math.floor(int / 1e6) % 1000, n => tri(n) + (n === 1 ? ' milhão' : ' milhões')], [Math.floor(int / 1000) % 1000, n => n === 1 ? 'mil' : tri(n) + ' mil'], [int % 1000, tri]].filter(x => x[0]);
  let s = g.map(([n, f], i) => (i ? (i === g.length - 1 && (n < 100 || n % 100 === 0) ? ' e ' : ' ') : '') + f(n)).join('');
  if (int) s += int === 1 ? ' real' : int % 1e6 === 0 ? ' de reais' : ' reais';
  if (cent) s += (int ? ' e ' : '') + tri(cent) + (cent === 1 ? ' centavo' : ' centavos');
  return s || 'zero real';
}
App.reciboTrans = id => {
  const x = DB.get('transactions', id); const p = x.pacienteId ? pac(x.pacienteId) : null; const c = S().clinica;
  printDoc('Recibo', `<p style="text-align:right;font-size:18pt;margin:0 0 18px"><b style="border:1.5px solid #c9a06c;border-radius:8px;padding:6px 16px">${brl(x.valor)}</b></p><p style="line-height:1.9">Recebi de <b>${esc(p?.nome || x.pacienteNome || '____________________')}</b>${p?.cpf ? `, CPF ${esc(p.cpf)}` : ''}, a importância de <b>${brl(x.valor)}</b> (${extenso(x.valor)}), referente a <b>${esc(x.descricao)}</b>, paga em ${fmtDate(x.pagoEm)} por ${esc(x.forma || '—')}${x.cartaoParcelas > 1 ? ` em ${x.cartaoParcelas} vezes` : ''}.</p><p>Para clareza, firmo o presente recibo.</p><p>${esc((c.cidade || '').split('/')[0])}, ${dataExtenso(x.pagoEm || todayISO())}.</p>`, { pacienteNome: null });
};
App.recibo = pid => {
  const p = pac(pid); const tr = DB.all('transactions').filter(x => x.pacienteId === pid && x.tipo === 'receita').sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  printDoc('Extrato Financeiro do Paciente', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Emitido em:</b> ${fmtDate(todayISO())}</p><table><tr><th>Vencimento</th><th>Descrição</th><th>Valor</th><th>Situação</th></tr>${tr.map(x => `<tr><td>${fmtDate(x.vencimento)}</td><td>${esc(x.descricao)}</td><td>${brl(x.valor)}</td><td>${x.pagoEm ? 'Pago em ' + fmtDate(x.pagoEm) : 'Em aberto'}</td></tr>`).join('')}<tr><th colspan="2">Total pago</th><th colspan="2">${brl(sum(tr.filter(x => x.pagoEm), 'valor'))}</th></tr><tr><th colspan="2">Saldo em aberto</th><th colspan="2">${brl(sum(tr.filter(x => !x.pagoEm), 'valor'))}</th></tr></table>`, { pacienteNome: null });
};
DEMO_EXTRA.push((ps, t) => {
  Fin.lancarParcelas({ tipo: 'receita', descricao: 'Clareamento em consultório', categoria: 'Procedimentos', valor: 950, forma: 'Boleto', pacienteId: ps[4].id, parcelas: 3, venc: addMonths(addDays(t, -9), -1), pagoPrimeira: true });
  Fin.lancarParcelas({ tipo: 'receita', descricao: 'Lentes de contato dental (4 dentes)', categoria: 'Procedimentos', valor: 7200, forma: 'Cartão de crédito', pacienteId: ps[3].id, parcelas: 6, venc: addDays(t, -6), pagoPrimeira: true });
  [-2, -1].forEach(m => { const d = addMonths(t.slice(0, 8) + '10', m); DB.put('transactions', { tipo: 'despesa', descricao: 'Pró-labore', categoria: 'Pró-labore', valor: 4500, vencimento: d, pagoEm: d, forma: 'Transferência' }); });
});
