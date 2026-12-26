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
const finPl = (n, um, mais) => `${n} ${n === 1 ? um : mais || um + 's'}`;
const finInt = (v, min, max) => Math.min(max, Math.max(min, Math.round(+v) || min));
// campo de R$ em conta feita enquanto se digita: vazio ou inválido vale 0 (quem salva confere antes se há .din-ruim)
const finDin = v => dinheiro(v) || 0;
// porcentagem de 0 a 100 com vírgula ou ponto; NaN quando não dá para entender
const finPct = v => { const t = String(v ?? '').replace(/[%\s]/g, ''); if (!t) return 0; const n = /^\d*[.,]?\d*$/.test(t) ? parseFloat(t.replace(',', '.')) : NaN; return n <= 100 ? n : NaN; };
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
  valorTaxa(x) { return x.tipo !== 'receita' ? 0 : x.temEstorno && x.pagoEm ? this.estorno(x).taxa : finR(x.valor * this.taxaDe(x) / 100); },
  liquido(x) { return finR(x.valor - this.valorTaxa(x)); },
  // quando o dinheiro cai na conta (cartão pode cair em várias datas)
  recebiveis(x) { return x.temEstorno && x.pagoEm ? this.estorno(x).cai : this.repasses(x); },
  /* Venda no cartão estornada na maquininha: o valor sai do que ainda ia cair, em proporção. O que já tinha caído volta como saída de verdade.
     sai[id da devolução] = quanto saiu da conta de fato; tirou[id] = quanto deixou de cair */
  estorno(x) {
    const l = this.repasses({ ...x, temEstorno: undefined }).map(r => ({ ...r, b: finCent(r.bruto), t: finCent(r.taxa) })), sai = {}, tirou = {};
    this.devolucoes(x.id).filter(d => d.estorno).sort((a, b) => (a.pagoEm || '').localeCompare(b.pagoEm || '') || a.id.localeCompare(b.id)).forEach(d => {
      const f = l.filter(r => r.b > 0 && r.data > d.pagoEm), tot = f.reduce((s, r) => s + r.b, 0), v = finCent(d.valor), q = Math.min(v, tot); let resta = q;
      f.forEach((r, i) => { const c = i === f.length - 1 ? resta : Math.min(r.b, Math.round(r.b * q / tot)), b = r.b - c; r.t = Math.round(r.t * b / r.b); r.b = b; resta -= c; }); sai[d.id] = (v - q) / 100; tirou[d.id] = q / 100;
    });
    const cai = l.filter(r => r.b > 0).map(({ b, t, ...r }) => ({ ...r, bruto: b / 100, taxa: t / 100, liquido: (b - t) / 100 })); return { cai, sai, tirou, taxa: finR(sum(cai, 'taxa')) };
  },
  // quanto uma despesa tira da conta. Estorno na maquininha só tira o que já tinha caído
  saiu(d) { const x = d.estorno && d.devolucaoDe && DB.get('transactions', d.devolucaoDe); return x && x.temEstorno && x.pagoEm ? this.estorno(x).sai[d.id] ?? d.valor : d.valor; },
  repasses(x) {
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
  // resumo do que vai ser cobrado, para mostrar antes de confirmar (aprovar orçamento, finalizar atendimento). unica: cartão já passado vira uma venda só
  resumoCobranca(valor, n, forma, venc, unica = this.credito(forma)) { n = finInt(n, 1, 60); return unica ? `cartão em ${esc(this.resumoParcelas(valor, n))}. No financeiro fica uma única venda; a operadora faz o repasse.` : `${esc(this.resumoParcelas(valor, n))}${n > 1 && venc ? `, de ${fmtDate(venc)} a ${fmtDate(addMonths(venc, n - 1))}` : ''}.`; },
  lancarParcelas({ tipo, descricao, categoria, valor, forma, pacienteId = '', parcelas = 1, venc, pagoPrimeira = false, orcamentoId = '', agendamentoId = '', pacoteId = '', obs = '', idBase = '', competencia = '', abat = null }) {
    const hoje = todayISO(); venc = venc || hoje; parcelas = finInt(parcelas, 1, 60);
    competencia = competencia || (parcelas === 1 || venc < hoje ? venc : hoje);
    // cartão de crédito já passado: para o paciente está quitado; quem parcela o repasse é a operadora
    const noCartao = tipo === 'receita' && pagoPrimeira && this.credito(forma) ? parcelas : 0; if (noCartao) parcelas = 1;
    const vals = this.parcelar(valor, parcelas), grupo = parcelas > 1 ? idBase || uid() : '', out = [];
    vals.forEach((v, i) => {
      const id = idBase ? `${idBase}-${i + 1}` : undefined; if (id && DB.get('transactions', id)) return;
      const vc = addMonths(venc, i), x = { ...(id ? { id } : {}), tipo, descricao: descricao + (parcelas > 1 ? ` (${i + 1}/${parcelas})` : ''), categoria, valor: v, vencimento: vc, pagoEm: i === 0 && pagoPrimeira ? (vc > hoje ? hoje : vc) : null, forma, pacienteId, pacienteNome: pacienteId ? pacNome(pacienteId) : '', parcela: parcelas > 1 ? `${i + 1}/${parcelas}` : '', grupo, orcamentoId, agendamentoId, ...(pacoteId ? { pacoteId } : {}), ...(abat ? { abat } : {}), obs, competencia };
      if (noCartao > 1) x.cartaoParcelas = noCartao; if (x.pagoEm) x.baixadoPor = Perfil.autor(); if (x.pagoEm && tipo === 'receita') x.taxaPct = this.taxa(forma, x.cartaoParcelas || 1);
      out.push(this.anotaData(DB.put('transactions', this.carimba(x))));
    });
    return out;
  },

  /* ---------- datas: o que a recepção pode ---------- */
  // lançado num dia com a data de outro: guarda o dia do lançamento, para aparecer no caixa dele
  carimba(x) { if (x.pagoEm && x.pagoEm !== todayISO()) x.lancadoEm = todayISO(); else delete x.lancadoEm; return x; },
  anotaData(x) { if (x.lancadoEm && x.tipo === 'receita' && Perfil.recepcao()) this.registra('Recebimento com data de outro dia', x, x.valor, `${x.forma || 'sem forma'}, com data de ${fmtDate(x.pagoEm)}`); return x; },
  // recebimento com data antiga: a recepção só usa hoje ou ontem. Devolve true quando barrou
  dataAntiga(d, x, valor) { return !!d && d < addDays(todayISO(), -1) && this.soDona(`Você pode registrar o que foi recebido hoje ou ontem. Com a data de <b>${fmtDate(d)}</b>, só a dentista.`, `Registrar o recebimento de ${this.quem(x)}, ${brl(valor)}, com data de ${fmtDate(d)}?`, x.pacienteId); },
  // 1º vencimento: a recepção pode ir até um mês à frente, o mesmo teto do que falta numa baixa
  vencMax: () => addMonths(todayISO(), 1),
  vencLonge(d, campo) { const mx = this.vencMax(); if (!Perfil.recepcao() || !d || d <= mx) return false; UI.toast(`O 1º vencimento pode ser até ${fmtDate(mx)}. Depois disso, só a dentista.`, 'err'); campo?.focus(); return true; },
  // parcelas que a recepção pode fazer (Configurações, Equipe): é o que limita a última parcela. ja: o que já estava combinado. Cartão passado na maquininha não entra, porque quem parcela é a operadora
  parcMax() { const n = parseInt(Perfil.rec().parcelasMax, 10); return n >= 1 ? Math.min(n, 48) : 12; },
  parcJa(pag) { return pag && !this.credito(pag.forma) ? +pag.parcelas || 1 : 1; },
  parcLonge(n, campo, ja = 1) { if (!Perfil.recepcao() || !(n > Math.max(ja, this.parcMax()))) return false; UI.toast(`Você pode parcelar em até ${this.parcMax()} vezes. Acima disso, só a dentista.`, 'err'); campo?.focus(); return true; },
  // caixa já fechado: desfazer, devolver ou mudar um recebimento daquele dia é só com a dentista. Devolve true quando barrou
  caixaFechado: d => !!DB.get('cashClosings', 'cx-' + d),
  noFechado(d, oque, x) { return this.caixaFechado(d) && this.soDona(`O caixa de <b>${fmtDate(d)}</b> já foi fechado. ${oque} nesse dia é só com a dentista.`, `${oque} de ${this.quem(x)}, ${brl(x.valor)}, no caixa de ${fmtDate(d)}, que já foi fechado?`, x.pacienteId); },

  /* ---------- baixa, desfazer e devolução ---------- */
  // valor da cobrança antes de juros, multa e desconto da baixa: é o que se compara com o total do orçamento ou do pacote
  original: x => finR(x.valor - (x.juros || 0) - (x.multa || 0) + (x.desconto || 0)),
  // desconto que a recepção pode dar na baixa, em % da cobrança (parcial não renova o limite)
  descontoMax() { const v = Perfil.rec().descontoMax, n = v == null || v === '' ? 10 : finPct(v); return Number.isNaN(n) ? 10 : n; },
  // cabe no limite? tab e desc = preço de tabela e desconto de agora; tab0 e desc0 = os que já estavam gravados (o que já foi dado fica, mas não cresce)
  limiteDesc(tab, desc, tab0 = 0, desc0 = 0) { let max = finR(tab * this.descontoMax() / 100), folga = .005; const v = tab0 ? finR(Math.min(desc0, desc0 * tab / tab0)) : 0; if (v > max) { max = v; folga = .015; } return { max, passou: desc > max + folga }; },
  // abat = { tab, desc, por }: desconto dado ao finalizar o atendimento, em relação ao preço cadastrado
  abatTxt: x => x.abat?.desc > 0 ? `Desconto de ${brl(x.abat.desc)} no atendimento (o preço era ${brl(x.abat.tab)}), dado por ${esc(x.abat.por || '')}` : '',
  descontoBaixas: l => finR(sum(l.map(x => +x.desconto || 0))),
  // cobrança de orçamento ou pacote: o desconto de lá e o das outras baixas consomem o mesmo limite. Se ele foi excluído, não há como conferir: só a dentista
  descontoOrigem(x) {
    if (!x.orcamentoId && !x.pacoteId) return !x.abat ? Infinity : Math.max(0, finCent(x.abat.tab * this.descontoMax() / 100) - finCent(x.abat.desc) - finCent(this.descontoBaixas(DB.all('transactions').filter(y => y.abat && y.agendamentoId === x.agendamentoId)))) / 100;
    const z = x.orcamentoId ? DB.get('budgets', x.orcamentoId) : DB.get('packages', x.pacoteId); if (!z) return 0;
    const a = x.orcamentoId ? Orc.abaixo(z) : Pacotes.abaixo(z), l = x.orcamentoId ? Orc.parcelas(z.id) : Pacotes.cobrancas(z); return a.tab ? Math.max(0, finCent(a.tab * this.descontoMax() / 100) - Math.max(0, finCent(a.desc)) - finCent(this.descontoBaixas(l))) / 100 : Infinity;
  },
  descontoLivre(x) { let v = finCent(x.valor), d = 0; for (let p = x.saldoDe && DB.get('transactions', x.saldoDe), k = 0; p && k < 60; p = p.saldoDe && DB.get('transactions', p.saldoDe), k++) { v += finCent(this.original(p)); d += finCent(p.desconto); } return Math.min(this.descontoOrigem(x), Math.max(0, Math.floor(v * this.descontoMax() / 100 + 1e-6) - d) / 100); },
  baixar(id, { pagoEm, forma, recebido, juros = 0, multa = 0, desconto = 0, cartaoParcelas = 1, vencSaldo = '' }) {
    const x = DB.get('transactions', id); if (!x || x.pagoEm) return null;
    const devido = finCent(x.valor) + finCent(juros) + finCent(multa) - finCent(desconto), rec = finCent(recebido), resto = devido - rec;
    if (rec <= 0 || resto < 0) return null;
    let sid = x.id + '-s'; while (DB.get('transactions', sid)) sid += 's'; // um saldo antigo, já pago, nunca é sobrescrito
    if (resto > 0) DB.put('transactions', { ...clone(x), usos: undefined, id: sid, valor: resto / 100, vencimento: vencSaldo || x.vencimento, pagoEm: null, saldoDe: x.id, competencia: x.competencia || x.vencimento, descricao: x.descricao.replace(/ \(saldo\)$/, '') + ' (saldo)' });
    const y = { ...x, valor: rec / 100, pagoEm: pagoEm || todayISO(), forma, juros: finR(juros), multa: finR(multa), desconto: finR(desconto), baixadoPor: Perfil.autor(), ...(finCent(desconto) > 0 ? { descontoPor: Perfil.autor() } : {}) };
    if (x.tipo === 'receita') { if (this.credito(forma) && cartaoParcelas > 1) y.cartaoParcelas = cartaoParcelas; else delete y.cartaoParcelas; y.taxaPct = this.taxa(forma, y.cartaoParcelas || 1); }
    if (x.tipo === 'receita' && finCent(desconto) > 0) this.registra('Desconto no recebimento', x, desconto, `cobrança de ${brl(x.valor)}, recebeu ${brl(rec / 100)} em ${forma || 'forma não informada'}`);
    if (x.tipo === 'receita' && resto > 0 && vencSaldo > x.vencimento && Perfil.recepcao()) this.registra('Saldo adiado', x, resto / 100, `recebeu ${brl(rec / 100)} de ${brl(devido / 100)}. O que falta vencia em ${fmtDate(x.vencimento)} e agora vence em ${fmtDate(vencSaldo)}`);
    if (x.tipo === 'despesa' && !this.ehDevol(x)) this.registraSaida('Conta paga', x, rec / 100, `${forma || 'sem forma'}, de ${fmtDate(y.pagoEm)}`);
    return this.anotaData(DB.put('transactions', this.carimba(y)));
  },
  // o que falta desta dívida já ganhou prazo uma vez? Compara com o vencimento da primeira cobrança
  jaAdiado(x) { let p = x, k = 0; while (p?.saldoDe && k++ < 60) { const q = DB.get('transactions', p.saldoDe); if (!q) break; p = q; } return p !== x && x.vencimento > p.vencimento; },
  desfazer(id) {
    const x = DB.get('transactions', id); if (!x || !x.pagoEm || this.devolucoes(id).length) return null; this.tiraDevolAbertas(id);
    if (x.devolucaoDe) { DB.del('transactions', id); return x; } // a devolução não aconteceu: some, e o recebimento volta a valer inteiro
    let c = finCent(x.valor) - finCent(x.juros) - finCent(x.multa) + finCent(x.desconto); const s = this.saldoAberto(id);
    if (s) c += finCent(s.valor); if (c <= 0) { if (this.saldoPago(id)) return null; c = finCent(x.valor); } // pagou só juros e o saldo já foi quitado: desfaz primeiro o saldo, que guarda o resto da dívida
    if (s) DB.del('transactions', s.id);
    const y = { ...x, valor: c / 100, pagoEm: null }; ['juros', 'multa', 'desconto', 'taxaPct', 'cartaoParcelas', 'baixadoPor', 'descontoPor', 'lancadoEm', 'temEstorno'].forEach(k => delete y[k]);
    return DB.put('transactions', y);
  },
  saldoPago: id => DB.all('transactions').find(s => s.saldoDe === id && s.pagoEm),
  // desfazer agora deixaria um lançamento de R$ 0,00? Devolve o saldo já pago que precisa ser desfeito antes
  desfazAntes(id) { const x = DB.get('transactions', id), s = this.saldoAberto(id); return x?.pagoEm && finCent(this.original(x)) + finCent(s?.valor) <= 0 ? this.saldoPago(id) : null; },
  saldoAberto: id => DB.all('transactions').find(s => s.saldoDe === id && !s.pagoEm),
  // devolução sem pagoEm não aconteceu (versões antigas deixavam assim ao desfazer): não conta em lugar nenhum
  devolucoes: id => DB.all('transactions').filter(d => d.devolucaoDe === id && d.pagoEm),
  tiraDevolAbertas: id => DB.all('transactions').filter(d => d.devolucaoDe === id && !d.pagoEm).forEach(d => DB.del('transactions', d.id)),
  devolvido(xs) { const ids = new Set(xs.map(x => x.id)); return ids.size ? finR(sum(DB.all('transactions').filter(d => d.pagoEm && d.devolucaoDe && ids.has(d.devolucaoDe)), 'valor')) : 0; },
  // o que entrou de verdade: recebido menos o que voltou para o paciente
  recebido(xs) { const pg = xs.filter(x => x.tipo === 'receita' && x.pagoEm); return finR(sum(pg, 'valor') - this.devolvido(pg)); },
  // dinheiro que voltou para o paciente: sai do recebido no dia em que voltou e não conta como despesa
  ehDevol: x => x.tipo === 'despesa' && !!(x.devolucaoDe || Fin.tipoCat(x.categoria) === 'devolucao'),
  // o que entrou e saiu no período, pela data do pagamento. Início, Financeiro, Relatórios e metas usam esta mesma conta
  periodo(de, ate) {
    const l = DB.all('transactions').filter(x => x.pagoEm && x.pagoEm >= de && x.pagoEm <= ate), rec = l.filter(x => x.tipo === 'receita'), dev = l.filter(x => this.ehDevol(x)), desp = l.filter(x => x.tipo === 'despesa' && !this.ehDevol(x)), v = l => sum(l.map(x => finCent(x.valor))) / 100;
    const bruto = v(rec), devolvido = v(dev), recebido = finR(bruto - devolvido), taxas = finR(sum(rec.map(x => this.valorTaxa(x)))), despesas = v(desp); return { rec, dev, desp, bruto, devolvido, recebido, taxas, despesas, sobrou: finR(recebido - taxas - despesas) };
  },
  devolTxt: (v, f = brl) => v ? `já descontados ${f(v)} devolvidos` : '',
  // recebido por forma: a devolução sai da forma em que o paciente tinha pagado
  porForma({ rec, dev }) { const o = {}, p = (k, v) => { o[k || 'Outro'] = finR((o[k || 'Outro'] || 0) + v); }; rec.forEach(x => p(x.forma, +x.valor || 0)); dev.forEach(d => p(DB.get('transactions', d.devolucaoDe)?.forma || d.forma, -d.valor || 0)); Object.keys(o).forEach(k => o[k] || delete o[k]); return o; },
  // devoluções de um paciente, inclusive as lançadas à mão como despesa. recebidoPac é a conta que toda tela do paciente usa
  recebidoPac: pid => finR(sum(DB.all('transactions').filter(x => x.tipo === 'receita' && x.pagoEm && x.pacienteId === pid), 'valor') - sum(Fin.devolucoesPac(pid), 'valor')),
  devolucoesPac: pid => DB.all('transactions').filter(d => d.pagoEm && Fin.ehDevol(d) && ((d.devolucaoDe && DB.get('transactions', d.devolucaoDe)?.pacienteId) || d.pacienteId) === pid),
  // pagamento com data que ainda não chegou não é pagamento: vira conta em aberto para aquele dia
  dataFutura: (data, venc, rec) => UI.confirm(`O dia <b>${fmtDate(data)}</b> ainda não chegou, então não dá para marcar como ${rec ? 'recebido' : 'pago'}. Quer deixar em aberto, com vencimento em <b>${fmtDate(venc)}</b>?`, { title: 'Data no futuro', ok: 'Deixar em aberto', cancel: 'Corrigir a data' }),
  // estorno: devolvido na própria maquininha, então deixa de cair na conta
  devolver(id, { valor, data, forma, obs = '', estorno = false }) {
    const x = DB.get('transactions', id), ja = this.devolucoes(id); if (!x || !x.pagoEm || !data || data < x.pagoEm || data > todayISO() || finCent(valor) <= 0 || finCent(valor) + finCent(sum(ja, 'valor')) > finCent(x.valor)) return null;
    let n = 1; while (DB.get('transactions', `${id}-dev-${n}`)) n++; // excluir uma devolução não pode fazer a próxima cair em cima de outra
    if (estorno) { forma = x.forma; if (!x.temEstorno) DB.put('transactions', { ...x, temEstorno: true }); }
    return DB.put('transactions', this.carimba({ id: `${id}-dev-${n}`, ...(estorno ? { estorno: true } : {}), tipo: 'despesa', categoria: 'Devolução a paciente', descricao: 'Devolução: ' + x.descricao, valor: finR(valor), vencimento: data, pagoEm: data, competencia: data, forma, pacienteId: x.pacienteId || '', pacienteNome: x.pacienteNome || '', devolucaoDe: id, baixadoPor: Perfil.autor(), obs }));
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
    const x = DB.get('transactions', id); if (!x || this.devolucoes(id).length) return false; // a devolução ficaria sem origem
    if (x.fixaId) { const f = this.fixas().find(f => f.id === x.fixaId), ym = id.slice(-7); if (f && !(f.pular || []).includes(ym)) { f.pular = [...(f.pular || []), ym]; saveS(); } }
    this.tiraDevolAbertas(id); DB.del('transactions', id); return true;
  },

  /* Vai sumir a origem da cobrança (orçamento, pacote): pergunta o que fazer com o que está em aberto.
     Devolve 'excluir', 'manter' ou null (a pessoa desistiu). */
  perguntaAberto: (l, { title, msg, so, tudo, porque = '' }) => new Promise(res => {
    const fim = r => m => { m._onClose = null; res(r); }, rp = Perfil.recepcao(), tot = brl(sum(l, 'valor'));
    UI.modal({ title, size: 'sm', body: `<p style="margin-top:0">${msg}</p><p style="margin-bottom:0">Há <b>${l.length === 1 ? 'uma cobrança' : l.length + ' cobranças'} em aberto, ${tot}</b>. Se ${l.length === 1 ? 'ela ficar' : 'elas ficarem'}, o paciente continua devendo e aparece nos atrasados.</p>${rp ? `<p style="margin-bottom:0" data-dona><b>Só a dentista tira uma cobrança.</b> Você pode seguir, deixando a cobrança como está, e avisar a dentista.</p>` : ''}`, onClose: () => res(null),
      actions: [{ label: 'Voltar', cls: 'ghost' }, { label: so, onClick: fim('manter') }, rp ? { label: 'Manter e avisar a dentista', cls: 'primary', onClick: m => { Fin.tarefaDona(`Tirar a cobrança de ${Fin.quem(l[0])}, ${tot}?${porque ? ` Motivo: ${porque}` : ''}`, l[0].pacienteId); fim('manter')(m); } } : { label: tudo, cls: 'danger', onClick: fim('excluir') }] });
  }),
  // o dia do vencimento já passou neste mês: devolve o mês em que a despesa começa, ou null (desistiu)
  perguntaInicio: g => new Promise(res => {
    const ym = todayISO().slice(0, 7), px = addMonths(ym + '-01', 1).slice(0, 7), fim = r => m => { m._onClose = null; res(r); };
    UI.modal({ title: 'Quando começa?', size: 'sm', body: `<p style="margin:0">O vencimento deste mês, <b>${fmtDate(Fin.fixaData(g, ym))}</b>, já passou. Se começar agora, a conta já nasce vencida.</p>`, onClose: () => res(null),
      actions: [{ label: 'Voltar', cls: 'ghost' }, { label: 'Já neste mês', onClick: fim(ym) }, { label: `Em ${MESES[+px.slice(5) - 1].toLowerCase()}`, cls: 'primary', onClick: fim(px) }] });
  }),
  tiraAbertas(l, porque = '') { if (Perfil.recepcao()) return; l = l.map(x => DB.get('transactions', x.id)).filter(a => a && !a.pagoEm); l.forEach(a => this.excluir(a.id)); if (l.length) this.registra('Cobrança retirada', l[0], sum(l, 'valor'), porque); },

  /* ---------- só a dentista perdoa dívida ---------- */
  quem: x => (x.pacienteId && pac(x.pacienteId)?.nome) || x.pacienteNome || 'sem paciente',
  // histórico de atividades: aqui precisa dizer de quem e quanto
  registra(oque, x, valor, det = '') { const c = !x.id ? '' : x.itens ? 'budgets' : x.hora ? 'appointments' : x.sessoes && x.procId ? 'packages' : x.tipo ? 'transactions' : ''; return Ativ.registra(oque, `${this.quem(x)}: ${brl(valor)}${det ? `, ${det}` : ''}`, { valor: finR(valor), ...(c ? { ref: `${c}|${x.id}` } : {}) }); },
  // categoria e mês a que pertence mudam o Resultado sem mudar o caixa
  mudouLugar: (a, b) => { const mes = z => z ? fmtDate(z + '-01').slice(3) : 'mês do lançamento', c = z => (z.competencia || '').slice(0, 7); return [(a.categoria || '') !== (b.categoria || '') ? `categoria de ${a.categoria || 'sem categoria'} para ${b.categoria || 'sem categoria'}` : '', c(a) !== c(b) ? `mês a que pertence de ${mes(c(a))} para ${mes(c(b))}` : ''].filter(Boolean); },
  // despesa mexida pela recepção (só acontece com o financeiro completo ligado)
  registraSaida(oque, x, valor, det = '') { if (Perfil.recepcao()) Ativ.registra(oque, `${x.descricao || 'Despesa'}: ${brl(valor)}${det ? `, ${det}` : ''}${x.pagoEm && this.caixaFechado(x.pagoEm) ? `. O caixa de ${fmtDate(x.pagoEm)} já estava fechado` : ''}`, { valor: finR(valor), ...(x.id ? { ref: `transactions|${x.id}` } : {}) }); },
  tarefaDona(titulo, pacienteId = '') {
    const ja = DB.all('tasks').some(x => x.titulo === titulo && !Ini.tarefaFeita(x)); if (!ja) DB.put('tasks', { titulo, pacienteId: pacienteId || '', prazo: todayISO(), prioridade: 'alta', responsavel: '', repetir: '', obs: `Pedido de ${Perfil.autor()}`, criadoEm: new Date().toISOString() });
    UI.toast(ja ? 'Esta tarefa já está na lista da dentista' : 'Tarefa deixada para a dentista'); refresh();
  },
  // recepção tentando tirar ou adiar dívida: explica e oferece a tarefa. Devolve true quando barrou
  soDona(msg, tarefa, pid) {
    if (!Perfil.recepcao()) return false;
    UI.modal({ title: 'Só a dentista pode fazer isso', size: 'sm', body: `<p style="margin-top:0" data-dona>${msg}</p><p class="muted small" style="margin-bottom:0">Se for preciso, deixe uma tarefa para ela.</p>`, actions: [{ label: 'Entendi', cls: 'ghost' }, { label: 'Deixar tarefa', cls: 'primary', icon: 'tasks', onClick: () => this.tarefaDona(tarefa, pid) }] }); return true;
  },

  /* ---------- projeção ---------- */
  previstos() {
    const t = todayISO(), ev = [];
    DB.all('transactions').forEach(x => {
      if (x.tipo === 'receita') { const atraso = !x.pagoEm && x.vencimento < t; if (atraso) return; this.recebiveis(x).forEach(r => ev.push({ data: r.data, valor: r.liquido, x, aberto: !x.pagoEm, r })); }
      else if (x.tipo === 'despesa') { const v = this.saiu(x); if (v || !x.estorno) ev.push({ data: x.pagoEm || (x.vencimento < t ? t : x.vencimento), valor: -v, x, aberto: !x.pagoEm }); }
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
      if (this.ehDevol(x) && !x.pagoEm) return;
      if (x.tipo === 'receita') {
        if (regime === 'comp') { if (this.comp(x).startsWith(ym)) { r.bruto += finCent(x.valor); r.taxas += finCent(this.valorTaxa(x)); } }
        else if (x.pagoEm) this.recebiveis(x).forEach(p => { if (p.data.startsWith(ym)) { r.bruto += finCent(p.bruto); r.taxas += finCent(p.taxa); } });
      } else if (x.tipo === 'despesa' && (regime === 'comp' ? this.comp(x) : x.pagoEm || '').startsWith(ym)) {
        const k = this.ehDevol(x) ? 'devolucao' : this.tipoCat(x.categoria), v = finCent(regime === 'comp' ? x.valor : this.saiu(x)); r[k] += v; (r.cats[k] = r.cats[k] || {})[x.categoria || 'Outros'] = (r.cats[k][x.categoria || 'Outros'] || 0) + v;
      }
    });
    r.receita = r.bruto - r.devolucao; r.contrib = r.receita - r.taxas - r.variavel; r.resultado = r.contrib - r.fixa; r.sobra = r.resultado - r.invest - r.pessoal;
    ['bruto', 'taxas', 'devolucao', 'variavel', 'fixa', 'invest', 'pessoal', 'receita', 'contrib', 'resultado', 'sobra'].forEach(k => r[k] /= 100); Object.values(r.cats).forEach(o => Object.keys(o).forEach(k => o[k] /= 100));
    r.margem = r.receita > 0 ? r.resultado / r.receita : null; const mc = r.receita > 0 ? r.contrib / r.receita : null;
    r.mc = mc; r.equilibrio = mc > 0 ? Math.ceil(finCent(r.fixa) / mc - 1e-6) / 100 : null; r.equilibrioPes = mc > 0 ? Math.ceil(finCent(r.fixa + r.pessoal) / mc - 1e-6) / 100 : null;
    return r;
  },

  /* Por que o Resultado não bate com o "Faturamento" dos Relatórios e o "Sobrou" do Início: compara lançamento por lançamento.
     Lá: recebido no mês + parcelas que vencem no mês. Aqui: mês da venda (comp) ou dia em que caiu na conta (caixa).
     No mês atual, "Este mês" dos Relatórios e o Início param em hoje; o Resultado conta o mês inteiro. */
  comparar(ym, regime = 'comp', ate = ym === todayISO().slice(0, 7) ? todayISO() : ym + '-31') {
    const la_ = d => !!d && d.startsWith(ym) && d <= ate, r = { fat: 0, soAqui: 0, depois: 0, dDev: 0, recebidoLa: 0, abertoLa: 0, sobra: 0, dRec: 0, dTaxa: 0, dDesp: 0 };
    DB.all('transactions').forEach(x => {
      const v = finCent(x.valor), pg = la_(x.pagoEm);
      if (this.ehDevol(x)) {
        if (!x.pagoEm) return; const la = pg ? v : 0, a = (regime === 'comp' ? this.comp(x) : x.pagoEm || '').startsWith(ym) ? (regime === 'comp' ? v : finCent(this.saiu(x))) : 0; r.fat -= la; r.sobra -= la; r.dRec -= a - la;
        // estorno de venda do mesmo mês: o que deixou de cair não é "recebido que cai depois", é a própria devolução
        const o = regime !== 'comp' && x.estorno && pg && DB.get('transactions', x.devolucaoDe), q = o && la_(o.pagoEm) ? Math.min(finCent(this.estorno(o).tirou[x.id]), v) : 0; r.dDev += a - la + q; r.recebidoLa -= q; return;
      }
      if (x.tipo === 'despesa') { r.sobra -= pg ? v : 0; r.dDesp += ((regime === 'comp' ? this.comp(x) : x.pagoEm || '').startsWith(ym) ? v : 0) - (pg ? v : 0); return; }
      if (x.tipo !== 'receita') return;
      const t = finCent(this.valorTaxa(x)), dia = x.pagoEm || x.vencimento || '', la = la_(dia) ? v : 0; let a = 0, ta = 0;
      if (regime === 'comp') { if (this.comp(x).startsWith(ym)) { a = v; ta = t; } } else if (x.pagoEm) this.recebiveis(x).forEach(p => { if (p.data.startsWith(ym)) { a += finCent(p.bruto); ta += finCent(p.taxa); } });
      r.fat += la; if (a > la) r[dia.startsWith(ym) && dia > ate ? 'depois' : 'soAqui'] += a - la; else r[x.pagoEm ? 'recebidoLa' : 'abertoLa'] += la - a;
      r.sobra += pg ? v - t : 0; r.dRec += a - (pg ? v : 0); r.dTaxa += ta - (pg ? t : 0);
    });
    Object.keys(r).forEach(k => r[k] /= 100); return r;
  },

  /* ---------- caixa do dia ---------- */
  caixaDia(data, troco = 0) {
    const m = {}; const g = f => m[f || 'Outro'] = m[f || 'Outro'] || { forma: f || 'Outro', entradas: 0, saidas: 0, n: 0 }; g('Dinheiro');
    DB.all('transactions').filter(x => x.pagoEm === data).forEach(x => { const l = g(x.forma); l.n++; if (x.tipo === 'receita') l.entradas += finCent(x.valor); else l.saidas += finCent(x.valor); });
    return Object.values(m).map(l => { const din = l.forma === 'Dinheiro'; return { forma: l.forma, n: l.n, entradas: l.entradas / 100, saidas: l.saidas / 100, sistema: (l.entradas + (din ? finCent(troco) - l.saidas : 0)) / 100 }; }).filter(l => l.forma === 'Dinheiro' || l.entradas > 0 || l.saidas > 0);
  },

  // lançado neste dia com a data de outro: não entra na conta deste caixa, mas quem confere precisa ver
  lancadosEm: d => DB.all('transactions').filter(x => x.lancadoEm === d && x.pagoEm && x.pagoEm !== d),
  // o que mudou depois do fechamento, por forma, e os lançamentos do dia gravados depois dele
  caixaDif(c) {
    const a = this.caixaDia(c.data, c.troco), v = c.linhas || [], l = [], nomes = [...new Set([...v, ...a].map(x => x.forma))];
    nomes.forEach(f => { const x = v.find(z => z.forma === f) || { entradas: 0, saidas: 0, sistema: 0 }, y = a.find(z => z.forma === f) || { entradas: 0, saidas: 0, sistema: 0 }; if (x.entradas == null) { if (finCent(x.sistema) !== finCent(y.sistema)) l.push({ forma: f, oque: 'no sistema', de: x.sistema, para: y.sistema }); return; } [['entradas', 'entrou'], ['saidas', 'saiu']].forEach(([k, n]) => { if (finCent(x[k]) !== finCent(y[k])) l.push({ forma: f, oque: n, de: x[k] || 0, para: y[k] || 0 }); }); });
    return { l, xs: DB.all('transactions').filter(x => x.pagoEm === c.data && (x.atualizadoEm || '') > (c.fechadoEm || '')) };
  },
  // o movimento do dia mudou depois do fechamento? Compara o que entrou e o que saiu, porque só o dinheiro desconta saídas no total
  caixaMudou(c) { const k = l => JSON.stringify(l.filter(x => x.forma === 'Dinheiro' || x.entradas || x.saidas || x.sistema).map(x => [x.forma, finCent(x.sistema), finCent(x.entradas), finCent(x.saidas)]).sort((a, b) => a[0].localeCompare(b[0]))), v = c.linhas || [], tem = v.every(x => x.entradas != null), a = this.caixaDia(c.data, c.troco); return tem ? k(a) !== k(v) : k(a.map(x => ({ forma: x.forma, sistema: x.sistema }))) !== k(v.map(x => ({ forma: x.forma, sistema: x.sistema }))); },

  /* ---------- tabela (vira cartões em telas estreitas) ---------- */
  status(x) {
    const t = todayISO();
    if (x.pagoEm) { const dev = x.tipo === 'receita' ? sum(this.devolucoes(x.id), 'valor') : 0; return `<span class="pill ok">${x.tipo === 'receita' ? 'Recebido' : 'Pago'}</span>${dev ? ` <span class="pill warn">${dev >= x.valor ? 'Devolvido' : 'Devolvido em parte'}</span>` : ''}`; }
    if (x.vencimento < t) { const d = diffDays(x.vencimento, t); return `<span class="pill err">Venceu há ${d} dia${d > 1 ? 's' : ''}</span>`; }
    if (x.vencimento === t) return '<span class="pill warn">Vence hoje</span>'; return '<span class="pill">Em aberto</span>';
  },
  table(list, showP = true) {
    return `<table class="tbl fin-tbl ${showP ? '' : 'sem-pac'}"><thead><tr><th>Data</th><th>Descrição</th><th>Forma</th><th class="right">Valor</th><th>Situação</th><th></th></tr></thead><tbody>${list.map(x => {
      const rec = x.tipo === 'receita', nome = showP ? x.pacienteNome || (x.pacienteId ? pacNome(x.pacienteId) : '') : '', cai = rec && x.pagoEm && Perfil.pode('financeiro') && this.cfg(x.forma).prazo ? this.recebiveis(x) : null, prox = cai && cai.find(r => r.data > todayISO());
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
  botoes: () => `<button class="btn fin-desp" onclick="App.editTrans(null,{tipo:'despesa'})">${icon('down', 18)} Lançar despesa</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'receita'})">${icon('up', 18)} Lançar recebimento</button>`,
  // valor negativo: no mês, voltou mais do que entrou naquela forma
  barras(obj, tot, cor = '') { const e = Object.entries(obj).sort((a, b) => b[1] - a[1]); return e.map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)}</span><b>${brl(v)}</b></div><div class="track"><div class="fill" style="${cor ? `background:${cor};` : ''}width:${tot > 0 ? Math.min(100, Math.max(0, v / tot * 100)) : 0}%"></div></div></div>`).join(''); },

  lancamentos() {
    const ym = state.finMes, t = todayISO(), f = state.finFiltro, all = DB.all('transactions');
    const doMes = all.filter(x => (x.pagoEm || x.vencimento || '').startsWith(ym));
    const pd = Fin.periodo(ym + '-01', ym + '-31'), { rec, desp, taxas, recebido: R, despesas: D, sobrou: sobra } = pd;
    const aRec = all.filter(x => x.tipo === 'receita' && !x.pagoEm && x.vencimento?.startsWith(ym)), aPag = all.filter(x => x.tipo === 'despesa' && !x.pagoEm && x.vencimento?.startsWith(ym));
    const venc = all.filter(x => !x.pagoEm && x.vencimento < t), vr = venc.filter(x => x.tipo === 'receita'), vp = venc.filter(x => x.tipo === 'despesa');
    let list = f === 'vencidos' ? venc : f === 'abertos' ? all.filter(x => !x.pagoEm) : doMes; if (f === 'receitas') list = list.filter(x => x.tipo === 'receita'); if (f === 'despesas') list = list.filter(x => x.tipo === 'despesa');
    list = [...list].sort((a, b) => (f === 'vencidos' || f === 'abertos' ? 1 : -1) * (a.pagoEm || a.vencimento || '').localeCompare(b.pagoEm || b.vencimento || ''));
    const pf = Fin.porForma(pd), pc = {}; desp.forEach(x => pc[x.categoria || 'Outros'] = (pc[x.categoria || 'Outros'] || 0) + x.valor);
    return `<div class="toolbar">${this.mes(ym)}<div class="grow"></div><button class="btn icon" title="Baixar planilha" aria-label="Baixar planilha" onclick="App.exportFin()">${icon('download', 18)}</button>${this.botoes()}</div>
    ${venc.length ? `<div class="alert err fin-alerta">${icon('alert')}<div>${[vr.length ? `<a href="#/financeiro/receber"><b>${brl(sum(vr, 'valor'))}</b> de pacientes em atraso (${vr.length})</a>` : '', vp.length ? `<a href="#/financeiro/pagar"><b>${brl(sum(vp, 'valor'))}</b> em contas suas vencidas (${vp.length})</a>` : ''].filter(Boolean).join('<br>')}</div></div>` : ''}
    <div class="grid g4 mb">${this.kpi('ok', 'Recebido no mês', brl(R), [Fin.devolTxt(pd.devolvido), taxas ? `${brl(R - taxas)} depois das taxas` : ''].filter(Boolean).join('<br>'))}${this.kpi('err', 'Despesas pagas', brl(D), `Ainda a pagar no mês: ${brl(sum(aPag, 'valor'))}`)}${this.kpi(sobra >= 0 ? 'p' : 'err', 'Sobrou no mês', brl(sobra), 'já sem as taxas de cartão')}${this.kpi('warn', 'A receber no mês', brl(sum(aRec, 'valor')), finPl(aRec.length, 'parcela'))}</div>
    <div class="toolbar"><div class="seg fin-seg">${[['todos', 'Mês'], ['receitas', 'Receitas'], ['despesas', 'Despesas'], ['abertos', 'Em aberto'], ['vencidos', `Vencidos${venc.length ? ` (${venc.length})` : ''}`]].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="state.finFiltro='${k}';refresh()">${l}</button>`).join('')}</div></div>
    <div class="card fin-lista mb">${list.length ? Fin.table(state.finTudo ? list : list.slice(0, 30)) + (list.length > 30 && !state.finTudo ? `<button class="btn ghost" style="width:100%;min-height:48px" onclick="state.finTudo=1;refresh()">Mostrar todos (${list.length})</button>` : '') : empty(f === 'vencidos' ? 'Nada vencido. Tudo em dia.' : 'Nenhum lançamento aqui.', 'wallet')}</div>
    <div class="grid g2"><div class="card"><h3>${icon('money')} Recebido por forma de pagamento</h3>${Object.keys(pf).length ? this.barras(pf, R) : '<div class="muted small">Sem recebimentos no mês.</div>'}</div><div class="card"><h3>${icon('chart')} Despesas por categoria</h3>${desp.length ? this.barras(pc, D, 'var(--accent)') : '<div class="muted small">Sem despesas pagas no mês.</div>'}</div></div>`;
  },
  grupos(list, rec) {
    const t = todayISO(), s7 = addDays(t, 7), fm = addMonths(t.slice(0, 8) + '01', 1);
    return [['Vencidas', x => x.vencimento < t, 'err-t'], ['Hoje e próximos 7 dias', x => x.vencimento >= t && x.vencimento <= s7], ['Ainda este mês', x => x.vencimento > s7 && x.vencimento < fm], ['Depois', x => x.vencimento > s7 && x.vencimento >= fm]].map(([n, q, c]) => { const l = list.filter(q); return l.length ? `<div class="fin-gt ${c || ''}"><span>${n} · ${l.length}</span><b>${brl(sum(l, 'valor'))}</b></div><div class="card fin-lista mb">${Fin.table(l, rec)}</div>` : ''; }).join('') || `<div class="card mb">${empty(rec ? 'Nenhum paciente devendo. Tudo recebido.' : 'Nenhuma conta em aberto.', 'check')}</div>`;
  },
  receber() {
    const t = todayISO(), ab = DB.all('transactions').filter(x => x.tipo === 'receita' && !x.pagoEm).sort((a, b) => a.vencimento.localeCompare(b.vencimento)), vc = ab.filter(x => x.vencimento < t);
    const cart = DB.all('transactions').filter(x => x.tipo === 'receita' && x.pagoEm && Fin.cfg(x.forma).prazo).flatMap(x => Fin.recebiveis(x).filter(r => r.data > t).map(r => ({ ...r, x }))).sort((a, b) => a.data.localeCompare(b.data)); const dias = {}; cart.forEach(r => dias[r.data] = finR((dias[r.data] || 0) + r.liquido));
    return `<div class="toolbar"><div class="grow"></div><button class="btn" onclick="App.finPix()">${icon('finQr', 18)} Cobrar no Pix</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'receita',pagoEm:null})">${icon('plus', 18)} Lançar recebimento</button></div>
    <div class="grid g3 mb fin-k3">${this.kpi('err', 'Em atraso', brl(sum(vc, 'valor')), finPl(new Set(vc.map(x => x.pacienteId || x.id)).size, 'paciente'))}${this.kpi('warn', 'Total a receber de pacientes', brl(sum(ab, 'valor')), finPl(ab.length, 'parcela'))}${this.kpi('ok', 'Cartão que ainda vai cair', brl(sum(cart, 'liquido')), 'já sem a taxa da maquininha')}</div>
    ${this.grupos(ab, true)}
    ${cart.length ? `<div class="card"><h3>${icon('calendar')} Quando o cartão cai na conta</h3>${Object.entries(dias).slice(0, 12).map(([d, v]) => `<div class="fin-linha"><span>${fmtDiaSemana(d)}</span><b class="ok-t">${brl(v)}</b></div>`).join('')}${Object.keys(dias).length > 12 ? `<div class="muted small mt">e mais ${finPl(Object.keys(dias).length - 12, 'data')} depois.</div>` : ''}<div class="muted tiny mt">Previsão pelo prazo configurado em Taxas e Pix. Confira com o extrato da sua maquininha.</div></div>` : ''}`;
  },
  pagar() {
    const t = todayISO(), ab = DB.all('transactions').filter(x => x.tipo === 'despesa' && !x.pagoEm).sort((a, b) => a.vencimento.localeCompare(b.vencimento)), vc = ab.filter(x => x.vencimento < t), fx = Fin.fixas(), at = fx.filter(f => f.ativo !== false);
    return `<div class="toolbar"><div class="grow"></div><button class="btn" onclick="App.finRetirada()">${icon('user', 18)} Minha retirada</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'despesa',pagoEm:null})">${icon('plus', 18)} Lançar despesa</button></div>
    <div class="grid g3 mb fin-k3">${this.kpi('err', 'Vencidas', brl(sum(vc, 'valor')), finPl(vc.length, 'conta'))}${this.kpi('warn', 'Próximos 7 dias', brl(sum(ab.filter(x => x.vencimento >= t && x.vencimento <= addDays(t, 7)), 'valor')))}${this.kpi('', 'Despesas fixas por mês', brl(sum(at, 'valor')), finPl(at.length, 'cadastrada'))}</div>
    ${this.grupos(ab, false)}
    <div class="card"><h3><span class="grow">${icon('finRepete')} Despesas fixas</span><button class="btn" onclick="App.finFixa()">${icon('plus', 16)} Nova</button></h3>${fx.length ? fx.map(f => `<div class="li" onclick="App.finFixa('${f.id}')"><div class="grow"><div class="t">${esc(f.descricao)}</div><div class="s">Todo dia ${f.dia} · ${esc(f.categoria)}${f.fim ? ' · até ' + finMesNome(f.fim).toLowerCase() : ''}</div></div><b class="nowrap">${brl(f.valor)}</b>${f.ativo === false ? '<span class="pill">Pausada</span>' : ''}</div>`).join('') : '<div class="muted small">Aluguel, contador, internet: cadastre uma vez e a conta aparece sozinha todo mês.</div>'}</div>`;
  },
  caixa() {
    const d = state.finCaixaDia || todayISO(), fc = DB.get('cashClosings', 'cx-' + d), aberto = !fc || state.finCaixaRefaz === d, troco = fc ? fc.troco : (DB.all('cashClosings').filter(c => c.data < d).sort((a, b) => b.data.localeCompare(a.data))[0]?.trocoProximo ?? 0);
    const ls = Fin.caixaDia(d, troco), ult = [...DB.all('cashClosings')].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 15), agora = fc && Fin.caixaMudou(fc);
    const cont = l => fc?.linhas.find(z => z.forma === l.forma)?.contado ?? '';
    return `<div class="toolbar"><div class="fin-mes"><button class="btn icon" aria-label="Dia anterior" onclick="App.finDiaCaixa(-1)">${icon('left')}</button><input type="date" value="${d}" aria-label="Dia do caixa" onchange="state.finCaixaDia=this.value||todayISO();refresh()"><button class="btn icon" aria-label="Próximo dia" onclick="App.finDiaCaixa(1)">${icon('right')}</button></div><div class="grow"></div>${fc ? `<button class="btn" onclick="App.finCaixaPrint('${fc.id}')">${icon('print', 18)} Imprimir</button>` : ''}</div>
    ${fc && !aberto ? `<div class="alert ${agora ? 'warn' : 'ok'}">${icon(agora ? 'alert' : 'check')}<div>${agora ? `<b>O movimento deste dia mudou depois do fechamento.</b> Confira e feche de novo.${this.mudouHTML(fc)}` : `<b>Caixa fechado</b> em ${new Date(fc.fechadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${fc.fechadoPor ? ` por ${esc(fc.fechadoPor)}` : ''}.`}${this.antesHTML(fc)}</div></div>` : ''}
    <div class="card mb" id="finCaixa"><h3>${icon('money')} Caixa de ${fmtDiaSemana(d).toLowerCase()}</h3>
      <div class="form" style="margin-bottom:14px">${F.money('Troco que já estava na gaveta', 'troco', troco || '', { col: 'c6', attrs: `oninput="FinTela.caixaConta()" ${aberto ? '' : 'disabled'}` })}</div>
      <div class="fin-cx fin-cxh"><span>Forma</span><span>No sistema</span><span>Contado</span><span>Diferença</span></div>
      ${ls.map(l => `<div class="fin-cx" data-forma="${esc(l.forma)}" data-ent="${l.entradas}" data-sai="${l.saidas}"><div><b>${esc(l.forma)}</b><div class="tiny muted">${[l.entradas ? 'entrou ' + brl(l.entradas) : '', l.saidas ? 'saiu ' + brl(l.saidas) : ''].filter(Boolean).join(' · ') || 'sem movimento'}</div></div><div><small>No sistema</small><b data-sis></b></div><label><small>Contado</small><input ${F.din} aria-label="Contado em ${esc(l.forma)}" value="${dinTxt(cont(l))}" oninput="FinTela.caixaConta()" ${aberto ? '' : 'disabled'}></label><div><small>Diferença</small><b data-dif>—</b></div></div>`).join('')}
      <div class="total-box mt"><span id="finCxT">Diferença</span><span id="finCxD">—</span></div>
      <div class="form mt">${F.money('Troco que fica para o próximo dia', 'trocoProximo', fc?.trocoProximo ?? '', { col: 'c6', attrs: aberto ? '' : 'disabled' })}${F.textarea('Observação', 'obs', fc?.obs || '', { rows: 2, ph: 'Ex.: faltou lançar o táxi do protético', attrs: aberto ? '' : 'disabled' })}</div>
      <div class="muted tiny mt">Dinheiro: conte a gaveta inteira. Cartão: use o total do relatório da maquininha. Pix: some o que caiu no extrato.</div>
      <div class="btns mt" style="justify-content:flex-end">${aberto ? `<button class="btn primary" onclick="App.finFecharCaixa('${d}')">${icon('lock', 18)} Fechar caixa do dia</button>` : `<button class="btn" onclick="state.finCaixaRefaz='${d}';refresh()">${icon('edit', 18)} Corrigir fechamento</button>`}</div></div>
    ${(l => l.length ? `<div class="card mb" id="finFora"><h3>${icon('calendar')} Lançado ${d === todayISO() ? 'hoje' : 'neste dia'} com outra data</h3>${l.map(x => `<div class="li" onclick="App.editTrans('${x.id}')"><div class="grow" style="white-space:normal"><div class="t" style="white-space:normal">${esc(x.pacienteNome || x.descricao)}</div><div class="s" style="white-space:normal">${x.tipo === 'receita' ? 'Recebimento' : Fin.ehDevol(x) ? 'Devolução' : 'Despesa'} com data de <b>${fmtDate(x.pagoEm)}</b> · ${esc(x.forma || 'sem forma')}${x.baixadoPor ? ` · ${esc(x.baixadoPor)}` : ''}</div></div><b class="nowrap ${x.tipo === 'receita' ? 'ok-t' : 'err-t'}">${x.tipo === 'receita' ? '' : '- '}${brl(x.valor)}</b></div>`).join('')}<div class="muted small mt">Entra no caixa do dia escolhido, e não neste. Se o dinheiro passou pela gaveta ${d === todayISO() ? 'hoje' : 'neste dia'}, anote na observação.</div></div>` : '')(Fin.lancadosEm(d))}
    ${ult.length ? `<div class="card"><h3>${icon('history')} Últimos fechamentos</h3>${ult.map(c => `<div class="li" onclick="state.finCaixaDia='${c.data}';state.finCaixaRefaz='';refresh();scrollTo(0,0)" style="flex-wrap:wrap"><div class="grow" style="flex:1 1 200px"><div class="t">${fmtDiaSemana(c.data)}</div><div class="s" style="white-space:normal">${esc(c.obs || 'Sem observação')}${Fin.caixaMudou(c) ? `<br><span class="warn-t">${Fin.caixaDif(c).l.map(x => this.mudouTxt(x)).join('; ')}</span>` : ''}</div></div>${Fin.caixaMudou(c) ? '<span class="pill warn">Mudou depois</span>' : ''}${this.dif(c.diferenca)}</div>`).join('')}</div>` : ''}`;
  },
  // fechamentos que este substituiu
  antesHTML: c => !c.antes?.length ? '' : `<ul data-antes style="margin:8px 0 0;padding-left:18px">${[...c.antes].reverse().slice(0, 5).map(a => `<li>Antes, fechado em ${new Date(a.fechadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${a.fechadoPor ? ` por ${esc(a.fechadoPor)}` : ''}: ${Math.abs(a.diferenca) < .005 ? 'bateu certinho' : `${a.diferenca > 0 ? 'sobrou' : 'faltou'} ${brl(Math.abs(a.diferenca))}`}, contado ${brl(sum(a.linhas || [], 'contado'))}</li>`).join('')}</ul>`,
  mudouTxt: x => `${esc(x.forma)}: ${x.oque} ${brl(x.de)}, agora ${brl(x.para)}`,
  mudouHTML(c) { const { l, xs } = Fin.caixaDif(c); return `<ul data-mudou style="margin:8px 0 0;padding-left:18px">${l.map(x => `<li>${this.mudouTxt(x)}</li>`).join('')}${xs.slice(0, 10).map(x => `<li>${esc(x.pacienteNome || x.descricao)}: ${x.tipo === 'receita' ? '' : 'saída de '}${brl(x.valor)}, ${esc(x.forma || 'sem forma')}${x.lancadoEm ? `, lançado em ${fmtDate(x.lancadoEm)}` : ', gravado depois do fechamento'}${x.baixadoPor ? ` por ${esc(x.baixadoPor)}` : ''}</li>`).join('')}</ul>`; },
  dif: v => Math.abs(v) < .005 ? '<span class="pill ok">Bateu certinho</span>' : v > 0 ? `<span class="pill warn">Sobrou ${brl(v)}</span>` : `<span class="pill err">Faltou ${brl(-v)}</span>`,
  caixaLer() { const b = $('#finCaixa'), troco = finDin($('[name=troco]', b).value); return { troco, linhas: $$('.fin-cx[data-forma]', b).map(l => { const din = l.dataset.forma === 'Dinheiro', sis = finR(+l.dataset.ent + (din ? troco - +l.dataset.sai : 0)), i = $('input', l).value; return { el: l, forma: l.dataset.forma, entradas: +l.dataset.ent, saidas: +l.dataset.sai, sistema: sis, contado: dinheiro(i) === '' || Number.isNaN(dinheiro(i)) ? null : dinheiro(i) }; }) }; },
  caixaConta() {
    const r = this.caixaLer(); let tot = 0, falta = 0;
    r.linhas.forEach(l => { $('[data-sis]', l.el).textContent = brl(l.sistema); const d = $('[data-dif]', l.el); if (l.contado == null) { d.textContent = '—'; d.className = ''; falta++; } else { const v = finR(l.contado - l.sistema); tot += v; d.textContent = Math.abs(v) < .005 ? 'Certo' : (v > 0 ? '+' : '') + brl(v); d.className = Math.abs(v) < .005 ? 'ok-t' : v > 0 ? 'warn-t' : 'err-t'; } });
    $('#finCxT').textContent = falta ? `Falta contar ${finPl(falta, 'forma')}` : Math.abs(tot) < .005 ? 'Caixa certinho' : tot > 0 ? 'Sobrou' : 'Faltou'; $('#finCxD').textContent = falta ? '' : brl(Math.abs(tot));
  },
  fluxo() {
    const f = Fin.fluxo(90), s = S().finSaldo, W = 720, H = 210, P = 12, mx = Math.max(0, ...f.dia.map(d => d.saldo)), mn = Math.min(0, ...f.dia.map(d => d.saldo)), rg = mx - mn || 1, X = i => P + i / 90 * (W - P * 2), Y = v => P + (mx - v) / rg * (H - P * 2 - 16);
    const pts = f.dia.map((d, i) => `${X(i).toFixed(1)},${Y(d.saldo).toFixed(1)}`).join(' '), im = f.dia.indexOf(f.min), atr = DB.all('transactions').filter(x => x.tipo === 'receita' && !x.pagoEm && x.vencimento < todayISO());
    return `${s ? '' : `<div class="alert info">${icon('wallet')}<div><b>Quanto tem na conta hoje?</b> Informe o saldo para a previsão começar do valor certo. <button class="btn" style="margin-top:8px" onclick="App.finSaldo()">Informar saldo</button></div></div>`}
    <div class="grid g3 mb fin-k3"><div class="card kpi p"><span class="lbl">Saldo estimado hoje</span><span class="val">${s ? brl(f.ini) : '—'}</span><span class="sub">${s ? `<button class="fin-link" onclick="App.finSaldo()">${icon('edit', 14)} Acertar com o banco</button>` : 'não informado'}</span></div>${this.kpi(f.min.saldo < 0 ? 'err' : 'ok', 'Ponto mais baixo', brl(f.min.saldo), `em ${fmtDate(f.min.d)}`)}${this.kpi(f.fim < 0 ? 'err' : '', 'Em 90 dias', brl(f.fim), fmtDate(f.dia[90].d))}</div>
    ${f.min.saldo < 0 && s ? `<div class="alert err">${icon('alert')}<div><b>Atenção:</b> do jeito que está, a conta fica negativa por volta de ${fmtDate(f.dia.find(d => d.saldo < 0).d)}. Vale adiar uma despesa ou cobrar os atrasados.</div></div>` : ''}
    <div class="card mb"><h3>${icon('chart')} Saldo previsto dia a dia</h3><svg class="fin-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Saldo previsto nos próximos 90 dias"><polygon points="${X(0)},${Y(0)} ${pts} ${X(90)},${Y(0)}" class="area"/><line x1="${P}" x2="${W - P}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/><polyline points="${pts}" class="lin"/><circle cx="${X(im)}" cy="${Y(f.min.saldo)}" r="6" class="min ${f.min.saldo < 0 ? 'neg' : ''}"/>${[0, 30, 60, 90].map(i => `<text x="${X(i)}" y="${H - 2}" text-anchor="${i === 0 ? 'start' : i === 90 ? 'end' : 'middle'}">${i ? fmtDate(f.dia[i].d).slice(0, 5) : 'hoje'}</text>`).join('')}</svg></div>
    <div class="card mb"><h3>${icon('calendar')} Semana a semana</h3><div class="fin-sem fin-semh"><span>Semana</span><span>Entra</span><span>Sai</span><span>Saldo</span></div>${f.sem.map(w => `<div class="fin-sem"><span>${fmtDate(w.de).slice(0, 5)} a ${fmtDate(w.ate).slice(0, 5)}</span><span class="ok-t">${w.e ? brl(w.e) : '—'}</span><span class="err-t">${w.s ? brl(w.s) : '—'}</span><b class="${w.saldo < 0 ? 'err-t' : ''}">${brl(w.saldo)}</b></div>`).join('')}</div>
    <div class="muted small">Entram na conta: parcelas a vencer, cartão que ainda vai cair (sem a taxa), contas a pagar e despesas fixas. ${atr.length ? `<b>${brl(sum(atr, 'valor'))}</b> de pacientes em atraso ficaram de fora, por segurança. ` : ''}Consultas ainda não aprovadas não são contadas.</div>`;
  },
  resultado() {
    const ym = state.finMes, reg = state.finRegime || 'comp', r = Fin.dre(ym, reg), a = Fin.dre(addMonths(ym + '-01', -1).slice(0, 7), reg), pct = r.equilibrio ? Math.min(100, r.receita / r.equilibrio * 100) : 0;
    return `<div class="toolbar">${this.mes(ym)}<div class="seg"><button class="${reg === 'comp' ? 'on' : ''}" onclick="state.finRegime='comp';refresh()">O que foi vendido</button><button class="${reg === 'caixa' ? 'on' : ''}" onclick="state.finRegime='caixa';refresh()">O que caiu na conta</button></div><div class="grow"></div><button class="btn" onclick="App.finDrePrint()">${icon('print', 18)} Imprimir</button></div>
    <p class="muted small" style="margin:0 0 14px">${reg === 'comp' ? 'Conta a venda e a despesa no mês em que aconteceram, mesmo que o pagamento venha depois (regime de competência).' : 'Conta só o dinheiro que entrou ou saiu de verdade no mês, com o cartão na data em que cai (regime de caixa).'}</p>
    <div class="grid g3 mb fin-k3">${this.kpi(r.resultado >= 0 ? 'ok' : 'err', 'Resultado da clínica', brl(r.resultado), r.margem == null ? '' : `margem de ${numBR(Math.round(r.margem * 1000) / 10)}%`)}${this.kpi('', 'Minha retirada', brl(r.pessoal), 'pró-labore e gastos pessoais')}${this.kpi(r.sobra >= 0 ? 'p' : 'err', 'Sobrou no fim', brl(r.sobra), 'depois da retirada e dos investimentos')}</div>
    ${this.porque(ym, reg, r)}
    <div class="grid g-main"><div class="card"><h3>${icon('star')} Conta do mês</h3>${this.dreLinhas(r, a)}</div>
    <div class="grid" style="align-content:start"><div class="card"><h3>${icon('chart')} Ponto de equilíbrio</h3>${r.equilibrio == null ? `<div class="muted small">${r.receita > 0 ? 'Neste mês, taxas e materiais consumiram toda a receita. Revise os preços ou os custos.' : 'Precisa de alguma receita no mês para calcular.'}</div>` : `<div class="fin-eq">${brl(r.equilibrio)}</div><div class="small muted">é o que a clínica precisa faturar no mês para pagar as despesas fixas.</div><div class="track fin-eqt"><div class="fill" style="width:${pct}%"></div></div><div class="small">${r.receita >= r.equilibrio ? `<b class="ok-t">Passou em ${brl(r.receita - r.equilibrio)}.</b>` : `<b class="warn-t">Faltam ${brl(r.equilibrio - r.receita)}.</b>`} De cada R$ 100,00, sobram ${brl(r.mc * 100)} para as fixas.</div>${r.pessoal ? `<div class="small mt">Para cobrir também a sua retirada: <b>${brl(r.equilibrioPes)}</b>.</div>` : ''}`}</div>
    <div class="card"><h3>${icon('user')} Clínica e pessoal separados</h3><div class="small muted">Gasto seu pago com o dinheiro da clínica entra como retirada, e não como custo do consultório. Assim o resultado mostra se a clínica dá lucro.</div><button class="btn mt" onclick="App.finRetirada()">${icon('plus', 16)} Registrar retirada</button></div></div></div>`;
  },
  // explica a diferença para as outras telas, só com os motivos que existem de verdade no mês
  porque(ym, reg, r) {
    const c = Fin.comparar(ym, reg), comp = reg === 'comp', atual = ym === todayISO().slice(0, 7), dif = (aqui, la) => finR(aqui - la), li = (v, txt) => Math.abs(v) >= .005 ? `<li><b class="nowrap">${brl(Math.abs(v))}</b> ${txt}</li>` : '';
    const dF = dif(r.receita, c.fat), dS = dif(r.sobra, c.sobra), sinal = d => d > 0 ? `aqui dá ${brl(d)} a mais` : `aqui dá ${brl(-d)} a menos`, mm = (v, mais, menos) => li(v, v > 0 ? mais : menos);
    if (!dF && !dS && !c.soAqui && !c.depois && !c.dDev) return `<div class="alert ok">${icon('check')}<div>Neste mês os números batem com o Faturamento dos Relatórios e com o Sobrou no mês.</div></div>`;
    const fat = dF || c.soAqui || c.depois || c.dDev ? `<div class="fin-pq"><div class="fin-linha"><span>Faturamento, nos Relatórios${atual ? ' (“Este mês”, até hoje)' : ''}</span><b>${brl(c.fat)}</b></div><div class="small">${dF ? `A receita${r.devolucao ? ', já sem as devoluções,' : ''} ${sinal(dF)}:` : 'O total é igual, mas por motivos que se compensam:'}</div><ul>${li(c.depois, 'deste mês com vencimento depois de hoje. Lá só contam quando o dia chegar.')}${li(c.soAqui, comp ? 'de vendas deste mês pagas, ou a pagar, em outro mês. Só contam aqui.' : 'de cartão passado em outro mês, que caiu na conta neste. Só conta aqui.')}${li(c.recebidoLa, comp ? 'recebidos neste mês por vendas de outros meses. Só contam lá.' : 'recebidos no cartão neste mês, que caem na conta em outro. Só contam lá.')}${li(c.abertoLa, `de parcelas que vencem neste mês e ainda não foram pagas${comp ? ', de vendas de outros meses' : ''}. Só contam lá.`)}${mm(c.dDev, 'de devoluções a pacientes descontadas só aqui.', 'de devoluções a pacientes descontadas só lá.')}</ul></div>` : '';
    const sob = dS ? `<div class="fin-pq"><div class="fin-linha"><span>Sobrou no mês, ${atual ? 'no Início e nos Relatórios' : 'nos Relatórios'}</span><b>${brl(c.sobra)}</b></div><div class="small">O que sobrou no fim ${sinal(dS)}. Lá só entra o que já foi recebido e pago no mês:</div><ul>${mm(c.dRec, 'a mais de receita aqui.', 'a menos de receita aqui.')}${mm(c.dTaxa, 'a mais de taxas de cartão aqui.', 'a menos de taxas de cartão aqui.')}${mm(c.dDesp, 'a mais de despesas aqui: são deste mês, mas foram pagas em outro ou ainda não foram pagas.', 'a menos de despesas aqui: foram pagas neste mês, mas são de outro.')}</ul></div>` : '';
    return `<div class="card mb"><h3>${icon('chart')} Por que o número muda em outras telas</h3><div class="fin-pqs">${fat}${sob}</div></div>`;
  },
  /* ---------- recepção sem o financeiro completo: quem deve, receber e recibo. Nada de totais, despesas ou taxas ---------- */
  recepcao: () => `<div class="toolbar"><input type="search" class="orc-busca" placeholder="Buscar paciente" aria-label="Buscar paciente" value="${esc(state.finRecBusca || '')}" oninput="state.finRecBusca=this.value;$('#finRec').innerHTML=FinTela.recLista()"><div class="grow"></div><button class="btn" onclick="App.finPix()">${icon('finQr', 18)} Cobrar no Pix</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'receita'})">${icon('plus', 18)} Lançar recebimento</button></div><div id="finRec">${FinTela.recLista()}</div>`,
  recLista() {
    const t = todayISO(), q = norm(state.finRecBusca || '').trim(), nome = x => (x.pacienteId && pac(x.pacienteId)?.nome) || x.pacienteNome || 'Sem paciente', bate = x => !q || q.split(/\s+/).every(w => norm(nome(x)).includes(w)), rec = DB.all('transactions').filter(x => x.tipo === 'receita' && bate(x)), g = new Map();
    // sem busca, só o que vence até hoje; buscando o paciente, aparecem também as próximas parcelas
    rec.filter(x => !x.pagoEm && (q || x.vencimento <= t)).sort((a, b) => a.vencimento.localeCompare(b.vencimento)).forEach(x => { const k = x.pacienteId || nome(x); g.has(k) ? g.get(k).push(x) : g.set(k, [x]); });
    const l = [...g.values()], hoje = rec.filter(x => x.pagoEm === t);
    return `<div class="fin-gt"><span>${q ? 'Em aberto' : 'Para receber hoje e atrasados'}</span></div>${l.slice(0, 40).map(xs => { const dv = xs.filter(x => x.vencimento <= t), id = xs[0].pacienteId; return `<div class="card mb fin-rc"><div class="fin-rch">${id && pac(id) ? `<a href="#/paciente/${esc(id)}">${esc(nome(xs[0]))}</a>` : `<b>${esc(nome(xs[0]))}</b>`}<span>${dv.length ? `Deve hoje <b>${brl(sum(dv, 'valor'))}</b>` : 'Nada vencido'}</span></div>${Fin.table(xs, false)}</div>`; }).join('') || `<div class="card mb">${empty(q ? 'Nada em aberto para esta busca.' : 'Ninguém deve nada hoje.', 'check')}</div>`}${l.length > 40 ? `<div class="muted small mb">Mostrando 40 de ${l.length} pacientes. Use a busca para achar os outros.</div>` : ''}
    ${hoje.length ? `<div class="fin-gt"><span>Recebidos hoje</span></div><div class="card fin-lista">${Fin.table(hoje)}</div>` : ''}`;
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
      ${s.formas.map((f, i) => { const c = Fin.cfg(f.nome), cr = Fin.credito(f.nome); return `<div class="fin-tx" data-i="${i}"><b>${esc(f.nome)}</b><label class="fld"><span>Taxa %</span><input data-k="taxa" type="text" autocomplete="off" inputmode="decimal" value="${numBR(f.taxa)}"></label><label class="fld"><span>Cai em (dias)</span><input data-k="prazo" type="number" min="0" max="365" inputmode="numeric" value="${c.prazo}"></label>${cr ? `<label class="fld fin-txl"><span>Venda parcelada</span><select data-k="modo"><option value="mes" ${c.modo === 'mes' ? 'selected' : ''}>Cai uma parcela por vez</option><option value="unico" ${c.modo === 'unico' ? 'selected' : ''}>Cai tudo de uma vez (antecipado)</option></select></label>${[[2, 6], [7, 12], [13, 18]].map(([de, ate]) => `<label class="fld"><span>${de} a ${ate}x, taxa %</span><input data-fx="${de}-${ate}" type="text" autocomplete="off" inputmode="decimal" placeholder="${numBR(Fin.taxa(f.nome, 60))}" value="${(z => z ? numBR(z.taxa) : '')(c.faixas.find(z => z.de === de))}"></label>`).join('')}` : ''}</div>`; }).join('')}
      <div class="btns mt" style="justify-content:flex-end"><button class="btn primary" onclick="App.finTaxasSalvar()">Salvar taxas</button></div></div>
    <div class="card" id="finCat"><h3>${icon('layers')} Como cada despesa entra no resultado</h3>${Fin.cats('despesa').map(c => `<label class="fin-cat"><span>${esc(c)}</span><select data-cat="${esc(c)}" onchange="App.finCatSalvar(this)">${FIN_TIPOS.map(([v, l]) => `<option value="${v}" ${Fin.tipoCat(c) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}<div class="muted tiny mt">Para criar ou renomear categorias e formas de pagamento, vá em Configurações.</div></div></div>`;
  },
};
Pages.financeiro = {
  title: () => Perfil.pode('financeiro') ? 'Financeiro' : 'Receber',
  render(aba = '') {
    if (!Perfil.pode('financeiro')) return FinTela.recepcao();
    if (!FIN_ABAS.some(a => a[0] === aba)) aba = '';
    return `<nav class="tabs fin-abas">${FIN_ABAS.map(([k, l, ic]) => `<a href="#/financeiro${k ? '/' + k : ''}" class="${k === aba ? 'on' : ''}">${icon(ic, 17)} ${l}</a>`).join('')}</nav>${FinTela[aba || 'lancamentos']()}`;
  },
  after(aba = '') {
    const n = $('.fin-abas'), on = n && $('.on', n); if (on) n.scrollLeft = on.offsetLeft - n.clientWidth / 2 + on.clientWidth / 2;
    if ($('#finCaixa')) FinTela.caixaConta();
    if (Fin.garantirFixas()) refresh();
  },
  tx: f => Fin.taxa(f),
};
setTimeout(() => { if (DB.db && S()) Fin.garantirFixas(); }, 9000);

/* ======================= Lançamentos ======================= */
App.editTrans = (id, pre = {}) => {
  if (id && !DB.get('transactions', id)) return UI.toast('Este lançamento não existe mais', 'err');
  const x = id ? clone(DB.get('transactions', id)) : { tipo: 'receita', vencimento: todayISO(), pagoEm: todayISO(), forma: 'Pix', categoria: '', ...pre }, ve = Perfil.pode('financeiro');
  if (!ve && x.tipo !== 'receita') return UI.toast('Despesas e devoluções ficam só no acesso da dentista', 'err');
  if (!ve && id) return x.pagoEm ? App.finRecebido(id, 'Pagamento recebido') : App.baixar(id);
  const rec = x.tipo === 'receita', devs = id && rec ? Fin.devolucoes(id) : [], formas = [...new Set([...S().formas.map(f => f.nome), x.forma].filter(Boolean))], cats = t => [...new Set([...Fin.cats(t), ...(t === x.tipo && x.categoria ? [x.categoria] : [])])];
  const abrirDepois = fn => () => { setTimeout(fn, 0); };
  const m = UI.modal({ title: id ? (rec ? 'Recebimento' : 'Despesa') : rec ? 'Novo recebimento' : 'Nova despesa',
    body: `${id && x.pagoEm ? `<div class="alert ok">${icon('check')}<div><b>${rec ? 'Recebido' : 'Pago'} em ${fmtDate(x.pagoEm)}</b>${x.lancadoEm ? `<br>Lançado em ${fmtDate(x.lancadoEm)}` : ''}${x.estorno ? '<br>Estorno feito na maquininha' : ''}${rec && x.temEstorno && devs.some(d => d.estorno) ? (r => `<br>${r.length ? `Depois do estorno, ainda cai ${brl(sum(r, 'liquido'))}` : 'Estornado na maquininha: não tem mais nada para cair'}`)(Fin.recebiveis(x).filter(r => r.data > todayISO())) : rec && Fin.valorTaxa(x) ? `<br>Taxa ${brl(Fin.valorTaxa(x))} · líquido ${brl(Fin.liquido(x))} · cai ${Fin.recebiveis(x).map(r => fmtDate(r.data)).slice(0, 3).join(', ')}${(x.cartaoParcelas || 1) > 3 ? '…' : ''}` : ''}${x.juros || x.multa ? `<br>Inclui ${brl((x.juros || 0) + (x.multa || 0))} de juros e multa` : ''}${x.desconto ? `<br>Desconto de ${brl(x.desconto)}${x.descontoPor ? `, dado por ${esc(x.descontoPor)}` : ''}` : ''}${x.abat ? '<br>' + Fin.abatTxt(x) : ''}${x.baixadoPor ? `<br>Registrado por ${esc(x.baixadoPor)}` : ''}${devs.length ? `<br>Devolvido ao paciente: ${brl(sum(devs, 'valor'))}` : ''}</div></div>` : x.abat ? `<div class="alert info">${icon('wallet')}<div>${Fin.abatTxt(x)}</div></div>` : ''}<div class="form">${F.select('Tipo', 'tipo', [['receita', 'Receita (entrada)'], ...(ve ? [['despesa', 'Despesa (saída)']] : [])], x.tipo, { col: 'c6' })}${F.select('Categoria', 'categoria', cats(x.tipo), x.categoria, { col: 'c6' })}
      ${F.input('Descrição *', 'descricao', x.descricao, { ph: rec ? 'Ex.: Toxina botulínica' : 'Ex.: Aluguel' })}
      ${F.money('Valor total (R$) *', 'valor', x.valor ?? '', { col: 'c6' })}${F.select('Forma de pagamento', 'forma', formas, x.forma, { col: 'c6' })}
      ${F.input('Vencimento', 'vencimento', x.vencimento, { type: 'date', col: 'c6' })}${id ? (x.pagoEm ? F.input('Data do pagamento', 'pagoEm', x.pagoEm, { type: 'date', col: 'c6' }) : '') : `<div class="c6 fld"><span>Já foi pago?</span><div style="display:flex;gap:10px;align-items:center"><label style="display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px"><input type="checkbox" name="_pago" aria-label="Já foi pago" ${x.pagoEm ? 'checked' : ''} style="width:28px;height:28px"></label><input type="date" name="pagoEm" aria-label="Data do pagamento" value="${x.pagoEm || todayISO()}" style="flex:1"></div></div>`}
      ${patientSelect('pacienteId', x.pacienteId)}
      ${id ? '' : `<div class="fin-fixa">${F.check('Despesa fixa: repetir todo mês até eu parar', '_fixa', false)}</div>`}
      <details class="fin-mais"><summary>Mais opções</summary><div class="form">${id ? '' : `${F.input('Parcelar em (vezes)', '_parc', 1, { type: 'number', col: 'c6', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.input('Repetir por (meses)', '_rep', 1, { type: 'number', col: 'c6', attrs: 'min="1" max="36" inputmode="numeric"' })}<div class="muted tiny">Parcelar divide o valor. Repetir cria o mesmo valor em cada mês. No cartão de crédito já pago, o parcelamento fica com a operadora e o paciente aparece como quitado.</div>`}${F.input('Mês a que pertence (para o Resultado)', 'competencia', x.competencia || '', { type: 'date' })}</div></details>
      ${x.parcela ? `<div class="muted small">Parcela ${esc(x.parcela)}</div>` : ''}
      ${F.textarea('Observações', 'obs', x.obs, { rows: 2 })}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async mm => {
      if (rec && Fin.soDona(x.pagoEm ? `Este pagamento de <b>${brl(x.valor)}</b> não pode ser apagado pela recepção.` : `Se este lançamento for excluído, ${esc(Fin.quem(x))} deixa de dever <b>${brl(x.valor)}</b>.`, `Excluir o lançamento de ${Fin.quem(x)}, ${brl(x.valor)}?`, x.pacienteId)) return false;
      if (x.devolucaoDe && Fin.noFechado(x.pagoEm, 'Excluir uma devolução', x)) return false;
      if (Fin.devolucoes(id).length) { App.finTemDevolucao(id, mm, 'excluir'); return false; }
      const sd = Fin.saldoAberto(id), orig = x.pagoEm ? '' : x.orcamentoId && (o => o && !o.anulado)(DB.get('budgets', x.orcamentoId)) ? 'orçamento' : x.pacoteId && DB.get('packages', x.pacoteId) ? 'pacote' : '', extra = sd ? ` O saldo de ${brl(sd.valor)} continua em aberto.` : orig ? ` Ele é parte da cobrança de um ${orig}: o paciente deixa de dever ${brl(x.valor)}, e o ${orig} continua com o valor cheio.` : '';
      const grp = x.grupo ? DB.all('transactions').filter(t => t.grupo === x.grupo && !t.pagoEm && t.id !== x.id) : []; if (!(await UI.confirm(x.pagoEm ? 'Este lançamento já foi pago. Excluir apaga o registro do caixa. Se o pagamento foi devolvido, prefira "Devolver". Excluir mesmo assim?' + extra : 'Excluir este lançamento?' + extra, { danger: true, ok: 'Excluir' }))) return false;
      Fin.excluir(id); if (!rec && !x.devolucaoDe) Fin.registraSaida('Despesa excluída', x, x.valor, x.pagoEm ? `${x.forma || 'sem forma'}, paga em ${fmtDate(x.pagoEm)}` : `vencia em ${fmtDate(x.vencimento)}`); if (rec || x.devolucaoDe) Fin.registra(x.devolucaoDe ? 'Devolução excluída' : x.pagoEm ? 'Recebimento excluído' : 'Cobrança excluída', x, x.valor, x.pagoEm ? `${x.forma || 'sem forma'}, de ${fmtDate(x.pagoEm)}` : ''); if (grp.length && await UI.confirm(`Excluir também ${grp.length === 1 ? 'a outra parcela' : `as outras ${grp.length} parcelas`} em aberto deste parcelamento?`, { danger: true, ok: 'Excluir parcelas' })) { grp.forEach(t => Fin.excluir(t.id)); if (rec) Fin.registra('Cobrança excluída', x, sum(grp, 'valor'), finPl(grp.length, 'parcela')); else Fin.registraSaida('Despesa excluída', { descricao: x.descricao }, sum(grp, 'valor'), finPl(grp.length, 'parcela')); } refresh();
    } }, ...(x.pagoEm ? [{ icon: 'finUndo', label: 'Desfazer', cls: 'ghost', onClick: async mm => { if (Fin.devolucoes(id).length) { App.finTemDevolucao(id, mm, 'desfazer'); return false; } if (App.finDesfazAntes(id, mm)) return false; if ((rec || x.devolucaoDe) && Fin.noFechado(x.pagoEm, rec ? 'Desfazer um recebimento' : 'Desfazer uma devolução', x)) return false; if (!(await UI.confirm(x.devolucaoDe ? `Os <b>${brl(x.valor)}</b> não foram devolvidos? A devolução sai do financeiro e o recebimento volta a valer inteiro.` : `Marcar como não ${rec ? 'recebido' : 'pago'}? Use quando a baixa foi feita por engano.`, { ok: 'Desfazer' }))) return false; if (Fin.desfazer(id)) { const dt = `${x.forma || 'sem forma'}, de ${fmtDate(x.pagoEm)}`; if (rec || x.devolucaoDe) Fin.registra(rec ? 'Recebimento desfeito' : 'Devolução desfeita', x, x.valor, dt); else Fin.registraSaida('Pagamento de conta desfeito', x, x.valor, dt); } UI.toast(x.devolucaoDe ? 'Devolução desfeita' : 'Voltou para em aberto'); refresh(); } }, ...(rec && sum(devs, 'valor') < x.valor ? [{ icon: 'down', label: 'Devolver', cls: 'ghost', onClick: abrirDepois(() => App.finDevolver(id)) }] : [])] : [])] : [],
    actions: [...(id && rec && !x.pagoEm ? [...(x.pacienteId ? [{ icon: 'wa', label: 'Cobrar', onClick: abrirDepois(() => App.finCobrar(id)) }] : []), { icon: 'finQr', label: 'Pix', onClick: abrirDepois(() => App.finPix(id)) }] : []), ...(id && rec && x.pagoEm ? [{ icon: 'print', label: 'Recibo', onClick: () => App.reciboTrans(id) }] : []), ...(id && !x.pagoEm ? [{ icon: 'check', label: rec ? 'Receber' : 'Pagar', cls: 'accent', onClick: abrirDepois(() => App.baixar(id)) }] : []), { label: 'Salvar', cls: 'primary', onClick: async mm => {
      const f = F.read(mm); if (!f.descricao || !(f.valor > 0)) { UI.toast('Informe descrição e valor', 'err'); return false; } if (!f.vencimento) { UI.toast('Informe o vencimento', 'err'); return false; }
      const pago = f._pago, parc = finInt(f._parc, 1, 48), rep = finInt(f._rep, 1, 36), fixa = f._fixa && f.tipo === 'despesa'; ['_pago', '_parc', '_rep', '_fixa'].forEach(k => delete f[k]);
      f.valor = finR(f.valor); f.pacienteNome = f.pacienteId ? pacNome(f.pacienteId) : ''; if (!f.competencia) delete f.competencia;
      const futuro = (id ? x.pagoEm : pago) && f.pagoEm > todayISO() ? f.pagoEm : ''; // só vira pago no dia em que for pago
      if (id && rec && Perfil.recepcao() && (finCent(f.valor) !== finCent(x.valor) || f.vencimento !== x.vencimento || f.tipo !== x.tipo || (f.pacienteId || '') !== (x.pacienteId || '') || futuro)) {
        Fin.soDona('Mudar o valor, o vencimento ou o paciente de uma cobrança é só com a dentista.', `Mudar a cobrança de ${Fin.quem(x)}, ${brl(x.valor)}${finCent(f.valor) !== finCent(x.valor) ? `, para ${brl(f.valor)}` : ''}${f.vencimento !== x.vencimento || futuro ? `, com vencimento em ${fmtDate(futuro || f.vencimento)}` : ''}?`, x.pacienteId); return false;
      }
      if (!id && f.tipo === 'receita' && (pago && !futuro && Fin.dataAntiga(f.pagoEm, f, f.valor) || Fin.vencLonge(futuro > f.vencimento ? futuro : f.vencimento, $('[name=vencimento]', mm)) || !(f.pagoEm && pago && !futuro && Fin.credito(f.forma)) && Fin.parcLonge(parc, $('[name=_parc]', mm)) || Fin.parcLonge(rep, $('[name=_rep]', mm)))) return false;
      const mexePg = id && x.pagoEm && (rec || x.devolucaoDe) && (f.pagoEm && f.pagoEm !== x.pagoEm || f.forma !== x.forma || finCent(f.valor) !== finCent(x.valor)), oqPg = rec ? 'Mudar um recebimento' : 'Mudar uma devolução';
      if (mexePg && (Fin.noFechado(x.pagoEm, oqPg, x) || f.pagoEm !== x.pagoEm && (rec && Fin.dataAntiga(f.pagoEm, x, x.valor) || Fin.noFechado(f.pagoEm, oqPg, x)))) return false;
      const deB = !id && Perfil.recepcao() && x.pacoteId && f.pacienteId === x.pacienteId && DB.get('packages', x.pacoteId); if (deB && finCent(f.valor) < finCent(Pacotes.falta(deB))) { UI.toast(`Lance o que falta do pacote, ${brl(Pacotes.falta(deB))}. Para dividir, use Parcelar em Mais opções.`, 'err'); return false; }
      if (futuro) {
        if (id && Fin.desfazAntes(id)) { App.finDesfazAntes(id, mm); return false; }
        if (devs.length || x.devolucaoDe) { UI.toast('A data do pagamento não pode ser no futuro', 'err'); return false; }
        if (!(await Fin.dataFutura(futuro, fixa ? f.vencimento : futuro, f.tipo === 'receita'))) return false;
        if (!id && !fixa) f.vencimento = futuro;
      }
      if (id) {
        const at = DB.get('transactions', id), dv = finCent(sum(Fin.devolucoes(id), 'valor')), de = x.devolucaoDe && DB.get('transactions', x.devolucaoDe);
        if (!at || finCent(at.valor) !== finCent(x.valor) || (at.pagoEm || '') !== (x.pagoEm || '')) { UI.toast(at ? 'Este lançamento mudou enquanto estava aberto. Abra de novo para conferir.' : 'Este lançamento não existe mais', 'err'); refresh(); return; }
        if (dv && (f.tipo !== 'receita' || finCent(f.valor) < dv)) { UI.toast(`Já foram devolvidos ${brl(dv / 100)} deste recebimento: o valor não pode ficar menor que isso`, 'err'); return false; }
        if (de && (f.tipo !== 'despesa' || finCent(f.valor) + finCent(sum(Fin.devolucoes(de.id).filter(d => d.id !== id), 'valor')) > finCent(de.valor))) { UI.toast(`A devolução é uma saída e não passa do que foi recebido (${brl(de.valor)})`, 'err'); return false; }
        const pg0 = f.pagoEm && f.pagoEm !== x.pagoEm, d1 = pg0 && Fin.devolucoes(id).map(d => d.pagoEm).sort()[0];
        if (d1 && f.pagoEm > d1) { UI.toast(`Este recebimento teve devolução em ${fmtDate(d1)}: a data não pode ser depois disso`, 'err'); return false; }
        if (de && pg0 && f.pagoEm < de.pagoEm) { UI.toast(`A devolução não pode ser antes do recebimento, que foi em ${fmtDate(de.pagoEm)}`, 'err'); return false; }
        const y = { ...at, ...f }; if (y.pagoEm !== undefined && !y.pagoEm) y.pagoEm = x.pagoEm || null; if (!f.competencia) delete y.competencia;
        if (pg0) Fin.carimba(y); if (y.estorno && !Fin.cartao(y.forma)) delete y.estorno;
        if (mexePg && !futuro) Fin.registra(rec ? 'Recebimento alterado' : 'Devolução alterada', x, x.valor, [finCent(f.valor) !== finCent(x.valor) ? `agora ${brl(f.valor)}` : '', f.pagoEm !== x.pagoEm ? `data de ${fmtDate(x.pagoEm)} para ${fmtDate(f.pagoEm)}` : '', f.forma !== x.forma ? `de ${x.forma || 'sem forma'} para ${f.forma || 'sem forma'}` : '', ...Fin.mudouLugar(at, y)].filter(Boolean).join(', '));
        else if (rec && Fin.mudouLugar(at, y).length && Perfil.recepcao()) Fin.registra(at.pagoEm ? 'Recebimento alterado' : 'Cobrança alterada', at, at.valor, Fin.mudouLugar(at, y).join(', '));
        if (y.pagoEm && y.tipo === 'receita' && (y.forma !== x.forma || y.taxaPct == null)) { if (!Fin.credito(y.forma)) delete y.cartaoParcelas; y.taxaPct = Fin.taxa(y.forma, y.cartaoParcelas || 1); }
        if (rec && !mexePg && y.tipo === 'receita' && (finCent(y.valor) !== finCent(at.valor) || !at.pagoEm && y.vencimento !== at.vencimento)) Fin.registra('Cobrança alterada', at, at.valor, [finCent(y.valor) !== finCent(at.valor) ? `agora ${brl(y.valor)}` : '', !at.pagoEm && y.vencimento !== at.vencimento ? `vencimento de ${fmtDate(at.vencimento)} para ${fmtDate(y.vencimento)}` : ''].filter(Boolean).join(', '));
        if (!rec && !x.devolucaoDe) { const mu = [y.tipo !== at.tipo ? 'virou receita' : '', finCent(y.valor) !== finCent(at.valor) ? `agora ${brl(y.valor)}` : '', (y.pagoEm || '') !== (at.pagoEm || '') ? `data de ${fmtDate(at.pagoEm)} para ${fmtDate(y.pagoEm)}` : '', !at.pagoEm && y.vencimento !== at.vencimento ? `vencimento de ${fmtDate(at.vencimento)} para ${fmtDate(y.vencimento)}` : '', at.pagoEm && (y.forma || '') !== (at.forma || '') ? `de ${at.forma || 'sem forma'} para ${y.forma || 'sem forma'}` : '', ...Fin.mudouLugar(at, y)].filter(Boolean); if (mu.length) Fin.registraSaida('Despesa alterada', at, at.valor, mu.join(', ')); }
        DB.put('transactions', y); if (futuro) DB.put('transactions', { ...Fin.desfazer(id), vencimento: futuro, competencia: y.competencia || y.vencimento });
      } else {
        // cobrança que nasce de um pacote já sai ligada a ele, com código fixo: dois aparelhos não cobram duas vezes
        if (f.tipo === 'receita' && f.pacienteId === x.pacienteId) ['orcamentoId', 'agendamentoId', 'pacoteId'].forEach(k => { if (x[k]) f[k] = x[k]; }); const base = f.pacoteId ? x.idBase || '' : '';
        f.pagoEm = pago && !futuro ? f.pagoEm || todayISO() : null; const snap = z => { if (z.pagoEm) z.baixadoPor = Perfil.autor(); if (z.pagoEm && z.tipo === 'receita') z.taxaPct = Fin.taxa(z.forma); return Fin.carimba(z); };
        if (fixa) { const fx = { id: uid(), descricao: f.descricao, categoria: f.categoria, valor: f.valor, forma: f.forma, dia: +f.vencimento.slice(8), inicio: f.vencimento.slice(0, 7), ativo: true }; S().finFixas = [...Fin.fixas(), fx]; saveS(); DB.put('transactions', snap({ ...Fin.fixaLanc(fx, fx.inicio), ...f })); Fin.garantirFixas(); }
        else if (parc > 1) Fin.lancarParcelas({ ...f, parcelas: parc, venc: f.pagoEm && Fin.credito(f.forma) ? f.pagoEm : f.vencimento, pagoPrimeira: !!f.pagoEm, idBase: base });
        else for (let i = 0; i < rep; i++) Fin.anotaData(DB.put('transactions', snap({ ...f, ...(base ? { id: `${base}-${i + 1}` } : {}), vencimento: addMonths(f.vencimento, i), ...(f.competencia ? { competencia: addMonths(f.competencia, i) } : {}), pagoEm: i === 0 ? f.pagoEm : null, descricao: f.descricao + (rep > 1 ? ` (${i + 1}/${rep})` : '') })));
        if (f.tipo === 'despesa' && f.pagoEm) Fin.registraSaida('Despesa lançada', f, f.valor, `${f.forma || 'sem forma'}, paga em ${fmtDate(f.pagoEm)}${parc > 1 ? `, em ${parc} vezes` : ''}`);
      }
      UI.toast(futuro ? 'Ficou em aberto. Registre no dia em que for pago.' : 'Lançamento salvo'); refresh();
    } }] });
  // escolher a data do pagamento já diz que foi pago
  if (!id) $('[name=pagoEm]', m).addEventListener('input', e => { const c = $('[name=_pago]', m); if (e.target.value && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } });
  const vis = () => { const d = $('[name=tipo]', m).value === 'despesa'; $('.fin-fixa', m)?.classList.toggle('hide', !d); };
  $('[name=tipo]', m).onchange = e => { $('[name=categoria]', m).innerHTML = cats(e.target.value).map(c => `<option>${esc(c)}</option>`).join(''); vis(); }; vis();
};
// recebimento já devolvido não some nem volta para em aberto: a saída ficaria sem origem
App.finTemDevolucao = (id, pai, acao) => {
  const dv = Fin.devolucoes(id);
  UI.modal({ title: 'Este pagamento teve devolução', size: 'sm', body: `<p style="margin-top:0">${dv.length === 1 ? `Em ${fmtDate(dv[0].pagoEm)} você devolveu <b>${brl(dv[0].valor)}</b>` : `Você já devolveu <b>${brl(sum(dv, 'valor'))}</b>, em ${dv.length} vezes,`} ao paciente. Se o recebimento ${acao === 'excluir' ? 'fosse excluído' : 'voltasse para em aberto'}, a devolução ficaria solta e o caixa não fecharia.</p><p><b>Aconteceu de verdade?</b> Deixe os dois como estão: um compensa o outro.</p><p style="margin-bottom:0"><b>Foi lançado por engano?</b> Abra a devolução, exclua e depois volte aqui para ${acao} o recebimento.</p>`,
    actions: [{ label: 'Entendi', cls: 'ghost' }, { label: 'Abrir a devolução', cls: 'primary', onClick: () => { setTimeout(() => { UI.close(pai); App.editTrans(dv[0].id); }, 0); } }] });
};
// pagou menos que os juros e depois quitou o saldo: desfazer fora de ordem deixaria uma cobrança de R$ 0,00. Devolve true quando avisou
App.finDesfazAntes = (id, pai) => {
  const s = Fin.desfazAntes(id); if (!s) return false;
  UI.modal({ title: 'Desfaça primeiro o saldo', size: 'sm', body: `<p style="margin-top:0">Este pagamento só cobriu juros ou multa. O resto da dívida foi pago depois, em ${fmtDate(s.pagoEm)}: <b>${brl(s.valor)}</b>.</p><p style="margin-bottom:0">Para o valor voltar certo, desfaça esse pagamento primeiro e depois volte aqui.</p>`,
    actions: [{ label: 'Entendi', cls: 'ghost' }, { label: 'Abrir o saldo', cls: 'primary', onClick: () => { setTimeout(() => { UI.close(pai); App.editTrans(s.id); }, 0); } }] }); return true;
};
App.finRetirada = () => App.editTrans(null, { tipo: 'despesa', categoria: 'Retirada pessoal', descricao: 'Retirada para a minha conta pessoal' });
App.baixar = id => {
  const x = DB.get('transactions', id); if (!x || x.pagoEm) return UI.toast('Este lançamento já foi baixado', 'err'); const rec = x.tipo === 'receita', livre = rec && Perfil.recepcao() ? Fin.descontoLivre(x) : null, adi = livre != null && Fin.jaAdiado(x), vMax = adi || x.vencimento > addMonths(todayISO(), 1) ? x.vencimento : addMonths(todayISO(), 1); let tocou = false;
  if (x.devolucaoDe && finCent(x.valor) > finCent(DB.get('transactions', x.devolucaoDe)?.pagoEm && DB.get('transactions', x.devolucaoDe).valor) - finCent(sum(Fin.devolucoes(x.devolucaoDe), 'valor'))) return UI.toast('Esta devolução passa do que foi recebido. Confira o recebimento antes.', 'err');
  const m = UI.modal({ title: rec ? 'Receber pagamento' : 'Pagar conta', size: 'sm', body: `<div class="total-box mb"><span style="font-size:15px;min-width:0">${esc(rec && x.pacienteNome || x.descricao)}<span class="tiny" style="display:block;font-weight:500">vence em ${fmtDate(x.vencimento)}</span></span><span class="nowrap">${brl(x.valor)}</span></div><div class="form">
      ${F.input(rec ? 'Recebido em' : 'Pago em', 'pagoEm', todayISO(), { type: 'date', col: 'c6' })}${F.select('Forma', 'forma', [...new Set([...S().formas.map(f => f.nome), x.forma].filter(Boolean))], x.forma, { col: 'c6' })}<div class="fin-nx">${F.input('Vezes no cartão', 'cartaoParcelas', x.cartaoParcelas || 1, { type: 'number', attrs: 'min="1" max="24" inputmode="numeric"' })}</div>
      <details class="fin-mais"><summary>Juros, multa ou desconto</summary><div class="form">${F.money('Juros', 'juros', '', { col: 'c4' })}${F.money('Multa', 'multa', '', { col: 'c4' })}${F.money('Desconto', 'desconto', '', { col: 'c4' })}${livre == null ? '' : `<div class="muted small">Você pode dar até ${brl(livre)} de desconto. Acima disso, só a dentista.${x.orcamentoId || x.pacoteId ? ` O desconto já dado no ${x.orcamentoId ? 'orçamento' : 'pacote'} entra na conta.` : ''}</div>`}${x.abat ? `<div class="muted small">${Fin.abatTxt(x)}.</div>` : ''}</div></details>
      ${F.money(rec ? 'Valor recebido agora' : 'Valor pago agora', 'recebido', x.valor)}
      <div class="fin-resto hide">${F.input('O que falta vence em', 'vencSaldo', adi || x.vencimento > todayISO() ? x.vencimento : addMonths(todayISO(), 1), { type: 'date' })}${adi ? `<div class="muted small" data-adiado>Esta dívida já ganhou prazo uma vez. O que falta continua vencendo em ${fmtDate(x.vencimento)}; outro prazo, só com a dentista.</div>` : ''}</div><div class="small" data-info></div></div>`,
    actions: [{ label: 'Confirmar', cls: 'primary', icon: 'check', onClick: async mm => {
      const f = F.read(mm); if (f.pagoEm > todayISO()) {
        if (rec && f.pagoEm > x.vencimento && Fin.soDona(`O dia ${fmtDate(f.pagoEm)} ainda não chegou, e adiar o vencimento é só com a dentista. A cobrança continua vencendo em ${fmtDate(x.vencimento)}.`, `Adiar para ${fmtDate(f.pagoEm)} a cobrança de ${Fin.quem(x)}, ${brl(x.valor)}?`, x.pacienteId)) return false;
        if (!(await Fin.dataFutura(f.pagoEm, f.pagoEm, rec))) return false; const a = DB.get('transactions', id); if (!a || a.pagoEm) { UI.toast('Este lançamento já foi baixado', 'err'); refresh(); return; }
        DB.put('transactions', { ...a, vencimento: f.pagoEm, competencia: a.competencia || a.vencimento }); UI.toast(`Ficou em aberto para ${fmtDate(f.pagoEm)}`); refresh(); return;
      }
      const at = DB.get('transactions', id); if (!at || finCent(at.valor) !== finCent(x.valor)) { UI.toast('Este lançamento mudou enquanto estava aberto. Abra de novo para conferir.', 'err'); refresh(); return; }
      if (!f.pagoEm) { UI.toast('Informe a data', 'err'); return false; } if (rec && Fin.dataAntiga(f.pagoEm, x, f.recebido || x.valor)) return false; if ([f.juros, f.multa, f.desconto].some(v => v < 0)) { UI.toast('Juros, multa e desconto não podem ser negativos', 'err'); return false; } if (livre != null && finCent(f.desconto) > finCent(livre)) { UI.toast(`Seu limite de desconto aqui é ${brl(livre)}. Acima disso, peça para a dentista fazer.`, 'err'); return false; } if (!(f.recebido > 0)) { UI.toast('Informe o valor', 'err'); return false; }
      if (finCent(f.recebido) > devido(f)) { UI.toast('Valor maior que o devido. Some a diferença em juros ou multa.', 'err'); return false; }
      if (livre != null && finCent(f.recebido) < devido(f) && f.vencSaldo > vMax) { if (adi) { Fin.soDona(`Esta dívida já ganhou prazo uma vez. Dar outro prazo é só com a dentista. Você pode receber agora e deixar o que falta vencendo em ${fmtDate(vMax)}.`, `Dar novo prazo, até ${fmtDate(f.vencSaldo)}, para ${Fin.quem(x)}, que deve ${brl(x.valor)}?`, x.pacienteId); return false; } UI.toast(`O que falta pode vencer até ${fmtDate(vMax)}. Depois disso, só a dentista.`, 'err'); return false; }
      const y = Fin.baixar(id, { ...f, cartaoParcelas: finInt(f.cartaoParcelas, 1, 24) }); if (!y) { UI.toast('Este lançamento já foi baixado', 'err'); return; } refresh();
      if (rec) App.finRecebido(id); else UI.toast('Conta paga');
    } }] });
  const devido = f => finCent(x.valor) + finCent(f.juros) + finCent(f.multa) - finCent(f.desconto);
  const calc = () => { const f = F.read(m); if (!tocou) { f.recebido = Math.max(0, devido(f)) / 100; $('[name=recebido]', m).value = dinTxt(f.recebido); } const falta = devido(f) - finCent(f.recebido), cr = rec && Fin.credito(f.forma), n = cr ? finInt(f.cartaoParcelas, 1, 24) : 1, z = { tipo: x.tipo, valor: +f.recebido || 0, forma: f.forma, pagoEm: f.pagoEm || todayISO(), cartaoParcelas: n }; $('.fin-nx', m).classList.toggle('hide', !cr); $('.fin-resto', m).classList.toggle('hide', falta <= 0);
    $('[data-info]', m).innerHTML = [falta > 0 ? `<span class="warn-t"><b>Falta ${brl(falta / 100)}</b>, que continua em aberto.</span>` : '', rec && Perfil.pode('financeiro') && Fin.valorTaxa(z) ? `<span class="muted">Líquido ${brl(Fin.liquido(z))} · ${n > 1 && Fin.cfg(f.forma).modo === 'mes' ? 'primeira parte cai' : 'cai'} em ${fmtDate(Fin.recebiveis(z)[0].data)}</span>` : ''].filter(Boolean).join('<br>'); };
  $$('input,select', m).forEach(i => i.addEventListener('input', () => { if (i.name === 'recebido') tocou = true; calc(); })); calc();
};
// paciente marcado como "não quer receber": pergunta antes, sem impedir (ele mesmo pode ter pedido esta mensagem)
Fin.waOk = async p => !p || CRM.podeWhats(p) || UI.confirm(`<b>${esc(p.nome)}</b> está com a marca de que não quer receber mensagens. Mande só se o paciente pediu.`, { title: 'Não quer receber mensagens', ok: 'Mandar assim mesmo' });
App.finRecebido = (id, titulo = 'Pagamento registrado') => { const x = DB.get('transactions', id), p = x.pacienteId && pac(x.pacienteId), dv = Fin.devolvido([x]); UI.modal({ title: titulo, size: 'sm', body: `<div class="center" style="padding:6px 0"><div class="fin-okc">${icon('check', 34, 2.4)}</div><div style="font-size:24px;font-weight:700">${brl(x.valor)}</div><div class="muted">${esc(x.pacienteNome || x.descricao)} · ${esc(x.forma)}</div>${dv ? `<div class="warn-t mt"><b>${dv >= x.valor ? 'Devolvido ao paciente' : `${brl(dv)} devolvidos ao paciente`}</b></div>` : ''}${x.desconto ? `<div class="small muted">Desconto de ${brl(x.desconto)}${x.descontoPor ? `, dado por ${esc(x.descontoPor)}` : ''}</div>` : ''}${x.abat ? `<div class="small muted">${Fin.abatTxt(x)}</div>` : ''}${x.baixadoPor ? `<div class="small muted">Registrado por ${esc(x.baixadoPor)}</div>` : ''}</div>`, actions: [...(p?.celular && !dv ? [{ icon: 'wa', label: 'Avisar', onClick: async () => { if (!(await Fin.waOk(p))) return false; openWA(p.celular, `Olá, ${p.nome.split(' ')[0]}! Confirmo o recebimento de ${brl(x.valor)} (${x.forma}) em ${fmtDate(x.pagoEm)}, referente ao seu atendimento. Obrigada!\n${S().clinica.nome}`); } }] : []), { icon: 'print', label: 'Recibo', onClick: () => App.reciboTrans(id) }, { label: 'Pronto', cls: 'primary' }] }); };
App.finDevolver = id => {
  const x = DB.get('transactions', id), max = finR(x.valor - sum(Fin.devolucoes(id), 'valor')), cartao = Fin.cartao(x.forma);
  const jn = UI.modal({ title: 'Devolver dinheiro ao paciente', size: 'sm', body: `<p class="muted small" style="margin-top:0">O recebimento continua no histórico e a devolução entra como saída na data escolhida.</p><div class="form">${F.money('Valor devolvido', 'valor', max)}${F.input('Data', 'data', todayISO(), { type: 'date', col: 'c6', attrs: `min="${x.pagoEm}" max="${todayISO()}"` })}${cartao ? F.select('Foi estorno na maquininha?', 'estorno', [['1', 'Sim, estornei na maquininha'], ['0', 'Não, devolvi de outro jeito']], '', { empty: 'Escolha', col: 'c6' }) : ''}<div class="${cartao ? 'c12' : 'c6'}" data-forma>${F.select(cartao ? 'Como devolveu' : 'Forma', 'forma', S().formas.map(f => f.nome).filter(f => !cartao || !Fin.cartao(f)), cartao ? 'Pix' : x.forma)}</div>${cartao ? '<div class="muted small" data-est hidden>O valor sai do que ainda ia cair na conta.</div>' : ''}${F.input('Motivo', 'obs', '')}</div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Registrar devolução', cls: 'primary', onClick: m => { const f = F.read(m); if (f.data > todayISO()) { UI.toast('Registre a devolução no dia em que o dinheiro sair', 'err'); return false; } if (f.data && f.data < x.pagoEm) { UI.toast(`A devolução não pode ser antes do recebimento, que foi em ${fmtDate(x.pagoEm)}`, 'err'); return false; } if (!f.data) { UI.toast('Informe a data', 'err'); return false; } if (cartao && !f.estorno) { UI.toast('Diga se foi estorno na maquininha', 'err'); $('[name=estorno]', m).focus(); return false; } if (Fin.noFechado(f.data, 'Devolver dinheiro', { ...x, valor: f.valor || 0 })) return false; const est = f.estorno === '1'; if (!Fin.devolver(id, { ...f, estorno: est })) { UI.toast(`O valor deve ser de até ${brl(max)}`, 'err'); return false; } Fin.registra('Devolução ao paciente', x, f.valor, [est ? `estorno na maquininha (${x.forma})` : f.forma, `data de ${fmtDate(f.data)}`, f.obs].filter(Boolean).join(', ')); UI.toast('Devolução registrada'); refresh(); } }] });
  if (cartao) $('[name=estorno]', jn).addEventListener('change', e => { const s = e.target.value === '1'; $('[data-forma]', jn).hidden = e.target.value !== '0'; $('[data-est]', jn).hidden = !s; }), $('[data-forma]', jn).hidden = true;
};
/* ---------- Pix e cobrança ---------- */
App.finPix = (id, valor0) => {
  if (!FinPix.codigo(0) && !Perfil.pode('financeiro')) return UI.toast('A chave Pix ainda não foi cadastrada. Peça à dentista.', 'err');
  if (!FinPix.codigo(0)) { UI.modal({ title: 'Cadastre seu Pix', size: 'sm', body: '<p style="margin:0">Informe sua chave uma vez e o app gera o QR Code e o copia e cola de cada cobrança.</p>', actions: [{ label: 'Agora não', cls: 'ghost' }, { label: 'Cadastrar chave', cls: 'primary', onClick: () => { location.hash = '#/financeiro/ajustes'; } }] }); return; }
  const x = id ? DB.get('transactions', id) : null, tx = x ? x.id.replace(/[^A-Za-z0-9]/g, '').slice(-25) : '***'; let v = x ? x.valor : valor0 || 0, cod = '';
  const m = UI.modal({ title: 'Pagar com Pix', size: 'sm', body: `<div class="center">${x ? `<div class="muted">${esc(x.descricao)}</div>` : F.money('Valor (deixe vazio para o paciente digitar)', 'v', v || '')}<div class="fin-pv" data-v></div><div data-qr></div><div class="small muted">Abra o app do banco e aponte a câmera.<br>Recebedor: <b>${esc(FinPix.dados().nome)}</b></div></div>`,
    actions: [{ icon: 'copy', label: 'Copiar código', keep: true, onClick: () => finCopiar(cod, 'Pix copia e cola copiado') }, ...(x ? [{ icon: 'check', label: 'Já recebi', cls: 'primary', onClick: () => { setTimeout(() => App.baixar(id), 0); } }] : [])] });
  const des = () => { cod = FinPix.codigo(v, tx); $('[data-v]', m).textContent = v ? brl(v) : ''; $('[data-qr]', m).innerHTML = FinQR.svg(cod); m.dataset.pix = cod; }; des(); const i = $('[name=v]', m); if (i) i.oninput = () => { v = Math.max(0, finDin(i.value)); des(); };
};
// a mensagem não diz qual foi o tratamento: outra pessoa pode ver a tela do celular
Fin.textoCobranca = (xs, comPix) => {
  const p = pac(xs[0].pacienteId), tot = finR(sum(xs, 'valor')); let t = xs.length === 1 ? fillTpl(S().msgs.cobranca, msgVars(p, { valor: brl(tot), vencimento: fmtDate(xs[0].vencimento), descricao: 'seu atendimento' })) : `Olá, ${(p?.nome || '').split(' ')[0]}! Tudo bem? Aqui é da ${S().clinica.nome}. Passando para lembrar destas parcelas em aberto:\n\n${xs.map(x => `• ${fmtDate(x.vencimento)}: ${brl(x.valor)}${x.parcela ? ` (parcela ${x.parcela})` : ''}`).join('\n')}\n\nTotal: ${brl(tot)}. Se já pagou, por favor desconsidere. Se precisar combinar outra data, é só me responder. Obrigada!`;
  const c = comPix && FinPix.codigo(tot); return c ? `${t}\n\nPara pagar por Pix, copie o código abaixo e cole no app do seu banco:\n\n${c}` : t;
};
App.finCobrar = id => {
  const x = DB.get('transactions', id), p = pac(x.pacienteId), t = todayISO(), outras = DB.all('transactions').filter(z => z.id !== id && z.pacienteId === x.pacienteId && z.tipo === 'receita' && !z.pagoEm && z.vencimento <= t).sort((a, b) => a.vencimento.localeCompare(b.vencimento)), temPix = !!FinPix.codigo(0);
  if (!p?.celular) return UI.toast('Paciente sem celular cadastrado', 'err');
  const sel = m => ($('[name=todas]', m)?.checked ? [...outras, x].sort((a, b) => a.vencimento.localeCompare(b.vencimento)) : [x]);
  const m = UI.modal({ title: 'Cobrar por WhatsApp', body: `<div class="form">${outras.length ? F.check(`Juntar ${outras.length === 1 ? 'a outra parcela vencida' : `as outras ${outras.length} parcelas vencidas`} (${brl(sum(outras, 'valor'))})`, 'todas', true) : ''}${temPix ? F.check('Mandar o Pix copia e cola junto', 'pix', true) : !Perfil.pode('financeiro') ? '' : `<div class="muted small">Dica: cadastre sua chave em Taxas e Pix para mandar o código junto.</div>`}${F.textarea(`Mensagem para ${esc(p.nome)}`, 'msg', '', { rows: 9 })}${x.cobradoEm ? `<div class="muted small">Última cobrança em ${fmtDate(x.cobradoEm)}.</div>` : ''}</div>`,
    actions: [{ label: 'Abrir WhatsApp', icon: 'wa', cls: 'wa', onClick: async mm => { if (!(await Fin.waOk(p))) return false; openWA(p.celular, $('[name=msg]', mm).value); sel(mm).forEach(z => { const a = DB.get('transactions', z.id); if (a) DB.put('transactions', { ...a, cobradoEm: t, cobrancas: (a.cobrancas || 0) + 1 }); }); refresh(); } }] });
  const up = () => { $('[name=msg]', m).value = Fin.textoCobranca(sel(m), $('[name=pix]', m)?.checked); }; $$('[type=checkbox]', m).forEach(c => c.onchange = up); up();
};
App.finPixSalvar = () => { const f = F.read($('#finPixCfg')), s = S(); if (f.pixChave && !FinPix.chave(f.pixChave, f.pixTipo)) return UI.toast(f.pixTipo ? 'Confira a chave Pix: ela não combina com o tipo' : 'Escolha o tipo da chave: CPF, celular…', 'err'); Object.assign(s, { pixTipo: f.pixTipo || (f.pixChave ? FinPix.tipo(f.pixChave) : ''), pixChave: f.pixChave, pixNome: f.pixNome, pixCidade: f.pixCidade }); saveS(); UI.toast('Pix salvo'); refresh(); };
App.finTaxasSalvar = () => { const ruim = $$('#finTx [data-k=taxa],#finTx [data-fx]').find(i => Number.isNaN(finPct(i.value))); if (ruim) { ruim.focus(); return UI.toast('Confira a taxa: use um número de 0 a 100, como 3,49', 'err'); } const s = S(), tx = { ...(s.taxasCartao || {}) }; $$('#finTx .fin-tx').forEach(l => { const f = s.formas[+l.dataset.i], g = k => $(`[data-k=${k}]`, l); f.taxa = finPct(g('taxa').value); tx[f.nome] = { prazo: finInt(g('prazo').value, 0, 365), modo: g('modo')?.value || 'mes', faixas: $$('[data-fx]', l).filter(i => i.value.trim() !== '').map(i => { const [de, ate] = i.dataset.fx.split('-').map(Number); return { de, ate, taxa: finPct(i.value) }; }) }; }); s.taxasCartao = tx; saveS(); UI.toast('Taxas salvas'); refresh(); };
App.finCatSalvar = el => { const s = S(); s.finCatTipo = { ...(s.finCatTipo || {}), [el.dataset.cat]: el.value }; saveS(); UI.toast('Salvo'); };
App.finSaldo = () => { const s = S().finSaldo, h = Fin.saldoHoje(); UI.modal({ title: 'Quanto tem na conta hoje?', size: 'sm', body: `<p class="muted small" style="margin-top:0">Some o banco da clínica e o dinheiro da gaveta, no fim do dia. Daqui para frente o app calcula sozinho.</p><div class="form">${F.money('Saldo (R$)', 'valor', s ? Math.abs(h) : '')}${F.check('A conta está no vermelho (saldo negativo)', 'neg', s && h < 0)}</div>`, actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m), v = f.valor; if (v === '') { UI.toast('Informe o saldo', 'err'); return false; } S().finSaldo = { valor: f.neg ? -Math.abs(v) : v, data: todayISO() }; saveS(); refresh(); } }] }); };
App.finFixa = id => {
  const f = Fin.fixas().find(z => z.id === id) || { descricao: '', categoria: 'Aluguel / Condomínio', valor: '', dia: 5, forma: 'Pix', inicio: todayISO().slice(0, 7), ativo: true };
  const abertas = () => DB.all('transactions').filter(x => x.fixaId === id && !x.pagoEm && x.vencimento >= todayISO()), grava = g => { S().finFixas = id ? Fin.fixas().map(z => z.id === id ? g : z) : [...Fin.fixas(), g]; saveS(); };
  UI.modal({ title: id ? 'Despesa fixa' : 'Nova despesa fixa', body: `<div class="form">${F.input('Descrição', 'descricao', f.descricao, { ph: 'Ex.: Aluguel do consultório' })}${F.select('Categoria', 'categoria', [...new Set([...Fin.cats('despesa'), f.categoria])], f.categoria, { col: 'c6' })}${F.money('Valor por mês', 'valor', f.valor, { col: 'c6' })}${F.input('Vence todo dia', 'dia', f.dia, { type: 'number', col: 'c4', attrs: 'min="1" max="31" inputmode="numeric"' })}${F.select('Forma', 'forma', S().formas.map(z => z.nome), f.forma, { col: 'c4' })}${F.input('Último mês (opcional)', 'fim', f.fim || '', { type: 'month', col: 'c4' })}${F.check('Ativa', 'ativo', f.ativo !== false)}<div class="muted small">Dia 29, 30 ou 31: nos meses mais curtos, vence no último dia.${id ? ' Mudanças valem para as contas em aberto daqui para frente; as já pagas não mudam.' : ''}</div></div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Parar de repetir esta despesa? As contas em aberto daqui para frente também serão excluídas.', { danger: true, ok: 'Excluir' }))) return false; const l = abertas(); S().finFixas = Fin.fixas().filter(z => z.id !== id); saveS(); l.forEach(x => DB.del('transactions', x.id)); Fin.registraSaida('Despesa fixa excluída', { descricao: f.descricao }, f.valor, 'por mês'); refresh(); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: async m => {
      const g = { ...f, ...F.read(m) }; if (!g.descricao || !(g.valor > 0)) { UI.toast('Informe descrição e valor', 'err'); return false; } g.dia = finInt(g.dia, 1, 31); g.valor = finR(g.valor); if (!g.id) g.id = uid(); if (f.ativo === false && g.ativo) g.inicio = todayISO().slice(0, 7);
      const ym0 = todayISO().slice(0, 7); if ((!id || f.ativo === false) && g.ativo && g.inicio === ym0 && Fin.fixaData(g, ym0) < todayISO() && !(g.pular || []).includes(ym0) && !DB.get('transactions', Fin.fixaId(g, ym0))) { const i = await Fin.perguntaInicio(g); if (!i) return false; g.inicio = i; }
      grava(g); if (!id || finCent(f.valor) !== finCent(g.valor) || (f.ativo !== false) !== !!g.ativo) Fin.registraSaida(id ? 'Despesa fixa alterada' : 'Despesa fixa criada', { descricao: g.descricao }, id ? f.valor : g.valor, id ? [finCent(f.valor) !== finCent(g.valor) ? `agora ${brl(g.valor)} por mês` : '', (f.ativo !== false) !== !!g.ativo ? (g.ativo ? 'voltou a valer' : 'parada') : ''].filter(Boolean).join(', ') : 'por mês');
      if (id) abertas().forEach(x => { const ym = x.id.slice(-7); if (!g.ativo || (g.fim && ym > g.fim)) DB.del('transactions', x.id); else { const d = Fin.fixaData(g, ym), nv = d < todayISO() ? x.vencimento : d; DB.put('transactions', { ...x, descricao: g.descricao, categoria: g.categoria, valor: g.valor, forma: g.forma, vencimento: nv, competencia: nv }); } }); // mudar o dia não faz a conta deste mês nascer vencida
      Fin.garantirFixas(); UI.toast('Despesa fixa salva'); refresh();
    } }] });
};
/* ---------- Caixa ---------- */
App.finDiaCaixa = n => { state.finCaixaDia = addDays(state.finCaixaDia || todayISO(), n); state.finCaixaRefaz = ''; refresh(); };
App.finFecharCaixa = async d => {
  const ruim = $('#finCaixa input.din-ruim'); if (ruim) { ruim.focus(); return UI.toast('Confira o valor em reais: não entendi o que foi digitado', 'err'); }
  const r = FinTela.caixaLer(), b = $('#finCaixa'), falta = r.linhas.filter(l => l.contado == null); const f = F.read(b);
  if (falta.length) return UI.toast(`Falta contar: ${falta.map(l => l.forma).join(', ')} (use 0 se não houver)`, 'err'); const dif = finR(sum(r.linhas.map(l => l.contado - l.sistema)));
  if (Math.abs(dif) >= .005 && !f.obs && !(await UI.confirm(`O caixa ${dif > 0 ? 'sobrou' : 'faltou'} ${brl(Math.abs(dif))} e não há observação. Fechar assim mesmo?`, { ok: 'Fechar assim' }))) return;
  const a = DB.get('cashClosings', 'cx-' + d);
  // fechar de novo não apaga o fechamento anterior: ele fica guardado dentro do novo
  const lin = r.linhas.map(({ el, ...l }) => ({ ...l, diferenca: finR(l.contado - l.sistema) })), tp = f.trocoProximo === '' ? 0 : f.trocoProximo, mudou = a && JSON.stringify([a.linhas, a.troco, a.trocoProximo]) !== JSON.stringify([lin, r.troco, tp]);
  if (mudou && Perfil.recepcao()) { const t = v => Math.abs(v) < .005 ? 'bateu' : `${v > 0 ? 'sobrou' : 'faltou'} ${brl(Math.abs(v))}`; Ativ.registra('Caixa fechado de novo', `Caixa de ${fmtDate(d)}${a.fechadoPor ? `, que ${a.fechadoPor} tinha fechado` : ''}: antes ${t(a.diferenca)}, agora ${t(dif)}${finR(r.troco) !== finR(a.troco) ? `. Troco da gaveta de ${brl(a.troco)} para ${brl(r.troco)}` : ''}`, { valor: dif, ref: 'cashClosings|cx-' + d }); }
  DB.put('cashClosings', { ...(a || {}), ...(mudou ? { antes: [...(a.antes || []), { fechadoEm: a.fechadoEm, fechadoPor: a.fechadoPor || '', troco: a.troco, trocoProximo: a.trocoProximo, linhas: a.linhas, diferenca: a.diferenca, obs: a.obs || '' }].slice(-20) } : {}), fechadoPor: Perfil.autor(), id: 'cx-' + d, data: d, troco: r.troco, trocoProximo: tp, linhas: lin, diferenca: dif, obs: f.obs, fechadoEm: new Date().toISOString(), refeito: a ? (a.refeito || 0) + 1 : 0 });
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
  const x = DB.get('transactions', id); const p = x.pacienteId ? pac(x.pacienteId) : null; const c = S().clinica, dvs = Fin.devolucoes(id), dv = finR(sum(dvs, 'valor')), em = [...new Set(dvs.map(d => fmtDate(d.pagoEm)))].join(', ');
  const ressalva = dv ? `<p style="border:1.5px solid #a33;padding:8px 12px;color:#a33">${dv >= x.valor ? `<b>PAGAMENTO DEVOLVIDO.</b> O valor de ${brl(dv)} foi devolvido por inteiro ao paciente em ${em}. Este recibo registra apenas que o pagamento existiu e não comprova valor pago à clínica.` : `<b>DEVOLUÇÃO PARCIAL.</b> Deste valor, ${brl(dv)} (${extenso(dv)}) foram devolvidos ao paciente em ${em}. Continuam pagos ${brl(x.valor - dv)} (${extenso(x.valor - dv)}).`}</p>` : '';
  printDoc('Recibo', `<p style="text-align:right;font-size:18pt;margin:0 0 18px"><b style="border:1.5px solid #c9a06c;border-radius:8px;padding:6px 16px">${brl(x.valor)}</b></p><p style="line-height:1.9">Recebi de <b>${esc(p?.nome || x.pacienteNome || '____________________')}</b>${p?.cpf ? `, CPF ${esc(p.cpf)}` : ''}, a importância de <b>${brl(x.valor)}</b> (${extenso(x.valor)}), referente a <b>${esc(x.descricao)}</b>, paga em ${fmtDate(x.pagoEm)} por ${esc(x.forma || '—')}${x.cartaoParcelas > 1 ? ` em ${x.cartaoParcelas} vezes` : ''}.</p>${ressalva}<p>Para clareza, firmo o presente recibo.</p><p>${esc((c.cidade || '').split('/')[0])}, ${dataExtenso(dv ? todayISO() : x.pagoEm || todayISO())}.</p>`, { pacienteNome: null, rodape: [p?.nome || x.pacienteNome, 'Recibo', fmtDate(x.pagoEm || todayISO())].filter(Boolean).join(' · ') });
};
App.recibo = pid => {
  const p = pac(pid), tr = DB.all('transactions').filter(x => x.pacienteId === pid && x.tipo === 'receita').sort((a, b) => a.vencimento.localeCompare(b.vencimento)), dvs = Fin.devolucoesPac(pid).sort((a, b) => a.pagoEm.localeCompare(b.pagoEm));
  const pago = finR(sum(tr.filter(x => x.pagoEm), 'valor')), dv = finR(sum(dvs, 'valor')), L = (d, n, v, s) => `<tr><td>${fmtDate(d)}</td><td>${esc(n)}</td><td style="white-space:nowrap">${v}</td><td>${s}</td></tr>`, T = (n, v) => `<tr><th colspan="2">${n}</th><th colspan="2">${v}</th></tr>`, lDev = d => L(d.vencimento, d.descricao, '− ' + brl(d.valor), 'Devolvido em ' + fmtDate(d.pagoEm));
  const ids = new Set(tr.map(x => x.id)); // cada devolução logo abaixo do pagamento dela
  printDoc('Extrato Financeiro do Paciente', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Emitido em:</b> ${fmtDate(todayISO())}</p><table><tr><th>Vencimento</th><th>Descrição</th><th>Valor</th><th>Situação</th></tr>${tr.map(x => L(x.vencimento, x.descricao, brl(x.valor), x.pagoEm ? 'Pago em ' + fmtDate(x.pagoEm) : 'Em aberto') + dvs.filter(d => d.devolucaoDe === x.id).map(lDev).join('')).join('')}${dvs.filter(d => !ids.has(d.devolucaoDe)).map(lDev).join('')}${dv ? T('Total recebido', brl(pago)) + T('Total devolvido ao paciente', '− ' + brl(dv)) + T('Total pago, já sem as devoluções', brl(pago - dv)) : T('Total pago', brl(pago))}${T('Saldo em aberto', brl(sum(tr.filter(x => !x.pagoEm), 'valor')))}</table>`, { pacienteNome: null, rodape: `${p.nome} · Extrato financeiro · ${fmtDate(todayISO())}` });
};
DEMO_EXTRA.push((ps, t) => {
  Fin.lancarParcelas({ tipo: 'receita', descricao: 'Clareamento em consultório', categoria: 'Procedimentos', valor: 950, forma: 'Boleto', pacienteId: ps[4].id, parcelas: 3, venc: addMonths(addDays(t, -9), -1), pagoPrimeira: true });
  Fin.lancarParcelas({ tipo: 'receita', descricao: 'Lentes de contato dental (4 dentes)', categoria: 'Procedimentos', valor: 7200, forma: 'Cartão de crédito', pacienteId: ps[3].id, parcelas: 6, venc: addDays(t, -6), pagoPrimeira: true });
  [-2, -1].forEach(m => { const d = addMonths(t.slice(0, 8) + '10', m); DB.put('transactions', { tipo: 'despesa', descricao: 'Pró-labore', categoria: 'Pró-labore', valor: 4500, vencimento: d, pagoEm: d, forma: 'Transferência' }); });
});
