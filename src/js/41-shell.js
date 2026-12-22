/* ======================= Shell / navegação ======================= */
const NAV = [['inicio', 'Início', 'home'], ['agenda', 'Agenda', 'calendar'], ['pacientes', 'Pacientes', 'users'], ['orcamentos', 'Orçamentos', 'file'], ['financeiro', 'Financeiro', 'wallet'], ['estoque', 'Estoque', 'box'], ['procedimentos', 'Procedimentos', 'sparkles'], ['crm', 'Relacionamento', 'heart'], ['relatorios', 'Relatórios', 'chart'], ['config', 'Configurações', 'settings']];
const BOTTOM = ['inicio', 'agenda', 'pacientes', 'financeiro'];
function navBadge(k) {
  const t = todayISO();
  if (k === 'crm') { const n = DB.all('appointments').filter(a => a.data === addDays(t, 1) && a.status === 'Agendado' && !a.bloqueio).length; return n ? `<span class="badge">${n}</span>` : ''; }
  if (k === 'estoque') { const n = DB.all('products').filter(p => Est.st(p) !== 'ok').length; return n ? `<span class="badge" style="background:var(--warn)">${n}</span>` : ''; }
  if (k === 'agenda') { const n = DB.all('appointments').filter(a => a.data === t && !a.bloqueio && !['Cancelado', 'Atendido', 'Faltou'].includes(a.status)).length; return n ? `<span class="badge" style="background:var(--primary)">${n}</span>` : ''; }
  return '';
}
function buildShell() {
  const c = S().clinica;
  $('#app').innerHTML = `<aside class="sidebar">${c.logoCompleto ? `<a class="brand-full" href="#/inicio"><img src="${c.logoCompleto}" alt="${esc(c.nome)}"></a>` : `<div class="brand"><div class="logo">${c.logo ? `<img src="${c.logo}">` : icon('tooth', 24)}</div><div style="min-width:0"><b>${esc(c.nome)}</b><small>${esc([c.titulo, c.profissional].join(' ').trim() || 'Odonto & Estética')}</small></div></div>`}
    <nav class="nav">${NAV.map(([k, l, ic]) => `<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${l}</span><span class="nb" data-badge="${k}"></span></a>`).join('')}</nav>
    <div class="side-foot"><button class="btn primary" style="width:100%" onclick="App.quickAdd()">${icon('plus', 18)} Novo</button><div class="tiny muted center" style="margin-top:8px" data-sync></div></div></aside>
  <div class="content"><header class="topbar">${c.logo ? `<img class="mlogo" src="${c.logo}" alt="">` : ''}<h1 id="ptitle"></h1>
    <div class="gsearch">${icon('search', 18)}<input id="gs" type="search" placeholder="Buscar paciente..." autocomplete="off"><div class="gresults hide" id="gsr"></div></div>
    <button class="btn icon" onclick="App.quickAdd()" title="Novo">${icon('plus')}</button></header>
    <main id="main"></main></div>
  <nav class="bottomnav">${BOTTOM.map(k => { const [, l, ic] = NAV.find(n => n[0] === k); return `<a href="#/${k}" data-nav="${k}">${icon(ic, 23)}<span>${l}</span></a>`; }).join('')}<a href="javascript:void 0" onclick="App.moreMenu()" data-nav="_more">${icon('menu', 23)}<span>Mais</span></a></nav>`;
  const gs = $('#gs'), gsr = $('#gsr');
  gs.oninput = () => { const q = norm(gs.value); if (!q) { gsr.classList.add('hide'); return; } const r = DB.all('patients').filter(p => norm(p.nome).includes(q) || (digits(q) && (digits(p.celular).includes(digits(q)) || digits(p.cpf).includes(digits(q))))).slice(0, 8); gsr.innerHTML = r.length ? r.map(p => `<a href="#/paciente/${p.id}">${avatarHTML(p)}<div><b>${esc(p.nome)}</b><div class="small muted">${esc(p.celular || '')}</div></div></a>`).join('') : '<div class="empty small">Nenhum paciente</div>'; gsr.classList.remove('hide'); };
  gsr.onclick = () => { gs.value = ''; gsr.classList.add('hide'); };
  gs.onblur = () => setTimeout(() => gsr.classList.add('hide'), 200);
}
App.moreMenu = () => UI.modal({ title: 'Menu', size: 'sm', body: `<div class="sheet-menu">${NAV.filter(n => !BOTTOM.includes(n[0])).map(([k, l, ic]) => `<a href="#/${k}" onclick="UI.close()">${icon(ic)}<span style="flex:1">${l}</span>${navBadge(k)}</a>`).join('')}</div>` });
App.quickAdd = () => UI.modal({ title: 'Novo', size: 'sm', body: `<div class="qa">
  <button onclick="UI.close();App.newAppt()">${icon('calendar', 28)}Agendamento</button><button onclick="UI.close();App.editPatient()">${icon('user', 28)}Paciente</button>
  <button onclick="UI.close();App.editBudget()">${icon('file', 28)}Orçamento</button><button onclick="UI.close();App.editTrans(null,{tipo:'receita'})">${icon('up', 28)}Receita</button>
  <button onclick="UI.close();App.editTrans(null,{tipo:'despesa'})">${icon('down', 28)}Despesa</button><button onclick="UI.close();location.hash='#/estoque'">${icon('box', 28)}Estoque</button></div>` });

let lastPage = '';
function render() {
  const h = location.hash.replace(/^#\/?/, '') || 'inicio'; const [page, ...args] = h.split('/');
  const P = Pages[page] || Pages.inicio;
  $('#main').innerHTML = P.render(...args);
  $('#ptitle').textContent = P.title(...args);
  document.title = P.title(...args) + ' · ' + S().clinica.nome;
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === page || (page === 'paciente' && a.dataset.nav === 'pacientes')));
  $$('[data-badge]').forEach(b => b.innerHTML = navBadge(b.dataset.badge));
  if (h !== lastPage) { window.scrollTo(0, 0); lastPage = h; }
  P.after?.(...args);
  Cloud.setStatus();
}
function refresh() { const y = window.scrollY; render(); window.scrollTo(0, y); }
function applyTheme() { const t = S().tema; const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#17140f' : '#f8f4ee'); }
function ensureSettings() {
  const def = defaultSettings(); let s = DB.get('settings', 'main');
  if (!s) s = def; else { for (const k in def) if (s[k] === undefined) s[k] = def[k]; ['clinica', 'agenda', 'msgs'].forEach(k => s[k] = { ...def[k], ...s[k] }); }
  DB.put('settings', s);
}
function onboarding() {
  UI.modal({ title: 'Bem-vinda, Dra. Tássia ✨', size: 'lg', body: `${S().clinica.logoCompleto ? `<div style="text-align:center;margin-bottom:14px"><img src="${S().clinica.logoCompleto}" style="width:min(360px,80%);height:auto"></div>` : ''}<p style="margin-top:0">Sistema completo para seu consultório de <b>Odontologia e Estética</b>: agenda, prontuário, anamnese, odontograma, mapa facial, fotos de antes e depois, orçamentos, financeiro, estoque com lotes, documentos com assinatura e relacionamento por WhatsApp.</p>
    <div class="form">${F.input('Nome da clínica', 'nome', S().clinica.nome, { col: 'c6' })}${F.input('Seu nome', 'profissional', S().clinica.profissional, { col: 'c6' })}${F.input('CRO', 'cro', S().clinica.cro, { col: 'c6', ph: 'CRO-PA 00000' })}${F.phone('WhatsApp da clínica', 'telefone', S().clinica.telefone, { col: 'c6' })}
    ${F.check('Carregar dados de exemplo para conhecer o sistema (pode apagar depois)', 'demo', false)}</div>
    <div class="alert info mt">${icon('shield')}<div>${Cloud.on() ? 'Seus dados ficam <b>sincronizados na nuvem</b>: acesse do iPad, iPhone ou computador entrando com seu e-mail e senha.' : 'Seus dados e os de seus pacientes ficam <b>somente neste aparelho</b>. Faça backups regulares em Configurações.'}</div></div>`,
    onClose: () => { S().onboarding = true; saveS(); },
    actions: [{ label: 'Começar', cls: 'primary', onClick: m => { const f = F.read(m); const c = S().clinica; if (f.nome) c.nome = f.nome; if (f.profissional) c.profissional = f.profissional; if (f.cro) c.cro = f.cro; if (f.telefone) c.telefone = f.telefone; S().onboarding = true; saveS(); if (f.demo) loadDemo(); buildShell(); render(); } }] });
}
