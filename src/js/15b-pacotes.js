/* ---------- Pacotes de sessões ---------- */
const Pacotes = {
  AVISO: 30,
  de: pid => DB.all('packages').filter(k => k.pacienteId === pid).sort((a, b) => (b.data || '').localeCompare(a.data || '')),
  usos: k => [...(k.consumos || [])].sort((a, b) => (a.data + (a.em || '')).localeCompare(b.data + (b.em || ''))),
  saldo: k => Math.max(0, (+k.sessoes || 0) - (k.consumos || []).length),
  nome: k => k.nome || proc(k.procId)?.nome || 'Pacote de sessões',
  st(k) { if (k.cancelado) return ['cancelado', 'Cancelado', '']; if (!this.saldo(k)) return ['concluido', 'Concluído', 'ok']; if (k.validade) { const d = diffDays(todayISO(), k.validade); if (d < 0) return ['vencido', `Venceu em ${fmtDate(k.validade)}`, 'err']; if (d <= this.AVISO) return ['vencendo', d === 0 ? 'Vence hoje' : d === 1 ? 'Vence amanhã' : `Vence em ${d} dias`, 'warn']; } return ['ativo', 'Em andamento', 'info']; },
  /* Pacotes com saldo que pedem atenção (para a tela inicial ou o relacionamento, se quiserem usar). */
  alertas() { return DB.all('packages').filter(k => ['vencendo', 'vencido'].includes(this.st(k)[0])); },
  // falta cobrar: compara o valor do pacote com as cobranças antes de juros, multa ou desconto da baixa, como nos orçamentos
  falta: k => finR(Math.max(0, num(k.valor) - sum(Pacotes.cobrancas(k).map(Fin.original)))),
  // quanto o pacote ficou abaixo do preço cadastrado (sem preço no cadastro, não há com o que comparar)
  abaixo(k) { const tab = finR((+proc(k.procId)?.preco || 0) * (+k.sessoes || 0)); return { tab, desc: tab ? finR(tab - num(k.valor)) : 0 }; },
  limite(f, z0) { const a = this.abaixo(f), g = z0 ? this.abaixo(z0) : { tab: 0, desc: 0 }, bx = z0 ? Fin.descontoBaixas(this.cobrancas(z0)) : 0, l = Fin.limiteDesc(a.tab, a.desc + bx, g.tab, g.desc + bx); return { passou: a.tab > 0 && l.passou, min: a.tab ? finR(a.tab - Math.max(0, l.max - bx)) : 0 }; },
  // sessões já feitas e nada cobrado: sumir com o pacote é perdoar a dívida, e isso é só com a dentista
  semCobranca: k => num(k.valor) > 0 && !Pacotes.cobrancas(k).length,
  barraUsado(k, acao) { return (k.consumos || []).length > 0 && this.semCobranca(k) && Fin.soDona(`Este pacote de <b>${brl(k.valor)}</b> já tem sessões feitas e ainda não foi cobrado.`, `${acao} o pacote de ${Fin.quem(k)}, ${brl(k.valor)}, com sessões feitas e sem cobrança?`, k.pacienteId); },
  // recepção usando sessão de pacote que ninguém cobrou: a mesma trava em Finalizar e em Registrar sessão. Devolve true quando barrou
  barraSemCob(k, tarefa) {
    if (!Perfil.recepcao() || !this.semCobranca(k)) return false;
    UI.modal({ title: 'Pacote ainda não cobrado', size: 'sm', body: `<p style="margin-top:0" data-dona>O pacote ${esc(this.nome(k))}, de <b>${brl(k.valor)}</b>, ainda não tem cobrança no financeiro. Lance a cobrança antes de usar uma sessão.</p>`, actions: [{ label: 'Voltar', cls: 'ghost' }, { label: 'Deixar tarefa', onClick: () => Fin.tarefaDona(tarefa, k.pacienteId) }, { label: 'Gerar cobrança', cls: 'primary', onClick: () => { setTimeout(() => Pacotes.cobrar(k.id), 0); } }] }); return true;
  },
  cobrancas: k => DB.all('transactions').filter(x => x.pacoteId === k.id && x.tipo === 'receita'),
  proximo: k => DB.all('appointments').filter(a => a.pacoteId === k.id && a.data >= todayISO() && !['Cancelado', 'Atendido', 'Faltou'].includes(a.status)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))[0],
  /* Atendimento concluído que nasceu deste pacote e ainda não foi descontado. */
  aDescontar(k) { const us = k.consumos || []; return DB.all('appointments').filter(a => a.pacoteId === k.id && a.status === 'Atendido' && !us.some(u => u.agendamentoId === a.id)).sort((a, b) => a.data.localeCompare(b.data)); },

  editar(pid, id) {
    const k = id ? clone(DB.get('packages', id)) : { pacienteId: pid, sessoes: '', valor: '', data: todayISO(), validade: '', consumos: [] }, usadas = (k.consumos || []).length;
    const m = UI.modal({ title: id ? 'Editar pacote' : 'Novo pacote de sessões', body: `<div class="form">${F.select('Procedimento *', 'procId', procOptions(), k.procId, { empty: '— escolha —' })}${F.input('Nome do pacote', 'nome', k.nome, { ph: 'Em branco, usa o nome do procedimento' })}
      ${F.input('Número de sessões *', 'sessoes', k.sessoes, { type: 'number', col: 'c4', attrs: 'min="1" max="200" step="1" inputmode="numeric"' })}${F.money('Valor do pacote (R$)', 'valor', k.valor, { col: 'c4' })}${F.input('Dias entre sessões', 'intervalo', k.intervalo, { type: 'number', col: 'c4', ph: 'Opcional', attrs: 'min="1" step="1" inputmode="numeric"' })}
      <div class="muted small" data-ref></div>${F.input('Data da compra', 'data', k.data, { type: 'date', col: 'c6' })}${F.input('Validade', 'validade', k.validade, { type: 'date', col: 'c6' })}${F.textarea('Observações', 'obs', k.obs, { rows: 2 })}${id ? F.check('Pacote cancelado', 'cancelado', k.cancelado) : ''}</div>`,
      left: id ? [{ icon: 'trash', cls: 'ghost', label: 'Excluir', onClick: async () => {
        const co = this.cobrancas(k), ab = co.filter(x => !x.pagoEm), pago = Fin.recebido(co), msg = `Excluir este pacote${usadas ? ` e o registro de <b>${usadas === 1 ? '1 sessão já feita' : `${usadas} sessões já feitas`}</b>` : ''}?${pago ? ` Os ${brl(pago)} já recebidos continuam no financeiro.` : ''}`;
        if (this.barraUsado(k, 'Excluir')) return false;
        if (ab.length) { const r = await Fin.perguntaAberto(ab, { title: 'Excluir pacote', msg, so: 'Só o pacote', tudo: 'Pacote e cobranças', porque: 'pacote excluído' }); if (!r) return false; if (r === 'excluir') Fin.tiraAbertas(ab, 'pacote excluído'); }
        else if (!(await UI.confirm(msg, { danger: true, ok: 'Excluir pacote' }))) return false; DB.del('packages', id); Fin.registra('Pacote excluído', k, num(k.valor), `${this.nome(k)}, ${usadas} de ${k.sessoes} sessões feitas`); refresh(); UI.toast('Pacote excluído'); } }] : [],
      actions: [{ label: 'Salvar pacote', cls: 'primary', onClick: async mm => {
        const f = F.read(mm); f.sessoes = Math.round(num(f.sessoes)); if (!f.procId) { UI.toast('Escolha o procedimento', 'err'); return false; } if (f.sessoes < 1) { UI.toast('Informe o número de sessões', 'err'); return false; }
        if (f.sessoes < usadas) { UI.toast(`Já foram feitas ${usadas} sessões neste pacote`, 'err'); return false; } if (f.validade && f.data && f.validade < f.data) { UI.toast('A validade é anterior à data da compra', 'err'); return false; }
        if (Perfil.recepcao()) { const l = this.limite(f, id && DB.get('packages', id)); if (l.passou) { UI.toast(`O menor valor que você pode dar a este pacote é ${brl(l.min)}. Abaixo disso, peça para a dentista fazer.`, 'err'); $('[name=valor]', mm).focus(); return false; } }
        if (f.cancelado && !k.cancelado) { // cancelado de verdade: não pode continuar cobrando sem ninguém perceber
          const co = this.cobrancas(k), ab = co.filter(x => !x.pagoEm), pago = Fin.recebido(co);
          if (this.barraUsado(k, 'Cancelar')) return false;
          if (ab.length) { const r = await Fin.perguntaAberto(ab, { title: 'Cancelar pacote', msg: `O pacote deixa de contar sessões.${pago ? ` Os ${brl(pago)} já recebidos continuam no financeiro; se for devolver, abra o recebimento e toque em Devolver.` : ''}`, so: 'Manter cobranças', tudo: 'Tirar cobranças', porque: 'pacote cancelado' }); if (!r) return false; if (r === 'excluir') Fin.tiraAbertas(ab, 'pacote cancelado'); }
          else if (pago) UI.toast(`${brl(pago)} já recebidos continuam no financeiro. Para devolver, abra o recebimento.`);
        }
        const s = DB.put('packages', { ...k, ...(id ? DB.get('packages', id) : {}), ...f, valor: num(f.valor) }); if (id) { if (f.cancelado && !k.cancelado) Fin.registra('Pacote cancelado', k, num(k.valor), this.nome(k)); else if (num(k.valor) !== num(f.valor) || +k.sessoes !== f.sessoes) Fin.registra('Pacote alterado', k, num(k.valor), `agora ${brl(num(f.valor))}, de ${k.sessoes} para ${f.sessoes} sessões`); } if (!(f.cancelado && !k.cancelado)) UI.toast('Pacote salvo'); refresh(); if (!id && s.valor > 0) this.cobrar(s.id);
      } }] });
    const ref = () => { const f = F.read(m), pr = proc(f.procId), n = num(f.sessoes), v = num(f.valor); $('[data-ref]', m).textContent = [n && v ? `Sai por ${brl(v / n)} cada sessão` : '', pr?.preco && n ? `avulso na tabela: ${brl(pr.preco * n)}` : '', pr?.preco && n && Perfil.recepcao() ? `menor valor que você pode dar: ${brl(this.limite(f, id && DB.get('packages', id)).min)}` : ''].filter(Boolean).join(' · '); };
    m.addEventListener('input', ref); m.addEventListener('change', ref); ref();
  },

  sessao(id, usoId, agId) {
    const k = DB.get('packages', id), u0 = usoId && k.consumos.find(x => x.id === usoId), ag = agId && DB.get('appointments', agId); if (!usoId && !this.saldo(k)) return UI.toast('Este pacote não tem mais sessões', 'err');
    if (!usoId && this.barraSemCob(k, `Registrar uma sessão do pacote de ${Fin.quem(k)}, ${brl(k.valor)}, ainda sem cobrança?`)) return;
    const n = usoId ? this.usos(k).findIndex(x => x.id === usoId) + 1 : (k.consumos || []).length + 1, u = u0 ? clone(u0) : { data: ag?.data || todayISO(), obs: '', agendamentoId: agId || '' }, p = pac(k.pacienteId);
    const grava = async (mm, assinar) => {
      const f = F.read(mm); if (!f.data) { UI.toast('Informe a data', 'err'); return false; } if (mm._indo) return false; mm._indo = true;
      let sig = u.assinatura; if (assinar) { sig = await signaturePad(`Assinatura de ${esc(p?.nome || 'paciente')}`); if (!sig) { mm._indo = false; return false; } }
      const q = clone(DB.get('packages', id)); q.consumos = q.consumos || []; const novo = { ...u, ...f, id: u.id || uid(), em: u.em || new Date().toISOString() }; if (sig) novo.assinatura = sig;
      const i = q.consumos.findIndex(x => x.id === novo.id); if (i >= 0) q.consumos[i] = novo; else { if (!this.saldo(q)) { UI.toast('Este pacote não tem mais sessões', 'err'); return; } q.consumos.push(novo); }
      DB.put('packages', q); const s = this.saldo(q); UI.toast(usoId ? 'Sessão atualizada' : s ? `Sessão registrada. ${s === 1 ? 'Resta 1' : 'Restam ' + s}` : 'Última sessão registrada'); refresh();
    };
    const venc = !usoId && this.st(k)[0] === 'vencido';
    UI.modal({ title: `Sessão ${n} de ${k.sessoes}`, size: 'sm', body: `${venc ? `<div class="alert warn">${icon('alert')}<div>Este pacote venceu em ${fmtDate(k.validade)}. Você ainda pode registrar a sessão.</div></div>` : ''}<p class="bold" style="margin-top:0">${esc(this.nome(k))}</p><div class="form">${F.input('Data', 'data', u.data, { type: 'date' })}${F.textarea('Observação', 'obs', u.obs, { rows: 3, ph: 'Área tratada, parâmetros, como o paciente reagiu...' })}</div>${u.assinatura ? `<div class="muted small mt">Assinatura do paciente</div><img class="sig-img" src="${esc(u.assinatura)}" alt="Assinatura">` : ''}`,
      left: usoId ? [{ icon: 'trash', cls: 'ghost', label: 'Desfazer', onClick: async () => { if (!(await UI.confirm('Apagar o registro desta sessão? Ela volta para o saldo do pacote.', { danger: true, ok: 'Apagar registro' }))) return false; const q = clone(DB.get('packages', id)); q.consumos = q.consumos.filter(x => x.id !== usoId); DB.put('packages', q); Fin.registra('Sessão de pacote desfeita', q, num(q.valor), `${this.nome(q)}, sessão de ${fmtDate(u.data)}`); refresh(); UI.toast('Sessão devolvida ao saldo'); } }] : [],
      actions: [{ label: u.assinatura ? 'Assinar de novo' : 'Salvar e assinar', icon: 'pen', onClick: mm => grava(mm, true) }, { label: 'Salvar', cls: 'primary', onClick: mm => grava(mm, false) }] });
  },
  agendar(id) {
    const k = DB.get('packages', id), pr = proc(k.procId), ult = this.usos(k).at(-1), t = todayISO(), pre = { pacienteId: k.pacienteId, procedimentos: k.procId ? [k.procId] : [], pacoteId: id, valor: 0, obs: `Pacote: sessão ${(k.consumos || []).length + 1} de ${k.sessoes}` }; if (pr?.duracao) pre.duracao = pr.duracao;
    if (ult && +k.intervalo) { const d = addDays(ult.data, +k.intervalo); pre.data = d < t ? t : d; } App.newAppt(pre);
  },
  cobrar(id) {
    const k = DB.get('packages', id), falta = this.falta(k), usado = n => DB.all('transactions').some(x => x.id.startsWith(`pac-${id}-${n}-`)); let n = 1; while (usado(n)) n++;
    // o código da cobrança vem do pacote: o lançamento já nasce ligado a ele e não se repete em dois aparelhos
    App.editTrans(null, { idBase: `pac-${id}-${n}`, tipo: 'receita', categoria: S().catReceita.includes('Pacotes / Sessões') ? 'Pacotes / Sessões' : S().catReceita[0], descricao: `Pacote ${this.nome(k)} (${k.sessoes} sessões)`, valor: falta || '', pacienteId: k.pacienteId, pagoEm: null, pacoteId: id });
  },
  imprimir(id) {
    const k = DB.get('packages', id), p = pac(k.pacienteId);
    printDoc('Controle de Sessões', `<p><b>Paciente:</b> ${esc(p?.nome)}<br><b>Pacote:</b> ${esc(this.nome(k))}<br><b>Compra:</b> ${fmtDate(k.data)}${k.validade ? ` &nbsp; <b>Validade:</b> ${fmtDate(k.validade)}` : ''} &nbsp; <b>Saldo:</b> ${this.saldo(k)} de ${k.sessoes}</p><table><tr><th>Sessão</th><th>Data</th><th>Observação</th><th>Assinatura</th></tr>${this.usos(k).map((u, i) => `<tr><td>${i + 1}</td><td>${fmtDate(u.data)}</td><td>${esc(u.obs || '')}</td><td>${u.assinatura ? `<img src="${esc(u.assinatura)}" style="height:34px">` : ''}</td></tr>`).join('')}</table>`, { assProf: false, pacienteNome: p?.nome });
  },
  cartao(k) {
    const [st, txt, cor] = this.st(k), us = this.usos(k), s = this.saldo(k), px = this.proximo(k), co = this.cobrancas(k), dv = Fin.devolvido(co), pago = Fin.recebido(co), aberto = sum(co.filter(x => !x.pagoEm), 'valor'), ad = s && !k.cancelado ? this.aDescontar(k)[0] : null, n = +k.sessoes || 0;
    return `<div class="card pk ${/cancelado|concluido/.test(st) ? 'pk-off' : ''}"><div class="pk-h"><div class="grow"><h3>${esc(this.nome(k))}</h3><span class="pill ${cor}">${txt}</span></div><div class="pk-s"><b>${s}</b><span>de ${n}<br>${s === 1 ? 'restante' : 'restantes'}</span></div></div>
      ${n <= 30 ? `<div class="pk-b">${Array.from({ length: n }, (_, i) => us[i] ? `<button class="on" onclick="Pacotes.sessao('${k.id}','${us[i].id}')" aria-label="Sessão ${i + 1}, ${fmtDate(us[i].data)}"><i>${icon('check', 16, 3)}</i><small>${fmtDate(us[i].data).slice(0, 5)}</small></button>` : `<span><i>${i + 1}</i></span>`).join('')}</div>` : `<div class="hbar mt"><div class="track"><div class="fill" style="width:${us.length / n * 100}%"></div></div></div>`}
      ${ad ? `<div class="alert info ce-rasc">${icon('calendar')}<div class="grow">Atendimento de ${fmtDate(ad.data)} ainda não foi descontado.</div><button class="btn sm" onclick="Pacotes.sessao('${k.id}',null,'${ad.id}')">Descontar</button></div>` : ''}
      <dl class="pk-i">${k.validade ? `<div><dt>Validade</dt><dd>${fmtDate(k.validade)}</dd></div>` : ''}<div><dt>Valor</dt><dd>${brl(k.valor)}</dd></div><div><dt>Cobrança</dt><dd>${co.length ? [pago ? `${brl(pago)} pago` : '', dv ? `${brl(dv)} devolvido` : '', aberto ? `<span class="warn-t">${brl(aberto)} em aberto</span>` : ''].filter(Boolean).join(' · ') : num(k.valor) ? '<span class="warn-t">Não lançada</span>' : '—'}</dd></div>${px ? `<div><dt>Próxima</dt><dd><button class="pk-l" onclick="App.editAppt('${px.id}')">${fmtDate(px.data).slice(0, 5)} às ${esc(px.hora)}</button></dd></div>` : ''}</dl>
      ${us.some(u => u.obs || u.assinatura) ? `<details class="pk-d"><summary>Histórico das sessões</summary>${us.map((u, i) => `<button onclick="Pacotes.sessao('${k.id}','${u.id}')"><b>${i + 1}ª · ${fmtDate(u.data)}</b><span>${esc(u.obs || 'Sem observação')}</span>${u.assinatura ? '<span class="pill ok">Assinada</span>' : ''}</button>`).join('')}</details>` : ''}${k.obs ? `<div class="muted small">${esc(k.obs)}</div>` : ''}
      <div class="btns">${s && !k.cancelado ? `<button class="btn primary" onclick="Pacotes.sessao('${k.id}')">${icon('check', 18)} Registrar sessão</button><button class="btn" onclick="Pacotes.agendar('${k.id}')">${icon('calendar', 18)} Agendar próxima</button>` : ''}${!k.cancelado && this.falta(k) ? `<button class="btn" onclick="Pacotes.cobrar('${k.id}')">${icon('wallet', 18)} Gerar cobrança</button>` : ''}<button class="btn icon" onclick="Pacotes.imprimir('${k.id}')" aria-label="Imprimir">${icon('print', 18)}</button><button class="btn icon" onclick="Pacotes.editar('${k.pacienteId}','${k.id}')" aria-label="Editar pacote">${icon('edit', 18)}</button></div></div>`;
  },
};
PT.pacotes = p => {
  const l = Pacotes.de(p.id), fim = k => /cancelado|concluido/.test(Pacotes.st(k)[0]), at = l.filter(k => !fim(k)), ve = l.filter(fim), rest = sum(at.map(k => Pacotes.saldo(k)));
  if (!l.length) return `<div class="card an-vazia">${icon('layers', 44, 1.4)}<h3>Nenhum pacote ainda</h3><p class="muted">Acompanhe as sessões compradas, as feitas e as que ainda faltam.</p><div class="btns" style="justify-content:center"><button class="btn primary" onclick="Pacotes.editar('${p.id}')">${icon('plus', 18)} Novo pacote</button></div></div>`;
  return `<div class="toolbar"><div class="grow muted small">${at.length ? `${at.length} pacote${at.length > 1 ? 's' : ''} em andamento · ${rest} ${rest === 1 ? 'sessão restante' : 'sessões restantes'}` : 'Controle de sessões compradas, feitas e que ainda faltam.'}</div><button class="btn primary" onclick="Pacotes.editar('${p.id}')">${icon('plus', 18)} Novo pacote</button></div>
  ${at.length ? `<div class="pk-g">${at.map(k => Pacotes.cartao(k)).join('')}</div>` : `${Op.vazio('layers', 'Nenhum pacote em andamento', 'Os pacotes vendidos aparecem aqui, com as sessões que faltam.')}`}${ve.length ? `<div class="ag-day-title">Encerrados</div><div class="pk-g">${ve.map(k => Pacotes.cartao(k)).join('')}</div>` : ''}`;
};

/* ---------- Exemplos: mapas, pacotes e ilustrações no lugar de fotos ---------- */
DEMO_EXTRA.push((ps, t) => {
  const pr = DB.all('procedures'), P = re => pr.find(x => re.test(x.nome)), prod = re => DB.all('products').find(x => x.ativo !== false && re.test(x.nome)), tox = prod(/toxina/i), ah = prod(/hialur/i);
  const pt = (o, x) => ({ id: uid(), ...o, prod: x?.nome || o.prod || '', prodId: x?.id || '', reg: ceRegiao(o.v, o.x, o.y) });
  const T = [[150, 98, 3], [122, 102, 2], [178, 102, 2], [150, 134, 4], [136, 131, 3], [164, 131, 3], [78, 160, 3], [222, 160, 3]].map(([x, y, u]) => pt({ v: 'frente', x, y, u, un: 'U', plano: 'Intramuscular', lote: 'TX2309A' }, tox));
  const H = [[134, 265, .2], [166, 265, .2], [140, 287, .3], [160, 287, .3]].map(([x, y, u]) => pt({ v: 'frente', x, y, u, un: 'ml', plano: 'Submucoso', tec: 'Retroinjeção linear', lote: 'AH8812' }, ah)), M = ['D', 'E'].flatMap(l => [[138, 250], [146, 272]].map(([x, y]) => pt({ v: 'perfil' + l, x: l === 'D' ? x : 300 - x, y, u: 5, un: 'U', plano: 'Intramuscular', lote: 'TX2309A' }, tox)));
  const pts = [...T, ...H, ...M]; DB.put('facemaps', { pacienteId: ps[0].id, data: addDays(t, -7), produto: [tox?.nome, ah?.nome].filter(Boolean).join(' + '), lote: 'TX2309A, AH8812', regiao: 'Terço superior, lábios e masseter', obs: 'Exemplo.', fotos: [], pontos: pts, total: sum(pts.filter(x => x.un === 'U'), 'u') });
  const pk = (p, re, n, valor, dias, val, usos, x = {}) => { const q = P(re); return q && DB.put('packages', { pacienteId: p.id, procId: q.id, nome: '', sessoes: n, valor, data: addDays(t, dias), validade: addDays(t, val), consumos: usos.map(([d, obs]) => ({ id: uid(), data: addDays(t, d), obs, em: '' })), ...x }); };
  const a = pk(ps[0], /papada|limpeza de pele/i, 6, 2800, -50, 20, [[-50, 'Primeira sessão, sem intercorrências.'], [-29, 'Leve edema, orientada.'], [-8, '']], { intervalo: 21 }); if (a) DB.put('transactions', { tipo: 'receita', descricao: 'Pacote ' + Pacotes.nome(a), categoria: 'Pacotes / Sessões', valor: 2800, vencimento: a.data, pagoEm: a.data, forma: 'Pix', pacienteId: ps[0].id, pacienteNome: ps[0].nome, pacoteId: a.id });
  pk(ps[3], /corporal|drenagem|massagem|limpeza de pele/i, 10, 1500, -20, 160, [[-20, ''], [-13, ''], [-6, '']]);
  // Ilustrações no lugar de fotos: nenhuma pessoa real aparece nos exemplos.
  (async () => { for (const [ang, v] of [['frente', 'frente'], ['perfd', 'perfilD']]) for (const antes of [1, 0]) { const i = await ftImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="-42 -55 384 512"><rect x="-42" y="-55" width="384" height="512" fill="${antes ? '#dfe3e2' : '#e6e1da'}"/>${ceArte(v, CE_PAPEL, { linhas: !!antes })}<text x="150" y="446" text-anchor="middle" font-size="11" fill="#8f8174" font-family="Arial">Ilustração de exemplo</text></svg>`)), c = document.createElement('canvas'); c.width = 900; c.height = 1200; c.getContext('2d').drawImage(i, 0, 0, 900, 1200); await Photos.guardar(ps[0].id, c.toDataURL('image/jpeg', .85), { categoria: antes ? 'Antes' : 'Depois', angulo: ang, data: addDays(t, antes ? -60 : -7), descricao: 'Ilustração' }); } })().catch(e => console.warn('demo fotos', e));
});
