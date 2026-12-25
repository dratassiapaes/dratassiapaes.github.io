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
  { id: 'ev_toxina', nome: 'Toxina botulínica', chaves: 'toxina', texto: 'Avaliação em repouso e em movimento, com fotografias. Assepsia da pele e marcação dos pontos.\nAplicação em [[Regiões e unidades por região]].\nDiluição: [[Diluição]].\nTolerância: [[Tolerância: boa | com desconforto leve | com desconforto importante]].', orient: 'Entregues orientações pós-procedimento por escrito. Orientado(a) sobre sinais de alerta e retorno.' },
  { id: 'ev_preench', nome: 'Preenchimento', chaves: 'preenchimento, rinomodela, skinbooster', texto: 'Fotografias iniciais e assepsia da pele.\nAplicação de ácido hialurônico em [[Regiões e volume por região]], com [[Instrumento: agulha | cânula | agulha e cânula]], em plano [[Plano de aplicação]].\nPerfusão da pele ao final: [[Perfusão: normal | alterada (descrever)]].\nSimetria conferida com o(a) paciente.', orient: 'Entregues orientações por escrito. Orientado(a) a entrar em contato imediato em caso de dor forte, mudança de cor da pele ou alteração da visão.' },
  { id: 'ev_bio', nome: 'Bioestimulador', chaves: 'bioestimulador', texto: 'Marcação e assepsia. Preparo do produto: [[Preparo e diluição]].\nAplicação em [[Regiões e quantidade]], com [[Instrumento: agulha | cânula]].\nPalpação ao final: [[Palpação: sem nódulos | com irregularidade (descrever)]].', orient: 'Orientada a massagem, se indicada, e o retorno para reavaliação.' },
  { id: 'ev_fios', nome: 'Fios', chaves: 'fios', texto: 'Marcação dos vetores e assepsia.\nInserção de [[Quantidade e tipo de fio]] em [[Regiões]].\nPontos de entrada: [[Aspecto dos pontos de entrada]].', orient: 'Entregues orientações por escrito sobre repouso da região e sinais de alerta.' },
  { id: 'ev_pele', nome: 'Pele (limpeza, peeling, microagulhamento)', chaves: 'limpeza de pele, peeling, microagulhamento, revitalizacao', texto: 'Condição da pele antes: [[Condição da pele]].\nRealizado: [[Etapas e parâmetros]].\nAspecto ao final: [[Aspecto ao final]].', orient: 'Orientado(a) sobre protetor solar, sol e produtos permitidos nos próximos dias.' },
  { id: 'ev_profilaxia', nome: 'Profilaxia e raspagem', chaves: 'profilaxia, raspagem, fluor', texto: 'Remoção de placa e cálculo com [[Técnica: ultrassom | instrumentos manuais | ultrassom e instrumentos manuais]] em [[Área tratada]]. Polimento realizado.\nCondição da gengiva: [[Condição da gengiva]].', orient: 'Reforçada a técnica de escovação e o uso do fio dental.' },
  { id: 'ev_restauracao', nome: 'Restauração', chaves: 'restauracao, faceta em resina', texto: 'Dente e faces: [[Dente e faces]].\nRemoção de [[O que foi removido: tecido cariado | restauração antiga | tecido cariado e restauração antiga]]. Isolamento [[Isolamento: absoluto | relativo]].\nMaterial e cor: [[Material e cor]]. Proteção do complexo dentinopulpar: [[Proteção: não foi necessária | realizada (descrever)]].\nAjuste oclusal, acabamento e polimento.', orient: 'Evitar mastigar até passar o efeito da anestesia. Avisar se a mordida ficar alta.' },
  { id: 'ev_endo', nome: 'Tratamento de canal', chaves: 'canal, endodontia', texto: 'Dente: [[Dente]]. Sessão: [[Sessão: única | primeira | intermediária | final]].\nIsolamento absoluto. Canais localizados: [[Canais localizados]].\nComprimento de trabalho e instrumentação: [[Medidas e instrumentos]].\nIrrigação e medicação: [[Irrigação e medicação]].\nObturação ou selamento: [[Obturação ou selamento]].', orient: 'Evitar mastigar com o dente até a restauração definitiva. Orientado(a) a não faltar às próximas sessões.' },
  { id: 'ev_exo', nome: 'Extração', chaves: 'extracao, exodontia, siso', texto: 'Dente: [[Dente]]. Radiografia avaliada antes do procedimento.\nTécnica: [[Técnica: sem retalho | com retalho | com retalho, osteotomia e odontossecção]].\nDente removido [[Remoção: por inteiro | com permanência de fragmento (descrever)]]. Hemostasia obtida.\nSutura: [[Sutura e fio]].', orient: 'Entregues orientações pós-operatórias por escrito. Retorno marcado para avaliação e retirada dos pontos, se houver.' },
  { id: 'ev_implante', nome: 'Implante', chaves: 'implante', texto: 'Região: [[Região]]. Exame de imagem avaliado.\nImplante (marca, modelo, medidas): [[Dados do implante]].\nTorque de inserção: [[Torque]]. Enxerto: [[Enxerto: não realizado | realizado (descrever)]].\nCicatrizador ou parafuso de cobertura: [[Cobertura]]. Sutura: [[Sutura]].', orient: 'Entregues orientações pós-operatórias por escrito. Orientado(a) a não fumar e a não usar prótese sobre a região sem autorização.' },
  { id: 'ev_clareamento', nome: 'Clareamento', chaves: 'clareamento', texto: 'Cor inicial: [[Cor inicial]]. Proteção da gengiva realizada.\nGel e tempo de uso: [[Gel e tempo]].\nCor ao final da sessão: [[Cor ao final]]. Sensibilidade: [[Sensibilidade: ausente | leve | moderada | intensa]].', orient: 'Evitar alimentos com corante forte e avisar em caso de sensibilidade intensa.' },
  { id: 'ev_protese', nome: 'Prótese, faceta ou coroa', chaves: 'coroa, lente, faceta, protese, placa', texto: 'Etapa: [[Etapa: preparo | moldagem ou escaneamento | prova | cimentação | ajuste]]. Dentes ou região: [[Dentes ou região]].\nCor escolhida: [[Cor]]. Material e cimento: [[Material e cimento]].\nAdaptação, contatos e oclusão: [[Adaptação]].\nAparência aprovada pelo(a) paciente: [[Aprovação: sim | não se aplica nesta etapa | pediu ajuste (descrever)]].', orient: 'Orientada a higiene em volta da peça e as revisões periódicas.' },
  { id: 'ev_orto', nome: 'Ortodontia', chaves: 'ortod, aparelho', texto: 'Arco e acessórios: [[Arco e acessórios]].\nAjustes realizados: [[Ajustes]].\nHigiene: [[Higiene: boa | regular | insuficiente]]. Peças soltas ou quebradas: [[Peças: nenhuma | descrever]].', orient: 'Reforçada a higiene e o uso dos elásticos ou alinhadores, se indicados.' },
  { id: 'ev_retorno', nome: 'Retorno', chaves: 'retorno, revisao', texto: 'Retorno de [[Procedimento de origem]].\nRelato do(a) paciente: [[Relato]].\nExame: [[Achados]].\nConduta: [[Conduta]].', orient: '' },
];
const PRONT_CAMPOS = { data: 'Data', regiao: 'Dente / região', procedimentos: 'Procedimentos', descricao: 'Descrição', anestesia: 'Anestésico', intercorrencias: 'Intercorrências', orientacoes: 'Orientações', profissional: 'Profissional', produtos: 'Produtos' };
const PRONT_VAZIO = '____________';
const Pront = {
  busca: '', filtro: 'todos', rascunhos: {},
  autor: () => [S().clinica.titulo, S().clinica.profissional].filter(Boolean).join(' ') || 'Profissional',
  fmtHora: iso => iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).replace(',', ' às') : '',
  modelos: () => S().prontModelos ?? PRONT_MODELOS,
  trancado: r => !!(r.trancado || r.assinatura || r.assinaturaProf),
  procs: r => (Pront.trancado(r) && r.procNomes) || procNames(r.procedimentos || [r.procedimentoId]) || r.procNomes || r.titulo || 'Evolução',
  doPaciente: pid => DB.all('records').filter(r => r.pacienteId === pid),
  ordem: (a, b) => a.data.localeCompare(b.data) || (a.criadoEm || a.atualizadoEm || '').localeCompare(b.criadoEm || b.atualizadoEm || ''),
  produtosTxt: r => (r.produtos || []).map(x => `${x.nome || 'Produto'} · lote ${x.lote || 'não informado'} · ${numBR(x.qtd)}`).join(' | '),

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
      if (/^(Lote|Validade|Volume total|Total aplicado|Quantidade|Cor|Dente$|Dias|CPF|Prazo|Início|Duração|Valor|Próximo|Torque|Sutura|Diluição|Número)/.test(c.nome)) return `<label class="fld c6"><span>${rot}</span><input ${at} value="${esc(v)}"></label>`;
      if (/^(Produto e marca|Região|Regiões tratadas|Dentes?\b|Nome|Profissional|Forma de|Documento e|Tratamento em|Tempo|Período)/.test(c.nome)) return `<label class="fld"><span>${rot}</span><input ${at} value="${esc(v)}" ${/^Produto e marca/.test(c.nome) ? 'list="mrProds"' : ''}></label>`;
      return `<label class="fld"><span>${rot}</span><textarea rows="2" ${at}>${esc(v)}</textarea></label>`;
    }).join('') + `<datalist id="mrProds">${DB.all('products').map(p => `<option value="${esc(p.nome)}">`).join('')}</datalist>`;
  },
  lerCampos(el, val = {}) { const o = { ...val }; $$('[data-campo]', el).forEach(i => { if (i.type === 'radio') { if (i.checked) o[i.dataset.campo] = i.value; } else o[i.dataset.campo] = i.value.trim(); }); return o; },

  /* Código de conferência: muda se qualquer parte do conteúdo assinado mudar */
  async sha(o) { try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(o))); return [...new Uint8Array(h)].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase().match(/.{4}/g).join('-'); } catch { return ''; } },
  conteudo: r => [r.pacienteId, r.data, r.procNomes || '', r.regiao || '', r.descricao || '', r.anestesia || '', r.intercorrencias || '', r.orientacoes || '', r.profissional || '', (r.produtos || []).map(x => [x.nome, x.lote, x.qtd])],

  /* ----- telas ----- */
  statusPill(r) {
    if (r.anulado) return '<span class="pill err">Anulado</span>';
    if (this.trancado(r)) return `<span class="pill ok">${icon('lock', 13)} Assinado</span>`;
    return '<span class="pill warn">Falta assinar</span>';
  },
  card(p, r) {
    const tr = this.trancado(r), linha = (ic, l, v) => v ? `<div class="mr-linha">${icon(ic, 15)}<div><b>${l}</b> ${esc(v)}</div></div>` : '';
    return `<div class="tl ${r.anulado ? 'mr-anulado' : ''}"><div class="card mr-ev">
      <div class="mr-ev-h" onclick="App.editRecord('${p.id}','${r.id}')"><b>${fmtDate(r.data)}</b><span class="pill p mr-quebra">${esc(this.procs(r))}</span>${r.regiao ? `<span class="pill mr-quebra">${esc(r.regiao)}</span>` : ''}<span class="mr-esp"></span>${this.statusPill(r)}</div>
      <div class="prewrap mr-txt" onclick="App.editRecord('${p.id}','${r.id}')">${esc(r.descricao)}</div>
      ${linha('box', 'Produtos:', this.produtosTxt(r))}${linha('pen', 'Anestésico:', r.anestesia)}${linha('alert', 'Intercorrências:', r.intercorrencias)}${linha('check', 'Orientações:', r.orientacoes)}
      ${r.anulado ? `<div class="mr-adendo err"><b>Registro anulado em ${this.fmtHora(r.anulado.em)}</b> por ${esc(r.anulado.autor)}. Motivo: ${esc(r.anulado.motivo)}</div>` : ''}
      ${(r.adendos || []).map(a => this.adendoHTML(a)).join('')}
      <div class="mr-ev-f"><span class="tiny muted">${esc(r.profissional || '')}</span><span class="mr-esp"></span>${r.anulado ? '' : tr ? `<button class="btn sm" onclick="Pront.adendo('${r.id}')">${icon('prontAdendo', 16)} Adendo</button>` : `<button class="btn sm" onclick="App.editRecord('${p.id}','${r.id}')">${icon('edit', 16)} Editar</button><button class="btn sm primary" onclick="Pront.assinar('${r.id}')">${icon('pen', 16)} Assinar</button>`}</div>
    </div></div>`;
  },
  adendoHTML: a => `<div class="mr-adendo"><b>Adendo em ${Pront.fmtHora(a.em)}</b> · ${esc(a.autor)}<div class="prewrap">${esc(a.texto)}</div></div>`,
  lista(p) {
    const q = norm(this.busca).split(/\s+/).filter(Boolean), f = this.filtro;
    let rs = this.doPaciente(p.id).sort((a, b) => this.ordem(b, a)); const total = rs.length;
    if (f === 'assinar') rs = rs.filter(r => !this.trancado(r) && !r.anulado);
    if (f === 'inter') rs = rs.filter(r => r.intercorrencias && !/^sem intercorr/i.test(r.intercorrencias));
    if (f === 'adendo') rs = rs.filter(r => (r.adendos || []).length);
    if (q.length) rs = rs.filter(r => { const t = norm([fmtDate(r.data), this.procs(r), r.regiao, r.descricao, r.anestesia, r.intercorrencias, r.orientacoes, r.profissional, this.produtosTxt(r), ...(r.adendos || []).map(a => a.texto)].join(' ')); return q.every(x => t.includes(x)); });
    if (!rs.length) return `<div class="card">${empty(total ? 'Nenhum registro encontrado com esse filtro.' : 'Nenhuma evolução registrada. Toque em “Nova evolução” para começar.', total ? 'search' : 'history')}</div>`;
    let ano = ''; return `<div class="timeline">${rs.map(r => { const a = r.data.slice(0, 4); const h = a !== ano ? `<div class="mr-ano">${a}</div>` : ''; ano = a; return h + this.card(p, r); }).join('')}</div>`;
  },
  redraw: debounce(pid => { const el = $('#mrLista'), p = pac(pid); if (el && p) el.innerHTML = Pront.lista(p); }, 150),

  /* ----- assinatura e tranca ----- */
  assinar(id) {
    const r = DB.get('records', id), p = pac(r.pacienteId), c = S().clinica, sig = { pac: r.assinatura || '', prof: r.assinaturaProf || c.assinatura || '' };
    const resp = Docs.menor(p) ? (p.responsavel || 'Responsável') : p.nome; let feito = false;
    const bloco = (k, titulo, nome) => `<div class="mr-sigbox"><div><b>${titulo}</b><div class="small muted">${esc(nome)}</div></div>${sig[k] ? `<img src="${sig[k]}" alt="Assinatura">` : '<span class="muted small">Ainda não assinou</span>'}<button type="button" class="btn" data-sig="${k}">${icon('pen', 18)} ${sig[k] ? 'Refazer' : 'Assinar'}</button></div>`;
    const html = () => bloco('pac', resp === p.nome ? 'Paciente' : 'Responsável', resp) + bloco('prof', 'Profissional', this.autor());
    const vazios = (r.descricao || '').includes('____');
    const m = UI.modal({ title: 'Assinar e trancar', size: 'lg', body: `<div class="mr-resumo"><b>${fmtDate(r.data)} · ${esc(this.procs(r))}</b><div class="prewrap small">${esc(r.descricao)}</div>${r.orientacoes ? `<div class="small mt"><b>Orientações:</b> ${esc(r.orientacoes)}</div>` : ''}</div>
      ${vazios ? `<div class="alert warn">${icon('alert')}<div>Há espaços em branco (____) na descrição. Complete antes de trancar.</div></div>` : ''}${!r.intercorrencias ? `<div class="alert warn">${icon('alert')}<div>O campo de intercorrências está vazio. Se não houve, vale registrar.</div></div>` : ''}
      <div data-sigs>${html()}</div><div class="alert info mt">${icon('lock')}<div>Depois de trancado, o texto não pode mais ser alterado nem apagado. Correções entram como adendo, com data, hora e autor.</div></div>`,
      left: [{ label: 'Voltar a editar', icon: 'edit', cls: 'ghost', onClick: () => { feito = true; setTimeout(() => App.editRecord(p.id, id)); } }],
      actions: [{ label: 'Trancar registro', icon: 'lock', cls: 'primary', onClick: async () => {
        if (!sig.pac && !sig.prof) { UI.toast('Colha ao menos uma assinatura', 'err'); return false; }
        const falta = [!sig.pac && 'do paciente', !sig.prof && 'da profissional'].filter(Boolean)[0];
        if (falta && !(await UI.confirm(`Falta a assinatura ${falta}. Trancar assim mesmo? Você pode colher a outra depois.`, { ok: 'Trancar' }))) return false;
        const at = clone(DB.get('records', id)), em = new Date().toISOString();
        at.procNomes = procNames(at.procedimentos || [at.procedimentoId]) || at.procNomes || at.titulo || '';
        Object.assign(at, { trancado: true, trancadoEm: at.trancadoEm || em }); if (sig.pac) Object.assign(at, { assinatura: sig.pac, assinadoEm: em, assinanteNome: resp }); if (sig.prof) Object.assign(at, { assinaturaProf: sig.prof, assinadoProfEm: em });
        at.codigo = await this.sha(this.conteudo(at)); this.log(at, 'Registro assinado e trancado');
        DB.put('records', at); feito = true; UI.toast('Registro assinado e trancado'); refresh();
      } }] });
    m.addEventListener('click', async e => { const b = e.target.closest('[data-sig]'); if (!b) return; const s = await signaturePad(b.dataset.sig === 'pac' ? 'Assinatura de ' + esc(resp) : 'Assinatura da profissional'); if (s) { sig[b.dataset.sig] = s; $('[data-sigs]', m).innerHTML = html(); } });
  },
  log(r, acao, campos) { (r.historico = r.historico || []).push({ em: new Date().toISOString(), autor: this.autor(), acao, ...(campos ? { campos } : {}) }); },
  adendo(id) {
    const r = DB.get('records', id);
    UI.modal({ title: 'Novo adendo', body: `<p class="muted small" style="margin-top:0">O registro de ${fmtDate(r.data)} continua como foi assinado. O adendo aparece logo abaixo dele e também não pode ser apagado depois.</p><div class="form">${F.textarea('Texto do adendo', 'texto', '', { rows: 5, ph: 'Ex.: informação que faltou, correção ou contato feito depois do atendimento' })}${F.input('Autor', 'autor', this.autor())}</div>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Registrar adendo', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.texto) { UI.toast('Escreva o adendo', 'err'); return false; } const at = clone(DB.get('records', id)); (at.adendos = at.adendos || []).push({ id: 'ad' + uid(), em: new Date().toISOString(), autor: f.autor || this.autor(), texto: f.texto }); DB.put('records', at); $$('#modals .overlay').forEach(o => { if (!o.contains(m)) o.remove(); }); UI.toast('Adendo registrado'); refresh(); } }] });
  },
  anular(id, col = 'records', feito) {
    UI.modal({ title: 'Anular registro', size: 'sm', body: `<p class="small" style="margin-top:0">O conteúdo continua guardado e legível, marcado como anulado. Use para registro feito por engano, como no paciente errado.</p><div class="form">${F.textarea('Motivo (obrigatório)', 'motivo', '', { rows: 3 })}</div>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Anular', cls: 'danger', onClick: m => { const f = F.read(m); if (!f.motivo) { UI.toast('Escreva o motivo', 'err'); return false; } const at = clone(DB.get(col, id)); at.anulado = { em: new Date().toISOString(), autor: this.autor(), motivo: f.motivo }; DB.put(col, at); $$('#modals .overlay').forEach(o => { if (!o.contains(m)) o.remove(); }); UI.toast('Registro anulado'); refresh(); feito?.(); } }] });
  },
  historicoHTML(r) {
    const h = r.historico || [];
    return `<details class="mr-hist"><summary>${icon('history', 16)} Histórico de alterações</summary>${r.criadoEm ? `<div class="small mt">Criado em ${this.fmtHora(r.criadoEm)}</div>` : ''}${h.map(x => `<div class="mr-hist-i"><b>${this.fmtHora(x.em)}</b> · ${esc(x.autor)} · ${esc(x.acao)}${(x.campos || []).map(c => `<div class="small"><i>${esc(c.campo)}</i><div class="mr-de">${esc(c.de || '(vazio)')}</div><div class="mr-para">${esc(c.para || '(vazio)')}</div></div>`).join('')}</div>`).join('') || '<div class="small muted mt">Nenhuma alteração depois da criação.</div>'}</details>`;
  },
  ver(r) {
    const p = pac(r.pacienteId), kv = (k, v) => v ? `<dt>${k}</dt><dd class="prewrap">${esc(v)}</dd>` : '';
    const sig = (img, nome, em) => `<div class="mr-sigver">${img ? `<img src="${img}" alt="Assinatura">` : '<span class="muted small">Não assinado</span>'}<div class="small">${esc(nome)}</div>${em ? `<div class="tiny muted">${this.fmtHora(em)}</div>` : ''}</div>`;
    const m = UI.modal({ title: 'Evolução de ' + fmtDate(r.data), size: 'lg', body: `<div class="btns mb">${this.statusPill(r)}<span class="pill p mr-quebra">${esc(this.procs(r))}</span></div><dl class="kv mr-kv">${kv('Dente / região', r.regiao)}${kv('Descrição', r.descricao)}${kv('Produtos', this.produtosTxt(r))}${kv('Anestésico', r.anestesia)}${kv('Intercorrências', r.intercorrencias)}${kv('Orientações', r.orientacoes)}${kv('Profissional', r.profissional)}</dl>
      ${r.anulado ? `<div class="mr-adendo err"><b>Anulado em ${this.fmtHora(r.anulado.em)}</b> por ${esc(r.anulado.autor)}. Motivo: ${esc(r.anulado.motivo)}</div>` : ''}${(r.adendos || []).map(a => this.adendoHTML(a)).join('')}
      <div class="mr-sigs2">${sig(r.assinatura, r.assinanteNome || p.nome, r.assinadoEm)}${sig(r.assinaturaProf, r.profissional || this.autor(), r.assinadoProfEm)}</div>
      ${r.codigo ? `<div class="small muted">Trancado em ${this.fmtHora(r.trancadoEm)} · Código de conferência ${esc(r.codigo)} <span data-conf></span></div>` : ''}${this.historicoHTML(r)}`,
      left: r.anulado ? [] : [{ icon: 'prontAnular', label: 'Anular', cls: 'ghost', keep: true, onClick: () => { this.anular(r.id); } }],
      actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => { this.imprimirUm(r.id); } }, ...(r.anulado ? [] : [...((!r.assinatura || !r.assinaturaProf) ? [{ label: 'Colher assinatura', icon: 'pen', onClick: () => { setTimeout(() => this.assinar(r.id)); } }] : []), { label: 'Adendo', icon: 'prontAdendo', cls: 'primary', keep: true, onClick: () => { this.adendo(r.id); } }])] });
    if (r.codigo) this.sha(this.conteudo(r)).then(h => { const el = $('[data-conf]', m); if (el && h) el.innerHTML = h === r.codigo ? '<b class="ok-t">Conteúdo confere</b>' : '<b class="err-t">Conteúdo diferente do assinado</b>'; });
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
  sair(html) { $('#print-area').innerHTML = html; const im = $$('#print-area img').map(i => i.decode?.().catch(() => {})); Promise.race([Promise.all(im), new Promise(r => setTimeout(r, 1500))]).then(() => setTimeout(() => window.print(), 60)); },
  folha: (titulo, corpo) => `<div class="pdoc mr-pdoc">${docHeader()}${titulo ? `<h1>${esc(titulo)}</h1>` : ''}${corpo}${S().clinica.documento || S().clinica.email ? docFooter() : ''}</div>`,
  sigHTML: l => `<div class="mr-psig">${l.map(x => `<div><span class="mr-psig-i">${x.img ? `<img src="${x.img}">` : ''}</span><span class="mr-psig-n">${esc(x.nome || ' ')}</span>${x.doc ? `<span>${esc(x.doc)}</span>` : ''}${x.papel ? `<span>${esc(x.papel)}</span>` : ''}${x.em ? `<span class="mr-psig-d">Assinado na tela em ${Pront.fmtHora(x.em)}</span>` : ''}</div>`).join('')}</div>`,
  evolHTML(r) {
    const p = pac(r.pacienteId), l = (k, v) => v ? `<p><b>${k}:</b> ${esc(v)}</p>` : '';
    return `<section class="mr-pev"><h4>${fmtDate(r.data)} — ${esc(this.procs(r))}${r.regiao ? ` <span>(${esc(r.regiao)})</span>` : ''}</h4>${r.anulado ? `<p class="mr-panul"><b>REGISTRO ANULADO</b> em ${this.fmtHora(r.anulado.em)} por ${esc(r.anulado.autor)}. Motivo: ${esc(r.anulado.motivo)}</p>` : ''}<p class="prewrap">${esc(r.descricao)}</p>${l('Produtos', this.produtosTxt(r))}${l('Anestésico', r.anestesia)}${l('Intercorrências', r.intercorrencias)}${l('Orientações', r.orientacoes)}
      ${(r.adendos || []).map(a => `<p class="mr-pad"><b>Adendo em ${this.fmtHora(a.em)}, por ${esc(a.autor)}:</b> ${esc(a.texto)}</p>`).join('')}
      ${this.trancado(r) ? `<div class="mr-pevs">${r.assinatura ? `<div><img src="${r.assinatura}"><span>${esc(r.assinanteNome || p.nome)}</span></div>` : ''}${r.assinaturaProf ? `<div><img src="${r.assinaturaProf}"><span>${esc(r.profissional || '')} · ${esc(S().clinica.cro || '')}</span></div>` : ''}<small>${r.trancadoEm ? 'Assinado e trancado em ' + this.fmtHora(r.trancadoEm) : 'Assinado'}${r.codigo ? '<br>Código ' + esc(r.codigo) : ''}</small></div>` : `<p class="mr-pobs">Registro ainda sem assinatura${r.profissional ? ' · ' + esc(r.profissional) : ''}</p>`}</section>`;
  },
  idHTML(p) {
    const e = p.endereco || {}, c = (k, v) => `<th>${k}</th><td>${esc(v || '—')}</td>`;
    return `<table class="mr-pid"><tr><th>Paciente</th><td colspan="3"><b>${esc(p.nome)}</b>${p.apelido ? ` (${esc(p.apelido)})` : ''}</td></tr><tr>${c('Nascimento', p.nascimento ? `${fmtDate(p.nascimento)} (${idade(p.nascimento)} anos)` : '')}${c('CPF', p.cpf)}</tr><tr>${c('RG', p.rg)}${c('Sexo', { F: 'Feminino', M: 'Masculino', O: 'Outro' }[p.sexo])}</tr><tr>${c('Celular', p.celular)}${c('E-mail', p.email)}</tr><tr>${c('Profissão', p.profissao)}${c('Emergência', p.emergencia)}</tr><tr><th>Endereço</th><td colspan="3">${esc([e.rua, e.numero, e.complemento, e.bairro, e.cidade && e.cidade + (e.uf ? '/' + e.uf : ''), e.cep].filter(Boolean).join(', ') || '—')}</td></tr>${p.responsavel ? `<tr><th>Responsável</th><td colspan="3">${esc(p.responsavel)}${p.responsavelCpf ? ' · CPF ' + esc(p.responsavelCpf) : ''}</td></tr>` : ''}</table>`;
  },
  anamHTML(p) {
    const a = p.anamnese, r = a?.r || {}; if (!a) return '<p>Anamnese não preenchida.</p>';
    const resp = q => { const x = r[q[0]]; if (!x || (!x.v && !x.d)) return null; return (q[2] === 'yn' ? (x.v === 'S' ? '<b>Sim</b>' : x.v === 'N' ? 'Não' : '—') : esc(x.v || '')) + (x.d ? ' — ' + esc(x.d) : ''); };
    const secs = Object.entries(ANAMNESE).map(([s, qs]) => { const l = qs.map(q => [q[1], resp(q)]).filter(x => x[1]); return l.length ? `<tr><th colspan="2">${esc(s)}</th></tr>${l.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}` : ''; }).join('');
    return `<p>Preenchida em ${fmtDate(a.data) || '—'}${a.assinatura ? ', assinada pelo paciente' : ', sem assinatura'}. Constam as perguntas respondidas.</p>${secs ? `<table class="mr-pan">${secs}</table>` : '<p>Sem respostas registradas.</p>'}${a.obs ? `<p><b>Observações:</b> ${esc(a.obs)}</p>` : ''}${a.assinatura ? this.sigHTML([{ img: a.assinatura, nome: pacMenor(p) && p.responsavel ? p.responsavel : p.nome, papel: pacMenor(p) ? 'Responsável' : 'Paciente', em: a.assinadoEm }]) : ''}`;
  },
  imprimirUm(id) { const r = DB.get('records', id), p = pac(r.pacienteId); this.sair(this.folha('Evolução clínica', `<p><b>Paciente:</b> ${esc(p.nome)}${p.cpf ? ` · <b>CPF:</b> ${esc(p.cpf)}` : ''}</p>${this.evolHTML(r)}`)); },
  imprimirTudo(id, o) {
    const p = pac(id), ok = d => (!o.de || d >= o.de) && (!o.ate || d <= o.ate); let n = 0; const sec = t => `<h3>${++n}. ${t}</h3>`;
    const itens = [];
    if (o.evol) this.doPaciente(id).filter(r => ok(r.data)).forEach(r => itens.push([r.data, r.criadoEm || r.atualizadoEm || '', this.evolHTML(r)]));
    if (o.mapas) DB.all('facemaps').filter(f => f.pacienteId === id && ok(f.data)).forEach(f => itens.push([f.data, f.atualizadoEm || '', `<section class="mr-pev"><h4>${fmtDate(f.data)} — Mapa de aplicação facial${f.regiao ? ` <span>(${esc(f.regiao)})</span>` : ''}</h4><p>${[f.produto && 'Produto: ' + f.produto, f.lote && 'Lote: ' + f.lote, f.diluicao && 'Diluição: ' + f.diluicao, 'Total: ' + ceTotTxt(cePts(f)), 'Regiões: ' + cePorRegiao(cePts(f)).map(g => `${g.reg} ${g.tot.map(x => ceQt(x.total, x.un)).join(' + ')}`).join(', '), Face.baixasDe(f).length && 'Saiu do estoque: ' + Face.baixasDe(f).map(b => `${b.nome || DB.get('products', b.produtoId)?.nome || 'Produto'} (${numBR(b.qtd)}${b.lote ? ', lote ' + b.lote : ''})`).join('; '), f.obs].filter(Boolean).map(esc).join(' · ')}</p></section>`]));
    const ds = DB.all('documents').filter(d => d.pacienteId === id && ok(d.data)).sort((a, b) => a.data.localeCompare(b.data));
    if (o.docs) ds.forEach(d => itens.push([d.data, d.criadoEm || d.atualizadoEm || '', `<section class="mr-pev"><h4>${fmtDate(d.data)} — Documento: ${esc(d.titulo)}</h4><p>${Docs.situacao(d)[0]}${d.assinadoEm ? ' em ' + this.fmtHora(d.assinadoEm) : ''}${d.codigo ? ' · Código ' + esc(d.codigo) : ''}${o.docsTexto ? ' · Texto completo nos anexos' : ''}</p></section>`]));
    if (o.sess) Pacotes.de(id).forEach(k => Pacotes.usos(k).forEach((u, i) => { if (ok(u.data)) itens.push([u.data, u.em || '', `<section class="mr-pev"><h4>${fmtDate(u.data)} — Sessão ${i + 1} de ${esc(k.sessoes)}: ${esc(Pacotes.nome(k))}</h4>${u.obs ? `<p class="prewrap">${esc(u.obs)}</p>` : ''}${u.assinatura ? `<div class="mr-pevs"><div><img src="${u.assinatura}"><span>${esc(p.nome)}</span></div></div>` : ''}</section>`]); }));
    itens.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    const corpo = (o.ident ? sec('Identificação') + this.idHTML(p) : `<p><b>Paciente:</b> ${esc(p.nome)}</p>`)
      + (o.anam ? sec('Anamnese') + this.anamHTML(p) : '')
      + (o.odo ? `<div class="mr-pfim">${sec('Odontograma')}<p>Situação registrada até ${fmtDate(todayISO())}.</p><div class="mr-podo">${Odo.svg(p, false)}</div></div>${Odo.listaHTML(p) || '<p>Sem marcações.</p>'}${p.odoObs ? `<p><b>Observações:</b> ${esc(p.odoObs)}</p>` : ''}` : '')
      + (o.perio ? DB.all('perio').filter(x => x.pacienteId === id && ok(x.data)).sort((a, b) => a.data.localeCompare(b.data)).map(x => `<div class="mr-pfim">${sec('Periograma de ' + fmtDate(x.data))}${Perio.corpo(x)}</div>`).join('') : '')
      + (o.plano ? Plano.de(id).filter(x => (x.itens || []).length).map(x => sec('Plano: ' + esc(x.titulo)) + `<table class="mr-pan"><tr><th>Procedimento</th><th>Dente / região</th><th>Situação</th></tr>${x.itens.map(i => `<tr><td>${esc(i.nome)}</td><td>${esc(i.dente || '—')}</td><td>${(Plano.ST[i.status] || Plano.ST.planejado)[0]}${i.concluidoEm ? ' em ' + fmtDate(i.concluidoEm) : ''}</td></tr>`).join('')}</table>`).join('') : '')
      + (o.evol || o.docs || o.mapas || o.sess ? sec('Registros em ordem cronológica') + (o.de || o.ate ? `<p>Período: ${o.de ? fmtDate(o.de) : 'início'} a ${o.ate ? fmtDate(o.ate) : 'hoje'}.</p>` : '') + (itens.map(x => x[2]).join('') || '<p>Sem registros no período.</p>') : '')
      + `<p class="mr-pobs">Prontuário impresso em ${this.fmtHora(new Date().toISOString())}. Documento sigiloso: contém informações de saúde.</p>` + this.sigHTML([{ nome: this.autor(), doc: S().clinica.cro }]);
    const anexos = o.docs && o.docsTexto ? ds.map((d, i) => `<div class="mr-quebrapag">${Docs.corpoImpresso(d, `Anexo ${i + 1}`)}</div>`).join('') : '';
    this.sair(this.folha('Prontuário do paciente', corpo + anexos));
  },
};

PT.evolucao = p => {
  const rs = Pront.doPaciente(p.id), falta = rs.filter(r => !Pront.trancado(r) && !r.anulado).length;
  if (Pront._pid !== p.id) { Pront._pid = p.id; Pront.busca = ''; Pront.filtro = 'todos'; }
  return `<div class="toolbar"><div class="mr-busca">${icon('search', 18)}<input type="search" placeholder="Buscar no prontuário: texto, dente, produto, lote..." value="${esc(Pront.busca)}" oninput="Pront.busca=this.value;Pront.redraw('${p.id}')"></div>
    <select class="mr-filtro" aria-label="Filtro" onchange="Pront.filtro=this.value;Pront.redraw('${p.id}')">${[['todos', `Todos (${rs.length})`], ['assinar', `Falta assinar (${falta})`], ['inter', 'Com intercorrência'], ['adendo', 'Com adendo']].map(([v, l]) => `<option value="${v}" ${Pront.filtro === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <button class="btn" onclick="App.printFicha('${p.id}')">${icon('print', 18)} Imprimir</button><button class="btn primary" onclick="App.editRecord('${p.id}')">${icon('plus', 18)} Nova evolução</button></div>
  ${Docs.avisoFaltantes(p)}<div id="mrLista">${Pront.lista(p)}</div>`;
};

App.editRecord = (pid, id) => {
  const orig = id ? DB.get('records', id) : null; if (id && !orig) return;
  if (orig && (Pront.trancado(orig) || orig.anulado)) return Pront.ver(orig);
  const guardado = !id && Pront.rascunhos[pid]; delete Pront.rascunhos[pid];
  const hojeAg = DB.all('appointments').filter(a => a.pacienteId === pid && a.data === todayISO() && !a.bloqueio && !['Cancelado', 'Faltou'].includes(a.status)).sort((a, b) => a.hora.localeCompare(b.hora)).find(a => !DB.all('records').some(r => r.agendamentoId === a.id));
  const r = id ? clone(orig) : guardado || { pacienteId: pid, data: todayISO(), procedimentos: hojeAg?.procedimentos ? [...hojeAg.procedimentos] : [], profissional: Pront.autor(), produtos: [], ...(hojeAg ? { agendamentoId: hojeAg.id } : {}) };
  if (!r.procedimentos && r.procedimentoId) r.procedimentos = [r.procedimentoId];
  const inter = r.intercorrencias || '', semInter = /^sem intercorr[^.]*\.?$/i.test(inter); let salvo = false, dec = false, modelo = null;
  const m = UI.modal({ title: id ? 'Editar evolução' : 'Nova evolução', size: 'lg',
    body: `${alergiaAlerta(pac(pid))}${guardado ? `<div class="alert info">${icon('history')}<div>Recuperamos o que você havia começado a escrever.</div></div>` : ''}<div class="form">${F.input('Data', 'data', r.data, { type: 'date', col: 'c4' })}${F.input('Profissional', 'profissional', r.profissional, { col: 'c8' })}
      <div class="fld"><span>Procedimento(s)</span><input type="search" data-skip data-fp placeholder="Buscar procedimento..."><div data-procs>${procCheckList('procedimentos', r.procedimentos || [])}</div></div>
      <div class="fld"><span>Dentes ou região</span><div class="mr-junto"><input name="regiao" value="${esc(r.regiao || '')}" placeholder="Ex.: 16, 26 ou glabela"><button type="button" class="btn" data-abre-reg>${icon('tooth', 18)} Escolher</button></div><div data-reg-box hidden></div></div>
      <div class="fld"><span>Modelo de texto</span><div class="mr-mods" data-mods></div><div data-mod-box></div></div>
      ${F.textarea('Descrição do que foi feito', 'descricao', r.descricao, { rows: 6, ph: 'Escreva livremente ou use um modelo acima.' })}
      <div class="fld"><span>Produtos utilizados, com lote (baixa automática do estoque)</span>${(r.produtos || []).length && id ? `<div class="small mb">${esc(Pront.produtosTxt(r))}</div>` : ''}<div id="prodRows"></div><button type="button" class="btn" style="align-self:flex-start" data-add-prod>${icon('plus', 16)} Adicionar produto</button></div>
      ${F.input('Anestésico', 'anestesia', r.anestesia, { ph: 'Produto, técnica e quantidade usados. Deixe vazio se não usou.' })}
      <div class="fld"><span>Intercorrências</span><div class="mr-ops"><label class="chip"><input type="radio" name="_inter" data-skip value="nao" ${semInter ? 'checked' : ''}>Não houve</label><label class="chip"><input type="radio" name="_inter" data-skip value="sim" ${inter && !semInter ? 'checked' : ''}>Houve</label></div><textarea data-skip data-inter rows="2" placeholder="O que aconteceu, conduta adotada e como o paciente ficou" ${inter && !semInter ? '' : 'hidden'}>${esc(semInter ? '' : inter)}</textarea></div>
      ${F.textarea('Orientações dadas ao paciente', 'orientacoes', r.orientacoes, { rows: 2 })}
    </div>${id ? Pront.historicoHTML(r) : ''}`,
    onClose: () => { if (salvo || id) return; const f = colher(m); if (f.descricao || f.regiao || f.anestesia || f.orientacoes) { Pront.rascunhos[pid] = { ...r, ...f, produtos: App.readProdRows(m) }; UI.toast('Rascunho guardado até você fechar o app'); } },
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir este registro, que ainda não foi assinado?', { danger: true, ok: 'Excluir' })) { DB.del('records', id); refresh(); } else return false; } }] : [],
    actions: [{ label: 'Salvar', onClick: mm => save(mm) ? undefined : false }, { label: 'Salvar e assinar', icon: 'pen', cls: 'primary', onClick: mm => { const s = save(mm); if (!s) return false; setTimeout(() => Pront.assinar(s.id)); } }] });
  const sel = () => $$('[name="procedimentos[]"]:checked', m).map(i => i.value), ta = $('[name=descricao]', m), reg = $('[name=regiao]', m);
  const mods = () => { const s = Pront.sugeridos(sel()), l = s.length ? s : []; $('[data-mods]', m).innerHTML = l.map(x => `<button type="button" class="chip mr-chip" data-mod="${esc(x.id)}">${icon('prontVarinha', 15)} ${esc(x.nome)}</button>`).join('') + `<select data-skip data-todos aria-label="Todos os modelos"><option value="">${l.length ? 'Outros modelos...' : 'Escolher modelo...'}</option>${Pront.modelos().map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}<option value="_gerir">Editar modelos...</option></select>`; };
  const usar = mid => {
    modelo = Pront.modelos().find(x => x.id === mid); const cs = Pront.campos(modelo.texto), box = $('[data-mod-box]', m);
    if (!cs.length) return inserir({});
    const pre = {}; cs.forEach(c => { if (/^(Dentes?( e faces)?|Região|Regiões|Dentes ou região|Área tratada)$/.test(c.nome) && reg.value) pre[c.nome] = reg.value; });
    box.innerHTML = `<div class="mr-mod"><b>${esc(modelo.nome)}</b><div class="form">${Pront.camposHTML(cs, pre)}</div><div class="btns"><button type="button" class="btn primary" data-inserir>${icon('check', 18)} Colocar na descrição</button><button type="button" class="btn ghost" data-fecha-mod>Cancelar</button></div></div>`;
  };
  const inserir = val => { const t = Pront.preencher(modelo.texto, val); ta.value = ta.value.trim() ? ta.value.trim() + '\n\n' + t : t; ta.rows = Math.min(14, Math.max(6, t.split('\n').length + 3)); const o = $('[name=orientacoes]', m); if (modelo.orient && !o.value.trim()) o.value = modelo.orient; $('[data-mod-box]', m).innerHTML = ''; ta.scrollIntoView({ block: 'center' }); };
  const marcaReg = () => { const l = reg.value.split(',').map(x => x.trim()); $$('[data-reg]', m).forEach(b => b.classList.toggle('on', l.includes(b.dataset.reg))); };
  mods(); (r.produtos || []).length && !id && r.produtos.forEach(x => App.addProdRow(m, x));
  m.addEventListener('change', e => {
    if (e.target.name === 'procedimentos[]') mods();
    if (e.target.matches('[data-todos]')) { const v = e.target.value; e.target.value = ''; if (v === '_gerir') Pront.gerirModelos(mods); else if (v) usar(v); }
    if (e.target.name === '_inter') { const t = $('[data-inter]', m); t.hidden = e.target.value !== 'sim'; if (!t.hidden) t.focus(); }
  });
  m.addEventListener('input', e => { if (e.target.matches('[data-fp]')) { const q = norm(e.target.value); $$('[data-procs] .chk', m).forEach(l => l.style.display = !q || norm(l.textContent).includes(q) ? '' : 'none'); $$('[data-procs] .grp', m).forEach(g => g.style.display = q ? 'none' : ''); } if (e.target === reg) marcaReg(); });
  m.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const box = $('[data-reg-box]', m);
    if (b.dataset.mod) usar(b.dataset.mod);
    else if ('inserir' in b.dataset) inserir(Pront.lerCampos($('[data-mod-box]', m)));
    else if ('fechaMod' in b.dataset) $('[data-mod-box]', m).innerHTML = '';
    else if ('addProd' in b.dataset) App.addProdRow(m);
    else if ('abreReg' in b.dataset) { box.hidden = !box.hidden; if (!box.innerHTML) box.innerHTML = Pront.seletorHTML(dec); marcaReg(); }
    else if ('dec' in b.dataset) { dec = !dec; box.innerHTML = Pront.seletorHTML(dec); marcaReg(); }
    else if (b.dataset.reg) { const l = reg.value.split(',').map(x => x.trim()).filter(Boolean), i = l.indexOf(b.dataset.reg); if (i >= 0) l.splice(i, 1); else l.push(b.dataset.reg); reg.value = l.join(', '); marcaReg(); }
  });
  function colher(mm) { const f = F.read(mm), x = $('[name=_inter]:checked', mm)?.value; f.intercorrencias = x === 'nao' ? 'Sem intercorrências.' : x === 'sim' ? $('[data-inter]', mm).value.trim() : ''; return f; }
  function save(mm) {
    const f = colher(mm); if (!f.descricao && !(f.procedimentos || []).length) { UI.toast('Descreva a evolução ou escolha o procedimento', 'err'); return null; }
    if (!f.data) { UI.toast('Informe a data', 'err'); return null; }
    if ($('[name=_inter]:checked', mm)?.value === 'sim' && !f.intercorrencias) { UI.toast('Descreva a intercorrência', 'err'); return null; }
    const novos = App.readProdRows(mm), atual = id ? DB.get('records', id) : null;
    if (atual && Pront.trancado(atual)) { UI.toast('Este registro foi assinado em outro aparelho e não pode mais ser alterado', 'err'); return null; }
    const obj = { ...(atual ? clone(atual) : r), ...f, procedimentos: f.procedimentos || [], procedimentoId: (f.procedimentos || [])[0] || '' };
    obj.procNomes = procNames(obj.procedimentos) || obj.procNomes || ''; obj.produtos = [...(id ? r.produtos || [] : []), ...novos];
    if (!id) obj.criadoEm = new Date().toISOString();
    else {
      const txt = (o, k) => k === 'procedimentos' ? procNames(o.procedimentos || [o.procedimentoId]) : k === 'produtos' ? Pront.produtosTxt(o) : String(o[k] ?? '');
      const ch = Object.keys(PRONT_CAMPOS).filter(k => txt(orig, k) !== txt(obj, k)).map(k => ({ campo: PRONT_CAMPOS[k], de: txt(orig, k), para: txt(obj, k) }));
      if (ch.length) Pront.log(obj, 'Texto alterado', ch);
    }
    const saved = DB.put('records', obj); salvo = true;
    novos.forEach(pr => Stock.saida(pr.produtoId, { qtd: pr.qtd, lote: pr.lote, pacienteId: pid, motivo: 'Uso em procedimento', ref: saved.id, data: obj.data }));
    UI.toast('Evolução salva'); refresh(); return saved;
  }
};
App.printFicha = id => {
  const n = c => DB.all(c).filter(x => x.pacienteId === id).length;
  UI.modal({ title: 'Imprimir prontuário', body: `<p class="muted small" style="margin-top:0">Escolha o que entra. Na janela de impressão você pode salvar em PDF.</p><div class="form">${[['ident', 'Identificação do paciente', 1], ['anam', 'Anamnese', 1], ['odo', 'Odontograma', 1], ['evol', `Evoluções (${n('records')})`, 1], ['mapas', `Mapas faciais (${n('facemaps')})`, 1], ['sess', `Sessões de pacotes (${sum(Pacotes.de(id).map(k => (k.consumos || []).length))})`, 1], ['perio', `Periogramas (${n('perio')})`, 1], ['plano', `Planos de tratamento (${n('plans')})`, 1], ['docs', `Lista de documentos (${n('documents')})`, 1], ['docsTexto', 'Texto completo dos documentos, em anexo', 0]].map(([k, l, v]) => F.check(l, k, v)).join('')}${F.input('De', 'de', '', { type: 'date', col: 'c6' })}${F.input('Até', 'ate', '', { type: 'date', col: 'c6' })}</div>`,
    actions: [{ label: 'Imprimir / PDF', icon: 'print', cls: 'primary', onClick: m => { const f = F.read(m); if (f.docsTexto) f.docs = true; Pront.imprimirTudo(id, f); } }] });
};
