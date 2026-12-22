/* ======================= AGENDA ======================= */
Pages.agenda = {
  title: () => 'Agenda',
  render() {
    if (!state.agView) state.agView = innerWidth < 760 ? 'dia' : 'semana';
    const d = state.agDate, v = state.agView;
    let titulo;
    if (v === 'dia') titulo = fmtDiaSemana(d);
    else if (v === 'semana') { const ds = Agenda.weekDays(d); titulo = `${parseISO(ds[0]).getDate()} ${MES_C[parseISO(ds[0]).getMonth()]} – ${parseISO(ds[ds.length - 1]).getDate()} ${MES_C[parseISO(ds[ds.length - 1]).getMonth()]} ${ds[0].slice(0, 4)}`; }
    else titulo = `${MESES[parseISO(d).getMonth()]} ${d.slice(0, 4)}`;
    return `<div class="toolbar">
      <div class="btns"><button class="btn icon" onclick="Agenda.nav(-1)">${icon('left')}</button><button class="btn" onclick="state.agDate=todayISO();refresh()">Hoje</button><button class="btn icon" onclick="Agenda.nav(1)">${icon('right')}</button></div>
      <h3 class="grow" style="font-size:18px;text-transform:capitalize">${titulo}</h3>
      <input type="date" value="${d}" style="width:auto" onchange="if(this.value){state.agDate=this.value;refresh()}">
      <div class="seg">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['lista', 'Lista']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" onclick="state.agView='${k}';refresh()">${l}</button>`).join('')}</div>
      <button class="btn" onclick="App.newBlock()">${icon('lock', 18)} <span class="hide-sm">Bloquear</span></button>
      <button class="btn primary" onclick="App.newAppt()">${icon('plus', 18)} Agendar</button>
    </div>
    <div class="btns mb small">${STATUS_AG.map(s => `<span class="pill" style="gap:6px"><i class="dot ${stCls(s)}" style="border:2px solid"></i>${s}</span>`).join('')}</div>
    ${v === 'lista' ? Agenda.list() : v === 'mes' ? Agenda.month() : Agenda.grid(v === 'dia' ? [d] : Agenda.weekDays(d))}`;
  },
  after() { const nowEl = $('.ag-now'); if (nowEl) nowEl.scrollIntoView({ block: 'center' }); },
};
const Agenda = {
  SLOT_H: 46,
  weekDays(d) { const dt = parseISO(d); const st = S().agenda.semanaInicio ?? 1; const off = (dt.getDay() - st + 7) % 7; const s = addDays(d, -off); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(s, i)).filter(x => S().agenda.dias.includes(parseISO(x).getDay()) || x === d); },
  nav(n) { const v = state.agView; state.agDate = v === 'mes' ? addMonths(state.agDate, n) : addDays(state.agDate, n * (v === 'dia' ? 1 : v === 'lista' ? 30 : 7)); refresh(); },
  of: d => DB.all('appointments').filter(a => a.data === d),
  grid(days) {
    const cfg = S().agenda, st = hm2min(cfg.inicio), en = hm2min(cfg.fim), slot = +cfg.slot || 30, H = this.SLOT_H;
    let mi = st, ma = en; days.forEach(d => this.of(d).forEach(a => { mi = Math.min(mi, hm2min(a.hora)); ma = Math.max(ma, hm2min(a.hora) + (+a.duracao || slot)); }));
    mi = Math.floor(mi / 60) * 60; ma = Math.ceil(ma / 60) * 60;
    const rows = (ma - mi) / slot, height = rows * H;
    let hours = ''; for (let m = mi; m < ma; m += 60) hours += `<div style="top:${(m - mi) / slot * H + 48}px">${min2hm(m)}</div>`;
    let lines = ''; for (let i = 0; i < rows; i++) lines += `<div class="ag-line ${((mi + i * slot) % 60) ? 'half' : ''}" style="top:${i * H}px"></div>`;
    const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), t = todayISO();
    const cols = days.map(d => {
      const evs = this.of(d).map(a => ({ a, s: hm2min(a.hora), e: hm2min(a.hora) + Math.max(+a.duracao || slot, 15) }));
      layoutEvents(evs);
      const dt = parseISO(d);
      return `<div class="ag-col ${d === t ? 'today' : ''}"><div class="ag-head" onclick="state.agDate='${d}';state.agView='dia';refresh()">${DIAS_C[dt.getDay()]}<b>${dt.getDate()}</b></div>
        <div class="ag-body" style="height:${height}px" onclick="Agenda.click(event,'${d}',${mi},${slot})">${lines}
        ${d === t && nowMin >= mi && nowMin <= ma ? `<div class="ag-now" style="top:${(nowMin - mi) / slot * H}px"></div>` : ''}
        ${evs.map(({ a, s, e, col, ncol }) => { const p = pac(a.pacienteId); const h = (e - s) / slot * H - 3; return `<div class="ev ${a.bloqueio ? 'st-Bloqueio' : stCls(a.status)}" style="top:${(s - mi) / slot * H + 1}px;height:${h}px;left:calc(${col / ncol * 100}% + 3px);width:calc(${100 / ncol}% - 6px)" onclick="event.stopPropagation();App.editAppt('${a.id}')"><b>${a.hora} ${esc(a.bloqueio ? '🔒 ' + (a.obs || 'Bloqueado') : p?.nome || '—')}</b>${h > 34 ? `<span>${esc(procNames(a.procedimentos))}</span>` : ''}</div>`; }).join('')}
        </div></div>`;
    }).join('');
    return `<div class="ag-wrap"><div class="ag-hours" style="height:${height + 48}px">${hours}</div><div class="ag-cols">${cols}</div></div>`;
  },
  click(e, d, mi, slot) { const r = e.currentTarget.getBoundingClientRect(); const m = mi + Math.floor((e.clientY - r.top) / this.SLOT_H) * slot; App.newAppt({ data: d, hora: min2hm(m) }); },
  month() {
    const d = parseISO(state.agDate); const first = new Date(d.getFullYear(), d.getMonth(), 1); const st = S().agenda.semanaInicio ?? 1;
    const start = addDays(iso(first), -((first.getDay() - st + 7) % 7)); const t = todayISO();
    let html = '<div class="month">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="mh">${DIAS_C[(st + i) % 7]}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const day = addDays(start, i); const dd = parseISO(day); if (i === 35 && dd.getMonth() !== d.getMonth()) break;
      const evs = this.of(day).filter(a => a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora));
      html += `<div class="md ${dd.getMonth() !== d.getMonth() ? 'out' : ''} ${day === t ? 'today' : ''}" onclick="state.agDate='${day}';state.agView='dia';refresh()"><span class="n">${dd.getDate()}</span>${evs.slice(0, 3).map(a => `<div class="e ${a.bloqueio ? 'st-Bloqueio' : stCls(a.status)}">${a.hora} ${esc((a.bloqueio ? a.obs : pac(a.pacienteId)?.nome || '').split(' ')[0])}</div>`).join('')}${evs.length > 3 ? `<div class="tiny muted">+${evs.length - 3}</div>` : ''}</div>`;
    }
    return html + '</div>';
  },
  list() {
    const d = state.agDate; const fim = addDays(d, 30);
    const ags = DB.all('appointments').filter(a => a.data >= d && a.data <= fim).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
    if (!ags.length) return `<div class="card">${empty('Nenhum agendamento nos próximos 30 dias a partir desta data.', 'calendar')}</div>`;
    let cur = '', html = '<div class="card">';
    ags.forEach(a => { if (a.data !== cur) { cur = a.data; html += `<div class="ag-day-title">${fmtDiaSemana(a.data)}</div>`; } const p = pac(a.pacienteId); html += `<div class="ag-item ${a.bloqueio ? 'st-Bloqueio' : stCls(a.status)}" onclick="App.editAppt('${a.id}')"><span class="h">${a.hora}</span><div class="grow"><div class="bold">${esc(a.bloqueio ? '🔒 ' + (a.obs || 'Bloqueado') : p?.nome || '—')}</div><div class="small">${esc(procNames(a.procedimentos))} · ${a.duracao} min</div></div>${a.bloqueio ? '' : statusPill(a.status)}</div>`; });
    return html + '</div>';
  },
};
function layoutEvents(evts) {
  evts.sort((a, b) => a.s - b.s || b.e - a.e);
  const clusters = []; let cur = [], end = -1;
  for (const ev of evts) { if (ev.s >= end && cur.length) { clusters.push(cur); cur = []; } cur.push(ev); end = Math.max(end, ev.e); }
  if (cur.length) clusters.push(cur);
  for (const cl of clusters) { const cols = []; for (const ev of cl) { let i = cols.findIndex(e => e <= ev.s); if (i < 0) { i = cols.length; cols.push(0); } cols[i] = ev.e; ev.col = i; } cl.forEach(ev => ev.ncol = cols.length); }
}

App.newAppt = (pre = {}) => App.editAppt(null, pre);
App.editAppt = (id, pre = {}) => {
  const a = id ? clone(DB.get('appointments', id)) : { data: state.agDate, hora: '09:00', duracao: S().agenda.duracao, status: 'Agendado', procedimentos: [], valor: '', ...pre };
  if (a.bloqueio) return App.newBlock(a);
  const p = pac(a.pacienteId);
  const m = UI.modal({
    title: id ? 'Agendamento' : 'Novo agendamento', size: 'lg',
    body: `${p ? alergiaAlerta(p) : ''}<div class="form">
      ${patientSelect('pacienteId', a.pacienteId)}
      ${F.input('Data', 'data', a.data, { type: 'date', col: 'c4' })}${F.input('Horário', 'hora', a.hora, { type: 'time', col: 'c4', attrs: 'step="300"' })}${F.input('Duração (min)', 'duracao', a.duracao, { type: 'number', col: 'c4', attrs: 'step="5" min="5"' })}
      <div class="fld"><span>Procedimentos</span>${procCheckList('procedimentos', a.procedimentos)}</div>
      ${F.money('Valor previsto (R$)', 'valor', a.valor, { col: 'c4' })}${F.select('Status', 'status', STATUS_AG, a.status, { col: 'c4' })}
      ${id ? '' : F.select('Repetir', 'repetir', [['', 'Não repetir'], ['7', 'Toda semana'], ['14', 'A cada 15 dias'], ['30', 'Todo mês']], '', { col: 'c4' })}
      ${id ? '' : F.input('Nº de sessões', 'vezes', 1, { type: 'number', col: 'c4', attrs: 'min="1" max="52"' })}
      ${F.textarea('Observações', 'obs', a.obs, { rows: 2 })}
    </div>${id && a.pacienteId ? `<div class="btns mt">
      <button class="btn wa sm" onclick="App.waAppt('${id}','confirmacao')">${icon('wa', 16)} Confirmar via WhatsApp</button>
      <button class="btn sm" onclick="App.waAppt('${id}','lembrete')">${icon('clock', 16)} Lembrete</button>
      <a class="btn sm" href="#/paciente/${a.pacienteId}" onclick="UI.close()">${icon('user', 16)} Ficha do paciente</a></div>` : ''}`,
    left: id ? [{ icon: 'trash', cls: 'ghost err-t', onClick: async () => { if (await UI.confirm('Excluir este agendamento?', { danger: true, ok: 'Excluir' })) { DB.del('appointments', id); refresh(); UI.toast('Agendamento excluído'); } else return false; } }] : [],
    actions: [
      ...(id && a.status !== 'Atendido' ? [{ label: 'Concluir atendimento', cls: 'accent', icon: 'check', onClick: mm => { const r = save(mm); if (r === false) return false; App.finishAppt(r.id); } }] : []),
      { label: 'Salvar', cls: 'primary', onClick: mm => { if (save(mm) === false) return false; } },
    ],
  });
  const recalc = () => { const cks = $$('input[name="procedimentos[]"]:checked', m); const v = sum(cks.map(c => +c.dataset.preco)); const dur = sum(cks.map(c => +c.dataset.dur)); if (cks.length) { $('[name=valor]', m).value = v; if (!id || !a._durTouched) $('[name=duracao]', m).value = dur || S().agenda.duracao; } };
  $$('input[name="procedimentos[]"]', m).forEach(c => c.addEventListener('change', recalc));
  function save(mm) {
    const f = F.read(mm);
    if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return false; }
    if (!f.data || !f.hora) { UI.toast('Informe data e horário', 'err'); return false; }
    const obj = { ...a, ...f, duracao: +f.duracao || 30, valor: f.valor === '' ? 0 : f.valor }; delete obj.repetir; delete obj.vezes;
    const s = hm2min(obj.hora), e = s + obj.duracao;
    const conf = DB.all('appointments').find(x => x.id !== obj.id && x.data === obj.data && x.status !== 'Cancelado' && hm2min(x.hora) < e && hm2min(x.hora) + (+x.duracao || 30) > s);
    if (conf && !mm._confOk) { UI.toast(`Conflito com ${conf.bloqueio ? 'bloqueio' : pacNome(conf.pacienteId)} às ${conf.hora}. Toque em salvar novamente para manter.`, 'err'); mm._confOk = true; return false; }
    const saved = DB.put('appointments', obj);
    const n = +f.vezes || 1;
    if (!id && f.repetir && n > 1) for (let i = 1; i < n; i++) { const c = clone(obj); delete c.id; c.data = f.repetir === '30' ? addMonths(obj.data, i) : addDays(obj.data, i * +f.repetir); c.status = 'Agendado'; c.obs = `${obj.obs ? obj.obs + ' · ' : ''}Sessão ${i + 1}/${n}`; DB.put('appointments', c); }
    if (!id && n > 1) { saved.obs = `${obj.obs ? obj.obs + ' · ' : ''}Sessão 1/${n}`; DB.put('appointments', saved); }
    UI.toast(id ? 'Agendamento atualizado' : n > 1 ? `${n} sessões agendadas` : 'Agendamento criado');
    refresh(); return saved;
  }
};
App.waAppt = (id, tipo) => { const a = DB.get('appointments', id); const p = pac(a.pacienteId); openWA(p?.celular, fillTpl(S().msgs[tipo], msgVars(p, { data: fmtDiaSemana(a.data), hora: a.hora, procedimento: procNames(a.procedimentos) || 'consulta' }))); };
App.newBlock = (a = null) => {
  a = a || { data: state.agDate, hora: '12:00', duracao: 60, bloqueio: true, status: 'Agendado', obs: 'Almoço' };
  UI.modal({ title: 'Bloquear horário', size: 'sm', body: `<div class="form">${F.input('Motivo', 'obs', a.obs, { ph: 'Almoço, curso, compromisso...' })}${F.input('Data', 'data', a.data, { type: 'date', col: 'c6' })}${F.input('Início', 'hora', a.hora, { type: 'time', col: 'c3' })}${F.input('Duração (min)', 'duracao', a.duracao, { type: 'number', col: 'c3' })}</div>`,
    left: a.id ? [{ icon: 'trash', cls: 'ghost', onClick: () => { DB.del('appointments', a.id); refresh(); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); DB.put('appointments', { ...a, ...f, duracao: +f.duracao || 30, bloqueio: true }); refresh(); UI.toast('Horário bloqueado'); } }] });
};
App.finishAppt = id => {
  const a = DB.get('appointments', id); const p = pac(a.pacienteId); const t = todayISO();
  const formas = S().formas.map(f => f.nome);
  UI.modal({
    title: 'Concluir atendimento', size: 'lg',
    body: `<div class="alert info">${icon('user')}<div><b>${esc(p?.nome)}</b> · ${fmtDate(a.data)} ${a.hora} · ${esc(procNames(a.procedimentos) || 'Atendimento')}</div></div>
    <div class="form">
      <div class="sec-t">Evolução clínica (prontuário)</div>
      ${F.check('Registrar evolução no prontuário', 'regEvol', true)}
      ${F.input('Dente / região', 'regiao', '', { col: 'c6', ph: 'Ex.: 11, 21 · glabela · lábios' })}${F.input('Profissional', 'profissional', S().clinica.profissional, { col: 'c6' })}
      ${F.textarea('Descrição do procedimento', 'descricao', (procNames(a.procedimentos) ? procNames(a.procedimentos) + ' realizado. ' : '') + 'Paciente orientado(a) quanto aos cuidados pós-procedimento.', { rows: 3 })}
      <div class="fld"><span>Produtos utilizados (baixa automática do estoque)</span><div id="prodRows"></div><button type="button" class="btn sm" style="align-self:flex-start" onclick="App.addProdRow(this.closest('.modal'))">${icon('plus', 16)} Adicionar produto</button></div>
      <div class="sec-t">Pagamento</div>
      ${F.check('Lançar recebimento no financeiro', 'regPag', +a.valor > 0)}
      ${F.money('Valor (R$)', 'valor', a.valor || '', { col: 'c4' })}${F.select('Forma de pagamento', 'forma', formas, 'Pix', { col: 'c4' })}${F.select('Situação', 'pago', [['1', 'Pago agora'], ['0', 'A receber']], '1', { col: 'c4' })}
      ${F.input('Parcelas', 'parcelas', 1, { type: 'number', col: 'c4', attrs: 'min="1" max="24"' })}${F.input('1º vencimento', 'venc', t, { type: 'date', col: 'c4' })}
    </div>`,
    actions: [{ label: 'Concluir', cls: 'primary', icon: 'check', onClick: m => {
      const f = F.read(m);
      a.status = 'Atendido'; DB.put('appointments', a);
      const produtos = App.readProdRows(m);
      if (f.regEvol) {
        const rec = DB.put('records', { pacienteId: a.pacienteId, data: a.data, procedimentoId: a.procedimentos[0] || '', procedimentos: a.procedimentos, regiao: f.regiao, descricao: f.descricao, profissional: f.profissional, produtos, agendamentoId: a.id });
        produtos.forEach(pr => Stock.saida(pr.produtoId, { qtd: pr.qtd, lote: pr.lote, pacienteId: a.pacienteId, motivo: 'Uso em atendimento', ref: rec.id, data: a.data }));
      }
      if (f.regPag && f.valor > 0) Fin.lancarParcelas({ tipo: 'receita', descricao: procNames(a.procedimentos) || 'Atendimento', categoria: 'Procedimentos', valor: f.valor, forma: f.forma, pacienteId: a.pacienteId, parcelas: +f.parcelas || 1, venc: f.venc || t, pagoPrimeira: f.pago === '1', agendamentoId: a.id });
      UI.toast('Atendimento concluído ✔'); refresh();
    } }],
  });
};
App.addProdRow = (m, r = {}) => {
  const box = $('#prodRows', m); const d = document.createElement('div'); d.className = 'item-row'; d.style.gridTemplateColumns = 'minmax(0,2fr) minmax(0,1fr) 90px 40px';
  d.innerHTML = `${F.select('Produto', 'pr_id', prodOptions(), r.produtoId, { empty: '— produto —', attrs: 'data-skip' })}${F.input('Lote', 'pr_lote', r.lote || '', { attrs: 'data-skip list="lotes-' + uid() + '"' })}${F.input('Qtd', 'pr_qtd', r.qtd || 1, { type: 'number', attrs: 'data-skip step="0.01" min="0"' })}<button type="button" class="btn icon ghost" onclick="this.parentNode.remove()">${icon('trash', 18)}</button>`;
  $$('[name]', d).forEach(i => i.setAttribute('data-skip', ''));
  d.setAttribute('data-skip', '');
  const sel = $('select', d), lot = $('[name=pr_lote]', d);
  const dl = document.createElement('datalist'); dl.id = lot.getAttribute('list'); d.appendChild(dl);
  sel.onchange = () => { const p = DB.get('products', sel.value); dl.innerHTML = (p?.lotes || []).filter(l => l.qtd > 0 && l.lote).map(l => `<option value="${esc(l.lote)}">${esc(l.lote)} · val ${fmtDate(l.validade)} · ${numBR(l.qtd)}</option>`).join(''); const l1 = (p?.lotes || []).filter(l => l.qtd > 0).sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9'))[0]; if (l1 && !lot.value) lot.value = l1.lote || ''; };
  if (r.produtoId) sel.onchange();
  box.appendChild(d);
};
App.readProdRows = m => $$('#prodRows .item-row', m).map(r => ({ produtoId: $('select', r).value, lote: $('[name=pr_lote]', r).value.trim(), qtd: num($('[name=pr_qtd]', r).value) })).filter(x => x.produtoId && x.qtd > 0).map(x => ({ ...x, nome: DB.get('products', x.produtoId)?.nome }));
