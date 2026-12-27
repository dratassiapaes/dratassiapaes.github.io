/* ======================= IA do assistente (Groq, conta gratuita da clínica) =======================
   Só entra quando as regras do próprio app (43-assistente.js) não entenderam o pedido e há internet.
   O que sai do aparelho: a frase escrita ou dita, com nomes, telefones, documentos, e-mails e datas de nascimento trocados por códigos ("Paciente 1").
   Fichas, prontuário, agenda e valores guardados NUNCA são enviados: a IA só diz o que fazer, e quem faz e quem consulta é o app, aqui dentro.
   A IA não grava nada sozinha: tudo o que muda dados passa pela mesma confirmação de sempre, e pelo acesso de quem está usando. */
const IA = {
  URL: 'https://api.groq.com/openai/v1/', MODELOS: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
  origem: false, dentro: false, fila: [], restos: new Set(), volta2: 0, conversa: [], n: 0, mapa: { de: {}, para: {}, q: {} },
  cfg: () => S()?.ia || {},
  ligada() { return !!(this.cfg().chave && this.cfg().ligada); },
  pronta() { return this.ligada() && navigator.onLine; },
  zera() { this.n++; this.origem = false; this.fila = []; this.conversa = []; this.mapa = { de: {}, para: {}, q: {} }; },

  /* ---------- nomes viram códigos ---------- */
  NOMES: new Set(('ana maria joao jose antonio francisco carlos paulo pedro lucas luiz luis marcos gabriel rafael daniel marcelo bruno eduardo felipe rodrigo manoel manuel mateus matheus andre fernando fabio leonardo gustavo guilherme leandro tiago thiago anderson ricardo marcio jorge alexandre roberto edson diego vitor victor sergio claudio adriano julio julia juliana mariana marcia fernanda patricia aline sandra camila amanda bruna jessica leticia luciana vanessa gabriela rafaela daniela tatiana renata cristina cristiane simone viviane priscila larissa beatriz carolina bianca debora raquel sonia rita tereza teresa helena alice laura luiza luisa sofia isabela isabella manuela valentina heloisa lorena livia yasmin raissa thais tais natalia nathalia michele michelle adriana andreia andrea eliane elaine rosangela silvia regina lucia luana tania vera vania denise monica claudia fabiana fabiola karina carla paula marta miriam joana sara sarah ester rebeca emanuel samuel davi miguel arthur artur heitor bernardo enzo nicolas henrique caio igor renan otavio murilo vinicius wagner wellington washington wesley robson nelson gilberto raimundo raimunda sebastiao benedito benedita socorro nazare conceicao aparecida fatima silva santos souza sousa oliveira pereira ferreira rodrigues almeida costa gomes martins araujo barbosa ribeiro carvalho mendes nascimento moreira cardoso teixeira correa monteiro moraes morais nunes batista freitas vieira').split(' ')),
  LIVRES: new Set('pix whatsapp instagram google facebook groq uber ifood sus cro cpf rg cnpj odontologia harmonizacao orofacial estetica facial corporal belem brasil natal pascoa carnaval'.split(' ')),
  GATILHO: /^(paciente|pacientes|dona|seu|sr|sra|senhor|senhora|dr|dra|doutor|doutora|chama|chamado|chamada|chamo|nome|cliente|fornecedor|responsavel|mae|pai|filho|filha|esposa|marido)$/,
  codigo(tipo, v) { const m = this.mapa, k = tipo + '|' + norm(v); if (!m.de[k]) { m.q[tipo] = (m.q[tipo] || 0) + 1; const c = `${tipo} ${m.q[tipo]}`; m.de[k] = c; m.para[c.toLowerCase()] = v; } return m.de[k]; },
  mascara(txt) {
    let t = String(txt); if (t === t.toUpperCase()) t = t.toLowerCase(); const g = [], poe = (tipo, v) => { g.push(this.codigo(tipo, v)); return `\u0001${g.length - 1}\u0002`; };
    t = t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, x => poe('Email', x)).replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, x => poe(/^\d{2}9\d{8}$/.test(x) ? 'Telefone' : 'Documento', x)).replace(/(?:\+?55 ?)?\(?\b\d{2}\)? ?9? ?\d{4}[- ]?\d{4}\b|\b9?\d{4}[- ]\d{4}\b|\b9\d{8}\b|\b\d(?:[ .-]?\d){7,}\b/g, x => poe('Telefone', x))
      .replace(/\b\d{1,2}(?:[/.-]\d{1,2}[/.-]| de [a-zç]+ de )(\d{4}|\d{2})\b/gi, (x, a) => { const y = +a < 100 ? (+a > 40 ? 1900 : 2000) + +a : +a; return y < new Date().getFullYear() - 1 ? poe('Nascimento', x) : x; });
    const sabe = new Set(), som = new Set(); for (const x of [...DB.all('patients'), ...DB.all('leads')]) for (const w of Fala.toks(norm([x.nome, x.apelido, x.responsavel, x.indicadoPor, x.emergencia].filter(Boolean).join(' ')))) if (w.length > 1 && !Fala.LIG.has(w)) { sabe.add(w); if (Fala.som(w).length > 2) som.add(Fala.som(w)); }
    const itens = new Set(DB.all('products').flatMap(p => Fala.toks(norm(p.nome)))), W = [...t.matchAll(/\u0001\d+\u0002|[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’]*/g)].map(m => ({ i: m.index, f: m.index + m[0].length, w: m[0], n: norm(m[0]) })), comum = x => Fala.VOC.has(x.n) || this.GATILHO.test(x.n) || this.LIVRES.has(x.n) || Fala.ehProc(x.n) || itens.has(x.n);
    let ant = false, gat = false; for (const [i, x] of W.entries()) {
      if (x.w[0] === '\u0001') { ant = gat = false; continue; } const entre = i ? t.slice(W[i - 1].f, x.i) : '', junto = /^ +$/.test(entre), ini = !i || /[.!?\n]/.test(entre), mai = /^[A-ZÀ-Ý]/.test(x.w), lig = Fala.LIG.has(x.n);
      if (!junto) ant = gat = false; const sei = sabe.has(x.n) || this.NOMES.has(x.n) || x.n.length > 3 && som.has(Fala.som(x.n));
      x.nome = !lig && x.n.length > 1 && (sei && (!Fala.VOC.has(x.n) || ant || mai && !ini) || mai && !ini && !comum(x) || (gat || ant) && !comum(x)); x.lig = lig && ant; ant = x.nome || x.lig; gat = this.GATILHO.test(x.n) || gat && lig;
    }
    let out = '', p = 0; for (let i = 0; i < W.length; i++) { if (!W[i].nome) continue; let j = i, u = i; while (j + 1 < W.length && (W[j + 1].nome || W[j + 1].lig) && /^ +$/.test(t.slice(W[j].f, W[j + 1].i))) { j++; if (W[j].nome) u = j; } const v = t.slice(W[i].i, W[u].f); out += t.slice(p, W[i].i) + this.codigo('Paciente', v); p = W[u].f; i = u; }
    return (out + t.slice(p)).replace(/\u0001(\d+)\u0002/g, (_, k) => g[+k]);
  },
  volta(s) { return String(s ?? '').replace(/\b(Paciente|Telefone|Documento|Email|Nascimento) (\d+)\b/gi, x => this.mapa.para[x.toLowerCase()] ?? x); },

  /* ---------- conversa com o Groq ---------- */
  sistema() {
    const t = todayISO(), rec = Perfil.recepcao();
    return `Você é o assistente de um aplicativo de gestão de consultório de odontologia e harmonização facial, no Brasil. Quem fala é ${rec ? 'a recepção' : 'a dentista'}. Hoje é ${t}, ${fmtDiaSemana(t)}.
Chame uma só ferramenta, para o primeiro pedido. Se houver outro pedido na mesma frase, copie-o no campo "depois". Fale português simples e curto.
Nomes e dados pessoais chegam como códigos ("Paciente 1", "Telefone 1", "Nascimento 1"). Repita o código exatamente, nunca invente nem peça o dado real.
Prefira "fazer", com frases nestes moldes (uma ação por frase, no máximo 5):
"Agenda Paciente 1 dia 12/03 às 15h para avaliação" · "Passa Paciente 1 para dia 14/03 às 10h" · "Cancela a consulta de Paciente 1" · "Bloqueia dia 15/03 das 14h às 18h" · "Horário livre dia 13/03" · "Agenda de amanhã" · "Cadastra a paciente Paciente 1, Telefone 1" · "Qual o telefone de Paciente 1?" · "Muda a limpeza de pele para 250" · "Aumenta 10% em toda a odontologia" · "Quanto custa o clareamento?" · "Recebi 300 de Paciente 1 no Pix" · "Gastei 120 com material" · "Quem está devendo?" · "Quanto Paciente 1 deve?" · "Quanto sobrou neste mês?" · "Usei 2 seringas de anestésico" · "Quanto tem de luva?" · "O que está acabando no estoque?" · "Me lembra de pagar o contador dia 10/03" · "Tarefas abertas"
Use "formulario" para criar algo que as frases não cobrem ou que tem muitos detalhes: a pessoa confere e salva. Use "consultar" para perguntas sobre os dados (contagens, totais, rankings, listas). Use "abrir" para ir a uma tela. Use "responder" só para dúvidas de uso do aplicativo e de administração do consultório, ou quando faltar informação (pergunte uma coisa só).
Dúvida de como usar: responda só com o que está neste guia. Se não estiver, diga que não tem certeza e sugira olhar a tela mais próxima; nunca invente botão nem passo.
${this.GUIA}
Você não vê os dados do consultório: nunca invente números nem diga que fez algo. Não dê dose, diagnóstico, prescrição, conduta clínica nem aconselhamento jurídico: em "responder", diga que essa decisão é da profissional. Nunca apague pacientes nem prontuários.`;
  },
  // caminhos de verdade no app. Mudou o nome de um botão? Mude aqui também (test/ia.js confere)
  GUIA: `Botão "Novo" (alto da tela): Agendamento, Paciente, Ficha pelo WhatsApp, Orçamento, Lançar recebimento, Lançar despesa, Bloqueio de horário, Produto, Procedimento.
Enviar ficha de saúde: "Novo" > "Ficha pelo WhatsApp" > escolher o paciente ou "Para quem ainda não é paciente". O paciente responde pelo link e a resposta cai no app.
Agenda: "Agendar", "Achar horário livre", "Lista de espera", "Bloquear horário da agenda". Tocar num horário marcado abre confirmar, chegada, atender, remarcar e cancelar.
Pacientes: "Novo paciente". Na ficha há Resumo, Anamnese, Odonto, Estética, Evolução, Documentos e Financeiro; "Nova evolução" e "Agendar" ficam no alto. Fotos ficam em Evolução; termos, atestados e receitas em Documentos.
Orçamentos: "Novo orçamento". Financeiro: "Lançar recebimento", "Lançar despesa", A receber, A pagar, Fechar caixa, Taxas e Pix.
Estoque: "Produto", "Entrada", "Saída", Lista de compras, Inventário. Procedimentos: "Procedimento" cria, "Reajustar preços" muda vários. Tarefas: "Incluir tarefa". Relacionamento: mensagens prontas, interessados, satisfação.
Configurações: Clínica (dados, logo e assinatura); Agenda e horários; Mensagens (textos do WhatsApp); Documentos (modelos); Conta e segurança (senha do app e da conta); Recepção (acesso separado); Backup ("Arquivo com senha"); Listas (pagamentos e categorias); Avançado.`,
  FORM: { consulta: ['pessoa', 'data', 'hora', 'duracao', 'procedimento', 'valor', 'obs'], paciente: ['nome', 'celular', 'nascimento', 'cpf', 'email', 'instagram', 'profissao', 'origem', 'indicadoPor', 'obs'], receita: ['pessoa', 'descricao', 'valor', 'categoria', 'forma', 'vencimento', 'obs'], despesa: ['descricao', 'valor', 'categoria', 'forma', 'vencimento', 'obs'], orcamento: ['pessoa', 'procedimento', 'validade', 'condicoes', 'obs'], tarefa: ['titulo', 'prazo', 'prioridade', 'responsavel', 'pessoa', 'obs'], produto: ['nome', 'categoria', 'unidade', 'minimo', 'ideal', 'custo', 'fornecedor', 'obs'], procedimento: ['nome', 'categoria', 'preco', 'duracao', 'retornoDias', 'descricao'], fornecedor: ['nome', 'tipo', 'contato', 'celular', 'email', 'obs'], laboratorio: ['pessoa', 'tipo', 'dentes', 'cor', 'material', 'laboratorio', 'custo', 'envio', 'previsao', 'obs'], bloqueio: ['obs', 'data', 'hora', 'fim'], interessado: ['nome', 'celular', 'instagram', 'origem', 'interesse', 'obs'] },
  TELAS: { inicio: 'Início', agenda: 'Agenda', pacientes: 'Pacientes', orcamentos: 'Orçamentos', tarefas: 'Tarefas', financeiro: 'Financeiro', estoque: 'Estoque', procedimentos: 'Procedimentos', laboratorio: 'Laboratório', esterilizacao: 'Esterilização', crm: 'Relacionamento', relatorios: 'Relatórios', config: 'Configurações' },
  ferramentas() {
    const f = (name, description, properties, required) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties: { ...properties, depois: { type: 'string', description: 'Se a pessoa pediu mais de uma coisa: o que ainda falta fazer, com as palavras dela. Senão, vazio' } }, required } } }), s = (description, e) => ({ type: 'string', description, ...(e ? { enum: e } : {}) }), dia = 'AAAA-MM-DD';
    return [
      f('fazer', 'Executa ações ou perguntas do dia a dia, em frases nos moldes conhecidos', { frases: { type: 'array', items: { type: 'string' }, maxItems: 5 } }, ['frases']),
      f('formulario', 'Abre um formulário novo já preenchido, para a pessoa conferir e salvar', { tipo: s('O que criar', Object.keys(this.FORM)), campos: { type: 'object', description: 'Só os campos informados. Datas ' + dia + ', hora HH:MM, valores em número. Por tipo: ' + Object.entries(this.FORM).map(([k, v]) => k + '(' + v.join(',') + ')').join(' '), additionalProperties: { type: 'string' } } }, ['tipo', 'campos']),
      f('consultar', 'Conta, soma, lista ou faz ranking com os dados guardados no aparelho', { base: s('Onde procurar', ['consultas', 'lancamentos', 'pacientes', 'orcamentos', 'produtos', 'procedimentos', 'tarefas']), de: s('Data inicial ' + dia), ate: s('Data final ' + dia), pessoa: s('Código do paciente'), contem: s('Palavra que precisa aparecer (procedimento, descrição, bairro)'), situacao: s('Situação, como Faltou, Cancelado, Atendido, pago, aberto'), tipo: s('Só para lançamentos', ['receita', 'despesa']), agrupar: s('Separar por', ['pessoa', 'procedimento', 'categoria', 'forma', 'situacao', 'mes', 'dia_da_semana', 'bairro', 'origem']), medida: s('O que mostrar', ['quantidade', 'valor']), ordem: s('Ordem', ['maior', 'menor', 'data']), limite: { type: 'integer' } }, ['base']),
      f('abrir', 'Abre uma tela do aplicativo', { tela: s('Tela', Object.keys(this.TELAS)) }, ['tela']),
      f('responder', 'Responde uma dúvida de uso ou de administração, ou pergunta o que falta', { texto: s('Resposta curta, sem dados inventados') }, ['texto']),
    ];
  },
  erro(r) { const e = new Error(r.status === 401 ? 'A chave do Groq não foi aceita. Confira em Configurações, Assistente.' : r.status === 429 ? 'A IA gratuita chegou ao limite por agora. Tente de novo em alguns minutos.' : r.status >= 500 ? 'A IA está fora do ar neste momento.' : 'A IA não conseguiu responder agora.'); e.st = r.status; e.da = 1; return e; },
  async chama(msgs) {
    let ult; for (const model of this.MODELOS) {
      const r = await Rede.pedir(this.URL + 'chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + this.cfg().chave, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages: msgs, tools: this.ferramentas(), tool_choice: 'required', temperature: .1, max_completion_tokens: 900, reasoning_effort: 'low' }) }, 25000);
      if (r.ok) { const m = r.j?.choices?.[0]?.message, l = (m?.tool_calls || []).slice(0, 3).map(x => { try { return { nome: x.function.name, a: JSON.parse(x.function.arguments || '{}') || {} }; } catch { return null; } }).filter(Boolean); if (l.length) return l; if (m?.content) return [{ nome: 'responder', a: { texto: m.content } }]; ult = this.erro({ status: 0 }); continue; }
      ult = this.erro(r); if (r.status === 401) break;
    } throw ult;
  },
  // confere a chave sem gastar o limite: só pede a lista de modelos
  async confere(chave) { const r = await Rede.pedir(this.URL + 'models', { headers: { Authorization: 'Bearer ' + chave } }, 20000); if (!r.ok) throw this.erro(r); return true; },

  /* ---------- pedido ---------- */
  // por voz, a sala inteira é ouvida: só vai para a IA o que começa como pedido ou pergunta
  PEDIDO: /^(assistente|quero|queria|preciso|me |mostr|list|cri|cadastr|agend|marc|remarc|desmarc|cancel|bloque|abr|faz|faca|coloc|anot|lanc|regist|calcul|som|compar|procur|busc|quant|qual|quais|quem|quando|onde|como|por que|o que|tem |da para|pode|consegue|muda|altera|atualiz|aument|diminu|orcamento|monta|explic|ajud)/,
  async pede(txt, n) {
    if (!this.pronta() || Voz.on && !this.PEDIDO.test(n)) return false; const eu = ++this.n, lg = Ass.log(), pens = { h: '<span class="muted">Pensando…</span>' }, de = Perfil.atual; lg.push(pens); Ass.pinta(); let l;
    const m = this.mascara(txt), tira = () => { const i = lg.indexOf(pens); if (i >= 0) lg.splice(i, 1); };
    try { l = await this.chama([{ role: 'system', content: this.sistema() }, ...this.conversa.slice(-6), { role: 'user', content: m }]); }
    catch (e) { tira(); if (eu !== this.n || de !== Perfil.atual) { Ass.pinta(); return true; } if (e.rede) return false; Ass.perdido = true; return Ass.diz(esc(e.da ? e.message : 'A IA não conseguiu responder agora.')); }
    tira(); if (eu !== this.n || de !== Perfil.atual || !Ass.m) { Ass.pinta(); return true; } // já veio outro pedido, ou trocou de pessoa
    this.conversa.push({ role: 'user', content: m }, { role: 'assistant', content: l.map(c => c.nome === 'responder' ? String(c.a.texto || '').slice(0, 500) : `(${c.nome}: ${JSON.stringify(c.a).slice(0, 300)})`).join('\n') }); if (this.conversa.length > 12) this.conversa.splice(0, this.conversa.length - 12);
    // primeiro o que só mostra, depois o que pede confirmação, e por último o que sai da conversa (só um)
    Ass.perdido = false; this.origem = true; const O = ['responder', 'consultar', 'fazer', 'formulario', 'abrir'], fz = l.filter(c => c.nome === 'fazer'); if (fz.length > 1) { fz[0].a.frases = fz.flatMap(c => c.a.frases || []); l = l.filter(c => c.nome !== 'fazer' || c === fz[0]); } l = l.filter(c => O.includes(c.nome)).sort((a, b) => O.indexOf(a.nome) - O.indexOf(b.nome)); let fez = false;
    for (const c of l) { if (Ass.esp || !Ass.m) break; if (await this[c.nome](c.a) !== false) fez = true; }
    // o segundo pedido da mesma frase: segue na hora, ou espera o sim do primeiro
    const d = l.map(c => this.volta(c.a.depois).replace(/\s+/g, ' ').trim().slice(0, 300)).find(Boolean); if (d && fez && Ass.m && norm(d) !== norm(txt)) { this.restos.add(d); this.fila.push(d); if (!Ass.esp) await this.segue(); } return fez;
  },
  async fazer(a) { const l = (Array.isArray(a.frases) ? a.frases : [a.frases]).map(x => this.volta(x).replace(/\s+/g, ' ').trim().slice(0, 300)).filter(Boolean).slice(0, 5); if (!l.length) return false; this.fila = l; return this.segue(); },
  // faz a próxima frase; se ela pedir confirmação ou escolha, o resto espera
  async segue() {
    while (this.fila.length) {
      const f = this.fila.shift(), lg = Ass.log(), k = lg.length; lg.push({ h: `<small class="muted">Entendi: ${esc(f)}</small>` }); Ass.perdido = false; this.dentro = true; this.origem = true; try { await Ass.entende(f, Fala.prep(f), 1); } finally { this.dentro = false; }
      if (Ass.perdido && this.restos.delete(f) && this.volta2 < 2 && this.pronta()) { lg.splice(k); const fl = this.fila; this.volta2++; try { if (await this.pede(f, Fala.prep(f))) { this.fila.push(...fl); if (Ass.esp || !Ass.m) return true; continue; } } finally { this.volta2--; } }
      if (Ass.perdido) { lg.splice(k); this.fila = []; Ass.diz(`Entendi que você quer: <b>${esc(f)}</b><br>Mas isso eu ainda não sei fazer por aqui. Diga de outro jeito ou abra a tela.`); Ass.perdido = false; return true; } if (Ass.esp || !Ass.m) return true;
    } return true;
  },
  abrir(a) { const t = String(a.tela || ''); if (!this.TELAS[t]) return false; if (!Perfil.podeTela(t)) return Ass.barra('config', this.TELAS[t]) || Ass.diz('Essa tela é só da dentista.'); Ass.vai(t); return true; },
  responder(a) { const t = this.volta(a.texto).trim().slice(0, 900); return t ? Ass.diz(esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n+/g, '<br>')) : false; },

  /* ---------- formulário preenchido: quem salva é a pessoa ---------- */
  data(v) { v = this.volta(v); return /^\d{4}-\d\d-\d\d$/.test(v) ? v : (d => d && d !== 'ruim' ? d : '')(Fala.data(Fala.prep(v), { passado: /19\d\d|20[01]\d/.test(v) }).data); },
  formulario(a) {
    const tipo = a.tipo, ok = this.FORM[tipo]; if (!ok) return false; if (tipo === 'despesa' && Ass.barra('financeiro', 'Lançar despesa') || tipo === 'procedimento' && Ass.barra('config', 'Mudar procedimentos e preços')) return true;
    const c = {}; for (const k of ok) if (a.campos?.[k] !== undefined && a.campos[k] !== '') c[k] = this.volta(a.campos[k]).slice(0, 500); for (const k of ['data', 'nascimento', 'vencimento', 'validade', 'prazo', 'envio', 'previsao']) if (c[k]) c[k] = this.data(c[k]);
    const p = c.pessoa ? Fala.pessoa(Fala.prep(c.pessoa)) : null, pid = p?.certo && p.l.length === 1 ? p.l[0].id : '', pr = c.procedimento ? Fala.procs(Fala.prep(c.procedimento)) : null, ps = pr?.certo && pr.l.length === 1 ? pr.l : [], val = v => { const x = dinheiro(String(v)); return x === '' || Number.isNaN(x) ? '' : x; }, falta = [c.pessoa && !pid ? `escolha o paciente (${c.pessoa})` : '', c.procedimento && !ps.length ? `escolha o procedimento (${c.procedimento})` : ''].filter(Boolean);
    const pre = { ...(pid ? { pacienteId: pid } : {}) }, abre = {
      consulta: () => App.newAppt({ ...pre, ...(c.data ? { data: c.data } : {}), ...(/^\d\d:\d\d$/.test(c.hora || '') ? { hora: c.hora } : {}), ...(+c.duracao ? { duracao: +c.duracao } : ps[0]?.duracao ? { duracao: +ps[0].duracao } : {}), procedimentos: ps.map(x => x.id) }),
      paciente: () => App.editPatient(), receita: () => App.editTrans(null, { ...pre, tipo: 'receita' }), despesa: () => App.editTrans(null, { tipo: 'despesa', pagoEm: '' }), tarefa: () => App.editTask(null, pre), produto: () => App.editProduct(), procedimento: () => App.editProc(), fornecedor: () => App.editSupplier(null), laboratorio: () => App.editLab(null, pre), bloqueio: () => App.newBlock(), interessado: () => App.crmLeadForm(),
      orcamento: () => App.editBudget(null, { ...pre, ...(ps.length ? { itens: ps.map(x => ({ procId: x.id, nome: x.nome, qtd: 1, sessoes: 1, valor: +x.preco || 0, tabela: +x.preco || 0 })) } : {}) }),
    }[tipo], feitos = new Set(['pessoa', 'procedimento', ...(tipo === 'consulta' ? ['data', 'hora', 'duracao'] : [])]);
    return Ass.janela(() => { abre(); const m = $$('#modals .overlay').pop(); if (!m) return; for (const [k, v] of Object.entries(c)) if (!feitos.has(k) && v !== '') this.poe(m, k, /^(valor|preco|custo)$/.test(k) ? val(v) : v); UI.toast(falta.length ? 'Falta: ' + falta.join(' e ') : 'Confira e toque em Salvar'); });
  },
  poe(m, k, v) {
    const e = $(`[name="${k}"]`, m); if (!e || v === '') return; if (e.tagName === 'SELECT') { const n = norm(String(v)), o = [...e.options].find(o => norm(o.value) === n || norm(o.textContent) === n) || [...e.options].find(o => o.value && (norm(o.textContent).includes(n) || n.includes(norm(o.textContent)))); if (!o) return; e.value = o.value; }
    else e.value = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
  },

  /* ---------- perguntas sobre os dados: a conta é feita aqui e o resultado não sai do aparelho ---------- */
  consultar(a) {
    const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], din = a.medida === 'valor', nm = id => (id && pac(id)?.nome) || '';
    const B = {
      consultas: { r: ['consulta', 'consultas'], l: () => DB.all('appointments').filter(x => !x.bloqueio), d: x => x.data, v: x => +x.valor || 0, p: x => x.pacienteId, s: x => x.status, pr: x => (x.procedimentos || []).map(i => proc(i)?.nome).filter(Boolean), t: x => [nm(x.pacienteId) || 'Sem paciente', x.hora, procNames(x.procedimentos || [])] },
      lancamentos: { r: ['lançamento', 'lançamentos'], l: () => DB.all('transactions').filter(x => !a.tipo || x.tipo === a.tipo), d: x => x.pagoEm || x.vencimento, v: x => +x.valor || 0, p: x => x.pacienteId, s: x => x.pagoEm ? 'pago recebido' : 'aberto pendente', pr: () => [], c: x => x.categoria, f: x => x.forma, t: x => [x.descricao || x.categoria || 'Lançamento', brl(x.valor), nm(x.pacienteId)] },
      pacientes: { r: ['paciente', 'pacientes'], l: () => DB.all('patients').filter(x => x.ativo !== false), d: x => String(x.criadoEm || '').slice(0, 10), v: () => 0, p: x => x.id, s: () => '', pr: () => [], o: x => x.origem, b: x => x.endereco?.bairro, t: x => [x.nome, '', x.endereco?.bairro || ''] },
      orcamentos: { r: ['orçamento', 'orçamentos'], l: () => DB.all('budgets').filter(x => !x.rascunho), d: x => x.data, v: x => Orc.total(x), p: x => x.pacienteId, s: x => x.status, pr: x => (x.itens || []).map(i => i.nome), t: x => [nm(x.pacienteId) || 'Sem paciente', brl(Orc.total(x)), x.status] },
      produtos: { r: ['produto', 'produtos'], l: () => Est.ativos(), v: () => 0, s: () => '', c: x => x.categoria, t: x => [x.nome, Op.qt(Est.util(x), x.unidade), ''] },
      procedimentos: { r: ['procedimento', 'procedimentos'], l: () => DB.all('procedures').filter(x => x.ativo !== false), v: x => +x.preco || 0, s: () => '', c: x => x.categoria, t: x => [x.nome, brl(x.preco || 0), ''] },
      tarefas: { r: ['tarefa', 'tarefas'], l: () => Tarefas.abertas().filter(x => !Tarefas.soDentista(x)), d: x => x.prazo, v: () => 0, p: x => x.pacienteId, s: () => 'aberta', t: x => [x.titulo, x.prazo ? fmtDate(x.prazo).slice(0, 5) : '', ''] },
    }[a.base]; if (!B) return false; if (a.base === 'lancamentos' && Ass.barra('financeiro', 'Essa consulta') || din && a.base !== 'procedimentos' && Ass.barra('relatorios', 'Ver valores somados')) return true;
    const de = a.de && B.d ? this.data(a.de) : '', ate = a.ate && B.d ? this.data(a.ate) : ''; let l = B.l(), quem = '';
    if (a.pessoa) { const p = Fala.pessoa(Fala.prep(this.volta(a.pessoa))); if (!p.certo || p.l.length !== 1) return Ass.diz(p.l.length > 1 ? 'Há mais de uma pessoa com esse nome. Diga o nome completo.' : 'Não achei essa pessoa nos pacientes. Confira o nome.'); quem = p.l[0].nome; l = l.filter(x => B.p?.(x) === p.l[0].id); }
    if (de) l = l.filter(x => B.d(x) >= de); if (ate) l = l.filter(x => B.d(x) && B.d(x) <= ate);
    const ct = norm(this.volta(a.contem || '')).trim(), st = norm(String(a.situacao || '')).trim(); if (ct) l = l.filter(x => norm([...B.t(x), ...(B.pr?.(x) || []), B.c?.(x), B.f?.(x), B.b?.(x), B.o?.(x)].filter(Boolean).join(' ')).includes(ct)); if (st) l = l.filter(x => norm(B.s(x) || '').includes(st) || st.length > 4 && norm(B.s(x) || '').includes(st.slice(0, -1)));
    const prev = a.base === 'consultas' && din && !st; if (prev) l = l.filter(x => !Agenda.fora(x)); // falta e cancelamento não deram dinheiro
    const filtro = [quem && esc(quem), ct && `com “${esc(ct)}”`, st && esc(this.volta(a.situacao)), de && ate ? `de ${fmtDate(de)} a ${fmtDate(ate)}` : de ? `desde ${fmtDate(de)}` : ate ? `até ${fmtDate(ate)}` : ''].filter(Boolean).join(', '), cab = `<b>${Ass.pl(l.length, ...B.r)}</b>${filtro ? ` · ${filtro}` : ''}${din ? `<br>Total: <b>${brl(l.reduce((s, x) => s + B.v(x), 0))}</b>` : ''}`, nota = prev ? '<small class="muted">Pelo valor marcado na agenda, sem faltas e canceladas. O que entrou de verdade está em Financeiro.</small>' : '', lim = Math.min(20, Math.max(1, +a.limite || 10));
    if (!l.length) return Ass.diz(`Não achei nada${filtro ? `: ${filtro}` : ''}.`);
    const G = { pessoa: x => [B.p && nm(B.p(x))], procedimento: x => B.pr?.(x), categoria: x => [B.c?.(x)], forma: x => [B.f?.(x)], situacao: x => [B.s(x)], mes: x => { const d = B.d?.(x); return [d && `${d.slice(5, 7)}/${d.slice(0, 4)}`]; }, dia_da_semana: x => { const d = B.d?.(x); return [d && DS[parseISO(d).getDay()]]; }, bairro: x => [B.b?.(x)], origem: x => [B.o?.(x)] }[a.agrupar], sinal = a.ordem === 'menor' ? 1 : -1;
    if (G) { const g = new Map(); l.forEach(x => (G(x) || []).filter(Boolean).forEach(k => { const o = g.get(k) || { q: 0, v: 0 }; o.q++; o.v += B.v(x); g.set(k, o); })); if (!g.size) return Ass.diz(`${cab}<br>Não há essa informação para separar.`); const r = [...g].sort((x, y) => sinal * (din ? x[1].v - y[1].v : x[1].q - y[1].q)).slice(0, lim); return Ass.dizSig(cab + Ass.li(r.map(([k, o]) => [esc(k), din ? brl(o.v) : String(o.q), din ? Ass.pl(o.q, ...B.r) : ''])) + nota); }
    const o = [...l].sort((x, y) => a.ordem === 'maior' || a.ordem === 'menor' ? sinal * (B.v(x) - B.v(y)) : String(B.d?.(y) || '').localeCompare(String(B.d?.(x) || ''))).slice(0, lim);
    return Ass.dizSig(cab + Ass.li(o.map(x => { const [t, v, s] = B.t(x), d = B.d?.(x); return [esc(t), esc(v), esc([d ? fmtDate(d) : '', s].filter(Boolean).join(' · '))]; })) + (l.length > lim ? `<p class="muted">e mais ${l.length - lim}</p>` : '') + nota);
  },

  /* ---------- configurações ---------- */
  tela() {
    const c = this.cfg(), on = this.ligada();
    return `<div class="card"><h3>Inteligência artificial</h3><p class="small muted">O assistente já funciona sem internet para o dia a dia. Com a IA do Groq, que é gratuita, ele também entende pedidos mais livres.</p>
      ${on ? `<div class="alert ok">${icon('check')}<div>IA ligada em todos os aparelhos desta conta.</div></div><div class="btns"><button type="button" class="btn" onclick="IA.desliga()">Desligar e apagar a chave</button></div>` : `<ol class="cfg-passos"><li><a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">Abra o site do Groq</a> e entre com o Google. Não precisa de cartão.</li><li>Toque em <b>Criar chave de API</b> (em inglês, Create API Key), dê um nome e copie a chave. O site só mostra a chave uma vez.</li><li>Cole aqui e toque em Ligar.</li></ol>
      <form class="form" onsubmit="event.preventDefault();IA.liga(this)" novalidate><label class="fld"><span>Chave do Groq</span><input name="iaChave" type="password" autocomplete="off" spellcheck="false" data-skip placeholder="gsk_…"></label><div class="btns"><button class="btn primary">Ligar</button></div></form>`}</div>
      <div class="card"><h3>O que sai do app</h3><p>Só a frase que você escreveu ou falou, e só quando o app não entendeu sozinho. Antes de sair, nome, telefone, CPF, e-mail e data de nascimento viram códigos, como “Paciente 1”.</p><p>Fichas, prontuário, fotos, agenda e valores <b>não são enviados</b>. As contas e listas são feitas dentro do aparelho.</p><p class="mb0 small muted">Os computadores do Groq ficam fora do Brasil. Evite escrever no pedido detalhes de saúde de um paciente. A IA pode errar: confira antes de confirmar. Ela não substitui a sua decisão clínica.</p></div>`;
  },
  async liga(f) {
    if (Perfil.barra()) return; const i = $('[name="iaChave"]', f), k = i.value.trim(), b = $('button', f); if (!/^gsk_[A-Za-z0-9]{20,}$/.test(k)) return UI.toast('Essa chave não parece do Groq. Ela começa com gsk_', 'err'); b.disabled = true;
    try { await this.confere(k); } catch (e) { b.disabled = false; return UI.toast(e.st === 401 ? 'O Groq não aceitou essa chave. Copie de novo.' : e.message, 'err'); }
    S().ia = { chave: k, ligada: true }; saveS(); i.value = ''; Ativ.add('IA do assistente ligada'); refresh(); UI.toast('IA ligada');
  },
  async desliga() { if (Perfil.barra() || !(await UI.confirm('O assistente continua funcionando com o que já entende sozinho.', { title: 'Desligar a IA', ok: 'Desligar' }))) return; S().ia = { chave: '', ligada: false }; saveS(); this.zera(); Ativ.add('IA do assistente desligada'); refresh(); UI.toast('IA desligada'); },
};
{
  // pedido novo da pessoa: o que a IA tinha deixado na fila não vale mais
  const ent = Ass.entende; Ass.entende = function (...a) { if (!IA.dentro) { IA.n++; IA.origem = false; IA.fila = []; IA.restos.clear(); } return ent.apply(this, a); };
  // o que veio da IA sempre pede confirmação antes de gravar
  const gr = Ass.grava; Ass.grava = function (h, ok, f) { return IA.origem ? this.propoe(h, ok, f) : gr.call(this, h, ok, f); };
  // terminou um passo e ainda há outro
  const fe = Ass.feito; Ass.feito = function (h, ops = []) {
    if (!IA.fila.length) return fe.call(this, h, ops); const p = IA.fila[0], f = () => IA.segue(), r = fe.call(this, `${h}<br>Falta: <b>${esc(p)}</b>. Continuo?`, [{ l: 'Continuar', c: 'primary', f }, ...ops]); this.esp = { um: f, rot: 'Continuar', ops: this.log().at(-1).ops, h: `Continuo com: <b>${esc(p)}</b>?` }; return r;
  };
  const en = Perfil.entrar; Perfil.entrar = function (q) { if (q !== this.atual) IA.zera(); return en.call(this, q); };
}
