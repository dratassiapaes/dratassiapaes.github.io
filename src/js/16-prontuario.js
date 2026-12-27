/* ---------- Evolução / prontuário ----------
   Registro assinado fica trancado: o texto não muda mais, só recebe adendos com data, hora e autor.
   Campos novos em records (todos opcionais): anestesia, intercorrencias, orientacoes, procNomes, criadoEm,
   assinaturaProf, trancado, trancadoEm, codigo, adendos[], historico[], anulado{}. */
ICONS.prontVarinha = '<path d="M4 20 15 9M13 7l4 4"/><path d="M18 3v4M16 5h4M6 4v3M4.5 5.5h3M19 14v3M17.5 15.5h3"/>';
ICONS.prontAdendo = '<path d="M6 2.5h8l5 5V12M6 2.5v19h6"/><path d="M14 2.5v5h5M17 15v6M14 18h6"/>';
ICONS.prontAnular = '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>';

/* Modelos de evolução: [[Campo]] é preenchido na hora; [[Campo: A | B]] vira escolha. Editáveis em "Modelos". */
const PRONT_MODELOS = [
  { id: 'ev_avaliacao', nome: 'Avaliação', chaves: 'consulta, avaliacao', texto: 'Queixa principal: [[Queixa principal]].\nExame clínico: [[Achados do exame]].\nOpções apresentadas: [[Opções apresentadas]].\nForam explicados benefícios, limites, riscos e valores.', orient: '' },
  { id: 'ev_toxina', nome: 'Toxina botulínica', chaves: 'toxina', texto: 'Avaliação em repouso e em movimento. Fotografias: [[Fotografias: feitas | não feitas]]. Assepsia da pele e marcação dos pontos.\nAplicação em [[Regiões e unidades por região]].\nDiluição: [[Diluição]].\nTolerância: [[Tolerância: boa | com desconforto leve | com desconforto importante]].', orient: 'Orientações pós-procedimento dadas [[Orientações: por escrito e faladas | por escrito | só faladas]]. Orientado(a) sobre sinais de alerta e retorno.' },
  { id: 'ev_preench', nome: 'Preenchimento', chaves: 'preenchimento, rinomodela, skinbooster', texto: 'Fotografias iniciais: [[Fotografias: feitas | não feitas]]. Assepsia da pele.\nAplicação de ácido hialurônico em [[Regiões e volume por região]], com [[Instrumento: agulha | cânula | agulha e cânula]], em plano [[Plano de aplicação]].\nPerfusão da pele ao final: [[Perfusão: normal | alterada (descrever)]].\nSimetria conferida com o(a) paciente.', orient: 'Orientações dadas [[Orientações: por escrito e faladas | por escrito | só faladas]]. Orientado(a) a entrar em contato imediato em caso de dor forte, mudança de cor da pele ou alteração da visão.' },
  { id: 'ev_bio', nome: 'Bioestimulador', chaves: 'bioestimulador', texto: 'Marcação e assepsia. Preparo do produto: [[Preparo e diluição]].\nAplicação em [[Regiões e quantidade]], com [[Instrumento: agulha | cânula]].\nPalpação ao final: [[Palpação: sem nódulos | com irregularidade (descrever)]].', orient: 'Orientada a massagem, se indicada, e o retorno para reavaliação.' },
  { id: 'ev_fios', nome: 'Fios', chaves: 'fios', texto: 'Marcação dos vetores e assepsia.\nInserção de [[Quantidade e tipo de fio]] em [[Regiões]].\nPontos de entrada: [[Aspecto dos pontos de entrada]].', orient: 'Orientações sobre repouso da região e sinais de alerta dadas [[Orientações: por escrito e faladas | por escrito | só faladas]].' },
  { id: 'ev_pele', nome: 'Pele (limpeza, peeling, microagulhamento)', chaves: 'limpeza de pele, peeling, microagulhamento, revitalizacao', texto: 'Condição da pele antes: [[Condição da pele]].\nRealizado: [[Etapas e parâmetros]].\nAspecto ao final: [[Aspecto ao final]].', orient: 'Orientado(a) sobre protetor solar, sol e produtos permitidos nos próximos dias.' },
  { id: 'ev_profilaxia', nome: 'Profilaxia e raspagem', chaves: 'profilaxia, raspagem, fluor', texto: 'Remoção de placa e cálculo com [[Técnica: ultrassom | instrumentos manuais | ultrassom e instrumentos manuais]] em [[Área tratada]]. Polimento realizado.\nCondição da gengiva: [[Condição da gengiva]].', orient: 'Reforçada a técnica de escovação e o uso do fio dental.' },
  { id: 'ev_restauracao', nome: 'Restauração', chaves: 'restauracao, faceta em resina', texto: 'Dente e faces: [[Dente e faces]].\nRemoção de [[O que foi removido: tecido cariado | restauração antiga | tecido cariado e restauração antiga]]. Isolamento [[Isolamento: absoluto | relativo]].\nMaterial e cor: [[Material e cor]]. Proteção do complexo dentinopulpar: [[Proteção: não foi necessária | realizada (descrever)]].\nAjuste oclusal, acabamento e polimento.', orient: 'Evitar mastigar até passar o efeito da anestesia. Avisar se a mordida ficar alta.' },
  { id: 'ev_endo', nome: 'Tratamento de canal', chaves: 'canal, endodontia', texto: 'Dente: [[Dente]]. Sessão: [[Sessão: única | primeira | intermediária | final]].\nIsolamento absoluto. Canais localizados: [[Canais localizados]].\nComprimento de trabalho e instrumentação: [[Medidas e instrumentos]].\nIrrigação e medicação: [[Irrigação e medicação]].\nObturação ou selamento: [[Obturação ou selamento]].', orient: 'Evitar mastigar com o dente até a restauração definitiva. Orientado(a) a não faltar às próximas sessões.' },
  { id: 'ev_exo', nome: 'Extração', chaves: 'extracao, exodontia, siso', texto: 'Dente: [[Dente]]. Radiografia avaliada antes do procedimento.\nTécnica: [[Técnica: sem retalho | com retalho | com retalho, osteotomia e odontossecção]].\nDente removido [[Remoção: por inteiro | com permanência de fragmento (descrever)]]. Hemostasia obtida.\nSutura: [[Sutura e fio]].', orient: 'Orientações pós-operatórias dadas [[Orientações: por escrito e faladas | por escrito | só faladas]]. Retorno marcado para avaliação e retirada dos pontos, se houver.' },
  { id: 'ev_implante', nome: 'Implante', chaves: 'implante', texto: 'Região: [[Região]]. Exame de imagem avaliado.\nImplante (marca, modelo, medidas): [[Dados do implante]].\nTorque de inserção: [[Torque]]. Enxerto: [[Enxerto: não realizado | realizado (descrever)]].\nCicatrizador ou parafuso de cobertura: [[Cobertura]]. Sutura: [[Sutura]].', orient: 'Orientações pós-operatórias dadas [[Orientações: por escrito e faladas | por escrito | só faladas]]. Orientado(a) a não fumar e a não usar prótese sobre a região sem autorização.' },
  { id: 'ev_clareamento', nome: 'Clareamento', chaves: 'clareamento', texto: 'Cor inicial: [[Cor inicial]]. Proteção da gengiva realizada.\nGel e tempo de uso: [[Gel e tempo]].\nCor ao final da sessão: [[Cor ao final]]. Sensibilidade: [[Sensibilidade: ausente | leve | moderada | intensa]].', orient: 'Evitar alimentos com corante forte e avisar em caso de sensibilidade intensa.' },
  { id: 'ev_protese', nome: 'Prótese, faceta ou coroa', chaves: 'coroa, lente, faceta, protese, placa', texto: 'Etapa: [[Etapa: preparo | moldagem ou escaneamento | prova | cimentação | ajuste]]. Dentes ou região: [[Dentes ou região]].\nCor escolhida: [[Cor]]. Material e cimento: [[Material e cimento]].\nAdaptação, contatos e oclusão: [[Adaptação]].\nAparência aprovada pelo(a) paciente: [[Aprovação: sim | não se aplica nesta etapa | pediu ajuste (descrever)]].', orient: 'Orientada a higiene em volta da peça e as revisões periódicas.' },
  { id: 'ev_orto', nome: 'Ortodontia', chaves: 'ortod, aparelho', texto: 'Arco e acessórios: [[Arco e acessórios]].\nAjustes realizados: [[Ajustes]].\nHigiene: [[Higiene: boa | regular | insuficiente]]. Peças soltas ou quebradas: [[Peças: nenhuma | descrever]].', orient: 'Reforçada a higiene e o uso dos elásticos ou alinhadores, se indicados.' },
  { id: 'ev_retorno', nome: 'Retorno', chaves: 'retorno, revisao', texto: 'Retorno de [[Procedimento de origem]].\nRelato do(a) paciente: [[Relato]].\nExame: [[Achados]].\nConduta: [[Conduta]].', orient: '' },
];
const PRONT_CAMPOS = { data: 'Data', regiao: 'Dente / região', procedimentos: 'Procedimentos', descricao: 'Descrição', anestesia: 'Anestésico', intercorrencias: 'Intercorrências', orientacoes: 'Orientações', profissional: 'Profissional', produtos: 'Produtos' };
const PRONT_VAZIO = '____________';
const Pront = {
  busca: '', filtro: 'todos',
  // o rascunho fica no aparelho (Rasc, tipo "evolucao"); este atalho lê e apaga por paciente
  rascunhos: new Proxy({}, { get: (t, id) => (typeof id === 'string' && Rasc.ler('evolucao', id)) || undefined, set: (t, id, v) => (Rasc.guardar('evolucao', id, v), true), deleteProperty: (t, id) => (Pront.semPaciente(id), true) }),
  autor: () => Perfil.autor(), // quem está usando o app: vai em adendo, histórico e anulação
  prof: () => [S().clinica.titulo, S().clinica.profissional].filter(Boolean).join(' ') || 'Profissional', // quem atende e assina
  // cadastro unido: os rascunhos passam para quem ficou. Cadastro excluído: são apagados
  semPaciente(id) {
    const dono = DB.all('patients').find(p => p.id !== id && (p.unidos || []).some(u => u.dados?.id === id));
    Object.keys(localStorage).filter(k => /^cs_rasc\|(evolucao|documento)\|/.test(k)).forEach(k => { const t = localStorage.getItem(k); if (!t.includes(id)) return; localStorage.removeItem(k); const n = dono && k.split(id).join(dono.id); if (n && !localStorage.getItem(n)) localStorage.setItem(n, t.split(id).join(dono.id)); });
  },
  // grava o rascunho enquanto digita e também quando o app sai da frente ou recarrega
  autoRasc(m, grava) {
    const g = () => { if (m.isConnected) grava(); }, logo = debounce(g, 400), sai = () => { if (m.isConnected) return grava(); removeEventListener('pagehide', sai); document.removeEventListener('visibilitychange', sai); };
    ['input', 'change', 'click'].forEach(t => m.addEventListener(t, logo)); addEventListener('pagehide', sai); document.addEventListener('visibilitychange', sai);
  },
  avisoRasc: txt => `<div class="alert info mr-aviso" data-recup>${icon('history')}<div class="grow">${txt}</div><button type="button" class="btn sm" data-zero>Começar do zero</button></div>`,
  fmtHora: iso => iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).replace(',', ' às') : '',
  modelos: () => S().prontModelos ?? PRONT_MODELOS,
  trancado: r => !!(r.trancado || r.assinatura || r.assinaturaProf),
  // sem assinatura, a evolução também fecha: no fim do dia em que foi registrada. Depois só muda com motivo, e nunca se apaga.
  // "trancado" continua valendo só para a assinada: a sincronização e o código de conferência dependem disso
  fechado: r => !!r && !!(Pront.trancado(r) || r.anulado || r.fechadoEm || (Tranca.dia(r.criadoEm) || r.data) < todayISO()),
  procs: r => (Pront.trancado(r) && r.procNomes) || procNames(r.procedimentos || [r.procedimentoId]) || r.procNomes || r.titulo || 'Evolução',
  doPaciente: pid => DB.all('records').filter(r => r.pacienteId === pid),
  ordem: (a, b) => a.data.localeCompare(b.data) || (a.criadoEm || a.atualizadoEm || '').localeCompare(b.criadoEm || b.atualizadoEm || ''),
  // dentes escritos na evolução que não existem ou que o odontograma marca como ausentes. Só olha o campo de dente e região
  dentesRuins(p, t) {
    const ps = String(t || '').split(/[\s,;/()+]+/), l = [...new Set(ps.filter((x, i) => /^\d{2,3}$/.test(x) && !/^(u|ui|ml|mg|mm|cm|dias?|sess|pontos?|fios?|%)/i.test(ps[i + 1] || '')))], od = p.odontograma || {}, vale = n => /^([1-4][1-8]|[5-8][1-5])$/.test(n);
    return { nao: l.filter(n => !vale(n)), fora: l.filter(n => vale(n) && od[n] && Odo.le(od[n]).marks.ausente && !['implante', 'ponte', 'ppr'].some(k => Odo.le(od[n]).marks[k])) };
  },
  produtosTxt: r => (r.produtos || []).map(x => `${x.nome || 'Produto'} · lote ${x.lote || 'não informado'} · ${Pront.prodQt(x)}`).join(' | '),
  prodQt: x => x.un ? ceQt(x.qtd, x.un) : x.medida ? Op.qt(x.qtd, x.medida) : numBR(x.qtd),

  /* ----- mapa facial do dia dentro da evolução ----- */
  // mapa com pontos, do mesmo dia, que ainda não entrou em outra evolução
  mapasDoDia: (pid, data, rid) => DB.all('facemaps').filter(f => f.pacienteId === pid && f.data === data && !f.anulado && (f.pontos || []).length && !DB.all('records').some(r => r.id !== rid && !r.anulado && (r.produtos || []).some(x => x.doMapa === f.id))),
  // o que já saiu do estoque para o paciente no dia, por qualquer caminho. Vale o movimento do estoque, não o que está escrito. "fora": sem contar este registro
  saiuNoDia: (pid, data, fora = '') => DB.all('stockMoves').filter(x => x.tipo === 'saida' && x.pacienteId === pid && x.data === data && !x.devolvido && !(fora && x.ref === fora)).map(x => ({ ...x, nome: DB.get('products', x.produtoId)?.nome || 'Produto', onde: DB.get('facemaps', x.ref) ? 'pelo mapa facial' : DB.get('records', x.ref) ? 'pela evolução' : 'no atendimento' })),
  saiuTxt: l => l.map(x => `${x.nome} (${numBR(x.qtd)}${x.lote ? ', lote ' + x.lote : ''}, ${x.onde})`).join('; '),
  // produtos do mapa que ainda não saíram do estoque, com a sugestão de quanto baixar quando dá para calcular
  mapaFalta(f, l) {
    const ja = new Set([...Face.baixasDe(f), ...this.saiuNoDia(f.pacienteId, f.data)].map(x => x.produtoId)), g = {};
    l.filter(x => x.produtoId && !ja.has(x.produtoId)).forEach(x => { const pr = DB.get('products', x.produtoId), c = x.un ? Face.rende(pr, x.un) : null, k = x.produtoId + '|' + x.lote, z = g[k] = g[k] || { produtoId: x.produtoId, nome: x.nome, lote: x.lote, unidade: pr.unidade || '', sug: 0 }; z.sug = c && z.sug !== null ? +(z.sug + x.qtd / c).toFixed(3) : null; }); return Object.values(g);
  },
  // o que foi aplicado, por produto e lote. "doMapa" diz que o estoque é com o mapa: aqui não baixa nada
  mapaProds(f) {
    const g = {}, bx = Face.baixasDe(f).filter(b => !(f.semPonto || []).includes(b.produtoId)).map(b => ({ ...b, nome: DB.get('products', b.produtoId)?.nome || b.nome || 'Produto' })), id = n => DB.all('products').find(p => norm(p.nome) === norm(n))?.id;
    cePts(f).filter(x => x.prod && num(x.u) > 0).forEach(x => { const lote = x.lote || bx.find(b => norm(b.nome) === norm(x.prod))?.lote || '', k = [x.prod, lote, x.un].join('|'); (g[k] = g[k] || { nome: x.prod, lote, qtd: 0, un: x.un }).qtd += num(x.u); });
    const l = Object.values(g).map(x => ({ ...x, qtd: +x.qtd.toFixed(3) })); bx.filter(b => !l.some(x => norm(x.nome) === norm(b.nome))).forEach(b => l.push({ nome: b.nome, lote: b.lote || '', qtd: b.qtd }));
    return l.map(x => { const pi = id(x.nome); return { ...x, ...(pi ? { produtoId: pi } : {}), doMapa: f.id }; });
  },
  // campos do modelo que o mapa já responde
  mapaCampo(f, nome) {
    const pts = cePts(f), un = (a, k) => [...new Set(a.map(x => x[k]).filter(Boolean))].join(', ');
    if (/^Regiões e (unidades|volume|quantidade)/.test(nome)) return cePorRegiao(pts.filter(x => num(x.u) > 0)).map(g => `${g.reg} ${g.tot.map(x => ceQt(x.total, x.un)).join(' + ')}`).join('; ');
    if (nome === 'Regiões') return un(pts, 'reg'); if (nome === 'Diluição') return f.diluicao || ''; if (nome === 'Plano de aplicação') return un(pts, 'plano'); if (nome === 'Quantidade e tipo de fio') return ceTotais(pts.filter(x => x.un === 'fio')).map(t => ceQt(t.total, t.un) + (t.prod ? ' ' + t.prod : '')).join('; '); return '';
  },
  ESTET: /^ev_(toxina|preench|bio|fios)$/,
  // atendimento que não estava na agenda: ninguém vai finalizar, então a cobrança é oferecida aqui, sem obrigar
  cobrar(r) {
    const doDia = c => DB.all(c).some(x => x.pacienteId === r.pacienteId && (x.data === r.data || x.vencimento === r.data) && !['Cancelado', 'Faltou'].includes(x.status)); if (!Perfil.pode('financeiro') || r.agendamentoId || doDia('appointments') || doDia('transactions')) return;
    $$('#toasts > *').forEach(x => x.remove()); Agenda.barra('Evolução salva. Este atendimento não estava na agenda.', [{ l: 'Lançar cobrança', ic: 'money', fn: () => App.editTrans(null, { tipo: 'receita', pacienteId: r.pacienteId, descricao: this.procs(r), valor: sum((r.procedimentos || []).map(i => +proc(i)?.preco || 0)) || '', categoria: 'Procedimentos', vencimento: r.data, pagoEm: null }) }], 15000);
  },
  // excluir algo que deu baixa no estoque: pergunta se os produtos voltam. Resolve null se desistir
  excluirCom(msg, produtos) { return new Promise(res => { let v = null; UI.modal({ title: 'Excluir', size: 'sm', onClose: () => res(v), body: `<p class="mt0">${msg}</p>${produtos ? `<div class="form">${F.check(`<b>Devolver ao estoque</b> ${esc(produtos)}. Marque só se o produto não foi usado.`, 'devolve', false)}</div><p class="small muted">Sem devolver, a saída continua no estoque e no rastreio do lote, com o aviso de que o registro foi excluído.</p>` : ''}`, actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Excluir', cls: 'danger', onClick: m => { v = { devolve: !!F.read(m).devolve }; } }] }); }); },
  // a saída que ficou aponta para um registro que não existe mais: fica escrito nela
  semRegistro(ref, txt) { Stock.usadoEm(ref).forEach(x => DB.put('stockMoves', { ...x, regExcluido: { em: new Date().toISOString(), autor: this.autor(), txt } })); },

  /* ----- campos dos modelos (usado também nos documentos) ----- */
  campos(txt) {
    const vistos = {};
    String(txt || '').replace(/\[\[([?*]*)([^\]:|]+?)(?::\s*([^\]]+))?\]\]/g, (m, f, nome, ops) => { nome = nome.trim(); vistos[nome] = vistos[nome] || { nome, ops: ops ? ops.split('|').map(x => x.trim()).filter(Boolean) : null, marca: f.includes('?'), opc: f.includes('*') }; });
    return Object.values(vistos);
  },
  preencher(txt, val = {}) {
    const v = n => { const x = String(val[n] ?? '').trim(); return /^\d{4}-\d\d-\d\d$/.test(x) ? fmtDate(x) : x; };
    const linhas = [];
    String(txt || '').split('\n').forEach(l => {
      const so = l.match(/^(.*?)\[\[\*([^\]:|]+)\]\]\s*[.;]?\s*$/);
      if (so && !so[1].includes('[[') && !v(so[2].trim())) { // campo opcional vazio
        const antes = (linhas[linhas.length - 1] || '').trim();
        if (so[1].trim()) return; // "Rótulo: ____" some por inteiro
        if (/:$/.test(antes) || /^\d+\. /.test(antes)) linhas.push(PRONT_VAZIO.repeat(4));
        else if (antes && antes === antes.toUpperCase()) linhas.pop();
        return;
      }
      linhas.push(l.replace(/\[\[([?*]*)([^\]:|]+?)(?::\s*([^\]]+))?\]\]/g, (m, f, nome, ops) => {
        const x = v(nome.trim());
        if (f.includes('?') && ops) return ops.split('|').map(o => `( ${x === o.trim() ? 'X' : '  '} ) ${o.trim()}`).join('     ');
        return x || PRONT_VAZIO;
      }));
    });
    return linhas.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  },
  camposHTML(cs, val = {}) {
    const hoje = todayISO();
    return cs.map((c, i) => {
      const v = val[c.nome] ?? '', rot = esc(c.nome) + (c.opc ? ' <i>(opcional)</i>' : '');
      if (c.ops) return `<div class="fld"><span>${rot}</span><div class="mr-ops">${c.ops.map(o => `<label class="chip"><input type="radio" name="mrc_${i}" data-campo="${esc(c.nome)}" data-skip value="${esc(o)}" ${v === o ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div></div>`;
      const at = `data-campo="${esc(c.nome)}" data-skip`;
      if (/^Hora\b/.test(c.nome)) return `<label class="fld c6"><span>${rot}</span><input type="time" ${at} value="${esc(v)}"></label>`;
      if (/^Data d[aoe]\b/.test(c.nome) && (!v || /^\d{4}-/.test(v))) return `<label class="fld c6"><span>${rot}</span><input type="date" ${at} value="${esc(v)}"></label>`;
      if (/^(Lote|Validade|Volume total|Total aplicado|Quantidade|Cor|Dente$|Dias|CPF|Prazo|Início|Duração|Valor|Próximo|Torque|Sutura|Diluição|Número)/.test(c.nome)) return `<label class="fld c6"><span>${rot}</span><input ${/^Dias\b/.test(c.nome) ? 'inputmode="numeric" ' : ''}${at} value="${esc(v)}"></label>`;
      if (/^(Produto e marca|Região|Regiões tratadas|Dentes?\b|Nome|Profissional|Forma de|Documento e|Tratamento em|Tempo|Período)/.test(c.nome)) return `<label class="fld"><span>${rot}</span><input ${at} value="${esc(v)}" ${/^Produto e marca/.test(c.nome) ? 'list="mrProds"' : ''}></label>`;
      return `<label class="fld"><span>${rot}</span><textarea rows="2" ${at}>${esc(v)}</textarea></label>`;
    }).join('') + `<datalist id="mrProds">${DB.all('products').filter(p => p.ativo !== false).map(p => `<option value="${esc(p.nome)}">`).join('')}</datalist>`;
  },
  lerCampos(el, val = {}) { const o = { ...val }; $$('[data-campo]', el).forEach(i => { if (i.type === 'radio') { if (i.checked) o[i.dataset.campo] = i.value; } else o[i.dataset.campo] = i.value.trim(); }); return o; },

  /* Código de conferência: muda se qualquer parte do conteúdo assinado mudar */
  async sha(o) { try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(o))); return [...new Uint8Array(h)].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase().match(/.{4}/g).join('-'); } catch { return ''; } },
  // confere o código. Cadastros unidos: o número antigo do paciente continua anotado em "unidos"
  async confere(x, conteudo) { for (const pacienteId of [x.pacienteId, ...(pac(x.pacienteId)?.unidos || []).map(u => u.dados?.id).filter(Boolean)]) { const h = await this.sha(conteudo({ ...x, pacienteId })); if (!h) return null; if (h === x.codigo) return true; } return false; },
  // confere os assinados da ficha sem travar a tela e avisa, na lista e no papel, o que está diferente do que foi assinado
  _conf: new Map(),
  ruim: x => Pront._conf.get(x.id)?.[1] === false && Pront._conf.get(x.id)[0] === (x.atualizadoEm || ''),
  ruimHTML: x => Pront.ruim(x) ? `<span class="pill err">${icon('alert', 13)} Conteúdo diferente do assinado</span>` : '',
  async conferir(l) { for (const x of l) { const v = x.atualizadoEm || ''; if (!x.codigo || Pront._conf.get(x.id)?.[0] === v) continue; Pront._conf.set(x.id, [v, await this.confere(x, 'texto' in x ? Docs.conteudo : this.conteudo)]); } },
  async conferirFicha(pid) {
    const l = [...this.doPaciente(pid), ...DB.all('documents').filter(d => d.pacienteId === pid)]; await this.conferir(l);
    l.filter(x => this.ruim(x)).forEach(x => $$(`[data-selo="${x.id}"]`).forEach(e => { if (!e.innerHTML) e.innerHTML = this.ruimHTML(x); }));
  },
  // código de conferência da anamnese: gravado ao assinar (13-anamnese). A ordem das chaves não importa
  conteudoAnam: a => [a.data || '', Object.keys(a.r || {}).sort().map(k => [k, ...['v', 'd', 'prod', 'regiao', 'quando', 'reacao'].map(c => a.r[k]?.[c] || '')]), (a.meds || []).map(m => [m.nome || '', m.uso || '']), a.obs || ''],
  codigoAnam: a => Pront.sha(Pront.conteudoAnam(a)),
  confHTML: ok => ok === null ? '' : ok ? '<b class="ok-t">Conteúdo confere</b>' : '<b class="err-t">Conteúdo diferente do assinado</b>',
  conteudo: r => [r.pacienteId, r.data, r.procNomes || '', r.regiao || '', r.descricao || '', r.anestesia || '', r.intercorrencias || '', r.orientacoes || '', r.profissional || '', (r.produtos || []).map(x => [x.nome, x.lote, x.qtd])],

  /* ----- telas ----- */
  statusPill(r) {
    if (r.anulado) return '<span class="pill err">Anulado</span>';
    if (this.trancado(r)) return `<span class="pill ok">${icon('lock', 13)} Assinado</span>`;
    return `<span class="pill warn">${this.fechado(r) ? icon('lock', 13) + ' ' : ''}Falta assinar</span>`;
  },
  // o mapa do dia mudou (até em outro aparelho) e a evolução ficou com o que havia antes. Lote que faltava na evolução não conta
  mapaMudou(r) {
    if (r.anulado) return null; const ids = [...new Set((r.produtos || []).map(x => x.doMapa).filter(Boolean))], nl = v => norm(String(v || '').trim());
    return ids.map(i => DB.get('facemaps', i)).find(f => { if (!f || f.anulado || (r.adendos || []).some(a => a.em > (f.atualizadoEm || ''))) return false; const cs = Face.baixasDe(f), l = this.mapaProds(f).filter(x => x.un), d = r.produtos.filter(x => x.doMapa === f.id && x.un); return d.length !== l.length || d.some(x => !l.some(y => nl(y.nome) === nl(x.nome) && y.un === x.un && +y.qtd === +x.qtd && (!nl(x.lote) || nl(y.lote) === nl(x.lote)))); }) || this.mapaSolto(r);
  },
  // produto informado à mão na evolução, e o mapa do dia diz outra quantidade ou outro lote
  mapaSolto(r) {
    const ids = (r.produtos || []).filter(x => !x.doMapa && x.produtoId).map(x => x.produtoId); if (!ids.length) return null;
    return this.mapasDoDia(r.pacienteId, r.data, r.id).find(f => !(r.adendos || []).some(a => a.em > (f.atualizadoEm || '')) && Face.acerto(f, null, f.pacienteId, f.data).some(z => z.soltas.length && ids.includes(z.p.id))) || null;
  },
  avisoMapa(r) { const f = this.mapaMudou(r); return !f ? '' : `<div class="alert warn mr-aviso mt" data-mapa-mudou>${icon('alert')}<div class="grow">O mapa facial deste dia mudou e não bate com os produtos desta evolução.</div><button type="button" class="btn sm" onclick="${this.trancado(r) ? `Pront.adendo('${r.id}')` : (r.produtos || []).some(x => x.doMapa === f.id) ? `Face.refletir(DB.get('facemaps','${f.id}'));refresh()` : `Face.conciliar('${f.id}')`}">${this.trancado(r) ? 'Fazer adendo' : 'Atualizar'}</button></div>`; },
  card(p, r) {
    const tr = this.trancado(r), fe = this.fechado(r), corr = (r.historico || []).filter(h => h.motivo).pop(), reg = Tranca.registro(r), linha = (ic, l, v) => v ? `<div class="mr-linha">${icon(ic, 15)}<div><b>${l}</b> ${esc(v)}</div></div>` : '';
    return `<div class="tl ${r.anulado ? 'mr-anulado' : ''}"><div class="card mr-ev">
      <div class="mr-ev-h" onclick="App.editRecord('${p.id}','${r.id}')"><b>${fmtDate(r.data)}</b><span class="pill p mr-quebra">${esc(this.procs(r))}</span>${r.regiao ? `<span class="pill mr-quebra">${esc(r.regiao)}</span>` : ''}<span class="mr-esp"></span><span data-selo="${r.id}">${this.ruimHTML(r)}</span>${this.statusPill(r)}</div>
      <div class="prewrap mr-txt" onclick="App.editRecord('${p.id}','${r.id}')">${esc(r.descricao)}</div>
      ${this.avisoMapa(r)}${linha('box', 'Produtos:', this.produtosTxt(r))}${linha('pen', 'Anestésico:', r.anestesia)}${linha('alert', 'Intercorrências:', r.intercorrencias)}${linha('check', 'Orientações:', r.orientacoes)}
      ${r.anulado ? `<div class="mr-adendo err"><b>Registro anulado em ${this.fmtHora(r.anulado.em)}</b> por ${esc(r.anulado.autor)}. Motivo: ${esc(r.anulado.motivo)}</div>` : ''}
      ${(r.adendos || []).map(a => this.adendoHTML(a)).join('')}
      <div class="mr-ev-f"><span class="tiny muted">${esc(r.profissional || '')}${reg ? `<br>${esc(reg)}` : ''}${corr ? `<br>Corrigido em ${this.fmtHora(corr.em)} por ${esc(corr.autor)}` : ''}</span><span class="mr-esp"></span>${r.anulado ? '' : `${fe ? `<button class="btn sm" onclick="Pront.adendo('${r.id}')">${icon('prontAdendo', 16)} Adendo</button>` : `<button class="btn sm" onclick="App.editRecord('${p.id}','${r.id}')">${icon('edit', 16)} Editar</button>`}${tr ? '' : `<button class="btn sm primary" onclick="Pront.assinar('${r.id}')">${icon('pen', 16)} Assinar</button>`}`}</div>
    </div></div>`;
  },
  adendoHTML: a => `<div class="mr-adendo"><b>Adendo em ${Pront.fmtHora(a.em)}</b> · ${esc(a.autor)}${a.feitoPor ? ` · Atendimento feito por ${esc(a.feitoPor)}` : ''}<div class="prewrap">${esc(a.texto)}</div></div>`,
  lista(p) {
    const q = norm(this.busca).split(/\s+/).filter(Boolean), f = this.filtro;
    let rs = this.doPaciente(p.id).sort((a, b) => this.ordem(b, a)); const total = rs.length;
    if (f === 'assinar') rs = rs.filter(r => !this.trancado(r) && !r.anulado);
    if (f === 'inter') rs = rs.filter(r => r.intercorrencias && !/^sem intercorr/i.test(r.intercorrencias));
    if (f === 'adendo') rs = rs.filter(r => (r.adendos || []).length);
    if (q.length) rs = rs.filter(r => { const t = norm([fmtDate(r.data), this.procs(r), r.regiao, r.descricao, r.anestesia, r.intercorrencias, r.orientacoes, r.profissional, this.produtosTxt(r), ...(r.adendos || []).map(a => a.texto)].join(' ')); return q.every(x => t.includes(x)); });
    if (!rs.length) return total ? Op.vazio('search', 'Nada encontrado', 'Nenhum registro com esse filtro.') : Op.vazio('history', 'Nenhuma evolução', 'Toque em “Nova evolução” para começar.');
    let ano = ''; return `<div class="timeline">${rs.map(r => { const a = r.data.slice(0, 4); const h = a !== ano ? `<div class="mr-ano">${a}</div>` : ''; ano = a; return h + this.card(p, r); }).join('')}</div>`;
  },
  redraw: debounce(pid => { const el = $('#mrLista'), p = pac(pid); if (el && p) el.innerHTML = Pront.lista(p); }, 150),

  /* ----- assinatura e tranca ----- */
  assinar(id, depois) {
    // assinatura já guardada não se refaz. Recepção não assina pela profissional
    const r = DB.get('records', id), p = pac(r.pacienteId), c = S().clinica, rec = Perfil.recepcao(), ja = this.trancado(r), visto = JSON.stringify(this.conteudo(r)), sig = { pac: r.assinatura || '', prof: r.assinaturaProf || '' }, feita = { pac: !!r.assinatura, prof: !!r.assinaturaProf };
    const rep = Docs.menor(p), resp = rep ? Docs.respNome(p) : p.nome; let feito = false;
    // a profissional só assina quando marca que está assinando: a assinatura cadastrada nunca entra sozinha
    const ato = () => feita.prof ? '' : rec ? '<span class="small muted">A profissional assina depois, com a senha dela</span>' : `${sig.prof ? `<button type="button" class="btn" data-sig="prof">${icon('pen', 18)} Refazer</button>` : ''}<label class="chk mr-ato"><input type="checkbox" data-skip data-prof ${sig.prof ? 'checked' : ''}><span>Assino agora como profissional</span></label>`;
    const bloco = (k, titulo, nome) => `<div class="mr-sigbox"><div><b>${titulo}</b><div class="small muted">${esc(nome)}</div></div>${sig[k] ? `<img src="${esc(sig[k])}" alt="Assinatura">` : k === 'prof' && !rec ? '' : '<span class="muted small">Ainda não assinou</span>'}${k === 'prof' ? ato() : feita[k] ? '' : `<button type="button" class="btn" data-sig="${k}">${icon('pen', 18)} ${sig[k] ? 'Refazer' : 'Assinar'}</button>`}</div>`;
    const html = () => bloco('pac', rep ? Docs.papelResp(p) : 'Paciente', feita.pac && r.assinanteNome || resp || 'Sem responsável no cadastro do paciente') + bloco('prof', 'Profissional', r.prof ? r.prof.nome : [this.prof(), c.cro].filter(Boolean).join(' · '));
    const vazios = ((r.descricao || '') + (r.orientacoes || '')).includes('____'); let volta = false;
    const m = UI.modal({ title: 'Assinar e trancar', size: 'lg', onClose: () => { if (!volta) depois?.(); }, body: `<div class="mr-resumo"><b>${fmtDate(r.data)} · ${esc(this.procs(r))}</b>${r.regiao ? `<div class="small"><b>Dente ou região:</b> ${esc(r.regiao)}</div>` : ''}<div class="prewrap small">${esc(r.descricao)}</div>${[['Produtos', this.produtosTxt(r)], ['Anestésico', r.anestesia], ['Intercorrências', r.intercorrencias], ['Orientações', r.orientacoes], ['Atendimento feito por', r.profissional]].filter(x => x[1]).map(([k, v]) => `<div class="small mt"><b>${k}:</b> ${esc(v)}</div>`).join('')}</div>
      ${vazios && !ja ? `<div class="alert warn">${icon('alert')}<div>Há espaços em branco (____) na descrição ou nas orientações. Complete antes de trancar.</div></div>` : ''}${!r.intercorrencias && !ja ? `<div class="alert warn">${icon('alert')}<div>O campo de intercorrências está vazio. Se não houve, vale registrar.</div></div>` : ''}
      <div data-sigs>${html()}</div><div class="alert info mt">${icon('lock')}<div>Depois de trancado, o texto não pode mais ser alterado nem apagado. Correções entram como adendo, com data, hora e autor.</div></div>`,
      left: ja ? [] : [{ label: 'Voltar a editar', icon: 'edit', cls: 'ghost', onClick: () => { feito = volta = true; setTimeout(() => App.editRecord(p.id, id)); } }],
      actions: [{ label: ja ? 'Guardar assinatura' : 'Trancar registro', icon: 'lock', cls: 'primary', onClick: async () => {
        if (!sig.pac && !sig.prof) { UI.toast('Colha ao menos uma assinatura', 'err'); return false; }
        if (ja && !(sig.pac && !feita.pac) && !(sig.prof && !feita.prof)) { UI.toast('Colha a assinatura que falta', 'err'); return false; }
        if (JSON.stringify(this.conteudo(DB.get('records', id))) !== visto) { UI.toast('O registro mudou em outro aparelho. Leia de novo antes de assinar', 'err'); setTimeout(() => App.editRecord(p.id, id)); return; }
        const falta = [!sig.pac && 'do paciente', !sig.prof && 'da profissional'].filter(Boolean)[0];
        if (falta && !ja && !(await UI.confirm(`Falta a assinatura ${falta}. Trancar assim mesmo? Você pode colher a outra depois.`, { ok: 'Trancar' }))) return false;
        const at = clone(DB.get('records', id)), em = new Date().toISOString();
        // segunda assinatura num registro já trancado: conteúdo e código ficam como estavam
        if (!ja) at.procNomes = procNames(at.procedimentos || [at.procedimentoId]) || at.procNomes || at.titulo || '';
        if (!ja) at.clinicaEm = this.clinicaEm();
        Object.assign(at, { trancado: true, trancadoEm: at.trancadoEm || em }); if (sig.pac && !at.assinatura) Object.assign(at, { assinatura: sig.pac, assinadoEm: em, assinanteNome: resp }); if (sig.prof && !at.assinaturaProf) Object.assign(at, { assinaturaProf: sig.prof, assinadoProfEm: em, profAss: { em, autor: this.autor() }, prof: { nome: this.prof(), cro: c.cro || '' } });
        if (!ja || !at.codigo) at.codigo = await this.sha(this.conteudo(at)); this.log(at, ja ? 'Assinatura que faltava colhida' : 'Registro assinado e trancado');
        DB.put('records', at); feito = true; Rasc.apagar('evolucao', id); UI.toast(ja ? 'Assinatura guardada' : 'Registro assinado e trancado'); refresh();
      } }] });
    m.addEventListener('change', async e => { if (!e.target.matches('[data-prof]')) return; sig.prof = e.target.checked ? c.assinatura || await signaturePad('Assinatura da profissional') || '' : ''; $('[data-sigs]', m).innerHTML = html(); });
    m.addEventListener('click', async e => { const b = e.target.closest('[data-sig]'); if (!b) return; if (b.dataset.sig === 'pac' && !resp) return UI.toast('Cadastre o responsável na ficha do paciente', 'err'); const s = await signaturePad(b.dataset.sig === 'pac' ? 'Assinatura de ' + esc(resp) : 'Assinatura da profissional'); if (s) { sig[b.dataset.sig] = s; $('[data-sigs]', m).innerHTML = html(); } });
  },
  log(r, acao, campos, mais) { (r.historico = r.historico || []).push({ em: new Date().toISOString(), autor: this.autor(), acao, ...(campos ? { campos } : {}), ...mais }); },
  // o que mudou entre duas versões, campo a campo
  difere(a, b) {
    const txt = (o, k) => k === 'procedimentos' ? procNames(o.procedimentos || [o.procedimentoId]) : k === 'produtos' ? this.produtosTxt(o) : k === 'data' ? fmtDate(o.data) : String(o[k] ?? '');
    return Object.keys(PRONT_CAMPOS).filter(k => txt(a, k) !== txt(b, k)).map(k => ({ campo: PRONT_CAMPOS[k], de: txt(a, k), para: txt(b, k) }));
  },
  // sobrou texto digitado de um registro que já foi assinado ou anulado: nada se sobrescreve, o texto pode ir para um adendo
  sobra(r) {
    const f = Rasc.ler('evolucao', r.id); if (!f) return;
    const novos = (f._novos || []).filter(x => x.produtoId).map(x => ({ nome: DB.get('products', x.produtoId)?.nome, lote: x.lote, qtd: num(x.qtd) }));
    const dif = this.difere(r, { ...r, ...f, procNomes: r.procNomes, produtos: r.produtos }), tx = [...dif.filter(c => c.para).map(c => `${c.campo}: ${c.para}`), ...(novos.length ? ['Produtos anotados, sem baixa no estoque: ' + this.produtosTxt({ produtos: novos })] : [])].join('\n');
    if (!tx) return Rasc.apagar('evolucao', r.id);
    const aberta = !r.anulado && !this.trancado(r);
    UI.modal({ title: 'Texto que não entrou no registro', body: `<p class="mt0">Você tinha começado a ${f._motivo && aberta ? 'corrigir' : 'mudar'} a evolução de ${fmtDate(r.data)}, mas ${r.anulado ? 'ela foi anulada antes de você salvar' : !aberta ? 'ela foi assinada antes de você salvar' : f._motivo ? 'fechou sem salvar' : 'o dia do registro terminou antes de você salvar'}. O registro não foi alterado. Este é o seu texto:</p><div class="mr-resumo prewrap" data-sobra>${esc(tx)}</div>`,
      left: [{ label: 'Descartar', icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Apagar este texto? Não dá para recuperar.', { danger: true, ok: 'Apagar' }))) return false; Rasc.apagar('evolucao', r.id); } }],
      actions: [{ label: 'Decidir depois', cls: r.anulado ? 'primary' : '' }, ...(aberta ? [{ label: f._motivo ? 'Continuar a correção' : 'Corrigir o registro', icon: 'edit', onClick: () => { setTimeout(() => f._motivo ? App.editRecord(r.pacienteId, r.id, f._motivo) : this.corrigir(r.id)); } }] : []), ...(r.anulado ? [] : [{ label: 'Levar para um adendo', icon: 'prontAdendo', cls: 'primary', onClick: () => { setTimeout(() => this.adendo(r.id, tx, () => Rasc.apagar('evolucao', r.id))); } }])] });
  },
  // evolução fechada e sem assinatura: abre para corrigir, com o motivo. O que havia antes fica no histórico e no papel
  async corrigir(id) { const r = DB.get('records', id), motivo = r && !this.trancado(r) && !r.anulado && await Tranca.motivo('O texto de agora fica guardado no histórico, com a data, o motivo e quem corrigiu. Isso também sai na impressão.'); if (!motivo) return; $$('#modals .overlay').forEach(o => o.remove()); App.editRecord(r.pacienteId, id, motivo); },
  adendo(id, texto = '', feito) {
    const r = DB.get('records', id);
    UI.modal({ title: 'Novo adendo', body: `<p class="muted small" style="margin-top:0">O registro de ${fmtDate(r.data)} continua como está. O adendo aparece logo abaixo dele e também não pode ser apagado depois. Serve também para anotar um pedido de retificação do paciente.</p><div class="form">${F.textarea('Texto do adendo', 'texto', texto, { rows: texto ? 8 : 5, ph: 'Ex.: informação que faltou, correção ou contato feito depois do atendimento' })}${F.input('Atendimento feito por (só se foi outra pessoa)', 'feitoPor', '')}<div class="small muted">Autor do adendo: <b>${esc(this.autor())}</b></div></div>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Registrar adendo', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.texto) { UI.toast('Escreva o adendo', 'err'); return false; } const at = clone(DB.get('records', id)); (at.adendos = at.adendos || []).push({ id: 'ad' + uid(), em: new Date().toISOString(), autor: this.autor(), ...(f.feitoPor ? { feitoPor: f.feitoPor } : {}), texto: f.texto }); DB.put('records', at); feito?.(); $$('#modals .overlay').forEach(o => { if (!o.contains(m)) o.remove(); }); UI.toast('Adendo registrado'); refresh(); } }] });
  },
  // antes(registro, dados do formulário): o que mais precisa acontecer junto com a anulação, como devolver ao estoque
  anular(id, col = 'records', feito, { extra = '', antes } = {}) {
    const saiu = col === 'records' ? Stock.usadoEm(id) : []; if (saiu.length) { // evolução que deu baixa no estoque
      extra += F.check(`<b>Devolver ao estoque</b> ${esc(saiu.map(x => `${DB.get('products', x.produtoId).nome} (${numBR(x.qtd)}${x.lote ? ', lote ' + x.lote : ''})`).join('; '))}. Marque só se o produto não foi usado.`, 'devolve', false);
      const an = antes; antes = (at, f) => { an?.(at, f); if (f.devolve) { Stock.devolver(id, 'Estorno de evolução anulada'); Pront.log(at, 'Produtos devolvidos ao estoque'); } };
    }
    UI.modal({ title: 'Anular registro', size: 'sm', body: `<p class="small" style="margin-top:0">O conteúdo continua guardado e legível, marcado como anulado. Use para registro feito por engano, como no paciente errado.</p><div class="form">${F.textarea('Motivo (obrigatório)', 'motivo', '', { rows: 3 })}${extra}<div class="small muted">Quem anula: <b>${esc(this.autor())}</b></div></div>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Anular', cls: 'danger', onClick: m => { const f = F.read(m); if (!f.motivo) { UI.toast('Escreva o motivo', 'err'); return false; } const at = clone(DB.get(col, id)); if (at.anulado) { UI.toast('Este registro já estava anulado'); return; } antes?.(at, f); at.anulado = { em: new Date().toISOString(), autor: this.autor(), motivo: f.motivo }; DB.put(col, at); $$('#modals .overlay').forEach(o => { if (!o.contains(m)) o.remove(); }); UI.toast('Registro anulado'); refresh(); feito?.(); } }] });
  },
  historicoHTML(r) {
    const h = r.historico || [];
    return `<details class="mr-hist"><summary>${icon('history', 16)} Histórico de alterações</summary>${r.criadoEm ? `<div class="small mt">Criado em ${this.fmtHora(r.criadoEm)}${r.criadoPor ? ' por ' + esc(r.criadoPor) : ''}</div>` : ''}${h.map((x, i) => `<div class="mr-hist-i"><b>${this.fmtHora(x.em)}</b> · ${esc(x.autor)} · ${esc(x.acao)}${x.motivo ? `<div class="small">Motivo: ${esc(x.motivo)}</div>` : ''}${x.antes ? `<button type="button" class="btn sm" data-antes="${i}">${icon('history', 16)} Ver como era antes</button>` : ''}${(x.campos || []).map(c => `<div class="small"><i>${esc(c.campo)}</i><div class="mr-de">${esc(c.de || '(vazio)')}</div><div class="mr-para">${esc(c.para || '(vazio)')}</div></div>`).join('')}</div>`).join('') || '<div class="small muted mt">Nenhuma alteração depois da criação.</div>'}</details>`;
  },
  ver(r) {
    const p = pac(r.pacienteId), kv = (k, v) => v ? `<dt>${k}</dt><dd class="prewrap">${esc(v)}</dd>` : '';
    const sig = (img, nome, em) => `<div class="mr-sigver">${img ? `<img src="${esc(img)}" alt="Assinatura">` : '<span class="muted small">Não assinado</span>'}<div class="small">${esc(nome)}</div>${em ? `<div class="tiny muted">${this.fmtHora(em)}</div>` : ''}</div>`;
    const m = UI.modal({ title: 'Evolução de ' + fmtDate(r.data), size: 'lg', body: `<div class="btns mb">${this.statusPill(r)}<span class="pill p mr-quebra">${esc(this.procs(r))}</span></div><dl class="kv mr-kv">${kv('Dente / região', r.regiao)}${kv('Descrição', r.descricao)}${kv('Produtos', this.produtosTxt(r))}${kv('Anestésico', r.anestesia)}${kv('Intercorrências', r.intercorrencias)}${kv('Orientações', r.orientacoes)}${kv('Atendimento feito por', r.profissional)}</dl>
      ${r.anulado ? `<div class="mr-adendo err"><b>Anulado em ${this.fmtHora(r.anulado.em)}</b> por ${esc(r.anulado.autor)}. Motivo: ${esc(r.anulado.motivo)}</div>` : ''}${(r.adendos || []).map(a => this.adendoHTML(a)).join('')}
      <div class="mr-sigs2">${sig(r.assinatura, r.assinanteNome || p.nome, r.assinadoEm)}${sig(r.assinaturaProf, r.prof?.nome || r.profissional || this.prof(), r.assinadoProfEm)}</div>
      ${r.codigo ? `<div class="small muted">Trancado em ${this.fmtHora(r.trancadoEm)} · Código de conferência ${esc(r.codigo)} <span data-conf></span></div>` : this.trancado(r) || r.anulado ? '' : '<div class="small muted">Este registro fechou no fim do dia em que foi lançado. Ainda dá para assinar. Para mudar algo, use “Corrigir registro”.</div>'}${Tranca.registro(r) ? `<div class="small muted">${esc(Tranca.registro(r))}</div>` : ''}${this.historicoHTML(r)}`,
      left: r.anulado ? [] : [{ icon: 'prontAnular', label: 'Anular', cls: 'ghost', keep: true, onClick: () => { this.anular(r.id); } }],
      actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => { this.imprimirUm(r.id); } }, ...(r.anulado ? [] : [...(this.trancado(r) ? [] : [{ label: 'Corrigir registro', icon: 'edit', onClick: () => { setTimeout(() => this.corrigir(r.id)); } }]), ...((!r.assinatura || !r.assinaturaProf) ? [{ label: this.trancado(r) ? 'Colher assinatura' : 'Assinar', icon: 'pen', onClick: () => { setTimeout(() => this.assinar(r.id)); } }] : []), { label: 'Adendo', icon: 'prontAdendo', cls: 'primary', keep: true, onClick: () => { this.adendo(r.id); } }])] });
    if (r.codigo) this.confere(r, this.conteudo).then(ok => { const el = $('[data-conf]', m); if (el) el.innerHTML = this.confHTML(ok); });
    this.sobra(r);
  },

  /* ----- modelos de evolução ----- */
  sugeridos(ids) { const n = norm(procNames(ids)); return n ? this.modelos().filter(m => String(m.chaves || '').split(',').some(k => k.trim() && n.includes(norm(k.trim())))) : []; },
  gerirModelos(depois) {
    const m = UI.modal({ title: 'Modelos de evolução', body: `<p class="muted small" style="margin-top:0">Ajuste os textos ao seu jeito de escrever.</p><div class="sheet-menu">${this.modelos().map(x => `<a href="javascript:void 0" data-m="${esc(x.id)}">${icon('file')}<span style="flex:1">${esc(x.nome)}</span>${icon('right', 16)}</a>`).join('')}</div>`, onClose: () => depois?.(), actions: [{ label: 'Novo modelo', icon: 'plus', cls: 'primary', keep: true, onClick: () => { ed(''); } }] });
    const ed = id => { UI.close(m); this.editarModelo(id, depois); };
    m.addEventListener('click', e => { const a = e.target.closest('[data-m]'); if (a) ed(a.dataset.m); });
  },
  editarModelo(id, depois) {
    const x = this.modelos().find(z => z.id === id) || { id: 'ev' + uid(), nome: '', chaves: '', texto: '', orient: '' };
    const grava = f => { const l = clone(this.modelos()); const i = l.findIndex(z => z.id === x.id); f(l, i); S().prontModelos = l; saveS(); depois?.(); };
    UI.modal({ title: id ? 'Editar modelo de evolução' : 'Novo modelo de evolução', size: 'lg', body: `<div class="form">${F.input('Nome', 'nome', x.nome, { col: 'c6' })}${F.input('Sugerir quando o procedimento tiver', 'chaves', x.chaves, { col: 'c6', ph: 'Ex.: toxina, botox' })}${F.textarea('Texto', 'texto', x.texto, { rows: 9 })}<div class="mr-dica small">Escreva <b>[[Nome do campo]]</b> onde quiser um espaço para preencher na hora. Para virar botões de escolha: <b>[[Isolamento: absoluto | relativo]]</b>.</div>${F.textarea('Orientações dadas', 'orient', x.orient, { rows: 2 })}</div>`,
      left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Excluir este modelo? As evoluções já escritas não mudam.', { danger: true, ok: 'Excluir' }))) return false; grava((l, i) => l.splice(i, 1)); } }] : [],
      actions: [{ label: 'Salvar modelo', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome || !f.texto) { UI.toast('Preencha o nome e o texto', 'err'); return false; } grava((l, i) => { const n = { ...x, ...f }; if (i >= 0) l[i] = n; else l.push(n); }); UI.toast('Modelo salvo'); } }] });
  },

  /* ----- dentes e regiões ----- */
  REGIOES: ['Arcada superior', 'Arcada inferior', 'Face', 'Terço superior', 'Glabela', 'Frontal', 'Periorbicular', 'Malar', 'Olheiras', 'Nariz', 'Lábios', 'Sulco nasolabial', 'Masseter', 'Mandíbula', 'Mento', 'Papada', 'Pescoço'],
  seletorHTML(dec) { const T = Odo.teeth(dec); return `<div class="mr-dentes ${dec ? 'dec' : ''}">${[...T.sup, ...T.inf].map(n => `<button type="button" data-reg="${n}">${n}</button>`).join('')}</div><button type="button" class="btn sm ghost" data-dec>${dec ? 'Ver permanentes' : 'Ver dentes de leite'}</button><div class="mr-regs">${this.REGIOES.map(r => `<button type="button" class="chip" data-reg="${r}">${r}</button>`).join('')}</div>`; },

  /* ----- impressão ----- */
  sair(html) { $('#print-area').innerHTML = html; const im = $$('#print-area img').map(i => i.decode?.().catch(() => {})); Promise.race([Promise.all(im), new Promise(r => setTimeout(r, Math.min(15000, 1500 + im.length * 200)))]).then(() => setTimeout(() => window.print(), 60)); },
  // dados da clínica no dia da assinatura, só textos. Ficam fora do código de conferência
  clinicaEm() { const c = S().clinica; return Object.fromEntries(['nome', 'titulo', 'profissional', 'cro', 'especialidade', 'documento', 'endereco', 'cidade', 'telefone', 'email', 'instagram'].map(k => [k, String(c[k] || '')])); },
  // cabeçalho de um registro assinado: os dados daquele dia. O logo atual só entra se clínica e profissional são os mesmos
  clinica(r) { const c = S().clinica, e = r?.clinicaEm; return !e ? c : e.nome === (c.nome || '') && e.profissional === (c.profissional || '') ? { ...e, logo: c.logo, logoCompleto: c.logoCompleto } : e; },
  // corpo pode ser função: recebe o rodapé e o põe junto do último bloco, para não sobrar folha só com ele
  // rodape: paciente, data e código, repetidos em toda folha
  folha(titulo, corpo, r, rodape = '') { const c = this.clinica(r), pe = c.documento || c.email ? docFooter(c) : ''; return `${folhaCSS(rodape, 'mrfolha')}<div class="pdoc mr-pdoc">${docHeader(c)}${titulo ? `<h1>${esc(titulo)}</h1>` : ''}${typeof corpo === 'function' ? corpo(pe) : corpo + pe}</div>`; },
  sigHTML: l => `<div class="mr-psig">${l.map(x => `<div><span class="mr-psig-i">${x.img ? `<img src="${esc(x.img)}">` : ''}</span><span class="mr-psig-n">${esc(x.nome || ' ')}</span>${x.doc ? `<span>${esc(x.doc)}</span>` : ''}${x.papel ? `<span>${esc(x.papel)}</span>` : ''}${x.em ? `<span class="mr-psig-d">Assinado na tela em ${Pront.fmtHora(x.em)}</span>` : ''}</div>`).join('')}</div>`,
  // impressão: o que mudou depois de salvo. Mudança feita depois do dia do registro mostra o texto de antes
  alteracoesHTML(r) {
    const criado = Tranca.dia(r.criadoEm) || r.data;
    return (r.historico || []).filter(h => h.motivo || h.campos?.length).map(h => { const cs = h.campos || [], depois = h.motivo || Tranca.dia(h.em) > criado; return `<p class="mr-pad"><b>Alterada em ${this.fmtHora(h.em)}, por ${esc(h.autor)}.</b> ${h.motivo ? `Motivo: ${esc(h.motivo)}${/[.!?]$/.test(h.motivo) ? '' : '.'}` : depois ? 'Sem motivo registrado.' : 'No mesmo dia do registro.'} ${depois ? cs.map(c => `${esc(c.campo)}, como era antes: “${esc(c.de || 'vazio')}”.`).join(' ') : esc(cs.map(c => c.campo).join(', ')) + (cs.length ? '.' : '')}</p>`; });
  },
  // linhas: põe a linha em branco para assinar à mão também no registro que ninguém assinou
  evolHTML(r, linhas) {
    const p = pac(r.pacienteId), l = (k, v) => v ? `<p><b>${k}:</b> ${esc(v)}</p>` : '', tr = this.trancado(r), reg = Tranca.registro(r);
    const sig = (img, nome, em) => `<div>${img ? `<img src="${esc(img)}">` : '<i></i>'}<span>${esc(nome)}${img && em ? `<br>Assinou em ${this.fmtHora(em)}` : img ? '' : '<br>Sem assinatura na tela'}</span></div>`;
    const assin = (tr || linhas ? `<div class="mr-pevs">${sig(r.assinatura, Docs.assinaPor(p, r.assinatura && r.assinanteNome || (Docs.menor(p) ? Docs.respNome(p) || 'Responsável' : p.nome)), r.assinadoEm)}${sig(r.assinaturaProf, [r.prof ? r.prof.nome : r.assinaturaProf ? r.profissional : this.prof(), r.prof ? r.prof.cro : S().clinica.cro].filter(Boolean).join(' · '), r.assinadoProfEm)}<small>${tr ? (r.trancadoEm ? 'Assinado e trancado em ' + this.fmtHora(r.trancadoEm) : 'Assinado') : 'Registro ainda sem assinatura'}${r.codigo ? '<br>Código ' + esc(r.codigo) : ''}${this.ruim(r) ? '<br><b>CONTEÚDO DIFERENTE DO ASSINADO</b>' : ''}</small></div>` : `<p class="mr-pobs">Registro ainda sem assinatura${r.profissional ? ' · ' + esc(r.profissional) : ''}</p>`);
    const antes = `${l('Produtos', this.produtosTxt(r))}${l('Anestésico', r.anestesia)}${l('Intercorrências', r.intercorrencias)}${l('Orientações', r.orientacoes)}${reg ? `<p><b>${esc(reg)}</b></p>` : ''}`;
    const mm = tr && this.mapaMudou(r), assEm = r.trancadoEm || r.assinadoEm || r.assinadoProfEm || '', mudou = mm && ((mm.criadoEm || '') > assEm || (mm.historico || []).some(h => h.em > assEm && (h.campos || []).some(c => c.campo !== 'Saiu do estoque'))) ? mm : null, notas = [...(mudou ? [`<p class="mr-pad"><b>O mapa facial deste dia foi alterado depois desta assinatura.</b> Os produtos acima são os de antes. O que mudou está no mapa de ${fmtDate(mudou.data)}.</p>`] : []), ...this.alteracoesHTML(r), ...(r.adendos || []).map(a => `<p class="mr-pad"><b>Adendo em ${this.fmtHora(a.em)}, por ${esc(a.autor)}${a.feitoPor ? `, atendimento feito por ${esc(a.feitoPor)}` : ''}:</b> ${esc(a.texto)}</p>`)];
    // registro curto não se divide entre duas folhas. No longo, o fim do texto vai junto das assinaturas (bloco dentro do parágrafo + widows, no css)
    const curto = (r.descricao || '').length + (antes + notas.join('')).length < 1500, junto = (antes + notas.join('')).length < 2500, ult = notas.pop() || '';
    const corpo = curto ? `<p class="prewrap">${esc(r.descricao)}</p>${antes}${notas.join('')}${ult}${assin}` : junto ? `<div class="prewrap mr-plonga">${esc(r.descricao)}<div class="mr-pfica">${antes}${notas.join('')}${ult}${assin}</div></div>` : `<p class="prewrap">${esc(r.descricao)}</p>${antes}${notas.join('')}${ult ? `<div class="mr-pad mr-plonga">${ult.replace(/^<p[^>]*>|<\/p>$/g, '')}<div class="mr-pfica">${assin}</div></div>` : assin}`;
    return `<section class="mr-pev${curto ? ' mr-pfim' : ''}"><h4>${fmtDate(r.data)} — ${esc(this.procs(r))}${r.regiao ? ` <span>(${esc(r.regiao)})</span>` : ''}</h4>${r.anulado ? `<p class="mr-panul"><b>REGISTRO ANULADO</b> em ${this.fmtHora(r.anulado.em)} por ${esc(r.anulado.autor)}. Motivo: ${esc(r.anulado.motivo)}</p>` : ''}${corpo}</section>`;
  },
  idHTML(p) {
    const e = p.endereco || {}, c = (k, v) => `<th>${k}</th><td>${esc(v || '—')}</td>`;
    return `<table class="mr-pid"><tr><th>Paciente</th><td colspan="3"><b>${esc(p.nome)}</b>${p.apelido ? ` (${esc(p.apelido)})` : ''}</td></tr><tr>${c('Nascimento', p.nascimento ? `${fmtDate(p.nascimento)} (${idade(p.nascimento)} anos)` : '')}${c('CPF', p.cpf)}</tr><tr>${c('RG', p.rg)}${c('Sexo', { F: 'Feminino', M: 'Masculino', O: 'Outro' }[p.sexo])}</tr><tr>${c('Celular', p.celular)}${c('Telefone 2', p.telefone2)}</tr><tr>${c('E-mail', p.email)}${c('Profissão', p.profissao)}</tr><tr>${c('Emergência', [p.emergencia, p.emergenciaTel].filter(Boolean).join(' · '))}${c('Convênio', [p.convenio, p.carteirinha && 'carteirinha ' + p.carteirinha].filter(Boolean).join(' · '))}</tr><tr><th>Endereço</th><td colspan="3">${esc([e.rua, e.numero, e.complemento, e.bairro, e.cidade && e.cidade + (e.uf ? '/' + e.uf : ''), e.cep].filter(Boolean).join(', ') || '—')}</td></tr>${p.responsavel ? `<tr><th>${Docs.menor(p) ? Docs.papelResp(p) : 'Responsável'}</th><td colspan="3">${esc([p.responsavel, p.responsavelParentesco, p.responsavelCpf && 'CPF ' + p.responsavelCpf, p.responsavelTel].filter(Boolean).join(' · '))}</td></tr>` : ''}${p.representante?.nome ? `<tr><th>Representante indicado pelo paciente</th><td colspan="3">${esc([p.representante.nome, p.representante.relacao, p.representante.telefone].filter(Boolean).join(' · '))}${p.representante.em ? `. Indicação de ${fmtDate(p.representante.em)}` : ''}${p.representante.autor ? `, registrada por ${esc(p.representante.autor)}` : ''}</td></tr>` : ''}${(p.representanteHist || []).length ? `<tr><th>Representantes anteriores</th><td colspan="3">${p.representanteHist.map(x => esc(`${x.nome}${x.em ? ', de ' + fmtDate(x.em) : ''}${x.ate ? ' até ' + fmtDate(x.ate) : ''}`)).join('; ')}</td></tr>` : ''}${p.obs ? `<tr><th>Observações do cadastro</th><td colspan="3" class="prewrap">${esc(p.obs)}</td></tr>` : ''}${p.prefs?.nota ? `<tr><th>Preferências</th><td colspan="3">${esc(p.prefs.nota)}</td></tr>` : ''}</table>`;
  },
  anamHTML(p) { const vs = Anam.versoes(p); return vs.length ? vs.map((a, i) => (i ? `<h4>Versão anterior, de ${fmtDate(a.data) || 'data não informada'}</h4>` : '') + this.anamVersao(p, a)).join('') + Anam.confPapel(p) : '<p>Anamnese não preenchida.</p>' + Anam.confPapel(p); },
  // mesmas respostas da ficha avulsa, com marca, região, data e reação
  anamVersao(p, a) {
    const r = a.r || {}, falta = [], ad = Docs.adultoRep(p) && !!a.assinanteNome && a.assinanteNome !== p.nome, menor = ad || !!p.nascimento && addMonths(p.nascimento, 216) > (a.data || todayISO());
    const resp = q => { const x = r[q[0]], d = Anam.detalhe(q[0], x); if (!x?.v && !d) { falta.push(q[1]); return null; } const t = !x.v ? '— ' + d : Anam.resposta(q[0], x, a.meds) + (q[2] !== 'yn' && d ? ' — ' + d : ''); return x.v === 'S' && q[2] === 'yn' ? `<b>${esc(t)}</b>` : esc(t); };
    const secs = Object.entries(ANAMNESE).map(([s, qs]) => { const l = qs.filter(q => Anam.visivel(q, r, p)).map(q => [q[1], resp(q)]).filter(x => x[1]); return l.length ? `<tr><th colspan="2">${esc(s)}</th></tr>${l.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}` : ''; }).join('');
    return `<p>Preenchida em ${fmtDate(a.data) || '—'}${a.assinatura ? `, assinada pelo ${ad ? 'representante legal' : menor ? 'responsável' : 'paciente'}` : ', sem assinatura'}.</p>${a === p.anamnese ? Anam.antesPapel(p) : ''}${secs ? `<table class="mr-pan">${secs}</table>` : '<p>Sem respostas registradas.</p>'}${secs && falta.length ? `<p class="mr-pobs"><b>Sem resposta:</b> ${esc(falta.join('; '))}</p>` : ''}${a.obs ? `<p><b>Observações:</b> ${esc(a.obs)}</p>` : ''}${a.assinatura ? this.sigHTML([{ img: a.assinatura, nome: a.assinanteNome || (menor ? Docs.respNome(p) || 'Responsável (nome não cadastrado)' : p.nome), papel: ad ? 'Representante legal' : menor ? 'Responsável' : 'Paciente', em: a.assinadoEm }]) : ''}${a.codigo ? `<p class="mr-pobs">Código de conferência ${esc(a.codigo)}${this._anam?.[a.codigo] && this._anam[a.codigo] !== a.codigo ? '. <b>CONTEÚDO DIFERENTE DO ASSINADO</b>' : ''}</p>` : ''}`;
  },
  async imprimirUm(id) { const r = DB.get('records', id), p = pac(r.pacienteId); await this.conferir([r]); this.sair(this.folha('Evolução clínica', `<p><b>Paciente:</b> ${esc(p.nome)}${p.cpf ? ` · <b>CPF:</b> ${esc(p.cpf)}` : ''}</p>${this.evolHTML(r, true)}`, r, [p.nome, 'Evolução de ' + fmtDate(r.data), r.codigo && 'Código ' + r.codigo].filter(Boolean).join(' · '))); },
  async imprimirTudo(id, o) {
    await this.conferir([...this.doPaciente(id), ...DB.all('documents').filter(d => d.pacienteId === id)]); const ca = {}; for (const a of Anam.versoes(pac(id))) if (a.codigo) ca[a.codigo] = await this.codigoAnam(a); this._anam = ca;
    const fotos = await DB.photosOf(id), p = pac(id), ok = d => (!o.de || d >= o.de) && (!o.ate || d <= o.ate); let n = 0; const sec = t => `<h3>${++n}. ${t}</h3>`;
    const itens = [];
    if (o.evol) this.doPaciente(id).filter(r => ok(r.data)).forEach(r => itens.push([r.data, r.criadoEm || r.atualizadoEm || '', this.evolHTML(r)]));
    if (o.mapas) DB.all('facemaps').filter(f => f.pacienteId === id && ok(f.data)).forEach(f => itens.push([f.data, f.criadoEm || f.atualizadoEm || '', `<section class="mr-pev${cePts(f).length > 14 ? '' : ' mr-pfim'}"><h4>${fmtDate(f.data)} — Mapa de aplicação facial</h4>${Face.corpo(f)}${Face.baixasDe(f).length ? `<p><b>Saiu do estoque:</b> ${esc(Face.baixasDe(f).map(b => `${Face.nomeBaixa(b)} (${numBR(b.qtd)}${b.lote ? ', lote ' + b.lote : ''})`).join('; '))}</p>` : ''}</section>`]));
    const ds = DB.all('documents').filter(d => d.pacienteId === id && ok(d.data)).sort((a, b) => a.data.localeCompare(b.data));
    if (o.docs) ds.forEach(d => itens.push([d.data, d.criadoEm || d.atualizadoEm || '', `<section class="mr-pev mr-pfim"><h4>${fmtDate(d.data)} — Documento: ${esc(d.titulo)}</h4>${Tranca.carimbo(d)}<p>${Docs.situacao(d)[0]}${d.assinadoEm ? ' em ' + this.fmtHora(d.assinadoEm) : ''}${d.codigo ? ' · Código ' + esc(d.codigo) : ''}${this.ruim(d) ? ' · <b>CONTEÚDO DIFERENTE DO ASSINADO</b>' : ''}${o.docsTexto ? ' · Texto completo nos anexos' : ''}${Tranca.registro(d) ? ' · ' + esc(Tranca.registro(d)) : ''}</p></section>`]));
    if (o.sess) Pacotes.de(id).forEach(k => Pacotes.usos(k).forEach((u, i) => { if (ok(u.data)) itens.push([u.data, u.em || '', `<section class="mr-pev mr-pfim"><h4>${fmtDate(u.data)} — Sessão ${i + 1} de ${esc(k.sessoes)}: ${esc(Pacotes.nome(k))}</h4>${u.obs ? `<p class="prewrap">${esc(u.obs)}</p>` : ''}${u.assinatura ? `<div class="mr-pevs"><div><img src="${esc(u.assinatura)}"><span>${esc(p.nome)}</span></div></div>` : ''}</section>`]); }));
    itens.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    // o que ficou de fora sai escrito no papel
    const tem = c => DB.all(c).filter(x => x.pacienteId === id).length, fts = fotos.filter(f => ok(f.data || '')).sort((a, b) => (a.data || '').localeCompare(b.data || '')), peq = Math.max(0, fts.length - 60), exc = p.fotosExcluidas || [];
    const fora = [!o.ident && 'identificação', !o.anam && p.anamnese && 'anamnese', !o.odo && Object.keys(p.odontograma || {}).length && 'odontograma', !o.evol && tem('records') && 'evoluções', !o.mapas && tem('facemaps') && 'mapas faciais', !o.sess && Pacotes.de(id).some(k => Pacotes.usos(k).length) && 'sessões de pacotes', !o.perio && tem('perio') && 'periogramas', !o.plano && tem('plans') && 'planos de tratamento', !o.docs && ds.length && 'documentos', o.docs && !o.docsTexto && ds.length && 'texto completo dos documentos', !o.fotos && fotos.length && `fotos (${fotos.length})`, (o.de || o.ate) && 'registros fora do período escolhido'].filter(Boolean);
    // não são prontuário: não tornam a cópia parcial, mas o papel diz que existem
    const adm = [!o.orc && tem('budgets') && 'orçamentos', !o.pac && tem('packages') && 'pacotes contratados', tem('appointments') && 'agendamentos', tem('transactions') && 'cobranças e pagamentos', COLS.includes('labs') && tem('labs') && 'pedidos ao laboratório'].filter(Boolean);
    const foto = (f, i) => `<figure${i < peq ? ' class="peq"' : ''}><img src="${esc(i < peq ? f.thumb || f.img : f.img || f.thumb)}"><figcaption>${fmtDate(f.data)} · ${esc(Photos.nomeDe(f))}${f.descricao ? ' · ' + esc(f.descricao) : ''}${f.criadoEm ? `<br>Incluída em ${this.fmtHora(f.criadoEm)}${f.criadoPor ? ' por ' + esc(f.criadoPor) : ''}` : ''}${(f.historico || []).map(h => `<br>${esc(h.acao)} em ${this.fmtHora(h.em)} por ${esc(h.autor)}: ${esc((h.campos || []).map(c => `${c.campo}, antes “${c.de || 'vazio'}”`).join('; '))}`).join('')}</figcaption></figure>`;
    const corpo = pe => (fora.length || adm.length ? `<p class="mr-pad"><b>Não estão nesta impressão:</b> ${esc([...fora, ...adm].join(', '))}.${!fora.length ? ' São registros administrativos: o prontuário está completo.' : ''}</p>` : '') + (o.ident ? sec('Identificação') + this.idHTML(p) : `<p><b>Paciente:</b> ${esc(p.nome)}</p>`)
      + (o.anam ? sec('Anamnese') + this.anamHTML(p) : '')
      + (o.odo ? `<div class="mr-pfim">${sec('Odontograma')}<p>Situação registrada até ${fmtDate(todayISO())}.</p><div class="mr-podo">${Odo.svg(p, false)}</div></div>${Odo.listaHTML(p) || '<p>Sem marcações.</p>'}${p.odoObs ? `<p><b>Observações:</b> ${esc(p.odoObs)}</p>` : ''}${Odo.historicoHTML(p, ok)}` : '')
      + (o.plano ? Plano.de(id).filter(x => (x.itens || []).length).map(x => `<div class="${x.itens.length < 16 ? 'mr-pfim' : ''}">${sec('Plano: ' + esc(x.titulo))}<table class="mr-pan"><thead><tr><th>Procedimento</th><th>Dente / região</th><th>Situação</th></tr></thead>${x.itens.map(i => `<tr><td>${esc(i.nome)}</td><td>${esc(i.dente || '—')}</td><td>${(Plano.ST[i.status] || Plano.ST.planejado)[0]}${i.concluidoEm ? ' em ' + fmtDate(i.concluidoEm) : ''}</td></tr>`).join('')}</table></div>`).join('') : '')
      + (o.perio ? DB.all('perio').filter(x => x.pacienteId === id && ok(x.data)).sort((a, b) => a.data.localeCompare(b.data)).map(x => `<div class="mr-pfim">${sec('Periograma de ' + fmtDate(x.data))}${Perio.corpo(x)}</div>`).join('') : '')
      + (o.evol || o.docs || o.mapas || o.sess ? sec('Registros em ordem cronológica') + (o.de || o.ate ? `<p>Período: ${o.de ? fmtDate(o.de) : 'início'} a ${o.ate ? fmtDate(o.ate) : 'hoje'}.</p>` : '') + (itens.map(x => x[2]).join('') || '<p>Sem registros no período.</p>') : '')
      + (o.fotos ? sec('Fotos') + (peq ? `<p>São ${fts.length} fotos. As ${peq} mais antigas saem em tamanho menor para caber; no app estão inteiras.</p>` : '') + `<div class="mr-pfotos">${fts.map(foto).join('') || `<p>Sem fotos${o.de || o.ate ? ' no período' : ''}.</p>`}</div>${exc.length ? `<p><b>Fotos excluídas:</b> ${exc.map(x => `${esc(x.nome)}, de ${fmtDate(x.data)}, excluída em ${this.fmtHora(x.em)} por ${esc(x.autor)}. Motivo: ${esc(x.motivo)}`).join('; ')}.</p>` : ''}` : '')
      + (o.orc && tem('budgets') ? sec('Orçamentos') + `<table class="mr-pan mr-padm"><thead><tr><th>Data</th><th>Itens</th><th>Situação</th><th>Total</th></tr></thead>${DB.all('budgets').filter(b => b.pacienteId === id).sort((a, b) => (a.data || '').localeCompare(b.data || '')).map(b => `<tr><td>${fmtDate(b.data)}</td><td>${esc((b.itens || []).map(i => [i.nome, i.dente].filter(Boolean).join(' ')).join('; ') || '—')}</td><td>${esc(b.anulado ? 'Anulado' : b.status || '')}</td><td>${brl(Orc.total(b))}</td></tr>`).join('')}</table>` : '')
      + (o.pac && tem('packages') ? sec('Pacotes contratados') + `<table class="mr-pan mr-padm"><thead><tr><th>Data</th><th>Pacote</th><th>Sessões feitas</th><th>Valor</th></tr></thead>${Pacotes.de(id).reverse().map(k => `<tr><td>${fmtDate(k.data)}</td><td>${esc(Pacotes.nome(k))} · ${esc(Pacotes.st(k)[0] === 'vencendo' ? 'Vence em ' + fmtDate(k.validade) : Pacotes.st(k)[1])}</td><td>${(k.consumos || []).length} de ${esc(k.sessoes)}</td><td>${brl(num(k.valor))}</td></tr>`).join('')}</table>` : '')
      + `<div class="mr-pfim"><p class="mr-pobs">Prontuário impresso em ${this.fmtHora(new Date().toISOString())}. Documento sigiloso: contém informações de saúde.</p>${this.sigHTML([{ nome: this.prof(), doc: S().clinica.cro }])}${pe}</div>`;
    const anexos = o.docs && o.docsTexto ? ds.map((d, i) => `<div class="${i && (Docs.fechado(d) ? d.texto || '' : Docs.compor(d)).length < 1100 ? 'mr-pfim mr-anexo' : 'mr-quebrapag'}">${d.clinicaEm && JSON.stringify(d.clinicaEm) !== JSON.stringify(this.clinicaEm()) ? docHeader(this.clinica(d)) : ''}${Docs.corpoImpresso(d, `Anexo ${i + 1}${Docs.fechado(d) || Docs.exige(d) ? '' : ' · rascunho, nunca emitido'}`)}</div>`).join('') : '';
    const tmp = document.createElement('div'); tmp.innerHTML = this.folha(`Prontuário do paciente: cópia ${fora.length ? 'parcial' : 'integral'}`, pe => corpo(pe) + anexos, null, `${p.nome} · Prontuário · impresso em ${fmtDate(todayISO())}`);
    await Face.fotos(tmp); this.sair(tmp.innerHTML);
  },
};

/* ---------- Mapa facial e periograma: aberto no dia, depois só leitura ----------
   Campos opcionais: trancado, trancadoEm, trancadoPor, historico[{ em, autor, acao, motivo, campos[], antes{} }], anulado{}, criadoEm, criadoPor.
   Registro de versão antiga, sem esses campos, vale como trancado quando a data já passou. */
const Tranca = {
  // o que foi lançado depois do atendimento fica aberto até o fim do dia em que foi lançado
  dia: s => !s ? '' : s.length > 10 ? iso(new Date(s)) : s,
  ate: x => { const c = Tranca.dia(x.criadoEm); return c > x.data ? c : x.data; },
  // quem registrou e quando. Sem "sempre", só quando não foi no dia do atendimento
  registro: (x, sempre) => { const c = x.criadoEm; return c && (sempre || Tranca.dia(c) !== x.data) ? `Registrado em ${c.length > 10 ? Pront.fmtHora(c) : fmtDate(c)}${x.criadoPor ? ' por ' + x.criadoPor : ''}` : ''; },
  sim(x) { return !!x && !!(x.trancado || x.anulado || this.ate(x) < todayISO()); },
  marca(x) { if (!x.trancado) Object.assign(x, { trancado: true, trancadoEm: new Date().toISOString(), trancadoPor: Pront.autor() }); return x; },
  pill: x => x.anulado ? '<span class="pill err">Anulado</span>' : Tranca.sim(x) ? `<span class="pill ok">${icon('lock', 13)} Trancado</span>` : '<span class="pill warn">Aberto hoje</span>',
  aviso(x) {
    if (x.anulado) return `<div class="mr-adendo err"><b>Anulado em ${Pront.fmtHora(x.anulado.em)}</b> por ${esc(x.anulado.autor)}. Motivo: ${esc(x.anulado.motivo)}</div>`;
    return this.sim(x) ? `<div class="small muted">${x.trancadoEm ? `Trancado em ${Pront.fmtHora(x.trancadoEm)}${x.trancadoPor ? ' por ' + esc(x.trancadoPor) : ''}.` : 'Trancado depois do dia do atendimento.'} Para mudar algo, use “Corrigir registro”.</div>` : '';
  },
  // pede o motivo da correção; volta '' se desistir
  motivo(dica = '') { return new Promise(res => { let v = ''; UI.modal({ title: 'Corrigir registro', size: 'sm', onClose: () => res(v), body: `<p class="small mt0">${dica || 'A versão de agora fica guardada no histórico, com a data, o motivo e quem corrigiu.'}</p><div class="form">${F.textarea('Motivo da correção (obrigatório)', 'motivo', '', { rows: 3, ph: 'Ex.: lote digitado errado' })}<div class="small muted">Quem corrige: <b>${esc(Pront.autor())}</b></div></div>`, actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Continuar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.motivo) { UI.toast('Escreva o motivo', 'err'); return false; } v = f.motivo; } }] }); }); },
  // impressão: anulação e correções
  // det(h, i): detalhe a mais de cada correção, como os pontos do mapa
  carimbo: (x, det) => (x.anulado ? `<p class="mr-panul"><b>REGISTRO ANULADO</b> em ${Pront.fmtHora(x.anulado.em)} por ${esc(x.anulado.autor)}. Motivo: ${esc(x.anulado.motivo)}</p>` : '') + (x.historico || []).filter(h => h.motivo).map((h, i) => `<p class="mr-pad"><b>Corrigido em ${Pront.fmtHora(h.em)} por ${esc(h.autor)}.</b> Motivo: ${esc(h.motivo)}${/[.!?]$/.test(h.motivo) ? '' : '.'}${(h.campos || []).length ? ' ' + h.campos.slice(0, 40).map(c => `${esc(c.campo)}: antes “${esc(c.de || 'vazio')}”, depois “${esc(c.para || 'vazio')}”`).join('; ') + (h.campos.length > 40 ? `; e mais ${h.campos.length - 40} mudanças` : '') + '.' : ''}</p>${det?.(h, i) || ''}`).join(''),
};

PT.evolucao = p => {
  setTimeout(() => Pront.conferirFicha(p.id));
  const rs = Pront.doPaciente(p.id), falta = rs.filter(r => !Pront.trancado(r) && !r.anulado).length;
  if (Pront._pid !== p.id) { Pront._pid = p.id; Pront.busca = ''; Pront.filtro = 'todos'; }
  return `<div class="toolbar"><div class="mr-busca">${icon('search', 18)}<input type="search" placeholder="Buscar no prontuário" value="${esc(Pront.busca)}" oninput="Pront.busca=this.value;Pront.redraw('${p.id}')"></div>
    <select class="mr-filtro" aria-label="Filtro" onchange="Pront.filtro=this.value;Pront.redraw('${p.id}')">${[['todos', `Todos (${rs.length})`], ['assinar', `Falta assinar (${falta})`], ['inter', 'Com intercorrência'], ['adendo', 'Com adendo']].map(([v, l]) => `<option value="${v}" ${Pront.filtro === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <button class="btn" onclick="App.printFicha('${p.id}')">${icon('print', 18)} Imprimir</button>${Pacs.em(p) ? `<button class="btn primary" onclick="App.editRecord('${p.id}')">${icon('plus', 18)} Nova evolução</button>` : ''}</div>
  ${Rasc.ler('evolucao', p.id) ? `<div class="alert info mr-aviso" data-rasc-ev>${icon('history')}<div class="grow"><b>Há uma evolução que não foi salva.</b></div><button class="btn sm" onclick="App.editRecord('${p.id}')">Continuar</button></div>` : ''}${Docs.avisoFaltantes(p)}<div id="mrLista">${Pront.lista(p)}</div>`;
};

App.editRecord = (pid, id, motivo = '') => {
  if (!Perfil.pode('prontuario')) return void Perfil.barra();
  const orig = id ? DB.get('records', id) : null; if (id && !orig) return;
  if (orig && (Pront.trancado(orig) || orig.anulado || !motivo && Pront.fechado(orig))) return Pront.ver(orig);
  const chave = id || pid, guardado = Rasc.ler('evolucao', chave);
  const hojeAg = DB.all('appointments').filter(a => a.pacienteId === pid && a.data === todayISO() && !a.bloqueio && !['Cancelado', 'Faltou'].includes(a.status)).sort((a, b) => a.hora.localeCompare(b.hora)).find(a => !DB.all('records').some(r => r.agendamentoId === a.id));
  const { _novos, _mod, _inter, _interTxt, _base, _mapa, _mapaBx, _tira, _motivo, ...gr } = guardado || {};
  const r = id ? { ...clone(orig), ...gr } : guardado ? { ...gr, pacienteId: pid } : { pacienteId: pid, data: todayISO(), procedimentos: hojeAg?.procedimentos ? [...hojeAg.procedimentos] : [], profissional: Pront.prof(), produtos: [], ...(hojeAg ? { agendamentoId: hojeAg.id } : {}) };
  if (!r.procedimentos && r.procedimentoId) r.procedimentos = [r.procedimentoId];
  const inter = _inter === 'sim' ? _interTxt || ' ' : r.intercorrencias || '', semInter = /^sem intercorr[^.]*\.?$/i.test(inter); let salvo = false, salvando = false, dec = false, modelo = null, preMod = {};
  const m = UI.modal({ title: `${motivo ? 'Corrigir evolução' : id ? 'Editar evolução' : 'Nova evolução'} · ${esc(pac(pid)?.nome)}`, size: 'lg',
    body: `${alergiaAlerta(pac(pid))}${motivo ? `<div class="alert info">${icon('history')}<div>O registro de antes fica guardado no histórico. Motivo da correção: <b>${esc(motivo)}</b></div></div>` : ''}${guardado ? Pront.avisoRasc(`Recuperamos o que você havia começado a escrever.${id && _base && _base !== (orig.atualizadoEm || '') ? ' <b>O registro mudou depois disso:</b> confira tudo antes de salvar.' : ''}`) : ''}<div class="form">${F.input('Data', 'data', r.data, { type: 'date', col: 'c4' })}${F.input('Atendimento feito por', 'profissional', r.profissional, { col: 'c8' })}
      <div class="fld"><span>Procedimentos</span><div class="mr-escolhidos" data-esc></div><input type="search" data-skip data-fp placeholder="${(r.procedimentos || []).length ? 'Buscar para acrescentar outro...' : 'Buscar procedimento...'}" onfocus="this.nextElementSibling.hidden=false"><div data-procs ${(r.procedimentos || []).length ? 'hidden' : ''}>${procCheckList('procedimentos', r.procedimentos || [])}</div></div>
      <div class="fld"><span>Dentes ou região</span><div class="mr-junto"><input name="regiao" value="${esc(r.regiao || '')}" placeholder="Ex.: 16, 26 ou glabela"><button type="button" class="btn" data-abre-reg>${icon('tooth', 18)} Escolher</button></div><div data-reg-box hidden></div></div>
      <div class="fld"><span>Modelo de texto</span><div class="mr-mods" data-mods></div><div data-mod-box></div></div>
      ${F.textarea('Descrição do que foi feito', 'descricao', r.descricao, { rows: 6, ph: 'Escreva livremente ou use um modelo acima.' })}
      <div class="fld"><span>Produtos utilizados, com lote (baixa automática do estoque)</span><div data-tem></div><div data-mapa></div><div id="prodRows"></div><button type="button" class="btn" style="align-self:flex-start" data-add-prod>${icon('plus', 16)} Adicionar produto</button></div>
      ${F.input('Anestésico', 'anestesia', r.anestesia, { ph: 'Produto, técnica e quantidade usados. Deixe vazio se não usou.' })}
      <div class="fld"><span>Intercorrências</span><div class="mr-ops"><label class="chip"><input type="radio" name="_inter" data-skip value="nao" ${semInter ? 'checked' : ''}>Não houve</label><label class="chip"><input type="radio" name="_inter" data-skip value="sim" ${inter && !semInter ? 'checked' : ''}>Houve</label></div><textarea data-skip data-inter rows="2" placeholder="O que aconteceu, conduta adotada e como o paciente ficou" ${inter && !semInter ? '' : 'hidden'}>${esc(semInter ? '' : inter.trim())}</textarea></div>
      ${F.textarea('Orientações dadas ao paciente', 'orientacoes', r.orientacoes, { rows: 2 })}
    </div>${id ? Pront.historicoHTML(orig) : ''}`, guarda: true,
    onClose: () => { if (!salvo && guardar()) { UI.toast('Rascunho guardado neste aparelho. Abra de novo para continuar.'); refresh(); } },
    left: id && !motivo ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { const saiu = Stock.usadoEm(id).map(x => `${DB.get('products', x.produtoId)?.nome || 'Produto'} (${numBR(x.qtd)}${x.lote ? ', lote ' + x.lote : ''})`).join('; '), rx = await Pront.excluirCom('Excluir este registro, que ainda não foi assinado?', saiu); if (rx) { const at = DB.get('records', id); if (at && Pront.fechado(at)) { UI.toast('Este registro já fechou ou foi assinado em outro aparelho. Em vez de excluir, use “Anular”.', 'err'); return false; } if (rx.devolve) Stock.devolver(id, 'Estorno de evolução excluída'); Pront.semRegistro(id, 'evolução excluída'); salvo = true; Rasc.apagar('evolucao', id); DB.del('records', id); refresh(); } else return false; } }] : [],
    actions: [{ label: motivo ? 'Salvar correção' : 'Salvar', onClick: async mm => { const s = await save(mm); if (!s) return false; if (!id) Pront.cobrar(s); } }, { label: 'Salvar e assinar', icon: 'pen', cls: 'primary', onClick: async mm => { const s = await save(mm); if (!s) return false; setTimeout(() => Pront.assinar(s.id, id ? null : () => Pront.cobrar(s))); } }] });
  const sel = () => $$('[name="procedimentos[]"]:checked', m).map(i => i.value), ta = $('[name=descricao]', m), reg = $('[name=regiao]', m);
  // procedimentos já marcados, à vista, sem procurar na lista
  const escolhidos = () => { $('[data-esc]', m).innerHTML = sel().map(x => `<button type="button" class="chip mr-chip on" data-tira="${esc(x)}" aria-label="Tirar ${esc(proc(x)?.nome || '')}">${esc(proc(x)?.nome || 'Procedimento')} ${icon('x', 14)}</button>`).join(''); };
  // mapa facial do dia: entra na evolução sem dar baixa de novo. Vem marcado quando o procedimento ou o modelo é de aplicação
  const mapa = () => {
    const dt = $('[name=data]', m).value, fs = motivo ? [] : Pront.mapasDoDia(pid, dt, id), cx = $('[data-mapa]', m); mapaF = fs.length ? { pontos: fs.flatMap(cePts), diluicao: [...new Set(fs.map(f => f.diluicao).filter(Boolean))].join('; ') } : null;
    mapas = fs.filter(f => !(r.produtos || []).some(x => x.doMapa === f.id)).map(f => ({ f, l: Pront.mapaProds(f) })).filter(x => x.l.length).map(x => ({ ...x, falta: Pront.mapaFalta(x.f, x.l) }));
    const sug = Pront.sugeridos(sel()).some(x => Pront.ESTET.test(x.id)) || Pront.ESTET.test(modelo?.id || '');
    cx.innerHTML = mapas.map(({ f, l, falta }, i) => { const on = (typeof mapaOn === 'boolean' ? mapaOn : mapaOn?.[f.id]) ?? sug, tem = l.filter(x => x.produtoId && !falta.some(y => y.produtoId === x.produtoId)), semE = l.filter(x => !x.produtoId);
      return `<div class="mr-mapa" data-mapa-id="${esc(f.id)}"><label class="chk mr-ato"><input type="checkbox" data-skip data-usa-mapa="${esc(f.id)}" ${on ? 'checked' : ''}><span><b>Incluir o que está no ${mapas.length > 1 ? `${i + 1}º mapa facial` : 'mapa facial'} deste dia:</b> ${esc(Pront.produtosTxt({ produtos: l }))}.${tem.length ? ` ${falta.length ? `<b>${esc([...new Set(tem.map(x => x.nome))].join(', '))}</b> já saiu do estoque.` : 'O estoque não baixa de novo.'}` : ''}${semE.length ? ` ${esc([...new Set(semE.map(x => x.nome))].join(', '))} não está no cadastro do estoque.` : ''}</span></label>
      ${falta.length ? `<div class="mr-mapa-bx" data-falta ${on ? '' : 'hidden'}><b>Ainda não saiu do estoque.</b> Baixar agora?${falta.map(x => { const k = [f.id, x.produtoId, x.lote].join('|'); return `<div><span class="grow">${esc(x.nome)}<small>${x.lote ? 'lote ' + esc(x.lote) : 'sem lote no mapa: sai do que vence primeiro'}</small></span><input inputmode="decimal" data-skip data-mbx="${esc(k)}" value="${esc(mapaBx[k] || '')}" placeholder="0" aria-label="Quantidade a baixar de ${esc(x.nome)}"><span>${esc(x.unidade || 'unidade')}</span>${x.sug > 0 ? `<button type="button" class="btn sm" data-mbx-usa="${numBR(x.sug)}">Usar ${numBR(x.sug)}</button>` : ''}</div>`; }).join('')}<small class="muted">Em branco, nada sai do estoque.</small></div>` : ''}</div>`; }).join('');
  };
  // produto que já está no registro: dá para tirar (volta ao estoque ao salvar) e pôr o certo no lugar. O do mapa facial se corrige no mapa
  const tira = new Set(_tira || []), jp = x => JSON.stringify(x), tem = () => { $('[data-tem]', m).innerHTML = !id ? '' : (r.produtos || []).map((x, i) => { const fora = tira.has(jp(x)), mp = x.doMapa && DB.get('facemaps', x.doMapa), preso = mp && !mp.anulado; return `<div class="mr-tem ${fora ? 'fora' : ''}"><span>${esc(Pront.produtosTxt({ produtos: [x] }))}${preso ? '<small>Veio do mapa facial. Para mudar, corrija o mapa.</small>' : fora ? '<small>Sai deste registro e volta ao estoque quando você salvar.</small>' : ''}</span>${preso ? '' : `<button type="button" class="btn sm" data-tira-prod="${i}">${fora ? 'Manter' : 'Tirar'}</button>`}</div>`; }).join(''); }; tem();
  let mapaF = null, mapas = [], mapaOn = _mapa ?? null; const mapaBx = { ...(_mapaBx || {}) };
  // sem agendamento: os procedimentos mais usados vêm no alto da lista
  const cl = $('[data-procs] .checklist', m); if (!id && !(r.procedimentos || []).length && cl) { const us = AgProc.usados().map(x => $$('input', cl).find(i => i.value === x)?.closest('.chk')).filter(Boolean).slice(0, 6); if (us.length) { const g = document.createElement('div'); g.className = 'grp'; g.textContent = 'Mais usados'; cl.prepend(g, ...us); } }
  const filtraP = v => { const q = norm(v); $$('[data-procs] .chk', m).forEach(l => l.style.display = !q || norm(l.textContent).includes(q) ? '' : 'none'); $$('[data-procs] .grp', m).forEach(g => g.style.display = q ? 'none' : ''); };
  const mods = () => { escolhidos(); mapa(); const s = Pront.sugeridos(sel()), l = s.length ? s : []; $('[data-mods]', m).innerHTML = l.map(x => `<button type="button" class="chip mr-chip" data-mod="${esc(x.id)}">${icon('prontVarinha', 15)} ${esc(x.nome)}</button>`).join('') + `<select data-skip data-todos aria-label="Todos os modelos"><option value="">${l.length ? 'Outros modelos...' : 'Escolher modelo...'}</option>${Pront.modelos().map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}<option value="_gerir">Editar modelos...</option></select>`; };
  const usar = (mid, val) => {
    modelo = Pront.modelos().find(x => x.id === mid); if (!modelo) return; mapa(); const cs = Pront.campos(modelo.texto + '\n' + (modelo.orient || '')), box = $('[data-mod-box]', m);
    if (!cs.length) return inserir({});
    const pre = {}; cs.forEach(c => { if (/^(Dentes?( e faces)?|Região|Regiões|Dentes ou região|Área tratada)$/.test(c.nome) && reg.value) pre[c.nome] = reg.value; const v = mapaF && Pront.ESTET.test(mid) && Pront.mapaCampo({ ...mapaF, pontos: Face.pontosDe(mapaF.pontos, mid.slice(3)) }, c.nome); if (v) pre[c.nome] = v; }); preMod = pre;
    box.innerHTML = `<div class="mr-mod"><b>${esc(modelo.nome)}</b><div class="form">${Pront.camposHTML(cs, val || pre)}</div><div class="btns"><button type="button" class="btn primary" data-inserir>${icon('check', 18)} Colocar na descrição</button><button type="button" class="btn ghost" data-fecha-mod>Cancelar</button></div></div>`;
  };
  const inserir = val => { const t = Pront.preencher(modelo.texto, val); ta.value = ta.value.trim() ? ta.value.trim() + '\n\n' + t : t; ta.rows = Math.min(14, Math.max(6, t.split('\n').length + 3)); const o = $('[name=orientacoes]', m); if (modelo.orient && !o.value.trim()) o.value = Pront.preencher(modelo.orient, val); $('[data-mod-box]', m).innerHTML = ''; ta.scrollIntoView({ block: 'center' }); };
  const marcaReg = () => { const l = reg.value.split(',').map(x => x.trim()); $$('[data-reg]', m).forEach(b => b.classList.toggle('on', l.includes(b.dataset.reg))); };
  mods(); (_novos || (!id && r.produtos) || []).forEach(x => App.addProdRow(m, x)); if (_mod) usar(_mod.id, _mod.val);
  // rascunho: tudo o que está na janela, inclusive o modelo ainda não colocado na descrição
  const estado = () => { const box = $('[data-mod-box] .mr-mod', m); return { ...(id ? {} : r), ...colher(m), produtos: [], _inter: $('[name=_inter]:checked', m)?.value || '', _interTxt: $('[data-inter]', m).value, _novos: $$('#prodRows .item-row', m).map(l => ({ produtoId: $('select', l).value, lote: $('[name=pr_lote]', l).value, qtd: $('[name=pr_qtd]', l).value })), _mod: box ? { id: modelo.id, val: Pront.lerCampos(box) } : null, _mapa: mapaOn, _mapaBx: { ...mapaBx }, _tira: [...tira], _motivo: motivo || '', _base: guardado ? _base : orig?.atualizadoEm || '' }; };
  const ini = JSON.stringify(estado());
  function guardar() { if (salvo) return false; const e = estado(), mudou = JSON.stringify(e) !== ini; if (id) delete e.produtos; if (mudou || guardado) Rasc.guardar('evolucao', chave, e); else Rasc.apagar('evolucao', chave); return mudou || !!guardado; }
  Pront.autoRasc(m, guardar);
  const zero = $('[data-zero]', m); if (zero) zero.onclick = async () => { if (!(await UI.confirm(id ? 'Apagar o rascunho e voltar ao registro como está salvo?' : 'Apagar o rascunho e começar do zero?', { danger: true, ok: 'Começar do zero' }))) return; salvo = true; Rasc.apagar('evolucao', chave); UI.close(m); App.editRecord(pid, id); };
  m.addEventListener('change', e => {
    if (e.target.name === 'procedimentos[]') { mods(); const fp = $('[data-fp]', m); if (fp.value) { fp.value = ''; filtraP(''); fp.blur(); $('[data-procs]', m).hidden = true; fp.placeholder = 'Buscar para acrescentar outro...'; } } // escolhido pela busca: limpa e recolhe
    if (e.target.name === 'data') mapa();
    if (e.target.matches('[data-usa-mapa]')) { mapaOn = Object.fromEntries($$('[data-usa-mapa]', m).map(i => [i.dataset.usaMapa, i.checked])); const bx = $('[data-falta]', e.target.closest('.mr-mapa')); if (bx) bx.hidden = !e.target.checked; }
    if (e.target.matches('[data-todos]')) { const v = e.target.value; e.target.value = ''; if (v === '_gerir') Pront.gerirModelos(mods); else if (v) usar(v); }
    if (e.target.name === '_inter') { const t = $('[data-inter]', m); t.hidden = e.target.value !== 'sim'; if (!t.hidden) t.focus(); }
  });
  m.addEventListener('input', e => { if (e.target.dataset.mbx) mapaBx[e.target.dataset.mbx] = e.target.value; if (e.target.matches('[data-fp]')) { $('[data-procs]', m).hidden = false; filtraP(e.target.value); } if (e.target === reg) marcaReg(); });
  m.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const box = $('[data-reg-box]', m);
    if (b.dataset.tira) { const c = $$('[name="procedimentos[]"]', m).find(i => i.value === b.dataset.tira); if (c) { c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); } }
    else if (b.dataset.tiraProd) { const k = jp(r.produtos[+b.dataset.tiraProd]); tira.has(k) ? tira.delete(k) : tira.add(k); tem(); }
    else if (b.dataset.mod) usar(b.dataset.mod);
    else if ('inserir' in b.dataset) inserir(Pront.lerCampos($('[data-mod-box]', m)));
    else if ('fechaMod' in b.dataset) $('[data-mod-box]', m).innerHTML = '';
    else if (b.dataset.mbxUsa) { const i = $('[data-mbx]', b.parentNode); i.value = b.dataset.mbxUsa; mapaBx[i.dataset.mbx] = i.value; }
    else if ('addProd' in b.dataset) App.addProdRow(m);
    else if ('abreReg' in b.dataset) { box.hidden = !box.hidden; if (!box.innerHTML) box.innerHTML = Pront.seletorHTML(dec); marcaReg(); }
    else if ('dec' in b.dataset) { dec = !dec; box.innerHTML = Pront.seletorHTML(dec); marcaReg(); }
    else if (b.dataset.reg) { const l = reg.value.split(',').map(x => x.trim()).filter(Boolean), i = l.indexOf(b.dataset.reg); if (i >= 0) l.splice(i, 1); else l.push(b.dataset.reg); reg.value = l.join(', '); marcaReg(); }
  });
  function colher(mm) { const f = F.read(mm), x = $('[name=_inter]:checked', mm)?.value; f.intercorrencias = x === 'nao' ? 'Sem intercorrências.' : x === 'sim' ? $('[data-inter]', mm).value.trim() : ''; return f; }
  async function save(mm) {
    if (salvando) return null; salvando = true; try { return await gravar(mm); } finally { salvando = false; }
  }
  async function gravar(mm) {
    // modelo aberto e preenchido, sem tocar em "Colocar na descrição": entra sozinho
    const box = $('[data-mod-box] .mr-mod', mm); if (box) { const v = Pront.lerCampos(box); if (Object.entries(v).some(([k, x]) => String(x).trim() && (x !== preMod[k] || !ta.value.trim()))) { inserir(v); preMod = {}; } }
    const f = colher(mm); if (!f.descricao && !(f.procedimentos || []).length) { UI.toast('Descreva a evolução ou escolha o procedimento', 'err'); return null; }
    if (!f.data) { UI.toast('Informe a data', 'err'); return null; }
    if (f.data > todayISO()) { UI.toast('A data da evolução não pode ser depois de hoje', 'err'); $('[name=data]', mm).focus(); return null; }
    if (!(await App.prodConfere(mm))) return null;
    if ($('[name=_inter]:checked', mm)?.value === 'sim' && !f.intercorrencias) { UI.toast('Descreva a intercorrência', 'err'); return null; }
    if (!f.descricao && !(await UI.confirm('A descrição está vazia: o prontuário vai guardar só o procedimento e a data.', { title: 'Salvar sem descrição?', ok: 'Salvar sem descrição', cancel: 'Voltar e escrever' }))) return null;
    const dr = Pront.dentesRuins(pac(pid), f.regiao); if (dr.nao.length || dr.fora.length) { if (!(await UI.confirm([dr.nao.length && `Não existe dente com o número <b>${esc(dr.nao.join(', '))}</b>.`, dr.fora.length && `No odontograma, <b>${esc(dr.fora.join(', '))}</b> ${dr.fora.length > 1 ? 'estão marcados' : 'está marcado'} como ausente.`].filter(Boolean).join(' ') + ' Salvar assim mesmo?', { title: 'Confira o dente', ok: 'Salvar assim mesmo', cancel: 'Voltar e corrigir' }))) { reg.focus(); return null; } }
    const novos = App.readProdRows(mm), usa = mapas.filter(x => $$('[data-usa-mapa]', mm).some(i => i.checked && i.dataset.usaMapa === x.f.id)), doMapa = usa.flatMap(x => x.l), bxM = usa.flatMap(x => x.falta.map(y => ({ ...y, mapa: x.f.id, qtd: num(mapaBx[[x.f.id, y.produtoId, y.lote].join('|')]) }))).filter(x => x.qtd > 0);
    // o mesmo produto já saiu hoje para este paciente, por mapa, evolução ou finalização, ou vai sair agora pelos dois lados
    const volta = [...tira].map(k => JSON.parse(k)), refs = [id, orig?.agendamentoId].filter(Boolean), saiuDe = x => { if (!x.doMapa) return Stock.saidasDe(refs, x); const t = Stock.usadoEm(x.doMapa).filter(y => y.produtoId === x.produtoId), s = t.filter(y => x.lote && agNl(y.lote) === agNl(x.lote)); return s.length ? s : t; }, voltaM = new Set(volta.flatMap(saiuDe).map(x => x.id)); // de mapa excluído ou anulado: a saída está no código dele
    const ja = Pront.saiuNoDia(pid, f.data).filter(x => !voltaM.has(x.id)), rep = ja.filter(x => [...novos, ...bxM].some(y => y.produtoId === x.produtoId)), dois = novos.filter(x => bxM.some(y => y.produtoId === x.produtoId));
    if ((rep.length || dois.length) && !(await UI.confirm(`${rep.length ? `<b>${esc(Pront.saiuTxt(rep))}</b> já saiu do estoque para este paciente neste dia.` : ''}${dois.length ? ` <b>${esc(dois.map(x => x.nome).join(', '))}</b> está para baixar duas vezes: pelo mapa e em “Produtos utilizados”.` : ''} Dar baixa outra vez?`, { title: 'Produto já baixado', ok: 'Dar baixa outra vez', cancel: 'Voltar e tirar', danger: true }))) return null;
    if (!(await Stock.confirmar([...novos, ...bxM], f.data))) return null; const atual = id ? DB.get('records', id) : null;
    if (atual && (Pront.trancado(atual) || atual.anulado)) { guardar(); salvo = true; UI.close(m); refresh(); Pront.ver(atual); return null; } // assinado em outro aparelho: o texto vai para um adendo
    if (atual && !motivo && Pront.fechado(atual)) { motivo = await Tranca.motivo('O dia em que esta evolução foi registrada terminou. Escreva o motivo para salvar como correção.'); if (!motivo) return null; }
    const base = atual ? clone(atual) : null, obj = { ...(base || r), ...f, procedimentos: f.procedimentos || [], procedimentoId: (f.procedimentos || [])[0] || '' };
    obj.procNomes = procNames(obj.procedimentos) || obj.procNomes || ''; const fica = clone(base?.produtos || []), sai = []; volta.forEach(x => { const i = fica.findIndex(y => jp(y) === jp(x)); if (i >= 0) sai.push(fica.splice(i, 1)[0]); }); const idsM = new Set(doMapa.map(x => x.produtoId).filter(Boolean)), dobro = fica.filter(x => !x.doMapa && idsM.has(x.produtoId)); // o mesmo produto, que estava solto, agora vem do mapa: uma linha só
    obj.produtos = [...fica.filter(x => !dobro.includes(x)), ...doMapa, ...novos];
    if (!base) Object.assign(obj, { criadoEm: obj.criadoEm || new Date().toISOString(), criadoPor: obj.criadoPor || Pront.autor() });
    else { const ch = Pront.difere(atual, obj); if (ch.length) { obj.historico = clone(obj.historico || []); if (motivo) { Pront.log(obj, 'Registro corrigido', ch, { motivo }); obj.fechadoEm = obj.fechadoEm || new Date().toISOString(); } else Pront.log(obj, 'Texto alterado', ch); } }
    const saved = DB.put('records', obj); salvo = true; Rasc.apagar('evolucao', chave);
    const semMov = sai.filter(x => { const l = saiuDe(x); Stock.devolver('', 'Estorno de produto tirado da evolução', l); const mp = x.doMapa && DB.get('facemaps', x.doMapa); if (mp) DB.put('facemaps', { ...mp, baixas: (mp.baixas || []).flatMap(b => { if (b.produtoId !== x.produtoId) return [b]; const lt = new Set(l.map(y => agNl(y.lote))), fica = (b.partes || [{ lote: b.lote, qtd: b.qtd }]).filter(y => !lt.has(agNl(y.lote))); return fica.length ? [{ ...b, qtd: +sum(fica, 'qtd').toFixed(3), lote: fica.map(y => y.lote).filter(Boolean).join(', '), ...(b.partes ? { partes: fica } : {}) }] : []; }) }); return !l.length; });
    novos.forEach(pr => Stock.saida(pr.produtoId, { qtd: pr.qtd, lote: pr.lote, pacienteId: pid, motivo: 'Uso em procedimento', ref: saved.id, data: obj.data }));
    usa.forEach(x => Face.baixarMapa(x.f.id, bxM.filter(b => b.mapa === x.f.id))); if (dobro.length) setTimeout(() => usa.reduce((q, x) => q.then(() => Face.conciliar(x.f.id)), Promise.resolve()), 350);
    UI.toast(semMov.length ? `Salvo, mas não achei a saída de ${semMov.map(x => x.nome).join(', ')} no estoque: confira o saldo` : motivo ? 'Correção salva' : 'Evolução salva', semMov.length ? 'err' : 'ok'); refresh(); return saved;
  }
};
App.printFicha = id => {
  if (!Perfil.pode('prontuario')) return void Perfil.barra();
  const n = c => DB.all(c).filter(x => x.pacienteId === id).length;
  UI.modal({ title: 'Imprimir prontuário', body: `<p class="muted small" style="margin-top:0">Para entregar ao paciente, que tem direito à cópia integral e gratuita, marque tudo. O que ficar de fora sai avisado no papel. Na janela de impressão você pode salvar em PDF.</p><button type="button" class="btn mb" onclick="$$('.form input[type=checkbox]',this.closest('.modal')).forEach(c=>c.checked=true)">${icon('check', 18)} Marcar tudo: cópia integral</button><div class="form">${[['ident', 'Identificação do paciente', 1], ['anam', 'Anamnese', 1], ['odo', 'Odontograma', 1], ['evol', `Evoluções (${n('records')})`, 1], ['mapas', `Mapas faciais (${n('facemaps')})`, 1], ['sess', `Sessões de pacotes (${sum(Pacotes.de(id).map(k => (k.consumos || []).length))})`, 1], ['perio', `Periogramas (${n('perio')})`, 1], ['plano', `Planos de tratamento (${n('plans')})`, 1], ['docs', `Lista de documentos (${n('documents')})`, 1], ['docsTexto', 'Texto completo dos documentos, em anexo', 0], ['fotos', 'Fotos', 0], ['orc', `Orçamentos (${n('budgets')})`, 0], ['pac', `Pacotes contratados, com valores (${n('packages')})`, 0]].map(([k, l, v]) => F.check(l, k, v)).join('')}${F.input('De', 'de', '', { type: 'date', col: 'c6' })}${F.input('Até', 'ate', '', { type: 'date', col: 'c6' })}</div>`,
    actions: [{ label: 'Imprimir / PDF', icon: 'print', cls: 'primary', onClick: m => { const f = F.read(m); if (f.docsTexto) f.docs = true; Pront.imprimirTudo(id, f); } }] });
};
