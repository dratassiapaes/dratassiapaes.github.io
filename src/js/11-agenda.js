/* ======================= AGENDA E RECEPÇÃO ======================= */
ICONS.agEspera = '<path d="M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9"/>';
ICONS.agChegou = '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M20 12H9M13 8l-4 4 4 4"/>';
ICONS.agIniciar = '<path d="M7 4.5v15l12-7.5z"/>';
ICONS.agFeito = '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="m7.5 12.5 3 3 6-6.5" stroke="var(--surface)" stroke-width="2.4"/>';
ICONS.abre = '<path d="m6 9 6 6 6-6"/>'; // abrir e fechar: as setas com haste são de entrada e saída de dinheiro
ICONS.agBusca = '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M12 12.5V16l2.2 1.3"/>';
ICONS.agBloq = '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M9.5 12.8l5 5M14.5 12.8l-5 5"/>';
ICONS.agRemarcar = '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>';

// sem nome de procedimento: é dado de saúde, e a mensagem pode ser lida por outra pessoa na tela do celular
const AG_MSG = {
  encaixe: 'Olá, {{nome}}! Aqui é da equipe {{clinica}}. Abriu um horário: {{data}}, às {{hora}}. Quer aproveitar? É só responder por aqui que eu reservo para você.',
  remarcacao: 'Olá, {{nome}}! Aqui é da equipe {{clinica}}. Seu horário mudou para: {{data}}, às {{hora}}. Podemos confirmar?',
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
      <label class="agx-tit"><h3>${titulo}</h3>${icon('abre', 16)}<input type="date" value="${d}" aria-label="Escolher data" onchange="if(this.value){state.agDate=this.value;Agenda._ir=true;refresh()}"></label>
      <div class="seg agx-seg">${AG_VIEWS.map(([k, l]) => `<button class="${v === k ? 'on' : ''}" onclick="Agenda.ver('${k}')">${l}</button>`).join('')}</div>
      <div class="agx-acoes">
        <button class="btn" aria-label="Achar horário livre" onclick="Agenda.procurar()">${icon('agBusca', 19)}<span>Achar horário</span></button>
        <button class="btn" aria-label="Lista de espera${nEsp ? ', ' + pacPl(nEsp, 'pessoa', 'pessoas') : ''}" onclick="Encaixe.abrir()">${icon('agEspera', 18)}<span><i>Lista de </i>espera</span>${nEsp ? `<b class="agx-n">${nEsp}</b>` : ''}</button>
        <button class="btn" aria-label="Bloquear horário da agenda" onclick="App.newBlock()">${icon('agBloq', 19)}<span>Bloquear</span></button>
        <button class="btn primary" onclick="App.newAppt(${['dia', 'recepcao'].includes(v) ? `{data:'${d}'}` : ''})">${icon('plus', 18)}<span>Agendar</span></button></div>
    </div>
    ${v === 'dia' || v === 'recepcao' ? Agenda.tira(d) + Agenda.feriados([d]) : v === 'semana' ? Agenda.feriados(ds) : ''}
    ${v === 'recepcao' ? Agenda.recepcao(d) : v === 'lista' ? Agenda.list() : v === 'mes' ? Agenda.month() : v === 'dia' ? `<div class="agx-dia"><div class="agx-main">${Agenda.grid([d])}</div><aside class="agx-lado">${Agenda.lado(d)}</aside></div>` : Agenda.grid(ds)}
    ${v === 'dia' || v === 'semana' ? Agenda.legenda(v === 'dia' ? [d] : ds) : ''}`;
  },
  after() {
    const w = $('#agWrap'); if (!w) return;
    const baixo = barraAlt() ? barraAlt() + 22 : innerWidth <= 900 && innerHeight > 500 ? 84 : 16;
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
    AgArraste.ligar(w); Agenda.linhaAgora();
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
  // falta e cancelamento ficam no dia deles: com outro dia ou hora nasce um horário novo (remarcadoDe), sem as marcas do antigo. Para trás é só acerto do registro
  fora: a => !a.bloqueio && ['Faltou', 'Cancelado'].includes(a.status),
  passou: (data, hora) => data + hora < todayISO() + min2hm(Agenda.minAgora()),
  remarca: (a, n) => Agenda.fora(a) && (a.data !== n.data || a.hora !== n.hora) && !Agenda.passou(n.data, n.hora),
  copiaDe(a) { const c = clone(a); ['id', 'criadoEm', 'atualizadoEm', 'chegouEm', 'inicioEm', 'iniciadoEm', 'fimEm', 'canceladoEm', 'evolPendente', 'voltouDe'].forEach(k => delete c[k]); return { ...c, status: 'Agendado', remarcadoDe: a.id }; },
  remarcado: a => DB.all('appointments').find(x => x.remarcadoDe === a.id && x.status !== 'Cancelado'),
  avisaRemarca(n, a, volta) {
    this.barra(`Remarcado: ${this.remarcou(n)}.${a ? ` ${a.status === 'Faltou' ? 'A falta' : 'O cancelamento'} de ${fmtDate(a.data).slice(0, 5)} fica no histórico.` : ''}`, [{ l: 'Avisar', ic: 'wa', fn: () => App.waAppt(n.id, 'remarcacao') }, { l: 'Desfazer', fn: () => { DB.del('appointments', n.id); volta?.(); refresh(); UI.toast('Desfeito'); } }], 15000);
  },
  hm: s => { if (!s) return ''; const d = new Date(s); return min2hm(d.getHours() * 60 + d.getMinutes()); },
  minAgora: () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); },
  ini: a => a.inicioEm || a.iniciadoEm || '', // iniciadoEm: gravado por versões antigas do Início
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
  // feriados nacionais e pontos facultativos: só aviso, nunca bloqueiam. Páscoa pela conta de Meeus.
  _fer: {},
  feriado(d) {
    const y = +d.slice(0, 4), F = this._fer[y] ||= (() => {
      const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
      const pas = `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`, pf = ' (ponto facultativo)';
      return { [y + '-01-01']: 'Confraternização Universal', [addDays(pas, -48)]: 'Carnaval' + pf, [addDays(pas, -47)]: 'Carnaval' + pf, [addDays(pas, -2)]: 'Sexta-feira Santa', [addDays(pas, 60)]: 'Corpus Christi' + pf, [y + '-04-21']: 'Tiradentes', [y + '-05-01']: 'Dia do Trabalho', [y + '-09-07']: 'Independência do Brasil', [y + '-10-12']: 'Nossa Senhora Aparecida', [y + '-11-02']: 'Finados', [y + '-11-15']: 'Proclamação da República', ...(y >= 2024 ? { [y + '-11-20']: 'Consciência Negra' } : {}), [y + '-12-25']: 'Natal' };
    })();
    return F[d] || '';
  },
  feriados(ds) { const l = ds.filter(d => this.feriado(d)); return l.length ? `<div class="agx-fer">${icon('calendar', 16)}<span>${l.map(d => `${ds.length > 1 ? `${DIAS_C[parseISO(d).getDay()]} ${+d.slice(8)}: ` : ''}<b>${this.feriado(d)}</b>`).join(' · ')}</span></div>` : ''; },
  noPeriodo: (m, p) => !p || (p === 'manha' ? m < 720 : p === 'tarde' ? m >= 720 && m < 1080 : m >= 1080),
  // próximos horários livres onde cabe a duração pedida
  // espalha: em vez dos primeiros do dia, mostra um pouco de cada período
  livres({ de = todayISO(), dur = S().agenda.duracao, periodo = '', dias = [], max = 12, porDia = 4, id, limite = 180, espalha = false } = {}) {
    const c = S().agenda, ini = hm2min(c.inicio), fim = hm2min(c.fim), passo = +c.slot || 30, t = todayISO(), out = []; dur = +dur || 30;
    if (de < t) de = t;
    for (let i = 0; i < limite && out.length < max; i++) {
      const data = addDays(de, i), dw = parseISO(data).getDay(); if (!c.dias.includes(dw) || (dias.length && !dias.map(Number).includes(dw))) continue;
      const occ = this.ocupacao(data, id); const cand = new Set(); for (let m = ini; m < fim; m += passo) cand.add(m); occ.forEach(o => cand.add(Math.ceil(o.e / 5) * 5));
      const l = []; let prox = 0;
      for (const m of [...cand].sort((a, b) => a - b)) {
        if (!espalha && l.length >= porDia) break;
        if (m < ini || m < prox || m + dur > fim || !this.noPeriodo(m, periodo) || (data === t && m <= this.minAgora()) || occ.some(o => o.s < m + dur && o.e > m)) continue;
        l.push(m); prox = m + dur;
      }
      (espalha ? this.espalha(l, porDia) : l).slice(0, max - out.length).forEach(m => out.push({ data, hora: min2hm(m) }));
    }
    return out;
  },
  espalha(l, n) {
    if (l.length <= n) return l; const g = ['manha', 'tarde', 'noite'].map(p => l.filter(m => this.noPeriodo(m, p))).filter(x => x.length), q = g.map(() => 0);
    for (let i = 0, k = 0; k < n; i++) { const j = i % g.length; if (q[j] < g[j].length) { q[j]++; k++; } }
    return g.flatMap((x, j) => Array.from({ length: q[j] }, (_, i) => x[q[j] < 2 ? 0 : Math.round(i * (x.length - 1) / (q[j] - 1))]));
  },

  /* ---------- etapas do atendimento ---------- */
  etapa: a => ['Atendido', 'Faltou', 'Cancelado', 'Em atendimento'].includes(a.status) ? a.status : a.chegouEm ? 'Chegou' : a.status || 'Agendado',
  cls: a => a.bloqueio ? 'st-Bloqueio' : Agenda.etapa(a) === 'Chegou' ? 'agx-st-chegou' : stCls(a.status),
  // situação sem depender da cor: ícone no cartão e palavra no leitor de tela
  SIT: { Confirmado: 'check', Chegou: 'agChegou', 'Em atendimento': 'agIniciar', Atendido: 'agFeito', Faltou: 'x', Cancelado: 'x' },
  pill: a => Agenda.etapa(a) === 'Chegou' ? `<span class="pill p">Chegou ${Agenda.hm(a.chegouEm)}</span>` : statusPill(a.status || 'Agendado'),
  // muda campos do agendamento e oferece desfazer
  // aoDesfazer: o que mais precisa voltar atrás junto (o aviso do registro)
  mudar(id, campos, msg, acoes = [], aoDesfazer = null) {
    const at = DB.get('appointments', id); if (!at) return;
    const antes = {}; Object.keys(campos).forEach(k => antes[k] = at[k]);
    this.gravar(id, campos); refresh();
    this.barra(msg, [...acoes, { l: 'Desfazer', fn: () => { this.gravar(id, antes); aoDesfazer?.(); refresh(); UI.toast('Desfeito'); } }]);
  },
  gravar(id, campos) { const at = DB.get('appointments', id); if (!at) return null; const o = clone(at); Object.entries(campos).forEach(([k, v]) => { if (v === undefined) delete o[k]; else o[k] = v; }); return DB.put('appointments', o); },
  passo(id, et) {
    const a = DB.get('appointments', id); if (!a) return; const n = pacNome(a.pacienteId).split(' ')[0], agora = new Date().toISOString();
    if (et === 'Atendido') return App.finishAppt(id);
    const lg = agRegistraSit(a, et), volta = () => agDesfeito(lg); const jaVeio = Perfil.recepcao() && ['Em atendimento', 'Atendido'].includes(this.etapa(a)) ? { voltouDe: this.etapa(a) } : {}; // quem já foi atendido só a dentista apaga, mesmo depois de voltar atrás
    if (et === 'Agendado') return this.mudar(id, { ...jaVeio, status: 'Agendado', chegouEm: undefined, inicioEm: undefined, iniciadoEm: undefined }, `${n}: voltou para agendado`, [], volta);
    if (et === 'Confirmado') return this.mudar(id, { status: 'Confirmado' }, `${n}: confirmado`, [], volta);
    if (et === 'Chegou') return this.mudar(id, { status: 'Confirmado', chegouEm: agora }, `${n} chegou às ${this.hm(agora)}`, [], volta);
    if (et === 'Em atendimento') return this.mudar(id, { status: et, inicioEm: this.ini(a) || agora }, `${n}: atendimento iniciado`, location.hash.includes(a.pacienteId) ? [] : [{ l: 'Abrir ficha', ic: 'user', fn: () => { location.hash = '#/paciente/' + a.pacienteId; } }]);
    if (et === 'Faltou') { this.mudar(id, { ...jaVeio, status: et }, `${n}: falta registrada`, [{ l: 'Remarcar', ic: 'agRemarcar', fn: () => App.agRemarcar(id) }], volta); Encaixe.oferecer(a); return; }
    if (et === 'Cancelado') { this.mudar(id, { ...jaVeio, status: et, canceladoEm: agora }, `${n}: horário cancelado`, [], volta); Encaixe.oferecer(a); }
  },
  botoes(a, peq = 'sm') {
    const e = this.etapa(a), hoje = a.data === todayISO(), b = (et, l, ic, c = '') => `<button class="btn ${peq} ${c}" onclick="event.stopPropagation();Agenda.passo('${a.id}','${et}')">${icon(ic, 17)}<span>${l}</span></button>`;
    if (e === 'Agendado') return b('Confirmado', 'Confirmar', 'check') + (hoje ? b('Chegou', 'Chegou', 'agChegou', 'primary') : '');
    if (e === 'Confirmado') return hoje ? b('Chegou', 'Chegou', 'agChegou', 'primary') : '';
    if (e === 'Chegou') return b('Em atendimento', 'Iniciar', 'agIniciar', 'primary');
    if (e === 'Em atendimento') return b('Atendido', 'Finalizar', 'check', 'accent');
    if (this.fora(a) && !this.remarcado(a)) return `<button class="btn ${peq}" onclick="event.stopPropagation();App.agRemarcar('${a.id}')">${icon('agRemarcar', 17)}<span>Remarcar</span></button>`;
    return '';
  },
  relogio(a) {
    const e = this.etapa(a);
    if (e === 'Chegou') return `<span class="agx-rel ${a.data === todayISO() && this.minAgora() - Math.max(hm2min(a.hora), hm2min(this.hm(a.chegouEm))) > 15 ? 'tarde' : ''}">${icon('agEspera', 14)} esperando há <b data-agdesde="${a.chegouEm}">${this.durTxt(this.desde(a.chegouEm))}</b></span>`;
    if (e === 'Em atendimento' && this.ini(a)) return `<span class="agx-rel">${icon('clock', 14)} atendendo há <b data-agdesde="${this.ini(a)}">${this.durTxt(this.desde(this.ini(a)))}</b></span>`;
    if (e === 'Atendido' && a.inicioEm && a.fimEm) return `<span class="agx-rel">${icon('clock', 14)} ${this.hm(a.inicioEm)} às ${this.hm(a.fimEm)}</span>`;
    if (['Agendado', 'Confirmado'].includes(e) && a.data === todayISO() && this.minAgora() > hm2min(a.hora) + 10) return `<span class="agx-rel tarde">${icon('clock', 14)} atrasado ${this.durTxt(this.minAgora() - hm2min(a.hora))}</span>`;
    return '';
  },
  cartao(a) {
    const p = pac(a.pacienteId), dev = saldoDevedor(a.pacienteId), e = this.etapa(a), bt = this.botoes(a);
    return `<div class="agx-card ${this.cls(a)}" tabindex="-1" onclick="App.editAppt('${a.id}')"><div class="agx-ct" role="button" tabindex="0" onclick="event.stopPropagation();App.editAppt('${a.id}')"><b class="h">${a.hora}</b><div class="grow"><b class="nm">${esc(p?.nome || '—')}</b><span>${esc(procNames(a.procedimentos) || 'Consulta')}</span></div></div>
      ${this.relogio(a)}
      ${pacSaude(p) || (dev > 0 && e !== 'Atendido') ? `<div class="agx-tags">${pacSaude(p) ? `<span class="pill err">${icon('alert', 13)} Ver alertas de saúde</span>` : ''}${dev > 0 && e !== 'Atendido' ? `<span class="pill warn">${brl(dev)} em aberto</span>` : ''}</div>` : ''}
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
    return h || `<p class="agx-vz">${g.fim.length ? 'Todos os pacientes do dia foram atendidos.' : 'Nenhum paciente agendado neste dia.'}</p>${g.fim.length ? '' : `<button class="btn" onclick="App.newAppt({data:'${d}'})">${icon('plus', 18)} Agendar neste dia</button>`}`;
  },
  tira(d) {
    const st = S().agenda.semanaInicio ?? 1, ini = addDays(d, -((parseISO(d).getDay() - st + 7) % 7)), t = todayISO();
    return `<div class="agx-tira">${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = addDays(ini, i), n = this.of(x).filter(a => !a.bloqueio && this.ocupa(a)).length; return `<button data-dia="${x}" class="${x === d ? 'on' : ''} ${x === t ? 'hoje' : ''}" onclick="Agenda.irDia('${x}')"><small>${DIAS_C[parseISO(x).getDay()]}</small><b>${parseISO(x).getDate()}</b><i>${n || '·'}</i></button>`; }).join('')}</div>`;
  },
  legenda(ds) {
    const canc = ds.reduce((s, d) => s + this.of(d).filter(a => a.status === 'Cancelado').length, 0);
    return `<div class="agx-leg">${[['st-Agendado', 'Agendado'], ['st-Confirmado', 'Confirmado'], ['agx-st-chegou', 'Chegou'], ['st-Em', 'Em atendimento'], ['st-Atendido', 'Atendido'], ['st-Faltou', 'Faltou']].map(([c, l]) => `<span class="${c}">${this.SIT[l] ? icon(this.SIT[l], 15, 2.4) : '<i class="dot"></i>'}<em>${l}</em></span>`).join('')}${canc ? `<button class="btn sm ghost" onclick="state.agCanc=!state.agCanc;refresh()">${state.agCanc ? 'Ocultar' : 'Mostrar'} cancelados (${canc})</button>` : ''}<span class="agx-dica">Segure e arraste um horário para mudar de hora ou de dia.</span></div>`;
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
    let hours = ''; for (let m = mi; m < ma; m += 60) hours += `<div data-m="${m}" style="top:${y(m)}px">${min2hm(m)}</div>`;
    let lines = ''; for (let m = mi; m < ma; m += slot) lines += `<div class="ag-line ${m % 60 ? 'half' : ''}" style="top:${y(m)}px"></div>`;
    const nowMin = this.minAgora();
    const heads = days.map(d => { const dt = parseISO(d); return `<div class="ag-head ${d === t ? 'today' : ''}" onclick="state.agDate='${d}';Agenda.ver('dia')">${DIAS_C[dt.getDay()]} <b>${dt.getDate()}</b></div>`; }).join('');
    const cols = days.map((d, i) => {
      const evs = porDia[i]; layoutEvents(evs); const util = cfg.dias.includes(parseISO(d).getDay());
      const faixa = (a, b, cls, txt = '', ex = '') => b > a ? `<div class="agx-faixa ${cls}" style="top:${y(a)}px;height:${(b - a) * K}px" ${ex}>${txt}</div>` : '';
      return `<div class="ag-col ${d === t ? 'today' : ''}"><div class="ag-body" data-dia="${d}" role="group" tabindex="-1" aria-label="${fmtDiaSemana(d)}" style="height:${H}px" onclick="Agenda.click(event,'${d}',${mi},${slot})">${lines}
        ${util ? faixa(mi, st, 'fora') + faixa(en, ma, 'fora') : faixa(mi, ma, 'fora')}
        ${this.pausas(d).map(p => { const a = Math.max(mi, hm2min(p.inicio)), b = Math.min(ma, hm2min(p.fim)); return faixa(a, b, 'pausa', esc(p.nome || 'Pausa')); }).join('')}
        ${this.of(d).filter(a => a.diaInteiro).map(a => faixa(mi, ma, 'inteiro', `${icon('lock', 15)} ${esc(a.obs || 'Bloqueado')}<br><small>dia inteiro</small>`, `onclick="event.stopPropagation();App.editAppt('${a.id}')"`)).join('')}
        ${d === t && nowMin >= mi && nowMin <= ma ? `<div class="ag-now" data-mi="${mi}" style="top:${y(nowMin)}px"></div>` : ''}
        ${evs.map(({ a, s, e, cont, col, ncol }) => {
          const h = Math.max(22, (Math.min(e, ma) - s) * K - 2), nome = a.bloqueio ? (a.obs || 'Bloqueado') : pac(a.pacienteId)?.nome || '—', et = this.etapa(a), si = a.bloqueio ? '' : this.SIT[et], ic = si ? icon(si, 13, 2.6) : '', alto = h >= 52 && si, hm = `${a.hora}–${this.fim(a)}`;
          return `<div class="ev ${this.cls(a)} ${h < 34 ? 'curto' : ''}" data-id="${a.id}" ${cont ? 'data-cont="1"' : ''} data-s="${s}" role="button" tabindex="0" aria-label="${esc([`${a.hora} ${nome}`, a.bloqueio ? 'bloqueio' : et, a.bloqueio ? '' : procNames(a.procedimentos) || 'Consulta'].filter(Boolean).join(', '))}" style="top:${y(s) + 1}px;height:${h}px;left:calc(${col / ncol * 100}% + 2px);width:calc(${100 / ncol}% - 4px)" onclick="event.stopPropagation();App.editAppt('${a.id}')"><b>${a.bloqueio ? icon('lock', 12) + ' ' : ''}${esc(nome)}</b>${h >= 34 ? `<span>${alto ? '' : ic}${cont ? 'desde ontem, ' : ''}${hm}${a.bloqueio ? '' : ' · ' + esc(procNames(a.procedimentos) || 'Consulta')}</span>` : `<span>${ic}${a.hora}</span>`}${alto && et !== 'Chegou' ? `<span class="agx-sit">${ic}${et}</span>` : ''}${alto && et === 'Chegou' ? `<span class="agx-esp agx-sit">${ic}esperando há <u data-agdesde="${a.chegouEm}">${this.durTxt(this.desde(a.chegouEm))}</u></span>` : ''}</div>`;
        }).join('')}
        </div></div>`;
    }).join('');
    return `<div class="agx-wrap" id="agWrap" data-mi="${mi}" data-ma="${ma}"><div class="agx-in" style="--agn:${days.length}"><div class="agx-heads"><div class="agx-canto"></div>${heads}</div><div class="agx-corpo"><div class="ag-hours" style="height:${H}px">${hours}${days.includes(t) && nowMin >= mi && nowMin <= ma ? `<div class="ag-now-h" data-mi="${mi}" style="top:${y(nowMin)}px">${min2hm(nowMin)}</div>` : ''}</div>${cols}</div></div></div>`;
  },
  // a linha de agora não risca o texto do cartão, e a hora cheia da régua some quando encosta na hora atual
  linhaAgora(m = this.minAgora()) {
    if (!$('#agWrap .ag-now')) return; $$('#agWrap .ag-hours [data-m]').forEach(h => h.classList.toggle('some', Math.abs(h.dataset.m - m) * this.PPM < 18));
    $$('#agWrap .ag-col .ev').forEach(e => { const y = (m - e.dataset.s) * this.PPM - 1, on = !!e.closest('.today') && y > 0 && y < e.offsetHeight; const f = e.lastElementChild; e.classList.toggle('agora', on); e.classList.toggle('fio', on && y > f.offsetTop + f.offsetHeight + 1); if (on) e.style.setProperty('--ag', y + 'px'); });
  },
  click(e, d, mi, slot) { const r = e.currentTarget.getBoundingClientRect(); const m = mi + Math.floor((e.clientY - r.top) / this.PPM / slot) * slot; App.newAppt({ data: d, hora: min2hm(Math.max(0, Math.min(1425, m))) }); },
  // o paciente confirmou o horário antigo: com outro dia ou hora, precisa confirmar de novo (menos quem já chegou)
  reconfirma: (a, n) => !a.bloqueio && a.status === 'Confirmado' && (a.data !== n.data || a.hora !== n.hora) && !(a.chegouEm && a.data === n.data),
  remarcou: (a, re) => `${a.bloqueio ? 'Bloqueio' : pacNome(a.pacienteId).split(' ')[0]}: ${DIAS_C[parseISO(a.data).getDay()]} ${fmtDate(a.data).slice(0, 5)} às ${a.hora}${re ? ', falta confirmar' : ''}`,
  async mover(id, data, hora) {
    const a = DB.get('appointments', id); if (!a || (a.data === data && a.hora === hora)) return false;
    if (this.fora(a) && this.passou(data, hora)) { UI.toast('Escolha um horário que ainda não passou', 'err'); return false; }
    const av = [this.avisoHorario({ id, data, hora, duracao: this.dur(a) }), this.foraExpediente({ data, hora, duracao: this.dur(a) }), data + hora < todayISO() + min2hm(this.minAgora()) ? 'Esse horário já passou' : ''].filter(Boolean);
    if (av.length && !(await UI.confirm(`${av.map(x => esc(x) + '.').join('<br>')}<br><br>Mover para <b>${fmtDiaSemana(data)}, ${hora}</b> mesmo assim?`, { ok: 'Mover assim mesmo', title: 'Atenção ao horário' }))) return false;
    if (this.fora(a)) { const n = DB.put('appointments', { ...this.copiaDe(a), data, hora }); refresh(); this.avisaRemarca(n, a); return true; }
    const c = { data, hora }; if (a.data !== data && a.chegouEm) c.chegouEm = undefined; if (this.reconfirma(a, c)) c.status = 'Agendado';
    this.mudar(id, c, this.remarcou({ ...a, ...c }, c.status), a.bloqueio ? [] : [{ l: 'Avisar', ic: 'wa', fn: () => App.waAppt(id, 'remarcacao') }]);
    return true;
  },

  month() {
    const d = parseISO(state.agDate); const first = new Date(d.getFullYear(), d.getMonth(), 1); const st = S().agenda.semanaInicio ?? 1;
    const start = addDays(iso(first), -((first.getDay() - st + 7) % 7)); const t = todayISO();
    let html = '<div class="month agx-mes">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="mh">${DIAS_C[(st + i) % 7]}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const day = addDays(start, i); const dd = parseISO(day); if (i === 35 && dd.getMonth() !== d.getMonth()) break;
      const todos = this.of(day).filter(a => a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora)), int = todos.find(a => a.diaInteiro), evs = todos.filter(a => !a.diaInteiro), np = evs.filter(a => !a.bloqueio).length;
      html += `<div class="md ${dd.getMonth() !== d.getMonth() ? 'out' : ''} ${day === t ? 'today' : ''} ${int ? 'bloq' : ''}" role="button" tabindex="0" aria-label="${esc([fmtDiaSemana(day), this.feriado(day), int ? int.obs || 'Bloqueado' : '', np ? np + (np > 1 ? ' agendamentos' : ' agendamento') : 'sem agendamentos'].filter(Boolean).join(', '))}" onclick="state.agDate='${day}';Agenda.ver('dia')"><span class="n">${dd.getDate()}</span>${np ? `<span class="agx-qt">${np}</span>` : ''}${this.feriado(day) ? `<span class="agx-fm" title="${this.feriado(day)}"><span class="g">${this.feriado(day).replace(/ \(.*/, '')}</span><span class="p">${/facult/.test(this.feriado(day)) ? 'Facult.' : 'Feriado'}</span></span>` : ''}${int ? `<div class="e st-Bloqueio">${esc(int.obs || 'Bloqueado')}</div>` : ''}${evs.slice(0, 3).map(a => `<div class="e ${this.cls(a)}">${a.hora} ${esc((a.bloqueio ? a.obs || 'Bloqueado' : pac(a.pacienteId)?.nome || '').split(' ')[0])}</div>`).join('')}${evs.length > 3 ? `<div class="tiny muted agx-mais">+${evs.length - 3}</div>` : ''}<div class="agx-pts">${evs.slice(0, 8).map(a => `<i class="${this.cls(a)}"></i>`).join('')}</div></div>`;
    }
    return html + '</div>';
  },
  list() {
    const d = state.agDate, fim = addDays(d, 30), f = state.agLista || 'todos';
    const base = DB.all('appointments').filter(a => a.data >= d && a.data <= fim).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
    const ags = base.filter(a => f === 'todos' ? true : f === 'confirmar' ? !a.bloqueio && a.status === 'Agendado' && !a.chegouEm : f === 'fora' ? ['Faltou', 'Cancelado'].includes(a.status) : a.bloqueio);
    const filtros = `<div class="seg agx-seg mb">${[['todos', 'Todos'], ['confirmar', 'A confirmar'], ['fora', 'Faltas'], ['bloq', 'Bloqueios']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="state.agLista='${k}';refresh()">${l}</button>`).join('')}</div>`;
    if (!ags.length) return filtros + (f === 'todos' ? Op.vazio('calendar', 'Agenda livre', 'Nenhum agendamento nos 30 dias a partir desta data.', '+Agendar', `App.newAppt({data:'${d}'})`) : Op.vazio('calendar', { confirmar: 'Tudo confirmado', fora: 'Nenhuma falta', bloq: 'Nenhum bloqueio' }[f], 'Nada nos 30 dias a partir desta data.', 'Ver todos', "state.agLista='todos';refresh()"));
    let cur = '', html = filtros + '<div class="card">';
    ags.forEach(a => { if (a.data !== cur) { cur = a.data; html += `<div class="ag-day-title">${fmtDiaSemana(a.data)}${this.feriado(a.data) ? ` · ${this.feriado(a.data)}` : ''}</div>`; } const p = pac(a.pacienteId); html += `<div class="ag-item agx-li ${this.cls(a)}" tabindex="-1" onclick="App.editAppt('${a.id}')"><span class="h">${a.diaInteiro ? 'Dia todo' : a.hora}</span><div class="grow" role="button" tabindex="0" onclick="event.stopPropagation();App.editAppt('${a.id}')"><div class="bold">${a.bloqueio ? icon('lock', 14) + ' ' : ''}${esc(a.bloqueio ? (a.obs || 'Bloqueado') : p?.nome || '—')}</div><div class="small">${a.bloqueio ? '' : esc(procNames(a.procedimentos) || 'Consulta') + ' · '}${a.diaInteiro ? '' : this.durTxt(this.dur(a))}</div></div>${a.bloqueio ? '' : `<div class="agx-lb">${this.pill(a)}${this.botoes(a)}</div>`}</div>`; });
    return html + '</div>';
  },

  /* ---------- procurar horário ---------- */
  procurar(pre = {}) {
    const m = UI.modal({ title: 'Achar horário livre', body: `<div class="form">${F.select('Procedimento', 'pr', procOptions(), pre.pr || '', { col: 'c8', empty: 'Qualquer' })}${F.input('Duração (min)', 'dur', pre.dur || S().agenda.duracao, { type: 'number', col: 'c4', attrs: 'min="5" step="5" inputmode="numeric"' })}
      ${F.input('A partir de', 'de', pre.de || todayISO(), { type: 'date', col: 'c6' })}${F.select('Período', 'periodo', AG_PERIODOS, pre.periodo || '', { col: 'c6' })}
      <div class="fld"><span>Só nestes dias (opcional)</span>${F.chips('dias', S().agenda.dias.map(i => [String(i), DIAS_C[i]]), [])}</div></div><div data-res class="mt"></div>` });
    const res = $('[data-res]', m), upd = () => { const f = F.read($('.form', m)), l = this.livres({ de: f.de || todayISO(), dur: f.dur, periodo: f.periodo, dias: f.dias, max: 24, ...(f.periodo ? { porDia: 8 } : { espalha: true }) }); res.innerHTML = l.length ? this.vagasHTML(l) : `<div class="alert warn">${icon('clock')}<div>Nenhum horário de ${esc(String(f.dur || 30))} min nos próximos 6 meses com essas opções.</div></div>`; };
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
    document.body.appendChild(b); setTimeout(() => b.remove(), ms); setTimeout(() => { if ($('#modals .overlay')) b.remove(); }, Math.min(ms, 4500)); return b; // com janela aberta, sai antes: ali ele fica sobre o título
  },
  // relógio: linha do agora, tempos de espera e virada do dia com o app aberto
  _hoje: todayISO(),
  tick() {
    const t = todayISO();
    if (t !== this._hoje) { if (state.agDate === this._hoje) state.agDate = t; this._hoje = t; this._virou = true; }
    if (this._virou && S() && $('#main') && !$('#modals .overlay') && !AgArraste.d && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { this._virou = false; refresh(); return; }
    $$('[data-agdesde]').forEach(e => e.textContent = this.durTxt(this.desde(e.dataset.agdesde)));
    const m = this.minAgora(); $$('.ag-now,.ag-now-h').forEach(n => { n.style.top = (m - n.dataset.mi) * this.PPM + 'px'; if (n.matches('.ag-now-h')) n.textContent = min2hm(m); }); this.linhaAgora(m);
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
    if (!a || ['Atendido', 'Em atendimento'].includes(a.status)) { this.d = null; if (a) UI.toast(`Horário “${a.status.toLowerCase()}” não pode ser arrastado`, 'err'); this.ultimo = Date.now(); return; }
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
  // horário que já começou: vale o que resta dele, e nada depois do fim
  oferecer(a) {
    if (a.bloqueio) return; let hora = a.hora; const n = Agenda.minAgora();
    if (a.data === todayISO() && hm2min(hora) <= n) { if (hm2min(hora) + Agenda.dur(a) <= n) return; hora = min2hm(Math.ceil((n + 1) / 5) * 5); }
    if (this.sugestoes({ data: a.data, hora }).length) this.vaga(a.data, hora);
  },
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
    const m = UI.modal({ title: id ? 'Lista de espera' : 'Incluir na lista de espera', size: 'lg', body: `<div class="form">${patientSelect('pacienteId', w.pacienteId)}<div class="fld"><span>Procedimentos</span>${AgProc.html(w.procedimentos)}</div>
      <div class="fld"><span>Dias que prefere (vazio = qualquer dia)</span>${F.chips('dias', S().agenda.dias.map(i => [String(i), DIAS[i]]), (w.dias || []).map(String))}</div>
      ${F.select('Período', 'periodo', AG_PERIODOS, w.periodo || '', { col: 'c4' })}${F.input('Duração (min)', 'duracao', w.duracao || '', { type: 'number', col: 'c4', ph: 'pelo procedimento', attrs: 'min="5" step="5"' })}${F.select('Prioridade', 'prioridade', [['normal', 'Normal'], ['alta', 'Alta']], w.prioridade || 'normal', { col: 'c4' })}
      ${F.textarea('Observação', 'obs', w.obs, { rows: 2, ph: 'Ex.: avisar com um dia de antecedência' })}</div>`,
      left: id ? [{ icon: 'trash', label: 'Retirar', cls: 'ghost', onClick: () => { DB.put('waitlist', { ...w, status: 'removido' }); refresh(); Agenda.barra('Retirado da lista de espera', [{ l: 'Desfazer', fn: () => { DB.put('waitlist', w); refresh(); } }]); } }] : [],
      onOpen: AgProc.ligar, actions: [{ label: 'Salvar', cls: 'primary', onClick: () => { const f = F.read(m); if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return false; } DB.put('waitlist', { ...w, ...f, dias: (f.dias || []).map(Number), procedimentos: f.procedimentos || [] }); refresh(); UI.toast('Lista de espera atualizada'); } }] });
  },
};

/* ---------- escolher procedimentos: busca, avaliação em destaque e mais usados primeiro ---------- */
const AgProc = {
  AVAL: /consulta|avalia/,
  // como as pessoas costumam chamar cada procedimento: entra na busca junto com o nome do cadastro
  APELIDOS: [[/toxina|botulin/, 'botox dysport rugas'], [/profilaxia/, 'limpeza dos dentes tartaro'], [/raspagem/, 'limpeza tartaro gengiva'], [/endodont|canal/, 'canal endodontia'], [/clarea/, 'clareamento branqueamento clarear'], [/labial|labio/, 'preenchimento labial labios boca'], [/hialuronic|preenchimento/, 'preenchimento'], [/rinomodela/, 'nariz preenchimento'], [/mandibula|mento\b/, 'queixo contorno'], [/restaura/, 'obturacao carie'], [/extracao|exodont/, 'arrancar tirar dente exodontia'], [/ortodont/, 'aparelho'], [/avalia/, 'primeira consulta'], [/retorno|revis/, 'retorno revisao']],
  busca(p) { const n = norm(p.nome + ' ' + (p.categoria || '')); return [n, ...this.APELIDOS.filter(([re]) => re.test(norm(p.nome))).map(x => x[1])].join(' '); },
  // os seis mais agendados nos últimos 12 meses
  usados() { const de = addDays(todayISO(), -365), n = {}; DB.all('appointments').forEach(a => { if (a.data >= de && a.status !== 'Cancelado') (a.procedimentos || []).forEach(i => n[i] = (n[i] || 0) + 1); }); return Object.keys(n).sort((a, b) => n[b] - n[a]); },
  html(sel) {
    sel = sel || []; const ps = DB.all('procedures').filter(p => p.ativo !== false || sel.includes(p.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), g = [], tem = new Set();
    const add = (t, l, c = '') => { l = l.filter(p => !tem.has(p.id)); l.forEach(p => tem.add(p.id)); if (l.length) g.push([t, l, c]); };
    add('Avaliação', ps.filter(p => this.AVAL.test(norm(p.nome))), 'aval'); const us = this.usados(); if (ps.length > 12) add('Mais usados', [...new Set(us.map(proc))].filter(p => p && ps.includes(p) && !tem.has(p.id)).slice(0, 6));
    [...new Set(ps.map(p => p.categoria || 'Outros'))].sort((a, b) => (a === 'Outros') - (b === 'Outros') || a.localeCompare(b, 'pt-BR')).forEach(c => add(c, ps.filter(p => (p.categoria || 'Outros') === c)));
    const linha = (p, c) => `<label class="chk ${c}" data-t="${esc(this.busca(p))}"><input type="checkbox" name="procedimentos[]" value="${esc(p.id)}" data-nome="${esc(p.nome)}" data-preco="${+p.preco || 0}" data-dur="${+p.duracao || 0}" ${sel.includes(p.id) ? 'checked' : ''}><span class="grow">${esc(p.nome)}${p.ativo === false ? ' <small class="muted">(fora de uso)</small>' : ''}</span><span class="muted small">${brl(p.preco)}</span></label>`;
    const sumidos = sel.filter(i => !DB.get('procedures', i)).map(i => { const p = proc(i); return `<label class="chk"><input type="checkbox" name="procedimentos[]" value="${esc(i)}" data-nome="${esc(p?.nome || 'Procedimento excluído')}" data-preco="${+p?.preco || 0}" data-dur="${+p?.duracao || 0}" checked><span class="grow muted">${p ? esc(p.nome) + ' (fora do cadastro)' : 'Procedimento excluído do cadastro'}</span></label>`; }).join('');
    return `<div class="agx-proc"><div class="agx-esc" data-esc></div><input type="search" data-skip data-bproc placeholder="Buscar procedimento" aria-label="Buscar procedimento" autocomplete="off" enterkeyhint="done"><div class="checklist">${sumidos}${g.map(([t, l, c]) => `<div class="grp">${esc(t)}</div>${l.map(p => linha(p, c)).join('')}`).join('') || '<div class="muted small" style="padding:10px 0">Cadastre procedimentos em Procedimentos.</div>'}<div class="muted small agx-nada" hidden>Nenhum procedimento com esse nome.</div></div></div>`;
  },
  ligar(m) {
    const cx = $('.agx-proc', m); if (!cx) return; const q = $('[data-bproc]', cx), lista = $('.checklist', cx), esc_ = $('[data-esc]', cx);
    const filtra = () => {
      const t = norm(q.value).trim().split(/\s+/).filter(Boolean); let g = null, n = 0;
      [...lista.children].forEach(x => { if (x.matches('.grp')) { g = x; g.hidden = true; return; } if (!x.matches('.chk')) return; x.hidden = !t.every(w => (x.dataset.t || '').includes(w)); if (!x.hidden) { n++; if (g) g.hidden = false; } });
      $('.agx-nada', lista)?.toggleAttribute('hidden', !!n || !t.length);
    };
    const pinta = () => { esc_.innerHTML = $$('input:checked', lista).map(i => `<button type="button" data-tira="${esc(i.value)}" aria-label="Retirar ${esc(i.dataset.nome)}">${esc(i.dataset.nome)}${icon('x', 15)}</button>`).join(''); };
    q.addEventListener('input', filtra);
    q.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); const c = q.value.trim() && $$('.chk', lista).find(x => !x.hidden && !$('input', x).checked); if (c) $('input', c).click(); });
    lista.addEventListener('change', () => { pinta(); if (q.value) { q.value = ''; filtra(); lista.scrollTop = 0; } });
    esc_.addEventListener('click', e => { const b = e.target.closest('[data-tira]'), i = b && $$('input:checked', lista).find(x => x.value === b.dataset.tira); if (i) i.click(); });
    m.addEventListener('rasc', pinta); pinta();
  },
};

/* ---------- rascunho dos formulários (agendamento, finalizar e cadastro) ----------
   Guarda só o que a pessoa mudou em relação ao que a janela trouxe, para não ressuscitar valor antigo. */
const RascF = {
  campos: m => $$('[name]', m).filter(i => !i.closest('[data-skip]')),
  foto(m) { const o = {}; this.campos(m).forEach(i => { const n = i.name; if (n.endsWith('[]')) { o[n] = o[n] || []; if (i.checked) o[n].push(i.value); } else if (i.type === 'checkbox') o[n] = i.checked; else if (i.type === 'radio') { if (i.checked) o[n] = i.value; else o[n] ??= ''; } else o[n] = i.value; }); return o; },
  por(m, d) {
    this.campos(m).forEach(i => {
      if (!(i.name in d)) return; const v = d[i.name];
      if (i.name.endsWith('[]')) i.checked = Array.isArray(v) && v.includes(i.value); else if (i.type === 'checkbox') i.checked = !!v; else if (i.type === 'radio') i.checked = i.value === v; else i.value = v;
      const s = i.closest('details'); if (s && v) s.open = true;
    });
  },
  // extra: o que não é campo comum (linhas de produto, vínculo escolhido). voltar: refaz esse extra na tela.
  ligar(m, tipo, id, { extra, voltar, recomecar, aplicar = true, manter = false, quem } = {}) {
    const base = this.foto(m), x0 = JSON.stringify(extra?.() ?? null); let fim = false, sobra = {}; const d0 = Rasc.ler(tipo, id);
    const grava = () => {
      if (fim) return; const f = this.foto(m), d = { ...sobra }; Object.keys(f).forEach(k => { if (JSON.stringify(f[k]) !== JSON.stringify(base[k])) d[k] = f[k]; });
      const x = extra?.() ?? null; if (JSON.stringify(x) !== x0) d._x = x; if (Object.keys(d).length) Rasc.guardar(tipo, id, d); else Rasc.apagar(tipo, id);
    };
    const db = debounce(grava, 350), sai = () => { if (m._mexeu) grava(); }, mexe = e => { if (e.target.type === 'search') return; m._mexeu = true; db(); };
    m.addEventListener('input', mexe); m.addEventListener('change', mexe); addEventListener('pagehide', sai); document.addEventListener('visibilitychange', sai);
    // acaba(true): salvou ou desistiu. Só fica o que esta pessoa nem chegou a ver (parte clínica, para a recepção)
    const acaba = apaga => { if (fim) return; if (!apaga) sai(); fim = true; removeEventListener('pagehide', sai); document.removeEventListener('visibilitychange', sai); if (apaga) Object.keys(sobra).length ? Rasc.guardar(tipo, id, sobra) : Rasc.apagar(tipo, id); };
    m._rasc = { grava, acaba, aplicar: null }; const o = m._onClose; m._onClose = () => { acaba(!manter); o?.(); };
    const volta = () => {
      const nomes = new Set(this.campos(m).map(i => i.name)); Object.keys(d0).forEach(k => { if (k !== '_x' ? !nomes.has(k) : !extra) sobra[k] = d0[k]; });
      if (!Object.keys(d0).some(k => !(k in sobra))) return;
      this.por(m, d0); if (d0._x !== undefined && voltar) voltar(d0._x); m._alterado = true; m._mexeu = true; m.dispatchEvent(new Event('rasc'));
      this.aviso(m, 'Recuperamos o que você havia preenchido e não salvou.', 'Começar do zero', () => { m._onClose = o; acaba(true); UI.close(m); recomecar?.(); });
    };
    if (!d0) return; if (aplicar) return volta();
    const n = quem?.(d0); this.aviso(m, `Há um preenchimento anterior que não foi salvo${n ? `: <b>${esc(n)}</b>` : ''}.`, 'Retomar', b => { b.closest('[data-rasc]').remove(); volta(); });
  },
  aviso(m, txt, rot, fn) { const d = document.createElement('div'); d.className = 'alert info agx-rasc'; d.dataset.rasc = ''; d.innerHTML = `${icon('history')}<div class="grow">${txt}</div><button type="button" class="btn sm">${rot}</button>`; $('button', d).onclick = e => fn(e.currentTarget); $('.modal-b', m).prepend(d); },
};

/* ---------- agendar e editar ---------- */
App.newAppt = (pre = {}) => App.editAppt(null, pre);
App.agRemarcar = id => { const a = DB.get('appointments', id); if (!a) return; const v = Agenda.livres({ dur: a.duracao, max: 1 })[0] || { data: todayISO() }; App.newAppt({ ...Agenda.copiaDe(a), hora: '', ...v, _titulo: 'Remarcar' }); };
App.editAppt = (id, pre = {}) => {
  const orig = id ? DB.get('appointments', id) : null; if (id && !orig) return UI.toast('Agendamento não encontrado', 'err');
  const { _espera: espera, _titulo: tit, ...pr } = pre;
  const a = id ? clone(orig) : { data: state.agDate < todayISO() ? todayISO() : state.agDate, duracao: S().agenda.duracao, status: 'Agendado', procedimentos: [], valor: '', ...pr };
  if (a.bloqueio) return App.newBlock(a);
  if (!a.hora) { const v = Agenda.livres({ de: a.data, dur: a.duracao, max: 1 })[0]; if (v && v.data === a.data) a.hora = v.hora; else if (v && (!pre.data || a.data === todayISO())) { a.data = v.data; a.hora = v.hora; } else a.hora = S().agenda.inicio || '09:00'; }
  a.procedimentos = a.procedimentos || [];
  const clin = Perfil.pode('prontuario'), soma = k => sum(a.procedimentos.map(i => +proc(i)?.[k] || 0));
  const p = pac(a.pacienteId), et = Agenda.etapa(a), feito = id ? agRegistros(id) : null, temReg = !!feito && (feito.recs.length || feito.trs.length);
  const passos = ['Agendado', 'Confirmado', 'Chegou', 'Em atendimento', 'Atendido'], iP = passos.indexOf(et), horas = { Chegou: a.chegouEm, 'Em atendimento': Agenda.ini(a), Atendido: a.fimEm };
  const rem = id && Agenda.fora(a) ? Agenda.remarcado(a) : null, foi = a.status === 'Faltou' ? 'a falta' : 'o cancelamento';
  const fluxo = !id ? '' : `<div class="agx-fluxo">${iP < 0 ? `<div class="btns">${statusPill(a.status)}${rem ? `<button type="button" class="btn sm" onclick="App.agSair(this,()=>App.editAppt('${rem.id}'))">${icon('agRemarcar', 16)} Remarcado para ${fmtDate(rem.data).slice(0, 5)} às ${rem.hora}</button>` : `<button type="button" class="btn sm primary" onclick="App.agSair(this,()=>App.agRemarcar('${id}'))">${icon('agRemarcar', 16)} Remarcar</button>`}<button type="button" class="btn sm" data-passo="Agendado">${icon('refresh', 16)} Voltar para agendado</button></div><p class="small muted" style="margin:8px 0 0">Se você escolher outro dia ou hora, o app cria um horário novo e guarda ${foi} de ${fmtDate(a.data).slice(0, 5)}.</p>` : `<div class="agx-passos">${passos.map((s, i) => `<button type="button" data-passo="${s}" class="${i < iP ? 'ok' : i === iP ? 'on' : ''}" ${et === 'Atendido' || i <= iP ? 'disabled' : ''}><i>${i < iP || et === 'Atendido' ? icon('check', 15, 2.6) : i + 1}</i><span>${s === 'Em atendimento' ? 'Atendendo' : s}</span><small>${horas[s] ? Agenda.hm(horas[s]) : ''}</small></button>`).join('')}</div>`}
    ${Agenda.relogio(a)}${iP >= 0 && iP < 3 ? `<div class="btns">${a.data > todayISO() ? '' : '<button type="button" class="btn sm ghost" data-passo="Faltou">Faltou</button>'}<button type="button" class="btn sm ghost err-t" data-passo="Cancelado">Cancelar horário</button></div>` : ''}</div>`;
  const atalhos = !id || !a.pacienteId ? '' : `<div class="agx-atal">
      ${['Atendido', 'Em atendimento', 'Chegou'].includes(et) ? '' : `<button type="button" class="btn wa" onclick="App.waAppt('${id}','confirmacao')">${icon('wa', 17)}<span>Confirmar<span class="hide-sm"> pelo WhatsApp</span></span></button><button type="button" class="btn" onclick="App.waAppt('${id}','lembrete')">${icon('clock', 17)}<span>Lembrete</span></button>`}
      <a class="btn" href="#/paciente/${a.pacienteId}" onclick="event.preventDefault();App.agSair(this,()=>location.hash=this.getAttribute('href'))">${icon('user', 17)}<span>Ficha<span class="hide-sm"> do paciente</span></span></a>
      ${et !== 'Atendido' ? '' : `<button type="button" class="btn" onclick="App.agSair(this,()=>App.agRetorno('${id}'))">${icon('calendar', 17)}<span>Agendar retorno</span></button>`}</div>`;
  const serie = id && a.serieId ? DB.all('appointments').filter(x => x.serieId === a.serieId && x.id !== id && x.data > a.data && ['Agendado', 'Confirmado'].includes(x.status)) : [];
  // botão principal: só o próximo passo. Finalizar, quando o paciente já está sendo atendido ou o dia passou
  const prox = !!id && !['Faltou', 'Cancelado'].includes(et) && (et === 'Em atendimento' || et === 'Atendido' || a.data < todayISO()) && !(et === 'Atendido' && (feito.recs.length || !clin) && feito.trs.length);
  const m = UI.modal({
    title: id ? 'Agendamento' : tit || 'Novo agendamento', size: 'lg',
    body: `${p ? pacSaude(p) : ''}${fluxo}${atalhos}
    ${et === 'Atendido' && temReg ? `<div class="alert ok">${icon('check')}<div>Atendimento concluído, com ${[feito.recs.length ? 'evolução' : '', feito.trs.length ? `cobrança de ${brl(sum(feito.trs, 'valor'))}` : ''].filter(Boolean).join(' e ')} já registrada. Mudar algo aqui não altera esses registros nem o estoque.</div></div>` : ''}
    <div class="form">
      ${patientSelect('pacienteId', a.pacienteId)}
      ${F.input('Data', 'data', a.data, { type: 'date', col: 'c4' })}${F.input('Horário', 'hora', a.hora, { type: 'time', col: 'c4 agx-meio', attrs: 'step="300"' })}${F.input('Duração (min)', 'duracao', a.duracao, { type: 'number', col: 'c4 agx-meio', attrs: 'step="5" min="5" inputmode="numeric"' })}
      <div class="agx-hor"><div data-aviso></div><button type="button" class="btn sm" data-livres>${icon('agBusca', 17)} Ver horários livres</button><div data-lista data-skip></div></div>
      <div class="fld"><span>Procedimentos</span>${AgProc.html(a.procedimentos)}</div>
      <div class="small warn-t" data-exemplo data-skip hidden></div>${+a.refValor ? `<div class="small warn-t" data-ref-preco>A recepção baixou o preço. Antes: <b>${brl(a.refValor)}</b>${a.refProcs?.length && String(a.refProcs) !== String(a.procedimentos) ? ` (${esc(procNames(a.refProcs))})` : ''}.</div>` : ''}${F.money('Valor previsto (R$)', 'valor', a.valor, { col: 'c4' })}${F.select('Status', 'status', STATUS_AG, a.status, { col: 'c4' })}
      ${id ? '' : F.select('Repetir', 'repetir', [['', 'Não repetir'], ['7', 'Toda semana'], ['14', 'A cada 15 dias'], ['30', 'Todo mês']], '', { col: 'c4' })}
      ${id ? '' : `<div class="c4" data-vz hidden>${F.input('Nº de sessões', 'vezes', 4, { type: 'number', attrs: 'min="2" max="52" inputmode="numeric"' })}</div><div data-sessoes data-skip></div>`}
      ${F.textarea('Observações', 'obs', a.obs, { rows: 2 })}
    </div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost err-t', onClick: async () => {
      const ag = DB.get('appointments', id) || orig, eA = ag.voltouDe || (ag.chegouEm && ['Cancelado', 'Faltou'].includes(ag.status) ? 'Chegou' : Agenda.etapa(ag));
      if (['Chegou', 'Em atendimento', 'Atendido'].includes(eA) && Fin.soDona(`Este horário já passou por <b>${eA}</b>. Excluir é só com a dentista.${eA === 'Chegou' ? ' Se o paciente foi embora, use Cancelar horário.' : ''}`, `Excluir o ${agQuando(ag)} de ${Fin.quem(ag)}, ${brl(agPreco(ag))}?`, ag.pacienteId)) return false;
      if (!(await UI.confirm(`Excluir este agendamento?${temReg ? '<br><br>A evolução e a cobrança já registradas continuam no prontuário e no financeiro.' : ''}`, { danger: true, ok: 'Excluir' }))) return false;
      let l = [orig]; if (serie.length && await UI.confirm(`Excluir também as <b>${serie.length}</b> próximas sessões desta série?`, { ok: 'Excluir todas', danger: true, title: 'Série de sessões' })) l = [orig, ...serie];
      const cp = l.map(clone), rp = Perfil.recepcao(), lgs = []; l.forEach(x => { DB.del('appointments', x.id); if (rp) lgs.push(Fin.registra('Horário excluído', x, agVal(x), `${agQuando(x)}, ${procNames(x.procedimentos) || 'sem procedimento'}`)); }); refresh();
      Agenda.barra(cp.length > 1 ? `${cp.length} agendamentos excluídos` : 'Agendamento excluído', [{ l: 'Desfazer', fn: () => { cp.forEach((x, i) => { DB.put('appointments', x); if (rp) agDesfeito(lgs[i]); }); refresh(); } }]);
      if (Agenda.ocupa(cp[0]) && et !== 'Atendido') Encaixe.oferecer(cp[0]);
    } }] : [],
    actions: [
      ...(prox ? [{ label: 'Salvar', cls: prox ? '' : 'primary', onClick: async mm => { if (!(await save(mm))) return false; } }] : []),
      ...(id && !['Faltou', 'Cancelado'].includes(et) && !(et === 'Atendido' && (feito.recs.length || !clin) && feito.trs.length) ? [{ label: et === 'Atendido' ? 'Completar registro' : 'Finalizar atendimento', cls: prox ? 'primary' : '', icon: 'check', onClick: async mm => { const r = await save(mm, true); if (!r) return false; App.finishAppt(r.id); } }] : []),
      ...(prox ? [] : [{ label: 'Salvar', cls: prox ? '' : 'primary', onClick: async mm => { if (!(await save(mm))) return false; } }]),
    ],
  });
  const fd = n => $(`[name=${n}]`, m), troca = {}; let sujo = false;
  // valor ou duração combinados à parte não são trocados pela soma do cadastro
  const tocou = { dur: !!pre.duracao && !!pre.procedimentos?.length || !!id && +a.duracao !== (soma('duracao') || +S().agenda.duracao), val: a.valor !== '' && a.valor != null && +a.valor !== soma('preco') };
  $('.form', m).addEventListener('input', () => { sujo = true; }); $('.form', m).addEventListener('change', () => { sujo = true; });
  const atual = () => ({ id, data: fd('data').value, hora: fd('hora').value, duracao: +fd('duracao').value || 30 });
  const sessoes = () => {
    const rep = fd('repetir')?.value, n = Math.max(1, Math.min(52, Math.round(+fd('vezes')?.value || 1))), o = atual(); if (!rep || !o.data || !o.hora) return [];
    return Array.from({ length: n }, (_, i) => { const data = i ? (rep === '30' ? addMonths(o.data, i) : addDays(o.data, i * +rep)) : o.data, base = { data, hora: o.hora, duracao: o.duracao }; return { ...base, ...(i && troca[data + o.hora] || {}), chave: data + o.hora }; });
  };
  const aviso = () => {
    const o = atual(), el = $('[data-aviso]', m); if (!o.data || !o.hora) { el.innerHTML = ''; return; }
    const cf = Agenda.avisoHorario(o), fora = Agenda.foraExpediente(o) || (!id && o.data + o.hora < todayISO() + min2hm(Agenda.minAgora()) ? 'Atenção: esse horário já passou' : ''); el.innerHTML = cf ? `<span class="err-t">${icon('alert', 16)} ${esc(cf)}</span>` : fora ? `<span class="warn-t">${icon('alert', 16)} ${esc(fora)}</span>` : `<span class="ok-t">${icon('check', 16)} ${fmtDiaSemana(o.data)}, ${o.hora} às ${Agenda.fim(o)}: livre</span>`; if (Agenda.feriado(o.data)) el.innerHTML += ` <span class="warn-t">${icon('calendar', 16)} ${Agenda.feriado(o.data)}</span>`;
    const bx = $('[data-sessoes]', m); if (!bx) return; const l = sessoes(); $('[data-vz]', m).hidden = !fd('repetir').value;
    const ruins = l.filter(s => Agenda.avisoHorario(s) || Agenda.foraExpediente(s)).length;
    bx.innerHTML = !l.length ? '' : `<div class="agx-ses"><b class="small">${l.length} sessões${ruins ? `, <span class="err-t">${ruins} com aviso</span>` : ', todas em horário livre'}</b>${l.map((s, i) => { const av = Agenda.avisoHorario(s) || Agenda.foraExpediente(s); const sg = av && i ? Agenda.livres({ de: s.data, dur: s.duracao, max: 1, limite: 7 })[0] : null; return `<div class="${av ? 'ruim' : ''}"><span>${i + 1}. ${DIAS_C[parseISO(s.data).getDay()]} ${fmtDate(s.data)} · ${s.hora}${troca[s.chave] && i ? ' <em>(ajustado)</em>' : ''}</span>${av ? `<small>${esc(av)}</small>` : ''}${sg ? `<button type="button" class="btn sm" data-tr="${s.chave}|${sg.data}|${sg.hora}">Usar ${sg.data === s.data ? '' : DIAS_C[parseISO(sg.data).getDay()] + ' ' + fmtDate(sg.data).slice(0, 5) + ' '}${sg.hora}</button>` : ''}</div>`; }).join('')}</div>`;
  };
  m.addEventListener('click', async e => {
    const tr = e.target.closest('[data-tr]'), v = e.target.closest('[data-lista] [data-v]'), ps = e.target.closest('[data-passo]');
    if (tr) { const [k, data, hora] = tr.dataset.tr.split('|'); troca[k] = { data, hora }; fd('hora').dispatchEvent(new Event('change', { bubbles: true })); }
    if (v) { const [data, hora] = v.dataset.v.split('|'); fd('data').value = data; fd('hora').value = hora; $('[data-lista]', m).innerHTML = ''; fd('hora').dispatchEvent(new Event('change', { bubbles: true })); }
    const per = e.target.closest('[data-per]');
    if (per || e.target.closest('[data-livres]')) {
      const bx = $('[data-lista]', m), o = atual(), pe = per?.dataset.per || ''; if (!per && bx.innerHTML) { bx.innerHTML = ''; return; } const l = Agenda.livres({ de: o.data || todayISO(), dur: o.duracao, max: 16, id, periodo: pe, ...(pe ? { porDia: 8 } : { espalha: true }) });
      bx.innerHTML = `<div class="seg agx-seg">${AG_PERIODOS.filter(([k]) => k !== 'noite' || hm2min(S().agenda.fim) > 1080).map(([k, n]) => `<button type="button" data-per="${k}" class="${k === pe ? 'on' : ''}" aria-pressed="${k === pe}">${k ? n : 'Todos'}</button>`).join('')}</div>${l.length ? Agenda.vagasHTML(l) : '<p class="muted small">Nenhum horário livre encontrado nos próximos 6 meses.</p>'}`;
    }
    if (ps) {
      const alvo = ps.dataset.passo, o = atual(); let r = orig;
      if (sujo) { const sai = Agenda.remarca({ ...orig, status: alvo }, o); if (sai) fd('status').value = alvo; r = await save(m, !sai); if (!r) return; if (sai) return UI.close(m); } // faltou e já escolheu outro dia: guarda a falta e remarca
      UI.close(m); Agenda.passo(r.id, alvo);
    }
  });
  ['data', 'hora', 'duracao', 'repetir', 'vezes'].forEach(n => { fd(n)?.addEventListener('input', aviso); fd(n)?.addEventListener('change', aviso); });
  fd('duracao').addEventListener('input', () => tocou.dur = true); fd('valor').addEventListener('input', () => tocou.val = true);
  $$('input[name="procedimentos[]"]', m).forEach(c => c.addEventListener('change', () => {
    const cks = $$('input[name="procedimentos[]"]:checked', m);
    if (!tocou.val) fd('valor').value = cks.length ? dinTxt(sum(cks.map(x => +x.dataset.preco))) : ''; if (!tocou.dur) fd('duracao').value = sum(cks.map(x => +x.dataset.dur)) || S().agenda.duracao; aviso();
  }));
  const exemplo = () => { const d = $('[data-exemplo]', m), h = agExemplo(dinheiro(fd('valor').value) || 0, $$('input[name="procedimentos[]"]:checked', m).map(x => x.value)); d.innerHTML = h; d.hidden = !h; }; ['input', 'change', 'rasc'].forEach(ev => m.addEventListener(ev, exemplo)); exemplo();
  aviso(); AgProc.ligar(m);
  m.addEventListener('rasc', () => { sujo = true; const d = Rasc.ler('agendamento', id) || {}; if ('valor' in d) tocou.val = true; if ('duracao' in d) tocou.dur = true; aviso(); });
  // novo agendamento já com paciente ou horário escolhido: oferece retomar, sem trocar o que veio pronto
  RascF.ligar(m, 'agendamento', id, { extra: () => Object.keys(troca).length ? { ...troca } : null, voltar: x => Object.assign(troca, x || {}), recomecar: () => App.editAppt(id, pre), quem: d => d.pacienteId && pac(d.pacienteId)?.nome, aplicar: !!id || !(pre.pacienteId || pre.hora || espera || pre.procedimentos?.length) });
  async function save(mm, quieto) {
    const f = F.read(mm);
    if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return false; }
    if (!f.data || !f.hora) { UI.toast('Informe data e horário', 'err'); return false; }
    const lista = sessoes(), n = lista.length; delete f.repetir; delete f.vezes;
    const base = id ? clone(DB.get('appointments', id) || a) : a;
    let obj = { ...base, ...f, procedimentos: f.procedimentos || [], duracao: Math.max(5, +f.duracao || 30), valor: f.valor === '' ? 0 : f.valor };
    // horário com falta ou cancelado que muda de dia ou de hora: o antigo fica como está e nasce outro
    const saiu = id ? { ...orig, status: Agenda.fora(orig) ? orig.status : obj.status } : null, rm = !!saiu && Agenda.remarca(saiu, obj); if (rm) obj = Agenda.copiaDe({ ...obj, id });
    if (obj.status === 'Faltou' && obj.data > todayISO() && orig?.status !== 'Faltou') { UI.toast('Só dá para marcar falta no dia do atendimento ou depois', 'err'); return false; }
    const mudouHora = !id || orig.data !== obj.data || orig.hora !== obj.hora || +orig.duracao !== obj.duracao;
    const confs = Agenda.ocupa(obj) && mudouHora ? (n > 1 ? lista : [obj]).map(s => ({ s, av: Agenda.avisoHorario({ id, data: s.data, hora: s.hora, duracao: obj.duracao }) })).filter(x => x.av) : [];
    if (confs.length && !(await UI.confirm(`${confs.map(c => `<b>${fmtDate(c.s.data)} ${c.s.hora}</b>: ${esc(c.av)}`).join('<br>')}<br><br>Agendar mesmo assim?`, { ok: 'Agendar mesmo assim', title: 'Conflito de horário' }))) return false;
    if (id && orig.status === 'Atendido' && obj.status !== 'Atendido' && temReg && !(await UI.confirm('A evolução, a baixa de estoque e a cobrança deste atendimento continuam registradas. Se for preciso, ajuste no prontuário, no estoque e no financeiro.<br><br>Mudar o status mesmo assim?', { ok: 'Mudar status' }))) return false;
    // recepção: "Atendido" só é gravado ao fim da janela Finalizar, com a cobrança conferida
    const finaliza = Perfil.recepcao() && obj.status === 'Atendido' && orig?.status !== 'Atendido'; if (finaliza) obj.status = orig?.status || 'Agendado';
    const re = id && Agenda.reconfirma(orig, obj) && obj.status === 'Confirmado'; if (re) obj.status = 'Agendado';
    if (id && orig.data !== obj.data && obj.status !== 'Atendido') { delete obj.chegouEm; delete obj.inicioEm; delete obj.iniciadoEm; }
    if (obj.status === 'Agendado') { delete obj.chegouEm; delete obj.inicioEm; delete obj.iniciadoEm; }
    if (obj.status === 'Em atendimento' && !Agenda.ini(obj)) obj.inicioEm = new Date().toISOString();
    if (obj.status === 'Cancelado' && orig?.status !== 'Cancelado') obj.canceladoEm = new Date().toISOString();
    if (id || a.remarcadoDe) agRefPreco(id ? base : a, obj); if (id) { const st = rm ? saiu.status : obj.status; if (st !== base.status) { agRegistraSit(base, st); if (!rm && Perfil.recepcao() && ['Em atendimento', 'Atendido'].includes(Agenda.etapa(base)) && !['Em atendimento', 'Atendido'].includes(st)) obj.voltouDe = Agenda.etapa(base); } }
    const novos = [];
    if (n > 1) { const sid = uid(), obs = obj.obs; lista.forEach((s, i) => { const c = clone(obj); delete c.id; Object.assign(c, { data: s.data, hora: s.hora, serieId: sid, sessao: i + 1, sessoes: n, obs: `${obs ? obs + ' · ' : ''}Sessão ${i + 1}/${n}` }); if (i) { c.status = 'Agendado'; delete c.remarcadoDe; } novos.push(DB.put('appointments', c)); }); }
    else novos.push(DB.put('appointments', obj));
    const saved = novos[0]; if (espera) { const w = DB.get('waitlist', espera); if (w) DB.put('waitlist', { ...w, status: 'agendado', agendamentoId: saved.id }); }
    if (rm && !Agenda.fora(orig)) Agenda.gravar(id, { status: saiu.status, ...(saiu.status === 'Cancelado' ? { canceladoEm: new Date().toISOString() } : {}) });
    refresh(); if (quieto) return saved;
    if (rm || !id && n < 2 && saved.remarcadoDe) { const o = clone(orig || null); Agenda.avisaRemarca(saved, rm ? saiu : DB.get('appointments', saved.remarcadoDe), rm && !Agenda.fora(orig) ? () => DB.put('appointments', o) : null); return saved; }
    if (id && (orig.data !== saved.data || orig.hora !== saved.hora) && Agenda.ocupa(saved) && saved.status !== 'Atendido') { const o = clone(orig); Agenda.barra(Agenda.remarcou(saved, re), [{ l: 'Avisar', ic: 'wa', fn: () => App.waAppt(id, 'remarcacao') }, { l: 'Desfazer', fn: () => { DB.put('appointments', o); refresh(); UI.toast('Desfeito'); } }]); }
    else if (id) UI.toast('Agendamento atualizado');
    else Agenda.barra(n > 1 ? `${n} sessões agendadas` : `Agendado: ${DIAS_C[parseISO(saved.data).getDay()]} ${fmtDate(saved.data).slice(0, 5)} às ${saved.hora}`, [{ l: 'Enviar', ic: 'wa', fn: () => App.waAppt(saved.id, 'confirmacao') }, { l: 'Desfazer', fn: () => { novos.forEach(x => DB.del('appointments', x.id)); if (espera) { const w = DB.get('waitlist', espera); if (w) DB.put('waitlist', { ...w, status: 'aguardando', agendamentoId: '' }); } refresh(); } }]);
    if (id && Agenda.fora(saved) && !Agenda.fora(orig)) Encaixe.oferecer(orig);
    if (finaliza || (saved.status === 'Atendido' && orig?.status !== 'Atendido' && !temReg)) App.finishAppt(saved.id);
    return saved;
  }
};
// sai da janela para outro lugar: pergunta antes se há algo sem salvar
App.agSair = async (b, fn) => { const m = b.closest('.modal'); await UI.tryClose(m); if (!m.isConnected) fn(); };
App.startAppt = id => {
  const a = DB.get('appointments', id); if (!a) return;
  location.hash = '#/paciente/' + a.pacienteId; if (a.status !== 'Em atendimento') Agenda.passo(id, 'Em atendimento');
};
App.waAppt = (id, tipo) => { const a = DB.get('appointments', id); const p = pac(a.pacienteId); openWA(p?.celular, fillTpl(S().msgs[tipo] ?? AG_MSG[tipo], msgVars(p, { data: fmtDiaSemana(a.data), hora: a.hora, procedimento: procNames(a.procedimentos) || 'consulta' }))); };

/* ---------- bloqueios: horário, dia inteiro, férias e pausa fixa ---------- */
App.newBlock = (a = null) => {
  const c = S().agenda, id = a?.id; a = a || { data: state.agDate, hora: '12:00', duracao: 60, bloqueio: true, status: 'Agendado', obs: '' }; let tipo = a.diaInteiro ? 'dia' : 'hora';
  const irmaos = id && a.serieId ? DB.all('appointments').filter(x => x.serieId === a.serieId && x.bloqueio) : [];
  const m = UI.modal({ title: id ? 'Bloqueio' : 'Bloquear agenda', body: `<div class="seg agx-seg mb">${[['hora', 'Horário'], ['dia', 'Dia inteiro ou férias'], ...(id ? [] : [['pausa', 'Pausa fixa']])].map(([k, l]) => `<button type="button" data-t="${k}">${l}</button>`).join('')}</div>
    <div class="form"><div data-se="hora dia" style="display:contents">${F.input('Motivo', 'obs', a.obs, { col: 'c12', ph: 'Curso, férias, compromisso...' })}${F.input('Data', 'data', a.data, { type: 'date', col: 'c6' })}</div>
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
    if (pcs.length && !(await UI.confirm(`Já há ${pacPl(pcs.length, 'paciente', 'pacientes')} nesse período:<br>${pcs.slice(0, 6).map(x => `<b>${fmtDate(x.data).slice(0, 5)} ${x.hora}</b> ${esc(pacNome(x.pacienteId))}`).join('<br>')}${pcs.length > 6 ? '<br>e outros' : ''}<br><br>Os horários deles não serão apagados. Bloquear mesmo assim?`, { ok: 'Bloquear', title: 'Pacientes agendados' }))) return false;
    const g = novos.map(b => DB.put('appointments', { ...b, bloqueio: true })); refresh();
    if (id) UI.toast('Bloqueio atualizado'); else Agenda.barra(g.length > 1 ? `${g.length} dias bloqueados` : 'Horário bloqueado', [{ l: 'Desfazer', fn: () => { g.forEach(x => DB.del('appointments', x.id)); refresh(); } }]);
  }
};

/* ---------- finalizar atendimento ---------- */
// o que já foi gravado para este agendamento (evita receita e baixa de estoque em dobro)
const agRegistros = id => ({ recs: DB.all('records').filter(r => r.agendamentoId === id && !r.anulado), trs: DB.all('transactions').filter(x => (x.agendamentoId === id || x.usos?.[id]) && x.tipo === 'receita') });
// quanto destes lançamentos é deste atendimento: um pagamento pode ter sido repartido entre dois (usos)
const agLanc = (trs, id) => { const rep = new Set(trs.filter(x => x.usos).flatMap(x => [x.id, x.grupo]).filter(Boolean)); return finR(sum(trs.map(x => x.usos ? +x.usos[id] || 0 : rep.has(x.grupo) || rep.has(x.saldoDe) ? 0 : +x.valor || 0))); };
// procedimentos ainda com o preço de exemplo do app, só enquanto o valor for o da tabela. listas: conjuntos que podem ter formado o valor
const agExemplo = (valor, ...listas) => { const l = listas.find(l => l.some(procPrecoExemplo) && Math.abs(sum(l.map(i => +proc(i)?.preco || 0)) - valor) < .005), n = l ? [...new Set(l.filter(i => procPrecoExemplo(i)))] : []; return n.length ? `${esc(procNames(n))}: ${n.length > 1 ? 'preços' : 'preço'} de exemplo do app. Confira o valor.` : ''; };
// código da cobrança: fixo por atendimento, para dois aparelhos finalizando o mesmo horário não cobrarem duas vezes. Outra cobrança de verdade usa o próximo número livre
const agCodigo = id => { const b = 'ag-' + id, l = DB.all('transactions').filter(x => x.id.startsWith(b + '-')).map(x => x.id.slice(b.length + 1)); let n = 1; while (l.some(s => n === 1 ? /^\d+$/.test(s) : s.startsWith(`c${n}-`))) n++; return n === 1 ? b : `${b}-c${n}`; };
// itens de orçamento aprovado e já lançado no financeiro que cobrem os procedimentos deste atendimento
const agCoberto = a => {
  const pr = a.procedimentos || [], ags = DB.all('appointments').filter(x => x.pacienteId === a.pacienteId && x.id !== a.id && x.status === 'Atendido');
  for (const b of DB.all('budgets')) {
    if (b.pacienteId !== a.pacienteId || !['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status) || !Orc.parcelas(b.id).some(x => x.tipo === 'receita') && !Orc.credito(b.id)) continue;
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
// o que já saiu do estoque para o paciente no mesmo dia, por qualquer tela (Pront.saiuNoDia é o critério do app todo).
// conta: impede propor e pede confirmação para baixar de novo. Luva e afins gastos em outro horário do mesmo dia não contam
const agBaixado = a => {
  const outros = new Set(DB.all('appointments').filter(x => x.pacienteId === a.pacienteId && x.data === a.data && x.id !== a.id).flatMap(x => [x.id, ...agRegistros(x.id).recs.map(r => r.id)]));
  return Pront.saiuNoDia(a.pacienteId, a.data).map(x => ({ ...x, conta: !outros.has(x.ref) || agInjetavel(DB.get('products', x.produtoId)) }));
};
// produtos que ainda não saíram do estoque, já preenchidos: os do mapa facial do dia (com o lote) e os materiais do cadastro do procedimento.
// Quantidade: o que foi marcado no mapa vale mais que o padrão do cadastro. Em branco: o mapa conta em U ou ml, e não dá para saber quanto isso é na unidade do estoque
const agPropostos = (a, ja) => {
  if (a.status === 'Atendido' && (ja.recs.length || a.fimEm && !a.evolPendente)) return [];
  const saiu = new Set(agBaixado(a).filter(x => x.conta).map(x => x.produtoId)), mat = {}, map = {}, tot = {}, out = [];
  (a.procedimentos || []).forEach(i => (proc(i)?.materiais || []).forEach(x => { if (+x.qtd > 0 && DB.get('products', x.produtoId)?.ativo !== false && DB.get('products', x.produtoId)) mat[x.produtoId] = +((mat[x.produtoId] || 0) + +x.qtd).toFixed(3); }));
  DB.all('facemaps').filter(f => f.pacienteId === a.pacienteId && f.data === a.data && !f.anulado).flatMap(cePts).filter(x => x.prod || x.prodId).forEach(x => {
    const p = (x.prodId && DB.get('products', x.prodId)) || DB.all('products').find(q => norm(q.nome) === norm(x.prod)), lote = String(x.lote || '').trim(); if (!p || saiu.has(p.id)) return;
    const k = p.id + '|' + lote.toLowerCase(), g = map[k] = map[k] || { p, lote, u: 0, un: x.un }; g.u += num(x.u) || 0; tot[p.id] = (tot[p.id] || 0) + (num(x.u) || 0);
  });
  // U: vale o que foi aplicado. Seringa e afins não passam de um paciente a outro: se o cadastro diz mais do que o mapa, o resto foi descartado
  const conv = g => !g.u ? 0 : norm(g.un) === norm(g.p.unidade) ? g.u : Face.rende(g.p, g.un) ? g.u / Face.rende(g.p, g.un) : 0, soma = {}; Object.values(map).forEach(g => { soma[g.p.id] = (soma[g.p.id] || 0) + conv(g); });
  Object.values(map).forEach(g => { const c = conv(g), m = mat[g.p.id], so = soma[g.p.id]; out.push({ produtoId: g.p.id, lote: g.lote, qtd: c ? +(c * (g.un !== 'U' && m > so ? m / so : 1)).toFixed(3) : m ? +(m * (tot[g.p.id] ? g.u / tot[g.p.id] : 1)).toFixed(2) : '' }); });
  out.doMapa = out.length > 0;
  // material do cadastro que bate com a alergia anotada não entra sozinho
  const pp = pac(a.pacienteId), al = i => Docs.alergiaMaterial(pp, DB.get('products', i).nome), ms = Object.entries(mat).filter(([i]) => !(i in tot) && !saiu.has(i)); out.alergia = ms.filter(([i]) => al(i)).map(([i]) => DB.get('products', i).nome);
  ms.filter(([i]) => !al(i)).forEach(([i, qtd]) => out.push({ produtoId: i, qtd }));
  // injetável com mais de um lote em estoque: o app não adivinha qual foi aplicado
  out.forEach(x => { const p = DB.get('products', x.produtoId); if (!x.lote && agInjetavel(p) && (p.lotes || []).filter(l => l.qtd > 0).length > 1) x.semLote = true; });
  return out;
};
/* ----- produtos do mapa facial do dia em “Produtos usados” ----- */
const agNl = v => String(v || '').trim().toLowerCase();
// por mapa e produto do cadastro: quanto foi aplicado e com que lotes. r: evolução que já pode ter o mapa
const agMapaProds = (a, r) => Pront.mapasDoDia(a.pacienteId, a.data, r?.id).flatMap(f => {
  const g = {}; cePts(f).forEach(x => { const p = Face.prodDe(x); if (!p || !(num(x.u) > 0)) return; const z = g[p.id + x.un] = g[p.id + x.un] || { f, p, un: x.un, u: 0, lotes: [] }; z.u = +(z.u + num(x.u)).toFixed(3); const l = String(x.lote || '').trim(); if (l && !z.lotes.some(y => agNl(y) === agNl(l))) z.lotes.push(l); }); return Object.values(g);
});
const agCasaMapa = (z, x) => z.p.id === x.produtoId && (!z.lotes.length || !agNl(x.lote) || z.lotes.some(l => agNl(l) === agNl(x.lote)));
// o que não fecha entre o mapa e a lista. fora: aplicado e fora da lista; outro: a lista diz um lote e o mapa diz outro
const agMapaDif = (a, linhas, r) => {
  const l = agMapaProds(a, r), saiu = new Set(agBaixado(a).map(x => x.produtoId)), fora = [], outro = [];
  l.forEach(z => { const xs = linhas.filter(x => x.produtoId === z.p.id); if (!xs.length) { if (!saiu.has(z.p.id) && !(r?.produtos || []).some(y => y.doMapa === z.f.id)) fora.push(z); } else if (!xs.some(x => l.some(y => agCasaMapa(y, x)))) outro.push({ ...z, x: xs[0] }); }); return { fora, outro };
};
// o que precisa estar registrado e ainda não está. Só lembra, nunca impede. Anamnese e termo valem para qualquer procedimento; mapa, produto e lote, para os injetáveis
const AG_INJ = /toxina|botul|botox|preench|hialuron|bioestim|skinbooster|rinomodela|\bpdo\b|\bfios?\b(?! dental)/, AG_INJ_CAT = CAT_PROD.slice(0, 4);
const agInjetavel = p => !!p && (AG_INJ_CAT.includes(p.categoria) || AG_INJ.test(norm(p.nome)));
const agFalta = (a, p, linhas, semInter, semDente) => {
  const nomes = (a.procedimentos || []).map(i => proc(i)?.nome || ''), pts = DB.all('facemaps').filter(f => f.pacienteId === a.pacienteId && f.data === a.data && !f.anulado).flatMap(cePts), inj = nomes.some(n => AG_INJ.test(norm(n))) || pts.some(x => x.prod || x.prodId), out = []; if (!p) return out;
  if (!p.anamnese?.data) out.push(['anam', 'Anamnese não preenchida', 'Preencher']); else if (Anam.vencida(p)) out.push(['anam', `Anamnese antiga, de ${fmtDate(p.anamnese.data)}`, 'Atualizar']); else { const n = Anam.semResp(p); if (n) out.push(['anam', `Anamnese com ${Op.pl(n, 'pergunta', 'perguntas')} sem resposta`, 'Completar']); }
  if (semDente) out.push(['dente', 'Dente não informado: sem ele, o odontograma não é atualizado', 'Informar']);
  const docs = DB.all('documents').filter(d => d.pacienteId === p.id && !d.anulado && d.data >= addDays(a.data, -90)), ts = [...new Set([...nomes.map(n => n && S().docs.find(t => t.assina && Docs.casa(t, n))), ...Docs.doMapa(pts)].filter(Boolean))];
  ts.forEach(t => { const l = docs.filter(d => d.tplId === t.id || d.titulo === t.titulo); if (!l.some(d => Docs.assinado(d))) out.push(['termo', `${t.titulo}: ${l[0] ? 'falta assinar' : 'não feito'}`, l[0] ? 'Abrir' : 'Preparar', l[0]?.id || '', t.id]); });
  const df = agMapaDif(a, linhas, agRegistros(a.id).recs[0]); df.fora.forEach(z => out.push(['doMapa', `${z.p.nome}: ${ceQt(z.u, z.un)} no mapa facial, mas não está em “Produtos usados”`, 'Incluir', z.p.id])); df.outro.forEach(z => out.push(['lote', `${z.p.nome}: o mapa facial diz lote ${z.lotes.join(', ')}, e aqui está ${z.x.lote}`, 'Corrigir o mapa', z.f.id]));
  if (!inj) return out; if (semInter) out.push(['inter', 'Intercorrências: sem resposta', 'Responder']); if (!pts.length) out.push(['mapa', 'Mapa facial do dia não feito', 'Marcar pontos']);
  const usou = [...linhas, ...agBaixado(a), ...agRegistros(a.id).recs.flatMap(r => r.produtos || [])].filter(x => x.produtoId && agInjetavel(DB.get('products', x.produtoId)));
  if (!usou.length && !df.fora.length) out.push(['prod', 'Produto aplicado não informado', 'Informar']); const noMapa = agSemLote(a); noMapa.forEach(x => out.push(['lote', `Mapa facial sem lote: ${x.prods.join(', ')}. Sem o lote, não dá para saber depois qual frasco foi usado`, 'Informar lote', x.id])); [...new Set(usou.filter(x => !String(x.lote || '').trim()).map(x => DB.get('products', x.produtoId).nome))].filter(n => !noMapa.some(x => x.prods.some(y => norm(y) === norm(n)))).forEach(n => out.push(['prod', `${n}: sem o lote`, 'Informar']));
  return out;
};
// sai de Finalizar para outra janela ou para a anamnese e volta quando ela fechar. Se a pessoa for para outra página, não volta
App.agVai = (m, id, fn) => {
  const h = location.hash, vez = App._agVai = uid(); let livre = 0; m._indo = true; UI.close(m); fn();
  const t = setInterval(() => { if (location.hash !== h || App._agVai !== vez) return clearInterval(t); livre = $('#modals .overlay') || Anam.el || $('.lock') ? 0 : livre + 1; if (livre > 2) { clearInterval(t); App.finishAppt(id); } }, 200);
};
// próximo item do plano que ainda não tem horário marcado. fora: procedimentos de hoje, que só voltam se faltar sessão
const agProxPlano = (pid, fora = []) => {
  const marc = new Set(DB.all('appointments').filter(x => x.pacienteId === pid && x.data > todayISO() && !x.bloqueio && Agenda.ocupa(x)).flatMap(x => x.procedimentos || [])), O = ['andamento', 'aprovado', 'planejado'];
  return Plano.de(pid).flatMap(pl => (pl.fases || []).flatMap(f => (pl.itens || []).filter(i => i.faseId === f.id))).filter(i => O.includes(i.status) && proc(i.procId) && !marc.has(i.procId) && !(fora.includes(i.procId) && (+i.sessoes || 1) - (+i.feitas || 0) < 2)).sort((x, y) => O.indexOf(x.status) - O.indexOf(y.status))[0] || null;
};
App.agPlano = (pid, fora) => {
  const i = agProxPlano(pid, fora); if (!i) return UI.toast('Não há próximo item do plano para agendar'); const pr = proc(i.procId), dur = +pr.duracao || S().agenda.duracao, v = Agenda.livres({ de: addDays(todayISO(), 1), dur, max: 1 })[0] || {};
  App.newAppt({ pacienteId: pid, ...v, duracao: dur, procedimentos: [pr.id], valor: (+i.sessoes || 1) < 2 && +i.valor || +pr.preco || '', obs: `Do plano: ${i.nome}${i.dente ? `, ${i.dente}` : ''}`, _titulo: 'Agendar o próximo do plano' });
};
// mapas faciais do dia com produto marcado sem lote: sem isso não dá para rastrear o que foi aplicado
const agSemLote = a => DB.all('facemaps').filter(f => f.pacienteId === a.pacienteId && f.data === a.data && !f.anulado).map(f => ({ id: f.id, prods: Face.semLote(f) })).filter(x => x.prods.length);
App.agRetorno = (id, dias) => {
  const a = DB.get('appointments', id); if (!a) return; const pr = (a.procedimentos || []).map(proc).filter(x => +x?.retornoDias).sort((x, y) => x.retornoDias - y.retornoDias)[0]; dias = +dias || +pr?.retornoDias || 15;
  const rt = DB.all('procedures').find(x => x.ativo !== false && /^(consulta de )?(retorno|revisao)\b/.test(norm(x.nome).trim())), alvo = addDays(a.data, dias), dur = +rt?.duracao || 30, v = Agenda.livres({ de: alvo, dur, max: 1 })[0] || { data: alvo < todayISO() ? todayISO() : alvo };
  App.newAppt({ pacienteId: a.pacienteId, ...v, duracao: dur, ...(rt ? { procedimentos: [rt.id], valor: +rt.preco || '' } : {}), obs: `Retorno de ${procNames(a.procedimentos) || 'atendimento'} (${fmtDate(a.data)})`, _titulo: 'Agendar retorno' });
};
// texto sugerido: só entra na evolução se a pessoa tocar para usar
const agSugestao = (a, p) => {
  const ns = (a.procedimentos || []).map(i => proc(i)?.nome).filter(Boolean), feitos = ns.filter(n => !/consulta|avalia|retorno|revis/.test(norm(n))), quem = p?.sexo === 'F' ? 'A paciente foi orientada' : p?.sexo === 'M' ? 'O paciente foi orientado' : 'Paciente orientado(a)';
  return feitos.length ? `${feitos.length > 1 ? 'Procedimentos realizados' : 'Procedimento realizado'}: ${feitos.join(', ')}. ${quem} sobre os cuidados após o procedimento.` : `Atendimento realizado: ${ns.join(', ') || 'consulta'}. ${quem} sobre o que foi observado e os próximos passos.`;
};
// abre o mapa facial para informar o lote e depois volta para o atendimento, com tudo o que já estava preenchido
App.agLote = (b, id, mapa) => {
  const m = b.closest('.modal'); m._indo = true; UI.close(m); Face.informarLote(mapa);
  // mapa trancado pede antes o motivo da correção, noutra janela: só volta quando a última delas fechar
  const segue = () => { const f = $('#modals .overlay:last-child .modal'); if (!f) return App.finishAppt(id); const o = f._onClose; f._onClose = () => { o?.(); setTimeout(segue); }; }; segue();
};
// horário sugerido para o início: a hora marcada, ou, se ela ainda não chegou, a chegada do paciente ou a duração prevista contada para trás
const agInicio = a => { const n = Agenda.minAgora(), s = hm2min(a.hora); if (s <= n) return a.hora; const c = a.chegouEm && Tranca.dia(a.chegouEm) === a.data ? hm2min(Agenda.hm(a.chegouEm)) : -1, v = Math.max(0, n - (+a.duracao || 30)); return min2hm(c <= n ? Math.max(c, v) : v); };
// fim antes do início só vale quando passou da meia-noite (até 6 h de atendimento)
const agInvertido = (i, f) => !!i && !!f && f < i && hm2min(f) + 1440 - hm2min(i) > 360;
// do que fala a descrição de um pagamento: 'casa' com o procedimento, é de 'outro', ou é 'geral' (só diz "sinal", "pagamento"...)
const AG_GERAL = /^(sina|entrada|adianta|antecip|reserv|pag|parcel|parte|rest|saldo|procedim|atendim|tratam|sess|aplica|primeir|segund|terceir|hoje|ontem|para|pela|pelo|com|sem|refer|valor|cobran|avuls|dente|regiao|plano|pacient|clinic|consultorio|carta|credito|debito|dinheiro|marcad|horario|proxim|seman|visita|dental|dentari|facial|estetic|simples|teste|superior|inferior|unitari)/;
const agTermos = t => new Set(norm(t).replace(/botox|toxina|botulinic\w*|botulift|dysport|xeomin/g, 'botulina').replace(/\bconsultas?\b/g, 'avaliacao').replace(/profilaxia/g, 'limpeza').replace(/endodont\w*/g, 'canal').replace(/ortodont\w*/g, 'aparelho').split(/[^a-z]+/).filter(w => w.length > 3 && !AG_GERAL.test(w)).map(w => w.slice(0, 6)));
const agSobre = (txt, procs, nome = '') => {
  const quem = agTermos(nome), t = [...agTermos(txt)].filter(w => !quem.has(w)), p = agTermos(procs.map(i => proc(i)?.nome || '').join(' ')); return !t.length ? 'geral' : t.some(w => p.has(w)) ? 'casa' : 'outro';
};
// horário que ainda existe, ou que foi excluído mas deixou evolução: o pagamento ligado a ele continua dele
const agVivo = (i, dia = '') => !!i && (!!DB.get('appointments', i) || (b => !!b && Orc.aprovado(b))(DB.get('budgets', i)) || DB.all('records').some(r => r.agendamentoId === i && !r.anulado && r.data !== dia)); // dia: excluído e marcado de novo no mesmo dia é a mesma visita
/* O que já foi lançado à parte para este paciente e pode ser deste atendimento: cada grupo é uma cobrança, com as parcelas e os saldos dela.
   on: já vem marcado, porque fala deste procedimento, ou é um sinal ou pagamento de hoje que não diz de quê. O resto aparece sem marcar.
   Dívida antiga em aberto não entra. O que passou do preço de um atendimento (usos) continua livre para outro. */
const agAvulso = a => {
  const l = DB.all('transactions').filter(x => x.tipo === 'receita' && x.pacienteId === a.pacienteId && !x.orcamentoId && !x.pacoteId), de = addDays(a.data, -90), hj = todayISO(), pr = a.procedimentos || [], vistos = new Set();
  const semCob = DB.all('appointments').filter(o => o.id !== a.id && o.pacienteId === a.pacienteId && o.status === 'Atendido' && o.data <= a.data && (pr.length ? (o.procedimentos || []).some(i => pr.includes(i)) : !(o.procedimentos || []).length) && !agRegistros(o.id).trs.length); // visita igual, já feita e sem cobrança ligada: o pagamento pode ser dela
  return l.filter(x => !x.saldoDe).sort((p, q) => String(p.vencimento).localeCompare(String(q.vencimento))).map(x => {
    const ch = x.grupo || x.id; if (vistos.has(ch)) return null; vistos.add(ch);
    const g = x.grupo ? l.filter(y => y.grupo === x.grupo && !y.saldoDe) : [x]; for (let k = 0; k < g.length && k < 90; k++) g.push(...l.filter(y => y.saldoDe === g[k].id && !g.includes(y)));
    const r = g.find(y => y.usos) || x; if (!r.usos && g.some(y => agVivo(y.agendamentoId, a.data))) return null;
    const pago = g.filter(y => y.pagoEm), dia = pago.map(y => y.pagoEm).sort()[0] || x.vencimento, hoje = dia === a.data || dia === hj; if (pago.length ? dia < de || dia > hj : x.vencimento < a.data) return null;
    const usado = finR(sum(Object.entries(r.usos || {}).filter(([i]) => i !== a.id && agVivo(i, a.data)).map(([, v]) => +v || 0))), dv = Fin.devolvido(pago), liq = y => finR(y.valor - (y.juros || 0) - (y.multa || 0)), v = finR(sum(g.map(liq)) - dv - usado); if (!(v > 0)) return null;
    const txt = `${x.descricao || ''} ${x.obs || ''}`, sinal = /\b(sinal|entrada|adianta|antecip|reserva)/.test(norm(txt)), s = agSobre(txt, pr, pacNome(a.pacienteId)), orig = x.vencimento && x.vencimento < dia ? x.vencimento : dia;
    const on = (!x.categoria || x.categoria === 'Procedimentos' || sinal) && (!!r.usos || !semCob.some(o => o.data >= orig)) && (s === 'casa' || (s === 'geral' || !pr.length) && (hoje || sinal));
    return { x: r, g, v, usado, orig: finR(sum(g.map(Fin.original)) - dv - usado), rec: Math.max(0, finR(sum(pago.map(liq)) - dv - usado)), dia, hoje: dia === hj, on };
  }).filter(Boolean).sort((p, q) => q.on - p.on || q.dia.localeCompare(p.dia)).slice(0, 8);
};
// procedimentos que a dentista aprovou sem lançar no financeiro
const agSemLancar = a => new Set(DB.all('budgets').filter(b => b.pacienteId === a.pacienteId && Orc.aprovado(b) && +b.semCobranca > 0 && !Orc.parcelas(b.id).length).flatMap(b => (b.itens || []).map(i => i.procId)));
// preço combinado de um horário: o maior entre o valor previsto e a soma do cadastro
const agTabela = a => finR(sum((a.procedimentos || []).map(i => +proc(i)?.preco || 0)));
// o que está escrito no horário; em branco, vale o cadastro
const agVal = a => +a.valor > 0 ? +a.valor : agTabela(a);
const agPreco = a => Math.max(+a.valor || 0, agTabela(a));
/* A recepção baixou o preço (outro valor ou procedimento mais barato): guarda o que estava combinado em refValor e refProcs, que viram a base do limite ao finalizar.
   Quando a dentista muda, vale o que ela deixou */
const agRefPreco = (antes, o) => {
  const v0 = agVal(antes), v1 = agVal(o), p0 = agPreco(antes), p1 = agPreco(o), r0 = +antes.refValor || 0, ref = Math.max(p0, r0), mudou = Math.abs(p1 - p0) > .004 || Math.abs(v1 - v0) > .004 || String(antes.procedimentos || []) !== String(o.procedimentos || []);
  if (!mudou) return; if (!Perfil.recepcao() || p1 >= ref - .004) { delete o.refValor; delete o.refProcs; if (!Perfil.recepcao()) return; } else { o.refValor = ref; o.refProcs = r0 >= p0 && r0 ? antes.refProcs || [] : antes.procedimentos || []; }
  if (v1 < v0 - .004) Fin.registra('Preço do horário baixado', antes, v0, `agora ${v1 ? brl(v1) : 'sem valor'}, ${agQuando(antes)}${String(antes.procedimentos || []) === String(o.procedimentos || []) ? '' : `, de ${procNames(antes.procedimentos) || 'sem procedimento'} para ${procNames(o.procedimentos) || 'sem procedimento'}`}`);
};
const agQuando = a => `horário de ${fmtDate(a.data)} às ${a.hora}`;
// a recepção tirou um horário da agenda, ou voltou atrás num atendimento já começado: fica registrado
const agRegistraSit = (a, st) => {
  const de = Agenda.etapa(a), veio = ['Chegou', 'Em atendimento', 'Atendido'].includes(de); if (!Perfil.recepcao() || a.bloqueio || de === st || !(['Cancelado', 'Faltou'].includes(st) || ['Em atendimento', 'Atendido'].includes(de) && st !== 'Atendido')) return null;
  return Fin.registra(st === 'Cancelado' ? 'Horário cancelado' : st === 'Faltou' ? 'Falta marcada' : 'Atendimento voltou atrás', a, agVal(a), `${agQuando(a)}, ${procNames(a.procedimentos) || 'sem procedimento'}${veio ? `, estava em “${de}”` : ''}${['Cancelado', 'Faltou'].includes(st) ? '' : `, agora “${st}”`}`);
};
// desfez na hora: o aviso sai do Início, e o histórico guarda os dois
const agDesfeito = lg => {
  const l = lg && DB.get('logs', lg.id); if (!l) return; const x = l.visto ? {} : { visto: new Date().toISOString() }; if (!l.visto) DB.put('logs', { ...l, ...x });
  Ativ.registra({ 'Horário cancelado': 'Cancelamento desfeito', 'Falta marcada': 'Falta desfeita', 'Horário excluído': 'Exclusão de horário desfeita' }[l.oque] || 'Mudança de situação desfeita', l.det, { ref: l.ref, valor: l.valor, ...x });
};
// tratamento de dente que o odontograma ainda mostra por fazer: { tipo, dentes, faces }. Com dois tratamentos no mesmo horário, o app não adivinha qual foi em qual dente
const agOdo = (a, regiao) => {
  const ts = [...new Set((a.procedimentos || []).map(i => Odo.tipoDe(proc(i)?.nome || '')).filter(Boolean))], tipo = ts[0], p = pac(a.pacienteId); if (ts.length !== 1 || !p) return null;
  const aberto = n => { const e = Odo.le(p.odontograma?.[n]), fs = Object.values(e.faces || {}); return tipo === 'restaurar' ? fs.some(x => ['carie', 'restaurar', 'trocar'].includes(x)) : tipo === 'selante_fazer' ? fs.includes('selante_fazer') : tipo === 'extrair' ? e.marks?.ausente !== 'ok' : e.marks?.[tipo] !== 'ok'; };
  const dentes = Odo.dentesDe(regiao).filter(aberto); if (!dentes.length) return null;
  const faces = Odo.facesDe(regiao), duvida = {}; if (tipo === 'restaurar') dentes.filter(n => !faces[n]).forEach(n => { const fs = Object.entries(Odo.le(p.odontograma?.[n]).faces).filter(([, x]) => ['carie', 'restaurar', 'trocar'].includes(x)).map(([f]) => f); if (fs.length > 1) duvida[n] = fs; }); // mais de uma face por tratar e nenhuma escrita: a pessoa diz qual foi
  return { tipo, dentes, faces, duvida };
};
App.finishAppt = id => {
  const fut = DB.get('appointments', id); if (fut && fut.data > todayISO()) return UI.confirm(`Este horário está marcado para <b>${fmtDate(fut.data)}</b>. Só dá para finalizar no dia do atendimento.<br><br>O atendimento foi hoje?`, { ok: 'Foi hoje, finalizar', title: 'Data futura' }).then(s => { if (s && Agenda.gravar(id, { data: todayISO() })) { refresh(); App.finishAppt(id); } });
  const clin = Perfil.pode('prontuario'); // a recepção só cuida da cobrança e do retorno
  const a = DB.get('appointments', id); if (!a) return; const p = pac(a.pacienteId), t = todayISO(), pr = a.procedimentos || [], nomes = procNames(pr);
  const ja = agRegistros(id), temE = ja.recs.length > 0, temP = ja.trs.length > 0, dev0 = saldoDevedor(a.pacienteId) - sum(ja.trs.filter(x => !x.pagoEm), 'valor');
  const formas = S().formas.map(f => f.nome), hoje = a.data === t, rd = [...new Set(pr.map(i => +proc(i)?.retornoDias).filter(Boolean))], ops = [...new Set([7, 15, 30, ...rd])].sort((x, y) => x - y);
  const orc = agCoberto(a), falta = pr.filter(i => !orc.procs.includes(i)), pk = agPacote(a), pkU = Pacotes.de(a.pacienteId).find(k => (k.consumos || []).some(u => u.agendamentoId === id)), comPk = f => pkU || pk && f.usaPacote, usado = agBaixado(a), resto = falta.filter(i => i !== (pk || pkU)?.procId), cobre = pr.length ? !resto.length : !!(pk || pkU), valor = resto.length && resto.length < pr.length ? sum(resto.map(i => +proc(i)?.preco || 0)) : a.valor;
  // preço do que não está coberto por orçamento ou pacote: a diferença para ele é desconto, e a recepção tem limite. Sem preço no cadastro nem no horário, o valor é livre
  const rp = Perfil.recepcao(), semL = temP ? null : agSemLancar(a), avul = temP || cobre ? [] : agAvulso(a), avOn = f => avul.filter(z => f ? f['av_' + z.x.id] : z.on), avS = (f, k = 'v') => finR(sum(avOn(f), k)), propoe = f => Math.max(0, finR((+valor || 0) - avS(f)));
  const dev = finR(dev0 - sum(avul.flatMap(z => z.g).filter(x => !x.pagoEm), 'valor')); // o que está em aberto e já aparece na lista não é avisado de novo
  // preço de antes de a recepção baixar (refValor), fora o que orçamento ou pacote já cobriam
  const refDe = f => {
    const rv = +a.refValor || 0, ps = a.refProcs || []; if (!rv || !ps.length && comPk(f)) return 0; const cob = new Set(agCoberto({ ...a, procedimentos: ps }).procs), l = ps.filter(i => !semL.has(i) && !cob.has(i) && !(comPk(f) && (pk || pkU).procId === i));
    return l.length === ps.length ? rv : finR(sum(l.map(i => +proc(i)?.preco || 0)));
  };
  const antesTxt = a.refProcs?.length && String(a.refProcs) !== String(pr) ? ` (${procNames(a.refProcs)})` : '';
  const conta = f => {
    const l = temP ? [] : (comPk(f) ? resto : falta).filter(i => !semL.has(i)), cad = finR(sum(l.map(i => +proc(i)?.preco || 0))), ref = temP ? 0 : refDe(f);
    // o preço escrito no horário vale mesmo sem preço no cadastro, ou sem procedimento, quando nada cobre este atendimento
    const livre = !temP && l.length === pr.length && (pr.length || !comPk(f)), tab = Math.max(ref, livre ? Math.max(cad, +a.valor || 0) : cad);
    const avT = avS(f), cob = f.regPag ? +f.valor || 0 : 0, desc = Math.max(0, finR(tab - avT - cob)), z = Fin.limiteDesc(tab, desc); return { tab, desc, avT, novo: Math.max(0, finR(tab - avS(f, 'orig') - cob)), passa: tab > 0 && avT > 0 && cob > 0 ? Math.max(0, finR(avT + cob - tab)) : 0, ref: ref > 0 && ref >= tab, comb: tab > cad, cheio: Math.max(0, finR(tab - avT)), min: Math.max(0, finR(tab - avT - z.max)), max: z.max, passou: tab > 0 && z.passou };
  };
  // acima do limite da recepção: não finaliza, e oferece cobrar o valor cheio ou deixar para a dentista
  const barra = f => {
    if (!rp) return false; const n = Fin.quem(a);
    if (pk && f.usaPacote && Pacotes.barraSemCob(pk, `Finalizar o atendimento de ${n} com o pacote de ${brl(pk.valor)}, ainda sem cobrança?`)) return true;
    const z = conta(f), avT = z.avT; if (!z.passou) return false; const v = f.regPag ? f.valor : 0;
    UI.modal({ title: v || avT ? 'Desconto acima do seu limite' : 'Atendimento sem cobrança', size: 'sm', body: `<p style="margin-top:0" data-dona>${z.ref ? `O preço combinado antes da mudança era <b>${brl(z.tab)}</b>${esc(antesTxt)}` : `O preço ${z.comb ? 'combinado' : 'cadastrado'} é <b>${brl(z.tab)}</b>`}${avT ? `, e ${brl(avT)} já foram lançados para este atendimento` : ''}. ${avT && !v ? `Faltam <b>${brl(z.cheio)}</b>. Seu limite de desconto é ${brl(z.max)}, contando o que já foi dado: cobre pelo menos <b>${brl(z.min)}</b>.` : v ? `Você colocou <b>${brl(v)}</b>. Seu limite de desconto é ${brl(z.max)}: o menor valor que você pode cobrar é <b>${brl(z.min)}</b>.` : 'Finalizar sem cobrar é só com a dentista.'}</p><p class="muted small" style="margin-bottom:0">Você pode cobrar o valor cheio ou deixar uma tarefa para a dentista finalizar.</p>`,
      actions: [{ label: 'Voltar', cls: 'ghost' }, { label: 'Deixar tarefa', onClick: () => Fin.tarefaDona(`Finalizar o atendimento de ${n} ${v || avT ? `por ${brl(finR(v + avT))}` : 'sem cobrança'}? O preço ${z.ref ? 'combinado antes era' : 'é'} ${brl(z.tab)}${z.ref ? antesTxt : ''}`, a.pacienteId) },
        { label: `Cobrar ${brl(z.cheio)}`, cls: 'primary', onClick: () => { const c = $('[name=regPag]', m), i = $('[name=valor]', m); if (!c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } i.value = dinTxt(z.cheio); i.dispatchEvent(new Event('input', { bubbles: true })); UI.toast('Valor ajustado. Confira e finalize.'); } }] }); return true;
  };
  const regs = [...new Set(DB.all('facemaps').filter(f => clin && !temE && f.pacienteId === a.pacienteId && f.data === a.data && !f.anulado).flatMap(cePts).map(x => x.reg).filter(Boolean))], doPlano = clin && !temE ? Plano.de(a.pacienteId).flatMap(pl => pl.itens || []).filter(i => i.status !== 'concluido' && i.dente && pr.includes(i.procId)) : [], doOrc = clin && !temE && orc.b ? (orc.b.itens || []).filter(i => i.dente && orc.procs.includes(i.procId)) : [], regiao = regs.join(', ') || (doPlano.length === 1 ? doPlano[0].dente : doOrc.length === 1 ? doOrc[0].dente : '');
  const cobTxt = f => +f.parcelas > 1 && f.pago === '1' && !Fin.credito(f.forma) && f.valor > 0 ? `${brl(Fin.parcelar(+f.valor, +f.parcelas)[0])} recebido agora, de ${brl(f.valor)} em ${+f.parcelas}x · ${f.forma}` : `${brl(f.valor)} ${f.pago === '1' ? 'recebido' : 'a receber'} · ${f.forma}${+f.parcelas > 1 ? ` em ${+f.parcelas}x` : ''}`;
  const prop = clin ? agPropostos(a, ja) : [], px = clin ? agProxPlano(a.pacienteId, pr) : null;
  const m = UI.modal({
    title: 'Finalizar atendimento', size: 'lg', guarda: true, onClose: () => { if (m._mexeu && !m._feito && !m._indo && Rasc.ler('finalizar', id)) UI.toast('O que você preencheu ficou guardado'); },
    body: `${pacSaude(p)}<div class="agx-fim-h">${avatarHTML(p)}<div class="grow"><b>${esc(p?.nome || '—')}</b><div class="small muted">${fmtDate(a.data)} às ${a.hora} · ${esc(nomes || 'Atendimento')}</div></div><div class="agx-hf">${F.input('Início', 'hIni', Agenda.hm(Agenda.ini(a)) || (hoje ? agInicio(a) : ''), { type: 'time' })}${F.input('Fim', 'hFim', Agenda.hm(a.fimEm) || (hoje ? min2hm(Agenda.minAgora()) : ''), { type: 'time' })}</div></div><div class="small err-t" style="margin:8px 0 12px" data-invertido role="alert" hidden></div>
    ${clin ? `<div class="alert warn agx-falta" data-falta hidden></div><div class="agx-bloco">${temE ? `<div class="agx-ja">${icon('check', 18)} <span>Evolução já registrada no prontuário${ja.recs.some(r => (r.produtos || []).length) ? ', com os produtos: ' + esc(ja.recs.flatMap(r => r.produtos || []).map(x => `${x.nome} (${Pront.prodQt(x)})`).join(', ')) : ''}.</span></div>` : ''}
      ${F.check(temE ? '<b>Acrescentar outra evolução</b>' : '<b>Registrar evolução no prontuário</b>', 'regEvol', !temE)}
      <div class="form" data-evol>${F.textarea('O que foi feito', 'descricao', '', { rows: 3, ph: 'Escreva o que foi feito neste atendimento' })}<div class="agx-sug" data-sug><p><b>Sugestão, confira antes de usar:</b> ${esc(agSugestao(a, p))}</p><button type="button" class="btn sm">${icon('edit', 16)} Usar texto sugerido</button></div>${F.input('Dente / região', 'regiao', regiao, { col: 'c6', ph: 'Ex.: 11, 21 · glabela · lábios' })}${F.input('Atendimento feito por', 'profissional', Pront.prof(), { col: 'c6' })}<div class="fld"><span>Intercorrências</span><div class="mr-ops">${[['nao', 'Não houve'], ['sim', 'Houve']].map(([v, l]) => `<label class="chip"><input type="radio" name="inter" value="${v}">${l}</label>`).join('')}</div><textarea name="interTxt" rows="2" aria-label="O que aconteceu" placeholder="O que aconteceu, conduta adotada e como o paciente ficou" hidden></textarea></div><div class="fld" data-odo hidden>${F.check('Marcar como realizado no odontograma', 'odo', true)}</div></div><div class="small warn-t" data-semevol>${temE ? '' : 'Sem evolução, o prontuário deste dia fica sem registro. Você pode escrever depois, na ficha.'}</div></div>
    <div class="agx-bloco"><div class="agx-lin"><b>Produtos usados</b><button type="button" class="btn sm" onclick="App.addProdRow(this.closest('.modal'))">${icon('plus', 16)} Adicionar produto</button></div><div class="small muted">${temE ? 'Inclua só o que ainda não foi baixado.' : 'A baixa no estoque é feita ao finalizar.'}${prop.length ? ` <b data-prop>Já preenchido ${prop.doMapa ? 'pelo mapa do dia' : 'pelo cadastro do procedimento'}: confira.</b>` : ''}</div>${prop.alergia?.length ? `<div class="small warn-t" data-alprod>Não preenchido por causa da alergia anotada: <b>${esc(prop.alergia.join(', '))}</b>. Se usou outro produto, inclua.</div>` : ''}${usado.length ? `<div class="agx-ja">${icon('check', 18)} <span>Já saiu do estoque para este paciente nesta data: ${esc(Pront.saiuTxt(usado))}. Não inclua de novo.</span></div>` : ''}<div id="prodRows"></div></div>` : temE ? '' : `<div class="alert info">${icon('clipboard')}<div>A evolução e os produtos usados ficam para a dentista registrar na ficha.</div></div>`}
    ${pk ? `<div class="agx-bloco">${F.check(`<b>Descontar 1 sessão do pacote</b> ${esc(Pacotes.nome(pk))} (${Pacotes.saldo(pk) === 1 ? 'resta 1' : 'restam ' + Pacotes.saldo(pk)} de ${pk.sessoes})`, 'usaPacote', true)}</div>` : ''}
    <div class="agx-bloco">${temP ? `<div class="agx-ja">${icon('check', 18)} <span>Cobrança já lançada: ${brl(agLanc(ja.trs, id))}${ja.trs.every(x => x.pagoEm) ? ' (paga)' : ''}.</span></div>` : ''}
      ${F.check(temP ? '<b>Lançar outra cobrança</b>' : '<b>Lançar pagamento no financeiro</b>', 'regPag', !temP && !cobre && propoe() > 0)}${avul.length ? `<div class="agx-av" data-avul><b>Já lançado para este paciente, fora deste atendimento</b>${avul.map(z => F.check(`<b>${brl(z.v)}</b> ${esc([z.rec >= z.v ? `recebido ${z.hoje ? 'hoje' : 'em ' + fmtDate(z.dia)}` : z.rec > 0 ? `lançado, com ${brl(z.rec)} já recebido e o resto em aberto` : 'lançado, ainda em aberto', z.rec > 0 ? z.x.forma : '', z.x.descricao, z.usado ? 'é o que sobrou de um pagamento já usado em parte' : ''].filter(Boolean).join(' · '))}`, 'av_' + z.x.id, z.on)).join('')}<div class="small muted">Marque o que faz parte deste atendimento. O valor marcado não é cobrado de novo, e o que passar do preço fica livre para outro atendimento.</div></div>` : ''}${orc.b ? `<div class="small warn-t">${falta.length && falta.length < pr.length ? `Parte deste atendimento (${esc(procNames(orc.procs))})` : 'Este tratamento'} já foi cobrado no orçamento aprovado${orc.b.aprovadoEm ? ' em ' + fmtDate(orc.b.aprovadoEm) : ''} (${brl(Orc.total(orc.b))}). Lance aqui só o que for cobrado à parte.</div>` : pk || pkU ? `${pk && Pacotes.semCobranca(pk) ? `<div class="small warn-t" data-pksem>Este pacote de ${brl(pk.valor)} ainda não foi cobrado.</div>` : ''}<div class="small muted">${pkU ? 'A sessão deste atendimento já foi descontada do pacote.' : 'A sessão faz parte do pacote.'} Lance aqui só o que for cobrado à parte.</div>` : dev > 0 ? `<div class="small warn-t">Este paciente já tem ${brl(dev)} em aberto. Se este atendimento faz parte de um orçamento cobrado, não lance de novo.</div>` : ''}
      ${temP ? `<div class="alert warn mt" data-segunda>${icon('alert')}<div>Este atendimento já tem ${brl(agLanc(ja.trs, id))} lançados. Esta será <b>mais uma cobrança</b>, somada à anterior.</div></div>` : ''}<div class="form" data-pag>${F.money('Valor (R$)', 'valor', temP ? '' : propoe() || '', { col: 'c4' })}${F.select('Forma de pagamento', 'forma', formas, formas.includes('Pix') ? 'Pix' : formas[0], { col: 'c4' })}${F.select('Situação', 'pago', [['1', 'Pago agora'], ['0', 'A receber']], '1', { col: 'c4' })}${F.input('Parcelas', 'parcelas', 1, { type: 'number', col: 'c4', attrs: 'min="1" max="24" inputmode="numeric"' })}${F.input('1º vencimento', 'venc', t, { type: 'date', col: 'c4' })}<div class="orc-cond" data-cond hidden></div><div class="small" data-abat hidden></div><div class="small warn-t" data-exemplo data-skip hidden></div></div></div>
    <div class="agx-bloco"><b>Agendar o retorno</b><div class="chips agx-ret">${[['', 'Agora não'], ...ops.map(n => [n, `${n} dias${rd.includes(n) ? ' (do cadastro)' : ''}`]), ...(px ? [['plano', `Próximo do plano: ${esc(px.nome)}${px.dente ? ' ' + esc(px.dente) : ''}`]] : [])].map(([v, l]) => `<label class="chip"><input type="radio" name="retorno" value="${v}" ${v === '' ? 'checked' : ''}>${l}</label>`).join('')}</div></div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Finalizar atendimento', cls: 'accent', icon: 'check', onClick: async () => {
      if (m._feito) return; const f = F.read(m), produtos = clin ? App.readProdRows(m) : [], agora = new Date().toISOString();
      if (f.regEvol && !String(f.descricao || '').trim()) { UI.toast('Escreva o que foi feito, use o texto sugerido ou desmarque a evolução', 'err'); const c = $('[name=descricao]', m); c.focus(); c.scrollIntoView({ block: 'center' }); return false; }
      if (f.regEvol && f.inter === 'sim' && !String(f.interTxt || '').trim()) { UI.toast('Descreva a intercorrência', 'err'); $('[name=interTxt]', m).focus(); return false; }
      const od = clin && f.regEvol && f.odo && agOdo(a, f.regiao);
      if (od) {
        Object.keys(od.duvida).forEach(n => { const fs = $$('[data-face]:checked', m).map(c => c.dataset.face.split('|')).filter(x => x[0] === n).map(x => x[1]); if (fs.length) { od.faces[n] = fs.join(''); delete od.duvida[n]; } });
        const n = Object.keys(od.duvida)[0]; if (n) { UI.toast(`Escolha as faces tratadas no dente ${n}, ou desmarque o odontograma`, 'err'); $('[data-faces]', m).scrollIntoView({ block: 'center' }); return false; }
      }
      if (clin && !(await App.prodConfere(m))) return false;
      if (clin) { // rascunho antigo e baixa feita depois pelo mapa: o mesmo produto sairia duas vezes
        const ls = App.readProdRows(m), dup = agBaixado(a).filter(x => x.conta && ls.some(l => l.produtoId === x.produtoId));
        if (dup.length && !(await UI.confirm(`<b>${esc(Pront.saiuTxt(dup))}</b> já saiu do estoque para este paciente neste dia. Dar baixa outra vez?`, { title: 'Produto já baixado', ok: 'Dar baixa outra vez', cancel: 'Voltar e tirar', danger: true }))) return false;
      }
      if (clin) { // o prontuário guarda o que está no mapa: produto e lote precisam ser os mesmos dos dois lados
        const { fora, outro } = agMapaDif(a, produtos, ja.recs[0]), lc = outro.filter(z => z.lotes.length === 1);
        for (const z of lc) { if (!(await UI.confirm(`O mapa facial diz <b>${esc(z.p.nome)}</b> do lote <b>${esc(z.lotes[0])}</b>, e em “Produtos usados” está o lote <b>${esc(z.x.lote)}</b>. Qual foi aplicado?<br><br>Se foi o do mapa, o app acerta aqui. Se não, volte e toque em “Corrigir o mapa”.`, { title: 'O lote não é o mesmo', ok: 'Foi o do mapa', cancel: 'Voltar' }))) { $('[data-falta]', m)?.scrollIntoView({ block: 'center' }); return false; } produtos.filter(x => x.produtoId === z.p.id).forEach(x => { x.lote = z.lotes[0]; }); }
        if (fora.length && !(await UI.confirm(`O mapa facial tem <b>${esc(fora.map(z => `${z.p.nome} (${ceQt(z.u, z.un)})`).join(', '))}</b>, que não está em “Produtos usados”. Assim, vai para o prontuário, mas não sai do estoque.`, { title: 'Falta um produto do mapa', ok: 'Finalizar assim mesmo', cancel: 'Voltar e incluir' }))) { $('[data-falta]', m)?.scrollIntoView({ block: 'center' }); return false; }
      }
      if (f.regPag && !(f.valor > 0)) { UI.toast('Informe o valor ou desmarque o pagamento', 'err'); return false; }
      if (agInvertido(f.hIni, f.hFim)) { UI.toast(`O fim (${f.hFim}) está antes do início (${f.hIni}). Confira os horários.`, 'err'); $('[name=hIni]', m).focus(); return false; }
      if (f.regPag && !(f.pago === '1' && Fin.credito(f.forma)) && Fin.parcLonge(+f.parcelas || 1, $('[name=parcelas]', m))) return false;
      if (f.regPag && Fin.vencLonge(f.venc, $('[name=venc]', m)) || f.regPag && f.pago === '1' && Fin.dataAntiga(f.venc, a, f.valor)) return false;
      if (barra(f)) return false;
      // a pergunta abre debaixo do dedo: o segundo toque de um toque duplo não vale como resposta
      const p0 = UI._toque; let sim, t0; do { t0 = performance.now(); sim = await Stock.confirmar(produtos, a.data); } while (UI._toque !== p0 && p0 && performance.now() - t0 < UI.toqueDuplo && Math.hypot(UI._toque.x - p0.x, UI._toque.y - p0.y) < 30);
      if (!sim || m._feito) return false;
      const dep = agRegistros(id); // chegou de outro aparelho enquanto a janela estava aberta
      if (f.regEvol && dep.recs.length > ja.recs.length || f.regPag && dep.trs.length > ja.trs.length) { UI.toast('Este atendimento já foi finalizado em outro aparelho. Confira antes de lançar de novo.', 'err'); m._rasc.acaba(true); m._indo = true; UI.close(m); App.finishAppt(id); return false; }
      if (!temP && !cobre && agAvulso(a).some(z => z.on && !avul.some(y => y.x.id === z.x.id && y.v === z.v))) { UI.toast('Entrou agora um pagamento deste paciente, feito à parte. Confira antes de finalizar.', 'err'); m._indo = true; UI.close(m); App.finishAppt(id); return false; }
      m._feito = true; const z = conta(f), usa = avOn(f), em = h => h ? new Date(`${a.data}T${h}:00`) : null, i = em(f.hIni); let e = em(f.hFim); if (i && e && e < i) e = new Date(+e + 864e5); // passou da meia-noite
      const at = Agenda.gravar(id, { status: 'Atendido', inicioEm: i ? i.toISOString() : undefined, fimEm: e ? e.toISOString() : undefined, iniciadoEm: undefined, evolPendente: !temE && !f.regEvol || undefined });
      let ref = at.id;
      // o que veio do mapa sai do estoque pelo mapa e entra na evolução ligado a ele: se o mapa mudar, for anulado ou excluído, a evolução e o estoque acompanham
      const ev = !f.regEvol && ja.recs.length ? DB.get('records', (ja.recs.find(x => !Pront.fechado(x)) || ja.recs[0]).id) : null, solto = [], doMapa = [];
      if (clin && !(ev && Pront.fechado(ev))) {
        const l = agMapaProds(a, ev), g = {}; produtos.forEach(x => {
          const zs = l.filter(z => agCasaMapa(z, x)), z = zs[0]; if (!z) return solto.push(x);
          const y = { ...x, lote: x.lote || (z.lotes.length === 1 ? z.lotes[0] : '') }, fs = [...new Set(zs.map(q => q.f))], us = fs.map(f => sum(cePts(f).filter(q => Face.prodDe(q)?.id === x.produtoId && (!agNl(q.lote) || !agNl(y.lote) || agNl(q.lote) === agNl(y.lote))).map(q => num(q.u) || 0))), tot = sum(us); let falta = +x.qtd;
          fs.forEach((f, i) => { const q = i === fs.length - 1 || !(tot > 0) ? falta : +Math.min(falta, x.qtd * us[i] / tot).toFixed(3); falta = +(falta - q).toFixed(3); if (q > 0) (g[f.id] = g[f.id] || []).push({ ...y, qtd: q }); }); // dois mapas com o mesmo produto: a saída se divide pelo que cada um aplicou
        });
        Object.entries(g).forEach(([i, l]) => Face.baixarMapa(i, l));
        Pront.mapasDoDia(a.pacienteId, a.data, ev?.id).filter(x => !(ev?.produtos || []).some(y => y.doMapa === x.id)).forEach(x => doMapa.push(...Pront.mapaProds(DB.get('facemaps', x.id))));
      } else solto.push(...produtos);
      const noReg = [...doMapa, ...solto];
      if (f.regEvol) ref = DB.put('records', { pacienteId: a.pacienteId, data: a.data, procedimentoId: pr[0] || '', procedimentos: pr, procNomes: nomes || '', regiao: f.regiao, descricao: f.descricao, ...(f.inter ? { intercorrencias: f.inter === 'nao' ? 'Sem intercorrências.' : f.interTxt.trim() } : {}), profissional: f.profissional, produtos: noReg, agendamentoId: a.id, criadoEm: agora, criadoPor: Pront.autor() }).id;
      else if (ev && (Pront.fechado(ev) ? produtos : noReg).length) {
        const r = clone(ev); ref = r.id; // evolução assinada, ou fechada porque o dia acabou, não muda: os produtos entram como adendo, com lote
        if (Pront.fechado(r)) (r.adendos = r.adendos || []).push({ id: 'ad' + uid(), em: agora, autor: Pront.autor(), ...(f.profissional && ![Pront.autor(), Pront.prof(), S().clinica.profissional].some(n => norm(n || '') === norm(f.profissional)) ? { feitoPor: f.profissional } : {}), texto: 'Produtos usados no atendimento: ' + Pront.produtosTxt({ produtos }) }); else { r.produtos = [...(r.produtos || []), ...noReg]; Pront.log(r, 'Produtos acrescentados ao finalizar: ' + Pront.produtosTxt({ produtos: noReg })); }
        DB.put('records', r);
      }
      if (od) Odo.realizar(a.pacienteId, od);
      if (f.usaPacote) { const k = clone(DB.get('packages', pk.id)); if (Pacotes.saldo(k) && !(k.consumos || []).some(u => u.agendamentoId === id)) { (k.consumos = k.consumos || []).push({ id: 'ag-' + id, data: a.data, obs: '', em: agora, agendamentoId: id }); DB.put('packages', k); } }
      solto.forEach(x => Stock.saida(x.produtoId, { qtd: x.qtd, lote: x.lote, pacienteId: a.pacienteId, motivo: 'Uso em atendimento', ref, data: a.data }));
      const novas = !f.regPag ? [] : Fin.lancarParcelas({ tipo: 'receita', descricao: nomes || 'Atendimento', categoria: 'Procedimentos', valor: f.valor, forma: f.forma, pacienteId: a.pacienteId, parcelas: Math.max(1, +f.parcelas || 1), venc: f.venc || t, pagoPrimeira: f.pago === '1', agendamentoId: a.id, idBase: agCodigo(a.id), abat: z.novo > 0 || usa.length && z.tab ? { tab: z.tab, desc: z.novo, por: Perfil.autor() } : null });
      if (z.novo > 0) Fin.registra(f.regPag || z.avT ? 'Desconto no atendimento' : 'Atendimento sem cobrança', a, z.novo, `${nomes || 'atendimento'}, preço ${brl(z.tab)}`);
      if (rp) usa.filter(y => !y.on).forEach(y => Fin.registra('Pagamento à parte usado no atendimento', a, y.v, `${y.x.descricao || 'recebimento'}, de ${fmtDate(y.dia)}`));
      // fica ligado a este atendimento só até o preço dele: o que passar continua livre para outro
      let cabe = z.tab || +valor || Infinity; usa.forEach(y => {
        const u = finR(Math.min(y.v, cabe)); if (!(u > 0)) return; cabe = finR(cabe - u);
        y.g.forEach(x => { const w = DB.get('transactions', x.id); if (!w) return; const livre = !agVivo(w.agendamentoId, a.data), usos = w.id === y.x.id && (w.usos || u < y.v) ? { usos: { ...Object.fromEntries(Object.entries(w.usos || {}).filter(([i]) => agVivo(i, a.data))), [id]: u } } : {}; if (!livre && !usos.usos) return;
          DB.put('transactions', { ...w, ...(livre ? { agendamentoId: id, ...(z.tab ? { abat: { tab: z.tab, desc: z.novo, por: Perfil.autor() } } : {}) } : {}), ...usos }); });
      });
      if (rp && !f.regPag && !usa.length && !temP && !cobre && !(z.tab > 0) && !z.novo) Fin.registra('Atendimento sem cobrança', a, 0, `${nomes || 'horário sem procedimento'}, sem preço, ${agQuando(a)}`);
      m._rasc.acaba(true); refresh(); const pg = novas.find(x => x.pagoEm) || !f.regPag && agRegistros(id).trs.find(x => x.pagoEm);
      Agenda.barra(f.regPag && temP ? `Atendimento finalizado, com mais uma cobrança de ${brl(f.valor)}` : f.regPag ? `Atendimento finalizado · ${cobTxt(f)}` : 'Atendimento finalizado', [...(pg && App.reciboTrans ? [{ l: 'Recibo', ic: 'print', fn: () => App.reciboTrans(pg.id) }] : []), ...(f.retorno ? [] : [{ l: 'Agendar retorno', ic: 'calendar', fn: () => App.agRetorno(id) }])]);
      if (f.retorno === 'plano') App.agPlano(a.pacienteId, pr); else if (f.retorno) App.agRetorno(id, f.retorno);
    } }],
  });
  const liga = (n, sel, nao) => { const c = $(`[name=${n}]`, m); if (!c) return; const u = () => { $(sel, m).style.display = c.checked ? '' : 'none'; if (nao) $(nao, m).style.display = c.checked ? 'none' : ''; }; c.addEventListener('change', u); m.addEventListener('rasc', u); u(); }; liga('regEvol', '[data-evol]', '[data-semevol]'); liga('regPag', '[data-pag]'); if (temP) liga('regPag', '[data-segunda]');
  const abat = () => { const f = F.read(m), z = conta(f), d = $('[data-abat]', m), h = !z.tab ? '' : z.desc > 0 ? `Desconto de <b>${brl(z.desc)}</b> sobre o preço ${z.ref ? 'combinado antes' : z.comb ? 'combinado' : 'cadastrado'} (${brl(z.tab)}). Fica registrado.${rp ? ` O menor valor que você pode cobrar é ${brl(z.min)}.` : ''}` : rp ? `Preço ${z.ref ? 'combinado antes' : z.comb ? 'combinado' : 'cadastrado'}: ${brl(z.tab)}. O menor valor que você pode cobrar é ${brl(z.min)}.` : ''; const hp = z.passa ? `Com o que já foi lançado, o total fica em <b>${brl(finR(z.avT + (+f.valor || 0)))}</b>, acima do preço de ${brl(z.tab)}. Confira para não cobrar duas vezes.` : h; d.innerHTML = hp; d.hidden = !hp; d.className = 'small ' + (rp && z.passou ? 'err-t' : z.desc > 0 || z.passa ? 'warn-t' : 'muted'); }, inv = () => { const g = n => $(`[name=${n}]`, m).value, d = $('[data-invertido]', m), r = agInvertido(g('hIni'), g('hFim')); d.hidden = !r; d.textContent = r ? 'O fim está antes do início. Confira os horários.' : ''; };
  ['input', 'change', 'rasc'].forEach(ev => m.addEventListener(ev, () => { abat(); inv(); })); abat(); inv();
  const exemplo = () => { const d = $('[data-exemplo]', m), h = agExemplo(dinheiro($('[name=valor]', m).value) || 0, pr, falta); d.innerHTML = h; d.hidden = !h; }; ['input', 'rasc'].forEach(ev => m.addEventListener(ev, exemplo)); exemplo();
  // resumo do dinheiro junto do botão: o bloco do pagamento fica fora da tela no iPad em pé
  const pe = document.createElement('div'); pe.className = 'agx-pe'; pe.setAttribute('data-resumo-pag', ''); pe.setAttribute('aria-live', 'polite'); $('.modal-f', m).prepend(pe);
  const res = () => {
    const f = F.read(m), avT = avS(f), fora = finR(sum(avul.filter(z => !f['av_' + z.x.id]).map(z => z.rec))), pc = conta(f).tab || +valor || 0, falta1 = fora > 0 && f.regPag ? `<i class="agx-pe-av" data-semmarcar>Há ${brl(fora)} já pagos por este paciente, sem marcar. Toque para conferir</i>` : '';
    pe.innerHTML = !f.regPag ? avT ? `<button type="button" class="agx-pe-b">Já lançado <b>${brl(avT)}</b><i>nada mais a cobrar agora${pc && avT > pc + .004 ? `, sobram ${brl(finR(avT - pc))} para outro atendimento` : ''}</i></button>` : '<span class="muted">Sem cobrança</span>'
      : f.valor > 0 ? `<button type="button" class="agx-pe-b">Vai lançar <b>${esc(cobTxt(f))}</b>${avT ? `<i>${pc ? `preço ${brl(pc)}, menos ` : 'fora '}${brl(avT)} já lançados</i>` : ''}${agExemplo(f.valor, pr, falta) ? '<i>preço de exemplo</i>' : ''}${falta1}</button>` : `<button type="button" class="agx-pe-b">Falta o valor do pagamento${falta1}</button>`;
  }; ['input', 'change', 'rasc'].forEach(ev => m.addEventListener(ev, res)); res();
  pe.onclick = e => { if (e.target.closest('button')) ($('[data-avul]', m) || $('[data-pag]', m)).scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  // marcar ou desmarcar um pagamento à parte refaz o valor, enquanto a pessoa não escreveu outro
  if (avul.length) {
    let mexV = false; const c = $('[name=regPag]', m), v = $('[name=valor]', m); m.addEventListener('rasc', () => { mexV = true; }); v.addEventListener('input', () => { mexV = true; });
    $('[data-avul]', m).addEventListener('change', () => { if (mexV) return; const n = propoe(F.read(m)); v.value = n ? dinTxt(n) : ''; if (c.checked !== n > 0) { c.checked = n > 0; c.dispatchEvent(new Event('change', { bubbles: true })); } v.dispatchEvent(new Event('input', { bubbles: true })); mexV = false; });
  }
  if (clin) {
    const cx = $('[data-odo]', m), fx = document.createElement('div'); fx.setAttribute('data-faces', ''); cx.append(fx); let k0 = '';
    const ver = () => {
      const z = agOdo(a, $('[name=regiao]', m).value), k = JSON.stringify(z); cx.hidden = !z; if (!z || k === k0) return; k0 = k;
      $('span', cx).textContent = `Marcar como realizado no odontograma: ${z.dentes.map(n => n + (z.faces[n] && ['restaurar', 'selante_fazer'].includes(z.tipo) ? ` (${[...z.faces[n]].map(f => Odo.faceLabel(+n, f).toLowerCase()).join(', ')})` : '')).join('; ')}`;
      fx.innerHTML = Object.entries(z.duvida).map(([n, fs]) => `<div class="small" style="margin:8px 0 6px"><b>Dente ${n}:</b> quais faces foram tratadas?</div><div class="chips">${fs.map(f => `<label class="chip"><input type="checkbox" data-skip data-face="${n}|${f}">${Odo.faceLabel(+n, f)}</label>`).join('')}</div>`).join('');
    };
    ['input', 'rasc'].forEach(ev => m.addEventListener(ev, ver)); ver();
  }
  // parcelado: mostra como a cobrança vai ficar antes de lançar
  const cond = () => { const g = n => $(`[name=${n}]`, m).value, v = dinheiro(g('valor')) || 0, n = +g('parcelas') || 1, d = $('[data-cond]', m); d.hidden = !(v > 0 && n > 1); d.innerHTML = d.hidden ? '' : Fin.resumoCobranca(v, n, g('forma'), g('venc') || t, Fin.credito(g('forma')) && g('pago') === '1'); }; ['input', 'change', 'rasc'].forEach(ev => m.addEventListener(ev, cond)); cond();
  const sg = $('[data-sug]', m), tx = $('[name=descricao]', m);
  if (sg) { const u = () => sg.style.display = tx.value.trim() ? 'none' : ''; tx.addEventListener('input', u); m.addEventListener('rasc', u); $('button', sg).onclick = () => { tx.value = agSugestao(a, p); tx.dispatchEvent(new Event('input', { bubbles: true })); tx.focus(); }; }
  if (clin) {
    prop.forEach(x => App.addProdRow(m, x));
    const it = $('[name=interTxt]', m), houve = () => { it.hidden = $('[name=inter]:checked', m)?.value !== 'sim'; }; m.addEventListener('change', e => { houve(); if (e.target.name === 'inter' && !it.hidden) it.focus(); }); m.addEventListener('rasc', houve);
    const cx = $('[data-falta]', m), pinta = () => { const l = agFalta(a, pac(a.pacienteId), App.readProdRows(m, true), $('[name=regEvol]', m)?.checked && !$('[name=inter]:checked', m), $('[name=regEvol]', m)?.checked && pr.some(i => Odo.tipoDe(proc(i)?.nome || '')) && !Odo.dentesDe($('[name=regiao]', m).value).length); cx.hidden = !l.length; cx.innerHTML = l.length ? `${icon('alert')}<div class="grow"><b>Ainda falta neste atendimento</b> <span class="small">(dá para finalizar assim mesmo)</span>${l.map(([k, t, b, d, tp]) => `<div class="agx-fl" ${k === 'lote' ? 'data-semlote' : ''}><span>${esc(t)}</span><button type="button" class="btn sm" data-ir="${k}" data-d="${esc(d || '')}" data-tp="${esc(tp || '')}">${b}</button></div>`).join('')}</div>` : ''; };
    ['change', 'rasc'].forEach(ev => m.addEventListener(ev, () => setTimeout(pinta))); pinta();
    cx.onclick = e => {
      const b = e.target.closest('[data-ir]'); if (!b) return; const { ir, d, tp } = b.dataset, pid = a.pacienteId;
      if (ir === 'inter') return $('[name=inter]', m).closest('.fld').scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (ir === 'lote') return App.agLote(b, id, d);
      if (ir === 'dente') { const c = $('[name=regiao]', m); c.scrollIntoView({ block: 'center' }); return c.focus(); }
      if (ir === 'doMapa') { agPropostos(a, ja).filter(x => x.produtoId === d).forEach(x => App.addProdRow(m, x)); m.dispatchEvent(new Event('change')); return $('#prodRows', m).lastElementChild?.scrollIntoView({ block: 'center' }); }
      if (ir === 'prod') { let l = $$('#prodRows .item-row', m).find(r => { const s = $('select', r).value; return !s || agInjetavel(DB.get('products', s)) && !$('[name=pr_lote]', r).value.trim(); }); if (!l) { App.addProdRow(m); l = $('#prodRows', m).lastElementChild; } l.scrollIntoView({ block: 'center' }); $($('select', l).value ? '[name=pr_lote]' : 'select', l).focus(); return; }
      App.agVai(m, id, () => ir === 'anam' ? Anam.abrir(pid) : ir === 'termo' ? Docs.edit(d || null, pid, tp) : Face.edit(pid, null, { pacienteId: pid, data: a.data, obs: '', pontos: [] }));
    };
  }
  // rascunho das linhas: guarda também o que o app tinha proposto. Linha em que ninguém mexeu dá lugar à proposta de agora (o mapa pode ter mudado); a mexida e a tirada ficam como a pessoa deixou
  const r0 = clin ? App.readProdRows(m, true) : [], js = JSON.stringify, junta = x => {
    if (Array.isArray(x)) return x; const antes = (x?.p || []).map(js), mex = (x?.l || []).filter(y => !antes.includes(js(y))), nv = r0.filter(y => !mex.some(z => z.produtoId === y.produtoId) && !(antes.includes(js(y)) && !(x?.l || []).some(z => js(z) === js(y)))); return [...nv, ...mex];
  };
  RascF.ligar(m, 'finalizar', id, { manter: true, recomecar: () => App.finishAppt(id), ...(clin ? { extra: () => ({ l: App.readProdRows(m, true), p: r0 }), voltar: x => { $('#prodRows', m).innerHTML = ''; junta(x).forEach(x => App.addProdRow(m, x)); } } : {}) });
};
App.addProdRow = (m, r = {}) => {
  const box = $('#prodRows', m); const d = document.createElement('div'); d.className = 'item-row agx-prod';
  d.innerHTML = `${F.select('Produto', 'pr_id', prodOptions(r.produtoId), r.produtoId, { empty: '— produto —', attrs: 'data-skip' })}${F.input('Lote', 'pr_lote', r.lote || '', { attrs: 'data-skip list="lotes-' + uid() + '"' })}${F.input('Qtd', 'pr_qtd', r.qtd === '' || r.qtd === 0 ? '' : r.qtd || 1, { type: 'number', attrs: 'data-skip step="0.01" min="0"' })}<button type="button" class="btn icon ghost" aria-label="Remover produto" onclick="const m=this.closest('.modal');this.parentNode.remove();m?.dispatchEvent(new Event('change'))">${icon('trash', 18)}</button><small class="agx-tem"></small>`;
  $$('[name]', d).forEach(i => i.setAttribute('data-skip', ''));
  d.setAttribute('data-skip', '');
  const sel = $('select', d), lot = $('[name=pr_lote]', d);
  const dl = document.createElement('datalist'); dl.id = lot.getAttribute('list'); d.appendChild(dl);
  let auto = ''; // lote preenchido sozinho: troca junto com o produto
  sel.onchange = () => { const p = DB.get('products', sel.value); dl.innerHTML = (p?.lotes || []).filter(l => l.qtd > 0 && l.lote).map(l => `<option value="${esc(l.lote)}">${esc(l.lote)} · ${l.validade && l.validade < todayISO() ? 'VENCIDO em' : 'val'} ${fmtDate(l.validade)} · ${numBR(l.qtd)}</option>`).join(''); const l1 = (p?.lotes || []).filter(l => l.qtd > 0 && !(l.validade && l.validade < todayISO())).sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9'))[0]; if (!lot.value || lot.value === auto) lot.value = auto = l1?.lote || ''; $('.agx-tem', d).textContent = p ? `Pode usar ${Op.qt(Est.util(p), p.unidade)}` : ''; };
  if (r.produtoId) sel.onchange(); if (r.semLote) lot.value = '';
  box.appendChild(d);
};
// linha que seria ignorada na baixa (lote sem produto, produto sem quantidade): avisa, não deixa salvar e oferece cadastrar o produto ali mesmo
App.prodConfere = async m => {
  const ls = $$('#prodRows .item-row', m).map(el => ({ el, id: $('select', el).value, lote: $('[name=pr_lote]', el).value.trim(), qtd: num($('[name=pr_qtd]', el).value) })), ruim = ls.filter(x => x.id ? !(x.qtd > 0) : x.lote); ls.forEach(x => x.el.classList.toggle('falta', ruim.includes(x))); if (!ruim.length) return true;
  const sem = ruim.find(x => !x.id), txt = ruim.map(x => x.id ? `<b>${esc(DB.get('products', x.id)?.nome || 'Produto')}</b>: informe a quantidade usada, maior que zero.` : `Lote <b>${esc(x.lote)}</b>: falta escolher o produto.`).join('<br>'), foco = x => { const i = $(x.id ? '[name=pr_qtd]' : 'select', x.el); i.scrollIntoView({ block: 'center' }); i.focus(); };
  if (!sem || !Perfil.pode('estoque')) { await UI.confirm(`${txt}<br><br>Nada foi salvo ainda.`, { title: 'Complete os produtos usados', ok: 'Completar', cancel: 'Voltar' }); foco(ruim[0]); return false; }
  if (!(await UI.confirm(`${txt}<br><br>Nada foi salvo ainda. Se o produto não está na lista, cadastre agora: esta janela continua aberta.`, { title: 'Complete os produtos usados', ok: 'Cadastrar produto', cancel: 'Escolher na lista' }))) { foco(sem); return false; }
  const antes = new Set(DB.all('products').map(p => p.id)); App.editProduct(null, { _gs1: { lote: sem.lote } });
  // quando a última janela do estoque fechar, o produto novo já aparece escolhido na linha
  const volta = () => { const f = $('#modals .overlay:last-child .modal'); if (f && f !== m) { const o = f._onClose; f._onClose = () => { o?.(); setTimeout(volta); }; return; } if (!m.isConnected) return; const nv = DB.all('products').find(p => !antes.has(p.id)); ls.forEach(x => { const s = $('select', x.el), v = x === sem && nv ? nv.id : s.value; s.innerHTML = `<option value="">— produto —</option>${prodOptions(v).map(([i, l]) => `<option value="${esc(i)}" ${i === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}`; if (x === sem && nv) { s.onchange(); x.el.classList.remove('falta'); m.dispatchEvent(new Event('change')); } }); }; volta();
  return false;
};
// todas: também as linhas ainda incompletas (para o rascunho)
App.readProdRows = (m, todas) => $$('#prodRows .item-row', m).map(r => ({ produtoId: $('select', r).value, lote: $('[name=pr_lote]', r).value.trim(), qtd: num($('[name=pr_qtd]', r).value) })).filter(x => todas ? x.produtoId || x.lote : x.produtoId && x.qtd > 0).map(x => ({ ...x, nome: DB.get('products', x.produtoId)?.nome, ...(DB.get('products', x.produtoId)?.unidade ? { medida: DB.get('products', x.produtoId).unidade } : {}) }));

/* ---------- exemplos ---------- */
DEMO_EXTRA.push((ps, t) => {
  const ids = ps.map(p => p.id), hj = DB.all('appointments').filter(a => a.data === t && a.status === 'Confirmado' && ids.includes(a.pacienteId)).sort((a, b) => a.hora.localeCompare(b.hora)), ha = n => new Date(Date.now() - n * 6e4).toISOString();
  if (hj[0]) Agenda.gravar(hj[0].id, { status: 'Em atendimento', chegouEm: ha(34), inicioEm: ha(22) }); if (hj[1]) Agenda.gravar(hj[1].id, { chegouEm: ha(9) });
  const P = n => DB.all('procedures').find(p => p.nome.startsWith(n))?.id;
  [[7, 'Limpeza de pele', [2, 4], 'tarde', 'alta', 'Pode vir no mesmo dia'], [10, 'Restauração em resina', [], 'manha', 'normal', ''], [4, 'Toxina botulínica — terço', [5, 6], '', 'normal', 'Quer antecipar o horário']].forEach(([i, n, dias, periodo, prioridade, obs], k) => ps[i] && DB.put('waitlist', { pacienteId: ps[i].id, procedimentos: [P(n)].filter(Boolean), dias, periodo, prioridade, obs, status: 'aguardando', criadoEm: addDays(t, -9 + k * 3) }));
});
