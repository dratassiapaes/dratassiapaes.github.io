/* ======================= CONFIGURAÇÕES ======================= */
/* ---------- registro de atividades, sem dado clínico ----------
   add: fica só neste aparelho (entradas, exportações).  registra: vai para a nuvem (coleção logs) e aparece nos outros aparelhos; usado no que mexe com dinheiro e agenda.
   Nada no app edita ou apaga uma linha de logs, e recuperar uma cópia também não. */
const Ativ = {
  async add(oque, det = '') {
    try {
      const tx = DB.db.transaction('atividades', 'readwrite'), s = tx.objectStore('atividades'), q = new Date().toISOString(); s.put({ id: q + uid().slice(-4), quando: q, quem: Perfil.recepcao() ? `Recepção${Perfil.rec().nome ? ': ' + Perfil.rec().nome : ''}` : Cloud.sess?.email || Cloud.meta.email || 'Este aparelho', oque, det });
      const ks = await DB.req(s.getAllKeys()); ks.slice(0, Math.max(0, ks.length - 400)).forEach(k => s.delete(k));
    } catch {}
  },
  // x: { ref: 'coleção|id' do registro mexido, valor }. "rec" diz que foi a recepção, para a dentista ver no Início
  registra(oque, det = '', x = {}) { const q = new Date().toISOString(); return DB.put('logs', { id: 'lg' + uid(), quando: q, data: todayISO(), quem: Perfil.recepcao() ? `Recepção${Perfil.rec().nome ? ': ' + Perfil.rec().nome : ''}` : Perfil.autor?.() || Cloud.sess?.email || 'Dentista', rec: Perfil.recepcao(), oque, det, ...x }); },
  _ex: {},
  exclusao(c) { if (c === 'logs') return; this._ex[c] = (this._ex[c] || 0) + 1; clearTimeout(this._t); this._t = setTimeout(() => { const e = this._ex; this._ex = {}; Object.entries(e).forEach(([k, n]) => this.add('Exclusão', `${n} ${SYNC_NOMES[k]?.[n > 1 ? 1 : 0] || k}`)); }, 700); },
  lista() { return DB.req(DB.db.transaction('atividades').objectStore('atividades').getAll()).then(l => [...l, ...DB.all('logs')].sort((a, b) => String(b.quando).localeCompare(String(a.quando)))); },
};
// toda saída de arquivo entra no registro, só com o tipo (o nome pode identificar o paciente)
// e exportar listas e cópias é só com a dentista (a recepção baixa foto e PDF)
{ const cfgBaixar = downloadFile; downloadFile = function (nome, ...r) { if (Perfil.recepcao() && !/\.(jpe?g|png|pdf)$/i.test(nome) && Perfil.barra('Exportar dados é só com a dentista.')) return; Ativ.add('Exportação', /^backup/.test(nome) ? 'Backup' : `Arquivo ${String(nome).split('.').pop().toUpperCase()}`); return cfgBaixar(nome, ...r); }; }

/* ---------- telas ---------- */
const CFG_SECOES = [
  ['clinica', 'Clínica', 'home', 'Dados, logo e assinatura'], ['agenda', 'Agenda e horários', 'calendar', 'Expediente, dias e intervalos'], ['mensagens', 'Mensagens', 'wa', 'Textos de WhatsApp'], ['documentos', 'Documentos', 'file', 'Modelos de atestados e termos'],
  ['conta', 'Conta e segurança', 'shield', 'Senhas, bloqueio e atividades'], ['equipe', 'Recepção', 'users', 'Acesso separado, com senha própria'], ['backup', 'Backup', 'download', 'Cópias e recuperação'], ['ia', 'Assistente', 'ia', 'Inteligência artificial'], ['aparencia', 'Aparência', 'sparkles', 'Claro ou escuro'], ['listas', 'Listas', 'layers', 'Pagamentos, categorias e etiquetas'], ['avancado', 'Avançado', 'settings', 'Instalar, exemplos e apagar dados']];
/* partes automáticas dos textos: o que fica guardado é {{nome}}; na tela aparece o nome em português */
const CFG_ROT = { nome: 'Nome do paciente', nome_completo: 'Nome completo', clinica: 'Nome do consultório', profissional: 'Nome da dentista', telefone: 'Telefone do consultório', data: 'Data', hora: 'Horário', procedimento: 'Procedimento', ultima: 'Última visita', valor: 'Valor', vencimento: 'Vencimento', descricao: 'Descrição da cobrança', total: 'Total do orçamento', itens: 'Itens do orçamento', condicoes: 'Condições de pagamento', validade: 'Validade do orçamento',
  paciente: 'Nome do paciente', cpf: 'CPF', rg: 'RG', nascimento: 'Nascimento', data_extenso: 'Data por extenso', cro: 'CRO', cidade: 'Cidade', contratante: 'Contratante', contratada: 'Contratada', identificacao: 'Quem assina (paciente ou responsável)' };
const CFG_VARS_MSG = 'nome clinica profissional data hora procedimento ultima valor vencimento total itens condicoes validade'.split(' '), CFG_VARS_DOC = 'paciente cpf rg nascimento identificacao data data_extenso profissional cro clinica cidade telefone procedimento contratante contratada'.split(' ');
const cfgChips = l => `<div class="chips cfg-vars" role="group" aria-label="Inserir no texto">${l.map(v => `<button type="button" class="chip" data-var="${v}">${icon('plus', 14)} ${CFG_ROT[v]}</button>`).join('')}</div>`;
// toque na etiqueta insere no texto em que a pessoa está escrevendo
function cfgInserir(r) {
  let campo; r.addEventListener('focusin', e => { if (e.target.tagName === 'TEXTAREA') campo = e.target; }); r.addEventListener('pointerdown', e => { if (e.target.closest('[data-var]')) e.preventDefault(); });
  r.addEventListener('click', e => { const v = e.target.closest('[data-var]')?.dataset.var; if (!v) return; campo ||= $$('textarea', r).length === 1 ? $('textarea', r) : null; if (!campo) return UI.toast('Toque primeiro no texto que quer mudar', 'err'); campo.focus(); campo.setRangeText(`{{${v}}}`, campo.selectionStart, campo.selectionEnd, 'end'); ['input', 'change'].forEach(t => campo.dispatchEvent(new Event(t, { bubbles: true }))); });
}
/* prévia da mensagem com uma paciente inventada: só recebe o que o app realmente preenche naquele tipo de mensagem */
const CfgPrevia = {
  tem: { confirmacao: 'data hora procedimento', lembrete: 'data hora procedimento', encaixe: 'data hora procedimento', remarcacao: 'data hora procedimento', aniversario: '', retorno: 'procedimento ultima', inativo: 'procedimento ultima', orcamento: 'itens total condicoes validade', cobranca: 'valor vencimento descricao' },
  html(k, t) {
    const d = addDays(todayISO(), 1), ex = { data: fmtDiaSemana(d), hora: '14:30', procedimento: 'Limpeza', ultima: fmtDate(addMonths(todayISO(), -6)), valor: brl(250), vencimento: fmtDate(d), descricao: 'Limpeza', itens: `• Limpeza: ${brl(250)}\n• Clareamento: ${brl(950)}`, total: brl(1200), condicoes: 'Pagamento: 3x de ' + brl(400), validade: fmtDate(addDays(todayISO(), 30)) };
    const vars = msgVars({ nome: 'Marina Souza' }, Object.fromEntries((this.tem[k] || '').split(' ').filter(Boolean).map(v => [v, ex[v]]))), falta = [...new Set([...String(t || '').matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]).filter(v => vars[v] === undefined))];
    return `<div class="cfg-balao">${esc(fillTpl(t, vars)).replace(/\*([^*\n]+)\*/g, '<b>$1</b>') || '<span class="muted">Mensagem vazia</span>'}</div>${falta.length ? `<div class="small warn-t">${falta.map(v => `"${esc(CFG_ROT[v] || v)}"`).join(', ')} ${falta.length > 1 ? 'não existem' : 'não existe'} nesta mensagem e ${falta.length > 1 ? 'vão' : 'vai'} em branco.</div>` : ''}`;
  },
};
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
      <div class="card"><h3>Assinatura da profissional</h3><p class="small muted">Sai sozinha nos recibos, orçamentos e impressos que você emite. Em termos e evoluções, você confirma na hora de assinar.</p><div class="btns">${c.assinatura ? `<img class="sig-img" src="${esc(c.assinatura)}" alt="Assinatura">` : '<span class="muted small">Não cadastrada</span>'}<button type="button" class="btn" onclick="App.setProfSig()">${icon('pen', 16)} ${c.assinatura ? 'Refazer' : 'Cadastrar'}</button>${c.assinatura ? `<button type="button" class="btn ghost" onclick="App.cfgSemAssinatura()">Remover</button>` : ''}</div></div>`;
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
    return `<div class="card" id="cfgMsgs" data-auto><h3>Textos prontos de WhatsApp</h3><p class="small muted">O app troca as partes entre chaves pelos dados de cada paciente. Toque no texto e depois numa etiqueta para acrescentar.</p>${cfgChips(CFG_VARS_MSG)}
      ${l.map(([k, t]) => `<div class="cfg-msg-i">${F.textarea(t, 'msgs.' + k, s.msgs[k], { rows: 5 })}<div class="cfg-prev"><small>Como a paciente recebe</small><div data-previa="${k}">${CfgPrevia.html(k, s.msgs[k])}</div></div></div>`).join('')}</div>`;
  },
  documentos() {
    const docs = S().docs, c = S().clinica, linha = d => `<button type="button" class="li cfg-bt" onclick="App.editTpl(${js(d.id)})">${icon('file', 20)}<span class="grow"><span class="t">${esc(d.titulo)}</span>${d.tipo === 'Outro' || norm(d.titulo).startsWith(norm(d.tipo)) ? '' : `<span class="s">${esc(d.tipo)}</span>`}</span>${icon('right', 16)}</button>`;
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
      <div class="card"><h3>Se perder o aparelho</h3><p>A senha do app esconde os dados de quem mexer no aparelho, mas não embaralha o que está gravado nele. Quem faz isso é o <b>código do iPad ou do iPhone</b>: deixe sempre um ligado, em Ajustes, Face ID e Código (ou Touch ID e Código).</p>
      ${Cloud.enabled() ? '<p class="mb0"><b>Perdeu ou roubaram?</b></p><ol class="cfg-passos"><li>Entre no app por outro aparelho e troque a senha da conta, aqui nesta tela. Isso desconecta os outros aparelhos, que param de receber dados em até uma hora.</li><li>Em icloud.com/find, marque o aparelho como perdido ou apague tudo nele.</li></ol>' : '<p class="mb0"><b>Perdeu ou roubaram?</b> Em icloud.com/find, marque o aparelho como perdido ou apague tudo nele. Sem a nuvem, só um backup em arquivo traz os dados de volta.</p>'}</div>
      <div class="card"><h3>Registro de atividades</h3><p class="small muted">Descontos, cobranças retiradas e horários cancelados pela recepção aparecem de todos os aparelhos, com o paciente e o valor. Entradas e exportações, só deste.</p><div id="cfgAtiv" class="small muted">Carregando…</div></div>`;
  },
  equipe() {
    const s = S(), r = Perfil.rec(), on = Perfil.ativo(), ve = r.ve || {};
    const campos = `<div class="form">${F.input('Nome de quem usa', 'equipe.nome', r.nome, { ph: 'Ex.: Ana', attrs: 'maxlength="40" autocomplete="off"' })}</div>
      <div class="sec-t" style="margin-top:20px">O que a recepção vê</div><p class="small muted">Sempre: agenda, pacientes (cadastro e contato), orçamentos, receber pagamentos, contratos e autorizações de privacidade (LGPD), tabela de preços, tarefas, estoque, laboratório, esterilização e relacionamento.</p><p class="small muted">Por segurança do paciente, a recepção também vê a alergia e um aviso de que existe um alerta clínico, sem dizer qual. O resto, só se você marcar:</p>
      <div class="cfg-ve">${[['prontuario', 'Prontuário e parte clínica', 'Evoluções, anamnese, odontograma, fotos, receitas, atestados e termos'], ['financeiro', 'Financeiro completo', 'Todos os lançamentos, despesas e caixa'], ['relatorios', 'Relatórios e valores do mês', 'Faturamento, metas, custos e lucro'], ['config', 'Configurações', 'Agenda, mensagens, listas e modelos. Senhas, nuvem e cópias continuam só com você']].map(([k, t, d]) => F.check(`<b>${t}</b><small>${d}</small>`, 'equipe.ve.' + k, ve[k])).join('')}</div>
      <div class="form mt">${F.input('Desconto máximo que a recepção pode dar (%)', 'equipe.descontoMax', numBR(Fin.descontoMax()), { attrs: 'inputmode="decimal" maxlength="6" autocomplete="off"' })}</div><p class="small muted">Acima disso, só você. Com 0, a recepção não dá desconto.</p>
      <div class="form mt">${F.input('Máximo de parcelas que a recepção pode fazer', 'equipe.parcelasMax', Fin.parcMax(), { type: 'number', attrs: 'min="1" max="48" step="1" inputmode="numeric" autocomplete="off"' })}</div><p class="small muted">Vale para boleto, Pix e outras cobranças em aberto. Cartão passado na maquininha não entra nesta conta.</p>`;
    return `<div class="card" id="cfgEquipe" data-auto><h3><span class="grow">Acesso da recepção</span>${on ? '<span class="pill ok">Ligado</span>' : ''}</h3><p>A recepção entra com uma senha própria e vê só o que você deixar. É uma separação dentro do app para o dia a dia, não uma conta separada: os dados continuam no mesmo aparelho.</p>
      ${s.pin ? `${campos}${on ? '' : `<button type="button" class="btn primary mt" onclick="App.ligarRecepcao()">${icon('lock', 16)} Criar a senha e ligar</button>`}` : `<div class="alert warn">${icon('lock')}<div>Primeiro é preciso ter a <b>sua</b> senha do app. É ela que separa o seu acesso do da recepção.</div></div><button type="button" class="btn primary" onclick="App.setPin()">Criar a minha senha</button>`}</div>
      ${on ? `<div class="card"><h3>Senha da recepção</h3>${cfgLinha('Senha', 'Diferente da sua. Se ela esquecer, crie outra aqui.', '<button class="btn" onclick="App.senhaRecepcao()">Alterar</button>')}${cfgLinha('Trocar de pessoa', 'Use Trocar no menu (no iPhone, em Mais). O app bloqueia e abre conforme a senha digitada.', `<button class="btn" onclick="Perfil.trocar()">Trocar agora</button>`)}${cfgLinha('Desligar', 'O app volta a ter só a sua senha', '<button class="btn ghost" onclick="App.desligarRecepcao()">Desligar</button>')}</div>` : ''}`;
  },
  backup() {
    const s = S();
    return `<div class="card"><h3>Guardar uma cópia</h3><p class="small muted">${Cloud.on() ? 'Seus dados já ficam na nuvem. O arquivo é uma segurança extra: faça um por mês.' : 'Os dados estão só neste aparelho. Faça uma cópia por semana e guarde fora dele.'} ${s.ultimoBackup ? `Última: <b>${cfgData(s.ultimoBackup)}</b>.` : '<b>Nenhuma cópia em arquivo ainda.</b>'}</p>
      <div class="cfg-op"><button type="button" onclick="App.backupProtegido()">${icon('shield', 26)}<b>Arquivo com senha</b><span>Recomendado. Só abre com a senha que você escolher.</span></button><button type="button" onclick="App.backup()">${icon('download', 26)}<b>Arquivo simples</b><span>Qualquer pessoa com o arquivo consegue ler os dados.</span></button></div></div>
      <div class="card"><h3>Recuperar de um arquivo</h3><p class="small muted">Você vê o conteúdo antes de confirmar.</p><button class="btn" onclick="App.restore()">${icon('upload', 18)} Escolher arquivo</button></div>
      <div class="card"><h3><span class="grow">Cópias automáticas neste aparelho</span><button class="btn" onclick="CfgCopias.agora()">Copiar agora</button></h3><p class="small muted">Uma por dia, as 7 últimas, sem as fotos. Servem para desfazer um engano.</p><div id="cfgCopias" class="small muted">Carregando…</div></div>`;
  },
  ia: () => IA.tela(),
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
    const secoes = CFG_SECOES.filter(x => Perfil.podeTela('config', x[0])), at = secoes.find(x => x[0] === sec) || secoes[0];
    return `<div class="cfg ${sec ? 'cfg-dentro' : ''}"><nav class="cfg-nav" aria-label="Seções das configurações">${secoes.map(([k, l, ic, d]) => `<a href="#/config/${k}" class="${k === at[0] ? 'on' : ''}" ${k === at[0] ? 'aria-current="page"' : ''}>${icon(ic)}<span><b>${l}</b><small>${k === 'conta' && !S().pin ? '<span class="warn-t">O app está sem senha</span>' : d}</small></span>${icon('right', 16)}</a>`).join('')}</nav>
      <section class="cfg-pain"><a class="cfg-volta" href="#/config">${icon('left', 18)} Configurações</a><header><h2>${at[1]}</h2><span class="cfg-salvo" role="status"></span></header>${CfgTelas[at[0]]()}</section></div>`;
  },
  after() {
    const r = $('.cfg-pain'); cfgInserir(r);
    r.addEventListener('change', e => { const sec = e.target.closest('[data-auto]'); if (sec) App.saveCfg(sec.id, true); const f = e.target.closest('.cfg-forma'); if (f) { const o = S().formas[+f.dataset.i], k = e.target.dataset.k; if (k === 'nome') { if (!e.target.value.trim()) { e.target.value = o.nome; return; } o.nome = e.target.value.trim(); } else { o.taxa = Math.min(100, Math.max(0, num(e.target.value))); e.target.value = numBR(o.taxa); } saveS(); App.cfgSalvo(); } });
    r.addEventListener('input', e => { const k = e.target.name?.startsWith('msgs.') && e.target.name.slice(5), el = k && $(`[data-previa="${k}"]`, r); if (el) el.innerHTML = CfgPrevia.html(k, e.target.value); });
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
  if (f.equipe && !Perfil.recepcao()) {
    const { descontoMax: d, parcelasMax: pm, ...r } = f.equipe, e = Object.assign((s.equipe ||= {}).recepcao ||= {}, r), era = Fin.descontoMax(), i = $(`#${secId} [name="equipe.descontoMax"]`);
    // só grava quando muda, para não disputar com outro aparelho; vazio volta ao padrão de 10%
    if (i) { const n = String(d ?? '').trim() ? finPct(d) : 10; if (Number.isNaN(n)) UI.toast('O desconto vai de 0 a 100%', 'err'); else if (n !== era) { e.descontoMax = n; Ativ.add('Desconto máximo da recepção', numBR(n) + '%'); } i.value = numBR(Fin.descontoMax()); }
    const j = $(`#${secId} [name="equipe.parcelasMax"]`); if (j) { const n = String(pm ?? '').trim() ? finInt(pm, 1, 48) : 12; if (n !== Fin.parcMax()) { e.parcelasMax = n; Ativ.add('Máximo de parcelas da recepção', String(n)); } j.value = Fin.parcMax(); }
  }
  if (f.inativoDias !== undefined) s.inativoDias = +f.inativoDias || 180;
  saveS(); if (silencioso) { if (f.clinica) App.cfgCasca(); App.cfgSalvo(); return; } buildShell(); render(); UI.toast('Configurações salvas');
};
App.setLogo = async () => { const [f] = await pickFiles(); if (!f) return; try { S().clinica.logo = await readPNG(f, 400); } catch { return UI.toast('Não consegui ler essa imagem', 'err'); } saveS(); buildShell(); render(); };
App.setLogoFull = async () => { const [f] = await pickFiles(); if (!f) return; try { S().clinica.logoCompleto = await readPNG(f, 900); } catch { return UI.toast('Não consegui ler essa imagem', 'err'); } saveS(); buildShell(); render(); UI.toast('Logo atualizado'); };
App.setProfSig = async () => { const s = await signaturePad('Sua assinatura (profissional)'); if (s) { S().clinica.assinatura = s; saveS(); refresh(); } };
App.editTpl = id => {
  const s = S(); const d = id ? s.docs.find(x => x.id === id) : { id: uid(), tipo: 'Outro', titulo: '', texto: '' };
  UI.modal({ title: id ? 'Editar modelo' : 'Novo modelo', size: 'lg', body: `<div class="form">${F.input('Título', 'titulo', d.titulo, { col: 'c8' })}${F.select('Tipo', 'tipo', ['Receituário', 'Atestado', 'Declaração', 'Termo de consentimento', 'Autorização', 'Orientações', 'Contrato', 'Outro'], d.tipo, { col: 'c4' })}${F.textarea('Texto', 'texto', d.texto, { rows: 16 })}<div class="fld"><span>Acrescentar ao texto</span>${cfgChips(CFG_VARS_DOC)}</div></div><p class="small muted" style="margin-bottom:0">O app troca as partes entre chaves pelos dados do paciente ao criar o documento.</p>`, onOpen: cfgInserir,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Excluir este modelo? Os documentos já feitos não mudam.', { danger: true, ok: 'Excluir' }))) return false; s.docs = s.docs.filter(x => x.id !== id); saveS(); refresh(); } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { Object.assign(d, F.read(m)); if (!id) s.docs.push(d); saveS(); refresh(); UI.toast('Modelo salvo'); } }] });
};
App.resetTpls = async () => { if (await UI.confirm('Restaurar os modelos padrão? Modelos personalizados com o mesmo nome serão substituídos.')) { const s = S(); const custom = s.docs.filter(d => !DOC_TEMPLATES.some(t => t.id === d.id)); s.docs = [...clone(DOC_TEMPLATES), ...custom]; saveS(); refresh(); } };
App.cfgCasca = () => { document.title = document.title.replace(/ · .*/, ' · ' + S().clinica.nome); const b = $('.sidebar .brand b'); if (b) b.textContent = S().clinica.nome; };

/* ---------- backup em arquivo ---------- */
const CFG_MAGICA = 'CLINICA-BACKUP-1';
// nenhuma senha do app sai em cópia
const cfgSemSenha = s => ({ ...s, pin: '', ...(s.ia ? { ia: { chave: '', ligada: false } } : {}), ...(s.equipe?.recepcao ? { equipe: { ...s.equipe, recepcao: { ...s.equipe.recepcao, pin: '', ativo: false } } } : {}) });
/* ---------- tipos dos campos de uma cópia ----------
   Um arquivo mexido pode trazer texto no lugar de lista, número no lugar de data e assim por diante, e a tela que lê esse campo para de abrir.
   Lo/Ls/L: lista de objetos, de textos, qualquer. O: objeto. Os: objeto só com valores simples. N: número. D: data. S: texto. K: palavra curta de uma lista do app. E: valor simples */
const CfgTipos = (() => {
  const g = {}, poe = (t, s) => s.split(' ').forEach(k => g[k] = t);
  poe('Lo', 'anamneseHist odoHist representanteHist unidos contatos itens opcoes produtos materiais lotes adendos historico pontos fases consumos refacoes pacientes baixas meds formas docs precos resultados retirados fotosExcluidas linhas campos finFixas');
  poe('Ls', 'tags procedimentos registros catReceita catDespesa origens pular fotos'); poe('L', 'dias aus ps mg sg pl');
  poe('O', 'endereco prefs odontograma anamnese representante autorizaImagem alertaAntes pag assinaturas prof anulado marcas clinica agenda equipe recepcao ve taxasCartao fur r'); poe('Os', 'msgs faces marks finCatTipo');
  poe('N', 'valor preco custo duracao qtd minimo ideal desconto sessoes feitas nota total intervalo retornoDias prazoDias custoOutros taxaPct cartaoParcelas opcao troco trocoProximo diferenca entradas saidas sistema contado juros multa semCobranca taxa slot inativoDias autoLock custoHora procTaxa procMargem x y u');
  poe('D', 'nascimento data vencimento pagoEm validade prazo competencia previsao envio recebido prova instalado proxData proxima biologicoData ultimoContato ultimoBackup em ate');
  poe('S', 'inicio fim nome titulo descricao obs celular telefone email cpf rg origem profissao apelido emergencia emergenciaTel responsavel responsavelCpf responsavelTel responsavelParentesco texto base regiao procNomes anestesia intercorrencias orientacoes profissional forma categoria fornecedor unidade codigo lote motivo autor por interesse laboratorio material marca serie condicoes pacienteNome indicadoPor explica comentario cidade uf rua bairro cep complemento produto reg prod plano d reacao quando uso contato motivoRecusa recusaObs proxAcao cro diluicao odoObs quem foto img thumb src logo logoCompleto assinatura assinaturaProf assinanteNome criadoPor');
  poe('K', 'v status tipo kind hora etapa prioridade canal sexo quimico biologico periodo un repetir descontoTipo'); poe('E', 'numero tempo temperatura pressao parcela parcelas entrada formaEntrada dente dentes cor mob');
  const NULO = /^(anamnese|representante|autorizaImagem|prof|anulado|a|b)$/, ID = /^[^"'<>&\\\s]{0,120}$/, simples = v => v === null || typeof v !== 'object', obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const real = s => { const d = new Date(s.slice(0, 10) + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s.slice(0, 10); }, data = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d(T[\d:.]{4,15}(Z|[+-]\d\d:?\d\d)?)?$/.test(s) && real(s) && !isNaN(new Date(s));
  const tipo = (c, pai, k) => k === 'd' && c === 'perio' && !pai ? 'O' : k === 'd' && pai === 'odoHist' ? 'D' : /^[ab]$/.test(k) && pai === 'odoHist' ? 'O' : k === 'campos' && c === 'documents' && !pai ? 'Os' : pai === 'prefs' && k === 'periodo' ? 'L' : pai === 'prefs' || k === 'endereco' && c !== 'patients' ? 'S' : k === 'ate' && c === 'settings' || k === 'numero' && /^(labs|sterilizations)$/.test(c) ? 'N' : g[k] || (/[a-z]Em$/.test(k) && k !== 'clinicaEm' ? 'D' : '');
  const filhos = { odontograma: 'O', assinaturas: 'O', r: 'O', alertaAntes: 'O', taxasCartao: 'Lo' };
  // devolve o valor no tipo certo; o mesmo valor quando já estava certo
  const acerta = (t, k, v) => {
    if (t[0] === 'L') { if (!Array.isArray(v)) return []; const l = t === 'Lo' ? v.filter(obj) : t === 'Ls' ? v.filter(x => typeof x === 'string' && (!/^(procedimentos|registros|fotos)$/.test(k) || ID.test(x))) : v.filter(simples); return l.length === v.length ? v : l; }
    if (t === 'O') return obj(v) || v === null && NULO.test(k) ? v : NULO.test(k) ? null : {};
    if (t === 'Os') return obj(v) ? Object.values(v).every(simples) ? v : Object.fromEntries(Object.entries(v).filter(([, x]) => simples(x))) : {};
    if (t === 'N') return typeof v === 'number' || v === '' || v === null ? v : typeof v === 'string' && /^\s*-?[\d.]+(,\d+)?\s*$/.test(v) ? num(v) : 0;
    if (t === 'D') return v === '' || data(v) || v === null && k === 'pagoEm' ? v : '';
    if (t === 'E') return simples(v) && typeof v !== 'boolean' ? v : '';
    return typeof v === 'number' ? String(v) : typeof v !== 'string' || t === 'K' && /[<>"]/.test(v) ? '' : v;
  };
  const anda = (c, o, pai, st) => {
    for (const k of Object.keys(o)) {
      const v = o[k], t = pai === 'marcas' ? '' : filhos[pai] || (c === 'perio' && pai === 'd' ? 'O' : tipo(c, pai, k)); if (v === undefined) continue;
      if (t) { const n = acerta(t, k, v); if (n !== v) { if (v !== null) st.n++; if (filhos[pai] || c === 'perio' && pai === 'd') delete o[k]; else o[k] = n; } }
      if (t !== 'Os' && o[k] && typeof o[k] === 'object') anda(c, o[k], Array.isArray(o) ? pai : k, st);
    }
  };
  // sem estes campos a tela não abre: tira do que o registro ainda tem de data, ou recusa
  const DATA = /^(records|documents|budgets|facemaps|perio|plans|packages|surveys|cashClosings|logs)$/, NOME = /^(patients|procedures|products|suppliers|leads)$/;
  return (c, o) => {
    const st = { n: 0 }; anda(c, o, '', st);
    if (DATA.test(c) || c === 'sterilizations' && (o.kind || 'ciclo') !== 'equip') { if (!o.data) { const d = [o.criadoEm, o.trancadoEm, o.congeladoEm, o.fechadoEm, o.atualizadoEm].find(Boolean); if (!d) return null; o.data = Tranca.dia(d); st.n++; } }
    if (c === 'appointments' && (!o.data || !/^\d\d?:\d\d$/.test(o.hora || ''))) return null;
    if (NOME.test(c) && !o.nome) { if (c === 'patients') return null; o.nome = 'Sem nome'; st.n++; }
    return st.n;
  };
})();
const CfgBackup = {
  VOLTAS: 600000,
  b64: b => btoa(String.fromCharCode(...new Uint8Array(b))), de64: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
  // monta em pedaços (as fotos podem somar centenas de MB) e nunca leva a senha do app
  async montar() {
    const p = [`{"app":"Clinica Studio","versao":2,"exportadoEm":"${new Date().toISOString()}","dados":{`]; let n = 0;
    for (const [i, c] of COLS.entries()) {
      p.push(`${i ? ',' : ''}"${c}":[`); const ks = await DB.req(DB.db.transaction(c).objectStore(c).getAllKeys()); let pri = true;
      const l = c === 'photos' ? null : await DB.req(DB.db.transaction(c).objectStore(c).getAll());
      for (let j = 0; j < (l || ks).length; j++) { let o = l ? l[j] : await DB.req(DB.db.transaction(c).objectStore(c).get(ks[j])); if (!o) continue; if (c === 'settings') o = cfgSemSenha(o); p.push((pri ? '' : ',') + JSON.stringify(o)); pri = false; n++; }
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
  // confere o conteúdo antes de qualquer gravação. "nossa": cópia feita e guardada por este aparelho, que volta exatamente como foi feita
  validar(data, nossa = false) {
    if (!data || typeof data !== 'object' || !data.dados || typeof data.dados !== 'object') throw new Error('não é um arquivo de backup deste app');
    const out = {}, recus = new Map(); let fora = 0, imgs = 0, corr = 0;
    // o arquivo pode ter sido mexido por alguém: imagem só nos formatos que o app grava, identificador sem caractere que vire código e cada campo no tipo que as telas esperam
    const IMG = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/, CAMPO = /^(foto|img|thumb|src|logo|logoCompleto|assinatura\w*)$/, ID = /^[^"'<>&\\\s]{0,120}$/;
    const limpa = o => { for (const k of Object.keys(o)) { const v = o[k]; if (/(^id|Ids?)$/.test(k) && v !== null && v !== undefined) { if (typeof v === 'number') o[k] = String(v); else if (Array.isArray(v) ? !v.every(x => typeof x === 'string' && ID.test(x)) : typeof v !== 'string' || !ID.test(v)) return false; } if (typeof v === 'string') { if (v && (CAMPO.test(k) || /^\s*data:[a-z]+\/[\w.+-]+[;,]/i.test(v)) && !IMG.test(v)) { o[k] = ''; imgs++; } } else if (v && typeof v === 'object' && !limpa(v)) return false; } return true; };
    for (const c of COLS) {
      const l = data.dados[c]; if (l === undefined) continue; if (!Array.isArray(l)) throw new Error('arquivo danificado'); const v = new Set();
      out[c] = l.filter(o => {
        let ok = o && typeof o === 'object' && typeof o.id === 'string' && /^[^"'<>&\\\s]{1,120}$/.test(o.id) && !v.has(o.id) && !(c === 'patients' && typeof o.nome !== 'string');
        if (ok && !nossa) { ok = limpa(o); const n = ok ? CfgTipos(c, o) : null; if (n === null) ok = false; else if (n) corr++; }
        if (ok) v.add(o.id); else { fora++; if (o && typeof o === 'object' && typeof o.id === 'string' && !v.has(o.id)) recus.set(c + '|' + o.id, { c, o }); } return ok;
      });
    }
    (out.products || []).forEach(o => delete o.sl); // conta do estoque por aparelho: é refeita a partir dos lotes
    return { dados: out, fora, imgs, corr, recus };
  },

  /* ----- o que está fechado pelo app -----
     Assinado, aprovado, emitido, anulado, trancado ou fechado pelo fim do dia. Por padrão nada disso é trocado nem apagado ao recuperar uma cópia. */
  fechado(c, o) {
    try { return !!(SELO[c]?.ok(o) || { records: Pront.fechado, documents: d => !Docs.exige(d), budgets: b => b.anulado, facemaps: x => Tranca.sim(x), perio: x => Tranca.sim(x) }[c]?.(o)); } catch { return !!SELO[c]; }
  },
  versao: (c, o) => { const { sl, ...r } = SyncMerge.limpo(o); return SyncMerge.chave(c === 'products' ? r : { ...r, ...(sl === undefined ? {} : { sl }) }); },
  marca: (c, o) => SyncMerge.hash(CfgBackup.versao(c, o)),
  // registro assinado cujo código não confere não vale: fica o de hoje; se não existe hoje, entra anulado, e a anamnese entra sem a assinatura
  async conferirSelos(dados) {
    const ruins = []; let sem = 0; const ps = new Map((dados.patients || []).map(p => [p.id, p])), unidos = p => (p?.unidos || []).map(u => u?.dados?.id).filter(Boolean);
    const um = async (c, l, i) => {
      const x = l[i], h = DB.get(c, x.id); if (h && this.versao(c, h) === this.versao(c, x)) return;
      const selado = SELO[c].ok(x); if (!x.codigo) { if (selado && !x.anulado && (x.assinatura || x.assinaturaProf)) sem++; return; }
      const f = c === 'records' ? Pront.conteudo : Docs.conteudo; let ok = false;
      for (const pacienteId of new Set([x.pacienteId, ...unidos(ps.get(x.pacienteId)), ...unidos(pac(x.pacienteId))])) { let s = ''; try { s = await Pront.sha(f({ ...x, pacienteId })); } catch { break; } if (!s) { sem++; return; } if (s === x.codigo) { ok = true; break; } }
      if (ok) return; ruins.push({ c, o: x, fica: !!h });
      if (h) l[i] = clone(h); else x.anulado = x.anulado || { em: new Date().toISOString(), autor: 'Recuperação de cópia', motivo: 'Veio de uma cópia em que o conteúdo não é o mesmo que foi assinado.' };
    };
    for (const c of ['records', 'documents']) { const l = dados[c] || []; for (let i = 0; i < l.length; i += 200) await Promise.all(l.slice(i, i + 200).map((_, j) => um(c, l, i + j))); }
    for (const p of dados.patients || []) {
      const hoje = pac(p.id); if (hoje && this.versao('patients', hoje) === this.versao('patients', p)) continue; const de = hoje ? Anam.versoes(hoje) : [];
      const ver = async a => {
        if (!a?.assinatura && !a?.codigo) return a; if (!a.codigo) { sem++; return a; }
        const s = await Pront.codigoAnam(a); if (!s) { sem++; return a; } if (s === a.codigo) return a;
        ruins.push({ c: 'anamneses', o: p, fica: !!hoje }); const nossa = de.find(t => (t.em || t.data) === (a.em || a.data)); if (nossa) return clone(nossa);
        const { codigo, ...r } = a; return { ...r, assinatura: '', assinadoEm: '', naoConfere: true, obs: ['Veio de uma cópia em que o conteúdo não é o mesmo que foi assinado. Preencha de novo com o paciente.', a.obs].filter(Boolean).join('\n') };
      };
      if (p.anamnese) p.anamnese = await ver(p.anamnese); if (p.anamneseHist) { const l = []; for (const a of p.anamneseHist) l.push(await ver(a)); p.anamneseHist = l; }
    }
    return { ruins, sem };
  },
  // cadastros já unidos hoje não voltam separados: o que é do antigo passa para o que ficou
  juntarUnidos(dados, desde) {
    const para = new Map(); DB.all('patients').forEach(p => { if (!desde || desde.d.patients?.[p.id] !== this.marca('patients', p)) (p.unidos || []).forEach(u => u?.dados?.id && !pac(u.dados.id) && para.set(u.dados.id, p.id)); });
    const vem = [...para.keys()].filter(id => (dados.patients || []).some(p => p.id === id)); if (!vem.length) return dados;
    const out = { ...dados, patients: dados.patients.filter(p => !para.has(p.id)) };
    for (const c of COLS) if (!['patients', 'settings'].includes(c) && dados[c]) out[c] = dados[c].map(o => { if (c === 'photos') return para.has(o.pacienteId) ? { ...o, pacienteId: para.get(o.pacienteId) } : o; const s = JSON.stringify(o); let n = s; vem.forEach(id => { if (n.includes(id)) n = n.split(id).join(para.get(id)); }); return n === s ? o : { ...JSON.parse(n), id: o.id }; });
    return out;
  },
  // ficha que existe hoje e na cópia. Anamnese e odontograma nunca somem: o que não fica valendo vai para o histórico
  ficha(p, b, manter, r, de) {
    if (this.versao('patients', p) === this.versao('patients', b)) return b;
    const M = SyncMerge, out = clone(b), q = a => String(a?.em || a?.data || ''), ac = a => M.chave([a.r || {}, a.meds || [], a.obs || '']), mesma = (x, y) => q(x) === q(y) && ac(x) === ac(y), t0 = p.anamnese?.data ? p.anamnese : null, c0 = b.anamnese?.data ? b.anamnese : null;
    let cur = c0; const alerta = []; // [resposta, quando]
    if (manter) {
      const T = Anam.versoes(p), C = Anam.versoes(b), all = [...T], novas = []; let subs = null;
      for (const z of C) { const i = all.findIndex(t => mesma(t, z)); if (i < 0) { all.push(z); novas.push(z); } else if (z.assinatura && !all[i].assinatura) { if (all[i] === t0) subs = z; all[i] = z; } }
      const acha = z => all.find(t => mesma(t, z)), ass = T.filter(a => a.assinatura).sort((x, y) => q(y).localeCompare(q(x)))[0];
      cur = !c0 || t0 && (t0.assinatura || c0.naoConfere) ? t0 && (subs || t0) : acha(c0); if (ass && c0 && !t0?.assinatura && q(ass) > q(cur)) cur = ass;
      if (all.length) { out.anamnese = cur ? clone(cur) : b.anamnese ?? null; const h = all.filter(a => a !== cur).sort((x, y) => q(y).localeCompare(q(x))); if (h.length || b.anamneseHist) out.anamneseHist = clone(h); }
      if (t0 && cur !== t0 && cur !== subs) { alerta.push([anamRisco(p), q(t0)]); r.anam.push(p); }
      novas.filter(z => z !== cur).forEach(z => alerta.push([z.r || {}, q(z)]));
      if (T.some(t => t.assinatura && !C.some(z => mesma(t, z) && z.assinatura))) r.fechados.push({ c: 'anamneses', o: p });
      // odontograma: volta o da cópia e o de hoje fica no histórico, dente por dente
      const oa = p.odontograma || {}, ob = b.odontograma || {}, ns = [...new Set([...Object.keys(oa), ...Object.keys(ob)])].filter(n => !Odo.igual(oa[n], ob[n])), hist = [...(p.odoHist || [])], hoje = todayISO();
      (b.odoHist || []).forEach(h => { if (!hist.some(x => +x.n === +h.n && x.d === h.d)) hist.push(h); });
      if (ns.length) { const em = new Date().toISOString(), i = hist.findIndex(h => h.d === hoje); hist.splice(i < 0 ? hist.length : i, 0, ...ns.map(n => ({ n: +n, d: hoje, a: clone(oa[n] || null), b: clone(ob[n] || null), em, por: `${Pront.autor()}, ao recuperar a cópia de ${de}` }))); r.odo.push(p); }
      if (hist.length || b.odoHist) out.odoHist = clone(hist);
      if (p.odoObs && p.odoObs !== b.odoObs) out.odoObs = !b.odoObs || p.odoObs.includes(b.odoObs) ? p.odoObs : `${b.odoObs}\nAntes de recuperar a cópia: ${p.odoObs}`;
      if (p.autorizaImagem?.assinatura && !M.igual(p.autorizaImagem, b.autorizaImagem)) { out.autorizaImagem = clone(p.autorizaImagem); ['usoImagem', 'usoImagemEm'].forEach(k => { if (p[k] === undefined) delete out[k]; else out[k] = p[k]; }); r.fechados.push({ c: 'autorizacoes', o: p }); }
      const une = k => { const l = [...(p[k] || [])]; (b[k] || []).forEach(x => { if (!l.some(y => M.igual(x, y))) l.push(x); }); if (l.length) out[k] = clone(l); }; une('representanteHist'); une('unidos');
    } else if (t0 && !(c0 && mesma(t0, c0))) alerta.push([anamRisco(p), q(t0)]);
    // alerta que veio de outra anamnese nunca se perde, e "sim" que deixa de estar na ficha atual vira alerta para conferir
    const al = {}, poe = (k, x) => { const d = String(x.d || '').trim(), a = al[k]; if (!a) al[k] = { ...x, d }; else if (d && !norm(a.d).includes(norm(d))) a.d = [a.d, d].filter(Boolean).join('; '); };
    [p.alertaAntes, b.alertaAntes].forEach(l => Object.entries(l || {}).forEach(([k, x]) => x && poe(k, x)));
    alerta.forEach(([l, em]) => Object.entries(l).forEach(([k, x]) => { if (x?.v !== 'S') return; const y = cur?.r?.[k]; if (y?.v === 'S' && norm(y.d || '').includes(norm(x.d || ''))) return; poe(k, { d: x.d || '', em, de: 'anterior' }); }));
    if (Object.keys(al).length) out.alertaAntes = al; return out;
  },
  /* Monta o resultado da troca completa, sem gravar nada. A tela mostra os números daqui e a gravação usa o mesmo resultado.
     desde: marcas de como tudo ficou logo depois de uma recuperação. Serve para desfazer: o que ninguém mexeu de lá para cá volta exatamente ao que era. */
  montarTroca(orig, { manter = true, desde = null, recus = new Map(), fotos = new Set(), quando = '' } = {}) {
    const dados = manter ? this.juntarUnidos(orig, desde) : orig, r = { fechados: [], odo: [], anam: [], conf: [], ficam: [], mudam: [], voltam: [], somem: [] }, de = fmtDate(iso(new Date(quando || Date.now()))), cols = COLS.filter(c => !['settings', 'photos'].includes(c)), F = {}, pf = new Set();
    const mexeu = (c, o) => !desde || desde.d[c]?.[o.id] !== this.marca(c, o), poe = (c, o) => o && F[c].set(o.id, o);
    cols.forEach(c => { F[c] = new Map((dados[c] || []).map(o => [o.id, o])); });
    DB.all('logs').forEach(o => poe('logs', o)); // o registro de atividades nunca volta atrás
    for (const c of cols) for (const o of DB.all(c)) {
      if (c === 'patients' || c === 'logs') continue; if (recus.has(c + '|' + o.id)) { poe(c, o); pf.add(o.pacienteId); continue; }
      if (!manter || !this.fechado(c, o) || !mexeu(c, o)) continue; pf.add(o.pacienteId);
      const b = F[c].get(o.id); if (b && this.versao(c, b) === this.versao(c, o)) continue; poe(c, o); r.fechados.push({ c, o, some: !b });
      if (o.agendamentoId && !F.appointments.has(o.agendamentoId)) poe('appointments', DB.get('appointments', o.agendamentoId));
      if (c === 'budgets') { for (const [id, x] of F.transactions) if (x.orcamentoId === o.id) F.transactions.delete(id); DB.all('transactions').filter(x => x.orcamentoId === o.id).forEach(x => poe('transactions', x)); }
      // a versão da cópia não se perde: o que ela tinha de diferente fica em "Alterações para conferir"
      if (b) {
        const ig = (x, y) => SyncMerge.igual(x || '', y || ''), campos = (SELO[c]?.mostra || []).filter(k => !ig(o[k], b[k])).map(k => ({ p: [k], ficou: o[k] ?? null, saiu: b[k] ?? null })), ad = (b.adendos || []).filter(a => !(o.adendos || []).some(z => z.id === a.id && z.texto === a.texto)), duas = this.fechado(c, b) && !!SELO[c]?.ok(b);
        if (ad.length) campos.push({ p: ['adendos'], ficou: null, saiu: ad.map(a => `${a.texto} (${[a.autor, a.em && Pront.fmtHora(a.em)].filter(Boolean).join(', ')})`).join('\n') });
        if (campos.length) r.conf.push({ col: c, oid: o.id, tipo: 'selado', nome: Cloud.rotulo(c, o), origem: 'copia', copiaDe: quando, campos, ...(duas ? { duas: true, dados: b } : {}) });
      }
    }
    for (const p of DB.all('patients')) {
      const b = F.patients.get(p.id), an = Anam.versoes(p);
      if (recus.has('patients|' + p.id)) { poe('patients', p); continue; } if (!mexeu('patients', p)) { if (!b && pf.has(p.id)) poe('patients', p); continue; }
      if (b) poe('patients', this.ficha(p, b, manter, r, de));
      else if (pf.has(p.id) || manter && (an.length || fotos.has(p.id) || p.unidos?.length || p.autorizaImagem?.assinatura || Object.keys(p.odontograma || {}).length || p.odoHist?.length || Object.keys(p.alertaAntes || {}).length)) { poe('patients', p); if (an.some(a => a.assinatura)) r.fechados.push({ c: 'anamneses', o: p, some: true }); }
    }
    for (const c of cols) { const vis = new Set(); for (const o of DB.all(c)) { vis.add(o.id); const f = F[c].get(o.id); r[!f ? 'somem' : f === o || this.versao(c, f) === this.versao(c, o) ? 'ficam' : 'mudam'].push({ c, o }); } F[c].forEach((o, id) => { if (!vis.has(id)) r.voltam.push({ c, o }); }); }
    r.dados = Object.fromEntries(cols.map(c => [c, [...F[c].values()]])); r.dados.products = r.dados.products.map(o => { if (!('sl' in o)) return o; const { sl, ...x } = o; return x; });
    r.nomeDe = id => pac(id)?.nome || F.patients.get(id)?.nome || (orig.patients || []).find(p => p.id === id)?.nome || ''; return r;
  },
  // aparelho que ainda não tem nada de verdade, só o que vem de fábrica
  semUso: () => !['patients', 'appointments', 'transactions'].some(c => DB.all(c).length),
  // o que será acrescentado quando se traz só o que falta
  montarFalta(orig, desde) { const dados = this.juntarUnidos(orig, desde), voltam = []; for (const c of COLS) if (!['settings', 'photos'].includes(c)) for (const o of dados[c] || []) if (!DB.get(c, o.id)) voltam.push({ c, o }); const n = new Map((dados.patients || []).map(p => [p.id, p.nome])), fab = this.semUso() && (dados.settings || []).some(x => x.id === 'main'); return { dados, voltam, fab, nomeDe: id => pac(id)?.nome || n.get(id) || '' }; },

  /* ----- o resumo em palavras ----- */
  NOMES: { anamneses: ['anamnese assinada', 'anamneses assinadas'], autorizacoes: ['autorização de imagem', 'autorizações de imagem'] },
  tipos(l) { const n = {}; l.forEach(x => n[x.c] = (n[x.c] || 0) + 1); return Object.entries(n).map(([c, q]) => `${q} ${(this.NOMES[c] || SYNC_NOMES[c] || [c, c])[q === 1 ? 0 : 1]}`).join(', '); },
  // de quais pacientes: todos os nomes, com o resto dobrado quando são muitos
  quem(l, nomeDe) {
    const ns = [...new Set(l.map(x => x.c === 'patients' || this.NOMES[x.c] ? x.o.nome : x.o.pacienteId ? nomeDe(x.o.pacienteId) || x.o.pacienteNome : '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(esc); if (!ns.length) return '';
    return ns.length < 9 ? `<small>De: ${ns.join(', ')}</small>` : `<details><summary>De ${ns.length} pacientes. Ver nomes</summary><small>${ns.join(', ')}</small></details>`;
  },
  resumoHTML(r, tudo, { nf = 0, desfaz = false } = {}) {
    const pl = (n, a, b) => `<b>${n} ${n === 1 ? a : b}</b>`, li = (t, l, cls = '') => `<li class="${cls}">${t}${l ? this.quem(l, r.nomeDe) : ''}</li>`, L = [];
    if (!tudo) return `<h4>O que vai acontecer</h4><ul>${li(r.voltam.length ? `${pl(r.voltam.length, 'registro volta', 'registros voltam')}: ${this.tipos(r.voltam)}.` : 'Nenhum registro falta aqui.', r.voltam)}${nf ? `<li>As fotos que faltam também voltam.</li>` : ''}${r.fab ? '<li>As configurações da cópia também voltam. Este aparelho ainda está sem dados, então a lista de procedimentos de exemplo dá lugar à da cópia.</li>' : '<li>Tudo o que existe hoje <b>fica como está</b>. Nada some.</li>'}</ul>`;
    const fe = r.fechados;
    L.push(li(`${pl(r.ficam.length, 'registro fica', 'registros ficam')} como hoje.`)); if (fe.length) L.push(li(`Entre os que ficam, há ${pl(fe.length, 'fechado que a cópia não tem ou tem diferente', 'fechados que a cópia não tem ou tem diferentes')}: ${this.tipos(fe)}.`, fe, 'ok'));
    if (r.voltam.length) L.push(li(`${pl(r.voltam.length, 'registro volta', 'registros voltam')}, porque não ${r.voltam.length === 1 ? 'existe' : 'existem'} mais hoje: ${this.tipos(r.voltam)}.`, r.voltam));
    if (r.mudam.length) L.push(li(`${pl(r.mudam.length, 'registro volta', 'registros voltam')} a como ${r.mudam.length === 1 ? 'estava' : 'estavam'} na cópia: ${this.tipos(r.mudam)}.`, r.mudam));
    L.push(r.somem.length ? li(`${pl(r.somem.length, 'registro some', 'registros somem')}, porque ${r.somem.length === 1 ? 'foi criado' : 'foram criados'} depois da cópia: ${this.tipos(r.somem)}.`, r.somem, 'warn') : '<li><b>Nenhum registro some.</b></li>');
    if (r.odo.length) L.push(li(`${pl(r.odo.length, 'odontograma está', 'odontogramas estão')} diferente${r.odo.length === 1 ? '' : 's'} da cópia. Volta o da cópia, e as marcações de hoje ficam no histórico do dente.`, r.odo.map(o => ({ c: 'patients', o })), 'warn'));
    if (r.anam.length) L.push(li(`${pl(r.anam.length, 'anamnese sem assinatura é', 'anamneses sem assinatura são')} mais ${r.anam.length === 1 ? 'nova' : 'novas'} que a cópia. Volta a da cópia, a de hoje fica no histórico, e o que tinha “sim” vira alerta para conferir.`, r.anam.map(o => ({ c: 'patients', o })), 'warn'));
    if (r.conf.length) L.push(li(`${pl(r.conf.length, 'versão da cópia, diferente da que fica, vai', 'versões da cópia, diferentes das que ficam, vão')} para “Alterações para conferir”.`));
    return `<h4>O que vai acontecer</h4><ul>${L.join('')}</ul>`;
  },
  // o que se perde sem o "Manter": usa o que mudaria de verdade
  perdeHTML(r) { const s = r.fechados.filter(x => x.some), m = r.fechados.filter(x => !x.some); return `${s.length ? `<p><b>Somem do prontuário:</b> ${this.tipos(s)}.</p>` : ''}${m.length ? `<p><b>Voltam a uma versão antiga:</b> ${this.tipos(m)}. A de hoje sai do prontuário.</p>` : ''}${this.quem(r.fechados, r.nomeDe)}`; },

  async prever(data, { origem = '', copia = false, desde = null } = {}) {
    const { dados, fora, imgs, corr, recus } = this.validar(data, copia), { ruins, sem } = desde ? { ruins: [], sem: 0 } : await this.conferirSelos(dados), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, arq = this.resumo(dados), agora = {}, quando = data.exportadoEm;
    for (const c of Object.keys(arq)) agora[c] = await DB.req(DB.db.transaction(c).objectStore(c).count());
    const donos = async () => { const s = new Set(), ix = DB.db.transaction('photos').objectStore('photos').index('pacienteId'); for (const p of DB.all('patients')) if (await DB.req(ix.count(p.id))) s.add(p.id); return s; }, fotos = await donos(), op = { desde, recus, fotos, quando };
    const cols = Object.keys(arq).filter(c => (arq[c] || agora[c]) && !(copia && c === 'photos')), nome = c => SYNC_NOMES[c]?.[1] || c, av = (t, cls = 'warn') => `<div class="alert ${cls}">${icon('alert', 18)}<div>${t}</div></div>`;
    const R = { true: this.montarTroca(dados, op) }, falta = this.montarFalta(dados, desde), sem2 = () => R.false ||= this.montarTroca(dados, { ...op, manter: false }), nSel = R.true.fechados.length, nf = copia ? 0 : arq.photos;
    const rot = x => `${(this.NOMES[x.c] || SYNC_NOMES[x.c] || [x.c])[0]}${x.o.nome || pac(x.o.pacienteId)?.nome || falta.nomeDe(x.o.pacienteId) ? ' de ' + esc(x.o.nome || pac(x.o.pacienteId)?.nome || falta.nomeDe(x.o.pacienteId)) : ''}`, ate = l => { const u = [...new Set(l.map(rot))]; return u.slice(0, 6).join('; ') + (u.length > 6 ? ` e mais ${u.length - 6}` : ''); };
    UI.modal({ title: desde ? 'Desfazer a recuperação' : 'Conferir antes de recuperar', body: `<p class="mt0">${origem} de <b>${cfgData(quando) || 'data desconhecida'}</b></p>${ruins.length ? av(`<b>${pl(ruins.length, 'registro assinado da cópia foi alterado', 'registros assinados da cópia foram alterados')} depois da assinatura</b> e não ${ruins.length === 1 ? 'vale' : 'valem'}: ${ate(ruins)}. Onde existe a versão de hoje, ela fica. Onde não existe, ${ruins.length === 1 ? 'entra' : 'entram'} como anulado ou sem assinatura.`, 'err') : ''}${fora ? av(`${pl(fora, 'registro está danificado e fica', 'registros estão danificados e ficam')} de fora${recus.size ? ': ' + ate([...recus.values()].map(x => ({ c: x.c, o: { ...x.o, nome: typeof x.o.nome === 'string' ? x.o.nome : '' } }))) : ''}.${[...recus.keys()].some(k => DB.get(...k.split('|'))) ? ' O que existe hoje fica como está.' : ''}`) : ''}${corr ? av(`${pl(corr, 'registro tinha', 'registros tinham')} campos em formato errado. O app corrigiu esses campos; confira ${corr === 1 ? 'esse registro' : 'esses registros'} depois.`) : ''}${imgs ? av(`${pl(imgs, 'imagem foi recusada', 'imagens foram recusadas')} por não ter um formato seguro. O resto do registro continua.`) : ''}
      <div class="cfg-modo"><label><input type="radio" name="modo" value="falta" ${desde ? '' : 'checked'}><span><b>Trazer só o que falta</b><small>Mantém tudo o que existe hoje e devolve o que não está mais aqui.</small></span></label><label><input type="radio" name="modo" value="tudo" ${desde ? 'checked' : ''}><span><b>${desde ? 'Voltar ao que era antes de recuperar' : 'Voltar tudo para como estava'}</b><small>Troca os dados de hoje pelos da cópia${Cloud.on() ? ', também na nuvem e nos outros aparelhos' : ''}. ${desde ? 'O que foi assinado ou fechado depois disso continua.' : 'O que está assinado ou fechado continua.'}</small></span></label></div>
      <div class="cfg-res" role="status"></div>
      ${nSel ? `<div class="cfg-selo cfg-ve" hidden>${F.check('<b>Manter o que está assinado ou fechado</b><small>Recomendado. O paciente e as cobranças ligados a eles também ficam.</small>', 'selo', true)}</div>` : ''}
      ${sem ? `<p class="small muted">${pl(sem, 'registro assinado da cópia não tem código de conferência', 'registros assinados da cópia não têm código de conferência')}, então o app não consegue dizer se ${sem === 1 ? 'foi alterado' : 'foram alterados'}.</p>` : ''}<p class="small muted">${copia ? 'Esta cópia não tem fotos. As fotos atuais ficam como estão.' : 'As fotos de hoje ficam, e as que só existem na cópia voltam.'}</p>
      <details class="cfg-tab"><summary>Comparar as quantidades</summary><table class="tbl cfg-comp"><thead><tr><th></th><th class="right">Na cópia</th><th class="right">Hoje</th></tr></thead><tbody>${cols.map(c => `<tr><td>${esc(nome(c).charAt(0).toUpperCase() + nome(c).slice(1))}</td><td class="right"><b>${arq[c]}</b></td><td class="right ${arq[c] < agora[c] ? 'warn-t' : ''}">${agora[c]}</td></tr>`).join('')}</tbody></table></details>`,
      onOpen: m => {
        const tudo = () => $('[name=modo]:checked', m).value === 'tudo', ck = $('[name=selo]', m), pinta = () => { $('.cfg-res', m).innerHTML = this.resumoHTML(tudo() ? !ck || ck.checked ? R.true : sem2() : falta, tudo(), { nf }); const s = $('.cfg-selo', m); if (s) s.hidden = !tudo(); }; pinta();
        m.addEventListener('change', async e => {
          if (e.target === ck && !ck.checked) { ck.checked = true; if (!(await UI.confirm(`${this.perdeHTML(R.true)}<p>O prontuário deixa de ter o que foi assinado ou fechado hoje. O certo é manter.</p>`, { title: 'Perder registros fechados?', danger: true, ok: 'Trocar mesmo assim', cancel: 'Manter' }))) return pinta(); ck.checked = false; }
          pinta(); if (e.target.name === 'modo') $('.cfg-res', m).scrollIntoView({ block: 'nearest' });
        });
      },
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: desde ? 'Desfazer' : 'Recuperar', cls: 'primary', onClick: async m => {
        const tudo = $('[name=modo]:checked', m).value === 'tudo', manter = !nSel || $('[name=selo]', m).checked, p0 = manter ? R.true : sem2();
        if (tudo && !(await UI.confirm(`Trocar os dados de hoje pelos da cópia? ${p0.somem.length ? `<b>${pl(p0.somem.length, 'registro some', 'registros somem')}</b> e ` : ''}${pl(p0.mudam.length + p0.voltam.length, 'volta', 'voltam')} da cópia. Antes disso, o app guarda uma cópia do estado atual neste aparelho, e dá para desfazer.` + (manter ? '' : `<br><br><b>${pl(nSel, 'registro assinado ou fechado será trocado ou apagado', 'registros assinados ou fechados serão trocados ou apagados')}.</b> A versão assinada sai do prontuário.`), { danger: true, ok: 'Trocar tudo' }))) return false;
        try { const { n, conf } = await this.aplicar(dados, { tudo, manter, copia, ...op, fotos: await donos() });
          Ativ.add('Dados recuperados', tudo ? (desde ? 'Recuperação desfeita' : 'Troca completa') + (nSel ? manter ? `, ${nSel} fechados mantidos` : `, ${nSel} fechados trocados` : '') : `${n} ${n === 1 ? 'registro devolvido' : 'registros devolvidos'}`); ensureSettings(); applyTheme(); buildShell(); render(); UI.toast(tudo ? desde ? 'Pronto, voltou ao que era' : 'Dados recuperados' : n ? `${n} ${n === 1 ? 'registro devolvido' : 'registros devolvidos'}` : 'Nada faltava: está tudo aqui');
          if (conf) setTimeout(() => UI.modal({ title: 'Falta conferir', size: 'sm', body: `<p class="mt0">${pl(conf, 'registro fechado era diferente na cópia. Ficou o de hoje', 'registros fechados eram diferentes na cópia. Ficaram os de hoje')}, e o que a cópia dizia está guardado para você comparar.</p>`, actions: [{ label: 'Depois', cls: 'ghost' }, { label: 'Conferir agora', cls: 'primary', onClick: () => { setTimeout(() => Cloud.painel(), 50); } }] }), 60);
        } catch (e) { console.warn(e); UI.toast('Não deu para recuperar. Nada foi alterado. ' + (/quota/i.test(e?.name) ? 'O aparelho está sem espaço.' : e?.aviso || ''), 'err'); return false; }
      } }] });
  },
  // grava. Se qualquer parte falhar, desfaz o que já tinha acrescentado e os dados de hoje continuam
  async aplicar(dados, { tudo, manter, copia, desde, recus, fotos, quando }) {
    if (!(await Cloud.gravado())) throw Object.assign(new Error('gravação pendente'), { aviso: 'Há alterações que este aparelho ainda não conseguiu guardar.' });
    const id = await CfgCopias.criar('Antes de recuperar', true), poe = { fotos: [], conf: [] }; let n = 0, r = null;
    const tira = async (c, ids) => { if (!ids?.length) return; const marca = c === 'photos' && Cloud.rastreia(), tx = DB.db.transaction([c, 'outbox'], 'readwrite'), fim = DB.done(tx); ids.forEach(x => { tx.objectStore(c).delete(x); if (marca) tx.objectStore('outbox').put(Cloud.item(c, x, true)); }); await fim; };
    try {
      if (!tudo) { const { dados: f, fab } = this.montarFalta(dados, desde); if (f.photos) { const tem = new Set(await DB.req(DB.db.transaction('photos').objectStore('photos').getAllKeys())); poe.fotos = f.photos.filter(o => !tem.has(o.id)).map(o => o.id); } n = await this.juntar(f);
        if (fab) { // aparelho sem uso: o que ainda está como de fábrica dá lugar ao da cópia. A senha e a recepção deste aparelho ficam
          const M = SyncMerge, { pin = '', autoLock, equipe } = S(), m = M.registro('settings', M.resumo(M.limpo(cfgCheia({}))), cfgCheia(dados.settings.find(x => x.id === 'main')), cfgCheia(S()), { base: true, local: false, perdas: [] }); Object.assign(m, { pin, autoLock }); if (S().ia) m.ia = S().ia; else delete m.ia; if (equipe) m.equipe = equipe; else delete m.equipe; ['nuvemAnt', 'parcialEm'].forEach(k => delete m[k]); DB.put('settings', { ...m, id: 'main' });
          const de = new Set((dados.procedures || []).map(p => p.id)); if (de.size) DB.all('procedures').filter(p => procFab(p) && !de.has(p.id)).forEach(p => DB.del('procedures', p.id));
        } }
      else {
        r = this.montarTroca(dados, { manter, desde, recus, fotos, quando }); const { pin = '', autoLock, equipe } = S(), cfg = clone((dados.settings || []).find(x => x.id === 'main') || S()); Object.assign(cfg, { pin, autoLock }); if (S().ia) cfg.ia = S().ia; else delete cfg.ia; if (equipe) cfg.equipe = equipe; else delete cfg.equipe;
        if (!copia && dados.photos?.length) { const ph = (manter ? this.juntarUnidos(dados, desde) : dados).photos, tem = new Set(await DB.req(DB.db.transaction('photos').objectStore('photos').getAllKeys())); poe.fotos = ph.filter(o => !tem.has(o.id)).map(o => o.id); await this.juntar({ photos: ph }); }
        if (r.conf.length) { const tx = DB.db.transaction('conflitos', 'readwrite'), fim = DB.done(tx); r.conf.forEach(x => { const i = uid(); tx.objectStore('conflitos').put({ id: i, quando: new Date().toISOString(), ...x }); poe.conf.push(i); }); await fim; }
        await DB.importAll({ ...r.dados, settings: [cfg] }, { manterFotos: true }); n = r.voltam.length + r.mudam.length;
      }
    } catch (e) { await tira('photos', poe.fotos).catch(() => {}); await tira('conflitos', poe.conf).catch(() => {}); throw e; }
    if (desde && tudo) { await tira('photos', desde.fotos).catch(() => {}); await tira('conflitos', desde.conf).catch(() => {}); } Odo._undo.length = 0; Cloud.contar();
    await CfgCopias.ficou(id, poe).catch(e => console.warn('marcas da recuperação', e)); return { n, conf: poe.conf.length, r };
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
  // antes de trocar de nuvem: uma cópia que nunca é descartada e aparece também na conta nova. Se não der, a troca segue: ela não apaga nada
  async antesDaTroca() { if (localStorage.getItem('cs_copia_troca') || !temDados()) return; try { await this.criar('Antes da mudança de nuvem', true, ''); localStorage.setItem('cs_copia_troca', '1'); } catch (e) { console.warn('cópia antes da troca', e.message); } },
  async criar(motivo = '', extra = false, dono = Cloud.meta.dono || '') {
    const dados = {}, blobs = new Map(), n = {}; let tam = 0;
    const guarda = v => { if (typeof v === 'string') { if (v.length > 2000 && v.startsWith('data:')) { const h = 'b-' + SyncMerge.hash(v) + v.length.toString(36); blobs.set(h, v); return '§b:' + h; } return v; } if (Array.isArray(v)) return v.map(guarda); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = guarda(v[k]); return o; } return v; };
    for (const c of COLS) if (c !== 'photos') { const l = await DB.req(DB.db.transaction(c).objectStore(c).getAll()); n[c] = l.length; dados[c] = JSON.stringify(guarda(c === 'settings' ? l.map(cfgSemSenha) : l)); tam += dados[c].length; }
    const novos = [...blobs].reduce((a, [, v]) => a + v.length, 0), est = await navigator.storage?.estimate?.().catch(() => null), livre = est?.quota ? est.quota - est.usage : Infinity;
    if (livre < (tam + novos) * 6) { await this.limpar(2); if (!extra) throw new Error('pouco espaço no aparelho'); }
    const tx = DB.db.transaction('copias', 'readwrite'), s = tx.objectStore('copias'), fim = DB.done(tx);
    const id = extra ? 'c-x' + Date.now() : 'c-' + todayISO(); s.put({ id, quando: new Date().toISOString(), dono, motivo, n, tam, dados, b: [...blobs.keys()] }); blobs.forEach((v, id) => s.put({ id, v }));
    await fim; await this.limpar(7, id); return id;
  },
  // anota como tudo ficou logo depois de recuperar: é o que permite desfazer e voltar exatamente ao que era
  async ficou(id, { fotos, conf }) {
    const d = {}; for (const c of COLS) if (!['settings', 'photos'].includes(c)) d[c] = Object.fromEntries(DB.all(c).map(o => [o.id, CfgBackup.marca(c, o)]));
    const tx = DB.db.transaction('copias', 'readwrite'), s = tx.objectStore('copias'), fim = DB.done(tx), x = await DB.req(s.get(id)); if (x) s.put({ ...x, depois: { d, fotos, conf } }); await fim;
  },
  // ficam as diárias, as 3 últimas feitas por você e as 3 últimas que o app fez antes de recuperar ou apagar. A que acabou de ser feita fica sempre
  async limpar(dias, nova = '') {
    const l = await this.todas(), auto = l.filter(c => !c.id.startsWith('c-x')).slice(0, dias), x = l.filter(c => c.id.startsWith('c-x')), sua = c => c.motivo === 'Feita por você', ex = [...x.filter(sua).slice(0, 3), ...x.filter(c => !sua(c)).slice(0, 3), ...l.filter(c => c.id === nova || c.motivo === 'Antes da mudança de nuvem')], fica = new Set([...auto, ...ex].flatMap(c => [c.id, ...(c.b || [])]));
    const tx = DB.db.transaction('copias', 'readwrite'), s = tx.objectStore('copias'), fim = DB.done(tx); (await DB.req(s.getAllKeys())).forEach(k => { if (!fica.has(k)) s.delete(k); }); await fim;
  },
  async agora() { try { await this.criar('Feita por você', true); UI.toast('Cópia guardada neste aparelho. Ficam as 3 últimas feitas por você.'); this.pintar(); } catch (e) { UI.toast('Não deu para copiar: ' + e.message, 'err'); } },
  async pintar() {
    const l = await this.todas(), el = $('#cfgCopias'); if (!el) return;
    el.innerHTML = l.length ? l.map(c => cfgLinha(cfgData(c.quando), `${c.motivo ? esc(c.motivo) + ' · ' : ''}${c.n.patients} ${c.n.patients === 1 ? 'paciente' : 'pacientes'}, ${c.n.appointments} agendamentos`, `<button class="btn" onclick="CfgCopias.ver('${c.id}')">${c.depois ? 'Desfazer' : 'Ver e recuperar'}</button>`)).join('') : 'A primeira cópia é feita alguns segundos depois de abrir o app com pacientes cadastrados.';
  },
  async ver(id) {
    const s = DB.db.transaction('copias').objectStore('copias'), c = await DB.req(s.get(id)); if (!c) return this.pintar();
    const bl = new Map(await Promise.all((c.b || []).map(async h => [h, (await DB.req(s.get(h)))?.v || '']))), volta = (k, v) => typeof v === 'string' && v.startsWith('§b:') ? bl.get(v.slice(3)) || '' : v;
    CfgBackup.prever({ exportadoEm: c.quando, dados: Object.fromEntries(Object.entries(c.dados).map(([k, t]) => [k, JSON.parse(t, volta)])) }, { origem: 'Cópia deste aparelho', copia: true, desde: c.depois || null });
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
        const { pin, autoLock, tema, equipe, semFabrica } = S(); await DB.clearAll(); ensureSettings(); Object.assign(S(), { pin, autoLock, tema, onboarding: true, ...(semFabrica ? { semFabrica } : {}), ...(equipe ? { equipe } : {}) }); saveS(); if (!semFabrica) seedProcedures(); Ativ.add('Todos os dados apagados'); buildShell(); location.hash = '#/inicio'; render(); UI.toast('Dados apagados');
      } catch (e) { UI.toast('Não deu para apagar: ' + e.message, 'err'); return false; }
    } }] });
};
App.demo = async () => { if (!(await UI.confirm('Acrescentar pacientes, agenda, financeiro e estoque <b>fictícios</b>? Para tirá-los depois é preciso apagar um a um ou apagar tudo.', { ok: 'Carregar exemplos' }))) return; await CfgCopias.criar('Antes dos exemplos', true).catch(() => {}); loadDemo(); render(); UI.toast('Dados de exemplo carregados'); };
App.setPin = async () => { if (await Lock.pedir('Para criar outra')) { await Lock.criar(); refresh(); } };
App.tirarPin = async () => {
  const rec = Perfil.ativo();
  if (!(await UI.confirm(`Sem senha, qualquer pessoa com o aparelho em mãos vê os dados dos pacientes.${rec ? ` O acesso separado da recepção <b>também será desligado</b>, e ${esc(Perfil.rec().nome || 'ela')} passa a ver tudo.` : ''} Remover mesmo assim?`, { danger: true, ok: 'Remover' }))) return; if (!(await Lock.pedir('Para remover a senha do app'))) return;
  S().pin = ''; if (S().equipe?.recepcao) Object.assign(S().equipe.recepcao, { ativo: false, pin: '' }); Perfil.certo = false; Perfil._guarda = {}; saveS(); SemSenha.adia(30); Ativ.add('Senha do app removida', rec ? 'Acesso da recepção desligado' : ''); buildShell(); refresh(); UI.toast(rec ? 'Senha removida e recepção desligada' : 'Senha do app removida');
};
/* recepção: liga só com a senha da dentista criada, e a senha dela é outra */
App.senhaRecepcao = async quieto => { if (!(await Lock.pedir('Para criar a senha da recepção'))) return false; const ok = await Lock.criar({ para: 'recepcao', titulo: 'Crie o código da recepção', quieto: quieto === true }); if (ok) refresh(); return ok; };
App.ligarRecepcao = async () => {
  if (Perfil.barra()) return; if (!S().pin) return UI.toast('Crie primeiro a sua senha do app', 'err');
  if (!(await App.senhaRecepcao(true))) return; const r = S().equipe.recepcao; r.ativo = true; r.ve ||= {}; Perfil.certo = true; saveS(); Ativ.add('Acesso da recepção ligado'); buildShell(); refresh(); UI.toast('Recepção ligada. Toque em Trocar, no menu, para passar o aparelho');
};
App.desligarRecepcao = async () => {
  if (!(await UI.confirm('A senha da recepção deixa de abrir o app. A sua continua igual.', { title: 'Desligar o acesso da recepção', ok: 'Desligar' }))) return;
  Object.assign(S().equipe.recepcao, { ativo: false, pin: '' }); Perfil.certo = false; Perfil._guarda = {}; saveS(); Ativ.add('Acesso da recepção desligado'); buildShell(); refresh(); UI.toast('Acesso da recepção desligado');
};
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
    if (limpa) { try { await Cloud.ciclo({ espera: true, forcar: true }); } catch {} const falta = await DB.req(DB.db.transaction('outbox').objectStore('outbox').count()); if (falta || Cloud._falhas.size) { UI.toast('Há alterações que ainda não chegaram à nuvem. Conecte à internet e tente de novo para não perdê-las.', 'err'); return false; }
      const nc = await DB.req(DB.db.transaction('conflitos').objectStore('conflitos').count()); if (nc && !(await UI.confirm(`Há <b>${nc} ${nc > 1 ? 'alterações' : 'alteração'} para conferir</b>, com textos que não entraram na versão atual e só existem neste aparelho. Se sair removendo os dados, isso se perde.`, { title: 'Confira antes de sair', ok: 'Remover assim mesmo', cancel: 'Voltar e conferir', danger: true }))) { setTimeout(() => { UI.close(m); Cloud.painel(); }, 60); return false; } }
    await Ativ.add('Saída da conta'); Cloud.logout(); ['cs_mudou', 'cs_depois'].forEach(k => localStorage.removeItem(k)); if (limpa) { await Cloud.limparLocal(); location.reload(); return; } setTimeout(() => Gate.show(), 50);
  } }] });
// cópias, dados, senhas e conta: só com a dentista, por qualquer caminho
['backup', 'backupProtegido', 'restore', 'wipe', 'demo', 'setPin', 'tirarPin', 'senhaRecepcao', 'desligarRecepcao', 'trocarSenhaConta', 'cloudLogout'].forEach(k => { const f = App[k]; App[k] = (...a) => Perfil.barra() ? undefined : f(...a); });
['agora', 'ver'].forEach(k => { const f = CfgCopias[k]; CfgCopias[k] = function (...a) { return Perfil.barra() ? undefined : f.apply(this, a); }; });
