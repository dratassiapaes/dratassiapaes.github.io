/* ======================= AGENDA E RECEPÇÃO ======================= */
ICONS.agEspera = '<path d="M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9"/>';
ICONS.agChegou = '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M20 12H9M13 8l-4 4 4 4"/>';
ICONS.agIniciar = '<path d="M7 4.5v15l12-7.5z"/>';
ICONS.agBusca = '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M12 12.5V16l2.2 1.3"/>';
ICONS.agRemarcar = '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>';

const AG_MSG = {
  encaixe: 'Olá, {{nome}}! Aqui é da {{clinica}}. Abriu um horário: {{data}} às {{hora}} ({{procedimento}}). Você gostaria de aproveitar? Se sim, responda esta mensagem que eu reservo para você.',
  remarcacao: 'Olá, {{nome}}! Seu horário na {{clinica}} foi alterado para {{data}} às {{hora}} ({{procedimento}}). Podemos confirmar?',
};
const AG_PERIODOS = [['', 'Qualquer horário'], ['manha', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite']];
const AG_VIEWS = [['recepcao', 'Recepção'], ['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['lista', 'Lista']];

Pages.agenda = {
  title: () => 'Agenda',
  render() {
    if (!state.agView) state.agView = innerWidth < 760 ? 'dia' : 'semana';
    const d = state.agDate, v = state.agView, ds = Agenda.weekDays(d);
    let titulo;
    if (v === 'dia' || v === 'recepcao') titulo = innerWidth < 560 ? `${DIAS_C[parseISO(d).getDay()]}, ${parseISO(d).getDate()} de ${MES_C[parseISO(d).getMonth()]}` : fmtDiaSemana(d);
    else if (v === 'semana') { const a = parseISO(ds[0]), b = parseISO(ds[ds.length - 1]); titulo = `${a.getDate()} ${MES_C[a.getMonth()]} – ${b.getDate()} ${MES_C[b.getMonth()]} ${b.getFullYear()}`; }
    else if (v === 'lista') titulo = `${fmtDate(d).slice(0, 5)} a ${fmtDate(addDays(d, 30)).slice(0, 5)}`;
    else titulo = `${MESES[parseISO(d).getMonth()]} ${d.slice(0, 4)}`;
    const nEsp = Encaixe.ativos().length;
    return `<div class="agx-bar">
      <div class="agx-nav"><button class="btn icon" aria-label="Anterior" onclick="Agenda.nav(-1)">${icon('left')}</button><button class="btn" onclick="state.agDate=todayISO();Agenda._ir=true;refresh()">Hoje</button><button class="btn icon" aria-label="Próximo" onclick="Agenda.nav(1)">${icon('right')}</button></div>
      <label class="agx-tit"><h3>${titulo}</h3>${icon('down', 14)}<input type="date" value="${d}" aria-label="Escolher data" onchange="if(this.value){state.agDate=this.value;Agenda._ir=true;refresh()}"></label>
      <div class="seg agx-seg">${AG_VIEWS.map(([k, l]) => `<button class="${v === k ? 'on' : ''}" onclick="Agenda.ver('${k}')">${l}</button>`).join('')}</div>
      <div class="agx-acoes">
        <button class="btn" onclick="Agenda.procurar()">${icon('agBusca', 19)}<span>Achar horário</span></button>
        <button class="btn" onclick="Encaixe.abrir()">${icon('agEspera', 18)}<span>Lista de espera</span>${nEsp ? `<b class="agx-n">${nEsp}</b>` : ''}</button>
        <button class="btn" onclick="App.newBlock()">${icon('lock', 18)}<span>Bloquear</span></button>
        <button class="btn primary" onclick="App.newAppt(${['dia', 'recepcao'].includes(v) ? `{data:'${d}'}` : ''})">${icon('plus', 18)}<span>Agendar</span></button></div>
    </div>
    ${v === 'dia' || v === 'recepcao' ? Agenda.tira(d) : ''}
    ${v === 'recepcao' ? Agenda.recepcao(d) : v === 'lista' ? Agenda.list() : v === 'mes' ? Agenda.month() : v === 'dia' ? `<div class="agx-dia"><div class="agx-main">${Agenda.grid([d])}</div><aside class="agx-lado">${Agenda.lado(d)}</aside></div>` : Agenda.grid(ds)}
    ${v === 'dia' || v === 'semana' ? Agenda.legenda(v === 'dia' ? [d] : ds) : ''}`;
  },
  after() {
    const w = $('#agWrap'); if (!w) return;
    const baixo = innerWidth <= 900 ? 84 : 16;
    w.style.maxHeight = Math.max(380, innerHeight - (w.getBoundingClientRect().top + scrollY) - baixo) + 'px';
    const chave = state.agView + (state.agView === 'dia' ? state.agDate : Agenda.weekDays(state.agDate)[0]);
    if (Agenda._chave === chave && !Agenda._ir) { w.scrollTop = Agenda._top || 0; w.scrollLeft = Agenda._left || 0; }
    else {
      const alvo = $('.ag-now', w) || $$('.ev[data-id]', w).sort((a, b) => a.offsetTop - b.offsetTop)[0]; // agora, ou o primeiro compromisso
      if (alvo) w.scrollTop = Math.max(0, alvo.offsetTop - 90);
      const col = $('.ag-col.today', w); if (col) w.scrollLeft = Math.max(0, col.offsetLeft - 70);
    }
    Agenda._chave = chave; Agenda._ir = false; Agenda._top = w.scrollTop; Agenda._left = w.scrollLeft;
    w.addEventListener('scroll', () => { Agenda._top = w.scrollTop; Agenda._left = w.scrollLeft; }, { passive: true });
    AgArraste.ligar(w);
  },
};

const Agenda = {
  weekDays(d) { const dt = parseISO(d); const st = S().agenda.semanaInicio ?? 1; const off = (dt.getDay() - st + 7) % 7; const s = addDays(d, -off); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(s, i)).filter(x => S().agenda.dias.includes(parseISO(x).getDay()) || x === d || this.of(x).some(a => !a.bloqueio && a.status !== 'Cancelado')); },
  nav(n) { const v = state.agView; state.agDate = v === 'mes' ? addMonths(state.agDate, n) : addDays(state.agDate, n * (v === 'dia' || v === 'recepcao' ? 1 : v === 'lista' ? 30 : 7)); refresh(); },
  ver(v) { state.agView = v; this._ir = true; refresh(); },
  irDia(d) { state.agDate = d; state.agView = state.agView === 'recepcao' ? 'recepcao' : 'dia'; refresh(); },
  of: d => DB.all('appointments').filter(a => a.data === d),

  /* ---------- tempo, ocupação e conflitos ---------- */
  dur: a => Math.max(+a.duracao || +S().agenda.slot || 30, 5),
  ocupa: a => !['Cancelado', 'Faltou'].includes(a.status),
  hm: s => { if (!s) return ''; const d = new Date(s); return min2hm(d.getHours() * 60 + d.getMinutes()); },
  minAgora: () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); },
  desde: s => Math.max(0, Math.floor((Date.now() - new Date(s)) / 6e4)),
  durTxt: m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`,
  fim: a => min2hm((hm2min(a.hora) + Agenda.dur(a)) % 1440),
  pausas: d => (S().agendaPausas ?? []).filter(p => (p.dias || []).map(Number).includes(parseISO(d).getDay()) && hm2min(p.fim) > hm2min(p.inicio)),
  // tudo que ocupa o dia, em minutos a partir da 0h (inclui o que vem da véspera e o que passa da meia-noite)
  ocupacao(data, id) {
    const ont = addDays(data, -1), am = addDays(data, 1), out = [];
    for (const x of DB.all('appointments')) {
      if ((x.data !== data && x.data !== ont && x.data !== am) || (id && x.id === id) || !this.ocupa(x)) continue;
      const off = x.data === data ? 0 : x.data === ont ? -1440 : 1440;
      const s = off + (x.diaInteiro ? 0 : hm2min(x.hora)), e = x.diaInteiro ? off + 1440 : s + this.dur(x);
      if (e > 0) out.push({ s, e, x });
    }
    this.pausas(data).forEach(p => out.push({ s: hm2min(p.inicio), e: hm2min(p.fim), x: { pausa: true, ...p } }));
    return out;
  },
  conflitos({ id, data, hora, duracao }) { const s = hm2min(hora), e = s + (+duracao || 30); return this.ocupacao(data, id).filter(o => o.s < e && o.e > s).map(o => o.x); },
  descConf: c => c.pausa ? `${c.nome || 'pausa'} (${c.inicio}–${c.fim})` : c.bloqueio ? `bloqueio “${c.obs || 'Bloqueado'}”` : `${pacNome(c.pacienteId)} às ${c.hora}`,
  avisoHorario(o) {
    if (!o.data || !o.hora) return '';
    const cf = this.conflitos(o); if (cf.length) return 'Conflito com ' + cf.map(this.descConf).join(', ');
    return '';
  },
  foraExpediente(o) { const c = S().agenda, s = hm2min(o.hora), e = s + (+o.duracao || 30); return !c.dias.includes(parseISO(o.data).getDay()) ? 'Dia sem atendimento no seu expediente' : s < hm2min(c.inicio) || e > hm2min(c.fim) ? `Fora do expediente (${c.inicio}–${c.fim})` : ''; },
  noPeriodo: (m, p) => !p || (p === 'manha' ? m < 720 : p === 'tarde' ? m >= 720 && m < 1080 : m >= 1080),
  // próximos horários livres onde cabe a duração pedida
  livres({ de = todayISO(), dur = S().agenda.duracao, periodo = '', dias = [], max = 12, porDia = 4, id, limite = 180 } = {}) {
    const c = S().agenda, ini = hm2min(c.inicio), fim = hm2min(c.fim), passo = +c.slot || 30, t = todayISO(), out = []; dur = +dur || 30;
    if (de < t) de = t;
    for (let i = 0; i < limite && out.length < max; i++) {
      const data = addDays(de, i), dw = parseISO(data).getDay(); if (!c.dias.includes(dw) || (dias.length && !dias.map(Number).includes(dw))) continue;
      const occ = this.ocupacao(data, id); const cand = new Set(); for (let m = ini; m < fim; m += passo) cand.add(m); occ.forEach(o => cand.add(Math.ceil(o.e / 5) * 5));
      let n = 0, prox = 0;
      for (const m of [...cand].sort((a, b) => a - b)) {
        if (n >= porDia || out.length >= max) break;
        if (m < ini || m < prox || m + dur > fim || !this.noPeriodo(m, periodo) || (data === t && m <= this.minAgora()) || occ.some(o => o.s < m + dur && o.e > m)) continue;
        out.push({ data, hora: min2hm(m) }); n++; prox = m + dur;
      }
    }
    return out;
  },

  /* ---------- etapas do atendimento ---------- */
  etapa: a => ['Atendido', 'Faltou', 'Cancelado', 'Em atendimento'].includes(a.status) ? a.status : a.chegouEm ? 'Chegou' : a.status || 'Agendado',
  cls: a => a.bloqueio ? 'st-Bloqueio' : Agenda.etapa(a) === 'Chegou' ? 'agx-st-chegou' : stCls(a.status),
  pill: a => Agenda.etapa(a) === 'Chegou' ? `<span class="pill p">Chegou ${Agenda.hm(a.chegouEm)}</span>` : statusPill(a.status || 'Agendado'),
  // muda campos do agendamento e oferece desfazer
  mudar(id, campos, msg, acoes = []) {
    const at = DB.get('appointments', id); if (!at) return;
    const antes = {}; Object.keys(campos).forEach(k => antes[k] = at[k]);
    this.gravar(id, campos); refresh();
    this.barra(msg, [...acoes, { l: 'Desfazer', fn: () => { this.gravar(id, antes); refresh(); UI.toast('Desfeito'); } }]);
  },
  gravar(id, campos) { const at = DB.get('appointments', id); if (!at) return null; const o = clone(at); Object.entries(campos).forEach(([k, v]) => { if (v === undefined) delete o[k]; else o[k] = v; }); return DB.put('appointments', o); },
  passo(id, et) {
    const a = DB.get('appointments', id); if (!a) return; const n = pacNome(a.pacienteId).split(' ')[0], agora = new Date().toISOString();
    if (et === 'Atendido') return App.finishAppt(id);
    if (et === 'Agendado') return this.mudar(id, { status: 'Agendado', chegouEm: undefined, inicioEm: undefined }, `${n}: voltou para agendado`);
    if (et === 'Confirmado') return this.mudar(id, { status: 'Confirmado' }, `${n}: confirmado`);
    if (et === 'Chegou') return this.mudar(id, { status: 'Confirmado', chegouEm: agora }, `${n} chegou às ${this.hm(agora)}`);
    if (et === 'Em atendimento') return this.mudar(id, { status: et, inicioEm: a.inicioEm || agora }, `${n}: atendimento iniciado`);
    if (et === 'Faltou') { this.mudar(id, { status: et }, `${n}: falta registrada`); return; }
    if (et === 'Cancelado') { this.mudar(id, { status: et, canceladoEm: agora }, `${n}: horário cancelado`); Encaixe.oferecer(a); }
  },
  botoes(a, peq = 'sm') {
    const e = this.etapa(a), hoje = a.data === todayISO(), b = (et, l, ic, c = '') => `<button class="btn ${peq} ${c}" onclick="event.stopPropagation();Agenda.passo('${a.id}','${et}')">${icon(ic, 17)}<span>${l}</span></button>`;
    if (e === 'Agendado') return b('Confirmado', 'Confirmar', 'check') + (hoje ? b('Chegou', 'Chegou', 'agChegou', 'primary') : '');
    if (e === 'Confirmado') return hoje ? b('Chegou', 'Chegou', 'agChegou', 'primary') : '';
    if (e === 'Chegou') return b('Em atendimento', 'Iniciar', 'agIniciar', 'primary');
    if (e === 'Em atendimento') return b('Atendido', 'Finalizar', 'check', 'accent');
    return '';
  },
  relogio(a) {
    const e = this.etapa(a);
    if (e === 'Chegou') return `<span class="agx-rel ${a.data === todayISO() && this.minAgora() - Math.max(hm2min(a.hora), hm2min(this.hm(a.chegouEm))) > 15 ? 'tarde' : ''}">${icon('agEspera', 14)} esperando há <b data-agdesde="${a.chegouEm}">${this.durTxt(this.desde(a.chegouEm))}</b></span>`;
    if (e === 'Em atendimento' && a.inicioEm) return `<span class="agx-rel">${icon('clock', 14)} em atendimento há <b data-agdesde="${a.inicioEm}">${this.durTxt(this.desde(a.inicioEm))}</b></span>`;
    if (e === 'Atendido' && a.inicioEm && a.fimEm) return `<span class="agx-rel">${icon('clock', 14)} ${this.hm(a.inicioEm)} às ${this.hm(a.fimEm)}</span>`;
    if (['Agendado', 'Confirmado'].includes(e) && a.data === todayISO() && this.minAgora() > hm2min(a.hora) + 10) return `<span class="agx-rel tarde">${icon('clock', 14)} atrasado ${this.durTxt(this.minAgora() - hm2min(a.hora))}</span>`;
    return '';
  },
  cartao(a) {
    const p = pac(a.pacienteId), dev = saldoDevedor(a.pacienteId), e = this.etapa(a), bt = this.botoes(a);
    return `<div class="agx-card ${this.cls(a)}" role="button" tabindex="0" onclick="App.editAppt('${a.id}')"><div class="agx-ct"><b class="h">${a.hora}</b><div class="grow"><b class="nm">${esc(p?.nome || '—')}</b><span>${esc(procNames(a.procedimentos) || 'Consulta')}</span></div></div>
      ${this.relogio(a)}
      ${alergiaAlerta(p) || (dev > 0 && e !== 'Atendido') ? `<div class="agx-tags">${alergiaAlerta(p) ? `<span class="pill err">${icon('alert', 13)} Ver alertas de saúde</span>` : ''}${dev > 0 && e !== 'Atendido' ? `<span class="pill warn">${brl(dev)} em aberto</span>` : ''}</div>` : ''}
      ${bt ? `<div class="agx-bts">${bt}</div>` : ''}</div>`;
  },
  grupos(d) {
    const ags = this.of(d).filter(a => !a.bloqueio).sort((a, b) => a.hora.localeCompare(b.hora)), g = e => ags.filter(a => e.includes(this.etapa(a)));
    return { chegar: g(['Agendado', 'Confirmado']), espera: g(['Chegou']).sort((a, b) => a.chegouEm.localeCompare(b.chegouEm)), atend: g(['Em atendimento']), fim: g(['Atendido']), fora: g(['Faltou', 'Cancelado']) };
  },
  recepcao(d) {
    const g = this.grupos(d), col = (t, ic, l, vazio) => `<section class="agx-col"><h4>${icon(ic, 17)} ${t}<b class="agx-n">${l.length}</b></h4>${l.map(a => this.cartao(a)).join('') || `<p class="agx-vz">${vazio}</p>`}</section>`;
    const med = this.of(d).filter(a => a.chegouEm && a.inicioEm).map(a => Math.max(0, (new Date(a.inicioEm) - new Date(a.chegouEm)) / 6e4));
    return `<div class="agx-board">${col('A chegar', 'calendar', g.chegar, 'Ninguém para chegar.')}${col('Sala de espera', 'agEspera', g.espera, 'Sala de espera vazia.')}${col('Em atendimento', 'agIniciar', g.atend, 'Nenhum atendimento em andamento.')}${col('Atendidos', 'check', g.fim, 'Nenhum atendimento concluído.')}</div>
      <div class="muted small mt">${med.length ? `Espera média do dia: <b>${this.durTxt(Math.round(sum(med) / med.length))}</b>. ` : ''}${g.fora.length ? `Faltas e cancelamentos: ${g.fora.map(a => `<a href="javascript:void 0" onclick="App.editAppt('${a.id}')">${a.hora} ${esc(pacNome(a.pacienteId))} (${esc(a.status.toLowerCase())})</a>`).join(', ')}.` : ''}</div>`;
  },
  lado(d) {
    const g = this.grupos(d), sec = (t, l) => l.length ? `<h4>${t}<b class="agx-n">${l.length}</b></h4>${l.map(a => this.cartao(a)).join('')}` : '';
    const h = sec('Sala de espera', g.espera) + sec('Em atendimento', g.atend) + sec(d === todayISO() ? 'A chegar' : 'Agendados', g.chegar);
    return h || `<p class="agx-vz">${g.fim.length ? 'Todos os pacientes do dia foram atendidos.' : 'Nenhum paciente agendado neste dia.'}</p>`;
  },
  tira(d) {
    const st = S().agenda.semanaInicio ?? 1, ini = addDays(d, -((parseISO(d).getDay() - st + 7) % 7)), t = todayISO();
    return `<div class="agx-tira">${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = addDays(ini, i), n = this.of(x).filter(a => !a.bloqueio && this.ocupa(a)).length; return `<button data-dia="${x}" class="${x === d ? 'on' : ''} ${x === t ? 'hoje' : ''}" onclick="Agenda.irDia('${x}')"><small>${DIAS_C[parseISO(x).getDay()]}</small><b>${parseISO(x).getDate()}</b><i>${n || '·'}</i></button>`; }).join('')}</div>`;
  },
  legenda(ds) {
    const canc = ds.reduce((s, d) => s + this.of(d).filter(a => a.status === 'Cancelado').length, 0);
    return `<div class="agx-leg">${[['st-Agendado', 'Agendado'], ['st-Confirmado', 'Confirmado'], ['agx-st-chegou', 'Chegou'], ['st-Em', 'Em atendimento'], ['st-Atendido', 'Atendido'], ['st-Faltou', 'Faltou']].map(([c, l]) => `<span><i class="dot ${c}"></i>${l}</span>`).join('')}${canc ? `<button class="btn sm ghost" onclick="state.agCanc=!state.agCanc;refresh()">${state.agCanc ? 'Ocultar' : 'Mostrar'} cancelados (${canc})</button>` : ''}<span class="agx-dica">Segure e arraste um horário para mudar de hora ou de dia.</span></div>`;
  },

  /* ---------- grade ---------- */
  PPM: 1.5,
  grid(days) {
    const cfg = S().agenda, st = hm2min(cfg.inicio), en = hm2min(cfg.fim), slot = +cfg.slot || 30, t = todayISO();
    const K = this.PPM = ({ 15: 2, 20: 1.8, 30: 1.5, 60: 1.15 })[slot] || 1.5;
    const porDia = days.map(d => {
      const evs = this.of(d).filter(a => !a.diaInteiro && (state.agCanc || a.status !== 'Cancelado')).map(a => ({ a, s: hm2min(a.hora), e: hm2min(a.hora) + Math.max(this.dur(a), 15) }));
      // continuação de um horário que começou na véspera e passou da meia-noite
      this.of(addDays(d, -1)).filter(a => !a.diaInteiro && this.ocupa(a) && hm2min(a.hora) + this.dur(a) > 1440).forEach(a => evs.push({ a, s: 0, e: hm2min(a.hora) + this.dur(a) - 1440, cont: true }));
      return evs;
    });
    let mi = st, ma = en; porDia.flat().forEach(({ s, e }) => { mi = Math.min(mi, s); ma = Math.max(ma, e); });
    mi = Math.floor(mi / 60) * 60; ma = Math.min(1440, Math.ceil(ma / 60) * 60);
    const H = (ma - mi) * K, y = m => (m - mi) * K;
    let hours = ''; for (let m = mi; m < ma; m += 60) hours += `<div style="top:${y(m)}px">${min2hm(m)}</div>`;
    let lines = ''; for (let m = mi; m < ma; m += slot) lines += `<div class="ag-line ${m % 60 ? 'half' : ''}" style="top:${y(m)}px"></div>`;
    const nowMin = this.minAgora();
    const heads = days.map(d => { const dt = parseISO(d); return `<div class="ag-head ${d === t ? 'today' : ''}" onclick="state.agDate='${d}';Agenda.ver('dia')">${DIAS_C[dt.getDay()]} <b>${dt.getDate()}</b></div>`; }).join('');
    const cols = days.map((d, i) => {
      const evs = porDia[i]; layoutEvents(evs); const util = cfg.dias.includes(parseISO(d).getDay());
      const faixa = (a, b, cls, txt = '', ex = '') => b > a ? `<div class="agx-faixa ${cls}" style="top:${y(a)}px;height:${(b - a) * K}px" ${ex}>${txt}</div>` : '';
      return `<div class="ag-col ${d === t ? 'today' : ''}"><div class="ag-body" data-dia="${d}" style="height:${H}px" onclick="Agenda.click(event,'${d}',${mi},${slot})">${lines}
        ${util ? faixa(mi, st, 'fora') + faixa(en, ma, 'fora') : faixa(mi, ma, 'fora')}
        ${this.pausas(d).map(p => { const a = Math.max(mi, hm2min(p.inicio)), b = Math.min(ma, hm2min(p.fim)); return faixa(a, b, 'pausa', esc(p.nome || 'Pausa')); }).join('')}
        ${this.of(d).filter(a => a.diaInteiro).map(a => faixa(mi, ma, 'inteiro', `${icon('lock', 15)} ${esc(a.obs || 'Bloqueado')}<br><small>dia inteiro</small>`, `onclick="event.stopPropagation();App.editAppt('${a.id}')"`)).join('')}
        ${d === t && nowMin >= mi && nowMin <= ma ? `<div class="ag-now" data-mi="${mi}" style="top:${y(nowMin)}px"><span>${min2hm(nowMin)}</span></div>` : ''}
        ${evs.map(({ a, s, e, cont, col, ncol }) => {
          const h = Math.max(22, (Math.min(e, ma) - s) * K - 2), nome = a.bloqueio ? (a.obs || 'Bloqueado') : pac(a.pacienteId)?.nome || '—', et = this.etapa(a);
          return `<div class="ev ${this.cls(a)} ${h < 34 ? 'curto' : ''}" data-id="${a.id}" ${cont ? 'data-cont="1"' : ''} role="button" tabindex="0" aria-label="${esc(a.hora + ' ' + nome)}" style="top:${y(s) + 1}px;height:${h}px;left:calc(${col / ncol * 100}% + 2px);width:calc(${100 / ncol}% - 4px)" onclick="event.stopPropagation();App.editAppt('${a.id}')"><b>${a.bloqueio ? icon('lock', 12) + ' ' : ''}${esc(nome)}</b>${h >= 34 ? `<span>${cont ? 'desde ontem, ' : ''}${a.hora}–${this.fim(a)}${a.bloqueio ? '' : ' · ' + esc(procNames(a.procedimentos) || 'Consulta')}</span>` : `<span>${a.hora}</span>`}${h >= 52 && et === 'Chegou' ? `<span class="agx-esp">esperando há <u data-agdesde="${a.chegouEm}">${this.durTxt(this.desde(a.chegouEm))}</u></span>` : ''}</div>`;
        }).join('')}
        </div></div>`;
    }).join('');
    return `<div class="agx-wrap" id="agWrap" data-mi="${mi}" data-ma="${ma}"><div class="agx-in" style="--agn:${days.length}"><div class="agx-heads"><div class="agx-canto"></div>${heads}</div><div class="agx-corpo"><div class="ag-hours" style="height:${H}px">${hours}</div>${cols}</div></div></div>`;
  },
  click(e, d, mi, slot) { const r = e.currentTarget.getBoundingClientRect(); const m = mi + Math.floor((e.clientY - r.top) / this.PPM / slot) * slot; App.newAppt({ data: d, hora: min2hm(Math.max(0, Math.min(1425, m))) }); },
  async mover(id, data, hora) {
    const a = DB.get('appointments', id); if (!a || (a.data === data && a.hora === hora)) return false;
    const av = [this.avisoHorario({ id, data, hora, duracao: this.dur(a) }), this.foraExpediente({ data, hora, duracao: this.dur(a) }), data + hora < todayISO() + min2hm(this.minAgora()) ? 'Esse horário já passou' : ''].filter(Boolean);
    if (av.length && !(await UI.confirm(`${av.map(x => esc(x) + '.').join('<br>')}<br><br>Mover para <b>${fmtDiaSemana(data)}, ${hora}</b> mesmo assim?`, { ok: 'Mover assim mesmo', title: 'Atenção ao horário' }))) return false;
    const c = { data, hora }; if (a.data !== data && a.chegouEm) c.chegouEm = undefined;
    this.mudar(id, c, `${a.bloqueio ? 'Bloqueio' : pacNome(a.pacienteId).split(' ')[0]}: ${DIAS_C[parseISO(data).getDay()]} ${fmtDate(data).slice(0, 5)} às ${hora}`, a.bloqueio ? [] : [{ l: 'Avisar', ic: 'wa', fn: () => App.waAppt(id, 'remarcacao') }]);
    return true;
  },

  month() {
    const d = parseISO(state.agDate); const first = new Date(d.getFullYear(), d.getMonth(), 1); const st = S().agenda.semanaInicio ?? 1;
    const start = addDays(iso(first), -((first.getDay() - st + 7) % 7)); const t = todayISO();
    let html = '<div class="month agx-mes">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="mh">${DIAS_C[(st + i) % 7]}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const day = addDays(start, i); const dd = parseISO(day); if (i === 35 && dd.getMonth() !== d.getMonth()) break;
      const todos = this.of(day).filter(a => a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora)), int = todos.find(a => a.diaInteiro), evs = todos.filter(a => !a.diaInteiro), np = evs.filter(a => !a.bloqueio).length;
      html += `<div class="md ${dd.getMonth() !== d.getMonth() ? 'out' : ''} ${day === t ? 'today' : ''} ${int ? 'bloq' : ''}" role="button" tabindex="0" onclick="state.agDate='${day}';Agenda.ver('dia')"><span class="n">${dd.getDate()}</span>${np ? `<span class="agx-qt">${np}</span>` : ''}${int ? `<div class="e st-Bloqueio">${esc(int.obs || 'Bloqueado')}</div>` : ''}${evs.slice(0, 3).map(a => `<div class="e ${this.cls(a)}">${a.hora} ${esc((a.bloqueio ? a.obs || 'Bloqueado' : pac(a.pacienteId)?.nome || '').split(' ')[0])}</div>`).join('')}${evs.length > 3 ? `<div class="tiny muted agx-mais">+${evs.length - 3}</div>` : ''}<div class="agx-pts">${evs.slice(0, 8).map(a => `<i class="${this.cls(a)}"></i>`).join('')}</div></div>`;
    }
    return html + '</div>';
  },
  list() {
    const d = state.agDate, fim = addDays(d, 30), f = state.agLista || 'todos';
    const base = DB.all('appointments').filter(a => a.data >= d && a.data <= fim).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
    const ags = base.filter(a => f === 'todos' ? true : f === 'confirmar' ? !a.bloqueio && a.status === 'Agendado' && !a.chegouEm : f === 'fora' ? ['Faltou', 'Cancelado'].includes(a.status) : a.bloqueio);
    const filtros = `<div class="seg agx-seg mb">${[['todos', 'Todos'], ['confirmar', 'A confirmar'], ['fora', 'Faltas'], ['bloq', 'Bloqueios']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="state.agLista='${k}';refresh()">${l}</button>`).join('')}</div>`;
    if (!ags.length) return filtros + `<div class="card">${empty(f === 'todos' ? 'Nenhum agendamento nos próximos 30 dias a partir desta data.' : 'Nada por aqui neste período.', 'calendar')}</div>`;
    let cur = '', html = filtros + '<div class="card">';
    ags.forEach(a => { if (a.data !== cur) { cur = a.data; html += `<div class="ag-day-title">${fmtDiaSemana(a.data)}</div>`; } const p = pac(a.pacienteId); html += `<div class="ag-item agx-li ${this.cls(a)}" onclick="App.editAppt('${a.id}')"><span class="h">${a.diaInteiro ? 'Dia todo' : a.hora}</span><div class="grow"><div class="bold">${a.bloqueio ? icon('lock', 14) + ' ' : ''}${esc(a.bloqueio ? (a.obs || 'Bloqueado') : p?.nome || '—')}</div><div class="small">${a.bloqueio ? '' : esc(procNames(a.procedimentos) || 'Consulta') + ' · '}${a.diaInteiro ? '' : this.durTxt(this.dur(a))}</div></div>${a.bloqueio ? '' : `<div class="agx-lb">${this.pill(a)}${this.botoes(a)}</div>`}</div>`; });
    return html + '</div>';
  },

  /* ---------- procurar horário ---------- */
  procurar(pre = {}) {
    const m = UI.modal({ title: 'Achar horário livre', body: `<div class="form">${F.select('Procedimento', 'pr', procOptions(), pre.pr || '', { col: 'c8', empty: 'Qualquer' })}${F.input('Duração (min)', 'dur', pre.dur || S().agenda.duracao, { type: 'number', col: 'c4', attrs: 'min="5" step="5" inputmode="numeric"' })}
      ${F.input('A partir de', 'de', pre.de || todayISO(), { type: 'date', col: 'c6' })}${F.select('Período', 'periodo', AG_PERIODOS, pre.periodo || '', { col: 'c6' })}
      <div class="fld"><span>Só nestes dias (opcional)</span>${F.chips('dias', S().agenda.dias.map(i => [String(i), DIAS_C[i]]), [])}</div></div><div data-res class="mt"></div>` });
    const res = $('[data-res]', m), upd = () => { const f = F.read($('.form', m)), l = this.livres({ de: f.de || todayISO(), dur: f.dur, periodo: f.periodo, dias: f.dias, max: 24 }); res.innerHTML = l.length ? this.vagasHTML(l) : `<div class="alert warn">${icon('clock')}<div>Nenhum horário de ${esc(String(f.dur || 30))} min nos próximos 6 meses com essas opções.</div></div>`; };
    $('[name=pr]', m).addEventListener('change', e => { const p = proc(e.target.value); if (+p?.duracao) $('[name=dur]', m).value = p.duracao; });
    $('.form', m).addEventListener('input', upd); $('.form', m).addEventListener('change', upd);
    res.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const [data, hora] = b.dataset.v.split('|'), f = F.read($('.form', m)); UI.close(m); App.newAppt({ data, hora, duracao: +f.dur || 30, procedimentos: f.pr ? [f.pr] : [], valor: f.pr ? proc(f.pr)?.preco || '' : '' }); };
    upd();
  },
  vagasHTML(l) { const g = {}; l.forEach(v => (g[v.data] = g[v.data] || []).push(v.hora)); return Object.entries(g).map(([d, hs]) => `<div class="agx-vagas"><b>${fmtDiaSemana(d)}</b><div>${hs.map(h => `<button type="button" class="btn" data-v="${d}|${h}">${h}</button>`).join('')}</div></div>`).join(''); },

  /* ---------- aviso com botões (desfazer) ---------- */
  barra(msg, acoes = [], ms = 9000) {
    $('.agx-snack')?.remove(); const b = document.createElement('div'); b.className = 'agx-snack'; b.setAttribute('role', 'status');
    const s = document.createElement('span'); s.textContent = msg; b.appendChild(s);
    acoes.forEach(a => { const x = document.createElement('button'); x.innerHTML = (a.ic ? icon(a.ic, 16) + ' ' : '') + esc(a.l); x.onclick = () => { b.remove(); a.fn(); }; b.appendChild(x); });
    document.body.appendChild(b); setTimeout(() => b.remove(), ms); return b;
  },
  // relógio: linha do agora, tempos de espera e virada do dia com o app aberto
  _hoje: todayISO(),
  tick() {
    const t = todayISO();
    if (t !== this._hoje) { if (state.agDate === this._hoje) state.agDate = t; this._hoje = t; this._virou = true; }
    if (this._virou && DB.cache.settings && $('#main') && !$('#modals .overlay') && !AgArraste.d && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { this._virou = false; refresh(); return; }
    $$('[data-agdesde]').forEach(e => e.textContent = this.durTxt(this.desde(e.dataset.agdesde)));
    const n = $('.ag-now'); if (n) { const m = this.minAgora(); n.style.top = (m - n.dataset.mi) * this.PPM + 'px'; n.firstElementChild.textContent = min2hm(m); }
  },
};
setInterval(() => Agenda.tick(), 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) Agenda.tick(); });

function layoutEvents(evts) {
  evts.sort((a, b) => a.s - b.s || b.e - a.e);
  const clusters = []; let cur = [], end = -1;
  for (const ev of evts) { if (ev.s >= end && cur.length) { clusters.push(cur); cur = []; } cur.push(ev); end = Math.max(end, ev.e); }
  if (cur.length) clusters.push(cur);
  for (const cl of clusters) { const cols = []; for (const ev of cl) { let i = cols.findIndex(e => e <= ev.s); if (i < 0) { i = cols.length; cols.push(0); } cols[i] = ev.e; ev.col = i; } cl.forEach(ev => ev.ncol = cols.length); }
}

/* ---------- arrastar (mouse: arrasta direto; toque e caneta: segurar e arrastar) ---------- */
const AgArraste = {
  d: null, ultimo: 0,
  ligar(w) {
    w.addEventListener('pointerdown', e => {
      const ev = e.target.closest('.ev[data-id]'); if (!ev || e.button || ev.dataset.cont || this.d) return;
      const r = ev.getBoundingClientRect(), d = this.d = { w, ev, id: ev.dataset.id, pid: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, off: e.clientY - r.top, mouse: e.pointerType === 'mouse' };
      if (!d.mouse) d.timer = setTimeout(() => this.comecar(), 330);
    });
    w.addEventListener('touchmove', e => { if (this.d?.on) e.preventDefault(); }, { passive: false });
    w.addEventListener('contextmenu', e => { if (e.target.closest('.ev')) e.preventDefault(); });
    w.addEventListener('click', e => { if (Date.now() - this.ultimo < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
    w.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ev')) e.target.click(); });
  },
  comecar() {
    const d = this.d; if (!d) return; const a = DB.get('appointments', d.id);
    if (!a || ['Atendido', 'Cancelado', 'Faltou', 'Em atendimento'].includes(a.status)) { this.d = null; if (a) UI.toast(`Horário “${a.status.toLowerCase()}” não pode ser arrastado`, 'err'); this.ultimo = Date.now(); return; }
    d.on = true; d.a = a; d.ev.classList.add('agx-origem'); document.body.classList.add('agx-arrastando'); navigator.vibrate?.(12);
    d.alvo = document.createElement('div'); d.alvo.className = 'agx-alvo'; d.alvo.style.height = d.ev.style.height;
    d.chip = document.createElement('div'); d.chip.className = 'agx-chip'; document.body.appendChild(d.chip);
    this.pos(); const rolar = () => { if (this.d !== d) return; const r = d.w.getBoundingClientRect(), z = 46, topo = r.top + 44; let dy = 0, dx = 0;
      if (d.y < topo + z && d.y > r.top) dy = -7; else if (d.y > Math.min(r.bottom, innerHeight) - z) dy = 7;
      if (d.x < r.left + 58 + 24) dx = -7; else if (d.x > r.right - 30) dx = 7;
      if ((dy || dx) && !d.dia) { const t0 = d.w.scrollTop, l0 = d.w.scrollLeft; d.w.scrollTop += dy; d.w.scrollLeft += dx; if (t0 !== d.w.scrollTop || l0 !== d.w.scrollLeft) this.pos(); }
      requestAnimationFrame(rolar); }; requestAnimationFrame(rolar);
  },
  pos() {
    const d = this.d; if (!d.w.isConnected) return this.limpar();
    const tira = document.elementFromPoint(d.x, d.y)?.closest('.agx-tira [data-dia]'); $$('.agx-tira .alvo').forEach(b => b.classList.remove('alvo')); d.dia = null;
    if (tira) { d.dia = tira; tira.classList.add('alvo'); d.alvo.remove(); d.para = { data: tira.dataset.dia, hora: d.a.hora }; }
    else {
      const cols = $$('.ag-body', d.w), c = cols.find(b => { const r = b.getBoundingClientRect(); return d.x >= r.left && d.x < r.right; }) || (d.alvo.isConnected ? d.alvo.parentNode : cols[0]);
      const slot = +S().agenda.slot || 30, sn = slot % 15 ? slot / 2 : 15, mi = +d.w.dataset.mi, ma = +d.w.dataset.ma, K = Agenda.PPM;
      let m = mi + Math.round((d.y - c.getBoundingClientRect().top - d.off) / K / sn) * sn; m = Math.max(mi, Math.min(ma - sn, m));
      if (d.alvo.parentNode !== c) c.appendChild(d.alvo); d.alvo.style.top = (m - mi) * K + 'px'; d.para = { data: c.dataset.dia, hora: min2hm(m) };
    }
    const k = d.para.data + d.para.hora; if (k === d.k) return; d.k = k;
    const av = Agenda.avisoHorario({ id: d.id, ...d.para, duracao: Agenda.dur(d.a) }); d.alvo.classList.toggle('ruim', !!av); d.alvo.textContent = d.para.hora;
    d.chip.classList.toggle('ruim', !!av); d.chip.textContent = `${DIAS_C[parseISO(d.para.data).getDay()]} ${fmtDate(d.para.data).slice(0, 5)} · ${d.para.hora}${av ? ' · ' + av : ''}`;
  },
  mexer(e) {
    const d = this.d; if (!d || e.pointerId !== d.pid) return; d.x = e.clientX; d.y = e.clientY; const dist = Math.hypot(d.x - d.x0, d.y - d.y0);
    if (d.on) { this.pos(); return; }
    if (d.mouse) { if (dist > 5) this.comecar(); } else if (dist > 9) { clearTimeout(d.timer); this.d = null; } // é rolagem
  },
  soltar(e, cancelou) {
    const d = this.d; if (!d || e.pointerId !== d.pid) return; clearTimeout(d.timer);
    if (!d.on) { this.d = null; return; }
    this.ultimo = Date.now(); const p = d.para; this.limpar(); if (!cancelou && p) Agenda.mover(d.id, p.data, p.hora);
  },
  limpar() { const d = this.d; this.d = null; if (!d) return; d.alvo?.remove(); d.chip?.remove(); d.ev.classList.remove('agx-origem'); document.body.classList.remove('agx-arrastando'); $$('.agx-tira .alvo').forEach(b => b.classList.remove('alvo')); },
};
window.addEventListener('pointermove', e => AgArraste.mexer(e));
window.addEventListener('pointerup', e => AgArraste.soltar(e));
window.addEventListener('pointercancel', e => AgArraste.soltar(e, true));
window.addEventListener('keydown', e => { if (e.key === 'Escape' && AgArraste.d?.on) { e.stopImmediatePropagation(); AgArraste.ultimo = Date.now(); AgArraste.limpar(); } }, true);

/* ---------- lista de espera e encaixe ---------- */
const Encaixe = {
  ativos: () => DB.all('waitlist').filter(w => (w.status || 'aguardando') !== 'agendado' && w.status !== 'removido' && pac(w.pacienteId)).sort((a, b) => (b.prioridade === 'alta') - (a.prioridade === 'alta') || (a.criadoEm || '').localeCompare(b.criadoEm || '')),
  dur: w => +w.duracao || sum((w.procedimentos || []).map(i => +proc(i)?.duracao || 0)) || +S().agenda.duracao || 60,
  prefTxt: w => [(w.dias || []).length ? w.dias.map(i => DIAS_C[+i]).join(', ') : 'Qualquer dia', (AG_PERIODOS.find(p => p[0] === (w.periodo || '')) || AG_PERIODOS[0])[1].toLowerCase()].join(' · '),
  // quem cabe no horário livre: respeita a duração e ordena por preferência, prioridade e tempo de espera
  sugestoes({ data, hora }) {
    const c = S().agenda, m = hm2min(hora), occ = Agenda.ocupacao(data); if (occ.some(o => o.s <= m && o.e > m)) return [];
    let ini = Math.max(Math.min(hm2min(c.inicio), m), ...occ.filter(o => o.e <= m).map(o => o.e)); const fim = Math.min(Math.max(hm2min(c.fim), m), ...occ.filter(o => o.s > m).map(o => o.s));
    if (data === todayISO()) ini = Math.max(ini, Math.ceil((Agenda.minAgora() + 1) / 5) * 5); if (data < todayISO()) return [];
    return this.ativos().map((w, i) => {
      const dur = this.dur(w); if (dur > fim - ini) return null; const s = Math.max(ini, m + dur <= fim ? m : fim - dur);
      const okD = !(w.dias || []).length || w.dias.map(Number).includes(parseISO(data).getDay()), okP = Agenda.noPeriodo(s, w.periodo);
      return { w, dur, hora: min2hm(s), ok: okD && okP, i };
    }).filter(Boolean).sort((a, b) => b.ok - a.ok || a.i - b.i);
  },
  oferecer(a) { if (a.bloqueio) return; const l = this.sugestoes(a); if (l.length) this.vaga(a.data, a.hora); },
  vaga(data, hora) {
    const l = this.sugestoes({ data, hora });
    const m = UI.modal({ title: 'Horário livre: quem encaixa?', body: `<div class="alert ok">${icon('clock')}<div><b>${fmtDiaSemana(data)}, a partir das ${hora}</b> ficou livre. Estes pacientes da lista de espera cabem nesse horário.</div></div>
      ${l.map(({ w, dur, hora: h, ok }) => { const p = pac(w.pacienteId); return `<div class="agx-enc" data-w="${w.id}">${avatarHTML(p)}<div class="grow"><b>${esc(p.nome)}</b>${w.prioridade === 'alta' ? ' <span class="pill err">Prioridade</span>' : ''} <span class="pill ${ok ? 'ok' : 'warn'}">${ok ? 'Combina com a preferência' : 'Fora da preferência'}</span><div class="small muted">${esc(procNames(w.procedimentos) || 'Consulta')} · ${Agenda.durTxt(dur)} · prefere ${esc(this.prefTxt(w).toLowerCase())}</div>${w.chamadoEm ? `<div class="tiny muted">Chamado em ${fmtDate(iso(new Date(w.chamadoEm)))} às ${Agenda.hm(w.chamadoEm)}</div>` : ''}</div>
        <div class="btns"><button class="btn wa" onclick="Encaixe.chamar('${w.id}','${data}','${h}')">${icon('wa', 17)} Chamar</button><button class="btn primary" onclick="UI.close(this.closest('.modal'));Encaixe.agendar('${w.id}','${data}','${h}')">Agendar ${h}</button></div></div>`; }).join('') || empty('Ninguém da lista de espera cabe neste horário.', 'agEspera')}` });
    return m;
  },
  chamar(id, data, hora) {
    const w = DB.get('waitlist', id), p = pac(w.pacienteId); if (!p?.celular) return UI.toast('Paciente sem celular cadastrado', 'err');
    DB.put('waitlist', { ...w, status: 'chamado', chamadoEm: new Date().toISOString(), chamadoPara: data ? `${data} ${hora}` : '' });
    openWA(p.celular, data ? fillTpl(S().msgs.encaixe ?? AG_MSG.encaixe, msgVars(p, { data: fmtDiaSemana(data), hora, procedimento: procNames(w.procedimentos) || 'consulta' })) : `Olá, ${p.nome.split(' ')[0]}! Aqui é da ${S().clinica.nome}. Você está na nossa lista de espera. `);
  },
  agendar(id, data, hora) {
    const w = DB.get('waitlist', id), dur = this.dur(w), pr = w.procedimentos || [];
    if (!data) { const v = Agenda.livres({ dur, periodo: w.periodo, dias: w.dias || [], max: 1 })[0] || Agenda.livres({ dur, max: 1 })[0] || {}; data = v.data; hora = v.hora; }
    App.newAppt({ pacienteId: w.pacienteId, ...(data ? { data, hora } : {}), duracao: dur, procedimentos: pr, valor: sum(pr.map(i => +proc(i)?.preco || 0)) || '', obs: w.obs || '', _espera: id });
  },
  abrir() {
    const l = this.ativos();
    UI.modal({ title: 'Lista de espera', size: 'lg', body: `<p class="muted small" style="margin-top:0">Quem quer um horário ou quer antecipar. Quando um horário é cancelado, o app mostra quem encaixa.</p>${l.map(w => { const p = pac(w.pacienteId); return `<div class="agx-enc">${avatarHTML(p)}<div class="grow" onclick="UI.close();Encaixe.editar('${w.id}')" role="button" style="cursor:pointer"><b>${esc(p.nome)}</b>${w.prioridade === 'alta' ? ' <span class="pill err">Prioridade</span>' : ''}${w.status === 'chamado' ? ' <span class="pill info">Chamado</span>' : ''}<div class="small muted">${esc(procNames(w.procedimentos) || 'Consulta')} · ${Agenda.durTxt(this.dur(w))} · ${esc(this.prefTxt(w))}</div><div class="tiny muted">Na lista desde ${fmtDate(w.criadoEm)}${w.obs ? ' · ' + esc(w.obs) : ''}</div></div><div class="btns"><button class="btn icon" aria-label="Editar" onclick="UI.close();Encaixe.editar('${w.id}')">${icon('edit', 18)}</button><button class="btn primary" onclick="UI.close();Encaixe.agendar('${w.id}')">${icon('agBusca', 18)} Agendar</button></div></div>`; }).join('') || empty('Ninguém na lista de espera.', 'agEspera')}`,
      actions: [{ label: 'Incluir paciente', cls: 'primary', icon: 'plus', onClick: () => { this.editar(); } }] });
  },
  editar(id, pre = {}) {
    const w = id ? clone(DB.get('waitlist', id)) : { procedimentos: [], dias: [], periodo: '', prioridade: 'normal', criadoEm: todayISO(), status: 'aguardando', ...pre };
    const m = UI.modal({ title: id ? 'Lista de espera' : 'Incluir na lista de espera', size: 'lg', body: `<div class="form">${patientSelect('pacienteId', w.pacienteId)}<div class="fld"><span>Procedimentos</span>${procCheckList('procedimentos', w.procedimentos || [])}</div>
      <div class="fld"><span>Dias que prefere (vazio = qualquer dia)</span>${F.chips('dias', S().agenda.dias.map(i => [String(i), DIAS[i]]), (w.dias || []).map(String))}</div>
      ${F.select('Período', 'periodo', AG_PERIODOS, w.periodo || '', { col: 'c4' })}${F.input('Duração (min)', 'duracao', w.duracao || '', { type: 'number', col: 'c4', ph: 'pelo procedimento', attrs: 'min="5" step="5"' })}${F.select('Prioridade', 'prioridade', [['normal', 'Normal'], ['alta', 'Alta']], w.prioridade || 'normal', { col: 'c4' })}
      ${F.textarea('Observação', 'obs', w.obs, { rows: 2, ph: 'Ex.: avisar com um dia de antecedência' })}</div>`,
      left: id ? [{ icon: 'trash', label: 'Retirar', cls: 'ghost', onClick: () => { DB.put('waitlist', { ...w, status: 'removido' }); refresh(); Agenda.barra('Retirado da lista de espera', [{ l: 'Desfazer', fn: () => { DB.put('waitlist', w); refresh(); } }]); } }] : [],
      actions: [{ label: 'Salvar', cls: 'primary', onClick: () => { const f = F.read(m); if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return false; } DB.put('waitlist', { ...w, ...f, dias: (f.dias || []).map(Number), procedimentos: f.procedimentos || [] }); refresh(); UI.toast('Lista de espera atualizada'); } }] });
  },
};

/* ---------- agendar e editar ---------- */
App.newAppt = (pre = {}) => App.editAppt(null, pre);
App.editAppt = (id, pre = {}) => {
  const orig = id ? DB.get('appointments', id) : null; if (id && !orig) return UI.toast('Agendamento não encontrado', 'err');
  const { _espera: espera, _titulo: tit, ...pr } = pre;
  const a = id ? clone(orig) : { data: state.agDate < todayISO() ? todayISO() : state.agDate, duracao: S().agenda.duracao, status: 'Agendado', procedimentos: [], valor: '', ...pr };
  if (a.bloqueio) return App.newBlock(a);
  if (!a.hora) { const v = Agenda.livres({ de: a.data, dur: a.duracao, max: 1 })[0]; if (v && v.data === a.data) a.hora = v.hora; else if (v && !pre.data) { a.data = v.data; a.hora = v.hora; } else a.hora = S().agenda.inicio || '09:00'; }
  a.procedimentos = a.procedimentos || [];
  const p = pac(a.pacienteId), et = Agenda.etapa(a), feito = id ? agRegistros(id) : null, temReg = !!feito && (feito.recs.length || feito.trs.length);
  const passos = ['Agendado', 'Confirmado', 'Chegou', 'Em atendimento', 'Atendido'], iP = passos.indexOf(et), horas = { Chegou: a.chegouEm, 'Em atendimento': a.inicioEm, Atendido: a.fimEm };
  const fluxo = !id ? '' : `<div class="agx-fluxo">${iP < 0 ? `<div class="btns">${statusPill(a.status)}<button type="button" class="btn sm" data-passo="Agendado">${icon('refresh', 16)} Voltar para agendado</button></div>` : `<div class="agx-passos">${passos.map((s, i) => `<button type="button" data-passo="${s}" class="${i < iP ? 'ok' : i === iP ? 'on' : ''}" ${et === 'Atendido' || i <= iP ? 'disabled' : ''}><i>${i < iP || et === 'Atendido' ? icon('check', 15, 2.6) : i + 1}</i><span>${s === 'Em atendimento' ? 'Atendendo' : s}</span><small>${horas[s] ? Agenda.hm(horas[s]) : ''}</small></button>`).join('')}</div>`}
    ${Agenda.relogio(a)}${iP >= 0 && iP < 3 ? `<div class="btns"><button type="button" class="btn sm ghost" data-passo="Faltou">Faltou</button><button type="button" class="btn sm ghost err-t" data-passo="Cancelado">Cancelar horário</button></div>` : ''}</div>`;
  const serie = id && a.serieId ? DB.all('appointments').filter(x => x.serieId === a.serieId && x.id !== id && x.data > a.data && ['Agendado', 'Confirmado'].includes(x.status)) : [];
  const m = UI.modal({
    title: id ? 'Agendamento' : tit || 'Novo agendamento', size: 'lg',
    body: `${p ? alergiaAlerta(p) : ''}${fluxo}
    ${et === 'Atendido' && temReg ? `<div class="alert ok">${icon('check')}<div>Atendimento concluído, com ${[feito.recs.length ? 'evolução' : '', feito.trs.length ? `cobrança de ${brl(sum(feito.trs, 'valor'))}` : ''].filter(Boolean).join(' e ')} já registrada. Mudar algo aqui não altera esses registros nem o estoque.</div></div>` : ''}
    <div class="form">
      ${patientSelect('pacienteId', a.pacienteId)}
      ${F.input('Data', 'data', a.data, { type: 'date', col: 'c4' })}${F.input('Horário', 'hora', a.hora, { type: 'time', col: 'c4 agx-meio', attrs: 'step="300"' })}${F.input('Duração (min)', 'duracao', a.duracao, { type: 'number', col: 'c4 agx-meio', attrs: 'step="5" min="5" inputmode="numeric"' })}
      <div class="agx-hor"><div data-aviso></div><button type="button" class="btn sm" data-livres>${icon('agBusca', 17)} Ver horários livres</button><div data-lista data-skip></div></div>
      <div class="fld"><span>Procedimentos</span>${procCheckList('procedimentos', a.procedimentos)}</div>
      ${F.money('Valor previsto (R$)', 'valor', a.valor, { col: 'c4' })}${F.select('Status', 'status', STATUS_AG, a.status, { col: 'c4' })}
      ${id ? '' : F.select('Repetir', 'repetir', [['', 'Não repetir'], ['7', 'Toda semana'], ['14', 'A cada 15 dias'], ['30', 'Todo mês']], '', { col: 'c4' })}
      ${id ? '' : `<div class="c4" data-vz hidden>${F.input('Nº de sessões', 'vezes', 4, { type: 'number', attrs: 'min="2" max="52" inputmode="numeric"' })}</div><div data-sessoes data-skip></div>`}
      ${F.textarea('Observações', 'obs', a.obs, { rows: 2 })}
    </div>${id && a.pacienteId ? `<div class="btns mt">
      <button type="button" class="btn wa" onclick="App.waAppt('${id}','confirmacao')">${icon('wa', 17)} Confirmar pelo WhatsApp</button>
      <button type="button" class="btn" onclick="App.waAppt('${id}','lembrete')">${icon('clock', 17)} Lembrete</button>
      <a class="btn" href="#/paciente/${a.pacienteId}" onclick="UI.close()">${icon('user', 17)} Ficha do paciente</a>
      ${et !== 'Atendido' ? '' : `<button type="button" class="btn" onclick="UI.close();App.agRetorno('${id}')">${icon('calendar', 17)} Agendar retorno</button>`}</div>` : ''}`,
    left: id ? [{ icon: 'trash', cls: 'ghost err-t', onClick: async () => {
      if (!(await UI.confirm(`Excluir este agendamento?${temReg ? '<br><br>A evolução e a cobrança já registradas continuam no prontuário e no financeiro.' : ''}`, { danger: true, ok: 'Excluir' }))) return false;
      let l = [orig]; if (serie.length && await UI.confirm(`Excluir também as <b>${serie.length}</b> próximas sessões desta série?`, { ok: 'Excluir todas', danger: true, title: 'Série de sessões' })) l = [orig, ...serie];
      const cp = l.map(clone); l.forEach(x => DB.del('appointments', x.id)); refresh();
      Agenda.barra(cp.length > 1 ? `${cp.length} agendamentos excluídos` : 'Agendamento excluído', [{ l: 'Desfazer', fn: () => { cp.forEach(x => DB.put('appointments', x)); refresh(); } }]);
      if (Agenda.ocupa(cp[0]) && et !== 'Atendido') Encaixe.oferecer(cp[0]);
    } }] : [],
    actions: [
      ...(id && !['Faltou', 'Cancelado'].includes(et) && !(et === 'Atendido' && feito.recs.length && feito.trs.length) ? [{ label: et === 'Atendido' ? 'Completar registro' : 'Finalizar atendimento', cls: 'accent', icon: 'check', onClick: async mm => { const r = await save(mm, true); if (!r) return false; App.finishAppt(r.id); } }] : []),
      { label: 'Salvar', cls: 'primary', onClick: async mm => { if (!(await save(mm))) return false; } },
    ],
  });
  const fd = n => $(`[name=${n}]`, m), tocou = { dur: !!pre.duracao && !!pre.procedimentos?.length, val: false }; let sujo = false; const troca = {};
  $('.form', m).addEventListener('input', () => { sujo = true; }); $('.form', m).addEventListener('change', () => { sujo = true; });
  const atual = () => ({ id, data: fd('data').value, hora: fd('hora').value, duracao: +fd('duracao').value || 30 });
  const sessoes = () => {
    const rep = fd('repetir')?.value, n = Math.max(1, Math.min(52, Math.round(+fd('vezes')?.value || 1))), o = atual(); if (!rep || !o.data || !o.hora) return [];
    return Array.from({ length: n }, (_, i) => { const data = i ? (rep === '30' ? addMonths(o.data, i) : addDays(o.data, i * +rep)) : o.data, base = { data, hora: o.hora, duracao: o.duracao }; return { ...base, ...(i && troca[data + o.hora] || {}), chave: data + o.hora }; });
  };
  const aviso = () => {
    const o = atual(), el = $('[data-aviso]', m); if (!o.data || !o.hora) { el.innerHTML = ''; return; }
    const cf = Agenda.avisoHorario(o), fora = Agenda.foraExpediente(o); el.innerHTML = cf ? `<span class="err-t">${icon('alert', 16)} ${esc(cf)}</span>` : fora ? `<span class="warn-t">${icon('alert', 16)} ${esc(fora)}</span>` : `<span class="ok-t">${icon('check', 16)} ${fmtDiaSemana(o.data)}, ${o.hora} às ${Agenda.fim(o)}: livre</span>`;
    const bx = $('[data-sessoes]', m); if (!bx) return; const l = sessoes(); $('[data-vz]', m).hidden = !fd('repetir').value;
    const ruins = l.filter(s => Agenda.avisoHorario(s) || Agenda.foraExpediente(s)).length;
    bx.innerHTML = !l.length ? '' : `<div class="agx-ses"><b class="small">${l.length} sessões${ruins ? `, <span class="err-t">${ruins} com aviso</span>` : ', todas em horário livre'}</b>${l.map((s, i) => { const av = Agenda.avisoHorario(s) || Agenda.foraExpediente(s); const sg = av && i ? Agenda.livres({ de: s.data, dur: s.duracao, max: 1, limite: 7 })[0] : null; return `<div class="${av ? 'ruim' : ''}"><span>${i + 1}. ${DIAS_C[parseISO(s.data).getDay()]} ${fmtDate(s.data)} · ${s.hora}${troca[s.chave] && i ? ' <em>(ajustado)</em>' : ''}</span>${av ? `<small>${esc(av)}</small>` : ''}${sg ? `<button type="button" class="btn sm" data-tr="${s.chave}|${sg.data}|${sg.hora}">Usar ${sg.data === s.data ? '' : DIAS_C[parseISO(sg.data).getDay()] + ' ' + fmtDate(sg.data).slice(0, 5) + ' '}${sg.hora}</button>` : ''}</div>`; }).join('')}</div>`;
  };
  m.addEventListener('click', async e => {
    const tr = e.target.closest('[data-tr]'), v = e.target.closest('[data-v]'), ps = e.target.closest('[data-passo]');
    if (tr) { const [k, data, hora] = tr.dataset.tr.split('|'); troca[k] = { data, hora }; aviso(); }
    if (v) { const [data, hora] = v.dataset.v.split('|'); fd('data').value = data; fd('hora').value = hora; $('[data-lista]', m).innerHTML = ''; sujo = true; aviso(); }
    if (e.target.closest('[data-livres]')) { const bx = $('[data-lista]', m), o = atual(), l = Agenda.livres({ de: o.data || todayISO(), dur: o.duracao, max: 16, id }); bx.innerHTML = bx.innerHTML ? '' : l.length ? Agenda.vagasHTML(l) : '<p class="muted small">Nenhum horário livre encontrado nos próximos 6 meses.</p>'; }
    if (ps) { const alvo = ps.dataset.passo; if (sujo && !(await save(m, true))) return; UI.close(m); Agenda.passo(id, alvo); }
  });
  ['data', 'hora', 'duracao', 'repetir', 'vezes'].forEach(n => { fd(n)?.addEventListener('input', aviso); fd(n)?.addEventListener('change', aviso); });
  fd('duracao').addEventListener('input', () => tocou.dur = true); fd('valor').addEventListener('input', () => tocou.val = true);
  $$('input[name="procedimentos[]"]', m).forEach(c => c.addEventListener('change', () => {
    const cks = $$('input[name="procedimentos[]"]:checked', m); if (!cks.length) return;
    if (!tocou.val) fd('valor').value = sum(cks.map(x => +x.dataset.preco)); if (!tocou.dur) fd('duracao').value = sum(cks.map(x => +x.dataset.dur)) || S().agenda.duracao; aviso();
  }));
  aviso();
  const marc = $('.checklist input:checked', m), cx = $('.checklist', m); if (marc) cx.scrollTop += marc.getBoundingClientRect().top - cx.getBoundingClientRect().top - 34; // abre a lista já no procedimento escolhido
  async function save(mm, quieto) {
    const f = F.read(mm);
    if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return false; }
    if (!f.data || !f.hora) { UI.toast('Informe data e horário', 'err'); return false; }
    const lista = sessoes(), n = lista.length; delete f.repetir; delete f.vezes;
    const base = id ? clone(DB.get('appointments', id) || a) : a;
    const obj = { ...base, ...f, procedimentos: f.procedimentos || [], duracao: Math.max(5, +f.duracao || 30), valor: f.valor === '' ? 0 : f.valor };
    const mudouHora = !id || orig.data !== obj.data || orig.hora !== obj.hora || +orig.duracao !== obj.duracao;
    const confs = Agenda.ocupa(obj) && mudouHora ? (n > 1 ? lista : [obj]).map(s => ({ s, av: Agenda.avisoHorario({ id, data: s.data, hora: s.hora, duracao: obj.duracao }) })).filter(x => x.av) : [];
    if (confs.length && !(await UI.confirm(`${confs.map(c => `<b>${fmtDate(c.s.data)} ${c.s.hora}</b>: ${esc(c.av)}`).join('<br>')}<br><br>Agendar mesmo assim?`, { ok: 'Agendar mesmo assim', title: 'Conflito de horário' }))) return false;
    if (id && orig.status === 'Atendido' && obj.status !== 'Atendido' && temReg && !(await UI.confirm('A evolução, a baixa de estoque e a cobrança deste atendimento continuam registradas. Se for preciso, ajuste no prontuário, no estoque e no financeiro.<br><br>Mudar o status mesmo assim?', { ok: 'Mudar status' }))) return false;
    if (id && orig.data !== obj.data && obj.status !== 'Atendido') { delete obj.chegouEm; delete obj.inicioEm; }
    if (obj.status === 'Agendado') { delete obj.chegouEm; delete obj.inicioEm; }
    if (obj.status === 'Em atendimento' && !obj.inicioEm) obj.inicioEm = new Date().toISOString();
    if (obj.status === 'Cancelado' && orig?.status !== 'Cancelado') obj.canceladoEm = new Date().toISOString();
    const novos = [];
    if (n > 1) { const sid = uid(), obs = obj.obs; lista.forEach((s, i) => { const c = clone(obj); delete c.id; Object.assign(c, { data: s.data, hora: s.hora, serieId: sid, sessao: i + 1, sessoes: n, obs: `${obs ? obs + ' · ' : ''}Sessão ${i + 1}/${n}` }); if (i) c.status = 'Agendado'; novos.push(DB.put('appointments', c)); }); }
    else novos.push(DB.put('appointments', obj));
    const saved = novos[0]; if (espera) { const w = DB.get('waitlist', espera); if (w) DB.put('waitlist', { ...w, status: 'agendado', agendamentoId: saved.id }); }
    refresh(); if (quieto) return saved;
    if (id) UI.toast('Agendamento atualizado');
    else Agenda.barra(n > 1 ? `${n} sessões agendadas` : `Agendado: ${DIAS_C[parseISO(saved.data).getDay()]} ${fmtDate(saved.data).slice(0, 5)} às ${saved.hora}`, [{ l: 'Enviar', ic: 'wa', fn: () => App.waAppt(saved.id, 'confirmacao') }, { l: 'Desfazer', fn: () => { novos.forEach(x => DB.del('appointments', x.id)); if (espera) { const w = DB.get('waitlist', espera); if (w) DB.put('waitlist', { ...w, status: 'aguardando', agendamentoId: '' }); } refresh(); } }]);
    if (id && saved.status === 'Cancelado' && orig.status !== 'Cancelado') Encaixe.oferecer(orig);
    if (saved.status === 'Atendido' && orig?.status !== 'Atendido' && !temReg) App.finishAppt(saved.id);
    return saved;
  }
};
App.waAppt = (id, tipo) => { const a = DB.get('appointments', id); const p = pac(a.pacienteId); openWA(p?.celular, fillTpl(S().msgs[tipo] ?? AG_MSG[tipo], msgVars(p, { data: fmtDiaSemana(a.data), hora: a.hora, procedimento: procNames(a.procedimentos) || 'consulta' }))); };

/* ---------- bloqueios: horário, dia inteiro, férias e pausa fixa ---------- */
App.newBlock = (a = null) => {
  const c = S().agenda, id = a?.id; a = a || { data: state.agDate, hora: '12:00', duracao: 60, bloqueio: true, status: 'Agendado', obs: '' }; let tipo = a.diaInteiro ? 'dia' : 'hora';
  const irmaos = id && a.serieId ? DB.all('appointments').filter(x => x.serieId === a.serieId && x.bloqueio) : [];
  const m = UI.modal({ title: id ? 'Bloqueio' : 'Bloquear agenda', body: `<div class="seg agx-seg mb">${[['hora', 'Horário'], ['dia', 'Dia inteiro ou férias'], ...(id ? [] : [['pausa', 'Pausa fixa']])].map(([k, l]) => `<button type="button" data-t="${k}">${l}</button>`).join('')}</div>
    <div class="form"><div data-se="hora dia" style="display:contents">${F.input('Motivo', 'obs', a.obs, { ph: 'Curso, férias, compromisso...' })}${F.input('Data', 'data', a.data, { type: 'date', col: 'c6' })}</div>
      <div data-se="dia">${id ? '' : F.input('Até (para férias)', 'ate', a.data, { type: 'date' })}</div>
      <div data-se="hora">${F.input('Início', 'hora', a.diaInteiro ? '12:00' : a.hora, { type: 'time' })}</div><div data-se="hora">${F.input('Fim', 'fim', a.diaInteiro ? '13:00' : Agenda.fim(a), { type: 'time' })}</div></div>
    <div data-se="pausa"><p class="muted small" style="margin-top:0">Repete toda semana, sem ocupar a agenda com vários bloqueios. Ideal para o almoço.</p><div data-pausas></div><button type="button" class="btn sm" data-mais>${icon('plus', 16)} Incluir pausa</button></div>`,
    left: id ? [{ icon: 'trash', label: 'Remover', cls: 'ghost', onClick: async () => { let l = [a]; if (irmaos.length > 1 && await UI.confirm(`Remover o período inteiro (${irmaos.length} dias)? Se preferir só este dia, toque em Cancelar.`, { ok: 'Período inteiro' })) l = irmaos; const cp = l.map(clone); cp.forEach(x => DB.del('appointments', x.id)); refresh(); Agenda.barra('Bloqueio removido', [{ l: 'Desfazer', fn: () => { cp.forEach(x => DB.put('appointments', x)); refresh(); } }]); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: salvar }] });
  const linha = p => { const d = document.createElement('div'); d.className = 'agx-pausa'; d.dataset.id = p.id || uid(); d.innerHTML = `<div class="form">${F.input('Nome', 'nome', p.nome, { col: 'c6' })}${F.input('Início', 'inicio', p.inicio, { type: 'time', col: 'c3' })}${F.input('Fim', 'fim', p.fim, { type: 'time', col: 'c3' })}<div class="btns">${F.chips('dias', DIAS_C.map((x, i) => [String(i), x]), (p.dias || []).map(String))}<button type="button" class="btn icon ghost" aria-label="Remover pausa" onclick="this.closest('.agx-pausa').remove()">${icon('trash', 18)}</button></div></div>`; $('[data-pausas]', m).appendChild(d); };
  const mostra = k => { tipo = k; $$('[data-t]', m).forEach(b => b.classList.toggle('on', b.dataset.t === k)); $$('[data-se]', m).forEach(e => e.style.display = e.dataset.se.split(' ').includes(k) ? (e.dataset.se === 'hora dia' ? 'contents' : '') : 'none'); $$('.form > [data-se]', m).forEach(e => { if (e.dataset.se !== 'hora dia') e.className = k === 'hora' ? 'c3' : 'c6'; }); if (k === 'pausa' && !$('.agx-pausa', m)) linha({ nome: 'Almoço', inicio: '12:00', fim: '13:00', dias: c.dias }); };
  if (!id) (S().agendaPausas ?? []).forEach(linha);
  $$('[data-t]', m).forEach(b => b.onclick = () => mostra(b.dataset.t)); $('[data-mais]', m).onclick = () => linha({ nome: 'Pausa', inicio: '16:00', fim: '16:15', dias: c.dias }); mostra(tipo);
  async function salvar() {
    if (tipo === 'pausa') {
      const l = $$('.agx-pausa', m).map(d => { const f = F.read(d); return { id: d.dataset.id, nome: f.nome || 'Pausa', inicio: f.inicio, fim: f.fim, dias: (f.dias || []).map(Number) }; });
      if (l.some(p => !p.inicio || !p.fim || p.fim <= p.inicio)) { UI.toast('O fim da pausa precisa ser depois do início', 'err'); return false; }
      if (l.some(p => !p.dias.length)) { UI.toast('Escolha os dias da pausa', 'err'); return false; }
      S().agendaPausas = l; saveS(); refresh(); UI.toast('Pausas salvas'); return;
    }
    const v = n => $(`[name=${n}]`, $('.form', m))?.value || '', data = v('data'), obs = v('obs').trim() || (tipo === 'dia' ? 'Sem atendimento' : 'Bloqueado'); if (!data) { UI.toast('Informe a data', 'err'); return false; }
    let novos;
    if (tipo === 'hora') { let dur = hm2min(v('fim')) - hm2min(v('hora')); if (!v('hora') || !v('fim') || dur <= 0) { UI.toast('O fim precisa ser depois do início', 'err'); return false; } novos = [{ ...a, data, obs, hora: v('hora'), duracao: dur, diaInteiro: false }]; }
    else {
      const ate = v('ate') || data, n = diffDays(data, ate); if (n < 0 || n > 120) { UI.toast(n < 0 ? 'A data final é antes da inicial' : 'Período de no máximo 120 dias', 'err'); return false; }
      const sid = n ? uid() : a.serieId || '', ds = Array.from({ length: n + 1 }, (_, i) => addDays(data, i)).filter(x => n === 0 || c.dias.includes(parseISO(x).getDay()));
      if (!ds.length) { UI.toast('Não há dias de atendimento nesse período', 'err'); return false; }
      novos = ds.map(x => ({ ...a, data: x, obs, hora: c.inicio, duracao: Math.max(30, hm2min(c.fim) - hm2min(c.inicio)), diaInteiro: true, serieId: sid }));
    }
    const pcs = novos.flatMap(b => DB.all('appointments').filter(x => !x.bloqueio && Agenda.ocupa(x) && x.status !== 'Atendido' && x.data === b.data && (b.diaInteiro || (hm2min(x.hora) < hm2min(b.hora) + b.duracao && hm2min(x.hora) + Agenda.dur(x) > hm2min(b.hora)))));
    if (pcs.length && !(await UI.confirm(`Já há ${pcs.length} paciente(s) nesse período:<br>${pcs.slice(0, 6).map(x => `<b>${fmtDate(x.data).slice(0, 5)} ${x.hora}</b> ${esc(pacNome(x.pacienteId))}`).join('<br>')}${pcs.length > 6 ? '<br>e outros' : ''}<br><br>Os horários deles não serão apagados. Bloquear mesmo assim?`, { ok: 'Bloquear', title: 'Pacientes agendados' }))) return false;
    const g = novos.map(b => DB.put('appointments', { ...b, bloqueio: true })); refresh();
    if (id) UI.toast('Bloqueio atualizado'); else Agenda.barra(g.length > 1 ? `${g.length} dias bloqueados` : 'Horário bloqueado', [{ l: 'Desfazer', fn: () => { g.forEach(x => DB.del('appointments', x.id)); refresh(); } }]);
  }
};

/* ---------- finalizar atendimento ---------- */
// o que já foi gravado para este agendamento (evita receita e baixa de estoque em dobro)
const agRegistros = id => ({ recs: DB.all('records').filter(r => r.agendamentoId === id), trs: DB.all('transactions').filter(x => x.agendamentoId === id && x.tipo === 'receita') });
// itens de orçamento aprovado e já lançado no financeiro que cobrem os procedimentos deste atendimento
const agCoberto = a => {
  const pr = a.procedimentos || [], ags = DB.all('appointments').filter(x => x.pacienteId === a.pacienteId && x.id !== a.id && x.status === 'Atendido');
  for (const b of DB.all('budgets')) {
    if (b.pacienteId !== a.pacienteId || !['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status) || !Orc.parcelas(b.id).some(x => x.tipo === 'receita')) continue;
    const procs = pr.filter(i => { const n = sum((b.itens || []).filter(z => z.procId === i).map(z => (+z.qtd || 1) * (+z.sessoes || 1))); return n > ags.filter(x => x.data >= (b.aprovadoEm || b.data || '') && (x.procedimentos || []).includes(i)).length; });
    if (procs.length) return { b, procs };
  }
  return { b: null, procs: [] };
};
// pacote que este atendimento consome: o ligado ao agendamento ou outro válido do mesmo procedimento
const agPacote = a => {
  const usou = k => (k.consumos || []).some(u => u.agendamentoId === a.id), l = Pacotes.de(a.pacienteId); if (l.some(usou)) return null;
  const k = l.find(k => k.id === a.pacoteId); if (k) return !k.cancelado && Pacotes.saldo(k) ? k : null;
  return l.find(k => (a.procedimentos || []).includes(k.procId) && ['ativo', 'vencendo'].includes(Pacotes.st(k)[0])) || null;
};
// o que já saiu do estoque para o paciente no mesmo dia, fora deste atendimento (mapa facial e outras evoluções)
const agBaixado = (a, recs) => {
  const doDia = c => DB.all(c).filter(x => x.pacienteId === a.pacienteId && x.data === a.data);
  return [...doDia('facemaps').flatMap(f => Face.baixasDe(f).map(b => ({ ...b, nome: DB.get('products', b.produtoId)?.nome || b.nome, onde: 'mapa facial' }))), ...doDia('records').filter(r => !recs.some(x => x.id === r.id) && !r.anulado).flatMap(r => (r.produtos || []).map(b => ({ ...b, onde: 'evolução' })))];
};
App.agRetorno = (id, dias) => {
  const a = DB.get('appointments', id); if (!a) return; const pr = (a.procedimentos || []).map(proc).filter(x => +x?.retornoDias).sort((x, y) => x.retornoDias - y.retornoDias)[0]; dias = +dias || +pr?.retornoDias || 15;
  const alvo = addDays(a.data, dias), dur = 30, v = Agenda.livres({ de: alvo, dur, max: 1 })[0] || { data: alvo < todayISO() ? todayISO() : alvo };
  App.newAppt({ pacienteId: a.pacienteId, ...v, duracao: dur, obs: `Retorno de ${procNames(a.procedimentos) || 'atendimento'} (${fmtDate(a.data)})`, _titulo: 'Agendar retorno' });
};
App.finishAppt = id => {
  const a = DB.get('appointments', id); if (!a) return; const p = pac(a.pacienteId), t = todayISO(), pr = a.procedimentos || [], nomes = procNames(pr);
  const ja = agRegistros(id), temE = ja.recs.length > 0, temP = ja.trs.length > 0, dev = saldoDevedor(a.pacienteId) - sum(ja.trs.filter(x => !x.pagoEm), 'valor');
  const formas = S().formas.map(f => f.nome), hoje = a.data === t, rd = [...new Set(pr.map(i => +proc(i)?.retornoDias).filter(Boolean))], ops = [...new Set([7, 15, 30, ...rd])].sort((x, y) => x - y);
  const orc = agCoberto(a), falta = pr.filter(i => !orc.procs.includes(i)), pk = agPacote(a), usado = agBaixado(a, ja.recs), cobre = !!pk || (orc.b && !falta.length), valor = orc.b && falta.length && falta.length < pr.length ? sum(falta.map(i => +proc(i)?.preco || 0)) : a.valor;
  const m = UI.modal({
    title: 'Finalizar atendimento', size: 'lg',
    body: `${alergiaAlerta(p)}<div class="agx-fim-h">${avatarHTML(p)}<div class="grow"><b>${esc(p?.nome || '—')}</b><div class="small muted">${fmtDate(a.data)} às ${a.hora} · ${esc(nomes || 'Atendimento')}</div></div><div class="agx-hf">${F.input('Início', 'hIni', Agenda.hm(a.inicioEm) || (hoje ? a.hora : ''), { type: 'time' })}${F.input('Fim', 'hFim', Agenda.hm(a.fimEm) || (hoje ? min2hm(Agenda.minAgora()) : ''), { type: 'time' })}</div></div>
    ${a.data > t ? `<div class="alert warn">${icon('alert')}<div>Este horário está marcado para ${fmtDate(a.data)}, uma data futura. Se o atendimento foi hoje, mude a data do agendamento antes de finalizar.</div></div>` : ''}
    <div class="agx-bloco">${temE ? `<div class="agx-ja">${icon('check', 18)} <span>Evolução já registrada no prontuário${ja.recs.some(r => (r.produtos || []).length) ? ', com baixa de estoque: ' + esc(ja.recs.flatMap(r => r.produtos || []).map(x => `${x.nome} (${numBR(x.qtd)})`).join(', ')) : ''}.</span></div>` : ''}
      ${F.check(temE ? '<b>Acrescentar outra evolução</b>' : '<b>Registrar evolução no prontuário</b>', 'regEvol', !temE)}
      <div class="form" data-evol>${F.textarea('O que foi feito', 'descricao', temE ? '' : (nomes ? `${pr.length > 1 ? 'Procedimentos realizados' : 'Procedimento realizado'}: ${nomes}. ` : '') + `Paciente ${p?.sexo === 'F' ? 'orientada' : p?.sexo === 'M' ? 'orientado' : 'orientado(a)'} quanto aos cuidados pós-procedimento.`, { rows: 3 })}${F.input('Dente / região', 'regiao', '', { col: 'c6', ph: 'Ex.: 11, 21 · glabela · lábios' })}${F.input('Profissional', 'profissional', S().clinica.profissional, { col: 'c6' })}</div></div>
    <div class="agx-bloco"><div class="agx-lin"><b>Produtos usados</b><button type="button" class="btn sm" onclick="App.addProdRow(this.closest('.modal'))">${icon('plus', 16)} Adicionar produto</button></div><div class="small muted">${temE ? 'Inclua só o que ainda não foi baixado.' : 'A baixa no estoque é feita ao finalizar.'}</div>${usado.length ? `<div class="agx-ja">${icon('check', 18)} <span>Já saiu do estoque para este paciente nesta data: ${usado.map(x => `${esc(x.nome || 'Produto')} (${numBR(x.qtd)}${x.lote ? ', lote ' + esc(x.lote) : ''}, ${x.onde})`).join('; ')}. Não inclua de novo.</span></div>` : ''}<div id="prodRows"></div></div>
    ${pk ? `<div class="agx-bloco">${F.check(`<b>Descontar 1 sessão do pacote</b> ${esc(Pacotes.nome(pk))} (${Pacotes.saldo(pk) === 1 ? 'resta 1' : 'restam ' + Pacotes.saldo(pk)} de ${pk.sessoes})`, 'usaPacote', true)}</div>` : ''}
    <div class="agx-bloco">${temP ? `<div class="agx-ja">${icon('check', 18)} <span>Cobrança já lançada: ${brl(sum(ja.trs, 'valor'))}${ja.trs.every(x => x.pagoEm) ? ' (paga)' : ''}.</span></div>` : ''}
      ${F.check(temP ? '<b>Lançar outra cobrança</b>' : '<b>Lançar pagamento no financeiro</b>', 'regPag', !temP && !cobre && +valor > 0)}${orc.b ? `<div class="small warn-t">${falta.length && falta.length < pr.length ? `Parte deste atendimento (${esc(procNames(orc.procs))})` : 'Este tratamento'} já foi cobrado no orçamento aprovado${orc.b.aprovadoEm ? ' em ' + fmtDate(orc.b.aprovadoEm) : ''} (${brl(Orc.total(orc.b))}). Lance aqui só o que for cobrado à parte.</div>` : pk ? '<div class="small muted">A sessão faz parte do pacote. Lance aqui só o que for cobrado à parte.</div>' : dev > 0 ? `<div class="small warn-t">Este paciente já tem ${brl(dev)} em aberto. Se este atendimento faz parte de um orçamento cobrado, não lance de novo.</div>` : ''}
      <div class="form" data-pag>${F.money('Valor (R$)', 'valor', temP ? '' : valor || '', { col: 'c4' })}${F.select('Forma de pagamento', 'forma', formas, formas.includes('Pix') ? 'Pix' : formas[0], { col: 'c4' })}${F.select('Situação', 'pago', [['1', 'Pago agora'], ['0', 'A receber']], '1', { col: 'c4' })}${F.input('Parcelas', 'parcelas', 1, { type: 'number', col: 'c4', attrs: 'min="1" max="24" inputmode="numeric"' })}${F.input('1º vencimento', 'venc', t, { type: 'date', col: 'c4' })}</div></div>
    <div class="agx-bloco"><b>Agendar o retorno</b><div class="chips agx-ret">${[['', 'Agora não'], ...ops.map(n => [n, `${n} dias${rd.includes(n) ? ' (do cadastro)' : ''}`])].map(([v, l]) => `<label class="chip"><input type="radio" name="retorno" value="${v}" ${v === '' ? 'checked' : ''}>${l}</label>`).join('')}</div></div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Finalizar atendimento', cls: 'primary', icon: 'check', onClick: () => {
      if (m._feito) return; const f = F.read(m), produtos = App.readProdRows(m);
      if (f.regEvol && !String(f.descricao || '').trim()) { UI.toast('Descreva o que foi feito ou desmarque a evolução', 'err'); return false; }
      if (f.regPag && !(f.valor > 0)) { UI.toast('Informe o valor ou desmarque o pagamento', 'err'); return false; }
      m._feito = true; const em = h => h ? new Date(`${a.data}T${h}:00`) : null, i = em(f.hIni); let e = em(f.hFim); if (i && e && e < i) e = new Date(+e + 864e5); // passou da meia-noite
      const at = Agenda.gravar(id, { status: 'Atendido', inicioEm: i ? i.toISOString() : undefined, fimEm: e ? e.toISOString() : undefined });
      let ref = at.id;
      if (f.regEvol) ref = DB.put('records', { pacienteId: a.pacienteId, data: a.data, procedimentoId: pr[0] || '', procedimentos: pr, regiao: f.regiao, descricao: f.descricao, profissional: f.profissional, produtos, agendamentoId: a.id }).id;
      else if (produtos.length && temE) {
        const r = clone(ja.recs[0]); ref = r.id; // evolução já assinada não muda: os produtos entram como adendo, com lote
        if (Pront.trancado(r)) (r.adendos = r.adendos || []).push({ id: 'ad' + uid(), em: new Date().toISOString(), autor: f.profissional || Pront.autor(), texto: 'Produtos usados no atendimento: ' + Pront.produtosTxt({ produtos }) }); else r.produtos = [...(r.produtos || []), ...produtos];
        DB.put('records', r);
      }
      if (f.usaPacote) { const k = clone(DB.get('packages', pk.id)); if (Pacotes.saldo(k) && !(k.consumos || []).some(u => u.agendamentoId === id)) { (k.consumos = k.consumos || []).push({ id: uid(), data: a.data, obs: '', em: new Date().toISOString(), agendamentoId: id }); DB.put('packages', k); } }
      produtos.forEach(x => Stock.saida(x.produtoId, { qtd: x.qtd, lote: x.lote, pacienteId: a.pacienteId, motivo: 'Uso em atendimento', ref, data: a.data }));
      if (f.regPag) Fin.lancarParcelas({ tipo: 'receita', descricao: nomes || 'Atendimento', categoria: 'Procedimentos', valor: f.valor, forma: f.forma, pacienteId: a.pacienteId, parcelas: Math.max(1, +f.parcelas || 1), venc: f.venc || t, pagoPrimeira: f.pago === '1', agendamentoId: a.id });
      refresh(); const pg = agRegistros(id).trs.find(x => x.pagoEm);
      Agenda.barra('Atendimento finalizado', [...(pg && App.reciboTrans ? [{ l: 'Recibo', ic: 'print', fn: () => App.reciboTrans(pg.id) }] : []), ...(f.retorno ? [] : [{ l: 'Agendar retorno', ic: 'calendar', fn: () => App.agRetorno(id) }])]);
      if (f.retorno) App.agRetorno(id, f.retorno);
    } }],
  });
  const liga = (n, sel) => { const c = $(`[name=${n}]`, m), u = () => $(sel, m).style.display = c.checked ? '' : 'none'; c.addEventListener('change', u); u(); }; liga('regEvol', '[data-evol]'); liga('regPag', '[data-pag]');
};
App.addProdRow = (m, r = {}) => {
  const box = $('#prodRows', m); const d = document.createElement('div'); d.className = 'item-row agx-prod';
  d.innerHTML = `${F.select('Produto', 'pr_id', prodOptions(), r.produtoId, { empty: '— produto —', attrs: 'data-skip' })}${F.input('Lote', 'pr_lote', r.lote || '', { attrs: 'data-skip list="lotes-' + uid() + '"' })}${F.input('Qtd', 'pr_qtd', r.qtd || 1, { type: 'number', attrs: 'data-skip step="0.01" min="0"' })}<button type="button" class="btn icon ghost" aria-label="Remover produto" onclick="this.parentNode.remove()">${icon('trash', 18)}</button>`;
  $$('[name]', d).forEach(i => i.setAttribute('data-skip', ''));
  d.setAttribute('data-skip', '');
  const sel = $('select', d), lot = $('[name=pr_lote]', d);
  const dl = document.createElement('datalist'); dl.id = lot.getAttribute('list'); d.appendChild(dl);
  let auto = ''; // lote preenchido sozinho: troca junto com o produto
  sel.onchange = () => { const p = DB.get('products', sel.value); dl.innerHTML = (p?.lotes || []).filter(l => l.qtd > 0 && l.lote).map(l => `<option value="${esc(l.lote)}">${esc(l.lote)} · ${l.validade && l.validade < todayISO() ? 'VENCIDO em' : 'val'} ${fmtDate(l.validade)} · ${numBR(l.qtd)}</option>`).join(''); const l1 = (p?.lotes || []).filter(l => l.qtd > 0 && !(l.validade && l.validade < todayISO())).sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9'))[0]; if (!lot.value || lot.value === auto) lot.value = auto = l1?.lote || ''; };
  if (r.produtoId) sel.onchange();
  box.appendChild(d);
};
App.readProdRows = m => $$('#prodRows .item-row', m).map(r => ({ produtoId: $('select', r).value, lote: $('[name=pr_lote]', r).value.trim(), qtd: num($('[name=pr_qtd]', r).value) })).filter(x => x.produtoId && x.qtd > 0).map(x => ({ ...x, nome: DB.get('products', x.produtoId)?.nome }));

/* ---------- exemplos ---------- */
DEMO_EXTRA.push((ps, t) => {
  const ids = ps.map(p => p.id), hj = DB.all('appointments').filter(a => a.data === t && a.status === 'Confirmado' && ids.includes(a.pacienteId)).sort((a, b) => a.hora.localeCompare(b.hora)), ha = n => new Date(Date.now() - n * 6e4).toISOString();
  if (hj[0]) Agenda.gravar(hj[0].id, { status: 'Em atendimento', chegouEm: ha(34), inicioEm: ha(22) }); if (hj[1]) Agenda.gravar(hj[1].id, { chegouEm: ha(9) });
  const P = n => DB.all('procedures').find(p => p.nome.startsWith(n))?.id;
  [[7, 'Limpeza de pele', [2, 4], 'tarde', 'alta', 'Pode vir no mesmo dia'], [10, 'Restauração em resina', [], 'manha', 'normal', ''], [4, 'Toxina botulínica — terço', [5, 6], '', 'normal', 'Quer antecipar o horário']].forEach(([i, n, dias, periodo, prioridade, obs], k) => ps[i] && DB.put('waitlist', { pacienteId: ps[i].id, procedimentos: [P(n)].filter(Boolean), dias, periodo, prioridade, obs, status: 'aguardando', criadoEm: addDays(t, -9 + k * 3) }));
});
