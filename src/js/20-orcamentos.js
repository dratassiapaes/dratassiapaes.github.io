/* ======================= ORÇAMENTOS ======================= */
const ORC_ST = ['Em aberto', 'Aprovado', 'Em tratamento', 'Concluído', 'Recusado'];
const ORC_MOTIVOS = ['Achou caro', 'Vai pensar', 'Momento financeiro', 'Fechou em outro lugar', 'Medo ou insegurança', 'Não respondeu', 'Vai esperar outra época', 'Outro'];
ICONS.orcTela = '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M12 16.5V20M8 20.5h8"/><path d="m10 7.8 4.5 2.5-4.5 2.5z"/>';
const orcR = v => Math.round((Number(v) || 0) * 100 + 1e-6) / 100;
const Orc = {
  subtotal: b => orcR(sum((b.itens || []).map(i => orcR((+i.qtd || 1) * (+i.valor || 0))))),
  desconto(b) { const st = this.subtotal(b); return orcR(b.descontoTipo === '%' ? st * Math.min(100, Math.max(0, +b.desconto || 0)) / 100 : Math.min(st, Math.max(0, +b.desconto || 0))); },
  total(b) { return orcR(Math.max(0, this.subtotal(b) - this.desconto(b))); },
  // opções A/B: b.itens é sempre a opção escolhida, para o resto do sistema continuar lendo igual
  opcoes: b => b.opcoes?.length > 1 ? b.opcoes : [{ nome: '', itens: b.itens || [], desconto: b.desconto, descontoTipo: b.descontoTipo }],
  aberto: b => b.status === 'Em aberto',
  parcelas: id => DB.all('transactions').filter(x => x.orcamentoId === id),
  condicao(b, tot = this.total(b)) {
    const p = b.pag; if (!p || !(p.parcelas > 0)) return ''; const e = Math.min(+p.entrada || 0, tot), r = orcR(tot - e);
    return [e ? `Entrada de ${brl(e)} (${p.formaEntrada})` : '', r ? `${Fin.resumoParcelas(r, p.parcelas)} (${p.forma})` : ''].filter(Boolean).join(' + ');
  },
  diasParado: b => Math.max(0, diffDays(b.ultimoContato || b.data, todayISO())),
  // quem precisa de retorno: data combinada chegou ou 7 dias sem contato
  retomar: () => DB.all('budgets').filter(b => b.retornoEm ? ['Em aberto', 'Recusado'].includes(b.status) && b.retornoEm <= todayISO() : Orc.aberto(b) && Orc.diasParado(b) >= 7).sort((a, b) => Orc.total(b) - Orc.total(a)),
  pill: s => `<span class="pill ${{ 'Em aberto': 'info', Aprovado: 'ok', 'Em tratamento': 'warn', 'Concluído': 'ac', Recusado: 'err' }[s] || ''}">${esc(s)}</span>`,
  row(b, showP = true) {
    const venc = this.aberto(b) && b.validade && b.validade < todayISO(), nomes = (b.itens || []).map(i => i.nome).slice(0, 3).join(', ') || 'Orçamento', n = this.opcoes(b).length;
    return `<div class="li orc-li" onclick="App.editBudget('${b.id}')">${showP ? avatarHTML(pac(b.pacienteId)) : icon('file', 22)}<div class="grow"><div class="t">${esc(showP ? pacNome(b.pacienteId) : nomes)}</div><div class="s">${showP ? esc(nomes) + ' · ' : ''}${fmtDate(b.data)}${n > 1 && this.aberto(b) ? ` · ${n} opções` : ''}${b.assinatura ? ' · assinado' : ''}${b.motivoRecusa && b.status === 'Recusado' ? ' · ' + esc(b.motivoRecusa) : ''}${venc ? ' · <span class="err-t">validade vencida</span>' : ''}</div></div><div class="orc-lv"><b class="nowrap">${brl(this.total(b))}</b>${this.pill(b.status)}</div></div>`;
  },
  print(id) {
    const b = DB.get('budgets', id), p = pac(b.pacienteId), ops = this.aberto(b) ? this.opcoes(b) : [{ nome: '', itens: b.itens, desconto: b.desconto, descontoTipo: b.descontoTipo }];
    printDoc('Plano de Tratamento e Orçamento', `<style>.orcpd{margin:0 0 18px;page-break-inside:avoid}.orcpd h2{font-size:13pt;color:#7d5a35;margin:0 0 6px}.orcpd table td,.orcpd table th{border:0;border-bottom:1px solid #e3d5c0}.orcpd .n{text-align:right;white-space:nowrap}.orcpd .t th{background:#f5ecdf;font-size:13pt;border-bottom:2px solid #c9a06c}.orcpi{display:flex;justify-content:space-between;gap:12px;margin-bottom:16px}</style>
    <div class="orcpi"><div><b>Paciente:</b> ${esc(p?.nome)}</div><div><b>Data:</b> ${fmtDate(b.data)}</div><div><b>Válido até:</b> ${fmtDate(b.validade)}</div></div>
    ${ops.map(o => `<div class="orcpd">${ops.length > 1 ? `<h2>${esc(o.nome)}</h2>` : ''}<table><tr><th>Tratamento</th><th>Dente/Região</th><th class="n">Qtd</th><th class="n">Valor</th><th class="n">Total</th></tr>${o.itens.map(i => `<tr><td>${esc(i.nome)}${i.sessoes > 1 ? `<br><small>${i.sessoes} sessões</small>` : ''}</td><td>${esc(i.dente || '')}</td><td class="n">${i.qtd}</td><td class="n">${brl(i.valor)}</td><td class="n">${brl(i.qtd * i.valor)}</td></tr>`).join('')}
    ${this.desconto(o) ? `<tr><td colspan="4" class="n">Subtotal</td><td class="n">${brl(this.subtotal(o))}</td></tr><tr><td colspan="4" class="n">Desconto${o.descontoTipo === '%' ? ` (${numBR(o.desconto)}%)` : ''}</td><td class="n">- ${brl(this.desconto(o))}</td></tr>` : ''}<tr class="t"><th colspan="4" class="n">Investimento total</th><th class="n">${brl(this.total(o))}</th></tr></table>${this.condicao(b, this.total(o)) ? `<p style="margin:6px 0"><b>Pagamento:</b> ${esc(this.condicao(b, this.total(o)))}</p>` : ''}</div>`).join('')}
    ${b.condicoes ? `<p><b>Condições:</b> ${esc(b.condicoes)}</p>` : ''}${b.obs ? `<p><b>Observações:</b> <span class="prewrap">${esc(b.obs)}</span></p>` : ''}
    <p style="font-size:10pt">${ops.length > 1 ? 'Opção escolhida: ______________________. ' : ''}Declaro estar de acordo com o plano de tratamento e os valores acima apresentados.${b.assinadoEm ? ` Assinado em ${fmtDate(b.assinadoEm)}.` : ''}</p>`, { pacienteNome: p?.nome, sigPaciente: b.assinatura });
  },
  texto(b) {
    const p = pac(b.pacienteId), ops = this.aberto(b) ? this.opcoes(b) : [b], li = o => o.itens.map(i => `• ${i.nome}${i.dente ? ' (' + i.dente + ')' : ''}${i.qtd > 1 ? ' x' + i.qtd : ''}${i.sessoes > 1 ? `, ${i.sessoes} sessões` : ''}: ${brl(i.qtd * i.valor)}`).join('\n') + (this.desconto(o) ? `\nDesconto: - ${brl(this.desconto(o))}` : '');
    const itens = ops.length > 1 ? ops.map(o => `*${o.nome}: ${brl(this.total(o))}*\n${li(o)}${this.condicao(b, this.total(o)) ? '\n' + this.condicao(b, this.total(o)) : ''}`).join('\n\n') : li(ops[0]);
    const cond = [ops.length > 1 ? '' : this.condicao(b), b.condicoes].filter(Boolean).join('. ');
    return fillTpl(S().msgs.orcamento, msgVars(p, { itens, total: ops.length > 1 ? ops.map(o => brl(this.total(o))).join(' ou ') : brl(this.total(b)), condicoes: cond ? 'Pagamento: ' + cond : '', validade: fmtDate(b.validade) }));
  },
  contato(id, via) { const b = DB.get('budgets', id); if (b) DB.put('budgets', { ...b, ultimoContato: todayISO(), contatos: [...(b.contatos || []), { em: new Date().toISOString(), via }].slice(-30), ...(b.retornoEm && b.retornoEm <= todayISO() ? { retornoEm: addDays(todayISO(), 7) } : {}) }); },
  wa(id) { const b = DB.get('budgets', id), p = pac(b.pacienteId); if (!digits(p?.celular)) return openWA('', ''); openWA(p.celular, this.texto(b)); this.contato(id, 'envio'); refresh(); },
};
Pages.orcamentos = {
  title: () => 'Orçamentos',
  render() {
    const all = DB.all('budgets'), f = state.orcFiltro, q = norm(state.orcBusca || ''), ret = Orc.retomar();
    const bs = all.filter(b => (f === 'todos' || b.status === f) && (!q || norm(pacNome(b.pacienteId) + ' ' + (b.itens || []).map(i => i.nome).join(' ')).includes(q))).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    const S_ = s => all.filter(b => b.status === s), tot = l => orcR(sum(l.map(b => Orc.total(b)))), ab = S_('Em aberto'), ok = all.filter(b => ['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status)), rc = S_('Recusado'), dec = ok.length + rc.length;
    const fx = [['Até 7 dias', b => Orc.diasParado(b) < 7], ['7 a 30 dias', b => Orc.diasParado(b) >= 7 && Orc.diasParado(b) <= 30], ['Mais de 30 dias', b => Orc.diasParado(b) > 30]].map(([n, k]) => [n, ab.filter(k)]), mot = rc.reduce((o, b) => { const m = b.motivoRecusa || 'Não informado'; o[m] = o[m] || [0, 0]; o[m][0]++; o[m][1] += Orc.total(b); return o; }, {});
    const lim = state.orcMais ? 1e9 : 40;
    return `<div class="toolbar"><input type="search" class="orc-busca" placeholder="Buscar por paciente ou tratamento" aria-label="Buscar orçamento" value="${esc(state.orcBusca || '')}" onchange="state.orcBusca=this.value;refresh()"><div class="grow"></div><button class="btn primary" onclick="App.editBudget()">${icon('plus', 18)} Novo orçamento</button></div>
    <div class="orc-funil mb">${[['Em aberto', ab, 'info'], ['Aprovado', S_('Aprovado'), 'ok'], ['Em tratamento', S_('Em tratamento'), 'warn'], ['Concluído', S_('Concluído'), 'ac'], ['Recusado', rc, 'err']].map(([n, l, c]) => `<button class="card orc-et ${c} ${f === n ? 'on' : ''}" onclick="state.orcFiltro=state.orcFiltro==='${n}'?'todos':'${n}';refresh()"><span>${n} · ${l.length}</span><b>${brl(tot(l))}</b></button>`).join('')}</div>
    ${ret.length ? `<div class="card mb"><h3><span class="grow">${icon('clock')} Hora de retomar</span><span class="pill warn">${brl(tot(ret))} parado</span></h3>${ret.slice(0, 6).map(b => `<div class="li" onclick="App.editBudget('${b.id}')"><div class="grow"><div class="t">${esc(pacNome(b.pacienteId))} · ${brl(Orc.total(b))}</div><div class="s">${b.retornoEm ? 'Combinado para ' + fmtDate(b.retornoEm) : `Sem contato há ${Orc.diasParado(b)} dias`} · ${esc((b.itens || [])[0]?.nome || '')}</div></div><button class="btn" onclick="event.stopPropagation();App.orcRetomar('${b.id}')">${icon('wa', 18)} <span class="hide-sm">Retomar</span></button></div>`).join('')}${ret.length > 6 ? `<div class="muted small mt">e mais ${ret.length - 6}.</div>` : ''}</div>` : ''}
    <div class="toolbar"><div class="seg orc-seg">${['todos', ...ORC_ST].map(s => `<button class="${f === s ? 'on' : ''}" onclick="state.orcFiltro='${s}';refresh()">${s === 'todos' ? 'Todos' : s}</button>`).join('')}</div></div>
    <div class="card mb" style="padding:6px 16px">${bs.length ? bs.slice(0, lim).map(b => Orc.row(b)).join('') + (bs.length > lim ? `<button class="btn ghost" style="width:100%" onclick="state.orcMais=1;refresh()">Mostrar todos (${bs.length})</button>` : '') : empty(q ? 'Nada encontrado.' : 'Nenhum orçamento aqui.', 'file')}</div>
    <div class="grid g3"><div class="card"><h3>${icon('chart')} Conversão</h3><div class="orc-pct">${dec ? Math.round(ok.length / dec * 100) : 0}%</div><div class="small muted">${ok.length} aprovados de ${dec} já decididos<br>${dec ? Math.round(tot(ok) / (tot(ok) + tot(rc) || 1) * 100) : 0}% do valor (${brl(tot(ok))})</div></div>
    <div class="card"><h3>${icon('clock')} Dinheiro parado</h3>${fx.map(([n, l]) => `<div class="hbar"><div class="top"><span>${n} · ${l.length}</span><b>${brl(tot(l))}</b></div><div class="track"><div class="fill" style="width:${tot(ab) ? tot(l) / tot(ab) * 100 : 0}%"></div></div></div>`).join('')}</div>
    <div class="card"><h3>${icon('x')} Por que recusaram</h3>${rc.length ? Object.entries(mot).sort((a, b) => b[1][1] - a[1][1]).map(([k, [n, v]]) => `<div class="hbar"><div class="top"><span>${esc(k)} · ${n}</span><b>${brl(v)}</b></div></div>`).join('') : '<div class="muted small">Nenhuma recusa registrada.</div>'}</div></div>`;
  },
};
App.editBudget = (id, pre = {}) => {
  const b = id ? clone(DB.get('budgets', id)) : { data: todayISO(), validade: addDays(todayISO(), 30), status: 'Em aberto', itens: [], desconto: 0, descontoTipo: 'R$', condicoes: '', obs: '', ...clone(pre) };
  const ops = clone(Orc.opcoes(b)); let at = Math.min(b.opcao || 0, ops.length - 1); const aberto = Orc.aberto(b), pg = { entrada: '', formaEntrada: 'Pix', parcelas: 1, forma: 'Cartão de crédito', ...(b.pag || {}) }, fs = S().formas.map(f => f.nome), temParc = id ? Orc.parcelas(id) : [];
  const chave = z => JSON.stringify(Orc.opcoes(z).map(o => [o.nome, (o.itens || []).map(i => [i.nome, i.dente || '', +i.qtd || 1, +i.valor || 0]), Orc.total(o)])), antes = chave(b);
  const uso = {}; DB.all('budgets').forEach(z => (z.itens || []).forEach(i => uso[i.procId] = (uso[i.procId] || 0) + 1)); DB.all('appointments').forEach(z => (z.procedimentos || []).forEach(p => uso[p] = (uso[p] || 0) + 1));
  const procs = DB.all('procedures').filter(p => p.ativo !== false).sort((x, y) => x.nome.localeCompare(y.nome)), fav = [...procs].sort((x, y) => (uso[y.id] || 0) - (uso[x.id] || 0)).slice(0, 6);
  const depois = fn => async mm => { const s = await save(mm); if (!s) return false; setTimeout(() => fn(s.id), 0); };
  const m = UI.modal({ title: id ? `Orçamento ${Orc.pill(b.status)}` : 'Novo orçamento', size: 'lg',
    body: `${b.assinatura ? `<div class="alert ok">${icon('pen')}<div><b>Assinado pelo paciente${b.assinadoEm ? ' em ' + fmtDate(b.assinadoEm) : ''}</b><br><img class="sig-img" alt="Assinatura" src="${b.assinatura}"></div></div>` : ''}${b.status === 'Recusado' ? `<div class="alert err">${icon('x')}<div><b>Recusado${b.recusadoEm ? ' em ' + fmtDate(b.recusadoEm) : ''}</b>${b.motivoRecusa ? ': ' + esc(b.motivoRecusa) : ''}${b.recusaObs ? '<br>' + esc(b.recusaObs) : ''}</div></div>` : ''}${temParc.length ? `<div class="alert info">${icon('wallet')}<div>${temParc.length} lançamento(s) no financeiro: ${brl(sum(temParc.filter(x => x.pagoEm && x.tipo === 'receita'), 'valor'))} recebido, ${brl(sum(temParc.filter(x => !x.pagoEm), 'valor'))} em aberto. Mudar os itens aqui não altera as parcelas já criadas.</div></div>` : ''}
    <div class="form">${patientSelect('pacienteId', b.pacienteId)}
      ${F.input('Data', 'data', b.data, { type: 'date', col: 'c4 orc-dt' })}${F.input('Válido até', 'validade', b.validade, { type: 'date', col: 'c4 orc-dt' })}${id && !aberto ? F.select('Situação', 'status', ORC_ST, b.status, { col: 'c4' }) : F.input('Lembrar de retornar em', 'retornoEm', b.retornoEm || '', { type: 'date', col: 'c4' })}
      <div class="sec-t">Tratamento</div>
      <div class="orc-abas" data-skip id="orcAbas"></div>
      <div data-skip><div class="orc-add"><input type="search" id="orcProc" placeholder="Digite o procedimento para incluir" aria-label="Incluir procedimento" autocomplete="off"><div class="orc-res hide" id="orcRes"></div></div><div class="orc-fav">${fav.map(p => `<button type="button" class="chip" data-p="${p.id}">${icon('plus', 13)} ${esc(p.nome)}</button>`).join('')}</div></div>
      <div id="itens" data-skip></div>
      <div class="orc-tot" data-skip><label class="fld"><span>Desconto</span><input id="orcDesc" type="number" step="0.01" min="0" inputmode="decimal"></label><label class="fld"><span>Em</span><select id="orcDescT"><option value="R$">R$</option><option value="%">%</option></select></label><div class="total-box"><span class="small" id="orcSub"></span><span id="orcTot"></span></div></div>
      <div class="sec-t">Pagamento</div>
      ${F.money('Entrada (R$)', 'pag.entrada', pg.entrada, { col: 'c3' })}${F.select('Forma da entrada', 'pag.formaEntrada', fs, pg.formaEntrada, { col: 'c3' })}${F.input('Restante em (vezes)', 'pag.parcelas', pg.parcelas, { type: 'number', col: 'c3', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.select('Forma do restante', 'pag.forma', fs, pg.forma, { col: 'c3' })}
      <div class="orc-cond" id="orcCond"></div>
      <details class="fin-mais"><summary>${icon('lock', 15)} Só para você: taxa do cartão e ganho</summary><div class="orc-int" id="orcInt"></div></details>
      ${F.input('Outras condições (o paciente vê)', 'condicoes', b.condicoes, { ph: 'Ex.: 5% de desconto à vista no Pix' })}
      ${F.textarea('Observações (o paciente vê)', 'obs', b.obs, { rows: 2 })}
    </div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { const l = Orc.parcelas(id).filter(x => !x.pagoEm); if (!(await UI.confirm('Excluir este orçamento?', { danger: true, ok: 'Excluir' }))) return false; DB.del('budgets', id); if (l.length && await UI.confirm(`Excluir também ${l.length} parcela(s) em aberto deste orçamento? Os pagamentos já recebidos ficam no financeiro.`, { danger: true, ok: 'Excluir parcelas' })) l.forEach(x => DB.del('transactions', x.id)); refresh(); } }, ...(aberto ? [{ icon: 'x', label: 'Recusado', cls: 'ghost', onClick: depois(i => App.orcRecusar(i)) }] : [])] : [],
    actions: [
      { icon: 'print', label: 'Imprimir', onClick: depois(i => Orc.print(i)) },
      { icon: 'wa', label: 'Enviar', onClick: async mm => { const s = await save(mm); if (!s) return false; Orc.wa(s.id); } },
      { icon: 'orcTela', label: 'Apresentar', onClick: depois(i => App.orcMostrar(i)) },
      ...(b.assinatura || aberto ? [] : [{ icon: 'pen', label: 'Assinar', onClick: depois(i => App.orcAssinar(i)) }]),
      ...(aberto ? [{ icon: 'check', label: 'Aprovar', cls: 'accent', onClick: depois(i => App.approveBudget(i)) }] : []),
      { label: 'Salvar', cls: 'primary', onClick: async mm => { if (!(await save(mm))) return false; UI.toast('Orçamento salvo'); } },
    ] });
  m.classList.add('orc-ed'); const box = $('#itens', m);
  const addRow = (it = {}, foco) => {
    const d = document.createElement('div'); d.className = 'orc-it'; d._it = it; const custom = !it.nome;
    d.innerHTML = `<label class="fld orc-n"><span>Procedimento</span><input class="i-nome" value="${esc(it.nome || '')}" placeholder="Descreva"></label><label class="fld"><span>Dente ou região</span><input class="i-dente" value="${esc(it.dente || '')}" placeholder="Ex.: 11, 21"></label><label class="fld"><span>Qtd</span><input class="i-qtd" type="number" min="1" inputmode="numeric" value="${it.qtd || 1}"></label><label class="fld"><span>Sessões</span><input class="i-ses" type="number" min="1" inputmode="numeric" value="${it.sessoes || 1}"></label><label class="fld"><span>Valor de cada</span><input class="i-valor" type="number" step="0.01" min="0" inputmode="decimal" value="${it.valor ?? ''}"></label><button type="button" class="btn icon ghost i-del" aria-label="Remover item">${icon('trash', 18)}</button>`;
    $('.i-del', d).onclick = () => { d.remove(); recalc(); }; $$('input', d).forEach(i => i.oninput = recalc); box.appendChild(d); if (foco) $(custom ? '.i-nome' : '.i-dente', d).focus();
  };
  const incluir = p => { addRow(p ? { procId: p.id, nome: p.nome, valor: p.preco, qtd: 1 } : { procId: '_custom', nome: '', qtd: 1 }, true); recalc(); };
  const readItens = () => $$('.orc-it', box).map(d => { const nome = $('.i-nome', d).value.trim(), pr = proc(d._it.procId); return { ...d._it, procId: pr && pr.nome === nome ? pr.id : d._it.procId || '_custom', nome, dente: $('.i-dente', d).value.trim(), qtd: finInt($('.i-qtd', d).value, 1, 999), sessoes: finInt($('.i-ses', d).value, 1, 99), valor: Math.max(0, num($('.i-valor', d).value)) }; }).filter(i => i.nome);
  const guarda = () => { ops[at] = { ...ops[at], itens: readItens(), desconto: Math.max(0, num($('#orcDesc', m).value)), descontoTipo: $('#orcDescT', m).value }; return ops[at]; };
  const abas = () => { $('#orcAbas', m).innerHTML = `${ops.length > 1 ? ops.map((o, i) => `<button type="button" class="${i === at ? 'on' : ''}" data-o="${i}">${esc(o.nome)} <b>${brl(Orc.total(o))}</b></button>`).join('') : ''}${aberto && ops.length < 3 ? `<button type="button" data-nova>${icon('copy', 15)} ${ops.length > 1 ? 'Mais uma opção' : 'Oferecer opção A e B'}</button>` : ''}${ops.length > 1 && aberto ? `<button type="button" data-ren aria-label="Renomear opção">${icon('edit', 15)} Nome</button><button type="button" data-rem aria-label="Remover esta opção">${icon('trash', 15)}</button>` : ''}`; };
  const mostra = () => { box.innerHTML = ''; const o = ops[at]; (o.itens || []).forEach(i => addRow(i)); $('#orcDesc', m).value = o.desconto || ''; $('#orcDescT', m).value = o.descontoTipo || 'R$'; recalc(); };
  const recalc = () => {
    const o = guarda(), f = F.read(m).pag, tot = Orc.total(o), dsc = Orc.desconto(o); f.parcelas = finInt(f.parcelas, 1, 48); abas(); $('#orcTot', m).textContent = brl(tot); $('#orcSub', m).textContent = dsc ? `${brl(Orc.subtotal(o))} − ${brl(dsc)}` : 'Total';
    const e = +f.entrada || 0, passou = e > tot && tot > 0; $('#orcCond', m).innerHTML = passou ? '<span class="err-t">A entrada é maior que o total.</span>' : tot ? `<b>O paciente vai ver:</b> ${esc(Orc.condicao({ pag: f }, tot))}` : '';
    const ent = Math.min(e, tot), re = tot - ent, tx = orcR(ent * Fin.taxa(f.formaEntrada) / 100) + orcR(re * Fin.taxa(f.forma, Fin.credito(f.forma) ? f.parcelas : 1) / 100), cu = sum(o.itens.map(i => (+proc(i.procId)?.custo || 0) * i.qtd)), g = tot - tx - cu;
    $('#orcInt', m).innerHTML = [['Total para o paciente', tot], ['Taxa da maquininha', -tx], ['Material (custo do cadastro)', -cu]].map(([n, v]) => `<div class="fin-linha"><span>${n}</span><span>${brl(v)}</span></div>`).join('') + `<div class="fin-linha"><b>Fica para a clínica</b><b class="${g >= 0 ? 'ok-t' : 'err-t'}">${brl(g)}${tot ? ` (${Math.round(g / tot * 100)}%)` : ''}</b></div>`;
  };
  $('#orcAbas', m).onclick = async e => {
    const k = e.target.closest('button'); if (!k) return; guarda();
    if (k.dataset.o) at = +k.dataset.o; else if ('nova' in k.dataset) { if (ops.length === 1) ops[0].nome = ops[0].nome || 'Opção A'; ops.push({ ...clone(ops[at]), nome: 'Opção ' + 'ABC'[ops.length] }); at = ops.length - 1; } else if ('rem' in k.dataset) { if (!(await UI.confirm(`Remover ${esc(ops[at].nome)}?`, { danger: true, ok: 'Remover' }))) return; ops.splice(at, 1); at = 0; }
    else { const i = at; UI.modal({ title: 'Nome da opção', size: 'sm', body: F.input('Como o paciente vai ver', 'n', ops[i].nome, { ph: 'Ex.: Com porcelana' }), actions: [{ label: 'Pronto', cls: 'primary', onClick: q => { ops[i].nome = $('[name=n]', q).value.trim() || ops[i].nome; abas(); } }] }); return; }
    mostra();
  };
  const bp = $('#orcProc', m), rs = $('#orcRes', m);
  bp.oninput = () => { const q = norm(bp.value).trim(); rs.classList.toggle('hide', !q); if (!q) return; const l = procs.filter(p => q.split(/\s+/).every(w => norm(p.nome + ' ' + p.categoria).includes(w))).slice(0, 7); rs.innerHTML = l.map(p => `<button type="button" data-p="${p.id}"><span>${esc(p.nome)}</span><b>${brl(p.preco)}</b></button>`).join('') + `<button type="button" data-livre>${icon('edit', 15)}<span>Incluir “${esc(bp.value.trim())}” como item avulso</span></button>`; };
  bp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('button', rs)?.click(); } };
  rs.onclick = e => { const k = e.target.closest('button'); if (!k) return; if (k.dataset.p) incluir(proc(k.dataset.p)); else { addRow({ procId: '_custom', nome: bp.value.trim(), qtd: 1 }); $('.orc-it:last-child .i-valor', box).focus(); recalc(); } bp.value = ''; rs.classList.add('hide'); };
  $('.orc-fav', m).onclick = e => { const k = e.target.closest('[data-p]'); if (k) incluir(proc(k.dataset.p)); };
  $$('#orcDesc,#orcDescT,[name^="pag."]', m).forEach(i => i.addEventListener('input', recalc)); mostra();
  async function save(mm) {
    guarda(); const f = F.read(mm), o = ops[at];
    if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return null; }
    const vazia = ops.find(z => !z.itens.length); if (vazia) { UI.toast(ops.length > 1 ? `Inclua um procedimento em ${vazia.nome}` : 'Adicione ao menos um procedimento', 'err'); return null; }
    if (!f.data) f.data = todayISO(); f.pag.parcelas = finInt(f.pag.parcelas, 1, 48); f.pag.entrada = orcR(f.pag.entrada); if (f.pag.entrada > Math.min(...ops.map(z => Orc.total(z)))) { UI.toast('A entrada é maior que o total', 'err'); return null; }
    const n = { ...b, ...f, itens: o.itens, desconto: o.desconto, descontoTipo: o.descontoTipo, opcao: at }; if (ops.length > 1) n.opcoes = ops; else { delete n.opcoes; n.opcao = 0; }
    if (b.assinatura && chave(n) !== antes) { if (!(await UI.confirm('O paciente já assinou este orçamento. Mudar itens ou valores apaga a assinatura, e será preciso assinar de novo.', { ok: 'Mudar e apagar assinatura' }))) return null; delete n.assinatura; delete n.assinadoEm; }
    const s = DB.put('budgets', n); id = b.id = s.id; refresh(); return s;
  }
};
/* ---------- apresentação em tela cheia (nada interno aparece aqui) ---------- */
App.orcMostrar = id => {
  const b = DB.get('budgets', id), p = pac(b.pacienteId), c = S().clinica, ops = Orc.aberto(b) ? Orc.opcoes(b) : [b]; let sel = ops.length > 1 ? -1 : 0; $('.orc-show')?.remove();
  const el = document.createElement('div'); el.className = 'orc-show'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Apresentação do plano de tratamento');
  el.innerHTML = `<button class="btn icon ghost orc-fx" aria-label="Fechar apresentação">${icon('x', 22)}</button><div class="orc-in">${c.logoCompleto ? `<img class="orc-logo" src="${c.logoCompleto}" alt="${esc(c.nome)}">` : `<div class="orc-marca">${esc(c.nome)}</div>`}<h1>${esc((p?.nome || '').split(' ')[0])}, este é o seu plano</h1><p class="orc-sb">Preparado em ${dataExtenso(b.data)}${b.validade ? ` · válido até ${fmtDate(b.validade)}` : ''}</p>
    <div class="orc-ops n${ops.length}">${ops.map((o, i) => `<section class="orc-op" data-i="${i}">${ops.length > 1 ? `<h2>${esc(o.nome)}</h2>` : ''}${o.itens.map(t => `<div class="orc-pi"><div><b>${esc(t.nome)}</b><small>${[t.dente ? (/^[\d,\s e]+$/.test(t.dente) ? (/[,e]/.test(t.dente) ? 'dentes ' : 'dente ') : '') + esc(t.dente) : '', t.qtd > 1 ? `${t.qtd} unidades` : '', t.sessoes > 1 ? `${t.sessoes} sessões` : ''].filter(Boolean).join(' · ')}</small></div><span>${brl(t.qtd * t.valor)}</span></div>`).join('')}
      ${Orc.desconto(o) ? `<div class="orc-pi dsc"><div>Seu desconto</div><span>− ${brl(Orc.desconto(o))}</span></div>` : ''}<div class="orc-pt"><small>Investimento</small><strong>${brl(Orc.total(o))}</strong>${Orc.condicao(b, Orc.total(o)) ? `<p>${esc(Orc.condicao(b, Orc.total(o)))}</p>` : ''}</div>${ops.length > 1 ? `<button class="btn orc-esc" data-e="${i}">Prefiro esta</button>` : ''}</section>`).join('')}</div>
    ${b.condicoes ? `<p class="orc-ob">${esc(b.condicoes)}</p>` : ''}${b.obs ? `<p class="orc-ob prewrap">${esc(b.obs)}</p>` : ''}
    ${Orc.aberto(b) ? `<button class="btn primary orc-ok" ${sel < 0 ? 'disabled' : ''}>${icon('pen', 20)} Aprovar e assinar</button>` : b.assinatura ? `<div class="orc-as"><img src="${b.assinatura}" alt="Assinatura"><small>Assinado${b.assinadoEm ? ' em ' + fmtDate(b.assinadoEm) : ''}</small></div>` : ''}</div>`;
  document.body.appendChild(el); const fecha = () => { el.remove(); document.removeEventListener('keydown', tecla); }, tecla = e => { if (e.key === 'Escape' && !$('#modals .overlay')) fecha(); }; document.addEventListener('keydown', tecla); $('.orc-fx', el).onclick = fecha;
  $$('[data-e]', el).forEach(k => k.onclick = () => { sel = +k.dataset.e; $$('.orc-op', el).forEach(o => o.classList.toggle('on', +o.dataset.i === sel)); $$('[data-e]', el).forEach(z => z.innerHTML = +z.dataset.e === sel ? icon('check', 18) + ' Escolhida' : 'Prefiro esta'); $('.orc-ok', el).disabled = false; });
  const ok = $('.orc-ok', el); if (ok) ok.onclick = async () => { ok.disabled = true; const s = await App.orcAssinar(id, sel); ok.disabled = false; if (s) { fecha(); App.approveBudget(id); } };
};
App.orcEscolher = (id, i) => { const b = DB.get('budgets', id), o = b.opcoes?.[i]; return o ? DB.put('budgets', { ...b, itens: o.itens, desconto: o.desconto, descontoTipo: o.descontoTipo, opcao: i }) : b; };
App.orcAssinar = async (id, i) => {
  const b0 = DB.get('budgets', id), o = b0.opcoes?.[i] || b0; const sig = await signaturePad(`Aceite do tratamento · ${brl(Orc.total(o))}`); if (!sig) return null;
  const b = i >= 0 ? App.orcEscolher(id, i) : DB.get('budgets', id); const s = DB.put('budgets', { ...b, assinatura: sig, assinadoEm: todayISO() }); refresh(); UI.toast('Assinatura registrada'); return s;
};
App.orcRecusar = id => {
  const b = DB.get('budgets', id);
  UI.modal({ title: 'O paciente não quis agora', size: 'sm', body: `<div class="form">${F.select('Motivo', 'motivoRecusa', ORC_MOTIVOS, b.motivoRecusa, { empty: '— escolha —' })}${F.textarea('Detalhe (só você vê)', 'recusaObs', b.recusaObs || '', { rows: 2 })}${F.input('Tentar de novo em (opcional)', 'retornoEm', '', { type: 'date' })}</div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Registrar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.motivoRecusa) { UI.toast('Escolha o motivo', 'err'); return false; } DB.put('budgets', { ...DB.get('budgets', id), ...f, status: 'Recusado', recusadoEm: todayISO() }); UI.toast('Recusa registrada'); refresh(); } }] });
};
App.orcRetomar = id => {
  const b = DB.get('budgets', id), p = pac(b.pacienteId); if (!digits(p?.celular)) return UI.toast('Paciente sem celular cadastrado', 'err');
  const txt = fillTpl(S().msgs.orcRetorno ?? 'Olá, {{nome}}! Tudo bem? Aqui é da {{clinica}}. Queria saber se ficou alguma dúvida sobre o seu plano de tratamento ({{procedimento}}). Se quiser, conversamos sobre as opções e a melhor forma de pagamento.', msgVars(p, { procedimento: b.itens?.[0]?.nome || 'tratamento' }));
  UI.modal({ title: 'Retomar orçamento', body: `<div class="form">${F.textarea(`Mensagem para ${esc(p.nome)}`, 'msg', txt, { rows: 5 })}${F.input('Se não responder, lembrar de novo em', 'ret', addDays(todayISO(), 7), { type: 'date' })}</div>`, actions: [{ label: 'Já falei com o paciente', cls: 'ghost', onClick: m => fim(m, 'conversa') }, { label: 'Abrir WhatsApp', icon: 'wa', cls: 'wa', onClick: m => { openWA(p.celular, $('[name=msg]', m).value); fim(m, 'WhatsApp'); } }] });
  const fim = (m, via) => { const r = $('[name=ret]', m).value; Orc.contato(id, via); DB.put('budgets', { ...DB.get('budgets', id), retornoEm: r }); refresh(); };
};
/* ---------- aprovação ---------- */
App.approveBudget = id => {
  const b = DB.get('budgets', id); if (!b) return; if (!Orc.aberto(b)) return UI.toast('Este orçamento já foi decidido', 'err');
  const p = pac(b.pacienteId), pg = { entrada: '', formaEntrada: 'Pix', parcelas: 1, forma: 'Cartão de crédito', ...(b.pag || {}) }, fs = S().formas.map(f => f.nome), ja = Orc.parcelas(id), ops = b.assinatura ? [] : Orc.opcoes(b); let tot = Orc.total(b);
  const m = UI.modal({ title: 'Aprovar tratamento', body: `<div class="total-box mb"><span style="min-width:0">${esc(p?.nome)}</span><span data-tot></span></div><div class="form">
    ${ops.length > 1 ? F.select('Opção escolhida pelo paciente', '_op', ops.map((o, i) => [i, `${o.nome} · ${brl(Orc.total(o))}`]), b.opcao || 0) : ''}
    ${ja.length ? `<div class="alert warn" style="margin:0">${icon('alert')}<div>Já existem ${ja.length} lançamento(s) deste orçamento no financeiro. Aprovar agora <b>não cria parcelas repetidas</b>.</div></div>` : `
    ${F.money('Entrada (R$)', 'entrada', pg.entrada || '', { col: 'c6' })}${F.select('Forma da entrada', 'formaEntrada', fs, pg.formaEntrada, { col: 'c6' })}
    <div class="orc-ent">${F.check('Entrada já recebida hoje', 'entPaga', true)}</div>
    ${F.input('Restante em (vezes)', 'parcelas', pg.parcelas, { type: 'number', col: 'c4', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.select('Forma do restante', 'forma', fs, pg.forma, { col: 'c4' })}${F.input('1º vencimento', 'venc', todayISO(), { type: 'date', col: 'c4' })}
    ${F.check('<span data-pg></span>', 'pagoPrimeira', false)}
    <div class="orc-cond" data-cond></div>
    ${F.check('Não lançar no financeiro (só aprovar)', 'semFin', false)}`}</div>`,
    actions: [{ label: 'Aprovar', cls: 'primary', icon: 'check', onClick: mm => {
      const f = F.read(mm), at = DB.get('budgets', id); if (!at || !Orc.aberto(at)) { UI.toast('Este orçamento já foi aprovado', 'err'); return; }
      const ent = orcR(f.entrada), n = finInt(f.parcelas, 1, 48); if (ent > tot) { UI.toast('A entrada é maior que o total', 'err'); return false; } if (!ja.length && !f.semFin && !f.venc) { UI.toast('Informe o 1º vencimento', 'err'); return false; }
      const z = f._op !== undefined ? App.orcEscolher(id, +f._op) : at; DB.put('budgets', { ...z, status: 'Aprovado', aprovadoEm: todayISO(), retornoEm: '', ...(ja.length ? {} : { pag: { entrada: ent, formaEntrada: f.formaEntrada, parcelas: n, forma: f.forma } }) });
      if (!f.semFin && !Orc.parcelas(id).length) {
        const its = z.itens, base = { tipo: 'receita', categoria: 'Procedimentos', pacienteId: z.pacienteId, orcamentoId: id, competencia: todayISO(), descricao: 'Plano de tratamento: ' + (its[0]?.nome || '') + (its.length > 1 ? ` +${its.length - 1}` : '') };
        // o código das parcelas vem do orçamento: clicar duas vezes ou aprovar em dois aparelhos não duplica
        if (ent > 0) Fin.lancarParcelas({ ...base, descricao: base.descricao + ' (entrada)', valor: ent, forma: f.formaEntrada, parcelas: 1, venc: todayISO(), pagoPrimeira: f.entPaga, idBase: `orc-${id}-e` });
        const re = orcR(tot - ent), cr = Fin.credito(f.forma); if (re > 0) { if (cr && !f.pagoPrimeira && n > 1) Fin.lancarParcelas({ ...base, valor: re, forma: f.forma, parcelas: 1, venc: f.venc, idBase: `orc-${id}-p` }).forEach(x => DB.put('transactions', { ...x, cartaoParcelas: n })); else Fin.lancarParcelas({ ...base, valor: re, forma: f.forma, parcelas: n, venc: f.venc, pagoPrimeira: f.pagoPrimeira, idBase: `orc-${id}-p` }); }
      }
      UI.toast('Tratamento aprovado'); refresh();
    } }] });
  const up = () => { const f = F.read(m); if (f._op !== undefined) tot = Orc.total(ops[+f._op]); $('[data-tot]', m).textContent = brl(tot); if (ja.length) return; const n = finInt(f.parcelas, 1, 48), e = orcR(f.entrada), r = orcR(tot - e), cr = Fin.credito(f.forma); $('.orc-ent', m).classList.toggle('hide', !e); $('[data-pg]', m).textContent = cr ? 'Cartão já passado hoje' : 'Primeira parcela já foi paga';
    $('[data-cond]', m).innerHTML = e > tot ? '<span class="err-t">A entrada é maior que o total.</span>' : [e ? `Entrada de ${brl(e)}` : '', r ? (cr ? `cartão em ${esc(Fin.resumoParcelas(r, n))}. No financeiro fica uma única venda; a operadora faz o repasse.` : `${esc(Fin.resumoParcelas(r, n))}${n > 1 && f.venc ? `, de ${fmtDate(f.venc)} a ${fmtDate(addMonths(f.venc, n - 1))}` : ''}.`) : ''].filter(Boolean).join(' + '); };
  $$('input,select', m).forEach(i => i.addEventListener('input', up)); up();
};
DEMO_EXTRA.push((ps, t) => {
  const P = n => DB.all('procedures').find(p => p.nome.startsWith(n)), I = (n, x = {}) => ({ procId: P(n).id, nome: P(n).nome, dente: '', qtd: 1, sessoes: 1, valor: P(n).preco, ...x });
  const a = { nome: 'Lentes de porcelana', itens: [I('Lente de contato dental', { dente: '12, 11, 21, 22', qtd: 4 }), I('Clareamento em consultório', { sessoes: 2 })], desconto: 5, descontoTipo: '%' }, b = { nome: 'Facetas em resina', itens: [I('Faceta em resina', { dente: '12, 11, 21, 22', qtd: 4 }), I('Clareamento em consultório', { sessoes: 2 })], desconto: 0, descontoTipo: 'R$' };
  DB.put('budgets', { pacienteId: ps[3].id, data: addDays(t, -12), validade: addDays(t, 18), status: 'Em aberto', itens: a.itens, desconto: a.desconto, descontoTipo: a.descontoTipo, opcoes: [a, b], opcao: 0, condicoes: '', obs: '', pag: { entrada: 1000, formaEntrada: 'Pix', parcelas: 10, forma: 'Cartão de crédito' } });
  DB.put('budgets', { pacienteId: ps[5].id, data: addDays(t, -38), validade: addDays(t, -8), status: 'Recusado', recusadoEm: addDays(t, -30), motivoRecusa: 'Momento financeiro', itens: [I('Bioestimulador')], desconto: 0, descontoTipo: 'R$', condicoes: '', obs: '' });
  DB.put('budgets', { pacienteId: ps[1].id, data: addDays(t, -34), validade: addDays(t, -4), status: 'Em tratamento', aprovadoEm: addDays(t, -31), itens: [I('Coroa em porcelana', { dente: '26' }), I('Tratamento de canal', { dente: '26', sessoes: 2 })], desconto: 450, descontoTipo: 'R$', condicoes: '', obs: '' });
});
