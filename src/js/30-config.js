/* ======================= CONFIGURAÇÕES ======================= */
Pages.config = {
  title: () => 'Configurações',
  render() {
    const s = S(), c = s.clinica, a = s.agenda;
    const lines = arr => esc(arr.join('\n'));
    return `<div class="grid g2">
    <div class="card" id="cfgClinica"><h3>${icon('home')} Dados da clínica e da profissional</h3><div class="form">
      <div class="c3" style="display:flex;flex-direction:column;gap:6px;align-items:center"><div class="brand"><div class="logo" style="width:72px;height:72px;border-radius:18px;cursor:pointer" onclick="App.setLogo()">${c.logo ? `<img src="${c.logo}">` : icon('tooth', 34)}</div></div><span class="tiny muted">Símbolo</span><button type="button" class="btn sm ghost" onclick="App.setLogoFull()">Logo completo</button></div>
      <div class="c9 form" style="gap:10px">${F.input('Nome da clínica', 'clinica.nome', c.nome)}${F.select('Título', 'clinica.titulo', ['Dra.', 'Dr.', ''], c.titulo, { col: 'c4' })}${F.input('Nome da profissional', 'clinica.profissional', c.profissional, { col: 'c8' })}</div>
      ${F.input('CRO / registro', 'clinica.cro', c.cro, { col: 'c6', ph: 'CRO-PA 00000' })}${F.input('Especialidades', 'clinica.especialidade', c.especialidade, { col: 'c6' })}
      ${F.input('CNPJ / CPF', 'clinica.documento', c.documento, { col: 'c6' })}${F.phone('Telefone / WhatsApp', 'clinica.telefone', c.telefone, { col: 'c6' })}
      ${F.input('Endereço', 'clinica.endereco', c.endereco, { col: 'c8' })}${F.input('Cidade/UF', 'clinica.cidade', c.cidade, { col: 'c4' })}
      ${F.input('E-mail', 'clinica.email', c.email, { col: 'c6' })}${F.input('Instagram', 'clinica.instagram', c.instagram, { col: 'c6' })}
      <div class="fld"><span>Assinatura da profissional (sai nos documentos)</span><div class="btns">${c.assinatura ? `<img class="sig-img" src="${c.assinatura}">` : '<span class="muted small">Não cadastrada</span>'}<button type="button" class="btn sm" onclick="App.setProfSig()">${icon('pen', 16)} ${c.assinatura ? 'Refazer' : 'Cadastrar'}</button>${c.assinatura ? `<button type="button" class="btn sm ghost" onclick="S().clinica.assinatura='';saveS();refresh()">Remover</button>` : ''}</div></div>
    </div><div class="btns mt" style="justify-content:flex-end"><button class="btn primary" onclick="App.saveCfg('cfgClinica')">Salvar</button></div></div>

    <div class="grid" style="align-content:start">
    <div class="card" id="cfgAgenda"><h3>${icon('calendar')} Agenda</h3><div class="form">
      ${F.input('Início do expediente', 'agenda.inicio', a.inicio, { type: 'time', col: 'c6' })}${F.input('Fim do expediente', 'agenda.fim', a.fim, { type: 'time', col: 'c6' })}
      ${F.select('Intervalo da grade', 'agenda.slot', [[15, '15 min'], [20, '20 min'], [30, '30 min'], [60, '60 min']], a.slot, { col: 'c6' })}${F.input('Duração padrão (min)', 'agenda.duracao', a.duracao, { type: 'number', col: 'c6' })}
      <div class="fld"><span>Dias de atendimento</span>${F.chips('agenda.dias', DIAS_C.map((d, i) => [String(i), d]), a.dias.map(String))}</div>
      ${F.input('Considerar inativo após (dias sem visita)', 'inativoDias', s.inativoDias, { type: 'number', col: 'c6' })}
    </div><div class="btns mt" style="justify-content:flex-end"><button class="btn primary" onclick="App.saveCfg('cfgAgenda')">Salvar</button></div></div>

    <div class="card"><h3>${icon('shield')} Backup e segurança dos dados</h3>
      <div class="alert info">${icon('alert')}<div>${Cloud.on() ? 'Seus dados estão <b>sincronizados na nuvem</b> e disponíveis em qualquer aparelho em que você entrar. O backup em arquivo é uma cópia extra de segurança — faça uma vez por mês.' : 'Os dados ficam salvos <b>somente neste aparelho</b>. Faça backup toda semana e guarde no iCloud Drive / Google Drive / e-mail.'} ${s.ultimoBackup ? `Último backup: <b>${new Date(s.ultimoBackup).toLocaleString('pt-BR')}</b>.` : '<b>Nenhum backup feito ainda.</b>'}</div></div>
      <div class="btns"><button class="btn primary" onclick="App.backup()">${icon('download', 18)} Fazer backup agora</button><button class="btn" onclick="App.restore()">${icon('upload', 18)} Restaurar backup</button></div>
      ${Cloud.enabled() ? `<div class="sec-t mt">Nuvem</div><div class="btns mt">${Cloud.sess ? `<span class="pill ok">Conectado: ${esc(Cloud.sess.email)}</span><span class="small muted" data-sync></span><button class="btn sm" onclick="Cloud.sync()">${icon('refresh', 16)} Sincronizar agora</button><button class="btn sm ghost" onclick="App.cloudLogout()">Sair da nuvem</button>` : `<button class="btn sm primary" onclick="Gate.show()">Entrar na nuvem</button>`}</div>` : ''}
      <div class="sec-t mt">Senha de acesso ao app</div>
      <div class="btns mt">${s.pin ? `<span class="pill ok">Senha ativa</span><button class="btn sm" onclick="App.setPin()">Alterar senha</button><button class="btn sm ghost" onclick="S().pin='';saveS();refresh();UI.toast('Senha removida')">Remover</button>` : `<button class="btn sm" onclick="App.setPin()">${icon('lock', 16)} Criar senha de acesso</button>`}
      <select style="width:auto" onchange="S().autoLock=+this.value;saveS();UI.toast('Salvo')">${[[0, 'Pedir só ao abrir'], [2, 'Bloquear após 2 min parado'], [5, 'Após 5 min'], [15, 'Após 15 min'], [30, 'Após 30 min']].map(([v, l]) => `<option value="${v}" ${+s.autoLock === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn sm" onclick="Lock.show()">${icon('lock', 16)} Bloquear agora</button></div>
    </div>
    <div class="card"><h3>${icon('sparkles')} Aparência</h3><div class="seg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, l]) => `<button class="${s.tema === k ? 'on' : ''}" onclick="S().tema='${k}';saveS();applyTheme();refresh()">${l}</button>`).join('')}</div></div>
    </div>

    <div class="card" id="cfgMsgs"><h3>${icon('wa')} Mensagens de WhatsApp</h3><div class="muted small mb">Variáveis: {{nome}}, {{clinica}}, {{data}}, {{hora}}, {{procedimento}}, {{ultima}}, {{valor}}, {{vencimento}}, {{total}}, {{itens}}</div><div class="form">
      ${[['confirmacao', 'Confirmação de consulta'], ['lembrete', 'Lembrete (véspera)'], ['aniversario', 'Aniversário'], ['retorno', 'Retorno'], ['inativo', 'Paciente inativo'], ['orcamento', 'Envio de orçamento'], ['cobranca', 'Cobrança']].map(([k, l]) => F.textarea(l, 'msgs.' + k, s.msgs[k], { rows: 3 })).join('')}
    </div><div class="btns mt" style="justify-content:flex-end"><button class="btn primary" onclick="App.saveCfg('cfgMsgs')">Salvar</button></div></div>

    <div class="grid" style="align-content:start">
    <div class="card" id="cfgListas"><h3>${icon('layers')} Listas e financeiro</h3><div class="form">
      ${F.textarea('Formas de pagamento e taxa % (uma por linha: Nome | taxa)', '_formas', s.formas.map(f => `${f.nome} | ${f.taxa}`).join('\n'), { rows: 5 })}
      ${F.textarea('Categorias de receita (uma por linha)', '_catReceita', s.catReceita.join('\n'), { rows: 3, col: 'c6' })}${F.textarea('Categorias de despesa', '_catDespesa', s.catDespesa.join('\n'), { rows: 3, col: 'c6' })}
      ${F.textarea('Etiquetas de pacientes', '_tags', s.tags.join('\n'), { rows: 3, col: 'c6' })}${F.textarea('Origem dos pacientes', '_origens', s.origens.join('\n'), { rows: 3, col: 'c6' })}
    </div><div class="btns mt" style="justify-content:flex-end"><button class="btn primary" onclick="App.saveListas()">Salvar</button></div></div>

    <div class="card"><h3><span class="grow">${icon('file')} Modelos de documentos</span><button class="btn sm" onclick="App.editTpl()">${icon('plus', 16)}</button></h3>
      ${s.docs.map(d => `<div class="li" onclick="App.editTpl('${d.id}')">${icon('file', 20)}<div class="grow"><div class="t">${esc(d.titulo)}</div><div class="s">${esc(d.tipo)}</div></div>${icon('right', 16)}</div>`).join('')}
      <button class="btn sm ghost mt" onclick="App.resetTpls()">Restaurar modelos padrão</button></div>

    <div class="card"><h3>${icon('download')} Instalar no iPad / iPhone / computador</h3><div class="small" style="line-height:1.7">
      <b>iPad e iPhone:</b> abra no Safari → toque em <b>Compartilhar</b> (quadrado com seta) → <b>Adicionar à Tela de Início</b>.<br>
      <b>Mac:</b> Safari → menu Arquivo → <b>Adicionar ao Dock</b> (ou Chrome → Instalar app).<br>
      <b>Windows:</b> Chrome ou Edge → ícone de instalar na barra de endereço.<br>
      <span class="muted">Depois de instalado, funciona offline, em tela cheia, como um aplicativo.</span></div></div>

    <div class="card"><h3>${icon('alert')} Zona de cuidado</h3><div class="btns"><button class="btn" onclick="App.demo()">Carregar dados de exemplo</button><button class="btn" style="color:var(--err)" onclick="App.wipe()">${icon('trash', 16)} Apagar todos os dados</button></div>
      <div class="muted tiny mt">Sistema de gestão · Dra. Tássia Paes Leão · seus dados não saem deste aparelho.</div></div>
    </div></div>`;
  },
};
App.saveCfg = secId => {
  const f = F.read($('#' + secId)); const s = S();
  if (f.clinica) Object.assign(s.clinica, f.clinica);
  if (f.agenda) { Object.assign(s.agenda, f.agenda); s.agenda.slot = +s.agenda.slot; s.agenda.duracao = +s.agenda.duracao || 60; s.agenda.dias = (f.agenda.dias || []).map(Number); if (!s.agenda.dias.length) s.agenda.dias = [1, 2, 3, 4, 5]; }
  if (f.msgs) Object.assign(s.msgs, f.msgs);
  if (f.inativoDias !== undefined) s.inativoDias = +f.inativoDias || 180;
  saveS(); buildShell(); render(); UI.toast('Configurações salvas');
};
App.saveListas = () => {
  const f = F.read($('#cfgListas')); const s = S(); const ls = v => v.split('\n').map(x => x.trim()).filter(Boolean);
  s.formas = ls(f._formas).map(l => { const [n, t] = l.split('|'); return { nome: n.trim(), taxa: num(t || 0) }; });
  s.catReceita = ls(f._catReceita); s.catDespesa = ls(f._catDespesa); s.tags = ls(f._tags); s.origens = ls(f._origens);
  saveS(); UI.toast('Listas salvas');
};
App.setLogo = async () => { const [f] = await pickFiles(); if (!f) return; S().clinica.logo = await readPNG(f, 400); saveS(); buildShell(); render(); };
App.setLogoFull = async () => { const [f] = await pickFiles(); if (!f) return; S().clinica.logoCompleto = await readPNG(f, 900); saveS(); buildShell(); render(); UI.toast('Logo atualizado'); };
App.setProfSig = async () => { const s = await signaturePad('Sua assinatura (profissional)'); if (s) { S().clinica.assinatura = s; saveS(); refresh(); } };
App.editTpl = id => {
  const s = S(); const d = id ? s.docs.find(x => x.id === id) : { id: uid(), tipo: 'Outro', titulo: '', texto: '' };
  UI.modal({ title: id ? 'Editar modelo' : 'Novo modelo', size: 'lg', body: `<div class="form">${F.input('Título', 'titulo', d.titulo, { col: 'c8' })}${F.select('Tipo', 'tipo', ['Receituário', 'Atestado', 'Declaração', 'Termo de consentimento', 'Autorização', 'Orientações', 'Contrato', 'Outro'], d.tipo, { col: 'c4' })}${F.textarea('Texto', 'texto', d.texto, { rows: 16 })}<div class="muted tiny">Variáveis: {{paciente}}, {{cpf}}, {{rg}}, {{nascimento}}, {{data}}, {{data_extenso}}, {{profissional}}, {{cro}}, {{clinica}}, {{cidade}}, {{telefone}}, {{procedimento}}</div></div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: () => { s.docs = s.docs.filter(x => x.id !== id); saveS(); refresh(); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { Object.assign(d, F.read(m)); if (!id) s.docs.push(d); saveS(); refresh(); UI.toast('Modelo salvo'); } }] });
};
App.resetTpls = async () => { if (await UI.confirm('Restaurar os modelos padrão? Modelos personalizados com o mesmo nome serão substituídos.')) { const s = S(); const custom = s.docs.filter(d => !DOC_TEMPLATES.some(t => t.id === d.id)); s.docs = [...clone(DOC_TEMPLATES), ...custom]; saveS(); refresh(); } };
App.backup = async () => {
  UI.toast('Gerando backup...');
  const data = await DB.exportAll(); const json = JSON.stringify(data);
  downloadFile(`backup-clinica-${todayISO()}.json`, json, 'application/json');
  S().ultimoBackup = new Date().toISOString(); saveS(); setTimeout(refresh, 600);
};
App.restore = async () => {
  const [f] = await pickFiles('application/json,.json'); if (!f) return;
  try {
    const data = JSON.parse(await f.text()); if (!data.dados) throw new Error('Arquivo inválido');
    const n = (data.dados.patients || []).length;
    if (!(await UI.confirm(`Restaurar backup de <b>${new Date(data.exportadoEm).toLocaleString('pt-BR')}</b> com <b>${n} paciente(s)</b>?<br><br>Todos os dados atuais ${Cloud.on() ? '<b>(neste aparelho e na nuvem)</b>' : 'deste aparelho'} serão substituídos.`, { danger: true, ok: 'Restaurar' }))) return;
    await DB.importAll(data.dados); ensureSettings(); applyTheme(); buildShell(); render(); UI.toast('Backup restaurado ✔');
  } catch (e) { UI.toast('Não foi possível ler o backup: ' + e.message, 'err'); }
};
App.wipe = async () => {
  if (!(await UI.confirm(`Apagar <b>TODOS</b> os dados (pacientes, agenda, financeiro, fotos)${Cloud.on() ? ' — <b>também na nuvem e em todos os aparelhos</b>' : ''}? Faça um backup antes. Esta ação não pode ser desfeita.`, { danger: true, ok: 'Apagar tudo' }))) return;
  if (!(await UI.confirm('Tem certeza absoluta?', { danger: true, ok: 'Sim, apagar' }))) return;
  await DB.clearAll(); ensureSettings(); seedProcedures(); buildShell(); location.hash = '#/inicio'; render(); UI.toast('Dados apagados');
};
App.demo = async () => { if (!(await UI.confirm('Adicionar pacientes, agenda, financeiro e estoque fictícios para conhecer o sistema? Você pode apagar tudo depois em Configurações.'))) return; loadDemo(); render(); UI.toast('Dados de exemplo carregados'); };
App.setPin = () => {
  UI.modal({ title: 'Senha de acesso ao app', size: 'sm', body: `<div class="form">${F.input('Nova senha (mínimo 4 caracteres)', 'p1', '', { type: 'password' })}${F.input('Repita a senha', 'p2', '', { type: 'password' })}</div><div class="muted tiny mt">A senha é pedida ao abrir o app neste aparelho.${Cloud.enabled() ? ' Ela não altera a senha da nuvem.' : ''}</div>`,
    actions: [{ label: 'Salvar senha', cls: 'primary', onClick: async m => { const f = F.read(m); if (String(f.p1).length < 4) { UI.toast('Use pelo menos 4 caracteres', 'err'); return false; } if (f.p1 !== f.p2) { UI.toast('As senhas não conferem', 'err'); return false; } S().pin = await hashPin(f.p1); saveS(); refresh(); UI.toast('Senha salva 🔒'); } }] });
};
App.cloudLogout = async () => { if (!(await UI.confirm('Sair da nuvem neste aparelho? Os dados continuam salvos na nuvem e neste aparelho, mas param de sincronizar até você entrar de novo.'))) return; Cloud.logout(); refresh(); Gate.show(); };
function fnvPin(p) { let h = 2166136261; const s = 'clinica-studio:' + p; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 'h' + (h >>> 0).toString(36); }
async function hashPin(p) {
  if (!(window.crypto && crypto.subtle)) return fnvPin(p);
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('clinica-studio:' + p));
  return 's' + [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function checkPin(p) { const st = S().pin || ''; return st.startsWith('h') ? fnvPin(p) === st : (await hashPin(p)) === st; }
