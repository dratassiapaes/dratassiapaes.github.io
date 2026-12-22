/* ---------- Anamnese ---------- */
PT.anamnese = p => {
  const an = p.anamnese || { r: {} }; const r = an.r || {};
  const q = ([k, label, type, opts]) => {
    const v = r[k]?.v || '', d = r[k]?.d || '';
    if (type === 'yn') return `<div class="yn"><span class="q">${esc(label)}</span><span class="opts"><label><input type="radio" name="${k}.v" value="S" ${v === 'S' ? 'checked' : ''}>Sim</label><label class="nao"><input type="radio" name="${k}.v" value="N" ${v === 'N' ? 'checked' : ''}>Não</label></span><input class="det" name="${k}.d" value="${esc(d)}" placeholder="Detalhes / observações"></div>`;
    if (type === 'sel') return `<div class="yn"><span class="q">${esc(label)}</span><select name="${k}.v" style="flex:1 1 260px">${opts.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
    return `<div class="yn"><span class="q">${esc(label)}</span><input class="det" name="${k}.v" value="${esc(v)}"></div>`;
  };
  return `<div class="card" id="anamForm">
    <div class="toolbar"><div class="grow muted small">${an.data ? `Última atualização: ${fmtDate(an.data)}${an.assinatura ? ' · <span class="ok-t">assinada pelo paciente</span>' : ''}` : 'Anamnese ainda não preenchida.'}</div>
    <button class="btn" onclick="App.printAnamnese('${p.id}')">${icon('print', 18)} Imprimir</button></div>
    ${Object.entries(ANAMNESE).map(([sec, qs]) => `<div class="sec-t" style="margin:18px 0 6px">${sec}</div>${qs.map(q).join('')}`).join('')}
    <div class="sec-t" style="margin:18px 0 6px">Observações</div><textarea name="_obs" rows="3">${esc(an.obs || '')}</textarea>
    ${an.assinatura ? `<div class="mt"><div class="muted small">Assinatura do paciente:</div><img class="sig-img" src="${an.assinatura}"></div>` : ''}
    <div class="btns mt" style="justify-content:flex-end"><button class="btn" onclick="App.saveAnamnese('${p.id}',true)">${icon('pen', 18)} Salvar e coletar assinatura</button><button class="btn primary" onclick="App.saveAnamnese('${p.id}')">${icon('check', 18)} Salvar anamnese</button></div>
  </div>`;
};
App.saveAnamnese = async (id, assinar) => {
  const p = pac(id); const f = F.read($('#anamForm')); const obs = f._obs; delete f._obs;
  const prev = p.anamnese || {};
  p.anamnese = { data: todayISO(), r: f, obs, assinatura: prev.assinatura || '' };
  if (assinar) { const s = await signaturePad('Assinatura do paciente — anamnese'); if (s) p.anamnese.assinatura = s; }
  DB.put('patients', p); UI.toast('Anamnese salva'); refresh();
};
App.printAnamnese = id => {
  const p = pac(id); const r = p.anamnese?.r || {};
  const rows = Object.entries(ANAMNESE).map(([sec, qs]) => `<tr><th colspan="2">${sec}</th></tr>` + qs.map(([k, l, t]) => { const v = r[k]?.v; const d = r[k]?.d; return `<tr><td style="width:60%">${esc(l)}</td><td>${t === 'yn' ? (v === 'S' ? '<b>SIM</b>' : v === 'N' ? 'Não' : '—') : esc(v || '—')}${d ? ' — ' + esc(d) : ''}</td></tr>`; }).join('')).join('');
  printDoc('Ficha de Anamnese', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Nascimento:</b> ${fmtDate(p.nascimento)} &nbsp; <b>CPF:</b> ${esc(p.cpf || '—')}<br><b>Data:</b> ${fmtDate(p.anamnese?.data || todayISO())}</p><table>${rows}</table>${p.anamnese?.obs ? `<p><b>Observações:</b> ${esc(p.anamnese.obs)}</p>` : ''}<p style="font-size:10pt">Declaro que as informações acima são verdadeiras.</p>`, { sigPaciente: p.anamnese?.assinatura, pacienteNome: p.nome });
};
App.printFicha = id => {
  const p = pac(id); const e = p.endereco || {};
  const recs = DB.all('records').filter(r => r.pacienteId === id).sort((a, b) => a.data.localeCompare(b.data));
  printDoc('Ficha Clínica do Paciente', `<table><tr><th>Nome</th><td colspan="3">${esc(p.nome)}</td></tr><tr><th>Nascimento</th><td>${fmtDate(p.nascimento)} (${idade(p.nascimento) || '—'} anos)</td><th>CPF</th><td>${esc(p.cpf || '—')}</td></tr><tr><th>Celular</th><td>${esc(p.celular || '—')}</td><th>E-mail</th><td>${esc(p.email || '—')}</td></tr><tr><th>Endereço</th><td colspan="3">${esc([e.rua, e.numero, e.bairro, e.cidade, e.uf, e.cep].filter(Boolean).join(', ') || '—')}</td></tr></table>
  <h3 style="margin-top:20px">Odontograma</h3>${Odo.svg(p, false)}${Odo.listaHTML(p)}
  <h3 style="margin-top:20px">Evolução clínica</h3>${recs.length ? `<table><tr><th style="width:90px">Data</th><th>Procedimento / descrição</th></tr>${recs.map(r => `<tr><td>${fmtDate(r.data)}</td><td><b>${esc(procNames(r.procedimentos || [r.procedimentoId]) || r.titulo || '')}</b>${r.regiao ? ' — ' + esc(r.regiao) : ''}<br>${esc(r.descricao)}${(r.produtos || []).length ? `<br><i>Produtos: ${r.produtos.map(x => `${esc(x.nome)} (lote ${esc(x.lote || '—')}, qtd ${numBR(x.qtd)})`).join('; ')}</i>` : ''}</td></tr>`).join('')}</table>` : '<p>Sem registros.</p>'}`, { pacienteNome: null });
};
