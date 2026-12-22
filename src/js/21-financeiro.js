/* ======================= FINANCEIRO ======================= */
const Fin = {
  lancarParcelas({ tipo, descricao, categoria, valor, forma, pacienteId = '', parcelas = 1, venc, pagoPrimeira = false, orcamentoId = '', agendamentoId = '', obs = '' }) {
    const cents = Math.round(valor * 100), base = Math.floor(cents / parcelas); const grupo = parcelas > 1 ? uid() : '';
    for (let i = 0; i < parcelas; i++) {
      const v = (i === parcelas - 1 ? cents - base * (parcelas - 1) : base) / 100; const vc = addMonths(venc, i);
      DB.put('transactions', { tipo, descricao: descricao + (parcelas > 1 ? ` (${i + 1}/${parcelas})` : ''), categoria, valor: v, vencimento: vc, pagoEm: i === 0 && pagoPrimeira ? (vc > todayISO() ? todayISO() : vc) : null, forma, pacienteId, pacienteNome: pacienteId ? pacNome(pacienteId) : '', parcela: parcelas > 1 ? `${i + 1}/${parcelas}` : '', grupo, orcamentoId, agendamentoId, obs });
    }
  },
  taxa: forma => (S().formas.find(f => f.nome === forma) || {}).taxa || 0,
  status(x) { if (x.pagoEm) return `<span class="pill ok">${x.tipo === 'receita' ? 'Recebido' : 'Pago'}</span>`; if (x.vencimento < todayISO()) return '<span class="pill err">Vencido</span>'; if (x.vencimento === todayISO()) return '<span class="pill warn">Vence hoje</span>'; return '<span class="pill">Em aberto</span>'; },
  table(list, showP = true) {
    return `<table class="tbl"><thead><tr><th>Data</th><th>Descrição</th>${showP ? '<th class="hide-sm">Paciente</th>' : ''}<th class="hide-sm">Categoria</th><th class="hide-sm">Forma</th><th class="right">Valor</th><th>Status</th><th></th></tr></thead><tbody>${list.map(x => `<tr class="click" onclick="App.editTrans('${x.id}')"><td class="nowrap">${fmtDate(x.pagoEm || x.vencimento)}</td><td>${esc(x.descricao)}${x.pagoEm && x.pagoEm !== x.vencimento ? `<div class="tiny muted">venc. ${fmtDate(x.vencimento)}</div>` : ''}</td>${showP ? `<td class="hide-sm">${esc(x.pacienteNome || (x.pacienteId ? pacNome(x.pacienteId) : ''))}</td>` : ''}<td class="hide-sm small muted">${esc(x.categoria)}</td><td class="hide-sm small">${esc(x.forma || '')}</td><td class="right nowrap bold ${x.tipo === 'receita' ? 'ok-t' : 'err-t'}">${x.tipo === 'despesa' ? '-' : ''}${brl(x.valor)}</td><td>${this.status(x)}</td><td class="nowrap" onclick="event.stopPropagation()">${!x.pagoEm ? `<button class="btn sm" onclick="App.baixar('${x.id}')">${icon('check', 15)} Baixar</button>` : x.tipo === 'receita' ? `<button class="btn sm ghost icon" title="Recibo" onclick="App.reciboTrans('${x.id}')">${icon('print', 16)}</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
  },
};
Pages.financeiro = {
  title: () => 'Financeiro',
  render() {
    const ym = state.finMes, t = todayISO(), f = state.finFiltro;
    const all = DB.all('transactions');
    const doMes = all.filter(x => (x.pagoEm || x.vencimento || '').startsWith(ym) || (!x.pagoEm && x.vencimento?.startsWith(ym)));
    const rec = doMes.filter(x => x.tipo === 'receita' && x.pagoEm?.startsWith(ym)), desp = doMes.filter(x => x.tipo === 'despesa' && x.pagoEm?.startsWith(ym));
    const taxas = sum(rec.map(x => x.valor * this.tx(x.forma) / 100));
    const aRec = all.filter(x => x.tipo === 'receita' && !x.pagoEm && x.vencimento?.startsWith(ym)), aPag = all.filter(x => x.tipo === 'despesa' && !x.pagoEm && x.vencimento?.startsWith(ym));
    const venc = all.filter(x => !x.pagoEm && x.vencimento < t);
    let list = f === 'vencidos' ? venc : f === 'abertos' ? all.filter(x => !x.pagoEm) : doMes;
    if (f === 'receitas') list = list.filter(x => x.tipo === 'receita'); if (f === 'despesas') list = list.filter(x => x.tipo === 'despesa');
    list = [...list].sort((a, b) => (a.pagoEm || a.vencimento).localeCompare(b.pagoEm || b.vencimento));
    const porForma = {}; rec.forEach(x => porForma[x.forma || 'Outro'] = (porForma[x.forma || 'Outro'] || 0) + x.valor);
    const [y, mo] = ym.split('-').map(Number);
    return `<div class="toolbar"><div class="btns"><button class="btn icon" onclick="state.finMes=addMonths(state.finMes+'-01',-1).slice(0,7);refresh()">${icon('left')}</button><h3 style="min-width:150px;text-align:center">${MESES[mo - 1]} ${y}</h3><button class="btn icon" onclick="state.finMes=addMonths(state.finMes+'-01',1).slice(0,7);refresh()">${icon('right')}</button></div><div class="grow"></div>
      <button class="btn" onclick="App.exportFin()">${icon('download', 18)} <span class="hide-sm">CSV</span></button><button class="btn" style="color:var(--err)" onclick="App.editTrans(null,{tipo:'despesa'})">${icon('down', 18)} Despesa</button><button class="btn primary" onclick="App.editTrans(null,{tipo:'receita'})">${icon('up', 18)} Receita</button></div>
    <div class="grid g4 mb">
      <div class="card kpi ok"><span class="lbl">Recebido</span><span class="val">${brl(sum(rec, 'valor'))}</span><span class="sub">Líquido est. (taxas): ${brl(sum(rec, 'valor') - taxas)}</span></div>
      <div class="card kpi err"><span class="lbl">Despesas pagas</span><span class="val">${brl(sum(desp, 'valor'))}</span><span class="sub">A pagar no mês: ${brl(sum(aPag, 'valor'))}</span></div>
      <div class="card kpi ${sum(rec, 'valor') - sum(desp, 'valor') >= 0 ? 'p' : 'err'}"><span class="lbl">Saldo do mês</span><span class="val">${brl(sum(rec, 'valor') - sum(desp, 'valor'))}</span><span class="sub">Previsto: ${brl(sum(rec, 'valor') + sum(aRec, 'valor') - sum(desp, 'valor') - sum(aPag, 'valor'))}</span></div>
      <div class="card kpi warn"><span class="lbl">A receber no mês</span><span class="val">${brl(sum(aRec, 'valor'))}</span><span class="sub">${venc.length} lançamento(s) vencido(s) no total</span></div></div>
    <div class="grid"><div>
      <div class="toolbar"><div class="seg">${[['todos', 'Mês'], ['receitas', 'Receitas'], ['despesas', 'Despesas'], ['abertos', 'Em aberto (todos)'], ['vencidos', `Vencidos (${venc.length})`]].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="state.finFiltro='${k}';refresh()">${l}</button>`).join('')}</div></div>
      <div class="card tblwrap" style="padding:8px">${list.length ? Fin.table(list) : empty('Nenhum lançamento.', 'wallet')}</div></div>
      <div class="grid g2" style="align-content:start"><div class="card"><h3>${icon('money')} Recebido por forma</h3>${Object.keys(porForma).length ? Object.entries(porForma).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)}</span><b>${brl(v)}</b></div><div class="track"><div class="fill" style="width:${v / sum(rec, 'valor') * 100}%"></div></div></div>`).join('') : '<div class="muted small">Sem recebimentos.</div>'}</div>
      <div class="card"><h3>${icon('chart')} Despesas por categoria</h3>${desp.length ? Object.entries(desp.reduce((o, x) => (o[x.categoria] = (o[x.categoria] || 0) + x.valor, o), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)}</span><b>${brl(v)}</b></div><div class="track"><div class="fill" style="background:#c9a87e;width:${v / sum(desp, 'valor') * 100}%"></div></div></div>`).join('') : '<div class="muted small">Sem despesas pagas.</div>'}</div></div></div>`;
  },
  tx: f => Fin.taxa(f),
};
App.editTrans = (id, pre = {}) => {
  const x = id ? clone(DB.get('transactions', id)) : { tipo: 'receita', vencimento: todayISO(), pagoEm: todayISO(), forma: 'Pix', categoria: '', ...pre };
  const cats = t => (t === 'receita' ? S().catReceita : S().catDespesa);
  const m = UI.modal({ title: id ? 'Lançamento' : (x.tipo === 'receita' ? 'Nova receita' : 'Nova despesa'),
    body: `<div class="form">${F.select('Tipo', 'tipo', [['receita', 'Receita (entrada)'], ['despesa', 'Despesa (saída)']], x.tipo, { col: 'c6' })}${F.select('Categoria', 'categoria', cats(x.tipo), x.categoria, { col: 'c6' })}
      ${F.input('Descrição *', 'descricao', x.descricao, { ph: x.tipo === 'receita' ? 'Ex.: Toxina botulínica' : 'Ex.: Aluguel de outubro' })}
      ${F.money('Valor total (R$) *', 'valor', x.valor ?? '', { col: 'c6' })}${F.select('Forma de pagamento', 'forma', S().formas.map(f => f.nome), x.forma, { col: 'c6' })}
      ${F.input('Vencimento', 'vencimento', x.vencimento, { type: 'date', col: 'c6' })}<div class="c6 fld"><span>Pagamento</span><div style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="_pago" ${x.pagoEm ? 'checked' : ''}><input type="date" name="pagoEm" value="${x.pagoEm || todayISO()}" style="flex:1"></div></div>
      ${patientSelect('pacienteId', x.pacienteId)}
      ${id ? '' : `${F.input('Parcelar em (vezes)', '_parc', 1, { type: 'number', col: 'c6', attrs: 'min="1" max="48"' })}${F.input('Repetir mensalmente (meses)', '_rep', 1, { type: 'number', col: 'c6', attrs: 'min="1" max="36"' })}<div class="muted tiny">Parcelar divide o valor; repetir cria o mesmo valor todo mês (ex.: aluguel).</div>`}
      ${x.parcela ? `<div class="muted small">Parcela ${esc(x.parcela)}</div>` : ''}
      ${F.textarea('Observações', 'obs', x.obs, { rows: 2 })}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { const grp = x.grupo && DB.all('transactions').filter(t => t.grupo === x.grupo && !t.pagoEm && t.id !== x.id).length; if (!(await UI.confirm('Excluir este lançamento?', { danger: true, ok: 'Excluir' }))) return false; DB.del('transactions', id); if (grp && await UI.confirm(`Excluir também as outras ${grp} parcela(s) em aberto deste parcelamento?`, { danger: true, ok: 'Excluir parcelas' })) DB.all('transactions').filter(t => t.grupo === x.grupo && !t.pagoEm).forEach(t => DB.del('transactions', t.id)); refresh(); } }] : [],
    actions: [...(id && x.tipo === 'receita' && !x.pagoEm && x.pacienteId ? [{ icon: 'wa', label: 'Cobrar', onClick: () => { const p = pac(x.pacienteId); openWA(p?.celular, fillTpl(S().msgs.cobranca, msgVars(p, { valor: brl(x.valor), vencimento: fmtDate(x.vencimento), descricao: x.descricao }))); return false; } }] : []), { label: 'Salvar', cls: 'primary', onClick: mm => {
      const f = F.read(mm); if (!f.descricao || !(f.valor > 0)) { UI.toast('Informe descrição e valor', 'err'); return false; }
      const pago = f._pago; const parc = +f._parc || 1, rep = +f._rep || 1; ['_pago', '_parc', '_rep'].forEach(k => delete f[k]);
      f.pagoEm = pago ? (f.pagoEm || todayISO()) : null; f.pacienteNome = f.pacienteId ? pacNome(f.pacienteId) : '';
      if (id) DB.put('transactions', { ...x, ...f });
      else if (parc > 1) Fin.lancarParcelas({ ...f, parcelas: parc, venc: f.vencimento, pagoPrimeira: pago });
      else for (let i = 0; i < rep; i++) DB.put('transactions', { ...f, vencimento: addMonths(f.vencimento, i), pagoEm: i === 0 ? f.pagoEm : null, descricao: f.descricao + (rep > 1 ? ` (${i + 1}/${rep})` : '') });
      UI.toast('Lançamento salvo'); refresh();
    } }] });
  $('[name=tipo]', m).onchange = e => { $('[name=categoria]', m).innerHTML = cats(e.target.value).map(c => `<option>${esc(c)}</option>`).join(''); };
};
App.baixar = id => {
  const x = DB.get('transactions', id);
  UI.modal({ title: `Baixar ${x.tipo === 'receita' ? 'recebimento' : 'pagamento'}`, size: 'sm', body: `<div class="total-box mb"><span>${esc(x.descricao)}</span><span>${brl(x.valor)}</span></div><div class="form">${F.input('Data do pagamento', 'pagoEm', todayISO(), { type: 'date', col: 'c6' })}${F.select('Forma', 'forma', S().formas.map(f => f.nome), x.forma, { col: 'c6' })}${F.money('Valor pago', 'valor', x.valor)}</div>`,
    actions: [{ label: 'Confirmar', cls: 'primary', icon: 'check', onClick: m => { const f = F.read(m); const resto = +(x.valor - f.valor).toFixed(2); Object.assign(x, f); DB.put('transactions', x); if (resto > 0.009) DB.put('transactions', { ...x, id: undefined, valor: resto, pagoEm: null, descricao: x.descricao + ' (saldo)' }); UI.toast('Baixa registrada'); refresh(); } }] });
};
App.exportFin = () => {
  const rows = [['Tipo', 'Descrição', 'Categoria', 'Paciente', 'Forma', 'Vencimento', 'Pago em', 'Valor', 'Parcela']];
  DB.all('transactions').sort((a, b) => a.vencimento.localeCompare(b.vencimento)).forEach(x => rows.push([x.tipo, x.descricao, x.categoria, x.pacienteNome || '', x.forma, fmtDate(x.vencimento), fmtDate(x.pagoEm), numBR(x.valor), x.parcela || '']));
  downloadFile(`financeiro-${todayISO()}.csv`, toCSV(rows), 'text/csv');
};
function extenso(v) {
  v = Math.round(v * 100) / 100; const int = Math.floor(v), cent = Math.round((v - int) * 100);
  const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const tri = n => { if (!n) return ''; if (n === 100) return 'cem'; const c = Math.floor(n / 100), r = n % 100, p = []; if (c) p.push(C[c]); if (r) p.push(r < 20 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' e ' + U[r % 10] : '')); return p.join(' e '); };
  const grp = n => { const mi = Math.floor(n / 1e6), mil = Math.floor(n % 1e6 / 1000), r = n % 1000, p = []; if (mi) p.push(mi === 1 ? 'um milhão' : tri(mi) + ' milhões'); if (mil) p.push(mil === 1 ? 'mil' : tri(mil) + ' mil'); if (r) p.push(tri(r)); return p.reduce((a, c, i) => i ? a + ((i === p.length - 1 && r && (r < 100 || r % 100 === 0)) ? ' e ' : ' ') + c : c, ''); };
  let s = int ? grp(int) + (int === 1 ? ' real' : int % 1e6 === 0 ? ' de reais' : ' reais') : '';
  if (cent) s += (int ? ' e ' : '') + tri(cent) + (cent === 1 ? ' centavo' : ' centavos');
  return s || 'zero real';
}
App.reciboTrans = id => {
  const x = DB.get('transactions', id); const p = x.pacienteId ? pac(x.pacienteId) : null; const c = S().clinica;
  printDoc('Recibo', `<p style="text-align:right;font-size:16pt"><b>${brl(x.valor)}</b></p><p>Recebi de <b>${esc(p?.nome || x.pacienteNome || '____________________')}</b>${p?.cpf ? `, CPF ${esc(p.cpf)}` : ''}, a importância de <b>${brl(x.valor)}</b> (${extenso(x.valor)}), referente a <b>${esc(x.descricao)}</b>, paga em ${fmtDate(x.pagoEm)} via ${esc(x.forma || '—')}.</p><p>Para clareza, firmo o presente recibo.</p><p>${esc(c.cidade || '')}, ${dataExtenso(x.pagoEm || todayISO())}.</p>`, { pacienteNome: null });
};
App.recibo = pid => {
  const p = pac(pid); const tr = DB.all('transactions').filter(x => x.pacienteId === pid && x.tipo === 'receita').sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  printDoc('Extrato Financeiro do Paciente', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Emitido em:</b> ${fmtDate(todayISO())}</p><table><tr><th>Vencimento</th><th>Descrição</th><th>Valor</th><th>Situação</th></tr>${tr.map(x => `<tr><td>${fmtDate(x.vencimento)}</td><td>${esc(x.descricao)}</td><td>${brl(x.valor)}</td><td>${x.pagoEm ? 'Pago em ' + fmtDate(x.pagoEm) : 'Em aberto'}</td></tr>`).join('')}<tr><th colspan="2">Total pago</th><th colspan="2">${brl(sum(tr.filter(x => x.pagoEm), 'valor'))}</th></tr><tr><th colspan="2">Saldo em aberto</th><th colspan="2">${brl(sum(tr.filter(x => !x.pagoEm), 'valor'))}</th></tr></table>`, { pacienteNome: null });
};
