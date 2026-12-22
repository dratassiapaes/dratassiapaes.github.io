/* ---------- Evolução / prontuário ---------- */
PT.evolucao = p => {
  const recs = DB.all('records').filter(r => r.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data) || (b.atualizadoEm || '').localeCompare(a.atualizadoEm || ''));
  return `<div class="toolbar"><div class="grow muted small">${recs.length} registro(s) no prontuário</div><button class="btn" onclick="App.printFicha('${p.id}')">${icon('print', 18)} Imprimir prontuário</button><button class="btn primary" onclick="App.editRecord('${p.id}')">${icon('plus', 18)} Nova evolução</button></div>
  ${recs.length ? `<div class="timeline">${recs.map(r => `<div class="tl"><div class="card" style="cursor:pointer" onclick="App.editRecord('${p.id}','${r.id}')">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>${fmtDate(r.data)}</b><span class="pill p">${esc(procNames(r.procedimentos || [r.procedimentoId]) || r.titulo || 'Evolução')}</span>${r.regiao ? `<span class="pill">${esc(r.regiao)}</span>` : ''}${r.assinatura ? '<span class="pill ok">assinado</span>' : ''}</div>
    <div class="prewrap mt" style="margin-top:8px">${esc(r.descricao)}</div>
    ${(r.produtos || []).length ? `<div class="small muted mt" style="margin-top:6px">${icon('box', 14)} ${r.produtos.map(x => `${esc(x.nome)} · lote ${esc(x.lote || '—')} · ${numBR(x.qtd)}`).join(' | ')}</div>` : ''}
    ${r.profissional ? `<div class="tiny muted" style="margin-top:6px">${esc(r.profissional)}</div>` : ''}</div></div>`).join('')}</div>` : `<div class="card">${empty('Nenhuma evolução registrada.', 'history')}</div>`}`;
};
App.editRecord = (pid, id) => {
  const r = id ? clone(DB.get('records', id)) : { pacienteId: pid, data: todayISO(), procedimentos: [], profissional: S().clinica.profissional, produtos: [] };
  if (!r.procedimentos && r.procedimentoId) r.procedimentos = [r.procedimentoId];
  const m = UI.modal({ title: id ? 'Evolução clínica' : 'Nova evolução clínica', size: 'lg',
    body: `<div class="form">${F.input('Data', 'data', r.data, { type: 'date', col: 'c4' })}${F.input('Dente / região', 'regiao', r.regiao, { col: 'c4', ph: 'Ex.: 16, 26 · terço superior' })}${F.input('Profissional', 'profissional', r.profissional, { col: 'c4' })}
      <div class="fld"><span>Procedimento(s)</span>${procCheckList('procedimentos', r.procedimentos || [])}</div>
      ${F.textarea('Descrição / evolução', 'descricao', r.descricao, { rows: 5, ph: 'Descreva o procedimento realizado, materiais, intercorrências e orientações...' })}
      ${id ? `${(r.produtos || []).length ? `<div class="small muted">Produtos utilizados: ${r.produtos.map(x => `${esc(x.nome)} · lote ${esc(x.lote || '—')} · ${numBR(x.qtd)}`).join(' | ')}</div>` : ''}` : `<div class="fld"><span>Produtos utilizados (baixa automática do estoque)</span><div id="prodRows"></div><button type="button" class="btn sm" style="align-self:flex-start" onclick="App.addProdRow(this.closest('.modal'))">${icon('plus', 16)} Adicionar produto</button></div>`}
      ${r.assinatura ? `<div><div class="muted small">Assinatura do paciente</div><img class="sig-img" src="${r.assinatura}"></div>` : ''}
    </div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir este registro do prontuário?', { danger: true, ok: 'Excluir' })) { DB.del('records', id); refresh(); } else return false; } }] : [],
    actions: [{ label: 'Salvar e assinar', icon: 'pen', onClick: async mm => { const s = save(mm); if (!s) return false; const sig = await signaturePad('Assinatura do paciente'); if (sig) { s.assinatura = sig; DB.put('records', s); refresh(); } } }, { label: 'Salvar', cls: 'primary', onClick: mm => { if (!save(mm)) return false; } }] });
  function save(mm) {
    const f = F.read(mm); if (!f.descricao && !(f.procedimentos || []).length) { UI.toast('Descreva a evolução', 'err'); return null; }
    const obj = { ...r, ...f, procedimentos: f.procedimentos || [], procedimentoId: (f.procedimentos || [])[0] || '' };
    if (!id) { obj.produtos = App.readProdRows(mm); }
    const saved = DB.put('records', obj);
    if (!id) obj.produtos.forEach(pr => Stock.saida(pr.produtoId, { qtd: pr.qtd, lote: pr.lote, pacienteId: pid, motivo: 'Uso em procedimento', ref: saved.id, data: obj.data }));
    UI.toast('Evolução salva'); refresh(); return saved;
  }
};
