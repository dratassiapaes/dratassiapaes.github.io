/* ======================= Shell / navegação ======================= */
const NAV = [
  ['inicio', 'Início', 'home', 'Atendimento'], ['agenda', 'Agenda', 'calendar', 'Atendimento'], ['pacientes', 'Pacientes', 'users', 'Atendimento'], ['orcamentos', 'Orçamentos', 'file', 'Atendimento'], ['tarefas', 'Tarefas', 'tasks', 'Atendimento'],
  ['financeiro', 'Financeiro', 'wallet', 'Gestão'], ['estoque', 'Estoque', 'box', 'Gestão'], ['procedimentos', 'Procedimentos', 'sparkles', 'Gestão'], ['laboratorio', 'Laboratório', 'frasco', 'Gestão'], ['esterilizacao', 'Esterilização', 'shield', 'Gestão'],
  ['crm', 'Relacionamento', 'heart', 'Crescimento'], ['relatorios', 'Relatórios', 'chart', 'Crescimento'],
  ['config', 'Configurações', 'settings', 'Sistema'],
];
const BOTTOM = ['inicio', 'agenda', 'pacientes', 'financeiro'];
const navItens = () => NAV.filter(n => Pages[n[0]] && Perfil.podeTela(n[0])).map(n => n[0] === 'financeiro' && !Perfil.pode('financeiro') ? [n[0], 'Receber', ...n.slice(2)] : n); // a recepção sem o financeiro completo só recebe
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
  $('#app').innerHTML = `<button class="sh-skip" onclick="$('#main').focus()">Ir para o conteúdo</button><aside class="sidebar"><a class="mark" href="#/inicio" aria-label="Início"><img src="${esc(c.logo || '')}" alt="" ${c.logo ? '' : 'hidden'}></a>${c.logoCompleto ? `<a class="brand-full" href="#/inicio"><img src="${esc(c.logoCompleto)}" alt="${esc(c.nome)}"></a>` : `<div class="brand"><div class="logo">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : icon('tooth', 24)}</div><div style="min-width:0"><b>${esc(c.nome)}</b><small>${esc([c.titulo, c.profissional].join(' ').trim() || 'Odontologia e Estética')}</small></div></div>`}
    <nav class="nav" aria-label="Menu principal">${navGrupos(navItens().filter(n => n[0] !== 'config'), ([k, l, ic]) => `<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${l}</span><span class="nb" data-badge="${k}"></span></a>`, 'nav-g')}</nav>
    ${Perfil.podeTela('config') ? `<div class="nav nav-fix"><a href="#/config" data-nav="config">${icon('settings')}<span>Configurações</span></a></div>` : '<div class="nav-fix"></div>'}<div class="sh-quem"></div><div class="side-foot" data-sync></div></aside>
  <div class="content"><header class="topbar">${c.logo ? `<img class="mlogo" src="${esc(c.logo)}" alt="">` : ''}<h1 id="ptitle"></h1>
    <button class="sh-find" onclick="Busca.abrir()" aria-label="Buscar paciente, tela ou ação">${icon('search', 19)}<span>Buscar paciente, tela ou ação</span><kbd>${mac ? '⌘' : 'Ctrl'} K</kbd></button>
    <button class="btn sh-new" onclick="App.quickAdd()" aria-label="Novo cadastro">${icon('plus')}<span>Novo</span></button></header>
    <main id="main" tabindex="-1"></main></div>
  <nav class="bottomnav" aria-label="Menu">${BOTTOM.map(k => { const [, l, ic] = navItens().find(n => n[0] === k); return `<a href="#/${k}" data-nav="${k}">${icon(ic, 23)}<span>${l}</span></a>`; }).join('')}<button onclick="App.moreMenu()" data-nav="_more">${icon('menu', 23)}<span>Mais</span></button></nav><button type="button" class="sh-ass" aria-label="Assistente" title="Assistente: toque para abrir, arraste para mudar de lugar">${icon('ia', 30)}</button>`; Perfil.pintar(); Flut.liga();
}
App.moreMenu = () => UI.modal({ title: 'Menu', size: 'sm', body: `${Perfil.ativo() ? `<div class="sh-quem" onclick="event.target.closest('button')&&UI.close()">${Perfil.linha()}</div>` : ''}<div class="sheet-menu"><a href="javascript:void 0" onclick="UI.close();Ass.abrir()">${icon('ia')}<span style="flex:1">Assistente</span>${icon('right', 16)}</a>${navGrupos(navItens().filter(n => !BOTTOM.includes(n[0])), ([k, l, ic]) => `<a href="#/${k}" onclick="UI.close()">${icon(ic)}<span style="flex:1">${l}</span>${navBadge(k)}${icon('right', 16)}</a>`, 'grp')}</div><div class="small muted mt" data-sync></div>`, onOpen: () => Cloud.setStatus() });

/* ---------- ações rápidas: usadas no botão Novo e na busca. O 5º item é a área que a recepção precisa ter liberada ---------- */
const ACOES = [
  ['Agendamento', 'calendar', () => App.newAppt(), 'novo agendamento agendar marcar consulta horario'],
  ['Paciente', 'user', () => App.editPatient(), 'novo paciente cadastrar cadastro'],
  ['Ficha pelo WhatsApp', 'wa', () => Fichas.escolher(), 'enviar ficha questionario anamnese link whatsapp paciente responder formulario'],
  ['Orçamento', 'file', () => App.editBudget(), 'novo orcamento plano de tratamento'],
  ['Lançar recebimento', 'up', () => App.editTrans(null, { tipo: 'receita' }), 'nova receita receber entrada dinheiro pagamento'],
  ['Lançar despesa', 'down', () => App.editTrans(null, { tipo: 'despesa' }), 'nova despesa pagar conta saida', 'financeiro'],
  ['Bloqueio de horário', 'agBloq', () => App.newBlock(), 'bloquear horario almoco folga'],
  ['Produto', 'box', () => App.editProduct(), 'novo produto estoque material'],
  ['Procedimento', 'sparkles', () => App.editProc(), 'novo procedimento servico preco', 'config'],
];
const acoesPode = () => ACOES.filter(a => !a[4] || Perfil.pode(a[4]));
App.quickAdd = () => UI.modal({ title: 'Novo', size: 'sm', body: `<div class="qa">${acoesPode().map(a => `<button onclick="UI.close();ACOES[${ACOES.indexOf(a)}][2]()">${icon(a[1], 26)}${a[0]}</button>`).join('')}</div>` });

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
    const aI = ([l, ic, f]) => ({ ic, b: /^Lançar/.test(l) ? l : 'Novo ' + l.toLowerCase(), f });
    if (!q) {
      const vis = new Set(), hoje = DB.all('appointments').filter(a => a.data === t && !a.bloqueio && a.status !== 'Cancelado').sort((a, b) => a.hora.localeCompare(b.hora)).map(a => pac(a.pacienteId)).filter(p => p && !vis.has(p.id) && vis.add(p.id));
      gs.push(['Pacientes de hoje', hoje.slice(0, 5).map(pI)], ['Ações rápidas', acoesPode().slice(0, 5).map(aI)]);
    } else {
      const ini = p => norm(p.nome).startsWith(q) ? 0 : 1;
      const pp = DB.all('patients').filter(p => bate(p.nome) || (dq.length > 2 && (digits(p.celular).includes(dq) || digits(p.cpf).includes(dq)))).sort((a, b) => ini(a) - ini(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
      gs.push(['Pacientes', pp.slice(0, 6).map(pI)]);
      if (pp.length === 1) gs.push([esc(pp[0].nome.split(' ')[0]), [{ ic: 'calendar', b: 'Agendar horário', f: () => App.newAppt({ pacienteId: pp[0].id }) }, { ic: 'wa', b: 'Abrir WhatsApp', f: () => openWA(pp[0].celular, '') }, { ic: 'file', b: 'Fazer orçamento', f: () => App.editBudget(null, { pacienteId: pp[0].id }) }]]);
      gs.push(['Ações rápidas', acoesPode().filter(a => bate(a[0] + ' ' + a[3])).map(aI)]);
      gs.push(['Telas', navItens().filter(n => bate(n[1])).map(([k, l, ic]) => ({ ic, b: l, f: vai(k) }))]);
      gs.push(['Procedimentos', DB.all('procedures').filter(p => p.ativo !== false && bate(p.nome)).slice(0, 5).map(p => ({ ic: 'sparkles', b: esc(p.nome), s: `${brl(p.preco)} · ${+p.duracao || 0} min`, f: Perfil.pode('config') ? () => App.editProc(p.id) : vai('procedimentos') }))]);
      if (!pp.length && /[a-z]{2}/.test(q)) gs.push(['Cadastrar', [{ ic: 'plus', b: `Cadastrar paciente “${esc(txt.trim())}”`, f: () => { App.editPatient(); const i = $('#modals .overlay:last-child [name=nome]'); if (i) i.value = txt.trim(); } }]]);
    }
    this.itens = []; let n = 0;
    $('.sh-pal .res').innerHTML = gs.filter(g => g[1].length).map(([g, l]) => `<div class="g" role="presentation">${g}</div>` + l.map(x => { this.itens.push(x); return `<div class="o" role="option" id="palo${n}" data-n="${n++}">${x.av || `<span class="i">${icon(x.ic, 19)}</span>`}<span class="t"><b>${x.b}</b>${x.s ? `<small>${x.s}</small>` : ''}</span><span class="ent">Enter</span></div>`; }).join('')).join('') || empty('Nada encontrado.', 'search');
    this.marcar(0);
  },
};
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && !$('.lock,.crm-kiosk,.an-tela,.viewer,.orc-show')) { e.preventDefault(); const p = $('.sh-pal .box'); p ? UI.close(p) : $('#modals .overlay') || Busca.abrir(); } });

// botões de escolha (Dia, Semana, Mês...) dizem ao leitor de tela qual está marcado; busca sem rótulo usa o próprio exemplo
const Escolhas = {
  GRUPOS: '.seg,.pac-filtros,.od-tools,.agx-tira,.tar-dias,.op-scroll,.an-ops,.an-chips,.ce-abas,.crm-passos,.ft-tira,#photoCats,.chips:has(>button.chip.on),.chips:has(>button.chip[aria-pressed])',
  pinta() {
    this.q = 0;
    $$(this.GRUPOS).forEach(g => $$(':scope>button:not([role])', g).forEach(b => { const v = String(b.classList.contains('on')); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }));
    $$('input[type=search]:not([aria-label])').forEach(i => { if (!i.labels?.length) i.setAttribute('aria-label', i.placeholder || 'Buscar'); });
  },
};
new MutationObserver(() => { Escolhas.q = Escolhas.q || setTimeout(() => Escolhas.pinta(), 60); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

/* teclado do iPad e do iPhone: ele cobre a tela sem avisar o CSS. A altura coberta vai em --kb, e as janelas encolhem (10-shell.css) */
const Teclado = {
  campo: e => !!e?.matches?.('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]),[contenteditable=true]'),
  mede() {
    const v = window.visualViewport, r = document.documentElement, a = document.activeElement; if (!v || v.scale > 1.05) return; // com zoom de pinça, não mexe
    const kb = Teclado.campo(a) ? Math.max(0, Math.round(innerHeight - v.height)) : 0, on = kb > 120, topo = on ? Math.max(0, Math.round(v.offsetTop)) : 0;
    r.classList.toggle('teclado', on); r.style.setProperty('--kb', (on ? Math.max(0, kb - topo) : 0) + 'px'); r.style.setProperty('--vt', topo + 'px');
    if (!on || Teclado.alt === kb) { Teclado.alt = on ? kb : 0; return; } Teclado.alt = kb; requestAnimationFrame(() => Teclado.mostra(a)); setTimeout(() => { if (document.activeElement === a) Teclado.mostra(a); }, 250); // o teclado sobe animado: confere de novo no fim
  },
  // dentro da janela, o campo tocado fica acima do teclado e dos botões
  mostra(a) { const b = a?.closest?.('.modal-b'); if (!b || !a.isConnected) return; const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); if (x.bottom > y.bottom - 12 || x.top < y.top + 12) b.scrollTop += x.top - y.top - Math.max(12, Math.min(90, (y.height - x.height) / 2)); },
};
if (window.visualViewport) { ['resize', 'scroll'].forEach(e => visualViewport.addEventListener(e, Teclado.mede)); document.addEventListener('focusout', () => setTimeout(Teclado.mede, 60)); document.addEventListener('focusin', e => { if (Teclado.alt) requestAnimationFrame(() => Teclado.mostra(e.target)); setTimeout(Teclado.mede, 60); }); } // trocar de campo com o teclado já aberto não avisa a janela: mede de novo

// tela que a recepção não abre, nem digitando o endereço
const TELA_DONA = {
  title: () => 'Acesso da dentista',
  render: () => `<div class="card">${empty(`<b>Esta parte é só da dentista.</b><br>Para abrir, ela toca em Trocar e digita a senha dela.`, 'lock')}<div class="btns" style="justify-content:center"><button class="btn" onclick="Perfil.trocar()">Trocar</button><a class="btn primary" href="#/inicio">Voltar ao início</a></div></div>`,
};
let lastPage = '';
function render() {
  const h = location.hash.replace(/^#\/?/, '') || 'inicio'; const [page, ...args] = h.split('/');
  const P = !Perfil.podeTela(page, args[0]) ? TELA_DONA : Pages[page] || Pages.inicio; let falha = false;
  try { $('#main').innerHTML = P.render(...args); }
  catch (e) { falha = true; console.error('tela ' + page, e); $('#main').innerHTML = `<div class="card">${empty('Não foi possível abrir esta tela. Seus dados continuam salvos.', 'alert')}<div class="btns" style="justify-content:center"><button class="btn" onclick="render()">Tentar de novo</button><a class="btn primary" href="#/inicio">Voltar ao início</a></div></div>`; }
  let tit = NAV.find(n => n[0] === page)?.[1] || 'Início'; try { tit = P.title(...args); } catch {}
  if (page === 'paciente') $('#ptitle').innerHTML = `<a class="sh-volta" href="#/pacientes">${icon('left', 20)}Pacientes</a>`; else $('#ptitle').textContent = tit; document.title = (page === 'paciente' ? 'Paciente' : tit) + ' · ' + S().clinica.nome; // o título aparece na aba do navegador mesmo com o app bloqueado: nunca leva nome de paciente
  const naBarra = BOTTOM.includes(page) || page === 'paciente' || !Pages[page];
  $$('[data-nav]').forEach(a => { const k = a.dataset.nav, on = k === page || (page === 'paciente' && k === 'pacientes') || (!Pages[page] && k === 'inicio') || (k === '_more' && !naBarra); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $$('[data-badge]').forEach(b => b.innerHTML = navBadge(b.dataset.badge));
  if (h !== lastPage) { window.scrollTo(0, 0); lastPage = h; const on = $('.nav a.on'), nv = $('.nav'); if (on && nv && (on.offsetTop < nv.scrollTop || on.offsetTop + on.offsetHeight > nv.scrollTop + nv.clientHeight)) nv.scrollTop = on.offsetTop - nv.clientHeight / 2; }
  if (!falha) P.after?.(...args);
  Cloud.setStatus();
  abasMostra();
}
function refresh() { const y = window.scrollY; render(); window.scrollTo(0, y); }
function applyTheme() { const t = S().tema; const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1a1216' : '#fdf7f6'); }
// configuração com tudo o que falta preenchido pelo padrão de fábrica
function cfgCheia(s) { const d = defaultSettings(), o = { ...d, ...clone(s) }; ['clinica', 'agenda', 'msgs'].forEach(k => o[k] = { ...d[k], ...(s[k] || {}) }); return o; }
function ensureSettings() {
  const def = defaultSettings(); let s = DB.get('settings', 'main');
  if (!s) s = def; else { for (const k in def) if (s[k] === undefined) s[k] = def[k]; ['clinica', 'agenda', 'msgs'].forEach(k => s[k] = { ...def[k], ...s[k] }); }
  Cloud._fabrica = true; try { DB.put('settings', s); } finally { Cloud._fabrica = false; } // completar com o padrão não é edição de ninguém
}
/* primeiro uso: três passos curtos, todos opcionais. Quem já tem dados nunca vê */
const temDados = () => COLS.some(c => !['settings', 'procedures', 'logs', ...LAZY].includes(c) && DB.all(c).length > 0);
const BemVinda = {
  m: null,
  pode() { if (this.m?.isConnected || S().onboarding || Gate.el || Lock.on || Perfil.recepcao()) return false; if (!temDados()) return true; S().onboarding = true; saveS(); return false; },
  // com a nuvem ligada, espera um pouco pelo que vier de outro aparelho antes de achar que é a primeira vez
  async procura(ms = 6000) { if (!Cloud.on() || !navigator.onLine) return; Cloud.sync({ forcar: true }); const fim = Date.now() + ms; do await new Promise(r => setTimeout(r, 120)); while (Cloud.busy && Date.now() < fim); },
  abrir() {
    const m = this.m = UI.modal({ title: 'Bem-vinda', size: 'bv', onClose: () => { clearInterval(vigia); S().onboarding = true; saveS(); buildShell(); render(); } }), ov = m.parentElement;
    ov.addEventListener('mousedown', e => { if (e.target === ov) e.stopImmediatePropagation(); }, true); // tocar no fundo não encerra
    const vigia = setInterval(() => { if (!m.isConnected) return clearInterval(vigia); if (temDados()) { UI.close(m); UI.toast('Seus dados já estão aqui'); } }, 1000);
    this.ps = ['casa', ...(S().pin ? [] : ['senha']), 'pronto']; this.passo('casa');
  },
  passo(p) {
    const m = this.m, c = S().clinica, ps = this.ps, n = ps.indexOf(p); if (!m?.isConnected) return;
    const t = { casa: `Bem-vinda${c.profissional ? ', ' + esc([c.titulo, c.profissional.split(' ')[0]].filter(Boolean).join(' ')) : ''}`, senha: 'Proteja o app', pronto: 'Tudo pronto' }[p], op = (id, ic, b, s) => `<button type="button" class="bv-op" data-bv="${id}">${icon(ic, 24)}<span><b>${b}</b><small>${s}</small></span>${icon('right', 18)}</button>`;
    $('.modal-h h2', m).innerHTML = t;
    $('.modal-b', m).innerHTML = `${c.logoCompleto ? `<img class="bv-logo" src="${esc(c.logoCompleto)}" alt="">` : ''}<div class="bv-n" role="img" aria-label="Passo ${n + 1} de ${ps.length}">${ps.map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div><h3 class="bv-t">${t}</h3>${{
      casa: () => `<p>Confira os dados do consultório. Eles saem nos seus documentos.</p><form novalidate>${F.input('Nome do consultório', 'nome', c.nome, { attrs: 'autocomplete="off"' })}${F.input('CRO', 'cro', c.cro, { ph: 'CRO-PA 00000', attrs: 'autocomplete="off"' })}<button class="btn primary">Continuar</button></form><button type="button" class="btn ghost" data-bv="senha">Pular</button>${op('outro', 'refresh', 'Já uso em outro aparelho', 'Trazer meus pacientes e minha agenda para cá')}`,
      senha: () => `<p>Crie uma senha de <b>6 números</b>. Sem ela, qualquer pessoa com o aparelho na mão vê as fichas e fotos dos pacientes.</p><button type="button" class="btn primary" data-bv="criar">${icon('lock', 18)} Criar senha</button><button type="button" class="btn ghost" data-bv="semsenha">Agora não</button>`,
      pronto: () => `<p>Por onde você quer começar?</p>${op('paciente', 'user', 'Cadastrar o primeiro paciente', 'Só o nome já basta')}${op('demo', 'sparkles', 'Conhecer com dados de exemplo', 'Pacientes inventados. Para tirar depois, é preciso apagar tudo em Configurações')}<button type="button" class="btn ghost" data-bv="fim">Ir para o Início</button>`,
    }[p]()}`;
    const f = $('form', m), guarda = () => { const x = F.read(f), c = S().clinica; if (x.nome) c.nome = x.nome; c.cro = x.cro || ''; saveS(); }, senha = () => this.passo(S().pin ? 'pronto' : 'senha');
    if (f) { f.onchange = guarda; f.onsubmit = e => { e.preventDefault(); guarda(); senha(); }; }
    const faz = { senha, semsenha: () => { SemSenha.adia(7); this.passo('pronto'); }, criar: async () => { if (await Lock.criar()) this.passo('pronto'); }, outro: () => this.outro(), fim: () => UI.close(m), paciente: () => { UI.close(m); App.editPatient(); }, demo: () => { loadDemo(); UI.close(m); UI.toast('Dados de exemplo carregados'); } };
    $$('[data-bv]', m).forEach(b => b.onclick = () => faz[b.dataset.bv]()); $('.modal-b', m).scrollTop = 0; if (p !== 'casa') m.focus({ preventScroll: true });
  },
  outro() {
    if (!Cloud.on()) return UI.modal({ title: 'Trazer do outro aparelho', size: 'sm', body: '<p style="margin-top:0">A nuvem não está ligada neste app, então os dados vêm por arquivo.</p><ol class="cfg-passos"><li>No outro aparelho, abra Configurações, Backup, e guarde um arquivo com senha.</li><li>Envie esse arquivo para cá e escolha abaixo.</li></ol>', actions: [{ label: 'Escolher arquivo', cls: 'primary', icon: 'upload', onClick: () => { App.restore(); } }] });
    UI.modal({ title: 'Trazer do outro aparelho', size: 'sm', body: `<p style="margin-top:0">Você entrou como <b>${esc(Cloud.sess.email || '')}</b>, e esta conta ainda está vazia.</p><ol class="cfg-passos"><li>Se é a mesma conta do outro aparelho, abra o app nele com internet, espere aparecer "Tudo salvo na nuvem" e toque em Procurar de novo.</li><li>Se lá você usa outro e-mail, entre aqui com ele.</li></ol>`,
      actions: [{ label: 'Usar outro e-mail', cls: 'ghost', onClick: async () => { await this.procura(); if (temDados()) return; this.m._onClose = null; Cloud.logout(); await Cloud.limparLocal(); location.reload(); return false; } }, { label: 'Procurar de novo', cls: 'primary', icon: 'refresh', onClick: async () => { await this.procura(15000); if (temDados()) return; UI.toast('Nada chegou ainda. Confira se o outro aparelho terminou de enviar.', 'err'); return false; } }] });
  },
};
async function onboarding() { if (!BemVinda.pode()) return; await BemVinda.procura(); if (BemVinda.pode()) BemVinda.abrir(); }
// procedimentos e preços: a recepção consulta, só quem pode mexer nas Configurações altera
['editProc', 'procPrecos', 'procReajuste', 'procCustos'].forEach(k => { const f = App[k]; if (f) App[k] = (...a) => !Perfil.pode('config') && Perfil.barra('Procedimentos e preços só a dentista altera.') ? undefined : f(...a); });
{ const f = Prc.liga; Prc.liga = id => !Perfil.pode('config') && Perfil.barra('Procedimentos e preços só a dentista altera.') ? undefined : f.call(Prc, id); }
/* ---------- sem senha no app: lembrete discreto no Início ---------- */
const SemSenha = { adia(dias) { localStorage.setItem('cs_semsenha', Date.now() + dias * 864e5); }, lembrar: () => !S().pin && S().onboarding && DB.all('patients').length > 0 && Date.now() > (+localStorage.getItem('cs_semsenha') || 0) };
{
  const depois = Pages.inicio.after; Pages.inicio.after = function (...a) {
    depois?.apply(this, a); const o = SemSenha.lembrar() && $('#main .ini-ola'); if (!o) return;
    o.insertAdjacentHTML('afterend', `<div class="sh-lembra">${icon('lock', 18)}<span>O app está sem senha.</span><button type="button" class="btn sm" onclick="Lock.criar().then(ok=>ok&&refresh())">Criar</button><button type="button" class="btn sm ghost icon" aria-label="Lembrar daqui a um mês" onclick="SemSenha.adia(30);this.parentElement.remove()">${icon('x', 16)}</button></div>`);
  };
}
/* ---------- abas que não cabem: a borda some aos poucos do lado em que há mais ---------- */
function abasBorda() { $$('#main .tabs').forEach(t => { const x = t.scrollLeft, s = t.scrollWidth - t.clientWidth; t.classList.toggle('ha-e', x > 4); t.classList.toggle('ha-d', s - x > 4); }); }
function abasMostra() { $$('#main .tabs').forEach(t => { const on = $('a.on', t); if (on && t.scrollWidth > t.clientWidth + 4) t.scrollLeft = on.offsetLeft - t.offsetLeft - (t.clientWidth - on.offsetWidth) / 2; }); abasBorda(); }
document.addEventListener('scroll', e => { if (e.target?.classList?.contains('tabs')) abasBorda(); }, { capture: true, passive: true });
addEventListener('resize', abasBorda);
/* ---------- avisos: ficam embaixo, sem cobrir título, abas, menu nem os botões da janela aberta ---------- */
const menuEmbaixo = () => { const n = $('.bottomnav'); return !!n && n.offsetWidth > n.offsetHeight; };
const barraAlt = () => { const n = $('.bottomnav'), v = $('#cfg-nova'), q = v?.offsetHeight ? innerHeight - v.offsetTop : 0; return q || (n && n.offsetWidth > n.offsetHeight ? n.offsetHeight : 0); }; // quanto da tela está ocupado embaixo: menu do celular e barra de atualização
function posAvisos() {
  const t = $('#toasts'); if (!t.firstChild) return; const H = innerHeight, topo = e => { const q = e?.getBoundingClientRect(); return q?.height && q.top < H && q.bottom > 0 ? q.top : H; };
  const m = $('#modals .overlay:last-child > *'); let b = 18;
  if (m) { const f = $('.modal-f', m); const q = m.getBoundingClientRect(), h = t.offsetHeight; if (H - q.bottom < h + 28) b = q.top > h + 28 ? H - q.top + 10 : f ? H - topo(f) + 10 : 18; }
  else b = Math.max(18, ...$$((menuEmbaixo() ? '.bottomnav,' : '') + '#cfg-nova,.cfg-aviso,.agx-snack,#odoLupa > *,.pe-pad,.viewer .vt:last-child,.ft-pe').map(e => H - topo(e) + 10));
  t.style.setProperty('--av', Math.round(Math.min(b, H - t.offsetHeight - 14)) + 'px');
}
[$('#toasts'), $('#modals')].forEach(e => new MutationObserver(() => { posAvisos(); setTimeout(posAvisos, 320); }).observe(e, { childList: true }));
