/* ======================= CONFIGURAÇÕES ======================= */
/* ---------- registro de atividades: local, sem nome de paciente nem dado clínico ---------- */
const Ativ = {
  async add(oque, det = '') {
    try {
      const tx = DB.db.transaction('atividades', 'readwrite'), s = tx.objectStore('atividades'), q = new Date().toISOString(); s.put({ id: q + uid().slice(-4), quando: q, quem: Cloud.sess?.email || Cloud.meta.email || 'Este aparelho', oque, det });
      const ks = await DB.req(s.getAllKeys()); ks.slice(0, Math.max(0, ks.length - 400)).forEach(k => s.delete(k));
    } catch {}
  },
  _ex: {},
  exclusao(c) { this._ex[c] = (this._ex[c] || 0) + 1; clearTimeout(this._t); this._t = setTimeout(() => { const e = this._ex; this._ex = {}; Object.entries(e).forEach(([k, n]) => this.add('Exclusão', `${n} ${SYNC_NOMES[k]?.[n > 1 ? 1 : 0] || k}`)); }, 700); },
  lista() { return DB.req(DB.db.transaction('atividades').objectStore('atividades').getAll()).then(l => l.reverse()); },
};
// toda saída de arquivo entra no registro, só com o tipo (o nome pode identificar o paciente)
{ const cfgBaixar = downloadFile; downloadFile = function (nome, ...r) { Ativ.add('Exportação', /^backup/.test(nome) ? 'Backup' : `Arquivo ${String(nome).split('.').pop().toUpperCase()}`); return cfgBaixar(nome, ...r); }; }

/* ---------- telas ---------- */
const CFG_SECOES = [
  ['clinica', 'Clínica', 'home', 'Dados, logo e assinatura'], ['agenda', 'Agenda e horários', 'calendar', 'Expediente, dias e intervalos'], ['mensagens', 'Mensagens', 'wa', 'Textos de WhatsApp'], ['documentos', 'Documentos', 'file', 'Modelos de atestados e termos'],
  ['conta', 'Conta e segurança', 'shield', 'Senhas, bloqueio e atividades'], ['backup', 'Backup', 'download', 'Cópias e recuperação'], ['aparencia', 'Aparência', 'sparkles', 'Claro ou escuro'], ['listas', 'Listas', 'layers', 'Pagamentos, categorias e etiquetas'], ['avancado', 'Avançado', 'settings', 'Instalar, exemplos e apagar dados']];
const CFG_VARS_MSG = 'nome clinica data hora procedimento ultima valor vencimento total itens'.split(' ');
const cfgLinha = (t, s, acao) => `<div class="cfg-li"><div class="grow"><b>${t}</b>${s ? `<div class="small muted">${s}</div>` : ''}</div>${acao || ''}</div>`;
const cfgData = d => d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
const cfgTam = b => b > 1048576 ? numBR(+(b / 1048576).toFixed(1)) + ' MB' : Math.ceil(b / 1024) + ' KB';
const CfgTelas = {
  clinica() {
    const c = S().clinica;
    return `<div class="card" id="cfgClinica" data-auto><h3>Identidade</h3>
      <div class="cfg-logos"><button type="button" onclick="App.setLogo()">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : icon('tooth', 34)}<span>Trocar símbolo</span></button><button type="button" class="larga" onclick="App.setLogoFull()">${c.logoCompleto ? `<img src="${esc(c.logoCompleto)}" alt="">` : icon('image', 34)}<span>Trocar logo completo</span></button></div>
      <div class="form mt">${F.input('Nome da clínica', 'clinica.nome', c.nome)}${F.select('Título', 'clinica.titulo', ['Dra.', 'Dr.', ''], c.titulo, { col: 'c4' })}${F.input('Nome da profissional', 'clinica.profissional', c.profissional, { col: 'c8' })}
      ${F.input('CRO / registro', 'clinica.cro', c.cro, { col: 'c6', ph: 'CRO-PA 00000' })}${F.input('CNPJ / CPF', 'clinica.documento', c.documento, { col: 'c6' })}${F.input('Especialidades', 'clinica.especialidade', c.especialidade)}</div>
      <h3 class="mt cfg-h">Contato</h3><div class="form">${F.phone('Telefone / WhatsApp', 'clinica.telefone', c.telefone, { col: 'c6' })}${F.input('E-mail', 'clinica.email', c.email, { col: 'c6', type: 'email' })}${F.input('Endereço', 'clinica.endereco', c.endereco, { col: 'c8' })}${F.input('Cidade/UF', 'clinica.cidade', c.cidade, { col: 'c4' })}${F.input('Instagram', 'clinica.instagram', c.instagram, { col: 'c6' })}</div></div>
      <div class="card"><h3>Assinatura da profissional</h3><p class="small muted">Sai nos documentos impressos.</p><div class="btns">${c.assinatura ? `<img class="sig-img" src="${esc(c.assinatura)}" alt="Assinatura">` : '<span class="muted small">Não cadastrada</span>'}<button type="button" class="btn" onclick="App.setProfSig()">${icon('pen', 16)} ${c.assinatura ? 'Refazer' : 'Cadastrar'}</button>${c.assinatura ? `<button type="button" class="btn ghost" onclick="App.cfgSemAssinatura()">Remover</button>` : ''}</div></div>`;
  },
  agenda() {
    const s = S(), a = s.agenda, pausas = s.agendaPausas ?? [];
    return `<div class="card" id="cfgAgenda" data-auto><h3>Expediente</h3><div class="form">${F.input('Início', 'agenda.inicio', a.inicio, { type: 'time', col: 'c6' })}${F.input('Fim', 'agenda.fim', a.fim, { type: 'time', col: 'c6' })}
      <div class="fld"><span>Dias de atendimento</span>${F.chips('agenda.dias', DIAS_C.map((d, i) => [String(i), d]), a.dias.map(String))}</div>
      ${F.select('Intervalo da grade', 'agenda.slot', [[15, '15 min'], [20, '20 min'], [30, '30 min'], [60, '60 min']], a.slot, { col: 'c6' })}${F.input('Duração padrão da consulta (min)', 'agenda.duracao', a.duracao, { type: 'number', col: 'c6', attrs: 'min="5" step="5" inputmode="numeric"' })}
      ${F.select('A semana começa', 'agenda.semanaInicio', [[1, 'Na segunda'], [0, 'No domingo']], a.semanaInicio ?? 1, { col: 'c6' })}${F.input('Paciente inativo após (dias sem visita)', 'inativoDias', s.inativoDias, { type: 'number', col: 'c6', attrs: 'min="1" inputmode="numeric"' })}</div></div>
      <div class="card"><h3>Pausas da semana</h3>${pausas.length ? pausas.map(p => cfgLinha(esc(p.nome || 'Pausa'), `${esc(p.inicio)} às ${esc(p.fim)} · ${(p.dias || []).map(d => DIAS_C[d]).join(', ')}`)).join('') : '<p class="small muted">Nenhuma pausa fixa cadastrada, como o almoço.</p>'}<p class="small muted">Para criar ou mudar, use o bloqueio de horário na Agenda.</p><a class="btn" href="#/agenda">${icon('calendar', 16)} Abrir a agenda</a></div>`;
  },
  mensagens() {
    const s = S(), l = [['confirmacao', 'Confirmação de consulta'], ['lembrete', 'Lembrete da véspera'], ['aniversario', 'Aniversário'], ['retorno', 'Retorno'], ['inativo', 'Paciente inativo'], ['orcamento', 'Envio de orçamento'], ['cobranca', 'Cobrança'], ['encaixe', 'Vaga para lista de espera'], ['remarcacao', 'Horário alterado']];
    return `<div class="card" id="cfgMsgs" data-auto><h3>Textos prontos de WhatsApp</h3><p class="small muted">Os campos entre chaves são preenchidos sozinhos. Toque num campo para inseri-lo no texto em que você está escrevendo.</p><div class="chips cfg-vars">${CFG_VARS_MSG.map(v => `<button type="button" class="chip" data-var="${v}">{{${v}}}</button>`).join('')}</div>
      <div class="form mt">${l.map(([k, t]) => F.textarea(t, 'msgs.' + k, s.msgs[k], { rows: 4 })).join('')}</div></div>`;
  },
  documentos() {
    const docs = S().docs, c = S().clinica, linha = d => `<button type="button" class="li cfg-bt" onclick="App.editTpl(${js(d.id)})">${icon('file', 20)}<span class="grow"><span class="t">${esc(d.titulo)}</span><span class="s">${esc(d.tipo)}</span></span>${icon('right', 16)}</button>`;
    return `<div class="card" id="cfgDocClinica" data-auto><h3>Dados que saem nos documentos</h3><div class="form">${F.input('CPF ou CNPJ da clínica', 'clinica.documento', c.documento, { col: 'c6' })}${F.input('CRO / registro', 'clinica.cro', c.cro, { col: 'c6', ph: 'CRO-PA 00000' })}</div><p class="small muted">Contratos e recibos usam estes dados. Os demais ficam em <a href="#/config/clinica">Clínica</a>.</p></div>
      <div class="card"><h3><span class="grow">Modelos</span><button class="btn" onclick="App.editTpl()">${icon('plus', 16)} Novo</button></h3>${DOC_GRUPOS.map((g, i) => { const l = docs.filter(d => (DOC_GRUPOS[d.grupo ?? 7] ? d.grupo ?? 7 : 7) === i); return l.length ? `<div class="sec-t">${esc(g)}</div><div class="list">${l.map(linha).join('')}</div>` : ''; }).join('')}
      <button class="btn ghost mt" onclick="App.resetTpls()">Restaurar modelos padrão</button></div>`;
  },
  conta() {
    const s = S();
    return `<div class="card"><h3>Conta na nuvem</h3>${!Cloud.enabled() ? '<p class="small muted">A nuvem ainda não foi configurada. O app funciona normalmente e os dados ficam só neste aparelho: faça cópias em Backup.</p>' : Cloud.sess ? `${cfgLinha(esc(Cloud.sess.email || ''), '<span data-sync></span>', `<button class="btn" onclick="Cloud.painel()">Detalhes</button>`)}
      ${cfgLinha('Senha da conta', 'Trocar a senha também desconecta os outros aparelhos', `<button class="btn" onclick="App.trocarSenhaConta()">Trocar senha</button>`)}${cfgLinha('Sair neste aparelho', 'Os dados continuam na nuvem', `<button class="btn" onclick="App.cloudLogout()">Sair</button>`)}` : `<p class="small muted">Desconectado. As alterações ficam guardadas aqui até você entrar.</p><button class="btn primary" onclick="Gate.show()">Entrar na nuvem</button>`}</div>
      <div class="card"><h3>Bloqueio do app</h3><p class="small muted">Protege os dados se alguém pegar o aparelho.${Cloud.enabled() ? ' Vale para todos os seus aparelhos.' : ''}</p>
      ${cfgLinha('Senha do app', s.pin ? 'Ativa' : '<span class="warn-t">Sem senha: qualquer pessoa com o aparelho vê os dados</span>', `<div class="btns"><button class="btn ${s.pin ? '' : 'primary'}" onclick="App.setPin()">${s.pin ? 'Alterar' : 'Criar'}</button>${s.pin ? '<button class="btn ghost" onclick="App.tirarPin()">Remover</button>' : ''}</div>`)}
      ${s.pin ? `<label class="cfg-li"><span class="grow"><b>Bloquear sozinho</b></span><select onchange="S().autoLock=+this.value;saveS();UI.toast('Salvo')">${[[0, 'Só ao abrir'], [1, 'Após 1 min'], [2, 'Após 2 min'], [5, 'Após 5 min'], [10, 'Após 10 min'], [15, 'Após 15 min'], [30, 'Após 30 min']].map(([v, l]) => `<option value="${v}" ${+(s.autoLock || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label><button class="btn mt" onclick="Lock.show()">${icon('lock', 16)} Bloquear agora</button>` : ''}</div>
      <div class="card"><h3>Registro de atividades</h3><p class="small muted">Entradas, exportações e exclusões feitas neste aparelho, sem dados de pacientes.</p><div id="cfgAtiv" class="small muted">Carregando…</div></div>`;
  },
  backup() {
    const s = S();
    return `<div class="card"><h3>Guardar uma cópia</h3><p class="small muted">${Cloud.on() ? 'Seus dados já ficam na nuvem. O arquivo é uma segurança extra: faça um por mês.' : 'Os dados estão só neste aparelho. Faça uma cópia por semana e guarde fora dele.'} ${s.ultimoBackup ? `Última: <b>${cfgData(s.ultimoBackup)}</b>.` : '<b>Nenhuma cópia em arquivo ainda.</b>'}</p>
      <div class="cfg-op"><button type="button" onclick="App.backupProtegido()">${icon('shield', 26)}<b>Arquivo com senha</b><span>Recomendado. Só abre com a senha que você escolher.</span></button><button type="button" onclick="App.backup()">${icon('download', 26)}<b>Arquivo simples</b><span>Qualquer pessoa com o arquivo consegue ler os dados.</span></button></div></div>
      <div class="card"><h3>Recuperar de um arquivo</h3><p class="small muted">Você vê o conteúdo antes de confirmar.</p><button class="btn" onclick="App.restore()">${icon('upload', 18)} Escolher arquivo</button></div>
      <div class="card"><h3><span class="grow">Cópias automáticas neste aparelho</span><button class="btn" onclick="CfgCopias.agora()">Copiar agora</button></h3><p class="small muted">Uma por dia, as 7 últimas, sem as fotos. Servem para desfazer um engano.</p><div id="cfgCopias" class="small muted">Carregando…</div></div>`;
  },
  aparencia() { const s = S(); return `<div class="card"><h3>Tema</h3><div class="cfg-temas">${[['auto', 'Automático', 'Segue o aparelho'], ['light', 'Claro', ''], ['dark', 'Escuro', '']].map(([k, l, d]) => `<button type="button" class="${s.tema === k ? 'on' : ''}" aria-pressed="${s.tema === k}" onclick="S().tema='${k}';saveS();applyTheme();refresh()"><i class="cfg-t-${k}"></i><b>${l}</b><span>${d}</span></button>`).join('')}</div></div>`; },
  listas() {
    const s = S(), ed = (k, t) => `<div class="card"><h3>${t}</h3><div class="chips">${s[k].map((v, i) => `<span class="chip cfg-tag">${esc(v)}<button type="button" aria-label="Tirar ${esc(v)}" onclick="App.cfgLista('${k}',${i})">${icon('x', 15)}</button></span>`).join('') || '<span class="small muted">Lista vazia</span>'}</div><form class="cfg-add" onsubmit="event.preventDefault();App.cfgLista('${k}',-1,this.n.value)"><input name="n" data-skip placeholder="Acrescentar" aria-label="Acrescentar em ${t}" autocomplete="off"><button class="btn" type="submit">${icon('plus', 16)} Incluir</button></form></div>`;
    return `<div class="card" id="cfgFormas"><h3>Formas de pagamento e taxa</h3><p class="small muted">A taxa é descontada para mostrar o valor líquido.</p>${s.formas.map((f, i) => `<div class="cfg-forma" data-i="${i}"><input value="${esc(f.nome)}" data-k="nome" aria-label="Nome da forma"><span class="cfg-pct"><input value="${esc(numBR(f.taxa))}" data-k="taxa" inputmode="decimal" aria-label="Taxa de ${esc(f.nome)}"><i>%</i></span><button type="button" class="btn ghost icon" aria-label="Tirar ${esc(f.nome)}" onclick="App.cfgForma(${i})">${icon('trash', 18)}</button></div>`).join('')}<button class="btn mt" onclick="App.cfgForma(-1)">${icon('plus', 16)} Nova forma</button></div>${ed('catReceita', 'Categorias de receita')}${ed('catDespesa', 'Categorias de despesa')}${ed('tags', 'Etiquetas de pacientes')}${ed('origens', 'Origem dos pacientes')}<p class="small muted">Tirar um item da lista não muda o que já foi registrado com ele.</p>`;
  },
  avancado() {
    return `<div class="card"><h3>Instalar como aplicativo</h3>${cfgLinha('iPad e iPhone', 'No Safari, toque em Compartilhar e em <b>Adicionar à Tela de Início</b>.')}${cfgLinha('Mac', 'No Safari, menu Arquivo › <b>Adicionar ao Dock</b>.')}${cfgLinha('Windows', 'No Chrome ou Edge, ícone de instalar na barra de endereço.')}<p class="small muted">Depois de aberto uma vez, funciona também sem internet.</p></div>
      <div class="card"><h3>Dados de exemplo</h3><p class="small muted">Acrescenta pacientes e agenda fictícios para conhecer o sistema. Eles se misturam aos dados reais.</p><button class="btn" onclick="App.demo()">Carregar exemplos</button></div>
      <div class="card cfg-perigo"><h3>Apagar todos os dados</h3><p class="small">Pacientes, agenda, financeiro e fotos${Cloud.on() ? ', <b>também na nuvem e nos outros aparelhos</b>' : ''}.</p><button class="btn danger" onclick="App.wipe()">${icon('trash', 16)} Apagar tudo…</button></div>`;
  },
};
Pages.config = {
  title: sec => sec && innerWidth < 700 ? CFG_SECOES.find(x => x[0] === sec)?.[1] || 'Configurações' : 'Configurações',
  render(sec) {
    const at = CFG_SECOES.find(x => x[0] === sec) || CFG_SECOES[0];
    return `<div class="cfg ${sec ? 'cfg-dentro' : ''}"><nav class="cfg-nav" aria-label="Seções das configurações">${CFG_SECOES.map(([k, l, ic, d]) => `<a href="#/config/${k}" class="${k === at[0] ? 'on' : ''}" ${k === at[0] ? 'aria-current="page"' : ''}>${icon(ic)}<span><b>${l}</b><small>${d}</small></span>${icon('right', 16)}</a>`).join('')}</nav>
      <section class="cfg-pain"><a class="cfg-volta" href="#/config">${icon('left', 18)} Configurações</a><header><h2>${at[1]}</h2><span class="cfg-salvo" role="status"></span></header>${CfgTelas[at[0]]()}</section></div>`;
  },
  after() {
    const r = $('.cfg-pain'); let campo;
    r.addEventListener('change', e => { const sec = e.target.closest('[data-auto]'); if (sec) App.saveCfg(sec.id, true); const f = e.target.closest('.cfg-forma'); if (f) { const o = S().formas[+f.dataset.i], k = e.target.dataset.k; if (k === 'nome') { if (!e.target.value.trim()) { e.target.value = o.nome; return; } o.nome = e.target.value.trim(); } else { o.taxa = Math.min(100, Math.max(0, num(e.target.value))); e.target.value = numBR(o.taxa); } saveS(); App.cfgSalvo(); } });
    r.addEventListener('focusin', e => { if (e.target.tagName === 'TEXTAREA') campo = e.target; });
    r.addEventListener('pointerdown', e => { if (e.target.closest('[data-var]')) e.preventDefault(); });
    r.addEventListener('click', e => { const v = e.target.closest('[data-var]')?.dataset.var; if (!v) return; if (!campo) return UI.toast('Toque primeiro no texto que quer mudar', 'err'); campo.focus(); campo.setRangeText(`{{${v}}}`, campo.selectionStart, campo.selectionEnd, 'end'); campo.dispatchEvent(new Event('change', { bubbles: true })); });
    if ($('#cfgAtiv')) Ativ.lista().then(l => { const el = $('#cfgAtiv'); if (el) el.innerHTML = l.length ? `<div class="cfg-ativ">${l.slice(0, 60).map(a => `<div><time>${cfgData(a.quando)}</time><span><b>${esc(a.oque)}</b>${a.det ? ' · ' + esc(a.det) : ''}<small>${esc(a.quem)}</small></span></div>`).join('')}</div>` : 'Nada registrado ainda.'; });
    if ($('#cfgCopias')) CfgCopias.pintar();
  },
};
App.cfgSalvo = () => { const e = $('.cfg-salvo'); if (!e) return; e.innerHTML = `${icon('check', 15)} Salvo`; clearTimeout(e._t); e._t = setTimeout(() => e.textContent = '', 2500); };
App.cfgSemAssinatura = async () => { if (await UI.confirm('Remover a assinatura dos documentos?', { ok: 'Remover', danger: true })) { S().clinica.assinatura = ''; saveS(); refresh(); } };
App.cfgLista = (k, i, v) => { const l = S()[k]; if (i >= 0) l.splice(i, 1); else { v = String(v || '').trim(); if (!v) return; if (l.some(x => norm(x) === norm(v))) return UI.toast('Esse item já está na lista', 'err'); l.push(v); } saveS(); document.activeElement?.blur(); refresh(); App.cfgSalvo(); };
App.cfgForma = async i => { const l = S().formas; if (i < 0) l.push({ nome: 'Nova forma', taxa: 0 }); else { if (!(await UI.confirm(`Tirar <b>${esc(l[i].nome)}</b> das formas de pagamento?`, { ok: 'Tirar' }))) return; l.splice(i, 1); } saveS(); refresh(); if (i < 0) $$('.cfg-forma input[data-k=nome]').pop()?.select(); };
// silencioso: grava sem redesenhar a tela, para não tirar a pessoa do campo
App.saveCfg = (secId, silencioso) => {
  const f = F.read($('#' + secId)); const s = S();
  if (f.clinica) Object.assign(s.clinica, f.clinica);
  if (f.agenda) { Object.assign(s.agenda, f.agenda); if (s.agenda.fim <= s.agenda.inicio) UI.toast('O fim do expediente precisa ser depois do início', 'err'); s.agenda.slot = +s.agenda.slot || 30; s.agenda.semanaInicio = +(s.agenda.semanaInicio ?? 1); s.agenda.duracao = +s.agenda.duracao || 60; s.agenda.dias = (f.agenda.dias || []).map(Number); if (!s.agenda.dias.length) s.agenda.dias = [1, 2, 3, 4, 5]; }
  if (f.msgs) Object.assign(s.msgs, f.msgs);
  if (f.inativoDias !== undefined) s.inativoDias = +f.inativoDias || 180;
  saveS(); if (silencioso) { if (f.clinica) App.cfgCasca(); App.cfgSalvo(); return; } buildShell(); render(); UI.toast('Configurações salvas');
};
App.setLogo = async () => { const [f] = await pickFiles(); if (!f) return; try { S().clinica.logo = await readPNG(f, 400); } catch { return UI.toast('Não consegui ler essa imagem', 'err'); } saveS(); buildShell(); render(); };
App.setLogoFull = async () => { const [f] = await pickFiles(); if (!f) return; try { S().clinica.logoCompleto = await readPNG(f, 900); } catch { return UI.toast('Não consegui ler essa imagem', 'err'); } saveS(); buildShell(); render(); UI.toast('Logo atualizado'); };
App.setProfSig = async () => { const s = await signaturePad('Sua assinatura (profissional)'); if (s) { S().clinica.assinatura = s; saveS(); refresh(); } };
App.editTpl = id => {
  const s = S(); const d = id ? s.docs.find(x => x.id === id) : { id: uid(), tipo: 'Outro', titulo: '', texto: '' };
  UI.modal({ title: id ? 'Editar modelo' : 'Novo modelo', size: 'lg', body: `<div class="form">${F.input('Título', 'titulo', d.titulo, { col: 'c8' })}${F.select('Tipo', 'tipo', ['Receituário', 'Atestado', 'Declaração', 'Termo de consentimento', 'Autorização', 'Orientações', 'Contrato', 'Outro'], d.tipo, { col: 'c4' })}${F.textarea('Texto', 'texto', d.texto, { rows: 16 })}<div class="muted tiny">Variáveis: {{paciente}}, {{cpf}}, {{rg}}, {{nascimento}}, {{data}}, {{data_extenso}}, {{profissional}}, {{cro}}, {{clinica}}, {{cidade}}, {{telefone}}, {{procedimento}}</div></div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Excluir este modelo? Os documentos já feitos não mudam.', { danger: true, ok: 'Excluir' }))) return false; s.docs = s.docs.filter(x => x.id !== id); saveS(); refresh(); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { Object.assign(d, F.read(m)); if (!id) s.docs.push(d); saveS(); refresh(); UI.toast('Modelo salvo'); } }] });
};
App.resetTpls = async () => { if (await UI.confirm('Restaurar os modelos padrão? Modelos personalizados com o mesmo nome serão substituídos.')) { const s = S(); const custom = s.docs.filter(d => !DOC_TEMPLATES.some(t => t.id === d.id)); s.docs = [...clone(DOC_TEMPLATES), ...custom]; saveS(); refresh(); } };
App.cfgCasca = () => { document.title = document.title.replace(/ · .*/, ' · ' + S().clinica.nome); const b = $('.sidebar .brand b'); if (b) b.textContent = S().clinica.nome; };

/* ---------- backup em arquivo ---------- */
const CFG_MAGICA = 'CLINICA-BACKUP-1';
const CfgBackup = {
  VOLTAS: 600000,
  b64: b => btoa(String.fromCharCode(...new Uint8Array(b))), de64: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
  // monta em pedaços (as fotos podem somar centenas de MB) e nunca leva a senha do app
  async montar() {
    const p = [`{"app":"Clinica Studio","versao":2,"exportadoEm":"${new Date().toISOString()}","dados":{`]; let n = 0;
    for (const [i, c] of COLS.entries()) {
      p.push(`${i ? ',' : ''}"${c}":[`); const ks = await DB.req(DB.db.transaction(c).objectStore(c).getAllKeys()); let pri = true;
      const l = c === 'photos' ? null : await DB.req(DB.db.transaction(c).objectStore(c).getAll());
      for (let j = 0; j < (l || ks).length; j++) { let o = l ? l[j] : await DB.req(DB.db.transaction(c).objectStore(c).get(ks[j])); if (!o) continue; if (c === 'settings') o = { ...o, pin: '' }; p.push((pri ? '' : ',') + JSON.stringify(o)); pri = false; n++; }
      p.push(']');
    }
    p.push('}}'); return { blob: new Blob(p, { type: 'application/json' }), n };
  },
  async chave(senha, sal, voltas) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: voltas }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); },
  async cifrar(blob, senha) {
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), cab = new TextEncoder().encode(`${CFG_MAGICA}\n${JSON.stringify({ v: this.VOLTAS, s: this.b64(sal), i: this.b64(iv), q: new Date().toISOString() })}\n`);
    return new Blob([cab, await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: cab }, await this.chave(senha, sal, this.VOLTAS), await blob.arrayBuffer())], { type: 'application/octet-stream' });
  },
  // devolve { cab, meta, corpo } se for arquivo protegido, ou null
  async abrir(f) {
    const t = new TextDecoder('latin1').decode(await f.slice(0, 600).arrayBuffer()); if (!t.startsWith(CFG_MAGICA + '\n')) return null;
    const fim = t.indexOf('\n', CFG_MAGICA.length + 1) + 1, cab = new TextEncoder().encode(t.slice(0, fim)), meta = JSON.parse(t.slice(CFG_MAGICA.length + 1, fim)); if (!(meta.v > 0 && meta.v <= 5e6)) throw new Error('arquivo danificado');
    return { cab, meta, corpo: () => f.slice(cab.length).arrayBuffer() };
  },
  async decifrar(a, senha) { const b = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.de64(a.meta.i), additionalData: a.cab }, await this.chave(senha, this.de64(a.meta.s), a.meta.v), await a.corpo()); return JSON.parse(new TextDecoder().decode(b)); },
  // o iPad só abre "Compartilhar" logo depois de um toque: por isso o arquivo pronto espera um botão
  entregar(nome, blob, n) {
    UI.modal({ title: 'Cópia pronta', size: 'sm', body: `<div class="cfg-pronto">${icon('check', 34)}<p><b>${n} registros</b> · ${cfgTam(blob.size)}</p><p class="small muted">Guarde fora deste aparelho: iCloud Drive, Google Drive ou pen drive.</p></div>`,
      actions: [{ label: 'Salvar arquivo', cls: 'primary', icon: 'download', onClick: () => { downloadFile(nome, blob, blob.type); S().ultimoBackup = new Date().toISOString(); saveS(); setTimeout(() => location.hash.startsWith('#/config') && refresh(), 300); } }] });
  },
  resumo: d => Object.fromEntries(COLS.filter(c => c !== 'settings').map(c => [c, (d[c] || []).length])),
  // confere o conteúdo antes de qualquer gravação
  validar(data) {
    if (!data || typeof data !== 'object' || !data.dados || typeof data.dados !== 'object') throw new Error('não é um arquivo de backup deste app');
    const out = {}; let fora = 0;
    for (const c of COLS) { const l = data.dados[c]; if (l === undefined) continue; if (!Array.isArray(l)) throw new Error('arquivo danificado'); const v = new Set(); out[c] = l.filter(o => { const ok = o && typeof o === 'object' && typeof o.id === 'string' && /^[^"'<>&\\\s]{1,120}$/.test(o.id) && !v.has(o.id) && !(c === 'patients' && typeof o.nome !== 'string'); if (ok) v.add(o.id); else fora++; return ok; }); }
    return { dados: out, fora };
  },
  async prever(data, { origem = '', copia = false } = {}) {
    const { dados, fora } = this.validar(data), arq = this.resumo(dados), agora = {};
    for (const c of Object.keys(arq)) agora[c] = await DB.req(DB.db.transaction(c).objectStore(c).count());
    const cols = Object.keys(arq).filter(c => (arq[c] || agora[c]) && !(copia && c === 'photos')), nome = c => SYNC_NOMES[c]?.[1] || c;
    UI.modal({ title: 'Conferir antes de recuperar', body: `<p class="mt0">${origem} de <b>${cfgData(data.exportadoEm) || 'data desconhecida'}</b></p>${fora ? `<div class="alert warn">${icon('alert', 18)}<div>${fora} registros estão danificados e ficarão de fora.</div></div>` : ''}
      <table class="tbl cfg-comp"><thead><tr><th></th><th class="right">Na cópia</th><th class="right">Hoje</th></tr></thead><tbody>${cols.map(c => `<tr><td>${esc(nome(c).charAt(0).toUpperCase() + nome(c).slice(1))}</td><td class="right"><b>${arq[c]}</b></td><td class="right ${arq[c] < agora[c] ? 'warn-t' : ''}">${agora[c]}</td></tr>`).join('')}</tbody></table>
      <div class="cfg-modo"><label><input type="radio" name="modo" value="falta" checked><span><b>Trazer só o que falta</b><small>Mantém tudo o que existe hoje e devolve o que não está mais aqui.</small></span></label><label><input type="radio" name="modo" value="tudo"><span><b>Voltar tudo para como estava</b><small>Troca os dados de hoje pelos da cópia${Cloud.on() ? ', também na nuvem e nos outros aparelhos' : ''}. O que foi criado depois da cópia sai.</small></span></label></div>
      ${copia ? '<p class="small muted">Esta cópia não tem fotos. As fotos atuais ficam como estão.</p>' : ''}`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Recuperar', cls: 'primary', onClick: async m => {
        const tudo = F.read(m).modo === 'tudo';
        if (tudo && !(await UI.confirm('Trocar <b>todos</b> os dados de hoje pelos da cópia? Antes disso, o app guarda uma cópia do estado atual neste aparelho.', { danger: true, ok: 'Trocar tudo' }))) return false;
        try {
          await CfgCopias.criar('Antes de recuperar', true); let n = 0;
          if (tudo) { const { pin = '', autoLock } = S(); const cfg = (dados.settings || []).find(x => x.id === 'main') || clone(S()); Object.assign(cfg, { pin, autoLock }); await DB.importAll({ ...dados, settings: [cfg] }, { manterFotos: copia }); n = Object.values(arq).reduce((a, b) => a + b, 0); }
          else n = await this.juntar(dados);
          Ativ.add('Dados recuperados', tudo ? 'Troca completa' : `${n} ${n === 1 ? 'registro devolvido' : 'registros devolvidos'}`); ensureSettings(); applyTheme(); buildShell(); render(); UI.toast(tudo ? 'Dados recuperados' : n ? `${n} ${n === 1 ? 'registro devolvido' : 'registros devolvidos'}` : 'Nada faltava: está tudo aqui');
        } catch (e) { console.warn(e); UI.toast('Não deu para recuperar. Nada foi alterado. ' + (/quota/i.test(e?.name) ? 'O aparelho está sem espaço.' : ''), 'err'); return false; }
      } }] });
  },
  // acrescenta só o que não existe, tudo numa gravação
  async juntar(dados) {
    const cols = COLS.filter(c => c !== 'settings' && dados[c]?.length), marca = Cloud.rastreia(); if (!cols.length) return 0;
    const tx = DB.db.transaction([...cols, 'outbox'], 'readwrite'), fim = DB.done(tx); let n = 0;
    for (const c of cols) { const s = tx.objectStore(c), tem = new Set(await DB.req(s.getAllKeys())); for (const o of dados[c]) if (!tem.has(o.id)) { s.put(o); if (marca) tx.objectStore('outbox').put(Cloud.item(c, o.id, false)); n++; } }
    await fim; await DB.loadAll(); Cloud.contar(); if (marca) Cloud.soon(500); return n;
  },
};
App.backup = async () => {
  if (!(await UI.confirm('Este arquivo não tem senha: quem o abrir consegue ler dados de saúde dos seus pacientes. Prefira o arquivo com senha.', { title: 'Arquivo simples', ok: 'Gerar assim mesmo' }))) return;
  if (!(await Lock.pedir('Para exportar os dados dos pacientes'))) return;
  UI.toast('Preparando…'); try { const { blob, n } = await CfgBackup.montar(); CfgBackup.entregar(`backup-clinica-${todayISO()}.json`, blob, n); } catch (e) { UI.toast('Não deu para gerar a cópia: ' + e.message, 'err'); }
};
App.backupProtegido = async () => {
  if (!window.crypto?.subtle) return UI.toast('Este navegador não consegue proteger o arquivo. Atualize o sistema.', 'err');
  if (!(await Lock.pedir('Para exportar os dados dos pacientes'))) return;
  UI.modal({ title: 'Senha do arquivo', size: 'sm', body: `<div class="cfg-pilha">${Senha.campos('Senha para este arquivo')}<div class="alert warn" style="margin:0">${icon('alert', 18)}<div>Anote em lugar seguro. <b>Sem a senha não há como abrir</b> o arquivo.</div></div><div class="small err-t" data-msg role="alert"></div></div>`,
    actions: [{ label: 'Gerar arquivo', cls: 'primary', icon: 'shield', onClick: async m => {
      const msg = $('[data-msg]', m), p1 = $('[name=p1]', m).value, p2 = $('[name=p2]', m).value, e = await Senha.validar(p1, p2); msg.className = 'small err-t'; if (e) { msg.textContent = e; return false; }
      msg.className = 'small muted'; msg.textContent = 'Protegendo…';
      try { const { blob, n } = await CfgBackup.montar(); const c = await CfgBackup.cifrar(blob, p1); setTimeout(() => CfgBackup.entregar(`backup-clinica-${todayISO()}.protegido`, c, n)); } catch (x) { msg.className = 'small err-t'; msg.textContent = 'Não deu para gerar: ' + x.message; return false; }
    } }] });
};
App.restore = async () => {
  const [f] = await pickFiles('*/*'); if (!f) return;
  try {
    const a = await CfgBackup.abrir(f); if (!a) { let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('não é um arquivo de backup deste app'); } return await CfgBackup.prever(d, { origem: 'Arquivo' }); }
    UI.modal({ title: 'Arquivo protegido', size: 'sm', body: `<p class="small muted mt0">Feito em ${cfgData(a.meta.q)}.</p><label class="fld"><span>Senha do arquivo</span><span class="cfg-olho"><input type="password" name="pw" autocomplete="off"><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label><div class="small err-t" data-msg role="alert"></div>`,
      actions: [{ label: 'Abrir', cls: 'primary', onClick: async m => { const msg = $('[data-msg]', m); msg.textContent = 'Abrindo…'; try { const d = await CfgBackup.decifrar(a, $('[name=pw]', m).value); setTimeout(() => CfgBackup.prever(d, { origem: 'Arquivo protegido' }).catch(e => UI.toast('Não foi possível ler: ' + e.message, 'err'))); } catch { msg.textContent = 'Senha incorreta ou arquivo danificado.'; return false; } } }] });
  } catch (e) { UI.toast('Não foi possível ler: ' + e.message, 'err'); }
};

/* ---------- cópias automáticas no aparelho ----------
   Uma por dia, as 7 últimas. Imagens grandes (assinaturas, logo) ficam guardadas uma vez só. */
const CfgCopias = {
  async todas() { return (await DB.req(DB.db.transaction('copias').objectStore('copias').getAll())).filter(c => c.id.startsWith('c-') && (!c.dono || c.dono === Cloud.meta.dono)).sort((a, b) => b.quando.localeCompare(a.quando)); },
  ligar() { const v = () => { if (!document.hidden) this.diaria(); }; setTimeout(v, 8000); setInterval(v, 1800e3); document.addEventListener('visibilitychange', () => setTimeout(v, 5000)); },
  async diaria() { try { if (Gate.el || !DB.all('patients').length) return; if ((await this.todas()).some(c => c.id === 'c-' + todayISO())) return; await this.criar(); } catch (e) { console.warn('cópia diária', e.message); } },
  async criar(motivo = '', extra = false) {
    const dados = {}, blobs = new Map(), n = {}; let tam = 0;
    const guarda = v => { if (typeof v === 'string') { if (v.length > 2000 && v.startsWith('data:')) { const h = 'b-' + SyncMerge.hash(v) + v.length.toString(36); blobs.set(h, v); return '§b:' + h; } return v; } if (Array.isArray(v)) return v.map(guarda); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = guarda(v[k]); return o; } return v; };
    for (const c of COLS) if (c !== 'photos') { const l = await DB.req(DB.db.transaction(c).objectStore(c).getAll()); n[c] = l.length; dados[c] = JSON.stringify(guarda(c === 'settings' ? l.map(x => ({ ...x, pin: '' })) : l)); tam += dados[c].length; }
    const novos = [...blobs].reduce((a, [, v]) => a + v.length, 0), est = await navigator.storage?.estimate?.().catch(() => null), livre = est?.quota ? est.quota - est.usage : Infinity;
    if (livre < (tam + novos) * 6) { await this.limpar(2); if (!extra) throw new Error('pouco espaço no aparelho'); }
    const tx = DB.db.transaction('copias', 'readwrite'), s = tx.objectStore('copias'), fim = DB.done(tx);
    s.put({ id: extra ? 'c-x' + Date.now() : 'c-' + todayISO(), quando: new Date().toISOString(), dono: Cloud.meta.dono || '', motivo, n, tam, dados, b: [...blobs.keys()] }); blobs.forEach((v, id) => s.put({ id, v }));
    await fim; await this.limpar(7);
  },
  async limpar(dias) {
    const l = await this.todas(), auto = l.filter(c => !c.id.startsWith('c-x')).slice(0, dias), ex = l.filter(c => c.id.startsWith('c-x')).slice(0, 3), fica = new Set([...auto, ...ex].flatMap(c => [c.id, ...(c.b || [])]));
    const tx = DB.db.transaction('copias', 'readwrite'), s = tx.objectStore('copias'), fim = DB.done(tx); (await DB.req(s.getAllKeys())).forEach(k => { if (!fica.has(k)) s.delete(k); }); await fim;
  },
  async agora() { try { await this.criar('Feita por você', true); UI.toast('Cópia guardada neste aparelho'); this.pintar(); } catch (e) { UI.toast('Não deu para copiar: ' + e.message, 'err'); } },
  async pintar() {
    const l = await this.todas(), el = $('#cfgCopias'); if (!el) return;
    el.innerHTML = l.length ? l.map(c => cfgLinha(cfgData(c.quando), `${c.motivo ? esc(c.motivo) + ' · ' : ''}${c.n.patients} ${c.n.patients === 1 ? 'paciente' : 'pacientes'}, ${c.n.appointments} agendamentos`, `<button class="btn" onclick="CfgCopias.ver('${c.id}')">Ver e recuperar</button>`)).join('') : 'A primeira cópia é feita alguns segundos depois de abrir o app com pacientes cadastrados.';
  },
  async ver(id) {
    const s = DB.db.transaction('copias').objectStore('copias'), c = await DB.req(s.get(id)); if (!c) return this.pintar();
    const bl = new Map(await Promise.all((c.b || []).map(async h => [h, (await DB.req(s.get(h)))?.v || '']))), volta = (k, v) => typeof v === 'string' && v.startsWith('§b:') ? bl.get(v.slice(3)) || '' : v;
    CfgBackup.prever({ exportadoEm: c.quando, dados: Object.fromEntries(Object.entries(c.dados).map(([k, t]) => [k, JSON.parse(t, volta)])) }, { origem: 'Cópia deste aparelho', copia: true });
  },
};
/* ---------- ações de conta e risco ---------- */
App.wipe = async () => {
  if (!(await Lock.pedir('Para apagar todos os dados'))) return;
  UI.modal({ title: 'Apagar todos os dados', size: 'sm', body: `<div class="cfg-pilha"><div class="alert err" style="margin:0">${icon('alert', 18)}<div>Pacientes, agenda, financeiro, documentos e fotos serão apagados${Cloud.on() ? ' <b>neste aparelho, na nuvem e em todos os outros aparelhos</b>' : ''}. As fotos não têm como voltar sem um backup em arquivo.</div></div>${F.check('Guardar antes uma cópia sem fotos neste aparelho', 'copia', true)}<label class="fld"><span>Para confirmar, digite APAGAR</span><input name="w" autocomplete="off" autocapitalize="characters"></label></div>`,
    onOpen: m => { const b = $('.modal-f .danger', m); b.disabled = true; $('[name=w]', m).oninput = e => { b.disabled = e.target.value.trim().toUpperCase() !== 'APAGAR'; }; },
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Apagar tudo', cls: 'danger', onClick: async m => {
      const f = F.read(m); if (f.w.toUpperCase() !== 'APAGAR') return false;
      try {
        if (f.copia) await CfgCopias.criar('Antes de apagar tudo', true); else { const tx = DB.db.transaction('copias', 'readwrite'); tx.objectStore('copias').clear(); await DB.done(tx); }
        const { pin, autoLock, tema } = S(); await DB.clearAll(); ensureSettings(); Object.assign(S(), { pin, autoLock, tema, onboarding: true }); saveS(); seedProcedures(); Ativ.add('Todos os dados apagados'); buildShell(); location.hash = '#/inicio'; render(); UI.toast('Dados apagados');
      } catch (e) { UI.toast('Não deu para apagar: ' + e.message, 'err'); return false; }
    } }] });
};
App.demo = async () => { if (!(await UI.confirm('Acrescentar pacientes, agenda, financeiro e estoque <b>fictícios</b>? Para tirá-los depois é preciso apagar um a um ou apagar tudo.', { ok: 'Carregar exemplos' }))) return; await CfgCopias.criar('Antes dos exemplos', true).catch(() => {}); loadDemo(); render(); UI.toast('Dados de exemplo carregados'); };
App.setPin = async () => { if (await Lock.pedir('Para criar outra')) { await Lock.criar(); refresh(); } };
App.tirarPin = async () => { if (!(await UI.confirm('Sem senha, qualquer pessoa com o aparelho em mãos vê os dados dos pacientes. Remover mesmo assim?', { danger: true, ok: 'Remover' }))) return; if (!(await Lock.pedir('Para remover a senha do app'))) return; S().pin = ''; saveS(); Ativ.add('Senha do app removida'); refresh(); UI.toast('Senha do app removida'); };
App.trocarSenhaConta = () => {
  if (!Cloud.on()) return Gate.show();
  UI.modal({ title: 'Trocar senha da conta', size: 'sm', body: `<div class="cfg-pilha"><label class="fld"><span>Senha atual</span><span class="cfg-olho"><input name="atual" type="password" autocomplete="current-password"><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label>${Senha.campos()}<p class="small muted" style="margin:0">Os outros aparelhos vão pedir a senha nova em até uma hora.</p><div class="small err-t" data-msg role="alert"></div></div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Trocar senha', cls: 'primary', onClick: async m => {
      const v = n => $(`[name=${n}]`, m).value, msg = $('[data-msg]', m), diz = t => { msg.textContent = t; return false; }; msg.textContent = '';
      if (!v('atual')) return diz('Digite a senha atual.'); const e = await Senha.validar(v('p1'), v('p2')); if (e) return diz(e); if (v('atual') === v('p1')) return diz('A senha nova precisa ser diferente da atual.');
      try { await Cloud.login(Cloud.sess.email, v('atual')); } catch (x) { return diz(x.status === 400 && /incorret/.test(x.message) ? 'A senha atual está incorreta.' : x.message); }
      try { await Cloud.trocarSenha(v('p1')); UI.toast('Senha trocada. Os outros aparelhos vão pedir a senha nova.'); setTimeout(refresh, 200); } catch (x) { return diz(x.message); }
    } }] });
};
App.cloudLogout = () => UI.modal({ title: 'Sair neste aparelho', size: 'sm', body: `<div class="cfg-pilha"><p style="margin:0">Seus dados continuam na nuvem. Para usar o app aqui de novo, será preciso entrar.</p>${Cloud.pendentes ? `<div class="alert warn" style="margin:0">${icon('alert', 18)}<div>${Cloud.pendentes} ${Cloud.pendentes > 1 ? 'alterações ainda não foram enviadas' : 'alteração ainda não foi enviada'}.</div></div>` : ''}${F.check('Remover também os dados guardados neste aparelho (use se ele não for só seu)', 'limpa', false)}</div>`,
  actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Sair', cls: 'primary', onClick: async m => {
    const limpa = F.read(m).limpa;
    if (limpa) { try { await Cloud.ciclo({ espera: true, forcar: true }); } catch {} const falta = await DB.req(DB.db.transaction('outbox').objectStore('outbox').count()); if (falta || Cloud._falhas.size) { UI.toast('Há alterações que ainda não chegaram à nuvem. Conecte à internet e tente de novo para não perdê-las.', 'err'); return false; } }
    await Ativ.add('Saída da conta'); Cloud.logout(); if (limpa) { await Cloud.limparLocal(); location.reload(); return; } setTimeout(() => Gate.show(), 50);
  } }] });
