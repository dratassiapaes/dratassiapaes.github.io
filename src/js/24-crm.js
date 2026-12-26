/* ======================= RELACIONAMENTO (CRM) =======================
   Contatos ficam em paciente.contatos (ou lead.contatos): { id, tipo, ref, em, por, canal, ate }
   canal: whatsapp | telefone | adiado | dispensado */
ICONS.crmSmile = '<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01M15 9.5h.01M8 14c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4"/>';
ICONS.crmPlay = '<path d="M7 4.5v15l12-7.5z"/>';
ICONS.crmFunnel = '<path d="M3 4.5h18l-7 8.5v6.5l-4-2V13z"/>';
ICONS.crmShare = '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="m8.4 10.8 6.8-4M8.4 13.2l6.8 4"/>';

/* Textos padrão das mensagens novas. As antigas continuam em Configurações → Mensagens. */
const CRM_MSGS = {
  pos1: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Passando para saber como você está depois do atendimento do dia {{data}}. Está tudo bem? Se notar algo diferente ou tiver dúvida sobre os cuidados, me conte por aqui.',
  pos7: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Já faz uma semana do seu atendimento. Como você está? Se tiver alguma dúvida, pode perguntar por aqui.',
  faltou: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Não conseguimos nos ver no dia {{data}}, às {{hora}}. Espero que esteja tudo bem. Quer que eu veja um novo horário para você?',
  orcamentoParado: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Ficou alguma dúvida sobre o plano que montamos no dia {{data}}? Posso explicar com calma ou conversar sobre a forma de pagamento.',
  avaliacao: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Se puder contar como foi a sua experiência com a gente, sua avaliação no Google ajuda outras pessoas a conhecer o consultório: {{link}}',
  lead: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Vi que você se interessou por {{procedimento}}. Quer que eu veja um horário de avaliação para você?',
  cuidar: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Vi a sua resposta na nossa pesquisa e gostaria de entender melhor o que aconteceu. Qual é o melhor horário para eu te ligar?',
  indicacao: 'Oi, {{nome}}! Aqui é da equipe {{profissional}}. Soubemos que você indicou o nosso trabalho para alguém. Muito obrigada pela confiança!',
};
const CRM_ETAPAS = [['novo', 'Novo'], ['conversando', 'Conversando'], ['avaliacao', 'Avaliação marcada'], ['fechou', 'Fechou'], ['perdeu', 'Não fechou']];
const CRM_MOTIVOS = ['Preço', 'Parou de responder', 'Fechou com outro profissional', 'Distância', 'Falta de horário', 'Só estava pesquisando', 'Outro'];

/* janela: por quantos dias a mesma fila não repete a pessoa (0 = uma única vez por item).
   leve: contato comercial, respeita 3 dias de descanso entre um e outro. essencial: quem não aceita WhatsApp aparece para ligação. */
const CRM_FILAS = [
  { k: 'confirmar', l: 'Confirmar presença', ic: 'calendar', msg: 'confirmacao', janela: 0, essencial: true, dica: 'Quem ainda não confirmou hoje e no próximo dia de atendimento.', vazio: 'Ninguém esperando confirmação.', amplo: 'Próximos 2 dias, com confirmados' },
  { k: 'cuidar', l: 'Nota baixa', ic: 'alert', msg: 'cuidar', janela: 0, essencial: true, dica: 'Pacientes que deram nota de 0 a 6. Uma ligação costuma valer mais que mensagem.', vazio: 'Nenhuma nota baixa sem retorno.' },
  { k: 'pos1', l: 'Dia seguinte', ic: 'heart', msg: 'pos1', janela: 0, essencial: true, dica: 'Atendidos ontem (ou nos últimos 3 dias, se passou batido).', vazio: 'Ninguém para acompanhar hoje.' },
  { k: 'pos7', l: 'Uma semana depois', ic: 'history', msg: 'pos7', janela: 0, essencial: true, dica: 'Procedimentos feitos entre 7 e 10 dias atrás.', vazio: 'Ninguém completando uma semana.' },
  { k: 'faltou', l: 'Faltou', ic: 'x', msg: 'faltou', janela: 0, essencial: true, dica: 'Faltas dos últimos 14 dias, sem novo horário marcado.', vazio: 'Nenhuma falta sem remarcação.' },
  { k: 'leads', l: 'Interessados', ic: 'crmFunnel', msg: 'lead', janela: 1, dica: 'Interessados novos ou com próxima ação vencida.', vazio: 'Nenhum interessado esperando resposta.' },
  { k: 'orcamento', l: 'Orçamento parado', ic: 'file', msg: 'orcamentoParado', janela: 7, leve: true, dica: 'Orçamentos em aberto há 3 dias ou mais (até 4 meses).', vazio: 'Nenhum orçamento parado.' },
  { k: 'retornos', l: 'Retorno', ic: 'refresh', msg: 'retorno', janela: 21, leve: true, dica: 'Retorno vencido ou nos próximos 7 dias, sem horário marcado. O prazo vem de cada procedimento.', vazio: 'Nenhum retorno vencendo.', amplo: 'Próximos 30 dias, com agendados' },
  { k: 'aniversarios', l: 'Aniversário', ic: 'gift', msg: 'aniversario', janela: 300, dica: 'Aniversariantes de hoje e dos últimos 2 dias.', vazio: 'Nenhum aniversário hoje.', amplo: 'Ver o mês todo' },
  { k: 'avaliacao', l: 'Avaliação no Google', ic: 'star', msg: 'avaliacao', janela: 365, leve: true, dica: 'Atendidos entre 2 e 20 dias atrás, no máximo um convite por ano. O Google pede que o convite seja feito a todos, não só a quem elogiou.', vazio: 'Ninguém para convidar agora.' },
  { k: 'inativos', l: 'Sumidos', ic: 'clock', msg: 'inativo', janela: 60, leve: true, dica: '', vazio: 'Nenhum paciente sumido.', amplo: 'Incluir quem já está na fila de retorno' },
  { k: 'cobranca', l: 'Pagamentos', ic: 'wallet', msg: 'cobranca', janela: 7, essencial: true, dica: 'Parcelas vencidas ou que vencem em até 3 dias.', vazio: 'Nenhuma cobrança pendente.' },
];

const CRM_DIVULGA = ['aniversarios', 'inativos', 'avaliacao'];
const CRM = {
  /* ---------- usados também pelo Início (não mudar a assinatura) ---------- */
  retornos() {
    const t = todayISO(); const last = {};
    const mark = (pid, procs, d) => (procs || []).forEach(pr => { const k = pid + '|' + pr; if (!last[k] || last[k] < d) last[k] = d; });
    DB.all('records').forEach(r => mark(r.pacienteId, r.procedimentos || [r.procedimentoId], r.data));
    DB.all('appointments').forEach(a => a.status === 'Atendido' && mark(a.pacienteId, a.procedimentos, a.data));
    const futuros = {}; DB.all('appointments').forEach(a => { if (a.data >= t && !['Cancelado', 'Faltou'].includes(a.status) && !a.bloqueio) futuros[a.pacienteId] = true; });
    const out = [];
    Object.entries(last).forEach(([k, ultima]) => {
      const [pid, prId] = k.split('|'); const pr = proc(prId); const p = pac(pid);
      if (!pr || !+pr.retornoDias || !p || p.ativo === false) return;
      const prox = addDays(ultima, +pr.retornoDias); const dias = diffDays(t, prox);
      if (dias > 30 || dias < -150) return;
      out.push({ p, proc: pr, ultima, prox, dias, agendado: !!futuros[pid] });
    });
    return out.sort((a, b) => a.agendado - b.agendado || a.dias - b.dias);
  },
  waRetorno(pid, prId, ultima) {
    const p = pac(pid); if (!p) return;
    this.enviar([this.item('retornos', '', p, { sub: `${proc(prId)?.nome || 'Retorno'} · último ${fmtDate(ultima)}`, vars: { procedimento: proc(prId)?.nome || '', ultima: fmtDate(ultima) } })]);
  },

  /* ---------- apoio ---------- */
  podeWhats: p => p.aceitaWhats !== false && p.waOk !== 'N', // waOk: campo do cadastro do paciente
  /* além do WhatsApp: divulgação (aniversário, sumidos, convite para avaliar) depende da escolha de campanhas do termo de privacidade;
     lembrete de retorno segue a escolha própria ou, se ela não foi feita, a de campanhas. Confirmação, pós e cobrança seguem só o WhatsApp. */
  podeMsg(p, k) { if (!CRM.podeWhats(p)) return false; if (k === 'retornos') return p.manutOk ? p.manutOk !== 'N' : p.mktOk !== 'N'; return !CRM_DIVULGA.includes(k) || p.mktOk !== 'N'; },
  fila: k => CRM_FILAS.find(f => f.k === k),
  tpl: k => S().msgs[k] ?? CRM_MSGS[k] ?? '',
  quem: () => localStorage.getItem('crm_quem') || S().clinica.profissional || 'Equipe',
  dia: em => iso(new Date(em)),
  quando(em) { const d = this.dia(em), t = todayISO(), n = diffDays(d, t); const h = new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return n === 0 ? `hoje às ${h}` : n === 1 ? `ontem às ${h}` : `em ${fmtDate(d)}`; },
  lista(nomes) { return nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0] || ''; },
  procs: a => CRM.lista((a.procedimentos || []).map(id => (proc(id) || {}).nome).filter(Boolean)),
  item(fila, ref, p, o = {}) { const lead = !!o.lead; return { id: `${fila}|${lead ? 'l' : 'p'}${p.id}|${ref}`, fila, ref, p, lead, sub: '', vars: {}, ordem: '', ...o }; },
  texto(it) { return it.texto ?? fillTpl(this.tpl(it.msg || this.fila(it.fila).msg), msgVars(it.p, { link: S().linkAvaliacao || '', ...it.vars })); },
  ultimo(p) { return (p.contatos || []).filter(c => c.canal === 'whatsapp' || c.canal === 'telefone').sort((a, b) => a.em.localeCompare(b.em)).pop(); },
  /* já resolvido? devolve o contato que tira a pessoa da fila (ou null) */
  feito(it) {
    const f = this.fila(it.fila), t = todayISO(); if (!f) return null;
    const meus = (it.p.contatos || []).filter(c => c.tipo === it.fila && (it.ref === '' || !c.ref || c.ref === it.ref)).sort((a, b) => b.em.localeCompare(a.em));
    for (const c of meus) { if (c.canal === 'adiado') { if (t < c.ate) return c; continue; } if (!f.janela || diffDays(this.dia(c.em), t) < f.janela) return c; }
    if (f.leve) { const r = (it.p.contatos || []).find(c => c.canal === 'whatsapp' && c.tipo !== it.fila && this.fila(c.tipo)?.leve && diffDays(this.dia(c.em), t) < 3); if (r) return { ...r, descanso: true }; }
    return null;
  },
  registrar(it, canal, extra = {}) {
    const col = it.lead ? 'leads' : 'patients'; const o = DB.get(col, it.p.id); if (!o) return null;
    const c = { id: uid(), tipo: it.fila, ref: it.ref, em: new Date().toISOString(), por: this.quem(), canal, ...extra };
    o.contatos = [...(o.contatos || []), c].slice(-80);
    const falou = canal === 'whatsapp' || canal === 'telefone';
    if (it.lead && falou) { if (o.etapa === 'novo') this.etapaSet(o, 'conversando'); o.proxData = addDays(todayISO(), 3); o.proxAcao = 'Ver se respondeu'; }
    if (it.lead && canal === 'adiado') o.proxData = extra.ate;
    DB.put(col, o); it.p = o;
    if (it.fila === 'cuidar' && (falou || canal === 'dispensado')) this.tratar(it.ref);
    return c;
  },
  desfazer(col, id, cid) { const o = DB.get(col, id); if (!o) return; o.contatos = (o.contatos || []).filter(c => c.id !== cid); DB.put(col, o); refresh(); UI.toast('Voltou para a fila'); },

  /* ---------- filas ---------- */
  indice() {
    const t = todayISO(), x = { t, futuro: {}, ultima: {} };
    DB.all('appointments').forEach(a => {
      if (a.bloqueio || !a.pacienteId) return;
      if (a.data >= t && !['Cancelado', 'Faltou', 'Atendido'].includes(a.status)) x.futuro[a.pacienteId] = true;
      if (a.status === 'Atendido' && (x.ultima[a.pacienteId] || '') < a.data) x.ultima[a.pacienteId] = a.data;
    });
    x.prox = addDays(t, 1); const dias = S().agenda.dias || [];
    for (let i = 1; i <= 5; i++) { const d = addDays(t, i); if (dias.includes(parseISO(d).getDay()) || DB.all('appointments').some(a => a.data === d && !a.bloqueio && a.status === 'Agendado')) { x.prox = d; break; } }
    return x;
  },
  itens(k, x = this.indice(), amplo = false) {
    const t = x.t, out = [], ags = () => DB.all('appointments').filter(a => !a.bloqueio && a.pacienteId);
    const add = (ref, p, o) => { if (p && (o?.lead || p.ativo !== false)) out.push(this.item(k, ref, p, o)); };
    const soConsulta = a => (a.procedimentos || []).map(id => (proc(id) || {}).nome).filter(Boolean).every(n => /^(consulta|retorno|avalia)/i.test(n));
    const vA = a => ({ data: fmtDate(a.data).slice(0, 5), hora: a.hora, procedimento: this.procs(a) || 'seu atendimento' });
    if (k === 'confirmar') {
      const ate = amplo && addDays(t, 2) > x.prox ? addDays(t, 2) : x.prox;
      ags().filter(a => a.data >= t && a.data <= ate && (a.status === 'Agendado' || (amplo && a.status === 'Confirmado'))).forEach(a => add(`${a.id}|${a.data}|${a.hora}`, pac(a.pacienteId), { ag: a.id, ordem: a.data + a.hora, sub: `${a.data === t ? 'Hoje' : a.data === addDays(t, 1) ? 'Amanhã' : fmtDiaSemana(a.data)} às ${a.hora} · ${this.procs(a) || 'consulta'}`, pill: a.status === 'Confirmado' ? ['ok', 'Confirmado'] : null, vars: { ...vA(a), data: fmtDiaSemana(a.data), procedimento: this.procs(a) || 'consulta' } }));
    }
    if (k === 'pos1' || k === 'pos7') {
      const [de, ate] = k === 'pos1' ? [addDays(t, -3), addDays(t, -1)] : [addDays(t, -10), addDays(t, -7)];
      ags().filter(a => a.status === 'Atendido' && a.data >= de && a.data <= ate && !soConsulta(a)).forEach(a => add(a.id, pac(a.pacienteId), { ordem: a.data + a.hora, sub: `${this.procs(a)} · ${fmtDate(a.data).slice(0, 5)} (há ${diffDays(a.data, t)} dia${diffDays(a.data, t) > 1 ? 's' : ''})`, vars: vA(a) }));
    }
    if (k === 'faltou') ags().filter(a => a.status === 'Faltou' && a.data >= addDays(t, -14) && a.data <= t && !x.futuro[a.pacienteId] && (x.ultima[a.pacienteId] || '') < a.data).forEach(a => add(a.id, pac(a.pacienteId), { ordem: a.data, sub: `Faltou ${fmtDate(a.data).slice(0, 5)} às ${a.hora} · ${this.procs(a) || 'consulta'}`, vars: vA(a), procs: a.procedimentos }));
    if (k === 'retornos') {
      const porP = {}; (x.ret = x.ret || this.retornos()).forEach(r => { if (amplo || (!r.agendado && r.dias <= 7)) (porP[r.p.id] = porP[r.p.id] || []).push(r); });
      Object.values(porP).forEach(rs => { const r = rs[0]; add('', r.p, { ordem: r.prox, sub: `${r.proc.nome} · último ${fmtDate(r.ultima)}${rs.length > 1 ? ` · mais ${rs.length - 1} retorno${rs.length > 2 ? 's' : ''}` : ''}`, pill: r.agendado ? ['ok', 'Já agendado'] : r.dias < 0 ? ['err', `Venceu há ${-r.dias} d`] : r.dias === 0 ? ['warn', 'Vence hoje'] : ['warn', `Em ${r.dias} d`], vars: { procedimento: r.proc.nome, ultima: fmtDate(r.ultima) }, procs: [r.proc.id] }); });
    }
    if (k === 'aniversarios') {
      const mes = state.crmMes || +t.slice(5, 7), ano = t.slice(0, 4);
      const bate = p => { if (amplo) return +p.nascimento.slice(5, 7) === mes ? p.nascimento.slice(8) : null; for (let i = 0; i <= 2; i++) { const d = addDays(t, -i); const md = p.nascimento.slice(5); if (md === d.slice(5) || (md === '02-29' && d.slice(5) === '02-28' && addDays(d, 1).slice(5) === '03-01')) return String(i); } return null; };
      DB.all('patients').forEach(p => { if (!/^\d{4}-\d\d-\d\d/.test(p.nascimento || '')) return; const b = bate(p); if (b === null) return; const hoje = p.nascimento.slice(5) === t.slice(5); add(ano, p, { ordem: amplo ? b : String(9 - b), sub: `Dia ${p.nascimento.slice(8)}/${p.nascimento.slice(5, 7)} · ${+ano - +p.nascimento.slice(0, 4)} anos`, pill: hoje ? ['p', 'Hoje'] : !amplo ? ['warn', b === '1' ? 'Foi ontem' : 'Foi anteontem'] : null }); });
    }
    if (k === 'orcamento') DB.all('budgets').filter(b => b.status === 'Em aberto' && b.data <= addDays(t, -3) && b.data >= addDays(t, -120) && !(b.retornoEm > t)).forEach(b => add(b.id, pac(b.pacienteId), { orc: b.id, ordem: b.data, sub: `${this.lista((b.itens || []).map(i => i.nome).slice(0, 2)) || 'Orçamento'} · parado há ${diffDays(b.data, t)} dias`, pill: ['info', brl(Orc.total(b))], vars: { data: fmtDate(b.data).slice(0, 5), procedimento: this.lista((b.itens || []).map(i => i.nome).slice(0, 3)), total: brl(Orc.total(b)) } }));
    if (k === 'inativos') {
      const lim = addDays(t, -(+S().inativoDias || 180)); const emRet = amplo ? {} : Object.fromEntries((x.ret = x.ret || this.retornos()).map(r => [r.p.id, 1]));
      DB.all('patients').forEach(p => { const u = x.ultima[p.id]; if (u && u < lim && !x.futuro[p.id] && !emRet[p.id]) add('', p, { ordem: u, sub: `Última visita ${fmtDate(u)} (há ${Math.round(diffDays(u, t) / 30)} meses)` }); });
    }
    if (k === 'avaliacao' && S().linkAvaliacao) { const v = {}; ags().filter(a => a.status === 'Atendido' && a.data >= addDays(t, -20) && a.data <= addDays(t, -2)).forEach(a => { if (!v[a.pacienteId] || v[a.pacienteId].data < a.data) v[a.pacienteId] = a; }); Object.values(v).forEach(a => add('', pac(a.pacienteId), { ordem: a.data, sub: `Atendido em ${fmtDate(a.data).slice(0, 5)} · ${this.procs(a) || 'consulta'}` })); }
    if (k === 'cobranca') DB.all('transactions').filter(y => y.tipo === 'receita' && !y.pagoEm && y.pacienteId && y.vencimento && y.vencimento <= addDays(t, 3)).forEach(y => add(y.id, pac(y.pacienteId), { trans: y.id, ordem: y.vencimento, sub: `${y.descricao} · ${y.vencimento < t ? 'venceu' : 'vence'} ${fmtDate(y.vencimento)}`, pill: [y.vencimento < t ? 'err' : 'warn', brl(y.valor)], vars: { valor: brl(y.valor), vencimento: fmtDate(y.vencimento), descricao: y.descricao } }));
    if (k === 'cuidar') DB.all('surveys').filter(s => +s.nota <= 6 && !CRM.tratado(s) && s.pacienteId && s.data >= addDays(t, -60)).forEach(s => add(s.id, pac(s.pacienteId), { ordem: s.data, sub: s.comentario ? CRM.coment(s) : `Respondeu em ${fmtDate(s.data)}, sem comentário`, pill: ['err', 'Nota ' + s.nota] }));
    if (k === 'leads') DB.all('leads').filter(l => ['novo', 'conversando', 'avaliacao'].includes(l.etapa) && (l.proxData ? l.proxData <= t : l.etapa === 'novo')).forEach(l => add('', l, { lead: true, ordem: l.proxData || l.criadoEm || '', sub: [l.interesse, l.origem, l.proxAcao].filter(Boolean).join(' · ') || 'Interessado novo', pill: ['info', (CRM_ETAPAS.find(e => e[0] === l.etapa) || [])[1]], vars: { procedimento: l.interesse || 'nossos tratamentos' } }));
    return out.sort((a, b) => String(a.ordem).localeCompare(String(b.ordem)));
  },
  /* separa a fila em: para falar, só por telefone, já resolvidos, bloqueados (não autorizou) */
  separa(k, x, amplo) {
    const f = this.fila(k), r = { falar: [], ligar: [], feitos: [], bloq: 0 };
    this.itens(k, x, amplo).forEach(it => {
      const c = this.feito(it); if (c) { it.contato = c; r.feitos.push(it); return; }
      if (!CRM.podeMsg(it.p, k)) { if (f.essencial || it.lead) r.ligar.push(it); else r.bloq++; return; }
      r.falar.push(it);
    });
    return r;
  },

  /* ---------- envio em sequência ---------- */
  enviar(lista) {
    lista = lista.filter(Boolean); if (!lista.length) return UI.toast('Ninguém nesta fila agora', 'err');
    const pode = i => CRM.podeMsg(i.p, i.fila); if (!lista.some(pode)) return UI.toast(lista.some(i => CRM.podeWhats(i.p)) ? 'Este paciente não autorizou este tipo de mensagem' : 'Este paciente não autorizou contato por WhatsApp', 'err');
    lista = lista.filter(pode);
    let i = 0, aberto = false; const cont = { enviadas: 0, puladas: 0 };
    const m = UI.modal({ title: lista.length > 1 ? 'Mensagens em sequência' : 'Mensagem', body: '<div data-env></div>', onClose: () => refresh() });
    const el = $('[data-env]', m);
    const prox = () => { i++; aberto = false; desenha(); };
    const desenha = () => {
      if (i >= lista.length) {
        localStorage.removeItem('crm_pend');
        if (lista.length === 1) { UI.close(m); return; }
        el.innerHTML = `<div class="crm-fim">${icon('check', 44, 2)}<h3>Fila concluída</h3><p>${cont.enviadas} marcada${cont.enviadas === 1 ? '' : 's'} como enviada${cont.enviadas === 1 ? '' : 's'}${cont.puladas ? ` · ${cont.puladas} pulada${cont.puladas === 1 ? '' : 's'}` : ''}</p><button class="btn primary crm-b" data-ok>Fechar</button></div>`;
        $('[data-ok]', el).onclick = () => UI.close(m); return;
      }
      const it = lista[i], tel = digits(it.p.celular), f = this.fila(it.fila);
      el.innerHTML = `${lista.length > 1 ? `<div class="crm-prog"><div><i style="width:${i / lista.length * 100}%"></i></div><span>${i + 1} de ${lista.length}</span></div>` : ''}
        <div class="crm-quem">${avatarHTML(it.p)}<div><b>${esc(it.p.nome)}</b><span>${esc(it.sub)}</span></div>${f ? `<span class="pill p">${f.l}</span>` : ''}</div>
        <label class="fld"><span>Mensagem (pode mudar antes de enviar)</span><textarea rows="7" data-txt>${esc(this.texto(it))}</textarea></label>
        ${aberto ? `<div class="alert ok crm-conf">${icon('wa')}<div>O WhatsApp abriu com o texto pronto. Depois de apertar <b>enviar</b> lá, volte e marque aqui.</div></div>` : tel ? '' : `<div class="alert warn">${icon('phone')}<div>Sem celular no cadastro. ${it.lead ? '' : 'Complete o cadastro ou pule.'}</div></div>`}
        <div class="crm-env-b">${aberto ? `<button class="btn crm-b" data-a="abrir">${icon('wa', 18)} Abrir de novo</button><button class="btn primary crm-b" data-a="enviei">${icon('check', 18)} Enviei${i < lista.length - 1 ? ', próxima' : ''}</button>` : `${lista.length > 1 ? '<button class="btn crm-b" data-a="pular">Pular</button>' : ''}<button class="btn wa crm-b" data-a="abrir" ${tel ? '' : 'disabled'}>${icon('wa', 18)} Abrir no WhatsApp</button>`}</div>
        <div class="crm-env-m"><button data-a="copiar">${icon('copy', 16)} Copiar texto</button>${f ? `<button data-a="fone">${icon('phone', 16)} Já falei por telefone</button><button data-a="adiar">${icon('clock', 16)} Lembrar em 7 dias</button>` : ''}<button data-a="modelo">${icon('edit', 16)} Mudar o modelo</button><button data-a="naoquer">${icon('x', 16)} Não quer receber mensagens</button></div>`;
      const txt = $('[data-txt]', el); txt.oninput = () => { it.texto = txt.value; };
      $$('[data-a]', el).forEach(b => b.onclick = async () => {
        const a = b.dataset.a;
        if (a === 'abrir') { openWA(it.p.celular, txt.value); aberto = true; localStorage.setItem('crm_pend', JSON.stringify({ fila: it.fila, ref: it.ref, pid: it.p.id, lead: it.lead, em: Date.now() })); desenha(); }
        if (a === 'enviei') { this.registrar(it, 'whatsapp'); localStorage.removeItem('crm_pend'); cont.enviadas++; UI.toast('Marcada como enviada'); prox(); }
        if (a === 'pular') { cont.puladas++; prox(); }
        if (a === 'fone') { this.registrar(it, 'telefone'); UI.toast('Contato registrado'); prox(); }
        if (a === 'adiar') { this.registrar(it, 'adiado', { ate: addDays(todayISO(), 7) }); UI.toast('Volta para a fila em 7 dias'); cont.puladas++; prox(); }
        if (a === 'copiar') { try { await navigator.clipboard.writeText(txt.value); UI.toast('Texto copiado'); } catch { txt.select(); UI.toast('Selecione e copie o texto', 'err'); } }
        if (a === 'modelo') App.crmModelo(it.msg || f.msg, () => { delete it.texto; desenha(); });
        if (a === 'naoquer') { if (await UI.confirm(`Parar de sugerir mensagens de WhatsApp para <b>${esc(it.p.nome)}</b>? Você pode voltar atrás quando quiser.`, { ok: 'Parar mensagens' })) { this.aceita(it, false); prox(); } }
      });
    };
    desenha(); return m;
  },
  aceita(it, v) { const col = it.lead ? 'leads' : 'patients', o = DB.get(col, it.p.id); if (!o) return; o.aceitaWhats = v; if (!it.lead) { o.waOk = v ? 'S' : 'N'; o.waOkEm = todayISO(); } DB.put(col, o); it.p = o; UI.toast(v ? 'Mensagens liberadas' : 'Não vamos mais sugerir WhatsApp para esta pessoa'); },
  divulga(it, v) { const o = DB.get('patients', it.p.id); if (!o) return; o.mktOk = v ? 'S' : 'N'; o.mktOkEm = todayISO(); DB.put('patients', o); it.p = o; UI.toast(v ? 'Novidades e campanhas liberadas' : 'Sem novidades nem campanhas para esta pessoa'); refresh(); },
  /* fila com todo mundo do dia, uma mensagem por pessoa */
  tudo(s) { const x = s ? null : this.indice(), v = {}, out = []; CRM_FILAS.forEach(f => { if (f.k !== 'cuidar') (s ? s[f.k] : this.separa(f.k, x)).falar.forEach(it => { const k = (it.lead ? 'l' : 'p') + it.p.id; if (!v[k] && digits(it.p.celular)) { v[k] = 1; out.push(it); } }); }); return out; },

  /* ---------- interessados ---------- */
  etapaSet(l, e) { if (l.etapa === e) return; l.etapa = e; l.historico = [...(l.historico || []), { etapa: e, em: todayISO() }]; if (e === 'fechou' || e === 'perdeu') { l.fechadoEm = todayISO(); l.proxData = ''; l.proxAcao = ''; } else l.fechadoEm = ''; if (e !== 'perdeu') l.motivoPerda = ''; },
  foneChave: v => { let d = digits(v); if (d.length > 11 && d.startsWith('55')) d = d.slice(2); return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : ''; },
  acharPaciente(l) {
    const k = this.foneChave(l.celular), n = norm(l.nome).trim().replace(/\s+/g, ' '); const ps = DB.all('patients');
    const f = k && ps.find(p => this.foneChave(p.celular) === k); if (f) return { p: f, por: 'celular' };
    const q = n.includes(' ') && ps.find(p => norm(p.nome).trim().replace(/\s+/g, ' ') === n); return q ? { p: q, por: 'nome' } : null;
  },
  /* transforma em paciente sem duplicar; devolve o paciente (ou null se cancelou) */
  converter(id) {
    return new Promise(res => {
      const l = DB.get('leads', id); if (!l) return res(null);
      if (l.pacienteId && pac(l.pacienteId)) return res(pac(l.pacienteId));
      const liga = async p => { l.pacienteId = p.id; DB.put('leads', l); await Fichas.levar(l, p); res(pac(p.id)); };
      const cria = () => liga(DB.put('patients', { nome: l.nome, celular: l.celular || '', instagram: l.instagram || '', origem: l.origem || '', indicadoPorId: l.indicadoPorId || '', indicadoPor: l.indicadoPorId ? pacNome(l.indicadoPorId) : '', obs: l.interesse ? 'Interesse inicial: ' + l.interesse : '', ativo: true, criadoEm: todayISO(), tags: [], endereco: {}, ...(this.podeWhats(l) ? {} : { aceitaWhats: false, waOk: 'N', waOkEm: todayISO() }) }));
      const a = this.acharPaciente(l); if (!a) { cria(); UI.toast('Cadastro de paciente criado'); return; }
      let ok = false;
      UI.modal({ title: 'Já existe um cadastro parecido', size: 'sm', onClose: () => { if (!ok) res(null); }, body: `<p style="margin-top:0">Encontrei este paciente com o mesmo ${a.por}:</p><div class="crm-quem">${avatarHTML(a.p)}<div><b>${esc(a.p.nome)}</b><span>${esc(a.p.celular || 'sem celular')}</span></div></div><p class="muted small">É a mesma pessoa que <b>${esc(l.nome)}</b>?</p>`,
        actions: [{ label: 'Não, criar novo', onClick: () => { ok = true; cria(); } }, { label: 'Sim, usar este', cls: 'primary', onClick: () => { ok = true; liga(a.p); } }] });
    });
  },
  async mover(id, e) {
    const l = DB.get('leads', id); if (!l || l.etapa === e) return;
    if (e === 'perdeu') return App.crmPerdeu(id);
    if (e === 'avaliacao' || e === 'fechou') {
      const p = await this.converter(id); if (!p) return;
      this.etapaSet(l, e); if (e === 'avaliacao') { l.proxAcao = 'Ver se compareceu'; l.proxData = ''; } DB.put('leads', l); refresh();
      if (e === 'avaliacao') { UI.toast('Agora escolha o horário da avaliação'); App.newAppt({ pacienteId: p.id }); } else UI.toast('Que bom! Paciente cadastrado');
      return;
    }
    this.etapaSet(l, e); DB.put('leads', l); refresh();
  },
  conversao(de, ate) {
    const o = {}; DB.all('leads').filter(l => (l.criadoEm || '') >= de && (l.criadoEm || '') <= ate).forEach(l => { const k = l.origem || 'Não informado'; const r = o[k] = o[k] || { origem: k, total: 0, fechou: 0, perdeu: 0, aberto: 0 }; r.total++; r[l.etapa === 'fechou' ? 'fechou' : l.etapa === 'perdeu' ? 'perdeu' : 'aberto']++; });
    return Object.values(o).map(r => ({ ...r, taxa: r.total ? r.fechou / r.total * 100 : 0 })).sort((a, b) => b.total - a.total || b.taxa - a.taxa);
  },

  /* ---------- indicações ---------- */
  indicador(p) { if (p.indicadoPorId && pac(p.indicadoPorId)) return pac(p.indicadoPorId); const n = norm(p.indicadoPor).trim(); if (!n) return null; const r = DB.all('patients').filter(q => q.id !== p.id && norm(q.nome).trim() === n); return r.length === 1 ? r[0] : null; },
  indicacoes() {
    const m = {}, soltos = []; const pagou = {}; DB.all('transactions').forEach(x => { if (x.tipo === 'receita' && x.pagoEm && x.pacienteId) (pagou[x.pacienteId] = pagou[x.pacienteId] || []).push(x); });
    const u = this.indice().ultima;
    DB.all('patients').forEach(p => { const q = this.indicador(p); if (q) { const r = m[q.id] = m[q.id] || { p: q, ind: [], vieram: 0, receita: 0 }; r.ind.push(p); if (u[p.id]) r.vieram++; r.receita = relR(r.receita + (pagou[p.id] ? Fin.recebidoPac(p.id) : 0)); } else if ((p.indicadoPor || '').trim()) soltos.push(p); });
    return { rank: Object.values(m).sort((a, b) => b.ind.length - a.ind.length || b.receita - a.receita), soltos };
  },

  /* ---------- satisfação ---------- */
  nps(ss) { const n = ss.length, prom = ss.filter(s => +s.nota >= 9).length, det = ss.filter(s => +s.nota <= 6).length; return { n, prom, det, neut: n - prom - det, nps: n ? Math.round((prom - det) / n * 100) : null }; },
  // o comentário é livre e pode falar da saúde: sem a área Prontuário, a recepção vê só a nota
  coment: s => !s.comentario ? '' : Perfil.pode('prontuario') ? `“${s.comentario}”` : 'Comentário: só a dentista vê',
  salvarNota({ pacienteId, agendamentoId = '', nota, comentario = '', canal = 'ipad' }) {
    const s = DB.put('surveys', { pacienteId, agendamentoId, nota: +nota, comentario: String(comentario).trim(), canal, data: todayISO() });
    if (s.nota <= 6) { const tk = DB.put('tasks', { titulo: `Ligar para ${pacNome(pacienteId)}: deu nota ${s.nota} na pesquisa`, obs: s.comentario ? 'O comentário está em Relacionamento, Satisfação.' : '', prazo: addDays(todayISO(), 1), pacienteId, prioridade: 'alta', origem: 'pesquisa', pesquisaId: s.id, criadoEm: todayISO() }); s.tarefaId = tk.id; DB.put('surveys', s); }
    return s;
  },
  tratado: s => !!(s.tratadoEm || (s.tarefaId && DB.get('tasks', s.tarefaId)?.feitaEm)),
  tratar(sid) { const s = DB.get('surveys', sid); if (!s) return; s.tratadoEm = todayISO(); DB.put('surveys', s); const tk = s.tarefaId && DB.get('tasks', s.tarefaId); if (tk && !tk.feitaEm) DB.put('tasks', { ...tk, feitaEm: new Date().toISOString() }); },
};

/* ======================= Tela ======================= */
const CrmUI = {
  reg: {}, // itens desenhados, por id
  amplo: {},
  linha(it, modo) {
    this.reg[it.id] = it; const k = js(it.id), u = modo === 'feito' ? null : CRM.ultimo(it.p), sem = !digits(it.p.celular);
    const abrir = it.lead ? `App.crmLead('${it.p.id}')` : `location.hash='#/paciente/${it.p.id}'`;
    const cf = it.fila === 'confirmar' && DB.get('appointments', it.ag)?.status === 'Agendado' ? `<button class="btn crm-b" onclick="CrmUI.confirmou('${it.ag}')">${icon('check', 17)} Confirmou</button>` : '';
    const c = it.contato; let info = '';
    if (modo === 'feito' && c) info = c.descanso ? `Recebeu outra mensagem ${CRM.quando(c.em)}. Esperando 3 dias.` : c.canal === 'adiado' ? `Adiado até ${fmtDate(c.ate)}` : c.canal === 'dispensado' ? 'Dispensado' : `${c.canal === 'telefone' ? 'Falou por telefone' : 'Enviado'} ${CRM.quando(c.em)}${c.por ? ' por ' + esc(c.por) : ''}`;
    else if (u) info = `Último contato ${CRM.quando(u.em)}${CRM.fila(u.tipo) ? ' (' + CRM.fila(u.tipo).l.toLowerCase() + ')' : ''}`;
    let bt;
    if (modo === 'feito') bt = `${cf}${c.descanso ? '' : `<button class="btn ghost crm-b" onclick="CRM.desfazer('${it.lead ? 'leads' : 'patients'}','${it.p.id}','${c.id}')">Desfazer</button>`}`;
    else if (modo === 'ligar') bt = `${cf}${sem ? '' : `<a class="btn crm-b" href="tel:${digits(it.p.celular)}">${icon('phone', 17)} Ligar</a>`}<button class="btn crm-b" onclick="CrmUI.reg_(${k},'telefone')">Falei</button><button class="btn ghost icon crm-b" aria-label="Mais opções" onclick="CrmUI.mais(${k})">${icon('more')}</button>`;
    else bt = `${cf}${sem ? `<button class="btn crm-b" onclick="${it.lead ? `App.crmLeadForm('${it.p.id}')` : `App.editPatient('${it.p.id}')`}">Sem celular</button>` : `<button class="btn wa crm-b" onclick="CRM.enviar([CrmUI.reg[${k}]])">${icon('wa', 18)} Mensagem</button>`}<button class="btn ghost icon crm-b" aria-label="Mais opções" onclick="CrmUI.mais(${k})">${icon('more')}</button>`;
    return `<div class="crm-it"><div class="crm-it-p" role="button" tabindex="0" onclick="${abrir}">${avatarHTML(it.p)}<div class="crm-it-t"><b>${esc(it.p.nome)}${it.pill ? ` <span class="pill ${it.pill[0]}">${esc(it.pill[1])}</span>` : ''}</b><span>${esc(it.sub)}</span>${info ? `<small>${info}</small>` : ''}</div></div><div class="crm-it-b">${bt}</div></div>`;
  },
  reg_(k, canal, extra) { const it = this.reg[k]; if (!it) return; CRM.registrar(it, canal, extra); UI.toast(canal === 'telefone' ? 'Contato registrado' : canal === 'adiado' ? 'Volta para a fila em 7 dias' : 'Tirado da fila'); refresh(); },
  confirmou(id) { const a = DB.get('appointments', id); if (!a) return; a.status = 'Confirmado'; DB.put('appointments', a); UI.toast('Presença confirmada'); refresh(); },
  mais(k) {
    const it = this.reg[k]; if (!it) return; const l = (ic, t, f) => `<a href="javascript:void 0" onclick="UI.close();${f}">${icon(ic)}<span>${t}</span></a>`; const K = js(k);
    UI.sheet(esc(it.p.nome), `<div class="sheet-menu">
      ${it.lead ? l('crmFunnel', 'Abrir interessado', `App.crmLead('${it.p.id}')`) : l('user', 'Abrir ficha', `location.hash='#/paciente/${it.p.id}'`) + l('calendar', 'Agendar horário', `App.newAppt({pacienteId:'${it.p.id}',procedimentos:${esc(JSON.stringify(it.procs || []))}})`)}
      ${it.orc ? l('file', 'Abrir orçamento', `App.editBudget('${it.orc}')`) : ''}${it.trans ? l('wallet', 'Abrir lançamento', `App.editTrans('${it.trans}')`) : ''}${it.ag ? l('calendar', 'Abrir agendamento', `App.editAppt('${it.ag}')`) : ''}
      ${digits(it.p.celular) ? `<a href="tel:${digits(it.p.celular)}" onclick="UI.close()">${icon('phone')}<span>Ligar para ${esc(it.p.celular)}</span></a>` : ''}
      ${l('check', 'Já falei por telefone', `CrmUI.reg_(${K},'telefone')`)}${l('clock', 'Lembrar em 7 dias', `CrmUI.reg_(${K},'adiado',{ate:addDays(todayISO(),7)})`)}${l('x', 'Não precisa, tirar da fila', `CrmUI.reg_(${K},'dispensado')`)}
      ${!CRM.podeWhats(it.p) ? l('wa', 'Voltou a aceitar WhatsApp', `CRM.aceita(CrmUI.reg[${K}],true);refresh()`) : l('lock', 'Não quer receber mensagens', `CRM.aceita(CrmUI.reg[${K}],false);refresh()`)}${it.lead ? '' : it.p.mktOk === 'N' ? l('gift', 'Voltou a aceitar novidades', `CRM.divulga(CrmUI.reg[${K}],true)`) : l('gift', 'Não quer novidades nem campanhas', `CRM.divulga(CrmUI.reg[${K}],false)`)}</div>`);
  },
  pendente() {
    let p; try { p = JSON.parse(localStorage.getItem('crm_pend') || 'null'); } catch { p = null; } if (!p) return '';
    const o = DB.get(p.lead ? 'leads' : 'patients', p.pid); if (!o || Date.now() - p.em > 12 * 36e5) { localStorage.removeItem('crm_pend'); return ''; }
    return `<div class="alert info crm-pend">${icon('wa')}<div>Você abriu o WhatsApp para <b>${esc(o.nome)}</b>. A mensagem foi enviada?</div><div class="btns"><button class="btn crm-b" onclick="CrmUI.pendResp(false)">Não</button><button class="btn primary crm-b" onclick="CrmUI.pendResp(true)">Sim, enviei</button></div></div>`;
  },
  pendResp(sim) { try { const p = JSON.parse(localStorage.getItem('crm_pend')); const o = DB.get(p.lead ? 'leads' : 'patients', p.pid); if (sim && o) CRM.registrar(CRM.item(p.fila, p.ref, o, { lead: p.lead }), 'whatsapp'); } catch { /* nada pendente */ } localStorage.removeItem('crm_pend'); refresh(); },

  hoje(k) {
    this.reg = {}; const x = CRM.indice(), t = x.t; const s = Object.fromEntries(CRM_FILAS.map(f => [f.k, CRM.separa(f.k, x)])); const n = f => s[f.k].falar.length + s[f.k].ligar.length;
    if (!CRM.fila(k)) k = (CRM_FILAS.find(n) || CRM_FILAS[0]).k;
    const f = CRM.fila(k), amplo = !!(f.amplo && this.amplo[k]), r = amplo ? CRM.separa(k, x, true) : s[k];
    const pessoas = new Set(CRM_FILAS.flatMap(g => [...s[g.k].falar, ...s[g.k].ligar].map(i => i.p.id))).size;
    const feitosHoje = [...DB.all('patients'), ...DB.all('leads')].reduce((a, p) => a + (p.contatos || []).filter(c => (c.canal === 'whatsapp' || c.canal === 'telefone') && CRM.dia(c.em) === t).length, 0);
    const tudo = CRM.tudo(s).length, /* reaproveita as filas já montadas acima */ dica = k === 'inativos' ? `Sem atendimento há mais de ${S().inativoDias || 180} dias e sem horário marcado.` : f.dica;
    const semLink = k === 'avaliacao' && !S().linkAvaliacao;
    return `${this.pendente()}
    <div class="crm-topo"><div class="grow"><b>${pessoas ? `${pessoas} pessoa${pessoas > 1 ? 's' : ''} para falar hoje` : 'Tudo em dia por aqui'}</b><span>${feitosHoje ? `${feitosHoje} contato${feitosHoje > 1 ? 's' : ''} já feito${feitosHoje > 1 ? 's' : ''} hoje` : 'O texto vai pronto; quem aperta enviar no WhatsApp é você.'}</span></div>
      <button class="btn crm-b" onclick="App.crmHist()">${icon('history', 18)} Histórico</button><button class="btn icon crm-b" aria-label="Ajustes" onclick="App.crmAjustes()">${icon('settings', 18)}</button>${tudo > 1 ? `<button class="btn primary crm-b" onclick="CRM.enviar(CRM.tudo())">${icon('crmPlay', 18)} Passar por todas (${tudo})</button>` : ''}</div>
    <div class="crm-hoje"><nav class="crm-filas" aria-label="Filas">${CRM_FILAS.map(g => `<a href="#/crm/hoje/${g.k}" class="${g.k === k ? 'on' : ''} ${n(g) ? '' : 'zero'}">${icon(g.ic, 19)}<span>${g.l}</span><b>${n(g)}</b></a>`).join('')}</nav>
    <section class="card crm-lista"><div class="crm-lh"><div class="grow"><h3>${f.l}</h3><p>${esc(dica)}</p></div>${r.falar.filter(i => digits(i.p.celular)).length > 1 ? `<button class="btn wa crm-b" onclick="CrmUI.seq('${k}')">${icon('wa', 18)} Enviar em sequência (${r.falar.filter(i => digits(i.p.celular)).length})</button>` : ''}</div>
      ${f.amplo ? `<div class="crm-sub"><label class="chk"><input type="checkbox" ${amplo ? 'checked' : ''} onchange="CrmUI.amplo['${k}']=this.checked;refresh()"><span>${f.amplo}</span></label>${k === 'aniversarios' && amplo ? `<select aria-label="Mês" onchange="state.crmMes=+this.value;refresh()">${MESES.map((m, i) => `<option value="${i + 1}" ${i + 1 === (state.crmMes || +t.slice(5, 7)) ? 'selected' : ''}>${m}</option>`).join('')}</select>` : ''}</div>` : ''}
      ${semLink ? `<div class="empty">${icon('star', 40, 1.4)}<div>Cole aqui o link de avaliação do seu perfil no Google para começar a convidar.</div><button class="btn primary crm-b mt" onclick="App.crmAjustes()">Colocar o link</button></div>` : r.falar.length ? r.falar.map(i => this.linha(i)).join('') : r.ligar.length ? '' : empty(f.vazio, f.ic)}
      ${r.ligar.length ? `<div class="crm-sep">Não autorizaram WhatsApp: melhor ligar</div>${r.ligar.map(i => this.linha(i, 'ligar')).join('')}` : ''}
      ${r.feitos.length ? `<details class="crm-det" ${k === 'confirmar' ? 'open' : ''}><summary>${k === 'confirmar' ? 'Esperando resposta' : 'Já resolvidos'} (${r.feitos.length})</summary>${r.feitos.map(i => this.linha(i, 'feito')).join('')}</details>` : ''}
      ${r.bloq ? `<div class="muted small crm-bloq">${r.bloq} pessoa${r.bloq > 1 ? 's' : ''} fora desta fila porque não autorizou este contato.</div>` : ''}</section></div>`;
  },
  seq(k) { CRM.enviar(CRM.separa(k, CRM.indice(), !!(CRM.fila(k).amplo && this.amplo[k])).falar.filter(i => digits(i.p.celular) && !['Confirmado', 'Já agendado'].includes(i.pill?.[1]))); },

  /* ----- Captação ----- */
  cardLead(l) {
    const t = todayISO(), prox = { novo: ['conversando', 'Conversando'], conversando: ['avaliacao', 'Marcar avaliação'], avaliacao: ['fechou', 'Fechou'] }[l.etapa]; const veio = l.pacienteId && l.etapa === 'avaliacao' && DB.all('appointments').some(a => a.pacienteId === l.pacienteId && a.status === 'Atendido' && a.data >= (l.criadoEm || ''));
    return `<div class="crm-lead"><div role="button" tabindex="0" class="crm-lead-p" onclick="App.crmLead('${l.id}')"><b>${esc(l.nome)}</b><span>${esc([l.interesse, l.origem].filter(Boolean).join(' · ') || 'Sem detalhes')}</span>
      ${l.proxAcao || l.proxData ? `<small class="${l.proxData && l.proxData <= t ? 'err-t' : ''}">${icon('clock', 13)} ${esc(l.proxAcao || 'Falar')}${l.proxData ? ` · ${l.proxData === t ? 'hoje' : fmtDate(l.proxData).slice(0, 5)}` : ''}</small>` : ''}${veio ? '<small class="ok-t">Já compareceu</small>' : ''}</div>
      <div class="crm-lead-b">${digits(l.celular) && CRM.podeWhats(l) ? `<button class="btn icon crm-b crm-wa" aria-label="Mensagem para ${esc(l.nome)}" onclick="CRM.enviar([CrmUI.itemLead('${l.id}')])">${icon('wa', 18)}</button>` : ''}${prox ? `<button class="btn crm-b grow" onclick="CRM.mover('${l.id}','${prox[0]}')">${prox[1]} ${icon('right', 15)}</button>` : ''}</div></div>`;
  },
  itemLead(id) { const l = DB.get('leads', id); return CRM.item('leads', '', l, { lead: true, sub: [l.interesse, l.origem].filter(Boolean).join(' · '), vars: { procedimento: l.interesse || 'nossos tratamentos' } }); },
  captacao() {
    const t = todayISO(), dias = state.crmCapDias || 90, de = dias === 9999 ? '0000' : addDays(t, -dias), ls = DB.all('leads'), por = e => ls.filter(l => l.etapa === e && (['fechou', 'perdeu'].includes(e) ? (l.fechadoEm || l.criadoEm || '') >= de : true)).sort((a, b) => ['fechou', 'perdeu'].includes(e) ? (b.fechadoEm || '').localeCompare(a.fechadoEm || '') : (a.proxData || '9').localeCompare(b.proxData || '9') || (b.criadoEm || '').localeCompare(a.criadoEm || ''));
    const conv = CRM.conversao(de, t), tot = sum(conv, 'total'), fe = sum(conv, 'fechou'), et = state.crmEtapa || 'novo'; const mot = {}; por('perdeu').forEach(l => mot[l.motivoPerda || 'Não informado'] = (mot[l.motivoPerda || 'Não informado'] || 0) + 1);
    if (!ls.length) return Op.vazio('crmFunnel', 'Nenhum interessado ainda', 'Quem chama no Instagram, no WhatsApp ou vem por indicação entra aqui e não se perde na conversa.', '+Cadastrar interessado', 'App.crmLeadForm()') + `<div class="center mt"><button class="btn" onclick="Fichas.novos()">${icon('wa', 18)} Enviar ficha por link</button></div>`;
    const mini = l => `<div class="li" onclick="App.crmLead('${l.id}')"><div class="grow"><div class="t">${esc(l.nome)}</div><div class="s">${esc([l.etapa === 'perdeu' ? l.motivoPerda : l.interesse, l.origem].filter(Boolean).join(' · '))}</div></div><span class="small muted">${fmtDate(l.fechadoEm).slice(0, 5)}</span></div>`;
    return `<div class="crm-topo"><div class="grow"><b>${por('novo').length + por('conversando').length + por('avaliacao').length} em andamento</b><span>${tot ? `${fe} de ${tot} fecharam (${Math.round(fe / tot * 100)}%)` : 'Nenhum interessado neste período'}</span></div>
      <select aria-label="Período" class="crm-sel" onchange="state.crmCapDias=+this.value;refresh()">${[[30, '30 dias'], [90, '90 dias'], [365, '12 meses'], [9999, 'Desde o início']].map(([v, l]) => `<option value="${v}" ${v === dias ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn crm-b" onclick="Fichas.novos()">${icon('wa', 18)} Ficha por link</button><button class="btn primary crm-b" onclick="App.crmLeadForm()">${icon('plus', 18)} Interessado</button></div>
    <div class="seg crm-etapas">${CRM_ETAPAS.slice(0, 3).map(([k, l]) => `<button class="${et === k ? 'on' : ''}" onclick="state.crmEtapa='${k}';refresh()">${l} (${por(k).length})</button>`).join('')}</div>
    <div class="crm-quadro">${CRM_ETAPAS.slice(0, 3).map(([k, l]) => { const c = por(k); return `<section class="crm-col ${et === k ? 'on' : ''}"><h3>${l} <span>${c.length}</span></h3>${c.length ? c.map(x => this.cardLead(x)).join('') : '<div class="crm-nada">Ninguém nesta etapa</div>'}</section>`; }).join('')}</div>
    <div class="grid g2 mt"><div class="card"><h3>${icon('check')} Fecharam</h3>${por('fechou').length ? por('fechou').slice(0, 8).map(mini).join('') : '<div class="muted small">Ninguém ainda neste período.</div>'}</div>
      <div class="card"><h3>${icon('x')} Não fecharam</h3>${Object.keys(mot).length ? `<div class="chips mb">${Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="pill">${esc(k)}: ${v}</span>`).join('')}</div>` : ''}${por('perdeu').length ? por('perdeu').slice(0, 6).map(mini).join('') : '<div class="muted small">Ninguém neste período.</div>'}</div></div>
    <div class="card mt"><h3>${icon('chart')} Conversão por origem</h3><p class="muted small crm-p">De cada 100 interessados que chegaram por ali no período, quantos fecharam. Quem ainda está em conversa conta no total.</p>${conv.length ? conv.map(r => `<div class="crm-conv"><div><b>${esc(r.origem)}</b><span>${r.fechou} de ${r.total} fecharam${r.aberto ? ` · ${r.aberto} em conversa` : ''}</span></div><div class="crm-barra"><i style="width:${r.taxa}%"></i></div><strong>${Math.round(r.taxa)}%</strong></div>`).join('') : '<div class="muted small">Sem interessados no período.</div>'}</div>`;
  },

  /* ----- Indicações ----- */
  indicacoes() {
    const { rank, soltos } = CRM.indicacoes(), ve = Perfil.pode('relatorios'); const tot = sum(rank.map(r => r.ind.length)), rec = sum(rank, 'receita');
    if (!rank.length && !soltos.length) return Op.vazio('crmShare', 'Nenhuma indicação ainda', 'Quando você preencher “Indicado por” no cadastro do paciente, aparece aqui quem mais traz gente nova.', 'Abrir pacientes', "location.hash='#/pacientes'");
    return `<div class="grid ${ve ? 'g3' : 'g2'} mb crm-ind"><div class="card kpi p"><span class="lbl">Vieram por indicação</span><span class="val">${tot}</span><span class="sub">pacientes com indicação ligada</span></div><div class="card kpi"><span class="lbl">Quem indicou</span><span class="val">${rank.length}</span><span class="sub">pacientes diferentes</span></div>${ve ? `<div class="card kpi ok"><span class="lbl">Recebido dos indicados</span><span class="val">${brl(rec)}</span><span class="sub">o que já pagaram, menos devoluções</span></div>` : ''}</div>
    ${rank.length ? `<div class="card crm-lista"><h3>${icon('crmShare')} Quem mais indica</h3>${rank.map((r, i) => `<div class="crm-it"><div class="crm-it-p" role="button" tabindex="0" onclick="location.hash='#/paciente/${r.p.id}'"><span class="crm-pos">${i + 1}º</span>${avatarHTML(r.p)}<div class="crm-it-t"><b>${esc(r.p.nome)} <span class="pill p">${r.ind.length} ${r.ind.length > 1 ? 'indicações' : 'indicação'}</span></b><span>${esc(r.ind.length > 8 ? r.ind.slice(0, 7).map(p => p.nome.split(' ').slice(0, 2).join(' ')).join(', ') + ` e mais ${r.ind.length - 7}` : CRM.lista(r.ind.map(p => p.nome.split(' ').slice(0, 2).join(' '))))}</span><small>${r.vieram} já atendido${r.vieram === 1 ? '' : 's'}${ve ? ` · ${brl(r.receita)} recebidos` : ''}</small></div></div><div class="crm-it-b">${!CRM.podeWhats(r.p) ? '<span class="pill">Não autorizou WhatsApp</span>' : `<button class="btn wa crm-b" onclick="CrmUI.agradecer('${r.p.id}')">${icon('wa', 18)} Agradecer</button>`}</div></div>`).join('')}</div>` : ''}
    ${soltos.length ? `<div class="card mt crm-lista"><h3>${icon('alert')} Indicações sem ligação</h3><p class="muted small crm-p">O nome foi escrito no cadastro, mas não achei um paciente igual. Escolha quem é para entrar na conta.</p>${soltos.map(p => `<div class="crm-it"><div class="crm-it-p">${avatarHTML(p)}<div class="crm-it-t"><b>${esc(p.nome)}</b><span>Indicado por “${esc(p.indicadoPor)}”</span></div></div><div class="crm-it-b"><button class="btn crm-b" onclick="App.crmLigar('${p.id}')">Escolher paciente</button></div></div>`).join('')}</div>` : ''}`;
  },
  agradecer(id) { const r = CRM.indicacoes().rank.find(x => x.p.id === id); if (!r) return; CRM.enviar([CRM.item('indicacao', r.ind.map(p => p.id).join(','), r.p, { msg: 'indicacao', sub: 'Agradecer a indicação', vars: { indicado: CRM.lista(r.ind.slice(-3).map(p => p.nome.split(' ')[0])) } })]); },

  /* ----- Satisfação ----- */
  satisfacao() {
    const t = todayISO(), dias = state.crmNpsDias || 90, ss = DB.all('surveys').filter(s => s.data >= addDays(t, -dias)).sort((a, b) => b.data.localeCompare(a.data) || (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), r = CRM.nps(ss);
    const jaAg = new Set(DB.all('surveys').map(s => s.agendamentoId).filter(Boolean)); const hoje = DB.all('appointments').filter(a => a.data === t && !a.bloqueio && ['Atendido', 'Em atendimento'].includes(a.status) && !jaAg.has(a.id) && pac(a.pacienteId)).sort((a, b) => a.hora.localeCompare(b.hora));
    const pc = v => r.n ? v / r.n * 100 : 0; const seg = (v, c) => v ? `<i class="${c}" style="flex:${v}">${pc(v) >= 14 ? Math.round(pc(v)) + '%' : ''}</i>` : '';
    return `<div class="crm-topo"><div class="grow"><b>Satisfação</b><span>O paciente dá a nota no próprio iPad, em uma tela limpa.</span></div>
      <select aria-label="Período" class="crm-sel" onchange="state.crmNpsDias=+this.value;refresh()">${[[30, '30 dias'], [90, '90 dias'], [365, '12 meses']].map(([v, l]) => `<option value="${v}" ${v === dias ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn crm-b" onclick="App.crmNota()">${icon('edit', 18)} Anotar nota</button><button class="btn primary crm-b" onclick="App.crmPesquisaEscolher()">${icon('crmSmile', 18)} Pedir nota</button></div>
    ${hoje.length ? `<div class="card mb crm-lista"><h3>${icon('calendar')} Atendidos hoje, ainda sem nota</h3>${hoje.map(a => `<div class="crm-it"><div class="crm-it-p">${avatarHTML(pac(a.pacienteId))}<div class="crm-it-t"><b>${esc(pacNome(a.pacienteId))}</b><span>${a.hora} · ${esc(CRM.procs(a) || 'Atendimento')}</span></div></div><div class="crm-it-b"><button class="btn crm-b" onclick="App.crmPesquisa('${a.pacienteId}','${a.id}')">${icon('crmSmile', 18)} Entregar o iPad</button></div></div>`).join('')}</div>` : ''}
    <div class="grid g2 rel-ini"><div class="card"><h3>Nota geral</h3>${r.n ? `<div class="crm-nps"><strong>${r.nps > 0 ? '+' : ''}${r.nps}</strong><span>${r.n} resposta${r.n > 1 ? 's' : ''}${r.n < 10 ? '. Com poucas respostas o número oscila bastante.' : ''}</span></div>
      <div class="crm-seg" role="img" aria-label="${r.prom} com nota 9 ou 10, ${r.neut} com 7 ou 8, ${r.det} de 0 a 6">${seg(r.prom, 'a')}${seg(r.neut, 'b')}${seg(r.det, 'c')}</div><div class="crm-leg"><span><i class="a"></i>Notas 9 e 10: <b>${r.prom}</b></span><span><i class="b"></i>7 e 8: <b>${r.neut}</b></span><span><i class="c"></i>0 a 6: <b>${r.det}</b></span></div>
      <p class="muted small">Como é calculado: porcentagem de notas 9 e 10 menos a porcentagem de notas 0 a 6. Vai de −100 a +100. É o índice conhecido como NPS.</p>` : empty('Nenhuma nota neste período.', 'crmSmile')}</div>
    <div class="card"><h3>O que disseram</h3>${ss.length ? ss.slice(0, 12).map(s => `<div class="crm-com"><span class="crm-nota ${s.nota >= 9 ? 'a' : s.nota >= 7 ? 'b' : 'c'}">${s.nota}</span><div class="grow"><b>${esc(pacNome(s.pacienteId))}</b><span>${s.comentario ? (Perfil.pode('prontuario') ? esc(s.comentario) : `<i>${CRM.coment(s)}</i>`) : '<i>sem comentário</i>'}</span><small>${fmtDate(s.data)}${s.nota <= 6 ? (CRM.tratado(s) ? ' · retorno dado' : ' · <a href="#/crm/hoje/cuidar">falta retorno</a>') : ''}</small></div></div>`).join('') : '<div class="muted small">As respostas aparecem aqui.</div>'}</div></div>`;
  },
};
Pages.crm = {
  title: () => 'Relacionamento',
  render(tab, fila) {
    const old = state.crmTab; if (!tab && old && old !== 'confirmar') { fila = old; state.crmTab = 'confirmar'; } // atalho antigo: state.crmTab = 'retornos'
    if (CRM.fila(tab)) { fila = tab; tab = 'hoje'; }
    if (!['hoje', 'captacao', 'indicacoes', 'satisfacao'].includes(tab)) tab = 'hoje';
    const tabs = [['hoje', 'Falar hoje', 'wa'], ['captacao', 'Interessados', 'crmFunnel'], ['indicacoes', 'Indicações', 'crmShare'], ['satisfacao', 'Satisfação', 'crmSmile']];
    return `<div class="tabs crm-tabs">${tabs.map(([k, l, ic]) => `<a href="#/crm/${k}" class="${tab === k ? 'on' : ''}">${icon(ic, 17)} ${l}</a>`).join('')}</div>${CrmUI[tab](fila)}`;
  },
  // no iPhone a aba e a fila abertas podem estar fora da tela: traz para a vista
  after() { const t = $('#main .crm-tabs a.on'); if (t) t.parentNode.scrollLeft = t.offsetLeft - t.parentNode.offsetLeft - t.parentNode.clientWidth / 2 + t.clientWidth / 2; const f = $('.crm-filas'), a = f && $('a.on', f); if (a && f.scrollWidth > f.clientWidth) f.scrollLeft = a.offsetLeft - f.offsetLeft - 14; },
};

/* ======================= Janelas ======================= */
const CRM_ROT = { confirmacao: 'Confirmar presença', lembrete: 'Lembrete', aniversario: 'Aniversário', retorno: 'Retorno', inativo: 'Sumidos', cobranca: 'Pagamentos', pos1: 'Dia seguinte', pos7: 'Uma semana depois', faltou: 'Faltou', orcamentoParado: 'Orçamento parado', avaliacao: 'Avaliação no Google', lead: 'Interessados', cuidar: 'Nota baixa', indicacao: 'Agradecer indicação' };
/* etiquetas e prévia são as de Configurações, Mensagens; aqui entram só os dados que cada fila preenche */
const CRM_VARS = { pos1: 'data hora procedimento', pos7: 'data hora procedimento', faltou: 'data hora procedimento', orcamentoParado: 'data procedimento total', avaliacao: 'link', lead: 'procedimento', cuidar: '', indicacao: 'indicado' };
CRM.vars = k => { CFG_ROT.link ??= 'Link de avaliação'; CFG_ROT.indicado ??= 'Quem foi indicado'; CfgPrevia.tem[k] ??= CRM_VARS[k] || ''; return ['nome', 'clinica', 'profissional', ...CfgPrevia.tem[k].split(' ').filter(Boolean)]; };
CRM.previa = (k, t) => { const v = CRM.vars(k), ex = { link: S().linkAvaliacao || 'https://g.page/r/exemplo', indicado: 'Ana', ...(CRM_VARS[k] ? { data: fmtDate(addDays(todayISO(), -1)).slice(0, 5) } : {}) }; return CfgPrevia.html(k, String(t || '').replace(/\{\{(\w+)\}\}/g, (m, n) => ex[n] && v.includes(n) ? ex[n] : m)); };
App.crmModelo = (k, depois) => UI.modal({ title: `Modelo: ${CRM_ROT[k] || k}`, body: `${F.textarea('Texto usado para todos', 'txt', CRM.tpl(k), { rows: 6 })}<div class="fld mt"><span>Acrescentar ao texto</span>${cfgChips(CRM.vars(k))}</div><p class="muted small">O app troca as partes entre chaves pelos dados de cada paciente. Evite citar o procedimento: outra pessoa pode ler a mensagem na tela do celular.</p><div class="fld"><span>Como o paciente recebe</span><div data-previa aria-live="polite">${CRM.previa(k, CRM.tpl(k))}</div></div>`,
  onOpen: m => { cfgInserir(m); $('[name=txt]', m).addEventListener('input', e => $('[data-previa]', m).innerHTML = CRM.previa(k, e.target.value)); },
  left: CRM_MSGS[k] ? [{ label: 'Voltar ao padrão', cls: 'ghost', onClick: () => { delete S().msgs[k]; saveS(); depois?.(); } }] : [],
  actions: [{ label: 'Salvar modelo', cls: 'primary', onClick: m => { const v = F.read(m).txt; if (!v) { UI.toast('Escreva a mensagem', 'err'); return false; } S().msgs[k] = v; saveS(); UI.toast('Modelo salvo'); depois?.(); } }] });
App.crmAjustes = () => UI.modal({ title: 'Ajustes do relacionamento', body: `<div class="form">${F.input('Link de avaliação do Google', 'link', S().linkAvaliacao || '', { ph: 'https://g.page/r/...', type: 'url', attrs: 'inputmode="url" autocapitalize="off"' })}<div class="muted small">No Perfil da Empresa no Google, procure a opção de pedir avaliações e copie o link que aparece.</div>
    ${F.input('Quem envia mensagens neste aparelho', 'quem', localStorage.getItem('crm_quem') || S().clinica.profissional || '')}${F.input('Considerar sumido após (dias sem visita)', 'dias', S().inativoDias || 180, { type: 'number' })}
    <div class="sec-t">Modelos de mensagem</div><div class="crm-mods" data-skip>${Object.keys(CRM_ROT).filter(k => k !== 'lembrete').map(k => `<button type="button" class="btn crm-b" onclick="App.crmModelo('${k}')">${CRM_ROT[k]}</button>`).join('')}</div></div>`,
  actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); let l = f.link; if (l && !/^https?:\/\//i.test(l)) l = 'https://' + l; if (l && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(l)) { UI.toast('Esse link não parece completo', 'err'); return false; } S().linkAvaliacao = l; S().inativoDias = +f.dias || 180; localStorage.setItem('crm_quem', f.quem); saveS(); refresh(); UI.toast('Ajustes salvos'); } }] });
App.crmHist = () => {
  const L = []; ['patients', 'leads'].forEach(c => DB.all(c).forEach(p => (p.contatos || []).forEach(k => L.push({ p, c: k })))); L.sort((a, b) => b.c.em.localeCompare(a.c.em));
  const can = { whatsapp: 'WhatsApp', telefone: 'Telefone', adiado: 'Adiado', dispensado: 'Dispensado' };
  UI.modal({ title: 'Últimos contatos', body: L.length ? L.slice(0, 80).map(({ p, c }) => `<div class="li" style="cursor:default">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">${esc(CRM.fila(c.tipo)?.l || CRM_ROT[c.tipo] || c.tipo)} · ${CRM.quando(c.em)}${c.por ? ' · ' + esc(c.por) : ''}</div></div><span class="pill ${c.canal === 'whatsapp' ? 'ok' : c.canal === 'telefone' ? 'info' : ''}">${can[c.canal] || ''}</span></div>`).join('') : empty('Nenhum contato registrado ainda.', 'history') });
};
App.crmLeadForm = id => {
  const l = id ? clone(DB.get('leads', id)) : { etapa: 'novo', origem: 'Instagram', criadoEm: todayISO(), proxData: todayISO(), proxAcao: 'Responder' };
  UI.modal({ title: id ? 'Editar interessado' : 'Novo interessado', body: `<div class="form">${F.input('Nome *', 'nome', l.nome, { col: 'c6' })}${F.phone('Celular / WhatsApp', 'celular', l.celular, { col: 'c6' })}
      ${F.select('De onde veio', 'origem', S().origens, l.origem, { col: 'c6', empty: '—' })}${F.input('Instagram', 'instagram', l.instagram, { col: 'c6', ph: '@' })}
      ${F.input('Interesse', 'interesse', l.interesse, { col: 'c6', ph: 'Ex.: lentes, toxina, clareamento', attrs: 'list="crmProcs"' })}<datalist id="crmProcs">${DB.all('procedures').filter(p => p.ativo !== false).map(p => `<option value="${esc(p.nome)}">`).join('')}</datalist>
      ${F.select('Indicado por', 'indicadoPorId', DB.all('patients').filter(p => p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(p => [p.id, p.nome]), l.indicadoPorId, { col: 'c6', empty: '—' })}
      ${F.input('Próxima ação', 'proxAcao', l.proxAcao, { col: 'c6', ph: 'Ex.: mandar valores' })}${F.input('Quando', 'proxData', l.proxData, { type: 'date', col: 'c6' })}${F.textarea('Anotações', 'obs', l.obs, { rows: 2 })}</div>`,
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => {
      const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; }
      const k = CRM.foneChave(f.celular), dup = !id && k && DB.all('leads').find(x => CRM.foneChave(x.celular) === k && !['fechou', 'perdeu'].includes(x.etapa)); if (dup && !m._dup) { m._dup = true; UI.toast(`${dup.nome} já está na lista com este celular. Salve de novo para manter os dois.`, 'err'); return false; }
      const a = !id && !l.pacienteId && CRM.acharPaciente(f); const s = DB.put('leads', { ...l, ...f, historico: l.historico || [{ etapa: 'novo', em: todayISO() }] }); state.crmEtapa = s.etapa;
      UI.toast(a ? `Salvo. ${a.p.nome} já é paciente com o mesmo ${a.por}` : 'Interessado salvo'); refresh();
    } }] });
};
App.crmLead = id => {
  const l = DB.get('leads', id); if (!l) return; const nm = e => (CRM_ETAPAS.find(x => x[0] === e) || [])[1]; const kv = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  UI.modal({ title: esc(l.nome), body: `<div class="crm-passos">${CRM_ETAPAS.map(([k, n]) => `<button class="${l.etapa === k ? 'on' : ''}" onclick="UI.close();CRM.mover('${id}','${k}')">${n}</button>`).join('')}</div>
    <dl class="kv">${kv('Celular', l.celular)}${kv('Instagram', l.instagram)}${kv('Origem', l.origem)}${kv('Indicado por', l.indicadoPorId && pacNome(l.indicadoPorId))}${kv('Interesse', l.interesse)}${kv('Próxima ação', [l.proxAcao, fmtDate(l.proxData)].filter(Boolean).join(' · '))}${l.ficha ? kv('Nascimento', l.ficha.nascimento && `${fmtDate(l.ficha.nascimento)} (${idade(l.ficha.nascimento)} anos)`) + kv('Responsável', l.ficha.responsavel) + kv('Melhor horário', l.ficha.quando) + kv('Ficha', `Preencheu pelo link em ${fmtDT(l.ficha.em)}${l.ficha.anam ? ', com a parte de saúde' : ''}`) : ''}${kv('Chegou em', fmtDate(l.criadoEm))}${kv('Motivo', l.motivoPerda)}${kv('Anotações', l.obs)}</dl>
    ${l.pacienteId && pac(l.pacienteId) ? `<a class="btn crm-b mt" href="#/paciente/${l.pacienteId}" onclick="UI.close()">${icon('user', 18)} Abrir ficha de ${esc(pacNome(l.pacienteId))}</a>` : ''}
    ${(l.historico || []).length ? `${l.ficha?.anam && Perfil.pode('prontuario') ? `<button class="btn crm-b mt" onclick="Fichas.verLead(${js(id)})">${icon('clipboard', 18)} Ver ficha de saúde</button>` : ''}<div class="sec-t mt">Caminho</div><div class="small crm-hist">${l.historico.map(h => `<div>${fmtDate(h.em)} · ${nm(h.etapa) || ''}</div>`).join('')}${(l.contatos || []).filter(c => c.canal === 'whatsapp' || c.canal === 'telefone').slice(-5).map(c => `<div>${fmtDate(CRM.dia(c.em))} · ${c.canal === 'telefone' ? 'Ligação' : 'Mensagem'}${c.por ? ' por ' + esc(c.por) : ''}</div>`).join('')}</div>` : ''}`,
    left: [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm(`Excluir <b>${esc(l.nome)}</b> da lista de interessados?`, { danger: true, ok: 'Excluir' })) { DB.del('leads', id); refresh(); } else return false; } }],
    actions: [{ label: 'Editar', icon: 'edit', onClick: () => App.crmLeadForm(id) }, ...(l.pacienteId && pac(l.pacienteId) ? [] : [{ label: 'Virar paciente', icon: 'user', onClick: async () => { const p = await CRM.converter(id); if (p) { refresh(); UI.toast('Ligado ao cadastro de ' + p.nome); } } }]), ...(digits(l.celular) && CRM.podeWhats(l) ? [{ label: 'Mensagem', icon: 'wa', cls: 'wa', onClick: () => { CRM.enviar([CrmUI.itemLead(id)]); } }] : [])] });
};
App.crmPerdeu = id => { const l = DB.get('leads', id); UI.modal({ title: `Por que ${esc(l.nome.split(' ')[0])} não fechou?`, size: 'sm', body: `<div class="form">${F.select('Motivo', 'motivo', CRM_MOTIVOS, l.motivoPerda, { empty: '— escolha —' })}${F.textarea('Detalhe (opcional)', 'obs', l.obs, { rows: 2 })}</div>`, actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.motivo) { UI.toast('Escolha o motivo', 'err'); return false; } CRM.etapaSet(l, 'perdeu'); l.motivoPerda = f.motivo; l.obs = f.obs; DB.put('leads', l); refresh(); } }] }); };
App.crmLigar = id => { const p = pac(id); UI.modal({ title: 'Quem indicou?', body: `<p class="muted small" style="margin-top:0">No cadastro de <b>${esc(p.nome)}</b> está escrito “${esc(p.indicadoPor)}”.</p>${patientSelect('ind')}`, actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const v = F.read(m).ind; if (!v || v === id) { UI.toast('Escolha quem indicou', 'err'); return false; } p.indicadoPorId = v; p.indicadoPor = pacNome(v); DB.put('patients', p); refresh(); UI.toast('Indicação ligada'); } }] }); };
App.crmNota = () => UI.modal({ title: 'Anotar nota recebida', body: `<div class="form">${patientSelect('pacienteId')}${F.select('Nota', 'nota', [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(String), '', { empty: '— escolha —', col: 'c6' })}${F.textarea('Comentário', 'comentario', '', { rows: 3 })}</div>`, actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.pacienteId || f.nota === '') { UI.toast('Escolha o paciente e a nota', 'err'); return false; } const s = CRM.salvarNota({ ...f, canal: 'anotada' }); refresh(); UI.toast(s.nota <= 6 ? 'Nota salva. Criei uma tarefa para ligar' : 'Nota salva'); } }] });
App.crmPesquisaEscolher = () => UI.modal({ title: 'Pedir nota', size: 'sm', body: patientSelect('pacienteId'), actions: [{ label: 'Abrir a pesquisa', cls: 'primary', onClick: m => { const v = F.read(m).pacienteId; if (!v) { UI.toast('Escolha o paciente', 'err'); return false; } App.crmPesquisa(v); } }] });
/* Tela limpa para entregar o iPad: cobre o app inteiro e só fecha segurando o botão da equipe. */
App.crmPesquisa = (pid, agId = '') => {
  const p = pac(pid); if (!p) return; const c = S().clinica; let nota = null;
  const el = document.createElement('div'); el.className = 'crm-kiosk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  const sair = () => { el.remove(); $('#app').inert = false; refresh(); if (S().pin && typeof Lock !== 'undefined') Lock.show(); };
  const rod = '<button type="button" class="crm-k-sair" data-sair>Equipe: segure para sair</button>';
  const liga = () => { const b = $('[data-sair]', el); let tm; const ini = () => { b.classList.add('on'); tm = setTimeout(sair, 1000); }, fim = () => { b.classList.remove('on'); clearTimeout(tm); }; b.onpointerdown = ini; b.onpointerup = b.onpointerleave = b.onpointercancel = fim; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if (e.key === 'Enter' && !e.repeat) ini(); }; b.onkeyup = fim; };
  el.innerHTML = `<div class="crm-k-in">${c.logoCompleto ? `<img src="${esc(c.logoCompleto)}" alt="">` : ''}<h2>${esc(p.nome.split(' ')[0])}, de 0 a 10, qual a chance de você nos indicar para um amigo ou familiar?</h2><div class="crm-k-n" role="group" aria-label="Nota">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-n="${i}" aria-pressed="false">${i}</button>`).join('')}</div><div class="crm-k-e"><span>Pouco provável</span><span>Com certeza</span></div><label class="hide" data-co><span>Quer contar o motivo? (opcional)</span><textarea rows="3"></textarea></label><button type="button" class="btn primary crm-k-ok" disabled>Enviar</button></div>${rod}`;
  document.body.appendChild(el); limpaPapel(); $('#app').inert = true; liga();
  $$('[data-n]', el).forEach(b => b.onclick = () => { nota = +b.dataset.n; $$('[data-n]', el).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('[data-co]', el).classList.remove('hide'); $('.crm-k-ok', el).disabled = false; });
  $('.crm-k-ok', el).onclick = () => { if (nota === null) return; CRM.salvarNota({ pacienteId: pid, agendamentoId: agId, nota, comentario: $('textarea', el).value }); el.innerHTML = `<div class="crm-k-in">${icon('heart', 56, 1.4)}<h2>Obrigada, ${esc(p.nome.split(' ')[0])}!</h2><p>Sua resposta foi registrada. Pode devolver o iPad.</p></div>${rod}`; liga(); };
};

/* ======================= Exemplos ======================= */
DEMO_EXTRA.push((ps, t) => {
  [[1, 0], [4, 0], [11, 4]].forEach(([i, j]) => { if (ps[i] && ps[j]) { ps[i].indicadoPorId = ps[j].id; ps[i].indicadoPor = ps[j].nome; DB.put('patients', ps[i]); } });
  if (ps[7]) { ps[7].indicadoPor = 'Tia da Bia'; DB.put('patients', ps[7]); } if (ps[10]) { ps[10].aceitaWhats = false; ps[10].waOk = 'N'; DB.put('patients', ps[10]); }
  const L = (nome, origem, interesse, etapa, dias, prox, acao, x = {}) => DB.put('leads', { nome, origem, interesse, etapa, celular: maskPhone('9198' + (2000000 + dias * 13457)), criadoEm: addDays(t, -dias), proxData: prox === null ? '' : addDays(t, prox), proxAcao: acao, historico: [{ etapa: 'novo', em: addDays(t, -dias) }], ...x });
  L('Renata Vilhena', 'Instagram', 'Preenchimento labial', 'novo', 0, 0, 'Responder'); L('Thiago Brito', 'Google', 'Implante', 'novo', 1, 0, 'Responder');
  L('Aline Castro', 'Instagram', 'Toxina botulínica', 'conversando', 4, -1, 'Mandar valores'); L('Sônia Prado', 'Indicação de paciente', 'Lentes de contato', 'conversando', 6, 2, 'Ligar à tarde', { indicadoPorId: ps[0].id });
  L('Débora Leal', 'Instagram', 'Clareamento', 'avaliacao', 9, 1, 'Ver se compareceu'); L('Marcos Pinho', 'WhatsApp', 'Limpeza', 'perdeu', 20, null, '', { motivoPerda: 'Parou de responder', fechadoEm: addDays(t, -10) }); L('Elaine Rocha', 'Instagram', 'Bioestimulador', 'perdeu', 32, null, '', { motivoPerda: 'Preço', fechadoEm: addDays(t, -25) });
  L('Camila Barbosa', 'Indicação de paciente', 'Skinbooster', 'fechou', 40, null, '', { fechadoEm: addDays(t, -30), pacienteId: ps[11].id }); L('Gabriela Martins', 'Instagram', 'Toxina botulínica', 'fechou', 70, null, '', { fechadoEm: addDays(t, -60), pacienteId: ps[9].id });
  [[0, 10, 'Atendimento cuidadoso, me senti muito segura.', 4], [3, 9, '', 8], [6, 10, 'Amei o resultado!', 12], [9, 8, 'Tudo ótimo, só esperei um pouco.', 15], [1, 10, '', 21], [5, 7, '', 26], [4, 9, 'Explica tudo com calma.', 33], [2, 5, 'Esperei 40 minutos para ser atendido.', 2]].forEach(([i, nota, comentario, d]) => { const s = DB.put('surveys', { pacienteId: ps[i].id, agendamentoId: '', nota, comentario, canal: 'ipad', data: addDays(t, -d) }); if (nota <= 6) { const k = DB.put('tasks', { titulo: `Ligar para ${ps[i].nome}: deu nota ${nota} na pesquisa`, obs: 'O comentário está em Relacionamento, Satisfação.', prazo: t, pacienteId: ps[i].id, prioridade: 'alta', origem: 'pesquisa', pesquisaId: s.id, criadoEm: addDays(t, -d) }); s.tarefaId = k.id; DB.put('surveys', s); } });
  DB.put('budgets', { pacienteId: ps[7].id, data: addDays(t, -12), validade: addDays(t, 18), status: 'Em aberto', itens: DB.all('procedures').filter(p => /^Clareamento em/.test(p.nome)).map(p => ({ procId: p.id, nome: p.nome, dente: '', qtd: 1, valor: p.preco })), desconto: 0, condicoes: '', obs: '' });
});
