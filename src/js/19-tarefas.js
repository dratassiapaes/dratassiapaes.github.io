/* ======================= TAREFAS E ROTINA DO DIA ======================= */
ICONS.tarSol = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>';
ICONS.tarLua = '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>';
const TAR_ROTINA = {
  abertura: ['Ligar os equipamentos e o ar-condicionado', 'Conferir a agenda do dia e as confirmações', 'Conferir instrumentais esterilizados e materiais', 'Preparar a sala para o primeiro paciente', 'Conferir o troco do caixa'],
  fechamento: ['Finalizar os atendimentos pendentes', 'Conferir os recebimentos do dia', 'Confirmar os pacientes de amanhã', 'Encaminhar os instrumentais para esterilização', 'Descartar os resíduos e organizar a sala', 'Desligar os equipamentos'],
};
const TAR_REP = [['', 'Não repete'], ['dia', 'Todo dia'], ['util', 'Dias de atendimento'], ['semana', 'Toda semana'], ['quinzena', 'A cada 15 dias'], ['mes', 'Todo mês']];
const TAR_PRI = [['alta', 'Alta'], ['normal', 'Normal'], ['baixa', 'Baixa']];
const Tarefas = {
  // conferência de anamnese é decisão clínica: a recepção vê, mas não conclui, edita nem exclui
  soDentista: x => x?.origem === 'anamnese' && Perfil.recepcao(),
  barra(x) { return this.soDentista(x) && Perfil.barra('A dentista confere esta anamnese e conclui a tarefa.'); },
  todas: () => DB.all('tasks').filter(x => x.tipo !== 'rotina'),
  abertas: () => Tarefas.todas().filter(x => !x.feitaEm),
  // para o selo do menu e a tela de início: atrasadas + de hoje
  pendentes: () => { const t = todayISO(); return Tarefas.abertas().filter(x => x.prazo && x.prazo <= t); },
  ordem: (a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999') || TAR_PRI.findIndex(p => p[0] === (a.prioridade || 'normal')) - TAR_PRI.findIndex(p => p[0] === (b.prioridade || 'normal')) || (a.criadoEm || '').localeCompare(b.criadoEm || ''),
  proximo(x) {
    const t = todayISO(), base = x.prazo || t; let d = base, i = 0; const dia = +x.diaBase || parseISO(base).getDate();
    do {
      i++;
      if (x.repetir === 'dia') d = addDays(d, 1);
      else if (x.repetir === 'util') { d = addDays(d, 1); let n = 0; while (!S().agenda.dias.includes(parseISO(d).getDay()) && n++ < 7) d = addDays(d, 1); }
      else if (x.repetir === 'semana') d = addDays(d, 7);
      else if (x.repetir === 'quinzena') d = addDays(d, 15);
      else { const m = addMonths(base.slice(0, 8) + '01', i), ult = parseISO(addDays(addMonths(m, 1), -1)).getDate(); d = m.slice(0, 8) + String(Math.min(dia, ult)).padStart(2, '0'); } // dia 31 volta a ser 31 depois de fevereiro
    } while (d <= t && i < 4000);
    return d;
  },
  marcar(id) {
    const x = DB.get('tasks', id); if (!x || this.barra(x)) return;
    if (x.feitaEm) { // reabrir: retira a repetição seguinte, se ainda não foi feita
      const px = x.proximaId && DB.get('tasks', x.proximaId); if (px && !px.feitaEm) DB.del('tasks', px.id);
      const o = { ...x }; delete o.feitaEm; delete o.proximaId; DB.put('tasks', o); refresh(); UI.toast('Tarefa reaberta'); return;
    }
    const o = { ...x, feitaEm: new Date().toISOString() }; let msg = 'Tarefa concluída';
    if (x.repetir) { const n = { ...x, prazo: this.proximo(x), diaBase: x.diaBase || parseISO(x.prazo || todayISO()).getDate(), criadoEm: new Date().toISOString() }; delete n.id; delete n.feitaEm; delete n.proximaId; DB.put('tasks', n); o.proximaId = n.id; msg += `. Próxima: ${fmtDate(n.prazo).slice(0, 5)}`; }
    DB.put('tasks', o); refresh(); Agenda.barra(msg, [{ l: 'Desfazer', fn: () => this.marcar(id) }], 6000);
  },
  // o que está sendo digitado no campo da tela não se perde se o app bloquear, recarregar ou outra pessoa entrar
  rasc(f) { f.titulo.value.trim() ? Rasc.guardar('tarefa', 'rapida', { titulo: f.titulo.value, quando: f.quando.value }) : Rasc.apagar('tarefa', 'rapida'); },
  rapida(f) {
    const titulo = f.titulo.value.trim(); if (!titulo) return false; Rasc.apagar('tarefa', 'rapida');
    DB.put('tasks', { titulo, prazo: f.quando.value === 'sem' ? '' : addDays(todayISO(), +f.quando.value), prioridade: 'normal', responsavel: state.tarResp || '', repetir: '', criadoEm: new Date().toISOString() });
    if (state.tarF === 'feitas') state.tarF = 'todas'; refresh(); $('.tar-add [name=titulo]')?.focus(); return false;
  },
  prazoTxt(x) { const t = todayISO(); if (!x.prazo) return ''; const n = diffDays(t, x.prazo); return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n === -1 ? 'Ontem' : n < 0 ? `Atrasada ${-n} dias` : n < 7 ? DIAS[parseISO(x.prazo).getDay()] : fmtDate(x.prazo); },
  item(x) {
    const t = todayISO(), atr = !x.feitaEm && x.prazo && x.prazo < t, p = x.pacienteId && pac(x.pacienteId), so = this.soDentista(x);
    return `<div class="tar-li ${x.feitaEm ? 'feita' : ''}">${so ? `<span class="tar-ck so">${icon(x.feitaEm ? 'check' : 'lock', 17)}</span>` : `<button class="tar-ck ${x.prioridade === 'alta' ? 'alta' : ''}" role="checkbox" aria-checked="${!!x.feitaEm}" aria-label="Concluir ${esc(x.titulo)}" onclick="Tarefas.marcar('${x.id}')"><i>${x.feitaEm ? icon('check', 16, 2.8) : ''}</i></button>`}
      <div class="tar-tx" ${so ? 'style="cursor:default"' : `role="button" tabindex="0" onclick="App.editTask('${x.id}')"`}><b>${esc(x.titulo)}</b><div>${x.feitaEm ? `<span>Feita em ${fmtDate(iso(new Date(x.feitaEm)))} às ${Agenda.hm(x.feitaEm)}</span>` : x.prazo ? `<span class="${atr ? 'err-t bold' : x.prazo === t ? 'warn-t bold' : ''}">${this.prazoTxt(x)}</span>` : ''}${so && !x.feitaEm ? '<span>A dentista confere</span>' : ''}${x.prioridade === 'alta' && !x.feitaEm ? '<span class="err-t">Prioridade alta</span>' : ''}${x.responsavel ? `<span>${icon('user', 13)} ${esc(x.responsavel)}</span>` : ''}${x.repetir ? `<span>${icon('refresh', 13)} ${esc((TAR_REP.find(r => r[0] === x.repetir) || ['', ''])[1])}</span>` : ''}</div></div>
      ${p ? `<a class="btn sm" href="#/paciente/${p.id}" title="Abrir ficha">${esc(p.nome.split(' ')[0])}</a>` : ''}</div>`;
  },
  lista() {
    const t = todayISO(), f = state.tarF || 'todas', r = state.tarResp || ''; const q = l => l.filter(x => !r || x.responsavel === r);
    const ab = q(this.abertas()).sort(this.ordem);
    if (f === 'feitas') { const l = q(this.todas().filter(x => x.feitaEm)).sort((a, b) => b.feitaEm.localeCompare(a.feitaEm)).slice(0, 60); return l.length ? l.map(x => this.item(x)).join('') : empty('Nenhuma tarefa concluída ainda.', 'check'); }
    const g = [['Atrasadas', ab.filter(x => x.prazo && x.prazo < t)], ['Hoje', ab.filter(x => x.prazo === t)], ...(f === 'hoje' ? [] : [['Próximas', ab.filter(x => x.prazo > t)], ['Sem prazo', ab.filter(x => !x.prazo)]])].filter(x => x[1].length);
    return g.length ? g.map(([n, l]) => `<h4 class="tar-g ${n === 'Atrasadas' ? 'err-t' : ''}">${n} <span class="agx-n">${l.length}</span></h4>${l.map(x => this.item(x)).join('')}`).join('') : empty(f === 'hoje' ? 'Nada pendente para hoje.' : 'Nenhuma tarefa pendente.', 'check');
  },
  /* rotina de abertura e fechamento: os itens ficam nas configurações; as marcas, num registro por dia */
  itens: q => (S().tarefasRotina ?? {})[q] ?? TAR_ROTINA[q].map((t, i) => ({ id: q[0] + i, t })),
  dia: d => DB.get('tasks', 'rotina-' + d) || { id: 'rotina-' + d, tipo: 'rotina', data: d, marcas: {} },
  feitos(q, d) { const m = this.dia(d).marcas || {}; return this.itens(q).filter(i => m[i.id]).length; },
  marcarItem(id, d) { const r = clone(this.dia(d)); r.marcas = r.marcas || {}; if (r.marcas[id]) delete r.marcas[id]; else r.marcas[id] = new Date().toISOString(); DB.put('tasks', r); refresh(); },
  rotina(q, tit, ic) {
    const d = state.tarDia && state.tarDia <= todayISO() ? state.tarDia : todayISO(), its = this.itens(q), m = this.dia(d).marcas || {}, n = this.feitos(q, d), pend = q === 'fechamento' && d === todayISO() ? DB.all('appointments').filter(a => a.data === d && !a.bloqueio && (a.status === 'Em atendimento' || (a.chegouEm && a.status === 'Confirmado'))).length : 0;
    return `<div class="card tar-rot"><h3>${icon(ic)}<span class="grow">${tit}</span><span class="pill ${its.length && n === its.length ? 'ok' : ''}">${n} de ${its.length}</span><button class="btn sm ghost icon" aria-label="Editar lista" onclick="App.editRotina('${q}')">${icon('edit', 18)}</button></h3>
      <div class="tar-bar"><i style="width:${its.length ? n / its.length * 100 : 0}%"></i></div>
      ${pend ? `<div class="small warn-t tar-av">${icon('alert', 15)} ${pacPl(pend, 'paciente', 'pacientes')} com atendimento ainda não finalizado. <a href="#/agenda" onclick="state.agView='recepcao';state.agDate=todayISO()">Ver recepção</a></div>` : ''}
      ${its.map(i => `<button class="tar-it ${m[i.id] ? 'on' : ''}" role="checkbox" aria-checked="${!!m[i.id]}" onclick="Tarefas.marcarItem('${esc(i.id)}','${d}')"><i>${m[i.id] ? icon('check', 15, 2.8) : ''}</i><span>${esc(i.t)}</span>${m[i.id] ? `<small>${Agenda.hm(m[i.id])}</small>` : ''}</button>`).join('') || '<p class="muted small">Lista vazia. Toque no lápis para incluir itens.</p>'}</div>`;
  },
};
Pages.tarefas = {
  title: () => 'Tarefas',
  render() {
    const f = state.tarF || 'todas', t = todayISO(), d = state.tarDia && state.tarDia <= t ? state.tarDia : t, resp = [...new Set(Tarefas.todas().map(x => x.responsavel).filter(Boolean))].sort(), q = Rasc.ler('tarefa', 'rapida') || {};
    if (state.tarResp && !resp.includes(state.tarResp)) state.tarResp = '';
    return `<div class="tar-grid"><div>
      <form class="tar-add" onsubmit="return Tarefas.rapida(this)" oninput="Tarefas.rasc(this)"><input name="titulo" value="${esc(q.titulo || '')}" placeholder="Nova tarefa" aria-label="Nova tarefa" autocomplete="off" enterkeyhint="done"><select name="quando" aria-label="Prazo">${[['0', 'Hoje'], ['1', 'Amanhã'], ['7', 'Em 7 dias'], ['sem', 'Sem prazo']].map(([v, l]) => `<option value="${v}" ${v === q.quando ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn primary" aria-label="Incluir tarefa">${icon('plus', 19)}</button><button type="button" class="btn" onclick="App.editTask()">Mais opções</button></form>
      <div class="toolbar" style="margin-bottom:12px"><div class="seg agx-seg">${[['todas', 'Pendentes'], ['hoje', 'Hoje'], ['feitas', 'Concluídas']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="state.tarF='${k}';refresh()">${l}</button>`).join('')}</div>${resp.length ? `<select style="width:auto" aria-label="Responsável" onchange="state.tarResp=this.value;refresh()"><option value="">Toda a equipe</option>${resp.map(r => `<option ${r === state.tarResp ? 'selected' : ''} value="${esc(r)}">${esc(r)}</option>`).join('')}</select>` : ''}</div>
      <div class="card tar-card">${Tarefas.lista()}</div></div>
      <div><div class="tar-dias">${[6, 5, 4, 3, 2, 1, 0].map(n => { const x = addDays(t, -n), tot = Tarefas.itens('abertura').length + Tarefas.itens('fechamento').length, fe = Tarefas.feitos('abertura', x) + Tarefas.feitos('fechamento', x); return `<button class="${x === d ? 'on' : ''}" onclick="state.tarDia='${x}';refresh()" aria-label="Rotina de ${fmtDate(x)}: ${fe} de ${tot}"><small>${n ? DIAS_C[parseISO(x).getDay()] : 'Hoje'}</small><b>${parseISO(x).getDate()}</b><i style="background:${tot && fe === tot ? 'var(--ok)' : fe ? 'var(--warn)' : 'var(--line)'}"></i></button>`; }).join('')}</div>
      ${d !== t ? `<div class="alert info">${icon('history')}<div>Você está vendo a rotina de ${fmtDiaSemana(d).toLowerCase()}. <a href="javascript:void 0" onclick="state.tarDia='';refresh()">Voltar para hoje</a></div></div>` : ''}
      ${Tarefas.rotina('abertura', 'Abertura do dia', 'tarSol')}${Tarefas.rotina('fechamento', 'Fechamento do dia', 'tarLua')}</div></div>`;
  },
};
App.editTask = (id, pre = {}) => {
  if (id && Tarefas.barra(DB.get('tasks', id))) return;
  const x = id ? clone(DB.get('tasks', id)) : { titulo: '', prazo: todayISO(), prioridade: 'normal', repetir: '', responsavel: '', criadoEm: new Date().toISOString(), ...pre };
  const resp = [...new Set([S().clinica.profissional, ...Tarefas.todas().map(y => y.responsavel)].filter(Boolean))];
  const sigilo = x.origem === 'pesquisa' && !!x.obs && !Perfil.pode('prontuario'); // tarefa antiga traz aqui o comentário inteiro da pesquisa
  const m = UI.modal({ title: id ? 'Tarefa' : 'Nova tarefa', body: `<div class="form">${F.input('O que precisa ser feito', 'titulo', x.titulo, { ph: 'Ex.: ligar para o laboratório' })}
      ${F.input('Prazo', 'prazo', x.prazo, { type: 'date', col: 'c6' })}${F.select('Prioridade', 'prioridade', TAR_PRI, x.prioridade || 'normal', { col: 'c6' })}
      ${F.input('Responsável', 'responsavel', x.responsavel, { col: 'c6', ph: 'Quem faz', attrs: 'list="tarResp" autocomplete="off"' })}<datalist id="tarResp">${resp.map(r => `<option value="${esc(r)}">`).join('')}</datalist>${F.select('Repetição', 'repetir', TAR_REP, x.repetir || '', { col: 'c6' })}
      ${patientSelect('pacienteId', x.pacienteId || '').replace('<span>Paciente</span>', '<span>Paciente (opcional)</span>')}${sigilo ? '<div class="small muted" data-sigilo>O comentário do paciente aparece só no acesso da dentista.</div>' : F.textarea('Detalhes', 'obs', x.obs, { rows: 2 })}</div>`,
    left: id ? [{ icon: 'trash', label: 'Excluir', cls: 'ghost', onClick: () => { DB.del('tasks', id); refresh(); Agenda.barra('Tarefa excluída', [{ l: 'Desfazer', fn: () => { DB.put('tasks', x); refresh(); } }]); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: () => { const f = F.read(m); if (!f.titulo) { UI.toast('Escreva a tarefa', 'err'); return false; } if (f.repetir && !f.prazo) f.prazo = todayISO(); const o = { ...x, ...f }; if (x.prazo !== f.prazo) delete o.diaBase; DB.put('tasks', o); refresh(); UI.toast(id ? 'Tarefa atualizada' : 'Tarefa criada'); } }] });
};
App.editRotina = q => {
  const m = UI.modal({ title: q === 'abertura' ? 'Lista de abertura do dia' : 'Lista de fechamento do dia', body: `<div data-l></div><button type="button" class="btn" data-mais>${icon('plus', 18)} Incluir item</button>`, actions: [{ label: 'Salvar', cls: 'primary', onClick: () => {
    const l = $$('.tar-ed', m).map(d => ({ id: d.dataset.id, t: $('input', d).value.trim() })).filter(i => i.t); S().tarefasRotina = { ...(S().tarefasRotina ?? {}), [q]: l }; saveS(); refresh(); UI.toast('Lista salva'); } }] });
  const add = i => { const d = document.createElement('div'); d.className = 'tar-ed'; d.dataset.id = i.id; d.innerHTML = `<input value="${esc(i.t)}" aria-label="Item"><button type="button" class="btn icon ghost" data-s aria-label="Subir">${icon('up', 18)}</button><button type="button" class="btn icon ghost" data-x2 aria-label="Remover">${icon('trash', 18)}</button>`; $('[data-s]', d).onclick = () => d.previousElementSibling && d.parentNode.insertBefore(d, d.previousElementSibling); $('[data-x2]', d).onclick = () => d.remove(); $('[data-l]', m).appendChild(d); return d; };
  Tarefas.itens(q).forEach(add); $('[data-mais]', m).onclick = () => $('input', add({ id: uid(), t: '' })).focus();
};
DEMO_EXTRA.push((ps, t) => {
  const c = new Date().toISOString();
  [['Ligar para o laboratório sobre a coroa', -1, 'alta', 'Recepção', '', ps[2]?.id], ['Enviar orçamento revisado', 0, 'normal', 'Dra. Tássia', '', ps[1]?.id], ['Conferir validade dos materiais', 0, 'normal', 'Recepção', 'semana', ''], ['Pagar o contador', 6, 'normal', 'Dra. Tássia', 'mes', ''], ['Atualizar fotos do Instagram', null, 'baixa', 'Recepção', '', '']].forEach(([titulo, n, prioridade, responsavel, repetir, pacienteId]) => DB.put('tasks', { titulo, prazo: n === null ? '' : addDays(t, n), prioridade, responsavel, repetir, pacienteId: pacienteId || '', criadoEm: c }));
  if (!DB.get('tasks', 'rotina-' + t)) DB.put('tasks', { id: 'rotina-' + t, tipo: 'rotina', data: t, marcas: { a0: c, a1: c, a2: c } });
});
