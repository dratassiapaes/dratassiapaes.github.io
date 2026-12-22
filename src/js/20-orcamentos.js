/* ======================= ORÇAMENTOS ======================= */
const ORC_ST = ['Em aberto', 'Aprovado', 'Em tratamento', 'Concluído', 'Recusado'];
const Orc = {
  subtotal: b => sum((b.itens || []).map(i => (+i.qtd || 1) * (+i.valor || 0))),
  desconto(b) { const st = this.subtotal(b); return b.descontoTipo === '%' ? st * (+b.desconto || 0) / 100 : +b.desconto || 0; },
  total(b) { return Math.max(0, this.subtotal(b) - this.desconto(b)); },
  pill: s => `<span class="pill ${{ 'Em aberto': 'info', Aprovado: 'ok', 'Em tratamento': 'warn', 'Concluído': 'ac', Recusado: 'err' }[s] || ''}">${esc(s)}</span>`,
  row(b, showP = true) { const venc = b.status === 'Em aberto' && b.validade && b.validade < todayISO(); return `<div class="li" onclick="App.editBudget('${b.id}')">${icon('file', 22)}<div class="grow"><div class="t">${showP ? esc(pacNome(b.pacienteId)) + ' · ' : ''}${esc((b.itens || []).map(i => i.nome).slice(0, 3).join(', ') || 'Orçamento')}</div><div class="s">${fmtDate(b.data)} · ${(b.itens || []).length} item(ns)${b.validade ? ` · validade ${fmtDate(b.validade)}` : ''}${venc ? ' <span class="err-t">(vencido)</span>' : ''}</div></div><b class="nowrap">${brl(this.total(b))}</b>${this.pill(b.status)}</div>`; },
  print(id) {
    const b = DB.get('budgets', id); const p = pac(b.pacienteId);
    printDoc('Orçamento / Plano de Tratamento', `<p><b>Paciente:</b> ${esc(p?.nome)} &nbsp; <b>Data:</b> ${fmtDate(b.data)} &nbsp; <b>Validade:</b> ${fmtDate(b.validade)}</p>
    <table><tr><th>Procedimento</th><th>Dente/Região</th><th style="width:50px">Qtd</th><th style="width:110px">Valor unit.</th><th style="width:110px">Total</th></tr>${b.itens.map(i => `<tr><td>${esc(i.nome)}</td><td>${esc(i.dente || '')}</td><td>${i.qtd}</td><td>${brl(i.valor)}</td><td>${brl(i.qtd * i.valor)}</td></tr>`).join('')}
    <tr><td colspan="4" style="text-align:right">Subtotal</td><td>${brl(this.subtotal(b))}</td></tr>${this.desconto(b) ? `<tr><td colspan="4" style="text-align:right">Desconto${b.descontoTipo === '%' ? ` (${b.desconto}%)` : ''}</td><td>- ${brl(this.desconto(b))}</td></tr>` : ''}<tr><th colspan="4" style="text-align:right">TOTAL</th><th>${brl(this.total(b))}</th></tr></table>
    ${b.condicoes ? `<p><b>Condições de pagamento:</b> ${esc(b.condicoes)}</p>` : ''}${b.obs ? `<p><b>Observações:</b> ${esc(b.obs)}</p>` : ''}
    <p style="font-size:10pt">Declaro estar de acordo com o plano de tratamento e os valores acima apresentados.</p>`, { pacienteNome: p?.nome, sigPaciente: b.assinatura });
  },
  wa(id) { const b = DB.get('budgets', id); const p = pac(b.pacienteId); openWA(p?.celular, fillTpl(S().msgs.orcamento, msgVars(p, { itens: b.itens.map(i => `• ${i.nome}${i.dente ? ' (' + i.dente + ')' : ''}${i.qtd > 1 ? ' x' + i.qtd : ''} — ${brl(i.qtd * i.valor)}`).join('\n'), total: brl(this.total(b)), condicoes: b.condicoes ? 'Condições: ' + b.condicoes : '', validade: fmtDate(b.validade) }))); },
};
Pages.orcamentos = {
  title: () => 'Orçamentos',
  render() {
    const all = DB.all('budgets'); const f = state.orcFiltro;
    const bs = all.filter(b => f === 'todos' || b.status === f).sort((a, b) => b.data.localeCompare(a.data));
    const tot = s => sum(all.filter(b => b.status === s).map(b => Orc.total(b)));
    const aprov = all.filter(b => ['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status)).length, dec = all.filter(b => b.status !== 'Em aberto').length;
    return `<div class="grid g4 mb">
      <div class="card kpi"><span class="lbl">Em aberto</span><span class="val">${brl(tot('Em aberto'))}</span><span class="sub">${all.filter(b => b.status === 'Em aberto').length} orçamento(s)</span></div>
      <div class="card kpi ok"><span class="lbl">Aprovados / em tratamento</span><span class="val">${brl(tot('Aprovado') + tot('Em tratamento'))}</span></div>
      <div class="card kpi p"><span class="lbl">Taxa de conversão</span><span class="val">${dec ? Math.round(aprov / dec * 100) : 0}%</span><span class="sub">${aprov} de ${dec} decididos</span></div>
      <div class="card kpi err"><span class="lbl">Recusados</span><span class="val">${brl(tot('Recusado'))}</span></div></div>
    <div class="toolbar"><div class="seg">${['todos', ...ORC_ST].map(s => `<button class="${f === s ? 'on' : ''}" onclick="state.orcFiltro='${s}';refresh()">${s === 'todos' ? 'Todos' : s}</button>`).join('')}</div><div class="grow"></div><button class="btn primary" onclick="App.editBudget()">${icon('plus', 18)} Novo orçamento</button></div>
    <div class="card" style="padding:6px 16px">${bs.length ? bs.map(b => Orc.row(b)).join('') : empty('Nenhum orçamento.', 'file')}</div>`;
  },
};
App.editBudget = (id, pre = {}) => {
  const b = id ? clone(DB.get('budgets', id)) : { data: todayISO(), validade: addDays(todayISO(), 30), status: 'Em aberto', itens: [], desconto: 0, descontoTipo: 'R$', condicoes: '', obs: '', ...pre };
  const m = UI.modal({ title: id ? 'Orçamento' : 'Novo orçamento', size: 'lg',
    body: `<div class="form">${patientSelect('pacienteId', b.pacienteId)}
      ${F.input('Data', 'data', b.data, { type: 'date', col: 'c4' })}${F.input('Validade', 'validade', b.validade, { type: 'date', col: 'c4' })}${F.select('Status', 'status', ORC_ST, b.status, { col: 'c4' })}
      <div class="sec-t">Itens do tratamento</div><div id="itens" data-skip></div>
      <div><button type="button" class="btn sm" id="addItem">${icon('plus', 16)} Adicionar procedimento</button></div>
      ${F.money('Desconto', 'desconto', b.desconto || '', { col: 'c4' })}${F.select('Tipo de desconto', 'descontoTipo', [['R$', 'R$ (valor)'], ['%', '% (percentual)']], b.descontoTipo, { col: 'c4' })}
      <div class="c4" style="display:flex;align-items:flex-end"><div class="total-box" style="width:100%"><span>Total</span><span id="orcTot"></span></div></div>
      ${F.input('Condições de pagamento', 'condicoes', b.condicoes, { ph: 'Ex.: entrada + 6x sem juros no cartão / 5% de desconto no Pix' })}
      ${F.textarea('Observações', 'obs', b.obs, { rows: 2 })}
      ${b.assinatura ? `<div><div class="muted small">Aceite assinado pelo paciente</div><img class="sig-img" src="${b.assinatura}"></div>` : ''}
    </div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir orçamento?', { danger: true, ok: 'Excluir' })) { DB.del('budgets', id); refresh(); } else return false; } }] : [],
    actions: [
      { icon: 'print', label: 'PDF', onClick: mm => { const s = save(mm); if (!s) return false; Orc.print(s.id); } },
      { icon: 'wa', label: 'Enviar', onClick: mm => { const s = save(mm); if (!s) return false; Orc.wa(s.id); } },
      { icon: 'pen', label: 'Assinar', onClick: async mm => { const s = save(mm); if (!s) return false; const sig = await signaturePad('Aceite do orçamento'); if (sig) { s.assinatura = sig; DB.put('budgets', s); refresh(); } } },
      ...(b.status === 'Em aberto' || !id ? [{ icon: 'check', label: 'Aprovar', cls: 'accent', onClick: mm => { const s = save(mm); if (!s) return false; App.approveBudget(s.id); } }] : []),
      { label: 'Salvar', cls: 'primary', onClick: mm => { if (!save(mm)) return false; UI.toast('Orçamento salvo'); } },
    ] });
  const box = $('#itens', m);
  const opts = procOptions();
  const addRow = (it = {}) => {
    const d = document.createElement('div'); d.className = 'item-row';
    d.innerHTML = `<label class="fld"><span>Procedimento</span><select class="i-proc"><option value="">— escolha —</option>${opts.map(([v, l]) => `<option value="${v}" ${v === it.procId ? 'selected' : ''}>${esc(l)}</option>`).join('')}<option value="_custom" ${it.procId === '_custom' ? 'selected' : ''}>Outro (descrever)</option></select><input class="i-nome ${it.procId === '_custom' ? '' : 'hide'}" placeholder="Descrição" value="${esc(it.procId === '_custom' ? it.nome : '')}" style="margin-top:4px"></label>
      <label class="fld"><span>Dente/Região</span><input class="i-dente" value="${esc(it.dente || '')}"></label><label class="fld"><span>Qtd</span><input class="i-qtd" type="number" min="1" value="${it.qtd || 1}"></label><label class="fld"><span>Valor unit.</span><input class="i-valor" type="number" step="0.01" inputmode="decimal" value="${it.valor ?? ''}"></label><button type="button" class="btn icon ghost i-del">${icon('trash', 18)}</button>`;
    $('.i-proc', d).onchange = e => { const pr = proc(e.target.value); $('.i-nome', d).classList.toggle('hide', e.target.value !== '_custom'); if (pr) $('.i-valor', d).value = pr.preco; recalc(); };
    $('.i-del', d).onclick = () => { d.remove(); recalc(); };
    $$('input', d).forEach(i => i.oninput = recalc);
    box.appendChild(d);
  };
  const readItens = () => $$('.item-row', box).map(d => { const pid = $('.i-proc', d).value; return { procId: pid, nome: pid === '_custom' ? $('.i-nome', d).value.trim() : proc(pid)?.nome || '', dente: $('.i-dente', d).value.trim(), qtd: +$('.i-qtd', d).value || 1, valor: num($('.i-valor', d).value) }; }).filter(i => i.procId && i.nome);
  const recalc = () => { const f = F.read(m); $('#orcTot', m).textContent = brl(Orc.total({ itens: readItens(), desconto: f.desconto, descontoTipo: f.descontoTipo })); };
  (b.itens.length ? b.itens : [{}]).forEach(addRow);
  $('#addItem', m).onclick = () => addRow();
  $('[name=desconto]', m).oninput = recalc; $('[name=descontoTipo]', m).onchange = recalc; recalc();
  function save(mm) {
    const f = F.read(mm); const itens = readItens();
    if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return null; }
    if (!itens.length) { UI.toast('Adicione ao menos um procedimento', 'err'); return null; }
    Object.assign(b, f, { itens, desconto: +f.desconto || 0 }); const s = DB.put('budgets', b); id = s.id; refresh(); return s;
  }
};
App.approveBudget = id => {
  const b = DB.get('budgets', id); const tot = Orc.total(b); const p = pac(b.pacienteId);
  UI.modal({ title: 'Aprovar orçamento — gerar parcelas', body: `<div class="total-box mb"><span>${esc(p?.nome)}</span><span>${brl(tot)}</span></div><div class="form">
    ${F.money('Entrada (R$)', 'entrada', '', { col: 'c6' })}${F.select('Forma da entrada', 'formaEntrada', S().formas.map(f => f.nome), 'Pix', { col: 'c6' })}
    ${F.input('Nº de parcelas do restante', 'parcelas', 1, { type: 'number', col: 'c4', attrs: 'min="1" max="48"' })}${F.select('Forma das parcelas', 'forma', S().formas.map(f => f.nome), 'Cartão de crédito', { col: 'c4' })}${F.input('1º vencimento', 'venc', todayISO(), { type: 'date', col: 'c4' })}
    ${F.check('Primeira parcela já foi paga', 'pagoPrimeira', false)}${F.check('Não lançar no financeiro (apenas aprovar)', 'semFin', false)}
    <div class="muted small">As parcelas aparecem em Financeiro → A receber e no financeiro do paciente.</div></div>`,
    actions: [{ label: 'Aprovar', cls: 'primary', icon: 'check', onClick: m => {
      const f = F.read(m); b.status = 'Aprovado'; b.aprovadoEm = todayISO(); DB.put('budgets', b);
      if (!f.semFin) {
        const ent = Math.min(+f.entrada || 0, tot);
        const base = { tipo: 'receita', categoria: 'Procedimentos', pacienteId: b.pacienteId, orcamentoId: b.id, descricao: 'Plano de tratamento — ' + (b.itens[0]?.nome || '') + (b.itens.length > 1 ? ` +${b.itens.length - 1}` : '') };
        if (ent > 0) Fin.lancarParcelas({ ...base, descricao: base.descricao + ' (entrada)', valor: ent, forma: f.formaEntrada, parcelas: 1, venc: todayISO(), pagoPrimeira: true });
        if (tot - ent > 0) Fin.lancarParcelas({ ...base, valor: tot - ent, forma: f.forma, parcelas: +f.parcelas || 1, venc: f.venc, pagoPrimeira: f.pagoPrimeira });
      }
      UI.toast('Orçamento aprovado 🎉'); refresh();
    } }] });
};
