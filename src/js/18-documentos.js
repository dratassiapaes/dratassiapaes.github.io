/* ---------- Abas: orçamentos, financeiro, documentos e agenda do paciente ---------- */
PT.orcamentos = p => {
  const bs = DB.all('budgets').filter(b => b.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  return `<div class="toolbar"><div class="grow"></div><button class="btn primary" onclick="App.editBudget(null,{pacienteId:'${p.id}'})">${icon('plus', 18)} Novo orçamento</button></div><div class="card" style="padding:6px 16px">${bs.length ? bs.map(b => Orc.row(b, false)).join('') : empty('Nenhum orçamento.', 'file')}</div>`;
};
PT.financeiro = p => {
  const tr = DB.all('transactions').filter(x => x.pacienteId === p.id).sort((a, b) => (b.vencimento || '').localeCompare(a.vencimento || ''));
  const pago = sum(tr.filter(x => x.tipo === 'receita' && x.pagoEm), 'valor'), aber = sum(tr.filter(x => x.tipo === 'receita' && !x.pagoEm), 'valor');
  return `<div class="grid g3 mb"><div class="card kpi ok"><span class="lbl">Pago</span><span class="val">${brl(pago)}</span></div><div class="card kpi warn"><span class="lbl">Em aberto</span><span class="val">${brl(aber)}</span></div><div class="card kpi"><span class="lbl">Lançamentos</span><span class="val">${tr.length}</span></div></div>
  <div class="toolbar"><div class="grow"></div>${aber > 0 ? `<button class="btn" onclick="App.recibo('${p.id}')">${icon('print', 18)} Extrato</button>` : ''}<button class="btn primary" onclick="App.editTrans(null,{tipo:'receita',pacienteId:'${p.id}'})">${icon('plus', 18)} Lançar recebimento</button></div>
  <div class="card tblwrap">${tr.length ? Fin.table(tr) : empty('Nenhum lançamento financeiro.', 'wallet')}</div>`;
};
PT.agenda = p => {
  const ags = DB.all('appointments').filter(a => a.pacienteId === p.id).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  return `<div class="toolbar"><div class="grow muted small">${ags.length} agendamento(s) · ${ags.filter(a => a.status === 'Faltou').length} falta(s)</div><button class="btn primary" onclick="App.newAppt({pacienteId:'${p.id}'})">${icon('plus', 18)} Agendar</button></div>
  <div class="card">${ags.length ? ags.map(a => `<div class="ag-item ${stCls(a.status)}" onclick="App.editAppt('${a.id}')"><span class="h">${fmtDate(a.data)}</span><div class="grow"><b>${a.hora}</b> · ${esc(procNames(a.procedimentos) || '—')}</div>${statusPill(a.status)}</div>`).join('') : empty('Nenhum agendamento.', 'calendar')}</div>`;
};
PT.documentos = p => {
  const ds = DB.all('documents').filter(d => d.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  return `<div class="toolbar"><div class="grow muted small">Receitas, atestados, termos de consentimento, contratos e orientações — com assinatura do paciente na tela.</div><button class="btn primary" onclick="Docs.novo('${p.id}')">${icon('plus', 18)} Novo documento</button></div>
  <div class="card" style="padding:6px 16px">${ds.length ? ds.map(d => `<div class="li" onclick="Docs.edit('${d.id}')">${icon('file', 22)}<div class="grow"><div class="t">${esc(d.titulo)}</div><div class="s">${fmtDate(d.data)} · ${esc(d.tipo)}</div></div>${d.assinatura ? '<span class="pill ok">Assinado</span>' : '<span class="pill">Sem assinatura</span>'}</div>`).join('') : empty('Nenhum documento emitido.', 'file')}</div>`;
};
const Docs = {
  vars(p, extra = {}) { const c = S().clinica; return { paciente: p.nome, cpf: p.cpf || '___.___.___-__', rg: p.rg || '', nascimento: fmtDate(p.nascimento), data: fmtDate(todayISO()), data_extenso: dataExtenso(todayISO()), profissional: c.profissional ? [c.titulo, c.profissional].join(' ').trim() : '____________________', cro: c.cro || 'CRO ________', clinica: c.nome, cidade: c.cidade || '', telefone: c.telefone || '', procedimento: '________________', ...extra }; },
  novo(pid) {
    const tpls = S().docs;
    UI.modal({ title: 'Novo documento', body: `<div class="sheet-menu">${tpls.map(t => `<a href="javascript:void 0" onclick="UI.close();Docs.edit(null,'${pid}','${t.id}')">${icon('file')}<span style="flex:1">${esc(t.titulo)}</span><span class="pill">${esc(t.tipo)}</span></a>`).join('')}<a href="javascript:void 0" onclick="UI.close();Docs.edit(null,'${pid}','')">${icon('edit')}<span>Documento em branco</span></a></div>` });
  },
  edit(id, pid, tplId) {
    let d;
    if (id) d = clone(DB.get('documents', id));
    else { const t = S().docs.find(x => x.id === tplId) || { tipo: 'Outro', titulo: 'Documento', texto: '' }; const p = pac(pid); const ult = DB.all('appointments').filter(a => a.pacienteId === pid && a.data <= todayISO()).sort((a, b) => b.data.localeCompare(a.data))[0]; d = { pacienteId: pid, data: todayISO(), tipo: t.tipo, titulo: t.titulo, texto: fillTpl(t.texto, this.vars(p, ult && procNames(ult.procedimentos) ? { procedimento: procNames(ult.procedimentos) } : {})) }; }
    const p = pac(d.pacienteId);
    UI.modal({ title: d.titulo, size: 'lg', body: `<div class="form">${F.input('Título', 'titulo', d.titulo, { col: 'c8' })}${F.input('Data', 'data', d.data, { type: 'date', col: 'c4' })}${F.textarea('Conteúdo', 'texto', d.texto, { rows: 16 })}
      ${d.assinatura ? `<div><div class="muted small">Assinatura do paciente${d.assinadoEm ? ' em ' + new Date(d.assinadoEm).toLocaleString('pt-BR') : ''}</div><img class="sig-img" src="${d.assinatura}"></div>` : ''}</div>`,
      left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir documento?', { danger: true })) { DB.del('documents', id); refresh(); } else return false; } }] : [],
      actions: [
        { label: 'Assinar', icon: 'pen', onClick: async m => { const s = save(m); const sig = await signaturePad('Assinatura de ' + p.nome); if (sig) { s.assinatura = sig; s.assinadoEm = new Date().toISOString(); DB.put('documents', s); UI.toast('Documento assinado'); refresh(); } } },
        { label: 'Imprimir / PDF', icon: 'print', onClick: m => { const s = save(m); this.print(s.id); } },
        { label: 'Salvar', cls: 'primary', onClick: m => { save(m); UI.toast('Documento salvo'); } },
      ] });
    function save(m) { const f = F.read(m); Object.assign(d, f); const s = DB.put('documents', d); id = s.id; refresh(); return s; }
  },
  print(id) { const d = DB.get('documents', id); const p = pac(d.pacienteId); printDoc(d.titulo, `<div class="prewrap">${esc(d.texto)}</div>`, { sigPaciente: d.assinatura, pacienteNome: d.tipo === 'Receituário' || d.tipo === 'Atestado' ? null : p.nome }); },
};
