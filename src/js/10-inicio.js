/* ======================= INÍCIO — central do dia ======================= */
const Ini = {
  oculto: () => localStorage.getItem('ini_ocultar') === '1',
  alternarValores() { localStorage.setItem('ini_ocultar', this.oculto() ? '0' : '1'); refresh(); },
  v: x => `<span class="ini-v">${brl(x)}</span>`,
  agora() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); },
  aberto: a => !a.bloqueio && !['Atendido', 'Faltou', 'Cancelado'].includes(a.status),
  hoje: () => DB.all('appointments').filter(a => a.data === todayISO() && a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora)),
  fim: a => hm2min(a.hora) + (+a.duracao || 30),
  duracao(min) { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ' ' + m + ' min' : ''}` : `${m} min`; },
  proximo(ags) { const n = this.agora(), ab = ags.filter(this.aberto); return ab.filter(a => a.status === 'Em atendimento').sort((x, y) => Agenda.ini(y).localeCompare(Agenda.ini(x)))[0] || /* quem está na cadeira agora */ ab.find(a => this.fim(a) >= n) || null; },

  /* ---------- ações ---------- */
  iniciar(id) {
    const a = DB.get('appointments', id); if (!a) return;
    App.startAppt(id);
  },
  status(id, st) { const a = DB.get('appointments', id); if (!a) return; agRegistraSit(a, st); DB.put('appointments', { ...a, status: st }); UI.toast(`${pacNome(a.pacienteId)}: ${st.toLowerCase()}`); refresh(); },
  waAniv(id) { const p = pac(id); if (p && !CRM.podeMsg(p, 'aniversarios')) return UI.toast('Este paciente não autorizou este tipo de mensagem', 'err'); openWA(p?.celular, fillTpl(S().msgs.aniversario, msgVars(p))); },
  // o texto não diz qual foi o tratamento, e quem pediu para não receber só recebe depois da pergunta
  async waCobrar(id) { const x = DB.get('transactions', id), p = pac(x?.pacienteId); if (!x || !p || !(await Fin.waOk(p))) return; openWA(p.celular, Fin.textoCobranca([x])); },
  meta() {
    UI.modal({ title: 'Meta do mês', size: 'sm', body: `<div class="form">${F.money('Quanto deseja receber por mês (R$)', 'meta', S().metaMensal || '')}</div><p class="muted small" style="margin:12px 0 0">Vale para todos os meses. O Início mostra quanto já entrou e quanto falta. Deixe em branco para não usar meta.</p>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Salvar meta', cls: 'primary', onClick: m => { S().metaMensal = +F.read(m).meta || 0; saveS(); refresh(); UI.toast('Meta salva'); } }] });
  },
  // o que a recepção mexeu e a dentista ainda não viu. "Vi" só anota a hora na linha do registro, que continua guardada
  recMudou: () => DB.all('logs').filter(l => l.rec && !l.visto && !Ini.recVoltou(l)).sort((a, b) => String(b.quando).localeCompare(String(a.quando))),
  // falta, cancelamento ou exclusão de quem não tinha chegado: rotina da agenda, numa linha só. Quem já tinha chegado fica em cima, com o dinheiro
  recComum: l => ['Horário cancelado', 'Falta marcada', 'Horário excluído'].includes(l.oque) && !/estava em “/.test(l.det || ''),
  recAg: l => { const [c, i] = String(l.ref || '').split('|'); return c === 'appointments' ? DB.get(c, i) : null; },
  // o horário já voltou a valer: o aviso perdeu o sentido
  recVoltou: l => { const a = Ini.recComum(l) && Ini.recAg(l); return !!a && !['Cancelado', 'Faltou'].includes(a.status); },
  recResumo(l) { const n = o => new Set(l.filter(x => x.oque === o).map(x => x.ref || x.id)).size, f = (k, s, p) => k ? `${k} ${k > 1 ? p : s}` : ''; const t = [f(n('Falta marcada'), 'falta', 'faltas'), f(n('Horário cancelado'), 'cancelamento', 'cancelamentos'), f(n('Horário excluído'), 'horário excluído', 'horários excluídos')].filter(Boolean); return t.length > 1 ? `${t.slice(0, -1).join(', ')} e ${t.at(-1)}` : t[0] || ''; },
  recNome: l => { const a = Ini.recAg(l); return (a && pac(a.pacienteId)?.nome) || String(l.det || '').split(': ')[0]; },
  recAgenda() {
    const l = this.recMudou().filter(this.recComum); if (!l.length) return UI.toast('Nada para conferir');
    UI.modal({ title: 'Faltas e cancelamentos', body: `<div class="list" data-recag>${l.map(x => `<div class="li" onclick="Ini.verLog('${x.id}')"><div class="grow"><div class="t" style="white-space:normal">${esc(this.recNome(x))}</div><div class="s" style="white-space:normal;overflow-wrap:anywhere">${esc(x.oque)}. ${esc(String(x.det || '').split(': ').slice(1).join(': '))}<br>${fmtDate(x.data)} às ${Agenda.hm(x.quando)} · ${esc(x.quem)}</div></div></div>`).join('')}</div>`, actions: [{ label: 'Fechar', cls: 'ghost' }, { label: 'Vi', icon: 'check', cls: 'primary', onClick: () => this.vi(l.map(x => x.id).join()) }] });
  },
  vi(ids) { const q = new Date().toISOString(); ids.split(',').forEach(i => { const l = DB.get('logs', i); if (l && !l.visto) DB.put('logs', { ...l, visto: q }); }); refresh(); },
  verLog(id) {
    const l = DB.get('logs', id), [c, r] = String(l?.ref || '').split('|'), x = c && r && COLS.includes(c) ? DB.get(c, r) : null; if (!x) return UI.toast(l?.ref ? 'O registro não existe mais' : 'Este aviso não tem um registro para abrir');
    if (c === 'cashClosings') { state.finCaixaDia = x.data; state.finCaixaRefaz = ''; location.hash = '#/financeiro/caixa'; } else if (c === 'budgets') App.editBudget(r); else if (c === 'transactions') App.editTrans(r); else if (c === 'appointments') App.editAppt(r); else if (c === 'packages') location.hash = `#/paciente/${x.pacienteId}/pacotes`;
  },
  tarefaTexto: x => x.titulo || x.texto || x.descricao || 'Tarefa',
  tarefaData: x => x.prazo || x.data || x.vencimento || '',
  tarefaFeita: x => !!(x.tipo === 'rotina' || x.feitaEm || x.feito || x.feita || x.concluida || x.concluidaEm || x.concluidoEm || x.feitoEm || /^conclu/i.test(x.status || '')),

  /* ---------- próximo paciente ---------- */
  hero() {
    const ags = this.hoje(), a = this.proximo(ags), t = todayISO();
    if (!a) {
      const f = DB.all('appointments').filter(x => x.data > t && this.aberto(x)).sort((x, y) => (x.data + x.hora).localeCompare(y.data + y.hora))[0];
      return `<div class="ini-hero vazio"><div class="ini-ht"><div class="ini-lbl">Agenda de hoje</div><div class="ini-nome">${ags.some(x => !x.bloqueio) ? 'Nenhum paciente pela frente hoje' : 'Dia sem pacientes marcados'}</div>
        <div class="ini-sub">${f ? `Próximo atendimento: ${esc(pacNome(f.pacienteId))}, ${f.data === addDays(t, 1) ? 'amanhã' : fmtDiaSemana(f.data).toLowerCase()} às ${f.hora}` : 'Não há atendimentos futuros marcados.'}</div></div>
        <div class="ini-acts"><button class="btn gold" onclick="App.newAppt({data:'${t}'})">${icon('plus', 18)} Novo agendamento</button><a class="btn" href="#/agenda">Abrir agenda</a></div></div>`;
    }
    const p = pac(a.pacienteId), n = this.agora(), ini = hm2min(a.hora), em = a.status === 'Em atendimento';
    const quando = em ? 'Em atendimento agora' : ini > n ? `Próximo paciente, em ${this.duracao(ini - n)}` : ini === n ? 'Próximo paciente, agora' : `Próximo paciente, horário iniciado há ${this.duracao(n - ini)}`;
    const dep = em && ags.find(x => x.id !== a.id && this.aberto(x) && x.status !== 'Em atendimento' && this.fim(x) >= n);
    const ult = ultimaVisita(a.pacienteId), al = pacSaude(p), dev = saldoDevedor(a.pacienteId);
    return `<div class="ini-hero"><div class="ini-top"><div class="ini-hora">${a.hora}</div><div class="ini-ht"><div class="ini-lbl">${quando}</div><div class="ini-nome">${esc(p?.nome || 'Paciente')}</div>
        <div class="ini-sub">${esc(procNames(a.procedimentos) || a.obs || 'Consulta')} · ${this.duracao(+a.duracao || 30)}</div></div>${avatarHTML(p, 'lg')}</div>
      ${al || (p?.anamnese ? '' : `<div class="ini-aviso">${icon('clipboard', 18)}<span>Anamnese ainda não preenchida. Confira alergias e doenças antes de começar.</span></div>`)}
      <div class="ini-info">${!em && a.chegouEm ? `<span class="ini-dep"><b>Chegou às ${Agenda.hm(a.chegouEm)}</b></span>` : ''}<span>${p?.nascimento ? idade(p.nascimento) + ' anos' : 'Idade não informada'}</span><span>${ult ? 'Última visita em ' + fmtDate(ult) : 'Primeira visita'}</span>${dev ? `<span>Em aberto: ${this.v(dev)}</span>` : ''}${em ? `<span class="ini-dep">${dep ? `Próximo: <b>${dep.hora} ${esc(pacNome(dep.pacienteId))}</b>` : 'Ninguém mais marcado para hoje'}</span>` : ''}</div>
      <div class="ini-acts">${em ? `<button class="btn accent" onclick="App.finishAppt('${a.id}')">${icon('check', 18)} Finalizar atendimento</button>` : Perfil.recepcao() && ['Agendado', 'Confirmado'].includes(Agenda.etapa(a)) ? /* na recepção, o próximo passo é a chegada */ `<button class="btn gold" onclick="Agenda.passo('${a.id}','Chegou')">${icon('agChegou', 18)} Chegou</button>` : `<button class="btn gold" onclick="Ini.iniciar('${a.id}')">${icon('play', 18)} Iniciar atendimento</button>`}
        <a class="btn" href="#/paciente/${a.pacienteId}">${icon('user', 18)} Abrir ficha</a><button class="btn" aria-label="WhatsApp" onclick="App.waAppt('${a.id}','${a.status === 'Agendado' ? 'confirmacao' : 'lembrete'}')">${icon('wa', 18)} <span>WhatsApp</span></button></div></div>`;
  },

  /* ---------- linha do dia ---------- */
  dia() {
    const ags = this.hoje(), t = todayISO(), n = this.agora(), ag = S().agenda, prox = this.proximo(ags);
    const util = (ag.dias || []).map(Number).includes(parseISO(t).getDay()), out = [];
    const livre = (de, ate) => { de = Math.max(de, Math.ceil(n / 5) * 5); if (ate - de < 30) return; linhaAgora(de + 1); out.push(`<button class="ini-livre" onclick="App.newAppt({data:'${t}',hora:'${min2hm(de)}'})"><span class="h">${min2hm(de)}</span><span class="d"></span><span class="grow">Livre por ${this.duracao(ate - de)}</span>${icon('plus', 18)}</button>`); };
    let cur = hm2min(ag.inicio), agora = false;
    const linhaAgora = ate => { if (!agora && n < ate) { agora = true; if (out.length) out.push(`<div class="ini-now"><span class="h">${min2hm(n)}</span><i></i></div>`); } };
    ags.forEach(a => {
      const s = hm2min(a.hora), p = pac(a.pacienteId);
      if (util && s > cur) livre(cur, s);
      linhaAgora(s);
      out.push(`<div class="ini-ev ${a.id === prox?.id ? 'prox' : ''} ${a.status === 'Atendido' ? 'feito' : ''}" onclick="App.editAppt('${a.id}')"><span class="h">${a.hora}</span><span class="d ${stCls(a.status)}"></span><div class="grow"><div class="t">${esc(a.bloqueio ? (a.obs || 'Horário bloqueado') : p?.nome || '—')}${!a.bloqueio && pacSaude(p) ? `<span class="ini-al" title="Tem alerta clínico">${icon('alert', 15)}</span>` : ''}</div><div class="s">${esc(a.bloqueio ? 'Bloqueio' : procNames(a.procedimentos) || a.obs || 'Consulta')}</div></div>${a.bloqueio ? "" : Agenda.pill(a)}</div>`);
      cur = Math.max(cur, this.fim(a));
    });
    if (util) { const f = hm2min(ag.fim); if (ags.length) linhaAgora(f); livre(cur, f); }
    const pc = ags.filter(a => !a.bloqueio), at = pc.filter(a => a.status === 'Atendido').length;
    return `<div class="card"><h3>${icon('calendar')} <span class="grow">Linha do dia</span><span class="muted small" style="font-weight:500">${pc.length ? `${at} de ${pc.length} atendido${pc.length > 1 ? 's' : ''}` : ''}</span><a class="btn sm" href="#/agenda">Agenda</a></h3>
      ${out.length ? `<div class="ini-dia">${out.join('')}</div>` : empty('Nenhum atendimento hoje.', 'calendar')}</div>`;
  },

  /* ---------- pendências ---------- */
  grupos() {
    const t = todayISO(), n = this.agora(), g = [], tr = DB.all('transactions');
    const btn = (ic, acao, rot, cls = '') => `<button class="btn sm icon ${cls}" title="${rot}" aria-label="${rot}" onclick="event.stopPropagation();${acao}">${icon(ic, 18)}</button>`;
    const it = (abrir, tit, sub, bts) => `<div class="li" onclick="${abrir}"><div class="grow"><div class="t">${tit}</div><div class="s">${sub}</div></div>${bts}</div>`;
    const add = (k, ic, titulo, arr, fn, tela, tom = '', max = 5) => { if (arr.length) g.push({ k, ic, titulo, n: arr.length, tom, tela, max, html: arr.slice(0, max).map(fn).join('') }); };
    const ab = DB.all('appointments').filter(this.aberto);
    add('fichas', 'wa', 'Pessoas novas que preencheram a ficha', Fichas.novas(), l => it(`App.crmLead('${l.id}')`, esc(l.nome), esc([l.interesse, l.ficha.quando].filter(Boolean).join(' · ') || 'Chegou em ' + fmtDate(l.criadoEm)), btn('user', `App.crmLead('${l.id}')`, 'Abrir')), 'crm', 'warn');
    add('desfecho', 'clock', 'Atendimentos sem conclusão', ab.filter(a => a.data < t && a.data >= addDays(t, -15) || a.status !== 'Em atendimento' && a.data === t && this.fim(a) < n).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora)),
      a => it(`App.editAppt('${a.id}')`, esc(pacNome(a.pacienteId)), `${a.data === t ? 'Hoje' : fmtDate(a.data)} às ${a.hora}`, btn('check', `App.finishAppt('${a.id}')`, 'Finalizar atendimento', 'accent') + btn('x', `Ini.status('${a.id}','Faltou')`, 'Marcar falta')), 'agenda', 'warn');
    if (Perfil.pode('prontuario')) add('semevol', 'edit', 'Atendidos sem evolução escrita', DB.all('appointments').filter(a => a.evolPendente && a.status === 'Atendido' && pac(a.pacienteId) && !DB.all('records').some(r => !r.anulado && (r.agendamentoId === a.id || r.pacienteId === a.pacienteId && r.data === a.data))).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora)),
      a => it(`App.finishAppt('${a.id}')`, esc(pacNome(a.pacienteId)), `${a.data === t ? 'Hoje' : fmtDate(a.data)} às ${a.hora}`, btn('edit', `App.finishAppt('${a.id}')`, 'Nova evolução')), 'agenda', 'warn');
    if (!Perfil.recepcao()) {
      // dinheiro em cima; faltas e cancelamentos comuns numa linha só. Um "Vi" para cada parte
      const rm = this.recMudou(), max = 5, din = rm.filter(l => !this.recComum(l)), rot = rm.filter(this.recComum), ids = l => l.map(x => x.id).join(), quem = [...new Set(rot.map(this.recNome))];
      const bt = (l, txt, rotulo) => `<button class="btn sm" style="min-width:64px;min-height:44px" aria-label="${rotulo}" onclick="event.stopPropagation();Ini.vi('${ids(l)}')">${icon('check', 17)} ${txt}</button>`;
      if (rm.length) g.push({ k: 'recepcao', ic: 'users', titulo: 'O que a recepção mudou', n: din.length + (rot.length ? 1 : 0), tom: 'warn', tela: '', max: max + (rot.length ? 1 : 0), html: din.slice(0, max).map(l => `<div class="li" onclick="Ini.verLog('${l.id}')"><div class="grow"><div class="t" style="white-space:normal">${esc(l.oque)}</div><div class="s" style="white-space:normal;overflow-wrap:anywhere">${esc(l.det)}<br>${fmtDate(l.data)} às ${Agenda.hm(l.quando)} · ${esc(l.quem)}</div></div></div>`).join('')
        + (din.length ? `<div data-vidin style="display:flex;justify-content:flex-end;padding:6px 0 10px">${bt(din.slice(0, max), din.length > max ? `Vi estes ${max}` : 'Vi', 'Já vi estes avisos')}</div>` : '')
        + (rot.length ? `<div class="li" data-rotina onclick="Ini.recAgenda()"><div class="grow"><div class="t" style="white-space:normal">${this.recResumo(rot)}</div><div class="s" style="white-space:normal">${esc(quem.slice(0, 3).join(', '))}${quem.length > 3 ? ` e mais ${quem.length - 3}` : ''}</div></div>${bt(rot, 'Vi', 'Já vi as faltas e os cancelamentos')}</div>` : '') });
      // prontuário: só a dentista resolve
      const nm = x => esc(pacNome(x.pacienteId)), vivo = x => !x.anulado && pac(x.pacienteId), dt = (a, b) => (b.data || '').localeCompare(a.data || ''), rs = DB.all('records').filter(r => vivo(r) && !Pront.trancado(r)).sort(dt), hj = r => (Tranca.dia(r.criadoEm) || r.data) === t && !Pront.fechado(r);
      const branco = r => ['descricao', 'orientacoes', 'intercorrencias', 'anestesia', 'regiao'].some(k => String(r[k] || '').includes('____')), abre = r => hj(r) ? `App.editRecord('${r.pacienteId}','${r.id}')` : `Pront.corrigir('${r.id}')`;
      add('branco', 'edit', 'Evoluções com espaços em branco', rs.filter(branco), r => it(abre(r), nm(r), hj(r) ? 'Complete até a meia-noite' : `${fmtDate(r.data)} · só por correção`, btn('edit', abre(r), 'Completar evolução')), '', 'warn', 20);
      add('assinar', 'pen', 'Evoluções de hoje sem assinatura', rs.filter(r => hj(r) && !branco(r)), r => it(`Pront.assinar('${r.id}')`, nm(r), `Assine hoje · ${esc(Pront.procs(r))}`, btn('pen', `Pront.assinar('${r.id}')`, 'Assinar evolução', 'accent')), '', 'warn', 20);
      g.forEach(x => { if (x.k === 'assinar' || x.k === 'branco') x.html += `<div class="muted small">${x.k === 'assinar' ? 'A evolução fecha à meia-noite. Depois, só muda com o motivo escrito.' : 'O espaço “____” ficou do texto pronto. A evolução fecha à meia-noite. Depois, só por correção, com o motivo.'}</div>`; });
      add('anamnese', 'clipboard', 'Anamneses para revisar', DB.all('patients').map(p => ({ p, rev: p.anamnese?.origem === 'paciente' && !p.anamnese.revisadaEm, al: Object.keys(p.alertaAntes || {}).filter(k => p.alertaAntes[k]) })).filter(x => x.p.ativo !== false && (x.rev || x.al.length)).sort((a, b) => (b.p.anamnese?.em || '').localeCompare(a.p.anamnese?.em || '')),
        ({ p, rev, al }) => it(`location.hash='#/paciente/${p.id}/anamnese'`, esc(p.nome), [rev ? `O paciente respondeu${p.anamnese.data ? ' em ' + fmtDate(p.anamnese.data) : ''}, falta revisar` : '', al.length ? `<span class="err-t">${al.length === 1 ? 'Um alerta anterior' : al.length + ' alertas anteriores'} para conferir</span>` : ''].filter(Boolean).join(' · '), btn('clipboard', `location.hash='#/paciente/${p.id}/anamnese'`, 'Abrir anamnese')), '', 'warn', 20);
      add('lote', 'box', 'Aplicações sem o lote do produto', DB.all('facemaps').filter(f => vivo(f) && Face.semLote(f).length).sort(dt), f => it(`Face.informarLote('${f.id}')`, nm(f), `${fmtDate(f.data)} · ${esc(Face.semLote(f).join(', '))}`, btn('edit', `Face.informarLote('${f.id}')`, 'Informar lote')), '', 'warn', 20);
      add('docs', 'file', 'Termos e contratos sem assinatura', DB.all('documents').filter(d => vivo(d) && Docs.pendente(d)).sort(dt), d => it(`Docs.ver('${d.id}')`, nm(d), `${esc(d.titulo || d.tipo || 'Documento')} · ${fmtDate(d.data)}`, btn('pen', `Docs.ver('${d.id}')`, 'Abrir para assinar')), '', 'warn', 20);
    }
    const dc = [1, 2, 3].map(d => addDays(t, d)).find(d => ab.some(a => a.data === d));
    if (dc) add('confirmar', 'wa', `Confirmar ${dc === addDays(t, 1) ? 'amanhã' : DIAS[parseISO(dc).getDay()].toLowerCase()}`, ab.filter(a => a.data === dc && a.status === 'Agendado').sort((a, b) => a.hora.localeCompare(b.hora)),
      a => it(`App.editAppt('${a.id}')`, esc(pacNome(a.pacienteId)), `${a.hora} · ${esc(procNames(a.procedimentos) || 'Consulta')}`, btn('wa', `App.waAppt('${a.id}','confirmacao')`, 'Pedir confirmação no WhatsApp', 'wa') + btn('check', `Ini.status('${a.id}','Confirmado')`, 'Marcar como confirmado')), 'crm');
    const hojeT = DB.all('tasks').filter(x => !this.tarefaFeita(x) && this.tarefaData(x) && this.tarefaData(x) <= t).sort((a, b) => this.tarefaData(a).localeCompare(this.tarefaData(b)));
    if (Pages.tarefas) add('tarefas', 'tasks', 'Tarefas para hoje', hojeT, x => it("location.hash='#/tarefas'", esc(this.tarefaTexto(x)), this.tarefaData(x) < t ? `<span class="err-t">Era para ${fmtDate(this.tarefaData(x))}</span>` : 'Hoje', Tarefas.soDentista(x) ? '' : btn('check', `Tarefas.marcar('${x.id}')`, 'Marcar como feita')), 'tarefas');
    const venc = tr.filter(x => !x.pagoEm && x.vencimento && x.vencimento < t).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
    add('receber', 'wallet', 'Pacientes com parcela vencida', venc.filter(x => x.tipo === 'receita'),
      x => it(`App.editTrans('${x.id}')`, esc(x.pacienteNome || x.descricao), `${this.v(x.valor)} · venceu ${fmtDate(x.vencimento)}`, (x.pacienteId ? btn('wa', `Ini.waCobrar('${x.id}')`, 'Lembrar pelo WhatsApp', 'wa') : '') + btn('money', `App.baixar('${x.id}')`, 'Registrar recebimento')), 'financeiro', 'err');
    if (Perfil.pode('financeiro')) add('pagar', 'money', 'Contas a pagar', [...venc.filter(x => x.tipo === 'despesa'), ...tr.filter(x => x.tipo === 'despesa' && !x.pagoEm && x.vencimento >= t && x.vencimento <= addDays(t, 3)).sort((a, b) => a.vencimento.localeCompare(b.vencimento))],
      x => it(`App.editTrans('${x.id}')`, esc(x.descricao), `${this.v(x.valor)} · ${x.vencimento < t ? `<span class="err-t">venceu ${fmtDate(x.vencimento)}</span>` : x.vencimento === t ? 'vence hoje' : 'vence ' + fmtDate(x.vencimento)}`, btn('check', `App.baixar('${x.id}')`, 'Registrar pagamento')), 'financeiro', 'warn');
    add('aniv', 'gift', 'Aniversário hoje', DB.all('patients').filter(p => p.ativo !== false && p.nascimento?.slice(5) === t.slice(5)),
      p => it(`location.hash='#/paciente/${p.id}'`, esc(p.nome), `Faz ${idade(p.nascimento)} anos`, CRM.podeMsg(p, 'aniversarios') ? btn('wa', `Ini.waAniv('${p.id}')`, 'Parabenizar no WhatsApp', 'wa') : ''), 'crm');
    add('retornos', 'refresh', 'Retornos para agendar', CRM.retornos().filter(r => r.dias <= 7 && !r.agendado).sort((a, b) => a.dias - b.dias),
      r => it(`location.hash='#/paciente/${r.p.id}'`, esc(r.p.nome), `${esc(r.proc.nome)} · ${r.dias < 0 ? `atrasado ${-r.dias} dia${r.dias < -1 ? 's' : ''}` : r.dias === 0 ? 'hoje' : `em ${r.dias} dia${r.dias > 1 ? 's' : ''}`}`, btn('wa', `CRM.waRetorno('${r.p.id}','${r.proc.id}','${r.ultima}')`, 'Chamar no WhatsApp', 'wa') + btn('calendar', `App.newAppt({pacienteId:'${r.p.id}',procedimentos:['${r.proc.id}'],duracao:${+r.proc.duracao || 60},valor:${+r.proc.preco || 0}})`, 'Agendar retorno')), 'crm');
    add('orc', 'file', 'Orçamentos sem resposta há 7 dias ou mais', DB.all('budgets').filter(b => b.status === 'Em aberto' && b.data && b.data <= addDays(t, -7)).sort((a, b) => b.data.localeCompare(a.data)),
      b => it(`App.editBudget('${b.id}')`, esc(pacNome(b.pacienteId)), `${this.v(Orc.total(b))} · enviado há ${diffDays(b.data, t)} dias`, btn('wa', `Orc.wa('${b.id}')`, 'Reenviar no WhatsApp', 'wa')), 'orcamentos');
    add('pacotes', 'refresh', 'Pacotes de sessões vencendo', Pacotes.alertas(), k => it(`location.hash='#/paciente/${k.pacienteId}/pacotes'`, esc(pacNome(k.pacienteId)), esc(Pacotes.nome(k)) + (k.validade ? ' · validade ' + fmtDate(k.validade) : ''), ''), 'pacientes', 'warn');
    add('labs', 'frasco', 'Laboratório atrasado', DB.all('labs').filter(Lab.atrasado), l => it("location.hash='#/laboratorio'", esc(pacNome(l.pacienteId)), `${esc(l.tipo || 'Trabalho')} · previsto para ${fmtDate(l.previsao)}`, ''), 'laboratorio', 'warn');
    const bio = Ester.alertas().bio; add('ester', 'shield', 'Teste biológico sem registro', bio, b => it("location.hash='#/esterilizacao'", esc(b.e.nome || 'Autoclave'), b.dias == null ? 'Nenhum teste registrado' : `Último há ${b.dias} dias`, ''), 'esterilizacao', 'warn');
    add('estoque', 'box', 'Estoque pedindo atenção', DB.all('products').filter(p => p.ativo !== false && Est.st(p) !== 'ok'),
      p => it(`App.editProduct('${p.id}')`, esc(p.nome), `Pode usar ${esc(Op.qt(Est.util(p), p.unidade))}${Est.vencidos(p).length ? ` · ${numBR(sum(Est.vencidos(p), 'qtd'))} fora da validade` : ''}${Stock.proxValidade(p) ? ' · validade ' + fmtDate(Stock.proxValidade(p)) : ''}`, btn('plus', `App.stockIn('${p.id}')`, 'Registrar entrada')), 'estoque');
    return g;
  },
  pendencias() {
    const g = this.grupos(), tot = sum(g, 'n'); state.iniAb = state.iniAb || {};
    return `<div class="card ini-pend"><h3>${icon('tasks')} <span class="grow">Para resolver hoje</span>${tot ? `<span class="pill p">${tot}</span>` : ''}</h3>${g.length ? g.map((x, i) => `<details ${(state.iniAb[x.k] ?? (i < 2 || x.k === 'assinar')) ? 'open' : ''} ontoggle="state.iniAb['${x.k}']=this.open"><summary><span class="ini-pi ${x.tom}">${icon(x.ic, 18)}</span><span class="grow">${x.titulo}</span><b>${x.n}</b>${icon('abre', 16)}</summary><div>${x.html}${x.n <= x.max ? '' : x.tela ? `<a class="btn sm ghost" href="#/${x.tela}">Ver os ${x.n}</a>` : `<div class="muted small">e mais ${x.n - x.max}. Aparecem aqui conforme você resolve.</div>`}</div></details>`).join('') : empty('Tudo em dia. Nada pendente por aqui.', 'check')}</div>`;
  },

  /* ---------- números ---------- */
  numeros() {
    const t = todayISO(), ym = t.slice(0, 7), tr = DB.all('transactions');
    const antFim = addMonths(t, -1), antM = antFim.slice(0, 7), nomeAnt = MESES[+antM.slice(5) - 1].toLowerCase();
    // devolução ao paciente sai do recebido, não entra como despesa: igual ao Financeiro
    const { recebido: rec, sobrou: sobra, devolvido } = Fin.periodo(ym + '-01', t), { recebido: recA, sobrou: sobraA } = Fin.periodo(antM + '-01', antFim);
    const at = (m, ate) => DB.all('appointments').filter(a => a.status === 'Atendido' && a.data.startsWith(m) && a.data <= ate).length;
    const nAt = at(ym, t), nAtA = at(antM, antFim), tick = nAt ? rec / nAt : 0;
    const aRec = tr.filter(x => x.tipo === 'receita' && !x.pagoEm), venc = aRec.filter(x => x.vencimento < t);
    const cmp = (v, a) => { if (!a) return `sem dados de ${nomeAnt} para comparar`; const d = Math.round((v - a) / Math.abs(a) * 100); return `<span class="${d > 0 ? 'ok-t' : d < 0 ? 'err-t' : ''}">${d > 0 ? '+' : ''}${d.toLocaleString('pt-BR')}%</span> que até ${+antFim.slice(8)} de ${nomeAnt.slice(0, 3)}.`; };
    const kpi = (ic, l, v, sub) => `<div class="card kpi"><span class="lbl">${icon(ic, 16)} ${l}</span><span class="val">${v}</span><span class="sub">${sub}</span></div>`;
    const meta = +(S().metaMensal ?? 0), pct = meta ? Math.round(rec / meta * 100) : 0;
    const ult = +iso(new Date(+t.slice(0, 4), +t.slice(5, 7), 0)).slice(8), dias = (S().agenda.dias || []).map(Number);
    let rest = 0; for (let d = +t.slice(8) + 1; d <= ult; d++) if (dias.includes(parseISO(`${ym}-${String(d).padStart(2, '0')}`).getDay())) rest++;
    return `<div class="ini-sec"><h2>${MESES[+t.slice(5, 7) - 1]} até agora</h2><button class="btn sm ghost" onclick="Ini.alternarValores()" aria-pressed="${this.oculto()}">${icon(this.oculto() ? 'olhoOff' : 'olho', 18)} ${this.oculto() ? 'Mostrar valores' : 'Ocultar valores'}</button></div>
    <div class="card ini-meta">${meta ? `<div class="ini-mt"><div class="grow"><b>Meta de ${brl(meta).replace(/,00$/, '')}</b><span class="muted small">${rec >= meta ? 'Meta alcançada neste mês.' : rest ? `Faltam ${this.v(meta - rec)}, cerca de ${this.v((meta - rec) / rest)} por dia de atendimento (${rest} restante${rest > 1 ? 's' : ''}).` : `Faltam ${this.v(meta - rec)}.`}</span></div><span class="ini-pct">${pct}%</span><button class="btn sm ghost icon" aria-label="Alterar meta" onclick="Ini.meta()">${icon('edit', 18)}</button></div><div class="ini-bar" role="progressbar" aria-label="Meta do mês" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, pct)}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>` : `<div class="ini-mt"><div class="grow"><b>Defina uma meta para o mês</b><span class="muted small">Acompanhe aqui quanto já entrou e quanto falta.</span></div><button class="btn sm" onclick="Ini.meta()">${icon('alvo', 18)} Definir meta</button></div>`}</div>
    <div class="grid g4 mb">
      ${kpi('money', 'Recebido no mês', this.v(rec), (devolvido ? `<span data-devol>Já descontados ${this.v(devolvido)} devolvidos.</span> ` : '') + cmp(rec, recA))}
      ${kpi('wallet', 'Sobrou no mês', this.v(sobra), `Sem as taxas de cartão${sobraA ? '. ' : ', '}${cmp(sobra, sobraA)}`)}
      ${kpi('users', 'Atendimentos', nAt, nAt ? `Média de ${this.v(tick)} por atendimento` : cmp(nAt, nAtA))}
      ${kpi('clock', 'A receber, no total', this.v(sum(aRec, 'valor')), venc.length ? `<span class="err-t">${this.v(sum(venc, 'valor'))} vencido</span>` : 'Nada vencido')}
    </div>`;
  },
  grafico() {
    const ym = todayISO().slice(0, 7), ms = [];
    for (let i = 5; i >= 0; i--) { const m = addMonths(ym + '-01', -i).slice(0, 7), z = Fin.periodo(m + '-01', m + '-31'); ms.push({ m, r: z.recebido, d: z.despesas }); }
    const mx = Math.max(1, ...ms.map(x => Math.max(x.r, x.d))), c = v => v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : Math.round(v);
    return `<div class="card"><h3>${icon('chart')} <span class="grow">Últimos 6 meses</span></h3><div class="legend"><span><i class="dot ini-r"></i>Recebido</span><span><i class="dot ini-d"></i>Despesas pagas</span></div>
      <div class="bars ini-bars">${ms.map(x => `<div class="b"><span class="ini-v tiny">${x.r ? c(x.r) : ''}</span><div class="cols"><div class="c r" style="height:${Math.max(0, x.r) / mx * 100}%" title="Recebido ${brl(x.r)}"></div><div class="c d" style="height:${x.d / mx * 100}%" title="Despesas ${brl(x.d)}"></div></div><small>${MES_C[+x.m.slice(5) - 1]}</small></div>`).join('')}</div></div>`;
  },
  aniversarios() {
    const t = todayISO(), an = +t.slice(0, 4);
    const l = DB.all('patients').filter(p => p.ativo !== false && p.nascimento).map(p => { let d = `${an}-${p.nascimento.slice(5)}`; if (d < t) d = `${an + 1}-${p.nascimento.slice(5)}`; return { p, d, em: diffDays(t, d) }; }).filter(x => x.em <= 30).sort((a, b) => a.em - b.em);
    return `<div class="card"><h3>${icon('gift')} <span class="grow">Próximos aniversários</span></h3>${l.length ? l.slice(0, 5).map(({ p, d, em }) => `<div class="li" onclick="location.hash='#/paciente/${p.id}'">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">${em === 0 ? 'Hoje' : em === 1 ? 'Amanhã' : `${+d.slice(8)} de ${MESES[+d.slice(5, 7) - 1].toLowerCase()}`} · ${+d.slice(0, 4) - +p.nascimento.slice(0, 4)} anos</div></div>${em === 0 && CRM.podeMsg(p, 'aniversarios') ? `<button class="btn sm icon wa" aria-label="Parabenizar no WhatsApp" onclick="event.stopPropagation();Ini.waAniv('${p.id}')">${icon('wa', 18)}</button>` : ''}</div>`).join('') : empty('Nenhum aniversário nos próximos 30 dias.', 'gift')}</div>`;
  },
  // atualiza o relógio da central sem redesenhar o resto
  tique() { if (!S() || document.hidden || $('#modals .overlay') || !$('#iniHero')) return; $('#iniHero').innerHTML = this.hero(); $('#iniDia').innerHTML = this.dia(); },
};
Object.assign(ICONS, {
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  tasks: '<path d="m3.5 6.5 1.5 1.5 3-3M3.5 16.5 5 18l3-3M12 7h9M12 17h9"/>',
  alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  olhoOff: '<path d="M4 4l16 16M9.9 5.3A9.6 9.6 0 0 1 12 5c6.400 0 10 7 10 7a17 17 0 0 1-3.200 4M6.300 7.200A17 17 0 0 0 2 12s3.600 7 10 7a9.600 9.600 0 0 0 4.200-1M9.900 10a3 3 0 0 0 4.200 4.200"/>',
  frasco: '<path d="M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 14.500h9"/>',
});
setInterval(() => Ini.tique(), 60000);

Pages.inicio = {
  title: () => 'Início',
  render() {
    const t = todayISO(), c = S().clinica, h = new Date().getHours(), saud = h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const bk = S().ultimoBackup, bkDias = bk ? diffDays(bk.slice(0, 10), t) : 999;
    return `<div class="${Ini.oculto() ? 'ini-ocultos' : ''}">
    <div class="welcome ini-ola"><h2>${saud}${Perfil.recepcao() ? ', ' + esc(Perfil.curto()) : c.profissional ? ', ' + esc([c.titulo, c.profissional.split(' ')[0]].filter(Boolean).join(' ')) : ''}</h2><div class="muted">${fmtDiaSemana(t)}</div></div>
    ${!Cloud.on() && bkDias > 7 && DB.all('patients').length ? `<div class="alert warn">${icon('shield')}<div><b>Os dados estão só neste aparelho.</b> ${bk ? `A última cópia de segurança foi há ${bkDias} dias.` : 'Ainda não há cópia de segurança.'} <a href="#/config" style="color:inherit;font-weight:700">Entrar na nuvem ou fazer uma cópia</a></div></div>` : ''}${Cloud.on() && bkDias > 30 && !Perfil.recepcao() && DB.all('patients').length > 4 ? `<div class="alert info">${icon('download')}<div><b>Hora de guardar uma cópia fora da nuvem.</b> ${bk ? `A última foi há ${bkDias} dias.` : 'Ainda não há nenhuma.'} Seus dados estão salvos; é uma segurança a mais, uma vez por mês. <a href="#/config/backup" style="color:inherit;font-weight:700">Guardar cópia</a></div></div>` : ''}
    <div class="ini-grid"><div class="ini-a" id="iniHero">${Ini.hero()}</div><div class="ini-b" id="iniDia">${Ini.dia()}</div><div class="ini-c">${Ini.pendencias()}</div></div>
    ${Perfil.pode('relatorios') ? `${Ini.numeros()}
    <div class="grid g-main">${Ini.grafico()}${Ini.aniversarios()}</div>` : `<div class="mt">${Ini.aniversarios()}</div>`}</div>`;
  },
};
