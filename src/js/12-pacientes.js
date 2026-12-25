/* ======================= PACIENTES ======================= */
ICONS.pacGrade = '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>';
ICONS.pacUnir = '<path d="M6 3v4c0 4 6 4 6 8v6M18 3v4c0 4-6 4-6 8"/><path d="m9 18 3 3 3-3"/>';
ICONS.pacArquivar = '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v11h14V9M10 13h4"/>';
ICONS.pacRemedio = '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6"/>';
ICONS.pacTablet = '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M11 18.5h2"/>';

/* Campos que ligam registros ao paciente ficam em pacienteId; o financeiro e a rastreabilidade de estoque nunca são apagados. */
const PAC_APAGA = { appointments: ['agendamento', 'agendamentos'], records: ['evolução', 'evoluções'], documents: ['documento', 'documentos'], facemaps: ['mapa facial', 'mapas faciais'], budgets: ['orçamento', 'orçamentos'], plans: ['plano de tratamento', 'planos de tratamento'], perio: ['periograma', 'periogramas'], packages: ['pacote de sessões', 'pacotes de sessões'], labs: ['pedido de laboratório', 'pedidos de laboratório'], waitlist: ['lugar na lista de espera', 'lugares na lista de espera'], tasks: ['tarefa', 'tarefas'], surveys: ['pesquisa de satisfação', 'pesquisas de satisfação'] };
const PAC_SEXO = { F: 'Feminino', M: 'Masculino', O: 'Outro' };
const pacPl = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
const pacHa = d => { const n = diffDays(d, todayISO()); if (n < 0) { const m = -n; return m === 1 ? 'amanhã' : m < 60 ? `em ${m} dias` : `em ${Math.round(m / 30.4)} meses`; } return n === 0 ? 'hoje' : n === 1 ? 'ontem' : n < 60 ? `há ${n} dias` : n < 730 ? `há ${Math.round(n / 30.4)} meses` : `há ${Math.floor(n / 365)} anos`; };
const pacTel = v => { let d = digits(v); if (d.length > 11 && d.startsWith('55')) d = d.slice(2); return d.length >= 8 ? d : ''; };
const pacMenor = p => !!p.nascimento && idade(p.nascimento) < 18;

const Pacs = {
  POR_VEZ: 60, limite: 60, y: 0, lista: [],
  FILTROS: [['todos', 'Ativos'], ['retorno', 'Sem retorno'], ['devedores', 'Em aberto'], ['aniv', 'Aniversariantes'], ['inativos', 'Arquivados']],
  ORDEM: [['nome', 'Nome (A–Z)'], ['visita', 'Visita mais recente'], ['ausente', 'Mais tempo sem vir'], ['saldo', 'Maior saldo'], ['novo', 'Cadastro mais novo']],
  /* Uma passada só por coleção: mantém a lista rápida com milhares de pacientes. */
  indice() {
    const t = todayISO(), ult = {}, prox = {}, saldo = {};
    DB.all('appointments').forEach(a => {
      if (!a.pacienteId) return;
      if (a.status === 'Atendido') { if (!ult[a.pacienteId] || ult[a.pacienteId] < a.data) ult[a.pacienteId] = a.data; }
      else if (a.data >= t && !['Cancelado', 'Faltou'].includes(a.status) && (!prox[a.pacienteId] || prox[a.pacienteId] > a.data)) prox[a.pacienteId] = a.data;
    });
    DB.all('transactions').forEach(x => { if (x.pacienteId && x.tipo === 'receita' && !x.pagoEm) saldo[x.pacienteId] = (saldo[x.pacienteId] || 0) + (Number(x.valor) || 0); });
    return { ult, prox, saldo };
  },
  _txt: new WeakMap(),
  texto(p) {
    const c = this._txt.get(p); if (c && c.em === p.atualizadoEm) return c;
    const o = { em: p.atualizadoEm, s: norm([p.nome, p.apelido, p.email, p.responsavel, ...(p.tags || [])].join(' ')), n: [p.cpf, p.celular, p.telefone2, p.responsavelTel].map(digits).join(' ') };
    this._txt.set(p, o); return o;
  },
  busca(ps, q) {
    q = norm(q).trim(); if (!q) return ps;
    const num = /^[\d\s().\-+/]+$/.test(q) ? digits(q) : ''; const termos = q.split(/\s+/);
    return ps.filter(p => { const x = this.texto(p); return num ? x.n.includes(num) || x.s.includes(q) : termos.every(w => x.s.includes(w)); });
  },
  filtrar(ix = this.indice()) {
    const f = state.pacFiltro || 'todos', tag = f.startsWith('tag:') ? f.slice(4) : state.pacTag || '';
    let ps = DB.all('patients').filter(p => f === 'inativos' ? p.ativo === false : p.ativo !== false);
    if (f === 'aniv') { const m = +todayISO().slice(5, 7); ps = ps.filter(p => p.nascimento && +p.nascimento.slice(5, 7) === m); }
    if (f === 'devedores') ps = ps.filter(p => ix.saldo[p.id] > 0);
    if (f === 'retorno') { const lim = addMonths(todayISO(), -(state.pacMeses || 6)); ps = ps.filter(p => !ix.prox[p.id] && (ix.ult[p.id] || p.criadoEm || '') < lim); }
    if (tag) ps = ps.filter(p => (p.tags || []).includes(tag));
    ps = this.busca(ps, state.pacBusca);
    const o = f === 'aniv' && !state.pacOrdem ? 'aniv' : state.pacOrdem || 'nome'; const nome = new Intl.Collator('pt-BR').compare;
    const cmp = { nome: () => 0, visita: (a, b) => (ix.ult[b.id] || '').localeCompare(ix.ult[a.id] || ''), ausente: (a, b) => (ix.ult[a.id] || a.criadoEm || '').localeCompare(ix.ult[b.id] || b.criadoEm || ''), saldo: (a, b) => (ix.saldo[b.id] || 0) - (ix.saldo[a.id] || 0), novo: (a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''), aniv: (a, b) => a.nascimento.slice(5).localeCompare(b.nascimento.slice(5)) }[o];
    this.ix = ix; this.lista = [...ps].sort((a, b) => cmp(a, b) || nome(a.nome || '', b.nome || ''));
    return this.lista;
  },
  linha(p) {
    const ix = this.ix, sd = ix.saldo[p.id] || 0, uv = ix.ult[p.id], px = ix.prox[p.id], al = p.anamnese?.r?.alergia?.v === 'S';
    const aniv = state.pacFiltro === 'aniv' && p.nascimento ? `Faz aniversário dia ${fmtDate(p.nascimento).slice(0, 5)}` : '';
    return `<a class="pac-li" href="#/paciente/${p.id}" onclick="Pacs.y=scrollY">${avatarHTML(p)}
      <div class="pac-li-n"><div class="t">${esc(p.nome)}${al ? `<span class="pac-al" title="Tem alergia">${icon('alert', 14)} Alergia</span>` : ''}</div>
        <div class="s">${[p.nascimento ? idade(p.nascimento) + ' anos' : '', `<span class="nowrap">${esc(p.celular || 'sem telefone')}</span>`].filter(Boolean).join(' · ')}</div>${(p.tags || []).length ? `<div class="pac-tags">${p.tags.slice(0, 3).map(t => `<span class="pill p">${esc(t)}</span>`).join('')}${p.tags.length > 3 ? `<span class="pill">+${p.tags.length - 3}</span>` : ''}</div>` : ''}</div>
      <div class="pac-li-v">${aniv ? `<b>${aniv}</b>` : px ? `<b class="ok-t">Próxima ${fmtDate(px).slice(0, 5)}</b>` : '<span>Sem horário marcado</span>'}<span>${uv ? 'Última ' + pacHa(uv) : 'Ainda não atendido'}</span></div>
      <div class="pac-li-s">${sd > 0 ? `<span class="pill warn">${brl(sd)}</span>` : ''}</div>${icon('right', 18)}</a>`;
  },
  html() {
    if (!this.lista.length) return DB.all('patients').length
      ? `<div class="empty">${icon('search', 36, 1.4)}<div>Nenhum paciente com esse filtro.</div><button class="btn mt" onclick="Pacs.limpar()">Limpar busca e filtros</button></div>`
      : `<div class="empty">${icon('users', 40, 1.4)}<div>Cadastre o primeiro paciente ou traga sua lista de outro programa.</div><div class="btns mt" style="justify-content:center"><button class="btn primary" onclick="App.editPatient()">${icon('plus', 18)} Novo paciente</button><button class="btn" onclick="PacImp.abrir()">${icon('upload', 18)} Importar planilha</button></div></div>`;
    return this.lista.slice(0, this.limite).map(p => this.linha(p)).join('') + (this.lista.length > this.limite ? '<div id="pacMais" class="pac-mais">Carregando mais…</div>' : '');
  },
  conta() { const n = this.lista.length; return `${pacPl(n, 'paciente', 'pacientes')}${state.pacFiltro === 'retorno' ? ` sem vir há mais de ${pacPl(state.pacMeses || 6, 'mês', 'meses')} e sem horário marcado` : ''}`; },
  limpar() { state.pacFiltro = 'todos'; state.pacTag = ''; state.pacBusca = ''; this.limite = this.POR_VEZ; refresh(); },
  filtro(f) { state.pacFiltro = f; this.limite = this.POR_VEZ; refresh(); },
  observar() {
    this._io?.disconnect(); const s = $('#pacMais'); if (!s) return;
    this._io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return; const de = this.limite; this.limite += this.POR_VEZ; s.insertAdjacentHTML('beforebegin', this.lista.slice(de, this.limite).map(p => this.linha(p)).join(''));
      if (this.lista.length <= this.limite) { this._io.disconnect(); s.remove(); }
    }, { rootMargin: '900px' });
    this._io.observe(s);
  },
  menu() {
    const n = this.lista.length;
    UI.modal({ title: 'Lista de pacientes', size: 'sm', body: `<div class="sheet-menu">
      <a href="javascript:void 0" onclick="UI.close();App.exportPatients(true)">${icon('download')}<span>Exportar esta lista (${n})<small class="pac-sub">Só quem aparece no filtro atual, para abrir no Excel</small></span></a>
      <a href="javascript:void 0" onclick="UI.close();App.exportPatients()">${icon('download')}<span>Exportar todos</span></a>
      <a href="javascript:void 0" onclick="UI.close();PacImp.abrir()">${icon('upload')}<span>Importar planilha (CSV)</span></a>
      <a href="javascript:void 0" onclick="UI.close();PacDup.varrer()">${icon('pacUnir')}<span>Procurar cadastros repetidos</span></a></div>` });
  },
};
Pages.pacientes = {
  title: () => 'Pacientes',
  render() {
    const f = state.pacFiltro || 'todos', tag = f.startsWith('tag:') ? f.slice(4) : state.pacTag || ''; Pacs.filtrar();
    const tags = [...new Set([...S().tags, ...DB.all('patients').flatMap(p => p.tags || [])])];
    return `<div class="pac-top">
      <label class="pac-busca">${icon('search', 18)}<input type="search" id="pacSearch" placeholder="Nome, telefone, CPF ou etiqueta" autocomplete="off" value="${esc(state.pacBusca)}" oninput="state.pacBusca=this.value;Pacs.limite=Pacs.POR_VEZ;Pages.pacientes.redraw()"></label>
      <button class="btn icon" onclick="Pacs.menu()" title="Exportar, importar e organizar" aria-label="Exportar, importar e organizar">${icon('more')}</button>
      <button class="btn primary" onclick="App.editPatient()" aria-label="Novo paciente">${icon('plus', 18)} <span>Novo<span class="hide-sm"> paciente</span></span></button></div>
    <div class="pac-filtros">${Pacs.FILTROS.map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="Pacs.filtro('${k}')">${l}</button>`).join('')}</div>
    <div class="pac-ord"><span class="muted small" id="pacConta">${Pacs.conta()}</span>
      ${f === 'retorno' ? `<select aria-label="Tempo sem vir" onchange="state.pacMeses=+this.value;Pacs.filtro('retorno')">${[3, 6, 9, 12, 18, 24].map(m => `<option value="${m}" ${(state.pacMeses || 6) === m ? 'selected' : ''}>Há mais de ${m} meses</option>`).join('')}</select>` : ''}
      <select aria-label="Etiqueta" onchange="if(state.pacFiltro.startsWith('tag:'))state.pacFiltro='todos';state.pacTag=this.value;Pacs.limite=60;refresh()"><option value="">Todas as etiquetas</option>${tags.map(t => `<option ${t === tag ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <select aria-label="Ordenar" onchange="state.pacOrdem=this.value;refresh()">${Pacs.ORDEM.map(([k, l]) => `<option value="${k}" ${(state.pacOrdem || 'nome') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="card pac-lista" id="pacList">${Pacs.html()}</div>`;
  },
  after() { Pacs.observar(); if (Pacs.y) { const y = Pacs.y; Pacs.y = 0; window.scrollTo(0, y); } },
  redraw: debounce(() => { const el = $('#pacList'); if (!el) return; Pacs.filtrar(Pacs.ix); el.innerHTML = Pacs.html(); $('#pacConta').textContent = Pacs.conta(); Pacs.observar(); }, 120),
};
App.exportPatients = filtrada => {
  const ix = Pacs.indice(); const ps = filtrada === true ? Pacs.filtrar(ix) : DB.all('patients');
  if (!ps.length) return UI.toast('Não há pacientes para exportar', 'err');
  const seg = v => /^[=+@\-\t]/.test(String(v ?? '')) ? "'" + v : v; // evita que o Excel interprete o texto como fórmula
  const rows = [['Nome', 'Nascimento', 'Idade', 'Sexo', 'CPF', 'Celular', 'E-mail', 'Cidade', 'Bairro', 'Origem', 'Etiquetas', 'Convênio', 'Aceita WhatsApp', 'Última visita', 'Próxima consulta', 'Saldo a receber']];
  ps.forEach(p => rows.push([p.nome, fmtDate(p.nascimento), idade(p.nascimento), PAC_SEXO[p.sexo] || '', p.cpf, p.celular, p.email, p.endereco?.cidade, p.endereco?.bairro, p.origem, (p.tags || []).join(', '), p.convenio, { S: 'Sim', N: 'Não' }[p.waOk] || '', fmtDate(ix.ult[p.id]), fmtDate(ix.prox[p.id]), numBR(ix.saldo[p.id] || 0)].map(seg)));
  downloadFile(`pacientes-${todayISO()}.csv`, toCSV(rows), 'text/csv');
};

/* ---------- Cadastros repetidos ---------- */
const PacDup = {
  /* forte = quase certeza de ser a mesma pessoa; telefone igual com nome diferente é só um aviso (família). */
  comparar(a, b) {
    const m = []; let forte = false; const nomeIgual = norm(a.nome).trim() === norm(b.nome).trim() && !!a.nome;
    const ca = digits(a.cpf), tel = [a.celular, a.telefone2].map(pacTel).filter(Boolean), tb = [b.celular, b.telefone2].map(pacTel).filter(Boolean);
    const cpfDif = ca.length === 11 && digits(b.cpf).length === 11 && ca !== digits(b.cpf), nascDif = a.nascimento && b.nascimento && a.nascimento !== b.nascimento;
    if (ca.length === 11 && ca === digits(b.cpf)) { m.push('mesmo CPF'); forte = true; }
    const telIgual = tel.some(t => tb.includes(t));
    if (telIgual) { m.push('mesmo telefone'); if (!cpfDif && !nascDif && norm(a.nome).split(' ')[0] === norm(b.nome).split(' ')[0]) forte = true; }
    if (nomeIgual) { m.push('mesmo nome'); if (!cpfDif && !nascDif) forte = true; }
    return m.length ? { p: b, motivos: m, forte } : null;
  },
  achar(d, exceto) { return DB.all('patients').filter(p => p.id !== exceto).map(p => this.comparar(d, p)).filter(Boolean).sort((a, b) => b.forte - a.forte); },
  varrer() {
    const g = {}, pares = [], vistos = new Set(); const ps = DB.all('patients');
    ps.forEach(p => [digits(p.cpf).length === 11 && 'c' + digits(p.cpf), pacTel(p.celular) && 't' + pacTel(p.celular), 'n' + norm(p.nome).trim()].filter(Boolean).forEach(k => (g[k] = g[k] || []).push(p)));
    Object.values(g).filter(l => l.length > 1).forEach(l => l.slice(1).forEach(b => { const a = l[0], k = [a.id, b.id].sort().join(); if (vistos.has(k)) return; vistos.add(k); const c = this.comparar(a, b); if (c) pares.push([a, b, c]); }));
    pares.sort((x, y) => y[2].forte - x[2].forte);
    UI.modal({ title: 'Cadastros repetidos', body: pares.length ? `<p class="muted small" style="margin-top:0">Confira cada par antes de unir. Telefone igual pode ser só alguém da mesma família.</p>${pares.slice(0, 60).map(([a, b, c]) => `<div class="pac-par"><div class="grow"><b>${esc(a.nome)}</b><b>${esc(b.nome)}</b><span class="pill ${c.forte ? 'warn' : ''}">${c.motivos.join(', ')}</span></div><button class="btn" onclick="UI.close();App.mergePatients('${a.id}','${b.id}')">Comparar</button></div>`).join('')}` : empty('Nenhum cadastro repetido encontrado.', 'check') });
  },
};
/* Une dois cadastros: tudo o que é do "sai" passa para o "fica". */
App.mergePatients = (idA, idB) => {
  if (!idB) {
    const m = UI.modal({ title: 'Unir com outro cadastro', body: `<p class="muted small" style="margin-top:0">Procure o outro cadastro de <b>${esc(pac(idA).nome)}</b>.</p><input type="search" placeholder="Nome, telefone ou CPF" data-q><div data-r style="min-height:220px"></div>` });
    const mostra = () => { const q = $('[data-q]', m).value; const sug = q ? Pacs.busca(DB.all('patients'), q) : PacDup.achar(pac(idA), idA).map(x => x.p); $('[data-r]', m).innerHTML = sug.filter(p => p.id !== idA).slice(0, 12).map(p => `<div class="li" onclick="UI.close();App.mergePatients('${idA}','${p.id}')">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">${esc([p.celular, p.cpf, fmtDate(p.nascimento)].filter(Boolean).join(' · '))}</div></div>${icon('right', 18)}</div>`).join('') || (q ? empty('Ninguém encontrado.', 'search') : ''); };
    $('[data-q]', m).oninput = debounce(mostra, 120); mostra(); return;
  }
  let fica = pac(idA), sai = pac(idB); if (!fica || !sai || idA === idB) return;
  const CAMPOS = [['nome', 'Nome'], ['apelido', 'Nome social'], ['nascimento', 'Nascimento'], ['sexo', 'Sexo'], ['cpf', 'CPF'], ['rg', 'RG'], ['celular', 'Celular'], ['telefone2', 'Telefone 2'], ['email', 'E-mail'], ['instagram', 'Instagram'], ['profissao', 'Profissão'], ['responsavel', 'Responsável'], ['emergencia', 'Emergência'], ['convenio', 'Convênio'], ['origem', 'Origem']];
  const mostra = (k, v) => k === 'nascimento' ? fmtDate(v) : k === 'sexo' ? PAC_SEXO[v] || v : v;
  const qtd = p => sum(Object.keys(PAC_APAGA).map(c => DB.all(c).filter(x => x.pacienteId === p.id).length)) + DB.all('transactions').filter(x => x.pacienteId === p.id).length;
  const corpo = () => `<div class="pac-unir-topo"><div class="ok"><small>Fica</small><b>${esc(fica.nome)}</b><span>${pacPl(qtd(fica), 'registro', 'registros')} · desde ${fmtDate(fica.criadoEm) || '—'}</span></div><button class="btn icon" data-troca title="Trocar qual cadastro fica" aria-label="Trocar qual cadastro fica">${icon('refresh', 18)}</button><div><small>Será unido e deixará de existir</small><b>${esc(sai.nome)}</b><span>${pacPl(qtd(sai), 'registro', 'registros')} · desde ${fmtDate(sai.criadoEm) || '—'}</span></div></div>
    ${CAMPOS.filter(([k]) => fica[k] && sai[k] && String(fica[k]) !== String(sai[k])).map(([k, l]) => `<div class="pac-conf"><span>${l}</span><label><input type="radio" name="${k}" value="a" checked> ${esc(mostra(k, fica[k]))}</label><label><input type="radio" name="${k}" value="b"> ${esc(mostra(k, sai[k]))}</label></div>`).join('') || '<p class="muted small">Os dados dos dois cadastros não se contradizem. O que faltar em um será completado com o outro.</p>'}
    <div class="alert warn mt">${icon('alert')}<div>Consultas, evoluções, fotos, documentos, pagamentos e anamneses passam todos para o cadastro que fica. <b>Isso não pode ser desfeito pelo app.</b> Para confirmar, escreva <b>UNIR</b>:<input data-ok data-skip autocapitalize="characters" autocomplete="off" style="margin-top:8px;color:var(--text)"></div></div>`;
  const m = UI.modal({ title: 'Unir cadastros', size: 'lg', body: corpo(), actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Unir cadastros', cls: 'danger', icon: 'pacUnir', onClick: async mm => {
    if (norm($('[data-ok]', mm).value).trim() !== 'unir') { UI.toast('Escreva UNIR para confirmar', 'err'); return false; }
    const f = F.read($('.modal-b', mm)); const esc2 = {}; Object.keys(f).forEach(k => { if (f[k] === 'b') esc2[k] = sai[k]; });
    await Pacs.unir(fica.id, sai.id, esc2); UI.toast('Cadastros unidos'); location.hash = `#/paciente/${fica.id}`; refresh();
  } }] });
  const liga = () => { $('[data-troca]', m).onclick = () => { [fica, sai] = [sai, fica]; $('.modal-b', m).innerHTML = corpo(); liga(); }; }; liga();
};
Pacs.unir = async (ficaId, saiId, escolhas = {}) => {
  const a = clone(pac(ficaId)), b = pac(saiId); const vazio = v => v === undefined || v === null || v === '' || v === false || (typeof v === 'object' && !Object.keys(v).length);
  const guarda = clone(b); delete guarda.foto; delete guarda.anamnese; delete guarda.anamneseHist; delete guarda.odontograma;
  const ans = [a.anamnese, b.anamnese].filter(x => x?.data).sort((x, y) => (y.em || y.data).localeCompare(x.em || x.data));
  const hist = [...(a.anamneseHist || []), ...(b.anamneseHist || []), ...ans.slice(1)].sort((x, y) => (y.em || y.data || '').localeCompare(x.em || x.data || ''));
  const obs = [a.obs, b.obs].filter(Boolean); const criado = [a.criadoEm, b.criadoEm].filter(Boolean).sort()[0];
  const ESPECIAIS = ['id', 'anamnese', 'anamneseHist', 'obs', 'criadoEm', 'ativo', 'waOk', 'waOkEm', 'lgpd', 'lgpdEm', 'usoImagem', 'usoImagemEm', 'unidos', 'atualizadoEm'];
  Object.keys(b).forEach(k => {
    if (ESPECIAIS.includes(k)) return;
    if (vazio(a[k])) a[k] = clone(b[k] ?? '');
    else if (Array.isArray(a[k]) && Array.isArray(b[k])) { const tem = new Set(a[k].map(x => JSON.stringify(x))); b[k].forEach(x => { if (!tem.has(JSON.stringify(x))) a[k].push(clone(x)); }); }
    else if (typeof a[k] === 'object' && typeof b[k] === 'object') Object.keys(b[k]).forEach(j => { if (vazio(a[k][j])) a[k][j] = clone(b[k][j]); });
  });
  // Autorizações: vale a do cadastro que fica; se nele nunca foi perguntado, herda a do outro com a data original.
  [['waOk', 'waOkEm'], ['lgpd', 'lgpdEm'], ['usoImagem', 'usoImagemEm']].forEach(([k, d]) => { if (!a[k] && !a[d] && b[k]) { a[k] = b[k]; a[d] = b[d] || ''; } });
  Object.assign(a, escolhas, { anamnese: ans[0] || a.anamnese || b.anamnese || null, anamneseHist: hist, obs: [...new Set(obs)].join('\n'), criadoEm: criado || todayISO(), ativo: a.ativo !== false || b.ativo !== false });
  a.unidos = [...(a.unidos || []), ...(b.unidos || []), { em: new Date().toISOString(), dados: guarda }];
  DB.put('patients', a);
  COLS.filter(c => !['patients', 'photos', 'settings'].includes(c)).forEach(c => [...DB.all(c)].forEach(x => {
    const s = JSON.stringify(x); if (!s.includes(saiId)) return;
    const n = JSON.parse(s.split(saiId).join(ficaId)); if (n.pacienteNome) n.pacienteNome = a.nome;
    if (n.id !== x.id) { if (DB.get(c, n.id)) n.id = x.id; else DB.del(c, x.id); } // registro cujo código deriva do paciente
    DB.put(c, n);
  }));
  for (const f of await DB.photosOf(saiId)) DB.put('photos', { ...f, pacienteId: ficaId });
  DB.all('patients').filter(x => x.indicadoPorId === saiId).forEach(x => DB.put('patients', { ...x, indicadoPorId: x.id === ficaId ? '' : ficaId, indicadoPor: x.id === ficaId ? '' : a.nome }));
  const kS = Face.rascKey(saiId), kF = Face.rascKey(ficaId), rm = localStorage.getItem(kS); if (rm && !localStorage.getItem(kF)) localStorage.setItem(kF, rm.split(saiId).join(ficaId)); localStorage.removeItem(kS);
  if (Pront.rascunhos[saiId]) { Pront.rascunhos[ficaId] = Pront.rascunhos[ficaId] || { ...Pront.rascunhos[saiId], pacienteId: ficaId }; delete Pront.rascunhos[saiId]; }
  DB.del('patients', saiId);
};
App.archivePatient = id => { const p = pac(id); p.ativo = p.ativo === false; DB.put('patients', p); UI.toast(p.ativo ? 'Paciente ativo de novo' : 'Paciente arquivado. O histórico continua guardado.'); refresh(); };
App.deletePatient = async id => {
  const p = pac(id); const fotos = await DB.photosOf(id);
  const l = Object.entries(PAC_APAGA).map(([c, [um, mt]]) => [DB.all(c).filter(x => x.pacienteId === id).length, um, mt]).filter(x => x[0]); if (fotos.length) l.push([fotos.length, 'foto', 'fotos']);
  if (p.anamnese?.data) l.push([1 + (p.anamneseHist || []).length, 'anamnese', 'anamneses']); if (Object.keys(p.odontograma || {}).length) l.push(['', 'odontograma', '']);
  const nTr = DB.all('transactions').filter(x => x.pacienteId === id).length;
  UI.modal({ title: 'Excluir paciente', size: 'sm', body: `<p style="margin-top:0">Ao excluir <b>${esc(p.nome)}</b>, isto será apagado para sempre, em todos os aparelhos:</p>
    <ul class="pac-perde">${l.map(([n, um, mt]) => `<li>${n === '' ? um : pacPl(n, um, mt)}</li>`).join('')}<li>os dados do cadastro</li></ul>
    ${nTr ? `<p class="muted small">${nTr === 1 ? 'O lançamento financeiro continua' : `Os ${nTr} lançamentos financeiros continuam`} no caixa e nos relatórios.</p>` : ''}
    <div class="alert info">${icon('pacArquivar')}<div>Prontuário precisa ser guardado por anos. Se a pessoa só deixou de vir, prefira <b>arquivar</b>.</div></div>
    <label class="fld"><span>Para excluir mesmo assim, escreva EXCLUIR</span><input data-ok autocomplete="off" autocapitalize="characters"></label>`,
    actions: [{ label: 'Excluir', cls: 'danger', onClick: m => {
      if (norm($('[data-ok]', m).value).trim() !== 'excluir') { UI.toast('Escreva EXCLUIR para confirmar', 'err'); return false; }
      Object.keys(PAC_APAGA).forEach(c => DB.all(c).filter(x => x.pacienteId === id).forEach(x => DB.del(c, x.id))); fotos.forEach(f => DB.del('photos', f.id)); localStorage.removeItem(Face.rascKey(id)); delete Pront.rascunhos[id];
      DB.all('transactions').filter(x => x.pacienteId === id && !x.pacienteNome).forEach(x => DB.put('transactions', { ...x, pacienteNome: p.nome }));
      DB.all('leads').filter(x => x.pacienteId === id).forEach(x => DB.put('leads', { ...x, pacienteId: '' })); DB.all('patients').filter(x => x.indicadoPorId === id).forEach(x => DB.put('patients', { ...x, indicadoPorId: '' })); DB.del('patients', id);
      UI.toast('Paciente excluído'); location.hash = '#/pacientes';
    } }, ...(p.ativo === false ? [] : [{ label: 'Arquivar', cls: 'primary', icon: 'pacArquivar', onClick: () => App.archivePatient(id) }])] });
};

/* ---------- Cadastro ---------- */
App.quickPatient = btn => {
  const sel = btn.closest('.fld').querySelector('select');
  const usar = p => { if (![...sel.options].some(o => o.value === p.id)) sel.insertAdjacentHTML('beforeend', `<option value="${p.id}">${esc(p.nome)}</option>`); sel.value = p.id; sel.dispatchEvent(new Event('change', { bubbles: true })); };
  UI.modal({ title: 'Cadastro rápido', size: 'sm', body: `<div class="form">${F.input('Nome completo *', 'nome', btn.parentElement.querySelector('[type=search]')?.value.replace(/[\d()-]/g, '').trim() || '')}${F.phone('Celular / WhatsApp', 'celular', '')}${F.input('Nascimento', 'nascimento', '', { type: 'date' })}<div data-dup></div></div>`,
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => {
      const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; }
      const d = PacDup.achar(f).find(x => x.forte);
      if (d && !m._novo) { m._novo = true; const cx = $('[data-dup]', m); cx.innerHTML = `<div class="alert warn" style="margin:0">${icon('alert')}<div>Já existe <b>${esc(d.p.nome)}</b> com o ${d.motivos.join(' e ')}.<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-usar>Usar o cadastro existente</button></div><div class="small" style="margin-top:6px">Se for outra pessoa, toque em Salvar de novo.</div></div></div>`; $('[data-usar]', cx).onclick = () => { usar(d.p); UI.close(m); }; return false; }
      usar(DB.put('patients', { ...f, ativo: true, criadoEm: todayISO(), tags: [], endereco: {} })); UI.toast('Paciente cadastrado');
    } }] });
};
App.editPatient = id => {
  const p = id ? clone(pac(id)) : { ativo: true, tags: [], endereco: {}, criadoEm: todayISO() };
  const e = p.endereco || {}, pf = p.prefs || {}; const sec = (t, aberto, html) => `<details class="pac-sec" ${aberto ? 'open' : ''}><summary>${t}${icon('right', 18)}</summary><div class="form">${html}</div></details>`;
  const quando = (v, d) => v && d ? ` <small class="muted">desde ${fmtDate(d)}</small>` : '';
  UI.modal({
    title: id ? 'Editar paciente' : 'Novo paciente', size: 'lg',
    body: `<div data-dup></div><div class="form">
      ${F.input('Nome completo *', 'nome', p.nome, { col: 'c8', attrs: 'autocapitalize="words" autocomplete="off"' })}${F.input('Como prefere ser chamado(a)', 'apelido', p.apelido, { col: 'c4', ph: 'Nome social ou apelido' })}
      ${F.phone('Celular / WhatsApp', 'celular', p.celular, { col: 'c4' })}${F.input('Data de nascimento', 'nascimento', p.nascimento, { type: 'date', col: 'c4' })}${F.input('CPF', 'cpf', p.cpf, { col: 'c4', attrs: 'inputmode="numeric" autocomplete="off" oninput="this.value=maskCPF(this.value)"' })}
      <div class="pac-resp" data-resp><div class="small"><b>Paciente menor de idade.</b> Informe quem responde por ele.</div><div class="form">${F.input('Responsável legal', 'responsavel', p.responsavel, { col: 'c6' })}${F.input('Parentesco', 'responsavelParentesco', p.responsavelParentesco, { col: 'c6', ph: 'Mãe, pai, tutor...' })}${F.input('CPF do responsável', 'responsavelCpf', p.responsavelCpf, { col: 'c6', attrs: 'inputmode="numeric" oninput="this.value=maskCPF(this.value)"' })}${F.phone('Telefone do responsável', 'responsavelTel', p.responsavelTel, { col: 'c6' })}</div></div>
      ${F.select('Pode receber mensagens por WhatsApp?', 'waOk', [['S', 'Sim, autorizou'], ['N', 'Não quer receber']], p.waOk, { col: 'c6', empty: 'Ainda não perguntei' })}${F.select('Sexo', 'sexo', Object.entries(PAC_SEXO), p.sexo, { col: 'c6', empty: '—' })}
      <div>${F.check('Autorizou guardar e usar os dados para o atendimento (LGPD)' + quando(p.lgpd, p.lgpdEm), 'lgpd', p.lgpd)}${F.check('Autorizou divulgar fotos de antes e depois' + quando(p.usoImagem, p.usoImagemEm), 'usoImagem', p.usoImagem)}</div>
      <div class="fld"><span>Etiquetas</span>${F.chips('tags', [...new Set([...S().tags, ...(p.tags || [])])], p.tags || [])}</div></div>
      ${sec('Contato e emergência', p.emergencia || p.emergenciaTel, `${F.input('Em caso de emergência, avisar', 'emergencia', p.emergencia, { col: 'c8', ph: 'Nome e parentesco' })}${F.phone('Telefone de emergência', 'emergenciaTel', p.emergenciaTel, { col: 'c4' })}${F.phone('Telefone 2', 'telefone2', p.telefone2, { col: 'c4' })}${F.input('E-mail', 'email', p.email, { type: 'email', col: 'c4' })}${F.input('Instagram', 'instagram', p.instagram, { col: 'c4', ph: '@' })}`)}
      ${sec('Endereço', e.rua || e.cep, `${F.input('CEP', 'endereco.cep', e.cep, { col: 'c3', attrs: 'inputmode="numeric" oninput="this.value=maskCEP(this.value)" onblur="App.buscaCEP(this)"' })}${F.input('Rua / avenida', 'endereco.rua', e.rua, { col: 'c6' })}${F.input('Número', 'endereco.numero', e.numero, { col: 'c3' })}${F.input('Complemento', 'endereco.complemento', e.complemento, { col: 'c3' })}${F.input('Bairro', 'endereco.bairro', e.bairro, { col: 'c3' })}${F.input('Cidade', 'endereco.cidade', e.cidade, { col: 'c4' })}${F.input('UF', 'endereco.uf', e.uf, { col: 'c2' })}`)}
      ${sec('Preferências', pf.periodo?.length || pf.nota, `<div class="fld"><span>Melhores horários</span>${F.chips('prefs.periodo', ['Manhã', 'Tarde', 'Fim do dia', 'Sábado'], pf.periodo || [])}</div>${F.select('Prefere contato por', 'prefs.canal', ['WhatsApp', 'Ligação', 'E-mail'], pf.canal, { col: 'c4', empty: '—' })}${F.input('Para deixar o atendimento mais confortável', 'prefs.nota', pf.nota, { col: 'c8', ph: 'Ex.: medo de agulha, gosta de música baixa' })}`)}
      ${sec('Convênio', p.convenio, `${F.input('Convênio / plano', 'convenio', p.convenio, { col: 'c6' })}${F.input('Nº da carteirinha', 'carteirinha', p.carteirinha, { col: 'c6' })}`)}
      ${sec('Outras informações', p.obs, `${F.input('RG', 'rg', p.rg, { col: 'c4' })}${F.input('Profissão', 'profissao', p.profissao, { col: 'c4' })}${F.select('Estado civil', 'estadoCivil', ['Solteiro(a)', 'Casado(a)', 'União estável', 'Divorciado(a)', 'Viúvo(a)'], p.estadoCivil, { col: 'c4', empty: '—' })}${F.select('Como conheceu a clínica', 'origem', S().origens, p.origem, { col: 'c6', empty: '—' })}${F.input('Indicado por', 'indicadoPor', p.indicadoPorId && pac(p.indicadoPorId) ? pac(p.indicadoPorId).nome : p.indicadoPor, { col: 'c6', ph: 'Paciente ou outra pessoa', attrs: 'list="pacIndica" autocomplete="off"' })}<datalist id="pacIndica"></datalist><div class="small" data-indica></div>${F.textarea('Observações', 'obs', p.obs, { rows: 2 })}`)}`,
    onOpen: m => {
      const resp = $('[data-resp]', m), nas = $('[name=nascimento]', m); const menor = () => resp.classList.toggle('hide', !(pacMenor({ nascimento: nas.value }) || p.responsavel)); nas.addEventListener('change', menor); menor();
      const dup = debounce(() => {
        const l = PacDup.achar(F.read(m), id).slice(0, 3); const cx = $('[data-dup]', m);
        cx.innerHTML = l.length ? `<div class="alert ${l[0].forte ? 'warn' : 'info'}">${icon('alert')}<div>${l[0].forte ? 'Parece que este paciente já tem cadastro:' : 'Há cadastro com dado igual:'}${l.map(x => `<div class="pac-dup"><b>${esc(x.p.nome)}</b> (${x.motivos.join(', ')}) <button type="button" class="btn sm" data-ab="${x.p.id}">Abrir ficha</button></div>`).join('')}</div></div>` : '';
        $$('[data-ab]', cx).forEach(b => b.onclick = async () => { if (await UI.confirm('Abrir a outra ficha? O que você digitou aqui não será salvo.', { ok: 'Abrir ficha' })) { UI.close(m); location.hash = '#/paciente/' + b.dataset.ab; } });
      }, 350);
      // Indicação: ao digitar o nome de um paciente do cadastro, guarda também o vínculo com ele.
      const ind = $('[name=indicadoPor]', m), dl = $('#pacIndica', m), av = $('[data-indica]', m); m._ind = p.indicadoPorId || '';
      const liga = digitou => {
        const q = ind.value.trim(); if (digitou) { m._ind = ''; const ig = DB.all('patients').filter(x => x.id !== id && norm(x.nome).trim() === norm(q)); if (q && ig.length === 1) m._ind = ig[0].id; dl.innerHTML = q.length > 1 ? Pacs.busca(DB.all('patients'), q).filter(x => x.id !== id).slice(0, 8).map(x => `<option value="${esc(x.nome)}"></option>`).join('') : ''; if (ig.length > 1) { av.innerHTML = 'Há mais de um paciente com esse nome: ' + ig.map(x => `<button type="button" class="btn sm pac-alvo" data-i="${x.id}">${esc(x.celular || fmtDate(x.nascimento) || x.nome)}</button>`).join(' '); $$('[data-i]', av).forEach(b => b.onclick = () => { m._ind = b.dataset.i; liga(); }); return; } }
        av.innerHTML = m._ind && pac(m._ind) ? `<span class="ok-t">${icon('check', 15)} Paciente do cadastro</span>` : '';
      };
      ind.addEventListener('input', () => liga(true)); liga(!!p.indicadoPor && !p.indicadoPorId);
      ['nome', 'cpf', 'celular'].forEach(n => $(`[name=${n}]`, m).addEventListener('input', dup));
    },
    actions: [{ label: 'Salvar', cls: 'primary', onClick: async m => {
      const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome do paciente', 'err'); $('[name=nome]', m).focus(); return false; }
      const d = !id && PacDup.achar(f).find(x => x.forte);
      if (d && !(await UI.confirm(`Já existe <b>${esc(d.p.nome)}</b> com o ${d.motivos.join(' e ')}. Cadastrar mesmo assim?`, { ok: 'É outra pessoa, cadastrar', title: 'Cadastro repetido?' }))) return false;
      if (f.cpf && !cpfValido(f.cpf) && !(await UI.confirm(`O CPF ${esc(f.cpf)} parece ter um número errado. Salvar assim mesmo?`, { ok: 'Salvar assim mesmo', title: 'Confira o CPF' }))) return false;
      // Data de cada autorização: registrada quando a resposta muda; retirar também fica datado.
      [['waOk', 'waOkEm'], ['lgpd', 'lgpdEm'], ['usoImagem', 'usoImagemEm']].forEach(([k, em]) => { if ((f[k] || '') !== (p[k] || '')) f[em] = todayISO(); });
      const atual = id ? pac(id) : p; // parte do registro atual para não desfazer o que chegou da nuvem enquanto o formulário estava aberto
      const saved = DB.put('patients', { ...atual, ...f, indicadoPorId: f.indicadoPor ? m._ind || '' : '', endereco: { ...(atual.endereco || {}), ...f.endereco }, tags: f.tags || [], prefs: { ...f.prefs, periodo: f.prefs?.periodo || [] } });
      UI.toast(id ? 'Paciente atualizado' : 'Paciente cadastrado'); if (pacMenor(saved) && !saved.responsavel) setTimeout(() => UI.toast('Menor de idade: falta informar o responsável', 'err'), 900);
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

/* ---------- Importar planilha ---------- */
const PacImp = {
  CAMPOS: [['', 'Não importar'], ['nome', 'Nome'], ['celular', 'Celular'], ['telefone2', 'Telefone 2'], ['cpf', 'CPF'], ['nascimento', 'Nascimento'], ['email', 'E-mail'], ['sexo', 'Sexo'], ['rg', 'RG'], ['profissao', 'Profissão'], ['apelido', 'Nome social / apelido'], ['endereco.cep', 'CEP'], ['endereco.rua', 'Rua'], ['endereco.numero', 'Número'], ['endereco.complemento', 'Complemento'], ['endereco.bairro', 'Bairro'], ['endereco.cidade', 'Cidade'], ['endereco.uf', 'UF'], ['responsavel', 'Responsável'], ['convenio', 'Convênio'], ['carteirinha', 'Nº da carteirinha'], ['origem', 'Como conheceu'], ['instagram', 'Instagram'], ['tags', 'Etiquetas'], ['obs', 'Observações']],
  PISTAS: [[/nasc/, 'nascimento'], [/respons/, 'responsavel'], [/^(nome )?(social|apelido)/, 'apelido'], [/e-?mail/, 'email'], [/cpf/, 'cpf'], [/^rg$|identidade/, 'rg'], [/celular|whats|^(tel|telefone|fone|contato)( ?1)?$/, 'celular'], [/tel|fone/, 'telefone2'], [/sexo|genero/, 'sexo'], [/profiss|ocupa/, 'profissao'], [/^cep/, 'endereco.cep'], [/complem/, 'endereco.complemento'], [/bairro/, 'endereco.bairro'], [/cidade|munic/, 'endereco.cidade'], [/^(uf|estado)$/, 'endereco.uf'], [/^(n|no|nº|num|numero)\.?$/, 'endereco.numero'], [/rua|logradouro|endere/, 'endereco.rua'], [/carteir/, 'carteirinha'], [/conven|plano/, 'convenio'], [/origem|conheceu/, 'origem'], [/insta/, 'instagram'], [/etiqueta|tag|grupo/, 'tags'], [/obs|anota|nota/, 'obs'], [/nome|paciente|cliente/, 'nome']],
  ler(txt) {
    txt = txt.replace(/^\uFEFF/, ''); const l1 = txt.split(/\r?\n/, 1)[0]; const sep = [';', '\t', ','].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
    const out = []; let row = [], v = '', asp = false;
    for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (asp) { if (c === '"') { if (txt[i + 1] === '"') { v += '"'; i++; } else asp = false; } else v += c; } else if (c === '"' && !v) asp = true; else if (c === sep) { row.push(v); v = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(v); out.push(row); row = []; v = ''; } else v += c; }
    if (v || row.length) { row.push(v); out.push(row); }
    return out.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean));
  },
  data(s) {
    let m = String(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); let y, mo, d;
    if (m) [, y, mo, d] = m; else { m = String(s).match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})/); if (!m) return ''; [, d, mo, y] = m; if (y.length === 2) y = +y > +todayISO().slice(2, 4) ? '19' + y : '20' + y; }
    const r = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return iso(parseISO(r)) === r && r <= todayISO() && y > 1900 ? r : '';
  },
  async abrir() {
    const [arq] = await pickFiles('.csv,.txt,text/csv,text/plain'); if (!arq) return;
    if (/\.xlsx?$/i.test(arq.name)) return UI.toast('No Excel, use Arquivo > Salvar como > CSV e escolha esse arquivo', 'err');
    const buf = await arq.arrayBuffer(); let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { txt = new TextDecoder('windows-1252').decode(buf); }
    this.mapear(this.ler(txt));
  },
  mapear(linhas) {
    if (linhas.length < 2) return UI.toast('A planilha precisa ter uma linha de títulos e pelo menos um paciente', 'err');
    this.cab = linhas[0]; this.linhas = linhas.slice(1); const usados = new Set();
    this.mapa = this.cab.map(h => { const n = norm(h).trim(); let k = (this.PISTAS.find(([re, c]) => re.test(n) && !usados.has(c)) || [])[1] || ''; if (k) usados.add(k); return k; });
    const m = UI.modal({ title: 'Importar pacientes', size: 'lg', body: `<p class="muted small" style="margin-top:0">Confira se cada coluna da planilha foi ligada ao campo certo.</p><div class="pac-mapa">${this.cab.map((h, i) => `<label><span><b>${esc(h || 'Coluna ' + (i + 1))}</b><small>${esc((this.linhas.find(l => l[i]) || [])[i] || 'vazia')}</small></span><select data-c="${i}">${this.CAMPOS.map(([v, l]) => `<option value="${v}" ${v === this.mapa[i] ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="sec-t mt">Como vai ficar</div><div data-prev></div>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Importar', cls: 'primary', icon: 'check', onClick: async mm => { if (!this.res.novos.length && !this.res.rep.length) { UI.toast('Nenhum paciente para importar', 'err'); return false; } await this.gravar($('[name=rep]:checked', mm)?.value === 'completar'); } }] });
    const prev = () => { this.res = this.analisar(); const { novos, rep, sem, avisos } = this.res; const am = [...novos.map(x => [x, 'Novo', 'ok']), ...rep.map(x => [x.d, 'Já existe', 'warn'])].slice(0, 6);
      $('[data-prev]', m).innerHTML = `<div class="btns" style="margin:10px 0"><span class="pill ok">${pacPl(novos.length, 'novo', 'novos')}</span><span class="pill warn">${rep.length} já ${rep.length === 1 ? 'cadastrado' : 'cadastrados'}</span>${sem ? `<span class="pill err">${pacPl(sem, 'linha', 'linhas')} sem nome (fora)</span>` : ''}${avisos ? `<span class="pill">${pacPl(avisos, 'data não entendida', 'datas não entendidas')} (fica em branco)</span>` : ''}</div>
        ${this.mapa.includes('nome') ? am.map(([d, l, c]) => `<div class="pac-prev"><div class="grow"><b>${esc(d.nome)}</b><span>${esc([d.celular, d.cpf, fmtDate(d.nascimento), d.email].filter(Boolean).join(' · ') || 'só o nome')}</span></div><span class="pill ${c}">${l}</span></div>`).join('') : `<div class="alert err">${icon('alert')}<div>Escolha qual coluna tem o nome do paciente.</div></div>`}
        ${rep.length ? `<div class="pac-rep"><b>Quem já está cadastrado:</b><label class="chk"><input type="radio" name="rep" value="pular" checked> Não mexer</label><label class="chk"><input type="radio" name="rep" value="completar"> Preencher só o que está em branco</label></div>` : ''}`; };
    $$('[data-c]', m).forEach(s => s.onchange = () => { this.mapa[+s.dataset.c] = s.value; if (s.value) $$('[data-c]', m).forEach(o => { if (o !== s && o.value === s.value) { o.value = ''; this.mapa[+o.dataset.c] = ''; } }); prev(); }); prev();
  },
  converter(l) {
    const d = { endereco: {} }; let aviso = false;
    this.mapa.forEach((k, i) => { let v = (l[i] || '').trim(); if (!k || !v) return;
      if (k === 'nascimento') { v = this.data(v); if (!v) aviso = true; }
      else if (k === 'celular' || k === 'telefone2') v = maskPhone(pacTel(v) || v); else if (k === 'cpf') v = maskCPF(digits(v).padStart(11, '0')); else if (k === 'endereco.cep') v = maskCEP(v);
      else if (k === 'sexo') v = { f: 'F', m: 'M' }[norm(v)[0]] || 'O'; else if (k === 'tags') v = v.split(/[,;|]/).map(x => x.trim()).filter(Boolean);
      if (v) setPath(d, k, v); });
    return { d, aviso };
  },
  analisar() {
    const novos = [], rep = []; let sem = 0, avisos = 0; const ix = {};
    const chaves = p => [digits(p.cpf).length === 11 && 'c' + digits(p.cpf), ...[p.celular, p.telefone2].map(t => pacTel(t) && 't' + pacTel(t)), 'n' + norm(p.nome).trim()].filter(Boolean);
    const guarda = p => chaves(p).forEach(k => (ix[k] = ix[k] || []).push(p)); DB.all('patients').forEach(guarda);
    this.linhas.forEach(l => { const { d, aviso } = this.converter(l); if (aviso) avisos++; if (!d.nome) { sem++; return; }
      const e = chaves(d).flatMap(k => ix[k] || []).find(p => PacDup.comparar(d, p)?.forte); if (e) rep.push({ d, p: e }); else { novos.push(d); guarda(d); } });
    return { novos, rep, sem, avisos };
  },
  async gravar(completar) {
    const { novos, rep } = this.res; const ids = [], antes = []; const t = todayISO(); const t0 = $('#toasts'); let n = 0;
    for (const d of novos) { ids.push(DB.put('patients', { tags: [], ...d, ativo: true, criadoEm: t, importadoEm: t }).id); if (++n % 200 === 0) { UI.toast(`${n} de ${novos.length} importados`); await new Promise(r => setTimeout(r)); } }
    if (completar) for (const { d, p } of rep) { if (!p.id || !pac(p.id)) continue; const a = clone(pac(p.id)); let mudou = false; const u = (o, s) => Object.keys(s).forEach(k => { if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) { o[k] = o[k] || {}; u(o[k], s[k]); } else if (!o[k] || (Array.isArray(o[k]) && !o[k].length)) { o[k] = s[k]; mudou = true; } }); u(a, d); if (mudou) { antes.push(clone(pac(p.id))); DB.put('patients', a); } }
    refresh();
    UI.modal({ title: 'Importação concluída', size: 'sm', body: `<p style="margin:0"><b>${pacPl(ids.length, 'paciente novo', 'pacientes novos')}</b>${antes.length ? ` e ${pacPl(antes.length, 'cadastro completado', 'cadastros completados')}` : ''}.${!completar && rep.length ? ` ${pacPl(rep.length, 'já existia e não foi alterado', 'já existiam e não foram alterados')}.` : ''}</p>`,
      actions: [{ label: 'Desfazer importação', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Retirar os pacientes que acabaram de entrar?', { ok: 'Desfazer', danger: true }))) return false; ids.forEach(i => DB.del('patients', i)); antes.forEach(p => DB.put('patients', p)); UI.toast('Importação desfeita'); refresh(); } }, { label: 'Pronto', cls: 'primary' }] });
  },
};

/* ======================= FICHA DO PACIENTE ======================= */
const PTABS = [['resumo', 'Resumo', 'user'], ['anamnese', 'Anamnese', 'clipboard'], ['odontograma', 'Odontograma', 'tooth'], ['periograma', 'Periograma', 'chart'], ['facial', 'Mapa facial', 'face'], ['plano', 'Plano', 'layers'], ['evolucao', 'Evolução', 'history'], ['pacotes', 'Sessões', 'refresh'], ['fotos', 'Fotos', 'camera'], ['documentos', 'Documentos', 'pen'], ['orcamentos', 'Orçamentos', 'file'], ['financeiro', 'Financeiro', 'wallet'], ['agenda', 'Agenda', 'calendar']];
const PT = {};
/* O que a doutora precisa ver antes de encostar no paciente. nivel: err (risco), warn (atenção), info. */
function pacAlertas(p) {
  const r = p.anamnese?.r || {}, a = []; const S1 = k => r[k]?.v === 'S', d = k => (r[k]?.d || '').trim();
  const se = (k, rot, nivel) => { if (S1(k)) a.push({ rot, det: d(k), nivel }); };
  se('alergia', 'Alergia', 'err'); if (S1('alergia') && !d('alergia')) a[0].det = 'perguntar a quê'; se('anestesia', 'Reação à anestesia', 'err');
  se('gestante', 'Gestante ou amamentando', 'err'); se('coagulacao', 'Coagulação / anticoagulante', 'err'); se('cardio', 'Coração', 'err');
  se('hipertensao', 'Pressão alta', 'warn'); se('diabetes', 'Diabetes', 'warn'); se('osteoporose', 'Remédio para os ossos', 'warn'); se('cancer', 'Tratamento de câncer', 'warn'); se('convulsao', 'Convulsões', 'warn'); se('respiratorio', 'Respiratório', 'warn'); se('renal', 'Rins / fígado', 'warn'); se('infecto', 'Doença infecciosa', 'warn'); se('autoimune', 'Autoimune', 'warn'); se('isotretinoina', 'Isotretinoína recente', 'warn'); se('queloide', 'Queloide', 'warn'); se('herpes', 'Herpes labial', 'warn');
  return a;
}
function pacAlertasHTML(p) {
  const a = pacAlertas(p), an = p.anamnese, link = `#/paciente/${p.id}/anamnese`;
  const chip = (nivel, rot, det) => `<a class="pac-chip ${nivel}" href="${link}">${nivel === 'err' ? icon('alert', 16, 2.2) : ''}<b>${rot}</b>${det ? `<span>${esc(det)}</span>` : ''}</a>`;
  let h = a.map(x => chip(x.nivel, x.rot, x.det)).join('');
  if (!an?.data) h += chip('pend', 'Anamnese não preenchida', 'alergias desconhecidas');
  else { if (!an.r?.alergia?.v) h += chip('pend', 'Alergias', 'não informado'); else if (an.r.alergia.v === 'N') h += chip('bom', 'Nega alergias'); const rev = an.origem === 'paciente' && !an.revisadaEm; if (Anam.vencida(p)) h += chip('pend', 'Anamnese antiga', pacHa(an.data) + (rev ? ', falta revisar' : '')); else if (rev) h += chip('pend', 'Anamnese do paciente', 'falta revisar'); }
  if (pacMenor(p)) h += `<a class="pac-chip info" href="javascript:void 0" onclick="App.editPatient('${p.id}')"><b>Menor de idade</b><span>${esc(p.responsavel ? 'resp. ' + p.responsavel : 'sem responsável informado')}</span></a>`;
  return `<div class="pac-chips" aria-label="Alertas clínicos">${h}</div>`;
}
Pages.paciente = {
  title: id => pac(id)?.nome || 'Paciente',
  render(id, tab = 'resumo') {
    const p = pac(id); if (!p) return `${empty('Paciente não encontrado.', 'users')}<div class="center"><a class="btn" href="#/pacientes">Ver todos os pacientes</a></div>`;
    if (!PT[tab]) tab = 'resumo'; const abas = PTABS.filter(([k]) => PT[k]); const pend = !p.anamnese?.data || Anam.vencida(p) || (p.anamnese.origem === 'paciente' && !p.anamnese.revisadaEm);
    return `<div class="pac-head">
      <button class="pac-foto" onclick="App.patientPhoto('${id}')" aria-label="Trocar foto do paciente">${avatarHTML(p, 'lg')}<span>${icon('camera', 14)}</span></button>
      <div class="pac-id"><h2>${esc(p.nome)}${p.apelido ? ` <small>“${esc(p.apelido)}”</small>` : ''}${p.ativo === false ? ' <span class="pill">Arquivado</span>' : ''}</h2>
        <div class="pac-meta">${p.nascimento ? `<span>${idade(p.nascimento)} anos</span>` : ''}${p.celular ? `<a href="tel:${digits(p.celular)}">${esc(p.celular)}</a>` : '<span>sem telefone</span>'}<span class="pac-so-g">${(p.tags || []).map(t => `<span class="pill p">${esc(t)}</span>`).join(' ')}</span></div></div>
      <div class="pac-acoes">
        <button class="btn primary" onclick="App.editRecord('${id}')">${icon('edit', 18)}<span>Evoluir</span></button>
        <button class="btn" onclick="App.newAppt({pacienteId:'${id}'})">${icon('calendar', 18)}<span>Agendar</span></button>
        ${p.celular ? `<button class="btn pac-wa" aria-label="WhatsApp" onclick="Pacs.whats('${id}')">${icon('wa', 18)}<span>WhatsApp</span></button>` : ''}
        <button class="btn icon" onclick="Pacs.mais('${id}')" aria-label="Mais opções">${icon('more')}</button></div></div>
    ${pacAlertasHTML(p)}
    <div class="pac-barra"><nav class="tabs pac-tabs" aria-label="Seções da ficha">${abas.map(([k, l, ic]) => `<a href="#/paciente/${id}/${k}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}>${icon(ic, 17)}<span>${l}</span>${k === 'anamnese' && pend ? '<i class="pac-pt" title="Precisa de atenção"></i>' : ''}</a>`).join('')}</nav>
      <button class="btn icon pac-todas" onclick="Pacs.secoes('${id}','${tab}')" aria-label="Ver todas as seções">${icon('pacGrade', 20)}</button></div>
    <div id="ptab">${PT[tab](p)}</div>`;
  },
  after(id, tab = 'resumo') {
    const n = $('.pac-tabs'), on = n && $('.on', n); if (on) n.scrollLeft = on.offsetLeft - n.clientWidth / 2 + on.offsetWidth / 2;
    const tb = $('.topbar'); if (tb) document.documentElement.style.setProperty('--pac-topo', tb.offsetHeight + 'px');
    if (!pac(id)) return; if (tab === 'fotos') Photos.load(id); if (tab === 'resumo' || !PT[tab]) Pacs.fotosResumo(id);
    PT[tab]?.after?.(pac(id));
  },
};
Pacs.secoes = (id, tab) => UI.modal({ title: 'Seções da ficha', size: 'sm', body: `<div class="pac-grade">${PTABS.filter(([k]) => PT[k]).map(([k, l, ic]) => `<a href="#/paciente/${id}/${k}" class="${k === tab ? 'on' : ''}" onclick="UI.close()">${icon(ic, 24)}<span>${l}</span></a>`).join('')}</div>` });
Pacs.whats = async id => { const p = pac(id); if (p.waOk === 'N' && !(await UI.confirm(`<b>${esc(p.nome)}</b> pediu para não receber mensagens por WhatsApp${p.waOkEm ? ` (registrado em ${fmtDate(p.waOkEm)})` : ''}. Abrir a conversa mesmo assim?`, { ok: 'Abrir mesmo assim', title: 'Não quer receber mensagens' }))) return; openWA(p.celular, `Olá, ${(p.apelido || p.nome || '').split(' ')[0]}! `); };
Pacs.mais = id => { const p = pac(id), it = (ic, l, fn, cls = '') => `<a href="javascript:void 0" class="${cls}" onclick="UI.close();${fn}">${icon(ic)}<span>${l}</span></a>`;
  UI.modal({ title: esc(p.nome), size: 'sm', body: `<div class="sheet-menu">${it('edit', 'Editar cadastro', `App.editPatient('${id}')`)}${it('pacTablet', 'Entregar o aparelho para o paciente responder a anamnese', `Anam.entregar('${id}')`)}${it('camera', 'Trocar foto', `App.patientPhoto('${id}')`)}${it('print', 'Imprimir ficha clínica', `App.printFicha('${id}')`)}${it('pacUnir', 'Unir com outro cadastro', `App.mergePatients('${id}')`)}${it('pacArquivar', p.ativo === false ? 'Reativar paciente' : 'Arquivar paciente', `App.archivePatient('${id}')`)}${it('trash', 'Excluir paciente', `App.deletePatient('${id}')`, 'err-t')}</div>` }); };
App.patientPhoto = async id => { const [f] = await pickFiles(); if (!f) return; try { const foto = await readImage(f, 320, 0.8); const p = pac(id); p.foto = foto; DB.put('patients', p); refresh(); } catch { UI.toast('Não foi possível ler essa imagem', 'err'); } };

/* ---------- Resumo ---------- */
const PacLinha = {
  f: 'tudo', n: 10, pid: '', fotos: [],
  FILTROS: [['tudo', 'Tudo'], ['evolucao', 'Evoluções'], ['consulta', 'Consultas'], ['pagamento', 'Pagamentos'], ['documento', 'Documentos'], ['foto', 'Fotos']],
  itens(p) {
    const t = todayISO(), L = [], do_ = c => DB.all(c).filter(x => x.pacienteId === p.id), comEv = new Set();
    do_('records').forEach(r => { if (r.agendamentoId) comEv.add(r.agendamentoId); L.push({ d: r.data, tipo: 'evolucao', ic: 'edit', t: procNames(r.procedimentos || [r.procedimentoId]) || r.titulo || 'Evolução', s: [r.regiao, r.descricao].filter(Boolean).join(' · '), on: `App.editRecord('${p.id}','${r.id}')` }); });
    do_('appointments').forEach(a => { if (a.data > t || (a.data === t && !['Atendido', 'Faltou', 'Cancelado'].includes(a.status))) return; L.push({ d: a.data, tipo: 'consulta', dup: comEv.has(a.id), ic: 'calendar', t: procNames(a.procedimentos) || 'Consulta', s: a.hora, pill: a.status === 'Atendido' ? '' : statusPill(a.status), on: `App.editAppt('${a.id}')` }); });
    do_('transactions').forEach(x => { if (x.pagoEm) L.push({ d: x.pagoEm, tipo: 'pagamento', ic: 'money', t: x.tipo === 'despesa' ? 'Despesa' : 'Pagamento recebido', s: [x.descricao, x.forma].filter(Boolean).join(' · '), val: brl(x.valor), on: `App.editTrans('${x.id}')` }); });
    do_('documents').forEach(x => L.push({ d: x.data, tipo: 'documento', ic: 'file', t: x.titulo, s: x.assinatura ? 'Assinado' : 'Sem assinatura', on: `Docs.edit('${x.id}')` }));
    do_('budgets').forEach(b => L.push({ d: b.data, tipo: 'documento', ic: 'wallet', t: 'Orçamento', s: (b.itens || []).map(i => i.nome).join(', '), val: brl(Orc.total(b)), pill: Orc.pill(b.status), on: `App.editBudget('${b.id}')` }));
    do_('facemaps').forEach(f => L.push({ d: f.data, tipo: 'evolucao', ic: 'face', t: 'Mapa facial', s: f.produto || '', on: `location.hash='#/paciente/${p.id}/facial'` }));
    if (p.anamnese?.data) [p.anamnese, ...(p.anamneseHist || [])].forEach((a, i) => L.push({ d: a.data, tipo: 'documento', ic: 'clipboard', t: i ? 'Anamnese (versão anterior)' : 'Anamnese', s: a.assinatura ? 'Assinada' : 'Sem assinatura', on: `Anam.ver('${p.id}',${i})` }));
    const g = {}; if (this.pid === p.id) this.fotos.forEach(f => (g[f.data] = g[f.data] || []).push(f)); Object.entries(g).forEach(([d, fs]) => L.push({ d, tipo: 'foto', ic: 'camera', t: pacPl(fs.length, 'foto', 'fotos'), s: [...new Set(fs.map(f => f.categoria))].filter(Boolean).join(', '), th: fs.slice(0, 4).map(f => f.thumb || f.img), on: `location.hash='#/paciente/${p.id}/fotos'` }));
    return L.filter(x => x.d).sort((a, b) => b.d.localeCompare(a.d));
  },
  html(p) {
    const todos = this.itens(p); const L = todos.filter(x => this.f === 'tudo' ? !x.dup : x.tipo === this.f); const dias = [...new Set(L.map(x => x.d))];
    return `<div class="pac-filtros">${this.FILTROS.map(([k, l]) => { const n = k === 'tudo' ? 1 : todos.filter(x => x.tipo === k).length; return `<button class="${this.f === k ? 'on' : ''}" ${n ? '' : 'disabled'} onclick="PacLinha.f='${k}';PacLinha.n=10;PacLinha.draw('${p.id}')">${l}</button>`; }).join('')}</div>
      ${dias.length ? dias.slice(0, this.n).map(d => `<div class="pac-dia"><div class="pac-dia-d"><b>${+d.slice(8)} ${MES_C[+d.slice(5, 7) - 1]}</b><span>${d.slice(0, 4) === todayISO().slice(0, 4) ? pacHa(d) : d.slice(0, 4)}</span></div><div class="pac-dia-l">${L.filter(x => x.d === d).map(x => `<button onclick="${x.on}">${icon(x.ic, 18)}<span class="grow"><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}${x.th ? `<span class="pac-mini">${x.th.map(i => `<img src="${i}" alt="" loading="lazy">`).join('')}</span>` : ''}</span>${x.val ? `<b class="nowrap">${x.val}</b>` : ''}${x.pill || ''}</button>`).join('')}</div></div>`).join('') : empty('Nada registrado ainda. O histórico aparece aqui conforme os atendimentos acontecem.', 'history')}
      ${dias.length > this.n ? `<button class="btn ghost" style="width:100%" onclick="PacLinha.n+=20;PacLinha.draw('${p.id}')">Mostrar mais ${pacPl(Math.min(20, dias.length - this.n), 'dia', 'dias')}</button>` : ''}`;
  },
  draw(pid) { const el = $('#pacLinha'); if (el && pac(pid)) el.innerHTML = this.html(pac(pid)); },
};
Pacs.fotosResumo = async id => {
  const fs = (await DB.photosOf(id)).sort((a, b) => (b.data || '').localeCompare(a.data || '')); if (!location.hash.includes(id)) return; PacLinha.pid = id; PacLinha.fotos = fs; if (fs.length) PacLinha.draw(id);
  const el = $('#pacFotos'); if (el) el.innerHTML = fs.length ? fs.slice(0, 6).map(f => `<a href="#/paciente/${id}/fotos"><img src="${f.thumb || f.img}" alt="${esc(f.categoria || 'Foto')} de ${fmtDate(f.data)}"><span>${fmtDate(f.data).slice(0, 5)}</span></a>`).join('') : `<button class="btn" style="grid-column:1/-1" onclick="Photos.add('${id}')">${icon('camera', 18)} Tirar a primeira foto</button>`;
};
/* Plano de tratamento e orçamento em andamento: o que está mais "vivo" vem primeiro. */
Pacs.andamento = p => {
  const pl = DB.all('plans').filter(x => x.pacienteId === p.id && !/conclu|cancel|arquiv/i.test(x.status || '')).sort((a, b) => (b.data || b.atualizadoEm || '').localeCompare(a.data || a.atualizadoEm || ''))[0];
  const itens = pl && (pl.itens || (pl.fases || pl.etapas || []).flatMap(f => f.itens || [])); if (itens?.length) { const ok = itens.filter(i => i.feito || i.feitoEm || i.concluidoEm || /conclu|realiz|feito/i.test(i.status || '')).length; if (ok < itens.length) return { tab: PT.plano ? 'plano' : 'orcamentos', v: `${ok} de ${itens.length} feitos`, s: pl.titulo || pl.nome || 'Plano de tratamento', pct: ok / itens.length * 100 }; }
  const ord = ['Em tratamento', 'Aprovado', 'Em aberto']; const b = DB.all('budgets').filter(x => x.pacienteId === p.id && ord.includes(x.status)).sort((a, c) => ord.indexOf(a.status) - ord.indexOf(c.status) || c.data.localeCompare(a.data))[0];
  return b ? { tab: 'orcamentos', v: brl(Orc.total(b)), s: `${b.status}${(b.itens || [])[0] ? ' · ' + b.itens[0].nome : ''}` } : null;
};
PT.resumo = p => {
  const e = p.endereco || {}, t = todayISO(), meus = DB.all('appointments').filter(a => a.pacienteId === p.id); if (PacLinha.pid !== p.id) { PacLinha.pid = p.id; PacLinha.fotos = []; PacLinha.f = 'tudo'; PacLinha.n = 10; }
  const prox = meus.filter(a => a.data >= t && !['Cancelado', 'Atendido', 'Faltou'].includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const at = meus.filter(a => a.status === 'Atendido').sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora)), faltas = meus.filter(a => a.status === 'Faltou').length;
  const tr = DB.all('transactions').filter(x => x.pacienteId === p.id && x.tipo === 'receita'), pago = sum(tr.filter(x => x.pagoEm), 'valor'), aber = tr.filter(x => !x.pagoEm), sd = sum(aber, 'valor'), venc = sum(aber.filter(x => x.vencimento && x.vencimento < t), 'valor');
  const an = Pacs.andamento(p), ret = CRM.retornos().filter(r => r.p.id === p.id), meds = Anam.meds(p.anamnese); const kv = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  const bloco = (href, on, rot, val, sub, cls = '', extra = '') => `<${href ? `a href="${href}"` : `button onclick="${on}"`} class="pac-fato ${cls}"><small>${rot}</small><b>${val}</b><span>${sub}</span>${extra}</${href ? 'a' : 'button'}>`;
  const aut = (l, v, em) => `<span class="pill ${v === true || v === 'S' ? 'ok' : v === 'N' ? 'err' : 'warn'}">${l}: ${v === true || v === 'S' ? 'sim' : v === 'N' ? 'não' : 'pendente'}${(v === true || v === 'S' || v === 'N') && em ? ' · ' + fmtDate(em) : ''}</span>`;
  return `<div class="pac-fatos">
    ${prox[0] ? bloco('', `App.editAppt('${prox[0].id}')`, 'Próxima consulta', `${fmtDate(prox[0].data).slice(0, 5)} às ${esc(prox[0].hora)}`, `${esc(procNames(prox[0].procedimentos) || prox[0].status)}${prox.length > 1 ? ` · mais ${prox.length - 1}` : ''}`, 'dest') : bloco('', `App.newAppt({pacienteId:'${p.id}'})`, 'Próxima consulta', 'Nenhuma', 'Toque para agendar', 'vazio')}
    ${bloco(`#/paciente/${p.id}/agenda`, '', 'Última visita', at[0] ? pacHa(at[0].data) : 'Ainda não veio', at[0] ? `${fmtDate(at[0].data)} · ${esc(procNames(at[0].procedimentos) || 'consulta')}` : `cadastro em ${fmtDate(p.criadoEm) || '—'}`)}
    ${an ? bloco(`#/paciente/${p.id}/${an.tab}`, '', 'Em andamento', an.v, esc(an.s), '', an.pct !== undefined ? `<i class="pac-prog"><i style="width:${an.pct}%"></i></i>` : '') : bloco(`#/paciente/${p.id}/orcamentos`, '', 'Em andamento', 'Nada em aberto', 'Plano ou orçamento', 'vazio')}
    ${bloco(`#/paciente/${p.id}/financeiro`, '', 'Saldo a receber', brl(sd), venc > 0 ? `${brl(venc)} em atraso` : sd > 0 ? 'nada em atraso' : `${brl(pago)} já pagos`, venc > 0 ? 'ruim' : sd > 0 ? 'aten' : '')}</div>
  <div class="pac-cols pac-res"><div class="card pac-hist"><h3>${icon('history')} Histórico</h3><div id="pacLinha">${PacLinha.html(p)}</div></div>
    <div class="grid" style="align-content:start">
      ${p.obs || p.prefs?.nota || p.prefs?.periodo?.length ? `<div class="card pac-nota">${p.obs ? `<div class="prewrap">${esc(p.obs)}</div>` : ''}${p.prefs?.nota ? `<div>${icon('heart', 15)} ${esc(p.prefs.nota)}</div>` : ''}${p.prefs?.periodo?.length ? `<div>${icon('clock', 15)} Prefere ${esc(p.prefs.periodo.join(', ').toLowerCase())}</div>` : ''}</div>` : ''}
      ${meds.length ? `<div class="card pac-meds"><h3>${icon('pacRemedio')} Medicamentos em uso</h3>${meds.map(m => `<div class="pac-med"><b>${esc(m.nome)}</b>${m.uso ? `<span>${esc(m.uso)}</span>` : ''}</div>`).join('')}<div class="tiny muted" style="margin-top:8px">Informado na anamnese de ${fmtDate(p.anamnese.data)}</div></div>` : ''}
      <div class="card"><h3>${icon('refresh')} Retornos previstos</h3>${ret.length ? ret.slice(0, 5).map(r => `<div class="pac-ret"><div class="grow"><b>${esc(r.proc.nome)}</b><span>Último em ${fmtDate(r.ultima)}</span></div><span class="pill ${r.dias < 0 ? 'err' : r.dias <= 7 ? 'warn' : ''}">${r.dias < 0 ? 'passou ' + pacHa(r.prox) : pacHa(r.prox)}</span></div>`).join('') + (prox.length ? '' : `<button class="btn mt" style="width:100%" onclick="App.newAppt({pacienteId:'${p.id}'})">${icon('calendar', 18)} Agendar retorno</button>`) : '<div class="muted small">Nenhum retorno para os próximos 30 dias.</div>'}</div>
      <div class="card"><h3>${icon('camera')} <span class="grow">Fotos recentes</span><a class="btn sm ghost pac-alvo" href="#/paciente/${p.id}/fotos">Ver todas</a></h3><div id="pacFotos" class="pac-fotos"></div></div>
      <div class="card"><h3>${icon('user')} <span class="grow">Cadastro</span><button class="btn sm ghost pac-alvo" onclick="App.editPatient('${p.id}')">Editar</button></h3><dl class="kv">
        ${kv('Nascimento', fmtDate(p.nascimento))}${kv('CPF', p.cpf)}${kv('Responsável', p.responsavel && [p.responsavel, p.responsavelParentesco, p.responsavelTel, p.responsavelCpf && 'CPF ' + p.responsavelCpf].filter(Boolean).join(' · '))}${kv('Emergência', [p.emergencia, p.emergenciaTel].filter(Boolean).join(' · '))}
        ${kv('Etiquetas', (p.tags || []).join(', '))}${kv('Convênio', p.convenio && p.convenio + (p.carteirinha ? ' · ' + p.carteirinha : ''))}${kv('E-mail', p.email)}${kv('Instagram', p.instagram)}${kv('Telefone 2', p.telefone2)}${kv('Sexo', PAC_SEXO[p.sexo])}${kv('RG', p.rg)}${kv('Profissão', p.profissao)}${kv('Estado civil', p.estadoCivil)}
        ${kv('Endereço', [e.rua, e.numero, e.complemento, e.bairro, e.cidade && e.cidade + (e.uf ? '/' + e.uf : ''), e.cep].filter(Boolean).join(', '))}${kv('Conheceu por', [p.origem, p.indicadoPor].filter(Boolean).join(' · '))}${kv('Contato por', p.prefs?.canal)}
        <dt>Cliente desde</dt><dd>${fmtDate(p.criadoEm) || '—'} · ${pacPl(at.length, 'atendimento', 'atendimentos')}${faltas ? `, ${pacPl(faltas, 'falta', 'faltas')}` : ''}</dd></dl>
        <div class="btns mt">${aut('Dados', p.lgpd, p.lgpdEm)}${aut('Fotos', p.usoImagem, p.usoImagemEm)}${aut('WhatsApp', p.waOk, p.waOkEm)}</div></div>
    </div></div>`;
};
DEMO_EXTRA.push((ps, t) => {
  const [a, b, c] = ps; if (!c) return;
  Object.assign(a, { apelido: 'Mari', emergencia: 'Paulo (marido)', emergenciaTel: '(91) 98222-1010', waOk: 'S', waOkEm: addDays(t, -60), lgpdEm: addDays(t, -60), usoImagemEm: addDays(t, -60), prefs: { periodo: ['Tarde'], canal: 'WhatsApp', nota: 'Tem receio de agulha; avisar antes de cada passo' } }); DB.put('patients', a);
  DB.put('patients', { nome: 'Davi Costa Lima', sexo: 'M', nascimento: addMonths(t, -12 * 9), celular: a.celular, responsavel: a.nome, responsavelParentesco: 'Mãe', responsavelTel: a.celular, ativo: true, tags: [], endereco: { cidade: 'Belém', uf: 'PA' }, criadoEm: addDays(t, -20), lgpd: true, waOk: 'S', waOkEm: addDays(t, -20) });
});
