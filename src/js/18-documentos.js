/* ---------- Abas: orçamentos, financeiro, documentos e agenda do paciente ---------- */
PT.orcamentos = p => {
  const bs = DB.all('budgets').filter(b => b.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  if (!bs.length) return Orc.vazio(p.id);
  return `<div class="toolbar"><div class="grow"></div><button class="btn primary" onclick="App.editBudget(null,{pacienteId:'${p.id}'})">${icon('plus', 18)} Novo orçamento</button></div><div class="card" style="padding:6px 16px">${bs.map(b => Orc.row(b, false)).join('')}</div>`;
};
PT.financeiro = p => {
  const tr = DB.all('transactions').filter(x => x.pacienteId === p.id).sort((a, b) => (b.vencimento || '').localeCompare(a.vencimento || ''));
  const dev = finR(sum(Fin.devolucoesPac(p.id), 'valor')), pago = finR(sum(tr.filter(x => x.tipo === 'receita' && x.pagoEm), 'valor') - dev), aber = sum(tr.filter(x => x.tipo === 'receita' && !x.pagoEm), 'valor');
  return `<div class="grid g3 mb fin-k3"><div class="card kpi ok"><span class="lbl">Pago</span><span class="val">${brl(pago)}</span>${dev ? `<span class="sub">já sem ${brl(dev)} devolvidos</span>` : ''}</div><div class="card kpi warn"><span class="lbl">Em aberto</span><span class="val">${brl(aber)}</span></div><div class="card kpi"><span class="lbl">Lançamentos</span><span class="val">${tr.length}</span></div></div>
  <div class="toolbar"><div class="grow"></div>${tr.length ? `<button class="btn" onclick="App.recibo('${p.id}')">${icon('print', 18)} Extrato</button>` : ''}<button class="btn primary" onclick="App.editTrans(null,{tipo:'receita',pacienteId:'${p.id}'})">${icon('plus', 18)} Lançar recebimento</button></div>
  <div class="card tblwrap">${tr.length ? Fin.table(tr, false) : empty('Nenhum lançamento financeiro.', 'wallet')}</div>`;
};
PT.agenda = p => {
  const ags = DB.all('appointments').filter(a => a.pacienteId === p.id).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  return `<div class="toolbar"><div class="grow muted small">${Op.pl(ags.length, 'agendamento')} · ${Op.pl(ags.filter(a => a.status === 'Faltou').length, 'falta')}</div><button class="btn primary" onclick="App.newAppt({pacienteId:'${p.id}'})">${icon('plus', 18)} Agendar</button></div>
  <div class="card">${ags.length ? ags.map(a => `<div class="ag-item ${stCls(a.status)}" onclick="App.editAppt('${a.id}')"><span class="h">${fmtDate(a.data)}</span><div class="grow"><b>${a.hora}</b> · ${esc(procNames(a.procedimentos) || '—')}</div>${statusPill(a.status)}</div>`).join('') : empty('Nenhum agendamento.', 'calendar')}</div>`;
};
/* ======================= DOCUMENTOS =======================
   Documento assinado fica congelado: guarda o texto exato, a data, quem assinou e um código de conferência.
   Campos novos (opcionais): tplId, base (texto com [[campos]]), campos{}, itens[] (receita), cid, cidOk, duasVias,
   testemunhas, semAssinProf, assina, assinaturas{}, congeladoEm, codigo, prof{}, papelEm, anulado{}, criadoEm.
   assinatura/assinadoEm continuam sendo os do paciente (ou responsável), como antes.
   Sem assinatura, o documento também fecha quando sai do app (impresso ou enviado): emitido { em, autor, via }, com clinicaEm, prof e
   pacDados { nome, cpf, nascimento, responsavel, responsavelCpf, rep } daquele momento. Depois só muda com motivo (historico[]) ou é anulado.
   emitido: null = rascunho que nunca saiu. Sem o campo = gravado por versão antiga: não se sabe, então fecha no fim do dia. */
const DOC_VIAS = ['Oral', 'Tópico', 'Bucal (bochecho)', 'Sublingual', 'Intranasal', 'Outra'];
const DOC_ASSINA_TIPOS = ['Termo de consentimento', 'Autorização', 'Contrato'];
const Docs = {
  deMenor: p => !!(p && p.nascimento && idade(p.nascimento) < 18),
  // quem assina é o responsável do cadastro: menor de idade ou adulto com p.repLegal. O "representante" indicado (Lei 15.378) é outra coisa e não assina
  menor: p => !!p && (Docs.deMenor(p) || !!p.repLegal),
  adultoRep: p => !!p && !!p.repLegal && !Docs.deMenor(p),
  papelResp: p => Docs.adultoRep(p) ? 'Representante legal' : 'Responsável legal',
  assinaPor: (p, nome) => Docs.menor(p) && nome !== p.nome ? `${nome}, ${Docs.adultoRep(p) ? 'representante legal de' : 'responsável legal por'} ${p.nome}` : nome,
  repTxt: p => p.sexo === 'F' ? 'representada' : p.sexo === 'M' ? 'representado' : 'representado(a)',
  respNome: p => String(p.responsavel || '').replace(/ \(.*/, ''),
  profAtual: () => { const c = S().clinica; return { nome: [c.titulo, c.profissional].filter(Boolean).join(' '), cro: c.cro || '' }; },
  // dados da clínica e do paciente sem repetição nem lacuna: docClinicaVars e docPacienteVars, em 03-dados.js
  vars(p, extra = {}, data = todayISO()) { const v = this._vars(p, data); return { ...v, ...docPacienteVars(p, v), ...docClinicaVars(S().clinica), ...extra }; },
  _vars(p, data) {
    const c = S().clinica, e = p.endereco || {}, cpf = p.cpf || '___.___.___-__', menor = this.menor(p), ad = this.adultoRep(p), rn = this.respNome(p) || '____________________', rc = p.responsavelCpf || '___.___.___-__';
    const end = [e.rua, e.numero, e.complemento, e.bairro, e.cidade && e.cidade + (e.uf ? '/' + e.uf : ''), e.cep && 'CEP ' + e.cep].filter(Boolean).join(', ');
    return { paciente: p.nome, cpf, rg: p.rg || '', nascimento: fmtDate(p.nascimento) || '__/__/____', data: fmtDate(data), data_extenso: dataExtenso(data), profissional: c.profissional ? [c.titulo, c.profissional].join(' ').trim() : '____________________', cro: c.cro || 'CRO ________', clinica: c.nome, cidade: c.cidade || '', telefone: c.telefone || '', procedimento: '________________',
      identificacao: ad ? `Eu, ${p.nome}, CPF ${cpf}, neste ato ${this.repTxt(p)} por ${rn}, CPF ${rc},` : menor ? `Eu, ${rn}, CPF ${rc}, responsável legal por ${p.nome}, nascido(a) em ${fmtDate(p.nascimento)},` : `Eu, ${p.nome}, CPF ${cpf},`,
      contratante: menor && !ad ? rn : p.nome, contratante_doc: ad ? `CPF ${cpf}, neste ato ${this.repTxt(p)} por ${rn}, CPF ${rc}` : 'CPF ' + (menor ? rc : cpf), clinica_doc: c.documento ? 'CPF/CNPJ ' + c.documento : 'CPF/CNPJ ____________________', clinica_endereco: c.endereco ? `, com endereço em ${[c.endereco, c.cidade].filter(Boolean).join(', ')}` : '',
      endereco: end, endereco_linha: end ? 'Endereço: ' + end : '', endereco_sufixo: end ? ', residente em ' + end : '', email_linha: c.email ? ' ou ' + c.email : '', itens: '', cid_linha: '' };
  },
  varsDe(d) { return this.vars(pac(d.pacienteId) || { nome: '' }, { ...(d.procedimento ? { procedimento: d.procedimento } : {}), itens: this.itensTxt(d.itens), cid_linha: d.cid && d.cidOk ? `\nCID: ${d.cid} (informado com a concordância do(a) paciente).` : '' }, d.data); },
  itensTxt(its) {
    const l = (its || []).filter(x => x.nome), vias = [...new Set(l.map(x => x.via || ''))]; let n = 0;
    return vias.map(v => (v ? `USO ${v.toUpperCase()}\n` : '') + l.filter(x => (x.via || '') === v).map(x => `${++n}. ${[x.nome, x.conc].filter(Boolean).join(' ')}${x.qtd ? ' — ' + x.qtd : ''}${x.pos ? '\n' + x.pos : ''}`).join('\n\n')).join('\n\n');
  },
  base(d) { return d.base ?? d.texto ?? ''; },
  compor(d) { if (d.base == null) return d.texto || ''; const t = this.comIdade(d, Pront.preencher(fillTpl(d.base, this.varsDe(d)), d.campos)).replace(/\b(\d+) dia\(s\)/g, (m, n) => `${n} ${+n === 1 ? 'dia' : 'dias'}`).replace(/\b([Dd])o\(s\) dente\(s\) (\d\d(?:(?:, ?| e )\d\d)*)/g, (m, d, l) => l.length > 2 ? `${d}os dentes ${l}` : `${d}o dente ${l}`).replace(/R\$ ?R\$/g, 'R$'); return typeof docAcabamento === 'function' ? docAcabamento(t, pac(d.pacienteId), S().clinica) : t; },
  // receita: idade, nascimento, CPF e responsável junto do nome. Vale também para o modelo que a doutora alterou
  comIdade(d, t) {
    const p = pac(d.pacienteId); if (d.tipo !== 'Receituário' || !p?.nome) return t; const n = p.nascimento ? idade(p.nascimento) : -1, ms = n === 0 ? [...Array(12).keys()].filter(i => addMonths(p.nascimento, i) <= todayISO()).pop() || 0 : 0;
    const id = n > 0 ? `${n} ${n === 1 ? 'ano' : 'anos'}` : n === 0 ? `${ms} ${ms === 1 ? 'mês' : 'meses'}` : '', l = [[p.nascimento && !/^Nascimento:/m.test(t) && 'Nascimento: ' + fmtDate(p.nascimento), p.cpf && !t.includes(p.cpf) && 'CPF: ' + p.cpf].filter(Boolean).join(' · '), this.menor(p) && this.respNome(p) && `${this.papelResp(p)}: ${this.respNome(p)}`].filter(Boolean);
    let foi = false; return t.split('\n').map(x => foi || x.trim() !== 'Paciente: ' + p.nome ? x : (foi = true, [x.trim() + (id ? ', ' + id : ''), ...l].join('\n'))).join('\n');
  },
  congelado: d => !!(d.congeladoEm || d.assinatura || d.papelEm || d.anulado),
  // não muda mais sem motivo: assinado, anulado ou já saiu do app. "congelado" é só o assinado, porque a sincronização e o código dependem disso
  fechado: d => !!d && (Docs.congelado(d) || !!d.emitido || d.emitido === undefined && !!d.id && !Docs.exige(d) && (Tranca.dia(d.criadoEm) || d.data) < todayISO()),
  // paciente, clínica e profissional como estavam quando o documento saiu
  dados(d, denovo) {
    const p = pac(d.pacienteId) || {}; if (denovo || !d.clinicaEm) d.clinicaEm = Pront.clinicaEm(); if (denovo || !d.prof) d.prof = this.profAtual();
    if (denovo || !d.pacDados) d.pacDados = { nome: p.nome || '', cpf: p.cpf || '', nascimento: p.nascimento || '', responsavel: p.responsavel || '', responsavelCpf: p.responsavelCpf || '', rep: this.adultoRep(p) ? 'legal' : this.menor(p) ? 'menor' : '' };
  },
  quem: d => ({ ...(pac(d.pacienteId) || {}), ...(d.pacDados || {}) }),
  // saiu do app: congela o texto e os dados e anota quando, por onde e quem. Depois de corrigido, anota a nova saída
  emitir(id, via) {
    const d = clone(DB.get('documents', id)); if (this.congelado(d)) return d; const h = d.historico || [], ult = f => h.map(f).lastIndexOf(true); if (d.emitido && ult(x => !!x.via) > ult(x => !!x.motivo)) return d;
    if (!this.fechado(d)) d.texto = this.compor(d); this.dados(d); const novo = !d.emitido; d.emitido = d.emitido || { em: new Date().toISOString(), autor: Pront.autor(), via }; Pront.log(d, via === 'whatsapp' ? 'Texto enviado por WhatsApp' : 'Impresso', null, { via });
    const s = DB.put('documents', d); refresh(); if (novo) UI.toast('O documento ficou guardado como saiu. Para mudar, use “Corrigir”.'); return s;
  },
  async corrigir(id, campo = '') {
    const d = DB.get('documents', id); if (!d || this.congelado(d) || this.barra(d)) return; const motivo = await Tranca.motivo('Este documento já saiu do app. O texto de agora fica guardado no histórico, e a nova via sai dizendo que foi corrigida.'); if (!motivo) return;
    $$('#modals .overlay').forEach(o => o.remove()); this.edit(id, null, null, { motivo, campo });
  },
  // só as linhas que mudaram, para o histórico
  difere(a, b) {
    const la = String(a.texto || '').split('\n').map(x => x.trim()).filter(Boolean), lb = String(b.texto || '').split('\n').map(x => x.trim()).filter(Boolean), so = (x, y) => { const r = [...y]; return x.filter(l => { const i = r.indexOf(l); if (i < 0) return true; r.splice(i, 1); return false; }); };
    return [['Título', a.titulo || '', b.titulo || ''], ['Data', fmtDate(a.data), fmtDate(b.data)], ['Texto', so(la, lb).join('\n'), so(lb, la).join('\n')]].filter(([, x, y]) => x !== y).map(([campo, de, para]) => ({ campo, de, para }));
  },
  // o que não pode faltar para assinar: contrato sem serviço, valor ou pagamento, e retirada sem dizer o que se retira
  impede(d) { const re = d.tipo === 'Contrato' ? /^(servico|valor|forma de pagamento)/ : this.ehRetirada(d) ? /^o que esta sendo retirado/ : null; return re && d.base != null ? Pront.campos(fillTpl(d.base, this.varsDe(d))).filter(c => re.test(norm(c.nome)) && !/[^\s_.,0]/.test(String(d.campos?.[c.nome] ?? ''))).map(c => c.nome) : []; },
  HORAS: [['Hora de início', 'Hora de término'], ['Hora de chegada', 'Hora de saída']],
  exige: d => d.assina ?? DOC_ASSINA_TIPOS.includes(d.tipo),
  assinado: d => !!(d.assinatura || d.papelEm),
  pendente(d) { return !d.anulado && this.exige(d) && !this.assinado(d); },
  faltam(d) { return d.base == null || this.congelado(d) ? [] : Pront.campos(fillTpl(d.base, this.varsDe(d))).filter(c => !c.opc && !String(d.campos?.[c.nome] ?? '').trim() && !(d.tipo === 'Termo de consentimento' && typeof DOC_DEPOIS !== 'undefined' && DOC_DEPOIS.test(c.nome))); },
  situacao(d) {
    if (d.anulado) return ['Anulado', 'err']; if (d.papelEm) return ['Assinado em papel', 'ok']; if (d.assinatura) return ['Assinado', 'ok'];
    if (this.exige(d)) return ['Falta assinar', 'warn']; return this.fechado(d) ? ['Emitido', ''] : ['Rascunho', ''];
  },
  modelo: id => S().docs.find(x => x.id === id),
  // recepção sem a área Prontuário só abre documento administrativo (regra em Pacs.docVe, 12-pacientes). Vale para documento e para modelo
  pode: d => Perfil.pode('prontuario') || !!Pacs.docVe?.(d || {}),
  barra(d) { if (this.pode(d)) return false; UI.toast('Este documento é só da dentista.', 'err'); return true; },
  grupo: t => DOC_GRUPOS[t.grupo ?? 7] || DOC_GRUPOS[7],
  casa: (t, nome) => (t.chaves || []).some(k => norm(nome).includes(norm(k))),
  // termos dos produtos marcados no mapa facial, um por tipo
  doMapa: pts => [...new Set(pts.filter(x => x.prod || x.prodId).map(x => { const p = Face.prodDe(x); return Face.classe(p?.categoria) || Face.classe(p?.nome || x.prod) || (x.un === 'U' ? 'toxina' : ''); }).filter(Boolean))].map(c => S().docs.find(t => t.assina && Face.classe(t.titulo) === c)).filter(Boolean),
  /* Consultas marcadas cujo procedimento tem termo próprio e ainda não há termo assinado */
  faltantes(p) {
    const hoje = todayISO(), out = [], docs = DB.all('documents').filter(d => d.pacienteId === p.id && !d.anulado);
    DB.all('appointments').filter(a => a.pacienteId === p.id && !a.bloqueio && a.data >= hoje && !['Cancelado', 'Faltou', 'Atendido'].includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)).forEach(a => (a.procedimentos || []).forEach(pid => {
      const nome = proc(pid)?.nome || '', t = S().docs.find(x => x.assina && this.casa(x, nome)); if (!t || out.some(o => o.t.id === t.id)) return;
      const meus = docs.filter(d => (d.tplId === t.id || d.titulo === t.titulo) && d.data >= addDays(a.data, -90)); if (meus.some(d => this.assinado(d))) return;
      out.push({ t, a, nome, doc: meus[0] });
    }));
    // já atendido e sem termo assinado: continua faltando por 30 dias, também pelo que foi aplicado no mapa
    const ate = addDays(hoje, -30), dias = {}; DB.all('appointments').filter(a => a.pacienteId === p.id && !a.bloqueio && a.status === 'Atendido' && a.data >= ate).forEach(a => (a.procedimentos || []).forEach(i => (dias[a.data] = dias[a.data] || []).push([proc(i)?.nome || '', null])));
    DB.all('facemaps').filter(f => f.pacienteId === p.id && !f.anulado && f.data >= ate && f.data <= hoje).forEach(f => this.doMapa(cePts(f)).forEach(t => (dias[f.data] = dias[f.data] || []).push([t.titulo.replace(/^Termo de (Consentimento|Ciência e Consentimento)[^—:-]*[—:-]\s*/i, ''), t])));
    Object.entries(dias).sort((a, b) => b[0].localeCompare(a[0])).forEach(([data, l]) => l.forEach(([nome, tt]) => {
      const t = tt || nome && S().docs.find(x => x.assina && this.casa(x, nome)); if (!t || out.some(o => o.t.id === t.id)) return; const meus = docs.filter(d => (d.tplId === t.id || d.titulo === t.titulo) && d.data >= addDays(data, -90)); if (meus.some(d => this.assinado(d))) return;
      out.push({ t, a: { data }, nome, doc: meus[0], feito: true });
    }));
    return out;
  },
  avisoFaltantes(p) {
    return this.faltantes(p).filter(x => this.pode(x.t)).map(x => `<div class="alert warn mr-aviso">${icon('pen')}<div class="mr-cresce"><b>${esc(x.nome)}</b> ${x.feito ? 'feito em' : 'em'} ${fmtDate(x.a.data)}, sem termo de consentimento assinado.</div><button class="btn sm" onclick="${x.doc ? `Docs.edit('${x.doc.id}')` : `Docs.edit(null,'${p.id}','${esc(x.t.id)}')`}">${x.doc ? 'Abrir termo' : 'Preparar termo'}</button></div>`).join('');
  },

  /* ----- biblioteca ----- */
  novo(pid) {
    const ags = DB.all('appointments').filter(a => a.pacienteId === pid && !['Cancelado', 'Faltou'].includes(a.status)).sort((a, b) => Math.abs(diffDays(todayISO(), a.data)) - Math.abs(diffDays(todayISO(), b.data)));
    const nome = ags[0] ? procNames(ags[0].procedimentos) : '', ts = S().docs.filter(t => this.pode(t)), sug = nome ? ts.filter(t => this.casa(t, nome)) : [];
    const li = t => `<button type="button" class="mr-tpl" data-t="${esc(t.id)}" data-n="${esc(norm(t.titulo + ' ' + t.tipo + ' ' + (t.chaves || []).join(' ')))}">${icon('file', 20)}<span>${esc(t.titulo)}</span></button>`;
    const m = UI.modal({ title: 'Novo documento', size: 'lg', body: `<div class="mr-busca mb">${icon('search', 18)}<input type="search" data-q placeholder="Buscar modelo..."></div>${sug.length ? `<div data-g><div class="sec-t">Para ${esc(nome)}</div><div class="mr-tpls">${sug.map(li).join('')}</div></div>` : ''}${DOC_GRUPOS.map(g => { const l = ts.filter(t => this.grupo(t) === g); return l.length ? `<div data-g><div class="sec-t">${esc(g)}</div><div class="mr-tpls">${l.map(li).join('')}</div></div>` : ''; }).join('')}${this.pode({}) ? `<div class="mr-tpls mt"><button type="button" class="mr-tpl" data-t="">${icon('edit', 20)}<span>Documento em branco</span></button></div>` : ''}` });
    m.addEventListener('input', e => { if (!e.target.matches('[data-q]')) return; const q = norm(e.target.value); $$('[data-g]', m).forEach(g => { let v = 0; $$('.mr-tpl', g).forEach(b => { b.hidden = !b.dataset.n.includes(q); if (!b.hidden) v++; }); g.hidden = !v; }); });
    m.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { UI.close(m); this.edit(null, pid, b.dataset.t); } });
  },

  /* ----- editor ----- */
  // motivo: correção de um documento que já saiu do app. campo: abre já no campo que falta
  edit(id, pid, tplId, { motivo = '', campo = '' } = {}) {
    let d;
    if (id) { d = DB.get('documents', id); if (!d || this.barra(d)) return; if (this.congelado(d) || !motivo && this.fechado(d)) return this.ver(id); d = clone(d); }
    else {
      const t = this.modelo(tplId) || { tipo: 'Outro', titulo: 'Documento', texto: '' }; if (this.barra(t)) return;
      const ags = DB.all('appointments').filter(a => a.pacienteId === pid && !['Cancelado', 'Faltou'].includes(a.status)).sort((a, b) => Math.abs(diffDays(todayISO(), a.data)) - Math.abs(diffDays(todayISO(), b.data)));
      const ps = ags.flatMap(a => a.procedimentos || []).map(x => proc(x)?.nome).filter(Boolean);
      d = { pacienteId: pid, tplId: tplId || '', data: todayISO(), tipo: t.tipo, titulo: t.titulo, base: t.texto, campos: {}, assina: t.assina !== undefined ? !!t.assina : DOC_ASSINA_TIPOS.includes(t.tipo), duasVias: t.vias === 2, testemunhas: !!t.testemunhas, procedimento: ps.find(n => this.casa(t, n)) || ps[0] || '',};
      // o que o app já sabe: o dente, quando o plano tem um só para este tratamento, e o horário do atendimento de hoje
      const ds = [...new Set(DB.all('plans').filter(x => x.pacienteId === pid).flatMap(x => x.itens || []).filter(i => i.status !== 'concluido' && i.dente && this.casa(t, i.nome)).map(i => i.dente))], cd = Pront.campos(t.texto).find(c => /^Dente(s|\(s\))?( ou região)?$/.test(c.nome));
      if (ds.length === 1 && cd) d.campos[cd.nome] = ds[0];
      const rg = Pront.campos(t.texto).find(c => !c.ops && /^Regi(ão|ões)\b/.test(c.nome)), rs = rg && Perfil.pode('prontuario') ? [...new Set(Face.pontosDe(DB.all('facemaps').filter(x => x.pacienteId === pid && x.data === d.data && !x.anulado).flatMap(cePts), Face.classe(t.titulo) || Face.classe((t.chaves || []).join(' '))).map(x => x.reg).filter(Boolean))] : []; if (rs.length && !d.campos[rg.nome]) d.campos[rg.nome] = rs.join(', '); // só as regiões do produto deste termo
      if (t.itens?.length) d.itens = clone(t.itens);
      const hs = { comparecimento: ['Hora de chegada', 'Hora de saída'], acompanhante: ['Hora de chegada', 'Hora de saída'], atestado: ['Hora de início', 'Hora de término'] }[t.id];
      if (hs) { const a = ags.filter(x => x.data === d.data).sort((x, y) => (y.fimEm || y.inicioEm || '').localeCompare(x.fimEm || x.inicioEm || ''))[0], h = s => s && Tranca.dia(s) === d.data ? new Date(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '', che = (t.id === 'atestado' ? h(a?.inicioEm) : '') || h(a?.chegouEm) || h(a?.inicioEm), sai = h(a?.fimEm); if (che) d.campos[hs[0]] = che; if (sai && !(che >= sai)) d.campos[hs[1]] = sai; } // chegada registrada na recepção; nunca saída antes da chegada
    }
    const novo = !id; let chave = id || pid + '|' + (tplId || ''), versao = id ? d.atualizadoEm || '' : ''; const rasc = Rasc.ler('documento', chave), mudouLa = !!(rasc && id && rasc._base !== versao); if (rasc) versao = rasc._base || ''; if (rasc) { d = { ...d, ...rasc, pacienteId: d.pacienteId }; delete d._base; }
    const p = pac(d.pacienteId), receita = d.tipo === 'Receituário', atestado = d.tipo === 'Atestado'; if (receita && !d.itens?.length) d.itens = [{}];
    if (receita && d.base != null && !d.base.includes('{{itens}}') && !id && !rasc) d.base = d.base.replace(/Uso:\s*1\.\s*2\.\s*/, '{{itens}}\n\n'); // modelo antigo ou personalizado
    if (receita && !id && !rasc && !d.base.includes('{{itens}}')) d.base = d.base.includes('{{cidade}}') ? d.base.replace('{{cidade}}', '{{itens}}\n\n{{cidade}}') : d.base + '\n\n{{itens}}';
    let modo = d.base == null || (!id && !d.base) ? 'texto' : 'campos';
    const falta = () => { const p = pac(d.pacienteId); return [this.menor(p) && !p.responsavel && 'nome do responsável', this.menor(p) && !p.responsavelCpf && 'CPF do responsável', !this.deMenor(p) && !p.cpf && 'CPF', receita && !p.nascimento && 'nascimento', /\{\{(clinica_doc|contratada)\}\}/.test(d.base || '') && !S().clinica.documento && 'CPF ou CNPJ do consultório (em Configurações)'].filter(Boolean); }, cadastro = falta(), noPac = l => l.some(x => !/Configurações/.test(x));
    const cadTxt = l => `${icon('alert')}<div class="mr-cresce">Falta no cadastro: ${l.join(' e ')}. O espaço sai em branco.</div>${noPac(l) ? '<button type="button" class="btn sm" data-cad>Preencher agora</button>' : ''}`;
    const item = (x, i) => `<div class="mr-rx"><div class="mr-rx-h"><b>${i + 1}</b><button type="button" class="btn icon ghost" data-rx-del="${i}" aria-label="Remover item">${icon('trash', 18)}</button></div><div class="form">${[['nome', 'Medicamento', 'c8'], ['conc', 'Concentração', 'c4'], ['qtd', 'Quantidade', 'c6']].map(([k, l, c]) => `<label class="fld ${c}"><span>${l}</span><input data-skip data-rx="${i}.${k}" value="${esc(x[k] || '')}" ${k === 'nome' ? 'list="mrMeds"' : ''}></label>`).join('')}<label class="fld c6"><span>Via</span><select data-skip data-rx="${i}.via"><option value="">—</option>${DOC_VIAS.map(v => `<option ${x.via === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="fld"><span>Posologia (como usar)</span><textarea data-skip rows="2" data-rx="${i}.pos">${esc(x.pos || '')}</textarea></label></div><div data-rx-sug="${i}">${this.sugere(x, i)}</div></div>`;
    const lado = () => {
      if (modo === 'texto') return `<label class="fld"><span>Texto do documento</span><textarea data-skip data-texto rows="18">${esc(d.base == null ? d.texto : fillTpl(d.base, { ...this.varsDe(d), itens: '{{itens}}', cid_linha: '{{cid_linha}}' }))}</textarea></label><div class="mr-dica small">Os espaços entre <b>[[ ]]</b> continuam para preencher na outra aba.</div>`;
      const cs = Pront.campos(d.base == null ? '' : fillTpl(d.base, this.varsDe(d)));
      const meds = [...new Set(DB.all('documents').flatMap(x => (x.itens || []).map(i => i.nome)).filter(Boolean))].sort(), ult = receita && DB.all('documents').filter(x => x.pacienteId === p.id && x.id !== id && x.itens?.some(i => i.nome)).sort((a, b) => b.data.localeCompare(a.data))[0];
      return `${receita ? `${d.itens.map(item).join('')}<datalist id="mrMeds">${meds.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div class="btns mb"><button type="button" class="btn" data-rx-add>${icon('plus', 18)} Outro medicamento</button>${ult ? `<button type="button" class="btn ghost" data-rx-ult="${ult.id}">${icon('copy', 18)} Repetir receita de ${fmtDate(ult.data)}</button>` : ''}<button type="button" class="btn ghost" data-rx-modelo>${icon('file', 18)} Guardar como modelo</button></div><div class="mr-dica small mb">Antimicrobianos e medicamentos controlados têm regras próprias de receituário. Confira antes de emitir.</div>` : ''}
        <div class="form">${(d.base || '').includes('{{procedimento}}') ? `<label class="fld"><span>Procedimento</span><input data-skip data-proc value="${esc(d.procedimento || '')}"></label>` : ''}${Pront.camposHTML(cs, d.campos)}
        ${atestado && (d.base || '').includes('{{cid_linha}}') ? `<label class="chk"><input type="checkbox" data-skip data-cidok ${d.cidOk ? 'checked' : ''}><span>O paciente concorda em informar o CID neste atestado</span></label><label class="fld c6" data-cidbox ${d.cidOk ? '' : 'hidden'}><span>CID</span><input data-skip data-cid value="${esc(d.cid || '')}"></label>` : ''}</div>
        ${!cs.length && !receita ? '<p class="muted small">Este documento não tem campos para preencher. Para mudar o texto, use “Editar texto”.</p>' : ''}`;
    };
    const ops = `<details class="mr-hist"><summary>${icon('settings', 16)} Opções de impressão e assinatura</summary>${[['assina', 'Precisa da assinatura do paciente ou responsável', this.exige(d)], ['testemunhas', 'Incluir duas testemunhas', d.testemunhas], ['duasVias', 'Imprimir em duas vias', d.duasVias]].map(([k, l, v]) => F.check(l, k, v)).join('')}<div class="mr-dica small">A sua assinatura só sai no papel depois de você tocar em “Assinar” e confirmar que assina como profissional. Sem isso, sai a linha para assinar à mão.${receita || atestado ? ' Quem recebe pode exigir assinatura de próprio punho ou certificado digital.' : ''}</div></details>`;
    const mudaram = motivo && d.pacDados && (t => { this.dados(t, true); return JSON.stringify([t.pacDados, t.clinicaEm]) !== JSON.stringify([d.pacDados, d.clinicaEm]); })({ pacienteId: d.pacienteId });
    const m = UI.modal({ title: (motivo ? 'Corrigir: ' : '') + esc(d.titulo), size: 'xl', guarda: true, body: `${motivo ? `<div class="alert info" data-corr>${icon('history')}<div>O texto que saiu fica guardado no histórico. Motivo da correção: <b>${esc(motivo)}</b>${mudaram ? '<br><b>Os dados do paciente ou do consultório mudaram depois que o documento saiu.</b> A correção usa os de hoje: confira o texto.' : ''}</div></div>` : ''}${receita ? alergiaAlerta(p) : ''}${rasc ? Pront.avisoRasc(`Recuperamos o que você havia começado a preencher.${mudouLa ? ' <b>O documento mudou depois disso:</b> confira tudo antes de salvar.' : ''}`) : ''}${cadastro.length ? `<div class="alert warn" data-falta-cad>${cadTxt(cadastro)}</div>` : ''}<div class="mr-doc"><div><div class="form mb">${F.input('Título', 'titulo', d.titulo, { col: 'c8' })}${F.input('Data', 'data', d.data, { type: 'date', col: 'c4' })}</div>${d.base != null ? `<div class="seg mb" data-modos><button type="button" data-modo="campos">Preencher</button><button type="button" data-modo="texto">Editar texto</button></div>` : ''}<div data-lado></div>${ops}</div><div class="mr-prev"><div class="mr-papel" data-prev></div></div></div>`,
      onClose: () => { if ((!sujo && !rasc) || salvo) return; guardar(); UI.toast('Rascunho guardado neste aparelho. Abra de novo para continuar.'); refresh(); },
      left: id && !motivo ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir este rascunho? Ele ainda não foi impresso, enviado nem assinado.', { danger: true, ok: 'Excluir' })) { const at = DB.get('documents', id); if (at && this.fechado(at)) { UI.toast('Este documento já saiu do app ou foi assinado. Em vez de excluir, use “Anular”.', 'err'); return false; } salvo = true; Rasc.apagar('documento', chave); DB.del('documents', id); refresh(); } else return false; } }] : [],
      actions: [
        // depois de sair do app, o documento não é mais rascunho: a janela passa para a leitura
        { label: 'WhatsApp', icon: 'wa', keep: true, onClick: async () => { if (save() && await this.whats(id) && this.fechado(DB.get('documents', id))) { UI.close(m); this.ver(id); } } },
        { label: 'Imprimir / PDF', icon: 'print', keep: true, onClick: async () => { if (await this.conferir((ler(), d), 'Imprimir') && save() && await this.print(id)) { UI.close(m); this.ver(id); } } },
        { label: motivo ? 'Salvar correção' : 'Salvar', keep: false, onClick: () => { if (!save()) return false; UI.toast(motivo ? 'Correção salva' : 'Documento salvo'); } },
        ...[{ label: 'Assinar', icon: 'pen', cls: 'primary', onClick: async () => { ler(); const f = this.impede(d); if (f.length) { UI.toast('Para assinar, preencha: ' + f.join(', '), 'err'); foca(f[0]); return false; } if (!(await this.conferir(d, 'Assinar', true)) || !save()) return false; setTimeout(() => this.ver(id)); } }],
      ] });
    let sujo = false, salvo = false;
    const foca = n => { if (modo !== 'campos') { modo = 'campos'; desenha(); } const i = $$('[data-campo]', m).find(x => x.dataset.campo === n); i?.closest('.fld')?.scrollIntoView({ block: 'center' }); i?.focus({ preventScroll: true }); };
    const ler = () => {
      const f = F.read(m); d.titulo = f.titulo || d.titulo; d.data = f.data || d.data; d.assina = f.assina; d.testemunhas = f.testemunhas; d.duasVias = f.duasVias;
      const tx = $('[data-texto]', m); if (tx) { if (d.base == null) d.texto = tx.value; else if (tx.dataset.mudou) d.base = tx.value; }
      d.campos = Pront.lerCampos(m, d.campos || {}); $$('[data-rx]', m).forEach(i => { const [n, k] = i.dataset.rx.split('.'); if (d.itens[n]) d.itens[n][k] = i.value.trim(); });
      const pr = $('[data-proc]', m); if (pr) d.procedimento = pr.value.trim(); const ck = $('[data-cidok]', m); if (ck) { d.cidOk = ck.checked; d.cid = ck.checked ? $('[data-cid]', m).value.trim() : ''; }
    };
    const guardar = () => { if (!sujo || salvo) return; ler(); Rasc.guardar('documento', chave, { ...d, _base: versao }); };
    const prev = () => { $('[data-prev]', m).innerHTML = this.html(this.compor(d)); };
    const desenha = () => { $('[data-lado]', m).innerHTML = lado(); $$('[data-modo]', m).forEach(b => b.classList.toggle('on', b.dataset.modo === modo)); prev(); };
    const save = () => {
      ler(); const at = id && DB.get('documents', id); if (at && (this.congelado(at) || !motivo && this.fechado(at))) { sujo = true; salvo = false; guardar(); salvo = true; UI.close(m); refresh(); this.ver(id); return null; } // assinado ou emitido em outro aparelho
      if (d.data > todayISO()) { UI.toast('A data do documento não pode ser depois de hoje', 'err'); $('[name=data]', m).focus(); return null; }
      const tr = this.HORAS.find(([a, b]) => d.campos?.[a] && d.campos?.[b] && d.campos[a] >= d.campos[b]); if (tr && (d.base || '').includes(tr[0])) { UI.toast(`${tr[0]} ${d.campos[tr[0]] > d.campos[tr[1]] ? 'está depois da' : 'é igual à'} ${tr[1].toLowerCase()}`, 'err'); foca(tr[0]); return null; }
      const dias = 'Dias de afastamento', nd = String(d.campos?.[dias] || '').trim(); if (nd && (d.base || '').includes(dias) && !/^[1-9]\d{0,2}(\D|$)/.test(nd)) { UI.toast('Em dias de afastamento, escreva o número de dias', 'err'); foca(dias); return null; }
      d.texto = this.compor(d); if (receita) d.itens = d.itens.filter((x, i) => x.nome || !i); if (!d.criadoEm) d.criadoEm = new Date().toISOString();
      if (!d.criadoPor && novo) d.criadoPor = Pront.autor();
      if (motivo && at) { ['emitido', 'historico'].forEach(k => { if (at[k] === undefined) delete d[k]; else d[k] = clone(at[k]); }); const ch = this.difere(at, d); if (ch.length) { this.dados(d, true); Pront.log(d, 'Documento corrigido', ch, { motivo, antes: { titulo: at.titulo, data: at.data, texto: at.texto } }); } }
      d.emitido = d.emitido || (motivo ? { em: at?.criadoEm || at?.data || '', autor: at?.criadoPor || '', via: 'antigo' } : null);
      const s = DB.put('documents', clone(d)); id = d.id = s.id; salvo = true; Rasc.apagar('documento', chave); chave = id; versao = s.atualizadoEm || ''; refresh(); return s;
    };
    desenha(); Pront.autoRasc(m, guardar); if (campo) foca(campo);
    const zero = $('[data-zero]', m); if (zero) zero.onclick = async () => { if (!(await UI.confirm(novo ? 'Apagar o rascunho e começar do zero?' : 'Apagar o rascunho e voltar ao documento como está salvo?', { danger: true, ok: 'Começar do zero' }))) return; salvo = true; Rasc.apagar('documento', chave); UI.close(m); this.edit(id, pid, tplId, { motivo }); };
    m.addEventListener('input', e => {
      sujo = true; salvo = false; if (e.target.matches('[data-texto]')) e.target.dataset.mudou = 1;
      const c = e.target.dataset?.campo; // produto do estoque: traz lote e validade
      if (c === 'Produto e marca') { const pr = DB.all('products').find(x => x.ativo !== false && x.nome === e.target.value), l = pr && (pr.lotes || []).filter(x => x.qtd > 0).sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9'))[0]; if (l) [['Lote', l.lote], ['Validade', fmtDate(l.validade)]].forEach(([k, v]) => { const i = $(`[data-campo="${k}"]`, m); if (i && v) i.value = v; }); }
      if (e.target.matches('[data-cidok]')) $('[data-cidbox]', m).hidden = !e.target.checked;
      ler(); prev(); if (e.target.dataset?.rx) { const i = +e.target.dataset.rx.split('.')[0], c = $(`[data-rx-sug="${i}"]`, m); if (c) c.innerHTML = this.sugere(d.itens[i] || {}, i); }
    });
    m.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('cad' in b.dataset) return this.completa(d.pacienteId, falta(), () => { const l = falta(), c = $('[data-falta-cad]', m); if (c) l.length ? c.innerHTML = cadTxt(l) : c.remove(); ler(); prev(); });
      if (b.dataset.rxLem) { ler(); const x = d.itens[+b.dataset.rxLem], u = this.usou(x?.nome); if (u) { ['conc', 'qtd', 'via', 'pos'].forEach(k => { if (!x[k] && u.x[k]) x[k] = u.x[k]; }); sujo = true; salvo = false; desenha(); } return; }
      if ('rxModelo' in b.dataset) { ler(); return this.salvaReceita(d); }
      if (b.dataset.modo) { ler(); modo = b.dataset.modo; desenha(); }
      else if ('rxAdd' in b.dataset) { ler(); d.itens.push({}); desenha(); }
      else if (b.dataset.rxDel) { ler(); d.itens.splice(+b.dataset.rxDel, 1); if (!d.itens.length) d.itens = [{}]; sujo = true; desenha(); }
      else if (b.dataset.rxUlt) { ler(); d.itens = clone(DB.get('documents', b.dataset.rxUlt).itens); sujo = true; desenha(); }
    });
  },
  // como a doutora receitou este remédio da última vez. O app nunca inventa dose: só repete o que ela já escreveu, e só quando ela toca
  usou(nome) { const n = norm(nome || '').trim(); if (n.length < 3) return null; return DB.all('documents').filter(d => !d.anulado && d.tipo === 'Receituário').sort((a, b) => (b.data + (b.criadoEm || '')).localeCompare(a.data + (a.criadoEm || ''))).flatMap(d => (d.itens || []).filter(x => norm(x.nome || '').trim() === n && (x.pos || x.conc || x.qtd)).map(x => ({ x, data: d.data })))[0] || null; },
  sugere(x, i) { if (x.pos) return ''; const u = this.usou(x.nome); return u ? `<button type="button" class="btn mr-lem" data-rx-lem="${i}">${icon('history', 18)}<span>Usar como em ${fmtDate(u.data)}: ${esc([u.x.conc, u.x.qtd, u.x.via, u.x.pos].filter(Boolean).join(' · '))}</span></button>` : ''; },
  salvaReceita(d) {
    const its = (d.itens || []).filter(x => x.nome); if (!its.length) return UI.toast('Inclua ao menos um medicamento', 'err');
    UI.modal({ title: 'Guardar como modelo', size: 'sm', body: `<div class="form">${F.input('Nome do modelo', 'nome', '', { ph: 'Ex.: Pós-operatório' })}</div><p class="small muted">Guarda os medicamentos e a posologia desta receita, sem os dados do paciente. Aparece em “Novo documento”, em Meus modelos.</p>`, actions: [{ label: 'Cancelar' }, { label: 'Guardar', cls: 'primary', onClick: m => { const n = F.read(m).nome?.trim(); if (!n) { UI.toast('Dê um nome ao modelo', 'err'); return false; } const b = this.modelo('receita') || {}; S().docs.push({ id: uid(), grupo: 7, tipo: 'Receituário', titulo: 'Receituário: ' + n, texto: b.texto || 'Paciente: {{paciente}}\n\n{{itens}}', itens: clone(its) }); saveS(); UI.toast('Modelo guardado'); } }] });
  },
  // o que falta no cadastro, preenchido sem sair do documento
  completa(pid, falta, fim) {
    const p = pac(pid), tem = re => falta.some(x => re.test(x));
    UI.modal({ title: 'Completar o cadastro', size: 'sm', body: `<div class="form">${tem(/nome do respons/) ? F.input('Nome do responsável', 'responsavel', p.responsavel || '') : ''}${tem(/CPF do respons/) ? F.input('CPF do responsável', 'responsavelCpf', '', { attrs: 'inputmode="numeric" oninput="this.value=maskCPF(this.value)"' }) : ''}${tem(/^CPF$/) ? F.input('CPF do paciente', 'cpf', '', { attrs: 'inputmode="numeric" oninput="this.value=maskCPF(this.value)"' }) : ''}${tem(/^nascimento$/) ? F.input('Data de nascimento', 'nascimento', '', { type: 'date' }) : ''}</div>`, actions: [{ label: 'Cancelar' }, { label: 'Salvar no cadastro', cls: 'primary', onClick: m => {
      const f = F.read(m), n = clone(pac(pid)), ruim = ['responsavelCpf', 'cpf'].find(k => f[k] && !cpfValido(f[k])); if (ruim) { UI.toast('Confira o CPF: os números não batem', 'err'); $(`[name=${ruim}]`, m).focus(); return false; } if (f.nascimento > todayISO()) { UI.toast('A data de nascimento não pode ser depois de hoje', 'err'); return false; }
      const outro = f.cpf && DB.all('patients').find(x => x.id !== pid && digits(x.cpf) === digits(f.cpf)); if (outro) { UI.toast('Este CPF já está no cadastro de ' + outro.nome, 'err'); return false; }
      let mud = false; Object.keys(f).forEach(k => { const v = String(f[k] || '').trim(); if (v && !n[k]) { n[k] = v; mud = true; } }); if (mud) { DB.put('patients', n); refresh(); } setTimeout(fim); } }] });
  },
  // rascunhos de documentos novos, ainda não salvos, deste paciente
  rascunhos: pid => Object.keys(localStorage).filter(k => k.startsWith(`cs_rasc|documento|${pid}|`)).map(k => ({ tpl: k.split('|').slice(3).join('|'), d: Rasc.ler('documento', k.split('|').slice(2).join('|')) })).filter(x => x.d),
  // sobrou texto de um documento que foi assinado antes de salvar: mostra e oferece virar documento novo
  sobra(id) {
    const f = Rasc.ler('documento', id), d = DB.get('documents', id); if (!f || !d) return; const tx = this.compor({ ...d, ...f });
    if (tx === d.texto && f.titulo === d.titulo && f.data === d.data) return Rasc.apagar('documento', id);
    UI.modal({ title: 'Texto que não entrou no documento', size: 'lg', body: `<p class="mt0">Você tinha começado a mudar “${esc(d.titulo)}”, mas ele ${d.anulado ? 'foi anulado' : this.congelado(d) ? 'foi assinado' : 'já tinha saído do app'} antes de você salvar. O documento não foi alterado. Este é o seu texto:</p><div class="mr-resumo prewrap" data-sobra>${esc(tx)}</div>`,
      left: [{ label: 'Descartar', icon: 'trash', cls: 'ghost', onClick: async () => { if (!(await UI.confirm('Apagar este texto? Não dá para recuperar.', { danger: true, ok: 'Apagar' }))) return false; Rasc.apagar('documento', id); } }],
      actions: [{ label: 'Decidir depois' }, ...(this.congelado(d) ? [] : [{ label: 'Corrigir o documento', icon: 'edit', onClick: () => { setTimeout(() => this.corrigir(id)); } }]), { label: 'Virar documento novo', icon: 'copy', cls: 'primary', onClick: () => {
        const n = { emitido: null, pacienteId: d.pacienteId, criadoEm: new Date().toISOString(), criadoPor: Pront.autor(), texto: tx }; ['tplId', 'tipo', 'titulo', 'data', 'assina', 'base', 'campos', 'itens', 'cid', 'cidOk', 'procedimento', 'duasVias', 'testemunhas', 'semAssinProf'].forEach(k => { const v = f[k] ?? d[k]; if (v !== undefined) n[k] = clone(v); });
        const s = DB.put('documents', n); Rasc.apagar('documento', id); while ($('#modals .overlay')) UI.close(); refresh(); this.edit(s.id);
      } }] });
  },
  async conferir(d, acao, assinar) {
    const f = this.faltam(d), esc_ = f.filter(c => c.marca), rec = d.tipo === 'Receituário' && !d.itens?.some(x => x.nome);
    if (rec) { UI.toast('Inclua ao menos um medicamento', 'err'); return false; }
    if (assinar && esc_.length) { UI.toast('Marque a escolha em: ' + esc_[0].nome, 'err'); return false; }
    if (!f.length) return true;
    return UI.confirm(`Ainda em branco: <b>${f.map(c => esc(c.nome)).join(', ')}</b>.${assinar ? ' Depois da assinatura não dá mais para preencher.' : ' Sai uma linha para completar à mão.'}`, { ok: acao + ' assim mesmo', title: 'Campos em branco' });
  },

  /* ----- leitura e assinatura ----- */
  signatarios(d) {
    const p = this.quem(d), a = d.assinaturas || {}, rep = d.pacDados ? d.pacDados.rep : this.adultoRep(p) ? 'legal' : this.menor(p) ? 'menor' : '', menor = !!rep, l = [], rp = rep === 'legal' ? 'Representante legal' : 'Responsável legal';
    const k = a.responsavel ? 'responsavel' : a.paciente ? 'paciente' : menor ? 'responsavel' : 'paciente';
    if (this.exige(d) || d.assinatura) l.push({ k, papel: d.tipo === 'Contrato' ? 'Contratante' + (k === 'responsavel' && rep === 'legal' ? ', por representante legal' : '') : k === 'responsavel' ? rp : 'Paciente', nome: a[k]?.nome || (k === 'responsavel' ? this.respNome(p) : p.nome) || '', doc: a[k]?.doc || (k === 'responsavel' ? p.responsavelCpf : p.cpf) || '', img: a[k]?.img || d.assinatura || '', em: a[k]?.em || d.assinadoEm || '' });
    const pf = d.prof || this.profAtual(); // a assinatura cadastrada nunca entra sozinha: só com o ato da profissional, guardado em assinaturas.profissional
    l.push({ k: 'profissional', papel: d.tipo === 'Contrato' ? 'Contratada' : 'Profissional', nome: a.profissional?.nome || pf.nome, doc: a.profissional?.doc || pf.cro, img: a.profissional?.img || '', em: a.profissional?.em || '' });
    if (d.testemunhas) ['testemunha1', 'testemunha2'].forEach((t, i) => l.push({ k: t, papel: 'Testemunha ' + (i + 1), nome: a[t]?.nome || '', doc: a[t]?.doc || '', img: a[t]?.img || '', em: a[t]?.em || '' }));
    return l;
  },
  conteudo: d => [d.pacienteId, d.titulo, d.data, d.texto],
  async congelar(d) {
    if (d.congeladoEm) return; if (!this.fechado(d)) d.texto = this.compor(d); if (!this.congelado(d)) this.dados(d); d.congeladoEm = new Date().toISOString(); d.prof = d.prof || this.profAtual(); d.codigo = await Pront.sha(this.conteudo(d)); d.assinaturas = d.assinaturas || {};
  },
  ver(id) {
    const d0 = DB.get('documents', id), p = pac(d0.pacienteId); if (this.barra(d0)) return;
    const corpo = () => {
      const d = DB.get('documents', id), [st, cl] = this.situacao(d), ro = !!d.anulado || !!d.papelEm;
      return `<div class="btns mb"><span class="pill ${cl}">${st}</span><span class="muted small">${fmtDate(d.data)} · ${esc(p.nome)}</span></div>${d.anulado ? `<div class="mr-adendo err"><b>Anulado em ${Pront.fmtHora(d.anulado.em)}</b> por ${esc(d.anulado.autor)}. Motivo: ${esc(d.anulado.motivo)}</div>` : ''}
        ${this.fechado(d) && !this.congelado(d) ? `<div class="alert info" data-emitido>${icon('lock')}<div>${d.emitido?.em && d.emitido.via !== 'antigo' ? `${d.emitido.via === 'whatsapp' ? d.tipo === 'Orientações' ? 'Texto enviado por WhatsApp' : 'Aviso enviado por WhatsApp' : 'Impresso'} em ${Pront.fmtHora(d.emitido.em)} por ${esc(d.emitido.autor)}.` : 'Este documento é de outro dia e pode já ter sido entregue.'} O texto está guardado como saiu. Para mudar, use “Corrigir”.</div></div>` : ''}${this.corrigidoHTML(d)}
        <div class="mr-papel"><h1>${esc(d.titulo)}</h1>${this.html(this.fechado(d) ? d.texto : this.compor(d))}</div>
        <div class="sec-t mt">Assinaturas</div>${!this.congelado(d) ? '<p class="muted small">Leia o documento com o paciente. A partir da primeira assinatura, o texto não pode mais ser alterado.</p>' : ''}
        ${this.signatarios(d).map(s => `<div class="mr-sigbox"><div><b>${s.papel}</b>${s.k.startsWith('test') && !s.img && !ro ? `<div class="mr-test"><input data-skip data-tn="${s.k}" placeholder="Nome completo"><input data-skip data-td="${s.k}" inputmode="numeric" placeholder="CPF" oninput="this.value=maskCPF(this.value)"></div>` : `<div class="small muted">${esc(s.nome || 'Sem nome no cadastro')}${s.doc ? ' · ' + esc(s.doc) : ''}</div>`}${s.em ? `<div class="tiny muted">${Pront.fmtHora(s.em)}</div>` : ''}</div>${s.img ? `<img src="${esc(s.img)}" alt="Assinatura">` : ro ? '' : s.k === 'profissional' && Perfil.recepcao() ? '<span class="small muted">A profissional assina depois, com a senha dela</span>' : `<button type="button" class="btn ${s.k === 'paciente' || s.k === 'responsavel' ? 'primary' : ''}" data-ass="${s.k}">${icon('pen', 18)} ${s.k === 'profissional' ? 'Assino agora como profissional' : 'Assinar'}</button>`}</div>`).join('')}
        ${this.pendente(d) ? `<button type="button" class="btn ghost" data-papel>${icon('file', 18)} Foi assinado em papel</button>` : ''}${d.papelEm ? `<p class="small muted">Registrado como assinado em papel em ${Pront.fmtHora(d.papelEm)}. Guarde a via original.</p>` : ''}
        ${d.codigo ? `<div class="small muted mt">Texto congelado em ${Pront.fmtHora(d.congeladoEm)} · Código de conferência ${esc(d.codigo)} <span data-conf></span></div>` : ''}${Tranca.registro(d) ? `<div class="small muted">${esc(Tranca.registro(d))}</div>` : ''}${(d.historico || []).length ? Pront.historicoHTML(d) : ''}`;
    };
    // depois de sair do app pela primeira vez, a janela é refeita: sai o "Editar" e entram "Corrigir" e "Anular"
    const sai = async f => { const era = this.fechado(DB.get('documents', id)); if (await f() && !era && this.fechado(DB.get('documents', id))) { UI.close(m); this.ver(id); } };
    const m = UI.modal({ title: esc(d0.titulo), size: 'lg', body: `<div data-corpo>${corpo()}</div>`, left: d0.anulado ? [] : this.fechado(d0) ? [{ icon: 'prontAnular', label: 'Anular', cls: 'ghost', keep: true, onClick: () => { Pront.anular(id, 'documents', () => this.refletir(id)); } }, ...(this.congelado(d0) ? [] : [{ icon: 'edit', label: 'Corrigir', cls: 'ghost', keep: true, onClick: () => { this.congelado(DB.get('documents', id)) ? UI.toast('Documento assinado: use “Copiar” para corrigir', 'err') : this.corrigir(id); } }])] : [{ icon: 'edit', label: 'Editar', cls: 'ghost', keep: true, onClick: () => { if (this.congelado(DB.get('documents', id))) return UI.toast('Documento assinado: use “Copiar” para corrigir', 'err'); UI.close(m); this.edit(id); } }],
      actions: [{ label: 'Copiar', icon: 'copy', keep: true, onClick: () => { UI.close(m); this.copiar(id); } }, { label: 'WhatsApp', icon: 'wa', keep: true, onClick: () => { sai(() => this.whats(id)); } }, { label: 'Imprimir / PDF', icon: 'print', cls: 'primary', keep: true, onClick: () => { sai(() => this.print(id)); } }, { label: 'Assinar', icon: 'pen', cls: 'primary mr-assina', keep: true, onClick: () => { $('[data-ass]:not([data-ass^=test])', m)?.click(); } }] });
    // o botão em destaque é o próximo passo: assinar, enquanto falta assinatura; depois, imprimir
    const passo = () => { if (this.congelado(DB.get('documents', id))) $$('.modal-f button', m).forEach(b => { if (b.textContent.trim() === 'Editar') b.remove(); }); const as = $('.modal-f .mr-assina', m), im = as.previousElementSibling, alvo = $('[data-ass]:not([data-ass^=test])', m); as.hidden = !alvo; im.classList.toggle('primary', !alvo); if (alvo) as.lastChild.textContent = ' ' + ({ paciente: 'Paciente assina', responsavel: 'Responsável assina', profissional: 'Assinar como profissional' }[alvo.dataset.ass] || 'Assinar'); };
    passo(); const conf = () => { const d = DB.get('documents', id); if (d?.codigo) Pront.confere(d, this.conteudo).then(ok => { const el = $('[data-conf]', m); if (el) el.innerHTML = Pront.confHTML(ok); }); };
    const redesenha = () => { const v = $$('[data-tn],[data-td]', m).map(i => [i.dataset.tn ? `[data-tn="${i.dataset.tn}"]` : `[data-td="${i.dataset.td}"]`, i.value]); $('[data-corpo]', m).innerHTML = corpo(); v.forEach(([s, x]) => { const i = $(s, m); if (i) i.value = x; }); passo(); conf(); refresh(); };
    conf(); if (this.fechado(d0)) this.sobra(id);
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-ass]'), an = e.target.closest('[data-antes]');
      if (an) { const h = DB.get('documents', id).historico[+an.dataset.antes]; UI.modal({ title: 'Como era antes da correção', size: 'lg', body: `<p class="small muted mt0">Versão válida até ${Pront.fmtHora(h.em)}, quando foi corrigida por ${esc(h.autor)}.</p><div class="mr-papel"><h1>${esc(h.antes.titulo)}</h1>${this.html(h.antes.texto)}</div>`, actions: [{ label: 'Fechar' }] }); }
      if (b) {
        if (b.dataset.ass === 'profissional' && Perfil.recepcao()) return;
        const dx = DB.get('documents', id);
        if (!this.congelado(dx)) {
          const f = this.impede(dx); if (f.length) { if (await UI.confirm(`Para assinar, falta preencher: <b>${esc(f.join(', '))}</b>.`, { title: 'Ainda não dá para assinar', ok: 'Preencher agora' })) { if (this.fechado(dx)) this.corrigir(id, f[0]); else { UI.close(m); this.edit(id, null, null, { campo: f[0] }); } } return; }
          if (dx.data > todayISO()) return UI.toast('A data do documento não pode ser depois de hoje. Corrija antes de assinar', 'err');
          if (!(await this.alergiaOk(dx, 'Assinar'))) return;
        }
        const k = b.dataset.ass, s = this.signatarios(DB.get('documents', id)).find(x => x.k === k); let nome = s.nome, doc = s.doc;
        if (k.startsWith('test')) { nome = $(`[data-tn="${k}"]`, m).value.trim(); doc = $(`[data-td="${k}"]`, m).value.trim(); if (!nome) return UI.toast('Informe o nome da testemunha', 'err'); }
        if (k === 'responsavel' && !nome) return UI.toast('Cadastre o responsável na ficha do paciente', 'err');
        const prof = k === 'profissional', cad = prof && S().clinica.assinatura; if (cad && !(await UI.confirm(`Você assina este documento agora, como <b>${esc([nome, doc].filter(Boolean).join(' · '))}</b>? Entra a sua assinatura cadastrada, com a data e a hora.`, { title: 'Assinar como profissional', ok: 'Assino agora' }))) return;
        const img = cad || await signaturePad('Assinatura de ' + esc(nome)); if (!img) return;
        const d = clone(DB.get('documents', id)); await this.congelar(d); const em = new Date().toISOString();
        (d.assinaturas = d.assinaturas || {})[k] = { nome, doc, img, em, ...(prof ? { autor: Pront.autor() } : {}) }; const dele = k === 'paciente' || k === 'responsavel'; if (dele) { d.assinatura = img; d.assinadoEm = em; }
        DB.put('documents', d); if (dele) this.refletir(id); UI.toast('Assinatura registrada'); redesenha();
      }
      if (e.target.closest('[data-papel]') && await UI.confirm('Confirma que a via em papel foi assinada? O texto do app ficará congelado.', { ok: 'Confirmar' })) { const d = clone(DB.get('documents', id)); await this.congelar(d); d.papelEm = new Date().toISOString(); DB.put('documents', d); this.refletir(id); redesenha(); }
    });
  },
  /* A escolha assinada (LGPD e uso de imagem) aparece também na ficha do paciente */
  refletir(id) {
    const d = DB.get('documents', id), p = pac(d.pacienteId), vale = this.assinado(d) && !d.anulado; if (!p || !vale && !d.anulado) return;
    if (d.tplId === 'lgpd') {
      p.lgpd = vale || DB.all('documents').some(x => x.pacienteId === p.id && x.tplId === 'lgpd' && this.assinado(x) && !x.anulado);
      // escolhas do termo: em branco não mexe no que já está no cadastro
      if (vale) [['Conversar sobre o tratamento por WhatsApp', 'waOk'], ['Mensagens de novidades e campanhas', 'mktOk'], ['Lembretes de retorno e manutenção', 'manutOk']].forEach(([c, k]) => { const v = { 'AUTORIZO': 'S', 'NÃO AUTORIZO': 'N' }[d.campos?.[c]]; if (!v) return; p[k] = v; p[k + 'Em'] = Tranca.dia(d.assinadoEm || d.papelEm); if (k === 'waOk' && v === 'S') p.aceitaWhats = true; });
    } else if (this.ehImagem(d) || this.ehRetirada(d)) {
      const im = this.imagem(p), antes = p.usoImagem; if (!im) return;
      if (im.sim) p.autorizaImagem = { data: im.data, assinadaEm: im.em, divulgacao: im.divulgacao, rosto: im.rosto, texto: im.texto, assinatura: im.assinatura, docId: im.docId };
      else if (p.autorizaImagem?.data && !p.autorizaImagem.revogadaEm) p.autorizaImagem = { ...p.autorizaImagem, revogadaEm: todayISO(), porDoc: im.docId || d.id };
      p.usoImagem = im.sim && im.divulgacao; if (!!antes !== p.usoImagem) p.usoImagemEm = todayISO();
    } else return;
    DB.put('patients', p);
  },
  /* Uso de imagem: vale a decisão mais recente entre autorização, negativa, retirada e cancelamento, venha de Documentos ou da aba Fotos.
     Autorização anulada conta como "não" na data dela: uma autorização mais nova continua valendo. */
  ehRetirada: d => d.tplId === 'revogacao' || /(retirada|revogacao|cancelamento) d[aeo]s? (consentimento|autorizacao)/.test(norm(d.titulo)),
  ehImagem: d => d.tplId === 'imagem' || d.tplId !== 'lgpd' && !Docs.ehRetirada(d) && /uso d[ae] imagem/.test(norm(d.titulo)),
  // a retirada só não alcança a imagem quando o texto diz, com clareza, que é de outra coisa
  tiraImagem(d) { const t = norm(['Documento e data', 'O que está sendo retirado'].map(k => d.campos?.[k] || '').join(' ')); return /imagem|imagens|foto|video|rede|divulga|publica|instagram/.test(t) || !/tratamento|procedimento|aplicacao|cirurgia|tcle|toxina|preenchimento|mensage|whats|lgpd|dados|contrato/.test(t); },
  imagem(p) {
    const ev = [], a = p.autorizaImagem || {}, CD = 'Divulgação em redes sociais e site';
    DB.all('documents').filter(d => d.pacienteId === p.id && this.assinado(d)).forEach(d => {
      const em = d.assinadoEm || d.papelEm || d.data, c = d.campos || {};
      if (this.ehRetirada(d)) { if (!d.anulado && this.tiraImagem(d)) ev.push({ em, sim: false, como: 'retirada', docId: d.id }); return; }
      if (!this.ehImagem(d)) return;
      const livre = !d.imagem && d.tplId !== 'imagem' && !(CD in c), divulgacao = d.imagem ? !!d.imagem.divulgacao : livre ? /autorizo tambem a publicacao/.test(norm(d.texto)) : c[CD] === 'AUTORIZO', sim = !!d.imagem || livre || divulgacao || c['Uso em ensino e ciência'] === 'AUTORIZO';
      if (sim || !d.anulado) ev.push({ em, sim: sim && !d.anulado, como: d.anulado ? 'anulada' : 'nao', divulgacao, rosto: d.imagem ? d.imagem.rosto || '' : c['Rosto identificável'] || '', texto: d.texto, assinatura: d.assinatura || '', docId: d.id });
    });
    const da = a.assinadaEm || a.data || '';
    if (a.data && !ev.some(e => a.docId && e.docId === a.docId || e.em === da)) ev.push({ em: da, sim: true, divulgacao: !!a.divulgacao, rosto: a.rosto || '', texto: a.texto || '', assinatura: a.assinatura || '' });
    if (a.canceladaEm) ev.push({ em: a.canceladaEm, sim: false, como: 'retirada' });
    else if (a.revogadaEm && !a.porDoc) ev.push({ em: Tranca.dia(da) >= a.revogadaEm ? da + '~' : a.revogadaEm, sim: false, como: 'retirada', dia: a.revogadaEm });
    const u = ev.sort((x, y) => x.em < y.em ? -1 : x.em > y.em ? 1 : 0).pop(); return u ? { ...u, data: u.dia || Tranca.dia(u.em) } : null;
  },
  copiar(id) {
    const o = DB.get('documents', id); if (this.barra(o)) return; const n = { emitido: null, pacienteId: o.pacienteId, tplId: o.tplId || '', data: todayISO(), tipo: o.tipo, titulo: o.titulo, texto: o.texto, assina: this.exige(o), criadoEm: new Date().toISOString() };
    ['base', 'campos', 'itens', 'cid', 'cidOk', 'procedimento', 'duasVias', 'testemunhas', 'semAssinProf'].forEach(k => { if (o[k] !== undefined) n[k] = clone(o[k]); });
    n.criadoPor = Pront.autor(); const s = DB.put('documents', n); refresh(); UI.toast('Cópia criada, sem assinaturas'); this.edit(s.id);
  },
  async whats(id) {
    let d = DB.get('documents', id); const p = pac(d.pacienteId); if (this.barra(d) || d.data > todayISO() && !this.fechado(d) && (UI.toast('A data do documento não pode ser depois de hoje', 'err'), true) || !this.fechado(d) && !this.pendente(d) && !(await this.conferir(d, 'Enviar')) || !(await this.alergiaOk(d, 'Enviar')) || !(await Fin.waOk(p))) return false;
    // só as orientações vão escritas na mensagem. Nos outros, a mensagem é um aviso: o documento não saiu, e continua aberto
    if (d.tipo === 'Orientações' && !this.pendente(d)) d = this.emitir(id, 'whatsapp');
    else if (!this.congelado(d)) { const n = clone(DB.get('documents', id)); Pront.log(n, this.pendente(d) ? 'Aviso por WhatsApp: documento aguardando assinatura' : 'Aviso por WhatsApp: documento pronto, perguntando como entregar'); d = DB.put('documents', n); refresh(); if (!this.pendente(d)) UI.toast('A mensagem só pergunta como entregar. Para enviar o arquivo, use “Imprimir / PDF”.'); }
    const oi = `Olá, ${(this.menor(p) && this.respNome(p) || p.nome).split(' ')[0]}! Aqui é da ${S().clinica.nome}. `;
    openWA(p.celular || '', oi + (d.tipo === 'Orientações' ? `Seguem as suas orientações:\n\n${d.texto}` : this.pendente(d) ? 'Há um documento do seu atendimento aguardando leitura e assinatura. Se preferir, chegue alguns minutos antes para ler com calma e tirar dúvidas.' : 'Seu documento está pronto. Posso enviar o arquivo por aqui ou deixar a via impressa no consultório?')); return true;
  },

  /* ----- apresentação ----- */
  html(t) {
    let li = false; const out = []; const fecha = () => { if (li) { out.push('</ul>'); li = false; } };
    String(t || '').split('\n').forEach(l => {
      const x = l.trim();
      if (x.startsWith('• ')) { if (!li) { out.push('<ul>'); li = true; } out.push(`<li>${esc(x.slice(2))}</li>`); return; }
      fecha(); if (!x) { out.push('<div class="mr-sp"></div>'); return; }
      if (x.length < 90 && /[A-ZÀ-Ý]{3}/.test(x) && x === x.toUpperCase() && !/^\(/.test(x) && !/_{4}/.test(x)) { out.push(`<h4>${esc(x)}</h4>`); return; }
      const c = x.match(/^((?:CLÁUSULA .+? — [^.:]+[.:])|(?:(?:CONTRATANTE(?: \([^)]*\))?|CONTRATADA|CONTRATANTE E PACIENTE|PACIENTE|Paciente|Nascimento|CPF|Responsável legal|Representante legal|Data|Endereço|CID):)|(?:\d+\. .{2,90}(?= — |$)))(.*)$/);
      out.push(`<p>${c ? `<b>${esc(c[1])}</b>${esc(c[2])}` : esc(l)}</p>`);
    });
    fecha(); return out.join('');
  },
  // a via que sai depois de corrigida diz que foi corrigida
  corrigidoHTML(d) {
    const h = d.historico || [], i = h.map(x => !!x.motivo).lastIndexOf(true); if (i < 0) return ''; const u = h[i], a = h.slice(0, i).filter(x => x.via).pop()?.em || d.emitido?.em;
    return `<p class="mr-pad" data-corrigido><b>Documento corrigido em ${Pront.fmtHora(u.em)} por ${esc(u.autor)}.</b> Motivo: ${esc(u.motivo)}${/[.!?]$/.test(u.motivo) ? '' : '.'} Esta via substitui a anterior${a ? `, ${d.emitido?.via === 'antigo' ? 'de' : 'que saiu em'} ${a.length > 10 ? Pront.fmtHora(a) : fmtDate(a)}` : ''}.</p>`;
  },
  corpoImpresso(d, rotulo = '', pe = '') {
    const sig = this.signatarios(d).map(s => ({ ...s, doc: s.doc && s.k !== 'profissional' ? 'CPF ' + s.doc : s.doc }));
    // os últimos parágrafos andam junto com as assinaturas: nunca sai folha só de assinatura
    const tx = this.html(this.fechado(d) ? d.texto : this.compor(d)), cs = [...tx.matchAll(/<(?:p|h4|ul)>/g)].map(x => x.index), ult = tx.lastIndexOf('<h4>'), corte = ult > 0 && cs.filter(x => x >= ult).length <= 10 ? ult : cs.length > 4 ? cs[cs.length - 3] : 0, assin = Pront.sigHTML(sig.slice(0, 2)) + (sig.length > 2 ? Pront.sigHTML(sig.slice(2)) : '');
    return `${rotulo ? `<p class="mr-pobs">${esc(rotulo)}</p>` : ''}<h1>${esc(d.titulo)}</h1>${d.anulado ? `<p class="mr-panul"><b>DOCUMENTO ANULADO</b> em ${Pront.fmtHora(d.anulado.em)} por ${esc(d.anulado.autor)}. Motivo: ${esc(d.anulado.motivo)}</p>` : ''}${this.corrigidoHTML(d)}<div class="mr-ptxt">${tx.slice(0, corte)}<div class="mr-pfim">${tx.slice(corte)}${assin}${d.codigo ? `<p class="mr-pobs">Texto congelado em ${Pront.fmtHora(d.congeladoEm)} · Código de conferência ${esc(d.codigo)}${Pront.ruim(d) ? '. <b>CONTEÚDO DIFERENTE DO ASSINADO</b>' : ''}</p>` : ''}${Tranca.registro(d) ? `<p class="mr-pobs">${esc(Tranca.registro(d))}</p>` : ''}${pe}</div></div>`;
  },
  // remédio da receita contra a alergia anotada na anamnese: por palavra e pelas famílias mais comuns. É só um lembrete, não uma conferência completa
  // cada palavra vale como começo de palavra; com $ no fim, só a palavra inteira ("sulfa" não é "sulfato ferroso")
  FAMILIAS: [
    ['penicilina', 'amoxicilina', 'ampicilina', 'amoxil', 'amoxi$', 'clavulan', 'clavulin', 'benzetacil', 'bezetacil', 'benzatina', 'despacilina', 'benzilpenicilina', 'oxacilina', 'piperacilina', 'novamox', 'sigma clav'],
    ['cefalosporina', 'cefalexina', 'cefadroxil', 'cefuroxima', 'ceftriaxona', 'cefaclor', 'cefazolina', 'cefixima', 'cefepima', 'cefalotina', 'keflex', 'keflin', 'zinnat', 'rocefin'],
    ['anti-inflamatorio', 'antiinflamatorio', 'antinflamatorio', 'anti inflamatorio', 'aine$', 'aines$', 'aas$', 'aspirina', 'acetilsalicilico', 'salicilato', 'ibuprofeno', 'nimesulida', 'nisulid', 'diclofenaco', 'aceclofenaco', 'cetoprofeno', 'dexcetoprofeno', 'flurbiprofeno', 'loxoprofeno', 'naproxeno', 'cetorolaco', 'meloxicam', 'piroxicam', 'tenoxicam', 'lornoxicam', 'celecoxibe', 'etoricoxibe', 'mefenamico', 'alivium', 'advil', 'buscofem', 'cataflam', 'voltaren', 'toragesic', 'toradol', 'deocil', 'profenid', 'arcoxia', 'celebra$', 'feldene', 'tilatil', 'ponstan', 'melhoral', 'doril$', 'sonrisal', 'somalgin', 'torsilax', 'tandrilax'],
    ['dipirona', 'metamizol', 'novalgina', 'dorflex', 'anador', 'lisador', 'neosaldina', 'buscopan composto', 'magnopyrol', 'maxiliv', 'sedalgina', 'mirador$'],
    ['sulfa$', 'sulfas$', 'sulfonamida', 'sulfametoxazol', 'sulfadiazina', 'sulfassalazina', 'bactrim', 'trimetoprima', 'infectrin'],
    ['macrolideo', 'azitromicina', 'claritromicina', 'eritromicina', 'espiramicina', 'zitromax', 'astro$'], ['paracetamol', 'tylenol', 'acetaminofeno', 'tylex', 'paco$'], ['clindamicina', 'dalacin'], ['metronidazol', 'flagyl', 'periodontil'], ['corticoide', 'corticosteroide', 'dexametasona', 'decadron', 'prednisona', 'prednisolona', 'betametasona', 'celestone', 'triancinolona', 'triancil', 'omcilon', 'oncilon', 'hidrocortisona', 'deflazacort', 'diprospan', 'meticorten', 'predsim'], ['codeina', 'tramadol', 'tramal', 'tylex', 'paco$', 'opioide', 'morfina'],
    ['anestesi', 'lidocaina', 'xilocaina', 'xylocaina', 'lidogel', 'lidial', 'alphacaine', 'prilocaina', 'citanest', 'citocaina', 'mepivacaina', 'scandicaine', 'mepiadre', 'articaina', 'articaine', 'septanest', 'bupivacaina', 'neocaina', 'ropivacaina', 'tetracaina', 'benzocaina', 'benzotop', 'procaina', 'novocaina', 'emla$', 'dermomax'],
    ['iodo$', 'iodado', 'iodeto', 'iodoformio', 'iodopovidona', 'pvpi$', 'pvp-i', 'povidona', 'povidine', 'betadine'],
    ['tetraciclina', 'doxiciclina', 'minociclina', 'limeciclina', 'oxitetraciclina', 'vibramicina', 'tetralysal', 'terramicina'],
    ['quinolona', 'fluorquinolona', 'fluoroquinolona', 'ciprofloxacin', 'cipro$', 'levofloxacin', 'norfloxacin', 'moxifloxacin', 'ofloxacin', 'gemifloxacin', 'tavanic', 'avalox'],
    ['clorexidina', 'clorhexidina', 'chlorhexidine', 'periogard', 'perioxidin', 'noplak', 'riohex', 'merthiolate', 'periotrat'],
    ['latex', 'borracha', 'luva', 'preservativo'],
  ],
  // grupos parecidos: quem reage a um pode reagir ao outro
  CRUZADA: [['penicilina', 'cefalosporina']],
  // "antibiótico", sem dizer qual: vale para todos
  ANTIBIOTICOS: ['penicilina', 'cefalosporina', 'sulfa$', 'macrolideo', 'clindamicina', 'metronidazol', 'tetraciclina', 'quinolona'],
  // o que há no documento contra a alergia (ou a reação à anestesia) anotada, inclusive o "sim" de antes ainda não conferido. Lê os itens e o texto escrito à mão
  _tem(t, w) { return t.match(new RegExp('(^|[^a-z])(' + w.replace(/\$$/, '').replace(/[^a-z0-9 -]/g, '') + (w.endsWith('$') ? ')(?![a-z])' : '[a-z]*)'), 'g')) || []; },
  // igual ou com erro de digitação em nome comprido (Anam.perto). Só para nome de remédio e para a alergia, nunca para o texto corrido
  _acha(t, w) { const a = this._tem(t, w); return a.length || w.endsWith('$') || w.length < 7 || /[^a-z]/.test(w) ? a : (t.match(/[a-z]{6,}/g) || []).filter(x => !/^periodonta/.test(x) && Anam.perto(x, w)); },
  familiasDe(al) { const l = this.FAMILIAS.filter(f => f.some(w => this._acha(al, w).length)); return this._acha(al, 'antibiotico').length && !l.some(f => this.ANTIBIOTICOS.includes(f[0])) ? [...l, ...this.FAMILIAS.filter(f => this.ANTIBIOTICOS.includes(f[0]))] : l; },
  // alergias escritas de um jeito que o app não reconhece: não dá para comparar
  // comida, metal, cosmético, poeira, bicho: não há o que comparar com uma receita. A faixa vermelha continua no alto
  NAO_REMEDIO: /^(alimen|comida|camar|frutos?$|mar$|marisc|peixe|crustac|lagosta|siris?$|carangue|amendoi|castanh|noz|nozes|leite|lactose|queijo|gluten|trigo|ovos?$|soja|chocolat|cacau|morango|abacaxi|kiwi|tomate|milho|pimenta|carne|porco|mel$|metai|metal|niquel|cobre$|cromo$|cobalt|ouro$|prata$|bijut|cosmet|maquia|perfum|esmalt|shampo|xampu|sabonet|desodor|tinta|cabelo|amaciant|limpeza|poeira|acaro|mofo|polen|pelos?$|gatos?$|cachorr|animal|animai|picada|inseto|abelha|formig|mosquit|vespa|marimbond|esparadrap|micropor|adesiv|fita$|calor$|frio$|sol$|suor$)/,
  LIGA: /^(a|o|e|as|os|ao|de|do|da|dos|das|em|no|na|com|tipo|alguns|algumas|produtos?|vermelh[oa]s?|rosto|pele)$/,
  soComida: t => { const w = norm(t).split(/[^a-z]+/).filter(Boolean); return w.some(x => Docs.NAO_REMEDIO.test(x)) && w.every(x => Docs.LIGA.test(x) || Docs.NAO_REMEDIO.test(x)); },
  alergiaSolta(p) { const r = anamRisco(p).alergia; if (r?.v !== 'S') return []; const l = Anam.separa('alergia', Anam.detalhe('alergia', r)); return l.length ? l.filter(x => !this.familiasDe(norm(x)).length && !this.soComida(x)) : ['não informada']; },
  // compara um nome ou texto com a alergia anotada deste paciente: [o que bateu, é só do grupo parecido?]. Sem alergia, null
  alergiaVe(p) {
    const r = p ? anamRisco(p) : {}, al = norm([r.alergia?.v === 'S' && Anam.detalhe('alergia', r.alergia), r.anestesia?.v === 'S' && 'anestesico ' + Anam.detalhe('anestesia', r.anestesia)].filter(Boolean).join(' ; ')); if (!al) return null;
    const NAO = /^(alerg|reaca|reage|coceir|inchac|manch|quand|muito|tenho|sobre|falta|remedi|medica|anest|latex|metal|metai|iodo$|alimen|cosme|outro|todos|nenhu|acido|sulfato|cloridrato|sodic|potassic|fosfato|gravid|crianc|depois|usand|tomand|generic|comprim|injec|camar|frutos|poeira|corante|perfume|perguntar)/;
    const pals = [...new Set(al.split(/[^a-z0-9]+/))].filter(w => w.length > 4 && !NAO.test(w)).map(w => w.length < 6 ? w + '$' : w), fam = this.familiasDe(al), cruz = this.CRUZADA.flatMap(par => par.flatMap(n => fam.some(f => f[0] === n) ? this.FAMILIAS.filter(f => par.includes(f[0]) && f[0] !== n && !fam.includes(f)) : []));
    return (t, solto) => { const tem = (t, w) => solto ? this._acha(t, w) : this._tem(t, w), a = [...pals, ...fam.flat()].flatMap(w => tem(t, w)), c = a.length ? [] : cruz.flat().flatMap(w => tem(t, w)); return [[...a, ...c].map(x => x.replace(/^[^a-z]+/, '').trim()), !a.length && c.length > 0]; };
  },
  // material do cadastro que não combina com a alergia. Luva sem látex pode
  alergiaMaterial(p, nome) { const n = norm(nome), ve = this.alergiaVe(p); return !!ve && !(/luva/.test(n) && /nitril|vinil|sem latex/.test(n)) && ve(n, true)[0].length > 0; },
  alergiaAchados(d) {
    const p = pac(d.pacienteId), ve = this.alergiaVe(p), out = []; if (!ve) return [];
    let tx = norm(this.fechado(d) ? d.texto : this.compor(d)); (d.itens || []).filter(x => x.nome).forEach(x => { const n = norm([x.nome, x.conc].filter(Boolean).join(' ')), [l, c] = ve(n, true); if (l.length) out.push({ nome: x.nome, cruzada: c }); tx = tx.split(norm(x.nome)).join(' '); });
    [p.nome, this.respNome(p), S().clinica.nome].filter(Boolean).forEach(n => tx = tx.split(norm(n)).join(' ')); const [l1] = ve(tx); if (l1.length) l1.forEach(n => { if (!out.some(o => norm(o.nome) === n)) out.push({ nome: n[0].toUpperCase() + n.slice(1), cruzada: ve(n)[1] }); });
    return out;
  },
  _alVista: new Map(),
  alergiaBate(d) { return this.alergiaAchados(d).map(x => x.nome); },
  ehReceita: d => d.tipo === 'Receituário' || /receit|prescri/.test(norm(d.titulo)),
  async alergiaOk(d, acao) {
    if (!this.ehReceita(d) || d.anulado) return true; const l = this.alergiaAchados(d), so = l.length ? [] : this.alergiaSolta(pac(d.pacienteId) || {});
    if (so.length) { // uma vez por receita, enquanto nem ela nem a alergia mudarem
      const k = JSON.stringify([so, d.itens || [], this.fechado(d) ? '' : d.texto || '', d.campos || {}]); if (d.id && this._alVista.get(d.id) === k) return true;
      const ok = await UI.confirm(`A ficha registra alergia: <b>${esc(so.join(', '))}</b>. O app não reconhece ${so.length > 1 ? 'esses nomes' : 'esse nome'} e não consegue comparar com a receita. Confira você.`, { title: 'Confira a alergia', ok: acao, cancel: 'Voltar' }); if (ok && d.id) this._alVista.set(d.id, k); return ok;
    }
    if (!l.length) return true; const r = anamRisco(pac(d.pacienteId)), a = r.alergia?.v === 'S', cr = l.every(x => x.cruzada), nomes = esc(l.map(x => x.nome).join(', ')), det = [a && `alergia a <b>${esc(Anam.detalhe('alergia', r.alergia) || 'algo não informado')}</b>`, r.anestesia?.v === 'S' && `reação à anestesia${r.anestesia.d ? ` (<b>${esc(r.anestesia.d)}</b>)` : ''}`].filter(Boolean).join(' e ');
    return UI.confirm(`A ficha registra ${det}, e a receita tem <b>${nomes}</b>.${cr ? ' São grupos parecidos: quem tem alergia a um pode reagir ao outro (possível reação cruzada).' : l.some(x => x.cruzada) ? ` Em ${esc(l.filter(x => x.cruzada).map(x => x.nome).join(', '))}, o risco é de reação cruzada.` : ''}${r.alergia?.conferir ? ' Parte ainda não foi conferida com o paciente.' : ''} ${acao} assim mesmo?<br><br><span class="small muted">Este aviso só compara nomes comuns. Confira sempre a ficha.</span>`, { title: 'Atenção à alergia', ok: acao + ' assim mesmo', cancel: 'Voltar', danger: true });
  },
  // volta true quando a folha foi para a impressora. Sem assinatura, o documento fecha aqui (emitir)
  async print(id) {
    let d = DB.get('documents', id); if (this.barra(d)) return false;
    if (!this.fechado(d) && d.data > todayISO()) { UI.toast('A data do documento não pode ser depois de hoje. Corrija antes de imprimir', 'err'); return false; }
    if (!(await this.alergiaOk(d, 'Imprimir'))) return false;
    if (d.tipo === 'Receituário' && !d.anulado) {
      if (!String(Pront.clinica(d).endereco || '').trim() && !(await UI.confirm('Esta receita vai sair <b>sem o endereço do consultório</b>, e a farmácia pode recusar. O endereço é preenchido em Configurações, nos dados da clínica.', { title: 'Receita sem endereço', ok: 'Imprimir assim mesmo' }))) return false;
    }
    d = this.emitir(id, 'impresso'); const p = this.quem(d); await Pront.conferir([d]);
    const via = n => d.duasVias ? `<div class="mr-via">${n}ª via</div>` : '';
    const f = n => Pront.folha('', pe => via(n) + this.corpoImpresso(d, '', pe), d, [p.nome, d.codigo && 'Código ' + d.codigo, d.codigo && d.titulo.length > 32 ? d.titulo.slice(0, 31).replace(/\s+\S*$/, '') + '…' : d.titulo, fmtDate(d.data)].filter(Boolean).join(' · ')); Pront.sair(d.duasVias ? f(1) + f(2).replace('mr-pdoc', 'mr-pdoc mr-quebrapag') : f(1)); return true; // o código vem antes do título: nome comprido não o corta
  },
};
PT.documentos = p => {
  const rasc = Docs.rascunhos(p.id).filter(x => Docs.pode(x.d)); setTimeout(() => Pront.conferirFicha(p.id));
  const ds = DB.all('documents').filter(d => d.pacienteId === p.id && Docs.pode(d)).sort((a, b) => b.data.localeCompare(a.data) || (b.criadoEm || '').localeCompare(a.criadoEm || '')), pend = ds.filter(d => Docs.pendente(d)), resto = ds.filter(d => !Docs.pendente(d));
  const li = d => { const [st, cl] = Docs.situacao(d), f = Docs.faltam(d).length; return `<div class="li mr-li ${d.anulado ? 'mr-anulado' : ''}" onclick="Docs.edit('${d.id}')">${icon('file', 22)}<div class="grow"><div class="t">${esc(d.titulo)}</div><div class="s">${fmtDate(d.data)}${f && !d.anulado ? ` · ${f} ${f > 1 ? 'campos' : 'campo'} em branco` : ''}</div></div><span class="pill ${cl}">${st}</span><span data-selo="${d.id}">${Pront.ruimHTML(d)}</span></div>`; };
  return `<div class="toolbar"><div class="grow muted small">${ds.length} ${ds.length === 1 ? 'documento' : 'documentos'}</div><button class="btn primary" onclick="Docs.novo('${p.id}')">${icon('plus', 18)} Novo documento</button></div>${rasc.map(x => `<div class="alert info mr-aviso" data-rasc-doc>${icon('history')}<div class="grow"><b>Há um documento que não foi salvo:</b> ${esc(x.d.titulo || 'Documento')}</div><button class="btn sm" onclick="Docs.edit(null,${js(p.id)},${js(x.tpl)})">Continuar</button></div>`).join('')}${Docs.avisoFaltantes(p)}
  ${pend.length ? `<div class="card mb mr-pend"><h3>${icon('pen')} Aguardando assinatura <span class="pill warn">${pend.length}</span></h3>${pend.map(li).join('')}</div>` : ''}<div class="card" style="padding:6px 16px">${resto.length ? resto.map(li).join('') : ds.length ? empty('Os outros documentos aparecem aqui depois de assinados ou emitidos.', 'file') : `<div class="an-vazia">${icon('file', 44, 1.4)}<h3>Nenhum documento ainda</h3><p class="muted">Termos, contratos, receitas e atestados saem de modelos prontos, com os dados do paciente já preenchidos.</p><div class="btns" style="justify-content:center"><button class="btn primary" onclick="Docs.novo('${p.id}')">${icon('plus', 18)} Escolher modelo</button></div></div>`}</div>`;
};
