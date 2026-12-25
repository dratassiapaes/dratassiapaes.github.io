/* ======================= Shell / navegação ======================= */
const NAV = [
  ['inicio', 'Início', 'home', 'Atendimento'], ['agenda', 'Agenda', 'calendar', 'Atendimento'], ['pacientes', 'Pacientes', 'users', 'Atendimento'], ['orcamentos', 'Orçamentos', 'file', 'Atendimento'], ['tarefas', 'Tarefas', 'tasks', 'Atendimento'],
  ['financeiro', 'Financeiro', 'wallet', 'Gestão'], ['estoque', 'Estoque', 'box', 'Gestão'], ['procedimentos', 'Procedimentos', 'sparkles', 'Gestão'], ['laboratorio', 'Laboratório', 'frasco', 'Gestão'], ['esterilizacao', 'Esterilização', 'shield', 'Gestão'],
  ['crm', 'Relacionamento', 'heart', 'Crescimento'], ['relatorios', 'Relatórios', 'chart', 'Crescimento'],
  ['config', 'Configurações', 'settings', 'Sistema'],
];
const BOTTOM = ['inicio', 'agenda', 'pacientes', 'financeiro'];
const navItens = () => NAV.filter(n => Pages[n[0]]);
const navGrupos = (itens, item, cls) => { let g = ''; return itens.map(n => { const h = n[3] !== g ? `<div class="${cls}">${n[3]}</div>` : ''; g = n[3]; return h + item(n); }).join(''); };
function navBadge(k) {
  const t = todayISO(), b = (n, rot) => n ? `<span class="badge" title="${rot}">${n}<span class="sh-sr"> ${rot}</span></span>` : '';
  if (k === 'crm') return b(DB.all('appointments').filter(a => a.data === addDays(t, 1) && a.status === 'Agendado' && !a.bloqueio).length, 'para confirmar amanhã');
  if (k === 'estoque') return b(DB.all('products').filter(p => Est.st(p) !== 'ok').length, 'produtos pedindo atenção');
  if (k === 'agenda') return b(DB.all('appointments').filter(a => a.data === t && Ini.aberto(a)).length, 'atendimentos restantes hoje');
  if (k === 'tarefas') return b(DB.all('tasks').filter(x => !Ini.tarefaFeita(x) && Ini.tarefaData(x) && Ini.tarefaData(x) <= t).length, 'tarefas para hoje');
  return '';
}
function buildShell() {
  const c = S().clinica, mac = /Mac/.test(navigator.platform);
  $('#app').innerHTML = `<button class="sh-skip" onclick="$('#main').focus()">Ir para o conteúdo</button><aside class="sidebar"><a class="mark" href="#/inicio" aria-label="Início"><img src="${c.logo || ''}" alt="" ${c.logo ? '' : 'hidden'}></a>${c.logoCompleto ? `<a class="brand-full" href="#/inicio"><img src="${c.logoCompleto}" alt="${esc(c.nome)}"></a>` : `<div class="brand"><div class="logo">${c.logo ? `<img src="${c.logo}" alt="">` : icon('tooth', 24)}</div><div style="min-width:0"><b>${esc(c.nome)}</b><small>${esc([c.titulo, c.profissional].join(' ').trim() || 'Odontologia e Estética')}</small></div></div>`}
    <nav class="nav" aria-label="Menu principal">${navGrupos(navItens().filter(n => n[0] !== 'config'), ([k, l, ic]) => `<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${l}</span><span class="nb" data-badge="${k}"></span></a>`, 'nav-g')}</nav>
    <div class="nav nav-fix"><a href="#/config" data-nav="config">${icon('settings')}<span>Configurações</span></a></div><div class="side-foot" data-sync></div></aside>
  <div class="content"><header class="topbar">${c.logo ? `<img class="mlogo" src="${c.logo}" alt="">` : ''}<h1 id="ptitle"></h1>
    <button class="sh-find" onclick="Busca.abrir()" aria-label="Buscar paciente, tela ou ação">${icon('search', 19)}<span>Buscar paciente, tela ou ação</span><kbd>${mac ? '⌘' : 'Ctrl'} K</kbd></button>
    <button class="btn primary sh-new" onclick="App.quickAdd()" aria-label="Novo cadastro">${icon('plus')}<span>Novo</span></button></header>
    <main id="main" tabindex="-1"></main></div>
  <nav class="bottomnav" aria-label="Menu">${BOTTOM.map(k => { const [, l, ic] = NAV.find(n => n[0] === k); return `<a href="#/${k}" data-nav="${k}">${icon(ic, 23)}<span>${l}</span></a>`; }).join('')}<button onclick="App.moreMenu()" data-nav="_more">${icon('menu', 23)}<span>Mais</span></button></nav>`;
}
App.moreMenu = () => UI.modal({ title: 'Menu', size: 'sm', body: `<div class="sheet-menu">${navGrupos(navItens().filter(n => !BOTTOM.includes(n[0])), ([k, l, ic]) => `<a href="#/${k}" onclick="UI.close()">${icon(ic)}<span style="flex:1">${l}</span>${navBadge(k)}${icon('right', 16)}</a>`, 'grp')}</div><div class="small muted mt" data-sync></div>`, onOpen: () => Cloud.setStatus() });

/* ---------- ações rápidas: usadas no botão Novo e na busca ---------- */
const ACOES = [
  ['Agendamento', 'calendar', () => App.newAppt(), 'novo agendamento agendar marcar consulta horario'],
  ['Paciente', 'user', () => App.editPatient(), 'novo paciente cadastrar cadastro'],
  ['Orçamento', 'file', () => App.editBudget(), 'novo orcamento plano de tratamento'],
  ['Receita', 'up', () => App.editTrans(null, { tipo: 'receita' }), 'nova receita receber entrada dinheiro pagamento'],
  ['Despesa', 'down', () => App.editTrans(null, { tipo: 'despesa' }), 'nova despesa pagar conta saida'],
  ['Bloqueio de horário', 'lock', () => App.newBlock(), 'bloquear horario almoco folga'],
  ['Produto', 'box', () => App.editProduct(), 'novo produto estoque material'],
  ['Procedimento', 'sparkles', () => App.editProc(), 'novo procedimento servico preco'],
];
App.quickAdd = () => UI.modal({ title: 'Novo', size: 'sm', body: `<div class="qa">${ACOES.map(([l, ic], i) => `<button onclick="UI.close();ACOES[${i}][2]()">${icon(ic, 26)}${l}</button>`).join('')}</div>` });

/* ---------- busca global ---------- */
const Busca = {
  itens: [], sel: 0,
  abrir() {
    if ($('.sh-pal')) return;
    const ov = document.createElement('div'); ov.className = 'overlay sh-pal';
    ov.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="Busca"><div class="top">${icon('search')}<input type="search" role="combobox" aria-expanded="true" aria-controls="palRes" aria-label="Buscar" placeholder="Nome, celular, tela ou ação" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="btn ghost" data-f>Fechar</button></div><div class="res" id="palRes" role="listbox"></div></div>`;
    const box = ov.firstElementChild, inp = $('input', ov); box._volta = document.activeElement;
    $('[data-f]', ov).onclick = () => UI.close(box);
    ov.onclick = e => { if (e.target === ov) UI.close(box); };
    ov.addEventListener('keydown', e => {
      UI.prendeFoco(e, box);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); this.marcar((this.sel + (e.key === 'ArrowDown' ? 1 : -1) + this.itens.length) % (this.itens.length || 1), true); }
      if (e.key === 'Enter' && e.target === inp) { e.preventDefault(); this.ir(this.sel); }
    });
    const res = $('.res', ov);
    res.onclick = e => { const o = e.target.closest('.o'); if (o) this.ir(+o.dataset.n); };
    res.onpointermove = e => { const o = e.target.closest('.o'); if (o && e.pointerType === 'mouse' && +o.dataset.n !== this.sel) this.marcar(+o.dataset.n); };
    inp.oninput = () => this.listar(inp.value);
    $('#modals').appendChild(ov); document.documentElement.classList.add('tem-modal'); inp.focus(); this.listar('');
  },
  ir(n) { const x = this.itens[n]; if (!x) return; UI.close($('.sh-pal .box')); x.f(); },
  marcar(n, rolar) { this.sel = n; $$('.sh-pal .o').forEach((o, i) => { o.setAttribute('aria-selected', i === n); if (i === n) { $('.sh-pal input').setAttribute('aria-activedescendant', o.id); if (rolar) o.scrollIntoView({ block: 'nearest' }); } }); },
  listar(txt) {
    const q = norm(txt).trim(), dq = digits(txt), t = todayISO(), gs = [], ps = q.split(/\s+/), bate = s => { const n = norm(s); return ps.every(w => n.includes(w)); };
    const vai = h => () => { location.hash = '#/' + h; };
    const pI = p => ({ av: avatarHTML(p), b: esc(p.nome), s: esc([p.celular, p.ativo === false ? 'arquivado' : ''].filter(Boolean).join(' · ') || 'Sem celular'), f: vai('paciente/' + p.id) });
    const aI = ([l, ic, f]) => ({ ic, b: (/^(Receita|Despesa)$/.test(l) ? 'Nova ' : 'Novo ') + l.toLowerCase(), f });
    if (!q) {
      const vis = new Set(), hoje = DB.all('appointments').filter(a => a.data === t && !a.bloqueio && a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora)).map(a => pac(a.pacienteId)).filter(p => p && !vis.has(p.id) && vis.add(p.id));
      gs.push(['Pacientes de hoje', hoje.slice(0, 5).map(pI)], ['Ações rápidas', ACOES.slice(0, 5).map(aI)]);
    } else {
      const ini = p => norm(p.nome).startsWith(q) ? 0 : 1;
      const pp = DB.all('patients').filter(p => bate(p.nome) || (dq.length > 2 && (digits(p.celular).includes(dq) || digits(p.cpf).includes(dq)))).sort((a, b) => ini(a) - ini(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
      gs.push(['Pacientes', pp.slice(0, 6).map(pI)]);
      if (pp.length === 1) gs.push([esc(pp[0].nome.split(' ')[0]), [{ ic: 'calendar', b: 'Agendar horário', f: () => App.newAppt({ pacienteId: pp[0].id }) }, { ic: 'wa', b: 'Abrir WhatsApp', f: () => openWA(pp[0].celular, '') }, { ic: 'file', b: 'Fazer orçamento', f: () => App.editBudget(null, { pacienteId: pp[0].id }) }]]);
      gs.push(['Ações rápidas', ACOES.filter(a => bate(a[0] + ' ' + a[3])).map(aI)]);
      gs.push(['Telas', navItens().filter(n => bate(n[1])).map(([k, l, ic]) => ({ ic, b: l, f: vai(k) }))]);
      gs.push(['Procedimentos', DB.all('procedures').filter(p => p.ativo !== false && bate(p.nome)).slice(0, 5).map(p => ({ ic: 'sparkles', b: esc(p.nome), s: `${brl(p.preco)} · ${+p.duracao || 0} min`, f: () => App.editProc(p.id) }))]);
      if (!pp.length && /[a-z]{2}/.test(q)) gs.push(['Cadastrar', [{ ic: 'plus', b: `Cadastrar paciente “${esc(txt.trim())}”`, f: () => { App.editPatient(); const i = $('#modals .overlay:last-child [name=nome]'); if (i) i.value = txt.trim(); } }]]);
    }
    this.itens = []; let n = 0;
    $('.sh-pal .res').innerHTML = gs.filter(g => g[1].length).map(([g, l]) => `<div class="g" role="presentation">${g}</div>` + l.map(x => { this.itens.push(x); return `<div class="o" role="option" id="palo${n}" data-n="${n++}">${x.av || `<span class="i">${icon(x.ic, 19)}</span>`}<span class="t"><b>${x.b}</b>${x.s ? `<small>${x.s}</small>` : ''}</span><span class="ent">Enter</span></div>`; }).join('')).join('') || empty('Nada encontrado.', 'search');
    this.marcar(0);
  },
};
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && !$('.lock')) { e.preventDefault(); const p = $('.sh-pal .box'); p ? UI.close(p) : $('#modals .overlay') || Busca.abrir(); } });

let lastPage = '';
function render() {
  const h = location.hash.replace(/^#\/?/, '') || 'inicio'; const [page, ...args] = h.split('/');
  const P = Pages[page] || Pages.inicio; let falha = false;
  try { $('#main').innerHTML = P.render(...args); }
  catch (e) { falha = true; console.error('tela ' + page, e); $('#main').innerHTML = `<div class="card">${empty('Não foi possível abrir esta tela. Seus dados continuam salvos.', 'alert')}<div class="btns" style="justify-content:center"><button class="btn" onclick="render()">Tentar de novo</button><a class="btn primary" href="#/inicio">Voltar ao início</a></div></div>`; }
  let tit = NAV.find(n => n[0] === page)?.[1] || 'Início'; try { tit = P.title(...args); } catch {}
  if (page === 'paciente') $('#ptitle').innerHTML = `<a class="sh-volta" href="#/pacientes">${icon('left', 20)}Pacientes</a>`; else $('#ptitle').textContent = tit; document.title = tit + ' · ' + S().clinica.nome;
  const naBarra = BOTTOM.includes(page) || page === 'paciente' || !Pages[page];
  $$('[data-nav]').forEach(a => { const k = a.dataset.nav, on = k === page || (page === 'paciente' && k === 'pacientes') || (!Pages[page] && k === 'inicio') || (k === '_more' && !naBarra); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $$('[data-badge]').forEach(b => b.innerHTML = navBadge(b.dataset.badge));
  if (h !== lastPage) { window.scrollTo(0, 0); lastPage = h; const on = $('.nav a.on'), nv = $('.nav'); if (on && nv && (on.offsetTop < nv.scrollTop || on.offsetTop + on.offsetHeight > nv.scrollTop + nv.clientHeight)) nv.scrollTop = on.offsetTop - nv.clientHeight / 2; }
  if (!falha) P.after?.(...args);
  Cloud.setStatus();
}
function refresh() { const y = window.scrollY; render(); window.scrollTo(0, y); }
function applyTheme() { const t = S().tema; const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#15110d' : '#faf7f2'); }
function ensureSettings() {
  const def = defaultSettings(); let s = DB.get('settings', 'main');
  if (!s) s = def; else { for (const k in def) if (s[k] === undefined) s[k] = def[k]; ['clinica', 'agenda', 'msgs'].forEach(k => s[k] = { ...def[k], ...s[k] }); }
  DB.put('settings', s);
}
function onboarding() {
  UI.modal({ title: 'Bem-vinda, Dra. Tássia', size: 'lg', body: `${S().clinica.logoCompleto ? `<div style="text-align:center;margin-bottom:14px"><img src="${S().clinica.logoCompleto}" style="width:min(360px,80%);height:auto"></div>` : ''}<p style="margin-top:0">Sistema completo para seu consultório de <b>Odontologia e Estética</b>: agenda, prontuário, anamnese, odontograma, mapa facial, fotos de antes e depois, orçamentos, financeiro, estoque com lotes, documentos com assinatura e relacionamento por WhatsApp.</p>
    <div class="form">${F.input('Nome da clínica', 'nome', S().clinica.nome, { col: 'c6' })}${F.input('Seu nome', 'profissional', S().clinica.profissional, { col: 'c6' })}${F.input('CRO', 'cro', S().clinica.cro, { col: 'c6', ph: 'CRO-PA 00000' })}${F.phone('WhatsApp da clínica', 'telefone', S().clinica.telefone, { col: 'c6' })}
    ${F.check('Carregar dados de exemplo para conhecer o sistema (pode apagar depois)', 'demo', false)}</div>
    <div class="alert info mt">${icon('shield')}<div>${Cloud.on() ? 'Seus dados ficam <b>sincronizados na nuvem</b>: acesse do iPad, iPhone ou computador entrando com seu e-mail e senha.' : 'Seus dados e os de seus pacientes ficam <b>somente neste aparelho</b>. Faça backups regulares em Configurações.'}</div></div>`,
    onClose: () => { S().onboarding = true; saveS(); },
    actions: [{ label: 'Começar', cls: 'primary', onClick: m => { const f = F.read(m); const c = S().clinica; if (f.nome) c.nome = f.nome; if (f.profissional) c.profissional = f.profissional; if (f.cro) c.cro = f.cro; if (f.telefone) c.telefone = f.telefone; S().onboarding = true; saveS(); if (f.demo) loadDemo(); buildShell(); render(); } }] });
}
