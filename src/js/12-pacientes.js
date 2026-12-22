/* ======================= PACIENTES ======================= */
Pages.pacientes = {
  title: () => 'Pacientes',
  render() {
    const all = DB.all('patients'); const mes = new Date().getMonth() + 1;
    const f = state.pacFiltro, q = norm(state.pacBusca);
    let ps = all.filter(p => f === 'inativos' ? p.ativo === false : p.ativo !== false);
    if (f === 'aniv') ps = ps.filter(p => p.nascimento && +p.nascimento.slice(5, 7) === mes);
    if (f === 'devedores') ps = ps.filter(p => saldoDevedor(p.id) > 0);
    if (f.startsWith('tag:')) ps = ps.filter(p => (p.tags || []).includes(f.slice(4)));
    if (q) ps = ps.filter(p => norm(p.nome).includes(q) || (digits(q) && (digits(p.cpf).includes(digits(q)) || digits(p.celular).includes(digits(q)))) || norm(p.email).includes(q));
    ps.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    return `<div class="toolbar">
      <div style="position:relative;flex:1;min-width:200px"><input type="search" placeholder="Buscar por nome, CPF ou telefone..." value="${esc(state.pacBusca)}" oninput="state.pacBusca=this.value;Pages.pacientes.redraw()" id="pacSearch" style="padding-left:38px">${icon('search', 18).replace('class="ic"', 'class="ic" style="position:absolute;left:12px;top:13px;color:var(--muted)"')}</div>
      <select style="width:auto" onchange="state.pacFiltro=this.value;refresh()">${[['todos', 'Todos ativos'], ['aniv', 'Aniversariantes do mês'], ['devedores', 'Com saldo a receber'], ['inativos', 'Inativos/arquivados'], ...S().tags.map(t => ['tag:' + t, 'Tag: ' + t])].map(([v, l]) => `<option value="${v}" ${f === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
      <button class="btn" onclick="App.exportPatients()">${icon('download', 18)} <span class="hide-sm">Exportar</span></button>
      <button class="btn primary" onclick="App.editPatient()">${icon('plus', 18)} Novo paciente</button>
    </div>
    <div class="muted small mb">${ps.length} paciente(s)</div>
    <div class="card" style="padding:6px 16px" id="pacList">${this.listHTML(ps)}</div>`;
  },
  listHTML(ps) {
    if (!ps.length) return empty(DB.all('patients').length ? 'Nenhum paciente encontrado.' : 'Cadastre seu primeiro paciente.', 'users');
    return ps.map(p => { const sd = saldoDevedor(p.id); const uv = ultimaVisita(p.id); return `<a class="li" href="#/paciente/${p.id}">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)} ${(p.tags || []).map(t => `<span class="pill p tiny">${esc(t)}</span>`).join(' ')}</div><div class="s">${p.nascimento ? idade(p.nascimento) + ' anos · ' : ''}${esc(p.celular || 'sem telefone')}${uv ? ' · última visita ' + fmtDate(uv) : ''}</div></div>${sd > 0 ? `<span class="pill warn">${brl(sd)}</span>` : ''}${p.anamnese?.r?.alergia?.v === 'S' ? `<span class="pill err" title="Alergia">${icon('alert', 13)}</span>` : ''}${icon('right', 18)}</a>`; }).join('');
  },
  redraw: debounce(() => { const el = $('#pacList'); if (!el) return; const tmp = document.createElement('div'); tmp.innerHTML = Pages.pacientes.render(); $('#pacList').innerHTML = $('#pacList', tmp).innerHTML; $('.muted.small.mb', $('#main')).textContent = $('.muted.small.mb', tmp).textContent; }, 150),
};
App.exportPatients = () => {
  const rows = [['Nome', 'Nascimento', 'Idade', 'Sexo', 'CPF', 'Celular', 'E-mail', 'Cidade', 'Bairro', 'Origem', 'Tags', 'Última visita', 'Saldo a receber']];
  DB.all('patients').forEach(p => rows.push([p.nome, fmtDate(p.nascimento), idade(p.nascimento), p.sexo, p.cpf, p.celular, p.email, p.endereco?.cidade, p.endereco?.bairro, p.origem, (p.tags || []).join(', '), fmtDate(ultimaVisita(p.id)), numBR(saldoDevedor(p.id))]));
  downloadFile(`pacientes-${todayISO()}.csv`, toCSV(rows), 'text/csv');
};
App.quickPatient = btn => {
  const sel = btn.closest('.fld').querySelector('select');
  UI.modal({ title: 'Cadastro rápido', size: 'sm', body: `<div class="form">${F.input('Nome completo *', 'nome', '')}${F.phone('Celular / WhatsApp', 'celular', '')}${F.input('Nascimento', 'nascimento', '', { type: 'date' })}</div>`,
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; } const p = DB.put('patients', { ...f, ativo: true, criadoEm: todayISO(), tags: [], endereco: {} }); sel.insertAdjacentHTML('beforeend', `<option value="${p.id}">${esc(p.nome)}</option>`); sel.value = p.id; UI.toast('Paciente cadastrado'); } }] });
};
App.editPatient = id => {
  const p = id ? clone(pac(id)) : { ativo: true, tags: [], endereco: {}, criadoEm: todayISO() };
  const e = p.endereco || {};
  UI.modal({
    title: id ? 'Editar paciente' : 'Novo paciente', size: 'lg',
    body: `<div class="form">
      <div class="sec-t">Dados pessoais</div>
      ${F.input('Nome completo *', 'nome', p.nome, { col: 'c8' })}${F.input('Nome social / apelido', 'apelido', p.apelido, { col: 'c4' })}
      ${F.input('Data de nascimento', 'nascimento', p.nascimento, { type: 'date', col: 'c4' })}${F.select('Sexo', 'sexo', [['F', 'Feminino'], ['M', 'Masculino'], ['O', 'Outro']], p.sexo, { col: 'c4', empty: '—' })}${F.input('CPF', 'cpf', p.cpf, { col: 'c4', attrs: 'inputmode="numeric" oninput="this.value=maskCPF(this.value)"' })}
      ${F.input('RG', 'rg', p.rg, { col: 'c4' })}${F.input('Profissão', 'profissao', p.profissao, { col: 'c4' })}${F.select('Estado civil', 'estadoCivil', ['Solteiro(a)', 'Casado(a)', 'União estável', 'Divorciado(a)', 'Viúvo(a)'], p.estadoCivil, { col: 'c4', empty: '—' })}
      ${F.input('Responsável (se menor)', 'responsavel', p.responsavel, { col: 'c8' })}${F.input('CPF do responsável', 'responsavelCpf', p.responsavelCpf, { col: 'c4', attrs: 'oninput="this.value=maskCPF(this.value)"' })}
      <div class="sec-t">Contato</div>
      ${F.phone('Celular / WhatsApp', 'celular', p.celular, { col: 'c4' })}${F.phone('Telefone 2', 'telefone2', p.telefone2, { col: 'c4' })}${F.input('E-mail', 'email', p.email, { type: 'email', col: 'c4' })}
      ${F.input('Instagram', 'instagram', p.instagram, { col: 'c4', ph: '@' })}${F.input('Contato de emergência', 'emergencia', p.emergencia, { col: 'c8', ph: 'Nome e telefone' })}
      <div class="sec-t">Endereço</div>
      ${F.input('CEP', 'endereco.cep', e.cep, { col: 'c3', attrs: 'inputmode="numeric" oninput="this.value=maskCEP(this.value)" onblur="App.buscaCEP(this)"' })}${F.input('Rua / avenida', 'endereco.rua', e.rua, { col: 'c6' })}${F.input('Número', 'endereco.numero', e.numero, { col: 'c3' })}
      ${F.input('Complemento', 'endereco.complemento', e.complemento, { col: 'c3' })}${F.input('Bairro', 'endereco.bairro', e.bairro, { col: 'c3' })}${F.input('Cidade', 'endereco.cidade', e.cidade, { col: 'c4' })}${F.input('UF', 'endereco.uf', e.uf, { col: 'c2' })}
      <div class="sec-t">Outras informações</div>
      ${F.select('Como conheceu a clínica', 'origem', S().origens, p.origem, { col: 'c6', empty: '—' })}${F.input('Indicado por', 'indicadoPor', p.indicadoPor, { col: 'c6' })}
      ${F.input('Convênio / plano', 'convenio', p.convenio, { col: 'c6' })}${F.input('Nº carteirinha', 'carteirinha', p.carteirinha, { col: 'c6' })}
      <div class="fld"><span>Etiquetas</span>${F.chips('tags', S().tags, p.tags || [])}</div>
      ${F.textarea('Observações', 'obs', p.obs, { rows: 2 })}
      ${F.check('Paciente autorizou o tratamento dos dados (LGPD)', 'lgpd', p.lgpd)}${F.check('Autorizou uso de imagem (antes/depois) em divulgação', 'usoImagem', p.usoImagem)}
      ${id ? F.check('Paciente ativo', 'ativo', p.ativo !== false) : ''}
    </div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', label: 'Excluir', onClick: async () => { if (!(await UI.confirm(`Excluir <b>${esc(p.nome)}</b> e todo o histórico clínico (agendamentos, prontuário, fotos, documentos)? Os lançamentos financeiros serão mantidos.<br><br>Dica: para apenas ocultar, desmarque "Paciente ativo".`, { danger: true, ok: 'Excluir definitivamente' }))) return false; ['appointments', 'records', 'documents', 'facemaps', 'budgets'].forEach(c => DB.all(c).filter(x => x.pacienteId === id).forEach(x => DB.del(c, x.id))); (await DB.photosOf(id)).forEach(f => DB.del('photos', f.id)); DB.del('patients', id); UI.toast('Paciente excluído'); location.hash = '#/pacientes'; } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => {
      const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome do paciente', 'err'); return false; }
      if (f.cpf && !cpfValido(f.cpf)) UI.toast('Atenção: CPF parece inválido', 'err');
      if (!id) f.ativo = true;
      const saved = DB.put('patients', { ...p, ...f, tags: f.tags || [] });
      UI.toast(id ? 'Paciente atualizado' : 'Paciente cadastrado');
      if (!id) location.hash = `#/paciente/${saved.id}`; else refresh();
    } }],
  });
};
App.buscaCEP = async inp => {
  const c = digits(inp.value); if (c.length !== 8) return; const m = inp.closest('.modal');
  try { const r = await fetch(`https://viacep.com.br/ws/${c}/json/`); const j = await r.json(); if (j.erro) return UI.toast('CEP não encontrado', 'err');
    const set = (n, v) => { const el = $(`[name="endereco.${n}"]`, m); if (el && !el.value) el.value = v || ''; }; set('rua', j.logradouro); set('bairro', j.bairro); set('cidade', j.localidade); set('uf', j.uf); $('[name="endereco.numero"]', m)?.focus();
  } catch { UI.toast('Sem internet para buscar o CEP', 'err'); }
};

/* ======================= FICHA DO PACIENTE ======================= */
const PTABS = [['resumo', 'Resumo', 'user'], ['anamnese', 'Anamnese', 'clipboard'], ['odontograma', 'Odontograma', 'tooth'], ['periograma', 'Periograma', 'chart'], ['plano', 'Plano de tratamento', 'clipboard'], ['facial', 'Mapa facial', 'face'], ['pacotes', 'Sessões', 'refresh'], ['evolucao', 'Evolução', 'history'], ['fotos', 'Fotos', 'camera'], ['orcamentos', 'Orçamentos', 'file'], ['financeiro', 'Financeiro', 'wallet'], ['documentos', 'Documentos', 'pen'], ['agenda', 'Agenda', 'calendar']];
Pages.paciente = {
  title: id => pac(id)?.nome || 'Paciente',
  render(id, tab = 'resumo') {
    const p = pac(id); if (!p) return empty('Paciente não encontrado.', 'users');
    const sd = saldoDevedor(id);
    return `<div class="phead">
      <div style="position:relative;cursor:pointer" onclick="App.patientPhoto('${id}')" title="Alterar foto">${avatarHTML(p, 'lg')}<span style="position:absolute;right:-2px;bottom:-2px;background:var(--surface);border-radius:50%;padding:4px;box-shadow:var(--shadow);display:flex">${icon('camera', 15)}</span></div>
      <div class="info"><h2>${esc(p.nome)} ${p.ativo === false ? '<span class="pill">Inativo</span>' : ''}</h2>
        <div class="meta">${p.nascimento ? `<span>${idade(p.nascimento)} anos (${fmtDate(p.nascimento)})</span>` : ''}${p.celular ? `<span>${icon('phone', 14)} ${esc(p.celular)}</span>` : ''}${p.cpf ? `<span>CPF ${esc(p.cpf)}</span>` : ''}${sd > 0 ? `<span class="warn-t bold">A receber: ${brl(sd)}</span>` : ''}</div>
        <div class="btns" style="margin-top:6px">${(p.tags || []).map(t => `<span class="pill p">${esc(t)}</span>`).join('')}</div></div>
      <div class="btns">
        ${p.celular ? `<button class="btn wa" onclick="openWA(${js(p.celular)}, ${js('Olá, ' + (p.nome || '').split(' ')[0] + '! ')})">${icon('wa', 18)} <span class="hide-sm">WhatsApp</span></button>` : ''}
        <button class="btn" onclick="App.newAppt({pacienteId:'${id}'})">${icon('calendar', 18)} <span class="hide-sm">Agendar</span></button>
        <button class="btn" onclick="App.editPatient('${id}')">${icon('edit', 18)} <span class="hide-sm">Editar</span></button>
        <button class="btn" onclick="App.printFicha('${id}')" title="Imprimir ficha">${icon('print', 18)}</button>
      </div></div>
    ${alergiaAlerta(p)}
    <div class="tabs">${PTABS.map(([k, l, ic]) => `<a href="#/paciente/${id}/${k}" class="${tab === k ? 'on' : ''}">${icon(ic, 17)} ${l}</a>`).join('')}</div>
    <div id="ptab">${(PT[tab] || PT.resumo)(p)}</div>`;
  },
  after(id, tab) { if (tab === 'fotos') Photos.load(id); },
};
App.patientPhoto = async id => { const [f] = await pickFiles(); if (!f) return; const p = pac(id); p.foto = await readImage(f, 320, 0.8); DB.put('patients', p); refresh(); };
const PT = {};
PT.resumo = p => {
  const e = p.endereco || {}; const t = todayISO();
  const prox = DB.all('appointments').filter(a => a.pacienteId === p.id && a.data >= t && !['Cancelado', 'Atendido'].includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const recs = DB.all('records').filter(r => r.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  const pago = sum(DB.all('transactions').filter(x => x.pacienteId === p.id && x.tipo === 'receita' && x.pagoEm), 'valor');
  const atend = DB.all('appointments').filter(a => a.pacienteId === p.id && a.status === 'Atendido').length;
  const faltas = DB.all('appointments').filter(a => a.pacienteId === p.id && a.status === 'Faltou').length;
  const kv = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  return `<div class="grid g4 mb">
    <div class="card kpi"><span class="lbl">Atendimentos</span><span class="val">${atend}</span><span class="sub">${faltas} falta(s)</span></div>
    <div class="card kpi ok"><span class="lbl">Total investido</span><span class="val">${brl(pago)}</span></div>
    <div class="card kpi warn"><span class="lbl">A receber</span><span class="val">${brl(saldoDevedor(p.id))}</span></div>
    <div class="card kpi p"><span class="lbl">Última visita</span><span class="val" style="font-size:20px">${fmtDate(ultimaVisita(p.id)) || '—'}</span><span class="sub">Cliente desde ${fmtDate(p.criadoEm)}</span></div></div>
  <div class="grid g2">
    <div class="card"><h3>${icon('user')} Dados cadastrais</h3><dl class="kv">
      ${kv('Nome social', p.apelido)}${kv('Sexo', { F: 'Feminino', M: 'Masculino', O: 'Outro' }[p.sexo])}${kv('RG', p.rg)}${kv('Profissão', p.profissao)}${kv('Estado civil', p.estadoCivil)}
      ${kv('E-mail', p.email)}${kv('Instagram', p.instagram)}${kv('Telefone 2', p.telefone2)}${kv('Emergência', p.emergencia)}
      ${kv('Endereço', [e.rua, e.numero, e.complemento, e.bairro, e.cidade && e.cidade + (e.uf ? '/' + e.uf : ''), e.cep].filter(Boolean).join(', '))}
      ${kv('Responsável', p.responsavel && p.responsavel + (p.responsavelCpf ? ' · CPF ' + p.responsavelCpf : ''))}${kv('Convênio', p.convenio && p.convenio + (p.carteirinha ? ' · ' + p.carteirinha : ''))}
      ${kv('Origem', p.origem)}${kv('Indicado por', p.indicadoPor)}
      <dt>LGPD</dt><dd>${p.lgpd ? '<span class="pill ok">Autorizado</span>' : '<span class="pill warn">Pendente</span>'} ${p.usoImagem ? '<span class="pill ok">Uso de imagem</span>' : ''}</dd>
      ${kv('Observações', p.obs)}</dl></div>
    <div class="grid" style="align-content:start">
      <div class="card"><h3>${icon('calendar')} <span class="grow">Próximos agendamentos</span><button class="btn sm" onclick="App.newAppt({pacienteId:'${p.id}'})">${icon('plus', 16)}</button></h3>
        ${prox.length ? prox.slice(0, 5).map(a => `<div class="ag-item ${stCls(a.status)}" onclick="App.editAppt('${a.id}')"><span class="h">${fmtDate(a.data).slice(0, 5)}</span><div class="grow"><b>${a.hora}</b> · ${esc(procNames(a.procedimentos) || '—')}</div>${statusPill(a.status)}</div>`).join('') : empty('Nenhum agendamento futuro.', 'calendar')}</div>
      <div class="card"><h3>${icon('history')} <span class="grow">Últimos procedimentos</span><a class="btn sm ghost" href="#/paciente/${p.id}/evolucao">Ver tudo</a></h3>
        ${recs.length ? recs.slice(0, 4).map(r => `<div class="li" onclick="App.editRecord('${p.id}','${r.id}')"><div class="grow"><div class="t">${esc(procNames(r.procedimentos || [r.procedimentoId]) || r.titulo || 'Evolução')}</div><div class="s">${fmtDate(r.data)}${r.regiao ? ' · ' + esc(r.regiao) : ''}</div></div></div>`).join('') : empty('Nenhum registro ainda.', 'history')}</div>
    </div></div>`;
};
