/* ---------- Abas: orçamentos, financeiro, documentos e agenda do paciente ---------- */
PT.orcamentos = p => {
  const bs = DB.all('budgets').filter(b => b.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  return `<div class="toolbar"><div class="grow"></div><button class="btn primary" onclick="App.editBudget(null,{pacienteId:'${p.id}'})">${icon('plus', 18)} Novo orçamento</button></div><div class="card" style="padding:6px 16px">${bs.length ? bs.map(b => Orc.row(b, false)).join('') : empty('Nenhum orçamento.', 'file')}</div>`;
};
PT.financeiro = p => {
  const tr = DB.all('transactions').filter(x => x.pacienteId === p.id).sort((a, b) => (b.vencimento || '').localeCompare(a.vencimento || ''));
  const pago = sum(tr.filter(x => x.tipo === 'receita' && x.pagoEm), 'valor'), aber = sum(tr.filter(x => x.tipo === 'receita' && !x.pagoEm), 'valor');
  return `<div class="grid g3 mb"><div class="card kpi ok"><span class="lbl">Pago</span><span class="val">${brl(pago)}</span></div><div class="card kpi warn"><span class="lbl">Em aberto</span><span class="val">${brl(aber)}</span></div><div class="card kpi"><span class="lbl">Lançamentos</span><span class="val">${tr.length}</span></div></div>
  <div class="toolbar"><div class="grow"></div>${aber > 0 ? `<button class="btn" onclick="App.recibo('${p.id}')">${icon('print', 18)} Extrato</button>` : ''}<button class="btn primary" onclick="App.editTrans(null,{tipo:'receita',pacienteId:'${p.id}'})">${icon('plus', 18)} Lançar recebimento</button></div>
  <div class="card tblwrap">${tr.length ? Fin.table(tr) : empty('Nenhum lançamento financeiro.', 'wallet')}</div>`;
};
PT.agenda = p => {
  const ags = DB.all('appointments').filter(a => a.pacienteId === p.id).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  return `<div class="toolbar"><div class="grow muted small">${ags.length} agendamento(s) · ${ags.filter(a => a.status === 'Faltou').length} falta(s)</div><button class="btn primary" onclick="App.newAppt({pacienteId:'${p.id}'})">${icon('plus', 18)} Agendar</button></div>
  <div class="card">${ags.length ? ags.map(a => `<div class="ag-item ${stCls(a.status)}" onclick="App.editAppt('${a.id}')"><span class="h">${fmtDate(a.data)}</span><div class="grow"><b>${a.hora}</b> · ${esc(procNames(a.procedimentos) || '—')}</div>${statusPill(a.status)}</div>`).join('') : empty('Nenhum agendamento.', 'calendar')}</div>`;
};
/* ======================= DOCUMENTOS =======================
   Documento assinado fica congelado: guarda o texto exato, a data, quem assinou e um código de conferência.
   Campos novos (opcionais): tplId, base (texto com [[campos]]), campos{}, itens[] (receita), cid, cidOk, duasVias,
   testemunhas, semAssinProf, assina, assinaturas{}, congeladoEm, codigo, prof{}, papelEm, anulado{}, criadoEm.
   assinatura/assinadoEm continuam sendo os do paciente (ou responsável), como antes. */
const DOC_VIAS = ['Oral', 'Tópico', 'Bucal (bochecho)', 'Sublingual', 'Intranasal', 'Outra'];
const DOC_ASSINA_TIPOS = ['Termo de consentimento', 'Autorização', 'Contrato'];
const Docs = {
  rasc: {},
  menor: p => !!(p && p.nascimento && idade(p.nascimento) < 18),
  respNome: p => String(p.responsavel || '').replace(/ \(.*/, ''),
  profAtual: () => { const c = S().clinica; return { nome: [c.titulo, c.profissional].filter(Boolean).join(' '), cro: c.cro || '' }; },
  vars(p, extra = {}, data = todayISO()) {
    const c = S().clinica, e = p.endereco || {}, cpf = p.cpf || '___.___.___-__', menor = this.menor(p), rn = this.respNome(p) || '____________________', rc = p.responsavelCpf || '___.___.___-__';
    const end = [e.rua, e.numero, e.complemento, e.bairro, e.cidade && e.cidade + (e.uf ? '/' + e.uf : ''), e.cep && 'CEP ' + e.cep].filter(Boolean).join(', ');
    return { paciente: p.nome, cpf, rg: p.rg || '', nascimento: fmtDate(p.nascimento) || '__/__/____', data: fmtDate(data), data_extenso: dataExtenso(data), profissional: c.profissional ? [c.titulo, c.profissional].join(' ').trim() : '____________________', cro: c.cro || 'CRO ________', clinica: c.nome, cidade: c.cidade || '', telefone: c.telefone || '', procedimento: '________________',
      identificacao: menor ? `Eu, ${rn}, CPF ${rc}, responsável legal por ${p.nome}, nascido(a) em ${fmtDate(p.nascimento)},` : `Eu, ${p.nome}, CPF ${cpf},`,
      contratante: menor ? rn : p.nome, contratante_doc: 'CPF ' + (menor ? rc : cpf), clinica_doc: c.documento ? 'CPF/CNPJ ' + c.documento : 'CPF/CNPJ ____________________', clinica_endereco: c.endereco ? `, com endereço em ${[c.endereco, c.cidade].filter(Boolean).join(', ')}` : '',
      endereco: end, endereco_linha: end ? 'Endereço: ' + end : '', endereco_sufixo: end ? ', residente em ' + end : '', email_linha: c.email ? ' ou ' + c.email : '', itens: '', cid_linha: '', ...extra };
  },
  varsDe(d) { return this.vars(pac(d.pacienteId) || { nome: '' }, { ...(d.procedimento ? { procedimento: d.procedimento } : {}), itens: this.itensTxt(d.itens), cid_linha: d.cid && d.cidOk ? `\nCID: ${d.cid} (informado com a concordância do(a) paciente).` : '' }, d.data); },
  itensTxt(its) {
    const l = (its || []).filter(x => x.nome), vias = [...new Set(l.map(x => x.via || ''))]; let n = 0;
    return vias.map(v => (v ? `USO ${v.toUpperCase()}\n` : '') + l.filter(x => (x.via || '') === v).map(x => `${++n}. ${[x.nome, x.conc].filter(Boolean).join(' ')}${x.qtd ? ' — ' + x.qtd : ''}${x.pos ? '\n' + x.pos : ''}`).join('\n\n')).join('\n\n');
  },
  base(d) { return d.base ?? d.texto ?? ''; },
  compor(d) { return d.base == null ? d.texto || '' : Pront.preencher(fillTpl(d.base, this.varsDe(d)), d.campos); },
  congelado: d => !!(d.congeladoEm || d.assinatura || d.papelEm || d.anulado),
  exige: d => d.assina ?? DOC_ASSINA_TIPOS.includes(d.tipo),
  assinado: d => !!(d.assinatura || d.papelEm),
  pendente(d) { return !d.anulado && this.exige(d) && !this.assinado(d); },
  faltam(d) { return d.base == null || this.congelado(d) ? [] : Pront.campos(fillTpl(d.base, this.varsDe(d))).filter(c => !c.opc && !String(d.campos?.[c.nome] ?? '').trim()); },
  situacao(d) {
    if (d.anulado) return ['Anulado', 'err']; if (d.papelEm) return ['Assinado em papel', 'ok']; if (d.assinatura) return ['Assinado', 'ok'];
    if (this.exige(d)) return ['Falta assinar', 'warn']; return ['Emitido', ''];
  },
  modelo: id => S().docs.find(x => x.id === id),
  grupo: t => DOC_GRUPOS[t.grupo ?? 7] || DOC_GRUPOS[7],
  casa: (t, nome) => (t.chaves || []).some(k => norm(nome).includes(norm(k))),
  /* Consultas marcadas cujo procedimento tem termo próprio e ainda não há termo assinado */
  faltantes(p) {
    const hoje = todayISO(), out = [], docs = DB.all('documents').filter(d => d.pacienteId === p.id && !d.anulado);
    DB.all('appointments').filter(a => a.pacienteId === p.id && !a.bloqueio && a.data >= hoje && !['Cancelado', 'Faltou', 'Atendido'].includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)).forEach(a => (a.procedimentos || []).forEach(pid => {
      const nome = proc(pid)?.nome || '', t = S().docs.find(x => x.assina && this.casa(x, nome)); if (!t || out.some(o => o.t.id === t.id)) return;
      const meus = docs.filter(d => (d.tplId === t.id || d.titulo === t.titulo) && d.data >= addDays(a.data, -90)); if (meus.some(d => this.assinado(d))) return;
      out.push({ t, a, nome, doc: meus[0] });
    }));
    return out;
  },
  avisoFaltantes(p) {
    return this.faltantes(p).map(x => `<div class="alert warn mr-aviso">${icon('pen')}<div class="mr-cresce"><b>${esc(x.nome)}</b> em ${fmtDate(x.a.data)}, sem termo de consentimento assinado.</div><button class="btn sm" onclick="${x.doc ? `Docs.edit('${x.doc.id}')` : `Docs.edit(null,'${p.id}','${esc(x.t.id)}')`}">${x.doc ? 'Abrir termo' : 'Preparar termo'}</button></div>`).join('');
  },

  /* ----- biblioteca ----- */
  novo(pid) {
    const ags = DB.all('appointments').filter(a => a.pacienteId === pid && !['Cancelado', 'Faltou'].includes(a.status)).sort((a, b) => Math.abs(diffDays(todayISO(), a.data)) - Math.abs(diffDays(todayISO(), b.data)));
    const nome = ags[0] ? procNames(ags[0].procedimentos) : '', ts = S().docs, sug = nome ? ts.filter(t => this.casa(t, nome)) : [];
    const li = t => `<button type="button" class="mr-tpl" data-t="${esc(t.id)}" data-n="${esc(norm(t.titulo + ' ' + t.tipo + ' ' + (t.chaves || []).join(' ')))}">${icon('file', 20)}<span>${esc(t.titulo)}</span></button>`;
    const m = UI.modal({ title: 'Novo documento', size: 'lg', body: `<div class="mr-busca mb">${icon('search', 18)}<input type="search" data-q placeholder="Buscar modelo..."></div>${sug.length ? `<div data-g><div class="sec-t">Para ${esc(nome)}</div><div class="mr-tpls">${sug.map(li).join('')}</div></div>` : ''}${DOC_GRUPOS.map(g => { const l = ts.filter(t => this.grupo(t) === g); return l.length ? `<div data-g><div class="sec-t">${esc(g)}</div><div class="mr-tpls">${l.map(li).join('')}</div></div>` : ''; }).join('')}<div class="mr-tpls mt"><button type="button" class="mr-tpl" data-t="">${icon('edit', 20)}<span>Documento em branco</span></button></div>` });
    m.addEventListener('input', e => { if (!e.target.matches('[data-q]')) return; const q = norm(e.target.value); $$('[data-g]', m).forEach(g => { let v = 0; $$('.mr-tpl', g).forEach(b => { b.hidden = !b.dataset.n.includes(q); if (!b.hidden) v++; }); g.hidden = !v; }); });
    m.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { UI.close(m); this.edit(null, pid, b.dataset.t); } });
  },

  /* ----- editor ----- */
  edit(id, pid, tplId) {
    let d;
    if (id) { d = DB.get('documents', id); if (!d) return; if (this.congelado(d)) return this.ver(id); d = clone(d); }
    else {
      const t = this.modelo(tplId) || { tipo: 'Outro', titulo: 'Documento', texto: '' };
      const ags = DB.all('appointments').filter(a => a.pacienteId === pid && !['Cancelado', 'Faltou'].includes(a.status)).sort((a, b) => Math.abs(diffDays(todayISO(), a.data)) - Math.abs(diffDays(todayISO(), b.data)));
      const ps = ags.flatMap(a => a.procedimentos || []).map(x => proc(x)?.nome).filter(Boolean);
      d = { pacienteId: pid, tplId: tplId || '', data: todayISO(), tipo: t.tipo, titulo: t.titulo, base: t.texto, campos: {}, assina: t.assina !== undefined ? !!t.assina : DOC_ASSINA_TIPOS.includes(t.tipo), duasVias: t.vias === 2, testemunhas: !!t.testemunhas, procedimento: ps.find(n => this.casa(t, n)) || ps[0] || '', semAssinProf: ['Receituário', 'Atestado'].includes(t.tipo) };
    }
    const chave = id || pid + '|' + (tplId || ''), rasc = this.rasc[chave]; delete this.rasc[chave]; if (rasc) d = rasc;
    const p = pac(d.pacienteId), receita = d.tipo === 'Receituário', atestado = d.tipo === 'Atestado'; if (receita && !d.itens?.length) d.itens = [{}];
    if (receita && d.base != null && !d.base.includes('{{itens}}') && !id) d.base = d.base.replace(/Uso:\s*1\.\s*2\.\s*/, '{{itens}}\n\n'); // modelo antigo ou personalizado
    if (receita && !id && !d.base.includes('{{itens}}')) d.base = d.base.includes('{{cidade}}') ? d.base.replace('{{cidade}}', '{{itens}}\n\n{{cidade}}') : d.base + '\n\n{{itens}}';
    let modo = d.base == null || (!id && !d.base) ? 'texto' : 'campos';
    const cadastro = [this.menor(p) && !p.responsavel && 'nome do responsável', this.menor(p) ? !p.responsavelCpf && 'CPF do responsável' : !p.cpf && 'CPF', (d.base || '').includes('{{clinica_doc}}') && !S().clinica.documento && 'CPF ou CNPJ do consultório (em Configurações)'].filter(Boolean);
    const item = (x, i) => `<div class="mr-rx"><div class="mr-rx-h"><b>${i + 1}</b><button type="button" class="btn icon ghost" data-rx-del="${i}" aria-label="Remover item">${icon('trash', 18)}</button></div><div class="form">${[['nome', 'Medicamento', 'c8'], ['conc', 'Concentração', 'c4'], ['qtd', 'Quantidade', 'c6']].map(([k, l, c]) => `<label class="fld ${c}"><span>${l}</span><input data-skip data-rx="${i}.${k}" value="${esc(x[k] || '')}" ${k === 'nome' ? 'list="mrMeds"' : ''}></label>`).join('')}<label class="fld c6"><span>Via</span><select data-skip data-rx="${i}.via"><option value="">—</option>${DOC_VIAS.map(v => `<option ${x.via === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="fld"><span>Posologia (como usar)</span><textarea data-skip rows="2" data-rx="${i}.pos">${esc(x.pos || '')}</textarea></label></div></div>`;
    const lado = () => {
      if (modo === 'texto') return `<label class="fld"><span>Texto do documento</span><textarea data-skip data-texto rows="18">${esc(d.base == null ? d.texto : fillTpl(d.base, { ...this.varsDe(d), itens: '{{itens}}', cid_linha: '{{cid_linha}}' }))}</textarea></label><div class="mr-dica small">Os espaços entre <b>[[ ]]</b> continuam para preencher na outra aba.</div>`;
      const cs = Pront.campos(d.base == null ? '' : fillTpl(d.base, this.varsDe(d)));
      const meds = [...new Set(DB.all('documents').flatMap(x => (x.itens || []).map(i => i.nome)).filter(Boolean))].sort(), ult = receita && DB.all('documents').filter(x => x.pacienteId === p.id && x.id !== id && x.itens?.some(i => i.nome)).sort((a, b) => b.data.localeCompare(a.data))[0];
      return `${receita ? `${d.itens.map(item).join('')}<datalist id="mrMeds">${meds.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div class="btns mb"><button type="button" class="btn" data-rx-add>${icon('plus', 18)} Outro medicamento</button>${ult ? `<button type="button" class="btn ghost" data-rx-ult="${ult.id}">${icon('copy', 18)} Repetir receita de ${fmtDate(ult.data)}</button>` : ''}</div><div class="mr-dica small mb">Antimicrobianos e medicamentos controlados têm regras próprias de receituário. Confira antes de emitir.</div>` : ''}
        <div class="form">${(d.base || '').includes('{{procedimento}}') ? `<label class="fld"><span>Procedimento</span><input data-skip data-proc value="${esc(d.procedimento || '')}"></label>` : ''}${Pront.camposHTML(cs, d.campos)}
        ${atestado && (d.base || '').includes('{{cid_linha}}') ? `<label class="chk"><input type="checkbox" data-skip data-cidok ${d.cidOk ? 'checked' : ''}><span>O paciente concorda em informar o CID neste atestado</span></label><label class="fld c6" data-cidbox ${d.cidOk ? '' : 'hidden'}><span>CID</span><input data-skip data-cid value="${esc(d.cid || '')}"></label>` : ''}</div>
        ${!cs.length && !receita ? '<p class="muted small">Este documento não tem campos para preencher. Para mudar o texto, use “Editar texto”.</p>' : ''}`;
    };
    const ops = `<details class="mr-hist"><summary>${icon('settings', 16)} Opções de impressão e assinatura</summary>${[['assina', 'Precisa da assinatura do paciente ou responsável', this.exige(d)], ['testemunhas', 'Incluir duas testemunhas', d.testemunhas], ['duasVias', 'Imprimir em duas vias', d.duasVias], ['_prof', 'Imprimir com a minha assinatura cadastrada', !d.semAssinProf]].map(([k, l, v]) => F.check(l, k, v)).join('')}${receita || atestado ? '<div class="mr-dica small">Sem a assinatura cadastrada, sai a linha para você assinar à mão. Quem recebe pode exigir assinatura de próprio punho ou certificado digital.</div>' : ''}</details>`;
    const m = UI.modal({ title: esc(d.titulo), size: 'xl', body: `${receita || atestado ? alergiaAlerta(p) : ''}${cadastro.length ? `<div class="alert warn">${icon('alert')}<div class="mr-cresce">${rasc ? 'Recuperamos o rascunho. ' : ''}Falta no cadastro: ${cadastro.join(' e ')}. O espaço sai em branco.</div></div>` : ''}<div class="mr-doc"><div><div class="form mb">${F.input('Título', 'titulo', d.titulo, { col: 'c8' })}${F.input('Data', 'data', d.data, { type: 'date', col: 'c4' })}</div>${d.base != null ? `<div class="seg mb" data-modos><button type="button" data-modo="campos">Preencher</button><button type="button" data-modo="texto">Editar texto</button></div>` : ''}<div data-lado></div>${ops}</div><div class="mr-prev"><div class="mr-papel" data-prev></div></div></div>`,
      onClose: () => { if (!sujo || salvo) return; ler(); this.rasc[chave] = d; UI.toast('Rascunho guardado até você fechar o app'); },
      left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir este documento, que ainda não foi assinado?', { danger: true, ok: 'Excluir' })) { salvo = true; DB.del('documents', id); refresh(); } else return false; } }] : [],
      actions: [
        { label: 'WhatsApp', icon: 'wa', keep: true, onClick: () => { if (save()) this.whats(id); } },
        { label: 'Imprimir / PDF', icon: 'print', keep: true, onClick: async () => { if (await this.conferir((ler(), d), 'Imprimir') && save()) this.print(id); } },
        { label: 'Salvar', keep: false, onClick: () => { if (!save()) return false; UI.toast('Documento salvo'); } },
        ...[{ label: 'Assinar', icon: 'pen', cls: 'primary', onClick: async () => { ler(); if (!(await this.conferir(d, 'Assinar', true)) || !save()) return false; setTimeout(() => this.ver(id)); } }],
      ] });
    let sujo = false, salvo = false;
    const ler = () => {
      const f = F.read(m); d.titulo = f.titulo || d.titulo; d.data = f.data || d.data; d.assina = f.assina; d.testemunhas = f.testemunhas; d.duasVias = f.duasVias; d.semAssinProf = !f._prof;
      const tx = $('[data-texto]', m); if (tx) { if (d.base == null) d.texto = tx.value; else if (tx.dataset.mudou) d.base = tx.value; }
      d.campos = Pront.lerCampos(m, d.campos || {}); $$('[data-rx]', m).forEach(i => { const [n, k] = i.dataset.rx.split('.'); if (d.itens[n]) d.itens[n][k] = i.value.trim(); });
      const pr = $('[data-proc]', m); if (pr) d.procedimento = pr.value.trim(); const ck = $('[data-cidok]', m); if (ck) { d.cidOk = ck.checked; d.cid = ck.checked ? $('[data-cid]', m).value.trim() : ''; }
    };
    const prev = () => { $('[data-prev]', m).innerHTML = this.html(this.compor(d)); };
    const desenha = () => { $('[data-lado]', m).innerHTML = lado(); $$('[data-modo]', m).forEach(b => b.classList.toggle('on', b.dataset.modo === modo)); prev(); };
    const save = () => {
      ler(); const at = id && DB.get('documents', id); if (at && this.congelado(at)) { UI.toast('Este documento foi assinado em outro aparelho e não pode mais ser alterado', 'err'); return null; }
      d.texto = this.compor(d); if (receita) d.itens = d.itens.filter((x, i) => x.nome || !i); if (!d.criadoEm) d.criadoEm = new Date().toISOString();
      const s = DB.put('documents', clone(d)); id = d.id = s.id; salvo = true; refresh(); return s;
    };
    desenha();
    m.addEventListener('input', e => {
      sujo = true; salvo = false; if (e.target.matches('[data-texto]')) e.target.dataset.mudou = 1;
      const c = e.target.dataset?.campo; // produto do estoque: traz lote e validade
      if (c === 'Produto e marca') { const pr = DB.all('products').find(x => x.nome === e.target.value), l = pr && (pr.lotes || []).filter(x => x.qtd > 0).sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9'))[0]; if (l) [['Lote', l.lote], ['Validade', fmtDate(l.validade)]].forEach(([k, v]) => { const i = $(`[data-campo="${k}"]`, m); if (i && v) i.value = v; }); }
      if (e.target.matches('[data-cidok]')) $('[data-cidbox]', m).hidden = !e.target.checked;
      ler(); prev();
    });
    m.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.modo) { ler(); modo = b.dataset.modo; desenha(); }
      else if ('rxAdd' in b.dataset) { ler(); d.itens.push({}); desenha(); }
      else if (b.dataset.rxDel) { ler(); d.itens.splice(+b.dataset.rxDel, 1); if (!d.itens.length) d.itens = [{}]; sujo = true; desenha(); }
      else if (b.dataset.rxUlt) { ler(); d.itens = clone(DB.get('documents', b.dataset.rxUlt).itens); sujo = true; desenha(); }
    });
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
    const p = pac(d.pacienteId) || {}, a = d.assinaturas || {}, menor = this.menor(p), l = [];
    const k = a.responsavel ? 'responsavel' : a.paciente ? 'paciente' : menor ? 'responsavel' : 'paciente';
    if (this.exige(d) || d.assinatura) l.push({ k, papel: d.tipo === 'Contrato' ? 'Contratante' : k === 'responsavel' ? 'Responsável legal' : 'Paciente', nome: a[k]?.nome || (k === 'responsavel' ? this.respNome(p) : p.nome) || '', doc: a[k]?.doc || (k === 'responsavel' ? p.responsavelCpf : p.cpf) || '', img: a[k]?.img || d.assinatura || '', em: a[k]?.em || d.assinadoEm || '' });
    const pf = d.prof || this.profAtual(), cad = !d.semAssinProf && !d.anulado ? S().clinica.assinatura : '';
    l.push({ k: 'profissional', papel: d.tipo === 'Contrato' ? 'Contratada' : 'Profissional', nome: a.profissional?.nome || pf.nome, doc: a.profissional?.doc || pf.cro, img: a.profissional?.img || (!d.codigo && cad) || '', em: a.profissional?.em || '' });
    if (d.testemunhas) ['testemunha1', 'testemunha2'].forEach((t, i) => l.push({ k: t, papel: 'Testemunha ' + (i + 1), nome: a[t]?.nome || '', doc: a[t]?.doc || '', img: a[t]?.img || '', em: a[t]?.em || '' }));
    return l;
  },
  conteudo: d => [d.pacienteId, d.titulo, d.data, d.texto],
  async congelar(d) {
    if (d.congeladoEm) return; d.texto = this.compor(d); d.congeladoEm = new Date().toISOString(); d.prof = this.profAtual(); d.codigo = await Pront.sha(this.conteudo(d));
    const im = S().clinica.assinatura; d.assinaturas = d.assinaturas || {};
    if (im && !d.semAssinProf && !d.assinaturas.profissional) d.assinaturas.profissional = { nome: d.prof.nome, doc: d.prof.cro, img: im, em: d.congeladoEm };
  },
  ver(id) {
    const d0 = DB.get('documents', id), p = pac(d0.pacienteId);
    const corpo = () => {
      const d = DB.get('documents', id), [st, cl] = this.situacao(d), ro = !!d.anulado || !!d.papelEm;
      return `<div class="btns mb"><span class="pill ${cl}">${st}</span><span class="muted small">${fmtDate(d.data)} · ${esc(p.nome)}</span></div>${d.anulado ? `<div class="mr-adendo err"><b>Anulado em ${Pront.fmtHora(d.anulado.em)}</b> por ${esc(d.anulado.autor)}. Motivo: ${esc(d.anulado.motivo)}</div>` : ''}
        <div class="mr-papel"><h1>${esc(d.titulo)}</h1>${this.html(this.congelado(d) ? d.texto : this.compor(d))}</div>
        <div class="sec-t mt">Assinaturas</div>${!this.congelado(d) ? '<p class="muted small">Leia o documento com o paciente. A partir da primeira assinatura, o texto não pode mais ser alterado.</p>' : ''}
        ${this.signatarios(d).map(s => `<div class="mr-sigbox"><div><b>${s.papel}</b>${s.k.startsWith('test') && !s.img && !ro ? `<div class="mr-test"><input data-skip data-tn="${s.k}" placeholder="Nome completo"><input data-skip data-td="${s.k}" inputmode="numeric" placeholder="CPF" oninput="this.value=maskCPF(this.value)"></div>` : `<div class="small muted">${esc(s.nome || 'Sem nome no cadastro')}${s.doc ? ' · ' + esc(s.doc) : ''}</div>`}${s.em ? `<div class="tiny muted">${Pront.fmtHora(s.em)}</div>` : ''}</div>${s.img ? `<img src="${s.img}" alt="Assinatura">` : ro ? '' : `<button type="button" class="btn ${s.k === 'paciente' || s.k === 'responsavel' ? 'primary' : ''}" data-ass="${s.k}">${icon('pen', 18)} Assinar</button>`}</div>`).join('')}
        ${this.pendente(d) ? `<button type="button" class="btn ghost" data-papel>${icon('file', 18)} Foi assinado em papel</button>` : ''}${d.papelEm ? `<p class="small muted">Registrado como assinado em papel em ${Pront.fmtHora(d.papelEm)}. Guarde a via original.</p>` : ''}
        ${d.codigo ? `<div class="small muted mt">Texto congelado em ${Pront.fmtHora(d.congeladoEm)} · Código de conferência ${esc(d.codigo)} <span data-conf></span></div>` : ''}`;
    };
    const m = UI.modal({ title: esc(d0.titulo), size: 'lg', body: `<div data-corpo>${corpo()}</div>`, left: d0.anulado ? [] : this.congelado(d0) ? [{ icon: 'prontAnular', label: 'Anular', cls: 'ghost', keep: true, onClick: () => { Pront.anular(id, 'documents', () => this.refletir(id)); } }] : [{ icon: 'edit', label: 'Editar', cls: 'ghost', keep: true, onClick: () => { if (this.congelado(DB.get('documents', id))) return UI.toast('Documento assinado: use “Copiar” para corrigir', 'err'); UI.close(m); this.edit(id); } }],
      actions: [{ label: 'Copiar', icon: 'copy', keep: true, onClick: () => { UI.close(m); this.copiar(id); } }, { label: 'WhatsApp', icon: 'wa', keep: true, onClick: () => { this.whats(id); } }, { label: 'Imprimir / PDF', icon: 'print', cls: 'primary', keep: true, onClick: () => { this.print(id); } }] });
    const conf = () => { const d = DB.get('documents', id); if (d?.codigo) Pront.sha(this.conteudo(d)).then(h => { const el = $('[data-conf]', m); if (el && h) el.innerHTML = h === d.codigo ? '<b class="ok-t">Conteúdo confere</b>' : '<b class="err-t">Conteúdo diferente do assinado</b>'; }); };
    const redesenha = () => { const v = $$('[data-tn],[data-td]', m).map(i => [i.dataset.tn ? `[data-tn="${i.dataset.tn}"]` : `[data-td="${i.dataset.td}"]`, i.value]); $('[data-corpo]', m).innerHTML = corpo(); v.forEach(([s, x]) => { const i = $(s, m); if (i) i.value = x; }); conf(); refresh(); };
    conf();
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-ass]');
      if (b) {
        const k = b.dataset.ass, s = this.signatarios(DB.get('documents', id)).find(x => x.k === k); let nome = s.nome, doc = s.doc;
        if (k.startsWith('test')) { nome = $(`[data-tn="${k}"]`, m).value.trim(); doc = $(`[data-td="${k}"]`, m).value.trim(); if (!nome) return UI.toast('Informe o nome da testemunha', 'err'); }
        if (k === 'responsavel' && !nome) return UI.toast('Cadastre o responsável na ficha do paciente', 'err');
        const img = await signaturePad('Assinatura de ' + esc(nome)); if (!img) return;
        const d = clone(DB.get('documents', id)); await this.congelar(d); const em = new Date().toISOString();
        (d.assinaturas = d.assinaturas || {})[k] = { nome, doc, img, em }; if (k === 'paciente' || k === 'responsavel') { d.assinatura = img; d.assinadoEm = em; }
        DB.put('documents', d); this.refletir(id); UI.toast('Assinatura registrada'); redesenha();
      }
      if (e.target.closest('[data-papel]') && await UI.confirm('Confirma que a via em papel foi assinada? O texto do app ficará congelado.', { ok: 'Confirmar' })) { const d = clone(DB.get('documents', id)); await this.congelar(d); d.papelEm = new Date().toISOString(); DB.put('documents', d); this.refletir(id); redesenha(); }
    });
  },
  /* A escolha assinada (LGPD e uso de imagem) aparece também na ficha do paciente */
  refletir(id) {
    const d = DB.get('documents', id), p = pac(d.pacienteId); if (!p || !['lgpd', 'imagem'].includes(d.tplId)) return; const vale = this.assinado(d) && !d.anulado;
    if (d.tplId === 'lgpd') { if (vale) p.lgpd = true; else if (d.anulado) p.lgpd = DB.all('documents').some(x => x.pacienteId === p.id && x.tplId === 'lgpd' && this.assinado(x) && !x.anulado); else return; }
    else { if (!vale && !d.anulado) return; const c = d.campos || {}, sim = x => vale && c[x] === 'AUTORIZO', div = sim('Divulgação em redes sociais e site'); p.usoImagem = div;
      if (div || sim('Uso em ensino e ciência')) p.autorizaImagem = { data: d.assinadoEm ? iso(new Date(d.assinadoEm)) : todayISO(), assinadaEm: d.assinadoEm || d.papelEm, divulgacao: div, texto: d.texto, assinatura: d.assinatura || '', docId: id };
      else if (p.autorizaImagem?.data && !p.autorizaImagem.revogadaEm) p.autorizaImagem = { ...p.autorizaImagem, revogadaEm: todayISO() }; }
    DB.put('patients', p);
  },
  copiar(id) {
    const o = DB.get('documents', id), n = { pacienteId: o.pacienteId, tplId: o.tplId || '', data: todayISO(), tipo: o.tipo, titulo: o.titulo, texto: o.texto, assina: this.exige(o), criadoEm: new Date().toISOString() };
    ['base', 'campos', 'itens', 'cid', 'cidOk', 'procedimento', 'duasVias', 'testemunhas', 'semAssinProf'].forEach(k => { if (o[k] !== undefined) n[k] = clone(o[k]); });
    const s = DB.put('documents', n); refresh(); UI.toast('Cópia criada, sem assinaturas'); this.edit(s.id);
  },
  whats(id) {
    const d = DB.get('documents', id), p = pac(d.pacienteId), oi = `Olá, ${(this.menor(p) && this.respNome(p) || p.nome).split(' ')[0]}! Aqui é da ${S().clinica.nome}. `;
    openWA(p.celular || '', oi + (d.tipo === 'Orientações' ? `Seguem as suas orientações:\n\n${d.texto}` : this.pendente(d) ? 'Há um documento do seu atendimento aguardando leitura e assinatura. Se preferir, chegue alguns minutos antes para ler com calma e tirar dúvidas.' : 'Seu documento está pronto. Posso enviar o arquivo por aqui ou deixar a via impressa no consultório?'));
  },

  /* ----- apresentação ----- */
  html(t) {
    let li = false; const out = []; const fecha = () => { if (li) { out.push('</ul>'); li = false; } };
    String(t || '').split('\n').forEach(l => {
      const x = l.trim();
      if (x.startsWith('• ')) { if (!li) { out.push('<ul>'); li = true; } out.push(`<li>${esc(x.slice(2))}</li>`); return; }
      fecha(); if (!x) { out.push('<div class="mr-sp"></div>'); return; }
      if (x.length < 90 && /[A-ZÀ-Ý]{3}/.test(x) && x === x.toUpperCase() && !/^\(/.test(x) && !/_{4}/.test(x)) { out.push(`<h4>${esc(x)}</h4>`); return; }
      const c = x.match(/^((?:CLÁUSULA .+? — [^.:]+[.:])|(?:(?:CONTRATANTE|CONTRATADA|PACIENTE|Paciente|Nascimento|Data|Endereço|CID):)|(?:\d+\. .{2,90}(?= — |$)))(.*)$/);
      out.push(`<p>${c ? `<b>${esc(c[1])}</b>${esc(c[2])}` : esc(l)}</p>`);
    });
    fecha(); return out.join('');
  },
  corpoImpresso(d, rotulo = '') {
    const sig = this.signatarios(d).map(s => ({ ...s, doc: s.doc && s.k !== 'profissional' ? 'CPF ' + s.doc : s.doc }));
    // os últimos parágrafos andam junto com as assinaturas: nunca sai folha só de assinatura
    const tx = this.html(this.congelado(d) ? d.texto : this.compor(d)), cs = [...tx.matchAll(/<(?:p|h4|ul)>/g)].map(x => x.index), ult = tx.lastIndexOf('<h4>'), corte = ult > 0 && cs.filter(x => x >= ult).length <= 10 ? ult : cs.length > 4 ? cs[cs.length - 3] : 0, assin = Pront.sigHTML(sig.slice(0, 2)) + (sig.length > 2 ? Pront.sigHTML(sig.slice(2)) : '');
    return `${rotulo ? `<p class="mr-pobs">${esc(rotulo)}</p>` : ''}<h1>${esc(d.titulo)}</h1>${d.anulado ? `<p class="mr-panul"><b>DOCUMENTO ANULADO</b> em ${Pront.fmtHora(d.anulado.em)}. Motivo: ${esc(d.anulado.motivo)}</p>` : ''}<div class="mr-ptxt">${tx.slice(0, corte)}<div class="mr-pfim">${tx.slice(corte)}${assin}</div></div>${d.codigo ? `<p class="mr-pobs">Texto congelado em ${Pront.fmtHora(d.congeladoEm)} · Código de conferência ${esc(d.codigo)}</p>` : ''}`;
  },
  print(id) {
    const d = DB.get('documents', id), via = n => d.duasVias ? `<div class="mr-via">${n}ª via</div>` : '';
    const f = n => Pront.folha('', via(n) + this.corpoImpresso(d)); Pront.sair(d.duasVias ? f(1) + f(2).replace('mr-pdoc', 'mr-pdoc mr-quebrapag') : f(1));
  },
};
PT.documentos = p => {
  const ds = DB.all('documents').filter(d => d.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data) || (b.criadoEm || '').localeCompare(a.criadoEm || '')), pend = ds.filter(d => Docs.pendente(d)), resto = ds.filter(d => !Docs.pendente(d));
  const li = d => { const [st, cl] = Docs.situacao(d), f = Docs.faltam(d).length; return `<div class="li mr-li ${d.anulado ? 'mr-anulado' : ''}" onclick="Docs.edit('${d.id}')">${icon('file', 22)}<div class="grow"><div class="t">${esc(d.titulo)}</div><div class="s">${fmtDate(d.data)}${f && !d.anulado ? ` · ${f} ${f > 1 ? 'campos' : 'campo'} em branco` : ''}</div></div><span class="pill ${cl}">${st}</span></div>`; };
  return `<div class="toolbar"><div class="grow muted small">${ds.length} ${ds.length === 1 ? 'documento' : 'documentos'}</div><button class="btn primary" onclick="Docs.novo('${p.id}')">${icon('plus', 18)} Novo documento</button></div>${Docs.avisoFaltantes(p)}
  ${pend.length ? `<div class="card mb mr-pend"><h3>${icon('pen')} Aguardando assinatura <span class="pill warn">${pend.length}</span></h3>${pend.map(li).join('')}</div>` : ''}<div class="card" style="padding:6px 16px">${resto.length ? resto.map(li).join('') : empty(ds.length ? 'Os outros documentos aparecem aqui depois de assinados ou emitidos.' : 'Nenhum documento ainda. Toque em “Novo documento” para escolher um modelo.', 'file')}</div>`;
};
