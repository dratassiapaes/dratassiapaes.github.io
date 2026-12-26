/* ======================= ORÇAMENTOS ======================= */
const ORC_ST = ['Em aberto', 'Aprovado', 'Em tratamento', 'Concluído', 'Recusado'];
const ORC_MOTIVOS = ['Achou caro', 'Vai pensar', 'Momento financeiro', 'Fechou em outro lugar', 'Medo ou insegurança', 'Não respondeu', 'Vai esperar outra época', 'Outro'];
ICONS.orcTela = '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M12 16.5V20M8 20.5h8"/><path d="m10 7.8 4.5 2.5-4.5 2.5z"/>';
const orcR = v => Math.round((Number(v) || 0) * 100 + 1e-6) / 100;
const Orc = {
  subtotal: b => orcR(sum((b.itens || []).map(i => orcR((+i.qtd || 1) * (+i.valor || 0))))),
  desconto(b) { const st = this.subtotal(b); return orcR(b.descontoTipo === '%' ? st * Math.min(100, Math.max(0, +b.desconto || 0)) / 100 : Math.min(st, Math.max(0, +b.desconto || 0))); },
  total(b) { return orcR(Math.max(0, this.subtotal(b) - this.desconto(b))); },
  /* limite de desconto da recepção. Preço de tabela: o maior entre o do cadastro (pelo nome, ou pelo código se o nome mudou) e o que o item já teve (i.tabela, ou antes[nome]), que é o preço deixado pela dentista */
  tabela(i, antes = {}) { const k = norm(i.nome).trim(), q = proc(i.procId), p = q && norm(q.nome).trim() === k ? q : DB.all('procedures').find(x => norm(x.nome).trim() === k) || q; return Math.max(+p?.preco || 0, +i.tabela || 0, antes[k] || 0); },
  // quanto a opção ficou abaixo da tabela, somando desconto e valor reduzido item a item
  abaixo(o, antes) { const tab = orcR(sum((o.itens || []).map(i => orcR((+i.qtd || 1) * Math.max(this.tabela(i, antes), +i.valor || 0))))); return { tab, desc: orcR(tab - this.total(o)) }; },
  // maior desconto escrito em texto livre ("5% de desconto à vista", "desconto de R$ 100"), em reais
  descTexto(t, tab) {
    const d = '(?:desconto|abatimento|off\\b|a menos)', p = '(\\d+(?:[.,]\\d+)?)\\s*(?:%|por cento)', r = 'R\\$\\s*(\\d[\\d.]*(?:,\\d{1,2})?)', meio = '\\s*(?:\\([^)]*\\)\\s*)?(?:de\\s+)?', ate = '[^.,;%\\d\\n]{0,40}';
    const acha = (n, f) => [n + meio + d, d + ate + n].flatMap(x => [...String(t || '').matchAll(new RegExp(x, 'gi'))].map(z => f(z[1])));
    return orcR(Math.max(0, ...acha(p, v => tab * Math.min(100, parseFloat(v.replace(',', '.'))) / 100), ...acha(r, v => dinheiro(v) || 0)));
  },
  // opções A/B: b.itens é sempre a opção escolhida, para o resto do sistema continuar lendo igual
  opcoes: b => b.opcoes?.length > 1 ? b.opcoes : [{ nome: '', itens: b.itens || [], desconto: b.desconto, descontoTipo: b.descontoTipo }],
  /* anulado: { em, autor, motivo, antes } (antes = situação anterior). O status também vira 'Cancelado', para quem filtra por situação já deixar de contar. */
  cancelado: b => !!b.anulado,
  aberto: b => b.status === 'Em aberto' && !b.anulado,
  // foi assinado algum dia, mesmo que uma mudança tenha apagado a assinatura depois: é registro, não se apaga
  jaAssinado: b => !!b.assinatura || (b.historico || []).some(h => h.assinatura),
  canceladoTxt: b => `em ${new Date(b.anulado.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} por ${esc(b.anulado.autor)}. Motivo: ${esc(b.anulado.motivo)}`,
  historicoHTML: b => !b.historico?.length ? '' : `<details class="fin-mais"><summary>${icon('history', 15)} Mudanças depois de aprovado (${b.historico.length})</summary>${[...b.historico].reverse().map(h => `<div class="fin-linha orc-hi"><span>${new Date(h.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · ${esc(h.quem || '')}<small>${h.txt ? esc(h.txt) : 'Mudou ' + esc(h.oque || 'itens ou valores')}${h.assinadoEm ? `. A assinatura de ${fmtDate(h.assinadoEm)} foi apagada` : ''}</small></span><b>${h.de === h.para ? brl(h.para) : `${brl(h.de)} → ${brl(h.para)}`}</b></div>`).join('')}</details>`,
  // valor que a cobrança tinha antes de juros, multa ou desconto na baixa: é o que se compara com o total do orçamento
  cobrado: id => orcR(sum(Orc.parcelas(id).filter(x => x.tipo === 'receita').map(Fin.original)) + Orc.credito(id)),
  // parte de um pagamento feito antes, usado também em outro atendimento, que foi descontada deste orçamento (usos[orçamento])
  credito: id => { const b = DB.get('budgets', id); return b && Orc.aprovado(b) ? orcR(sum(DB.all('transactions').map(x => +x.usos?.[id] || 0))) : 0; }, // só enquanto o orçamento vale: se ele volta para Em aberto ou é recusado, a sobra fica livre
  aprovado: b => !b.anulado && ['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status),
  // aprovado e com parte do valor sem cobrança. b.semCobranca: valor que a pessoa decidiu não lançar (não avisa de novo)
  falta: b => Orc.aprovado(b) ? orcR(Math.max(0, Orc.total(b) - Orc.cobrado(b.id))) : 0,
  semCobranca() { const c = {}; DB.all('transactions').forEach(x => { if (x.orcamentoId && x.tipo === 'receita') c[x.orcamentoId] = (c[x.orcamentoId] || 0) + Fin.original(x); Object.entries(x.usos || {}).forEach(([i, v]) => { c[i] = (c[i] || 0) + (+v || 0); }); }); return DB.all('budgets').filter(b => this.aprovado(b) && this.total(b) - (c[b.id] || 0) > (+b.semCobranca || 0) + .005).sort((a, b) => (b.aprovadoEm || b.data || '').localeCompare(a.aprovadoEm || a.data || '')); },
  /* Sessões que a dentista já deixou para este procedimento: neste orçamento (base), no plano de tratamento ou em outro do mesmo paciente.
     Cada sessão cobre um atendimento, então aumentar é dar atendimento de graça. i.sesRef = quantas eram antes de a recepção aumentar */
  sessoesDe(b, base) {
    const k = i => norm(i.nome).trim(), n = i => finInt(i.sesRef ?? i.sessoes, 1, 99), m = {}, poe = l => (l || []).forEach(i => { m[k(i)] = Math.max(m[k(i)] || 1, n(i)); });
    if (base) this.opcoes(base).forEach(o => poe(o.itens)); if (base && this.aprovado(base)) return m;
    poe(b.planoId && DB.get('plans', b.planoId)?.itens); DB.all('budgets').forEach(z => { if (z.pacienteId === b.pacienteId && z.id !== b.id) this.opcoes(z).forEach(o => poe(o.itens)); }); return m;
  },
  // itens com mais sessões do que a dentista deixou: [nome, antes, agora]
  sessoesAMais: l => (l || []).filter(i => +i.sesRef > 0 && finInt(i.sessoes, 1, 99) > +i.sesRef).map(i => [i.nome, +i.sesRef, finInt(i.sessoes, 1, 99)]),
  /* Orçamento que nasceu do plano de tratamento: aprovar marca no plano os itens dele e leva para lá o que foi incluído só no orçamento; se a aprovação cair, volta como era.
     b.planoItens: ids dos itens que esta aprovação marcou. No plano, item.doOrc = orçamento de onde ele veio */
  planoMarca(b) {
    const pl = b.planoId && DB.get('plans', b.planoId), k = i => norm(i.nome) + '|' + (i.dente || ''), l = (b.itens || []).map(k), ids = []; if (!pl) return ids;
    const itens = (pl.itens || []).map(i => { const n = i.status === 'planejado' ? l.indexOf(k(i)) : -1; if (n < 0) return i; l.splice(n, 1); ids.push(i.id); return { ...i, status: 'aprovado' }; });
    itens.forEach(i => { const n = ids.includes(i.id) ? -1 : l.indexOf(k(i)); if (n >= 0) l.splice(n, 1); }); // já está no plano, aprovado ou em andamento
    const fase = [...(pl.fases || [])].at(-1)?.id || ''; (b.itens || []).forEach(i => { const n = l.indexOf(k(i)); if (n < 0) return; l.splice(n, 1); const v = Plano.item({ faseId: fase, procId: i.procId || '', nome: i.nome, dente: i.dente || '', tipo: Odo.tipoDe(i.nome), valor: orcR((+i.qtd || 1) * (+i.valor || 0)), sessoes: finInt(i.sessoes, 1, 99), status: 'aprovado', doOrc: b.id }); itens.push(v); ids.push(v.id); });
    if (ids.length) DB.put('plans', { ...pl, itens }); return ids;
  },
  planoVolta(b) {
    const pl = b.planoId && b.planoItens?.length && DB.get('plans', b.planoId); if (!pl) return;
    const outros = new Set(DB.all('budgets').filter(x => x.id !== b.id && x.planoId === pl.id && this.aprovado(x)).flatMap(x => x.planoItens || []));
    DB.put('plans', { ...pl, itens: (pl.itens || []).filter(i => !(i.doOrc === b.id && i.status === 'aprovado' && !+i.feitas && !i.registros?.length)).map(i => i.status === 'aprovado' && b.planoItens.includes(i.id) && !outros.has(i.id) ? { ...i, status: 'planejado' } : i) });
  },
  // rascunhos de orçamento novo guardados neste aparelho, do mais recente para o mais antigo (cada um leva o próprio paciente)
  rascunhos: pid => Object.keys(localStorage).filter(k => k.startsWith('cs_rasc|orcamento|')).map(k => k.split('|')[2]).map(chave => ({ chave, b: Rasc.ler('orcamento', chave) })).filter(r => r.b && (!pid || r.b.pacienteId === pid)).sort((a, b) => (b.b._em || '').localeCompare(a.b._em || '')),
  parcelas: id => DB.all('transactions').filter(x => x.orcamentoId === id),
  condicao(b, tot = this.total(b)) {
    const p = b.pag; if (!p || !(p.parcelas > 0)) return ''; const e = Math.min(+p.entrada || 0, tot), r = orcR(tot - e);
    const q = !r || !p.venc ? '' : p.parcelas > 1 && !Fin.credito(p.forma) ? `, de ${fmtDate(p.venc)} a ${fmtDate(addMonths(p.venc, p.parcelas - 1))}` : `, em ${fmtDate(p.venc)}`; // p.venc: 1º vencimento combinado
    return [e ? `Entrada de ${brl(e)} (${p.formaEntrada})` : '', r ? `${Fin.resumoParcelas(r, p.parcelas)} (${p.forma})${q}` : ''].filter(Boolean).join(' + ');
  },
  // o pagamento que o paciente leu e assinou. Fica guardado em texto: mudar a data depois não muda o que está assinado
  assinado: b => b.assinatura && b.assCond || Orc.condicao(b),
  diasParado: b => Math.max(0, diffDays(b.ultimoContato || b.data, todayISO())),
  // quem precisa de retorno: data combinada chegou ou 7 dias sem contato
  retomar: () => DB.all('budgets').filter(b => !b.anulado && (b.retornoEm ? ['Em aberto', 'Recusado'].includes(b.status) && b.retornoEm <= todayISO() : Orc.aberto(b) && Orc.diasParado(b) >= 7)).sort((a, b) => Orc.total(b) - Orc.total(a)),
  pill: s => `<span class="pill ${{ 'Em aberto': 'info', Aprovado: 'ok', 'Em tratamento': 'warn', 'Concluído': 'ac', Recusado: 'err', Cancelado: 'orc-can' }[s] || ''}">${esc(s)}</span>`,
  row(b, showP = true) {
    const venc = this.aberto(b) && b.validade && b.validade < todayISO(), nomes = (b.itens || []).map(i => i.nome).slice(0, 3).join(', ') || 'Orçamento', n = this.opcoes(b).length;
    return `<div class="li orc-li ${b.anulado ? 'orc-off' : ''}" onclick="App.editBudget('${b.id}')">${showP ? avatarHTML(pac(b.pacienteId)) : icon('file', 22)}<div class="grow"><div class="t">${esc(showP ? pacNome(b.pacienteId) : nomes)}</div><div class="s">${showP ? esc(nomes) + ' · ' : ''}${fmtDate(b.data)}${n > 1 && this.aberto(b) ? ` · ${n} opções` : ''}${b.assinatura ? ' · assinado' : ''}${b.anulado ? ' · ' + esc(b.anulado.motivo) : ''}${b.motivoRecusa && b.status === 'Recusado' ? ' · ' + esc(b.motivoRecusa) : ''}${venc ? ' · <span class="err-t">validade vencida</span>' : ''}</div></div><div class="orc-lv"><b class="nowrap">${brl(this.total(b))}</b>${this.pill(b.anulado ? 'Cancelado' : b.status)}</div></div>`;
  },
  // nenhum orçamento ainda (tela geral ou ficha do paciente)
  vazio: pid => `<div class="card an-vazia">${icon('file', 44, 1.4)}<h3>Nenhum orçamento ainda</h3><p class="muted">Monte o plano com os valores, mostre na tela ao paciente e envie pelo WhatsApp.</p><div class="btns" style="justify-content:center"><button class="btn primary" onclick="App.editBudget(null${pid ? `,{pacienteId:${js(pid)}}` : ''})">${icon('plus', 18)} Novo orçamento</button></div></div>`,
  print(id) {
    const b = DB.get('budgets', id), p = pac(b.pacienteId), ops = this.aberto(b) ? this.opcoes(b) : [{ nome: '', itens: b.itens, desconto: b.desconto, descontoTipo: b.descontoTipo }];
    printDoc('Plano de Tratamento e Orçamento', `<style>.pdoc .phd{margin-bottom:12px!important}.pdoc h1{margin:6px 0 14px!important}.pdoc .sig{margin-top:54px!important}.pdoc .sig img{max-height:52px!important}.pdoc .pident{margin-top:8px!important}.pdoc .foot{margin-top:8px!important;padding-top:4px!important}.orcpd td,.orcpd th{padding:4px 8px!important}.orcpd{margin:0 0 12px;page-break-inside:avoid}.orcpd h2{font-size:13pt;color:#7d5a35;margin:0 0 6px}.orcpd table td,.orcpd table th{border:0;border-bottom:1px solid #e3d5c0}.orcpd .n{text-align:right;white-space:nowrap}.orcpd .t th{background:#f5ecdf;font-size:13pt;border-bottom:2px solid #c9a06c}.orcpi{display:flex;justify-content:space-between;gap:12px;margin-bottom:16px}</style>
    ${b.anulado ? `<p style="border:1.5px solid #a33;padding:6px 10px;color:#a33"><b>ORÇAMENTO CANCELADO</b> ${this.canceladoTxt(b)}</p>` : ''}<div class="orcpi"><div><b>Paciente:</b> ${esc(p?.nome)}</div><div><b>Data:</b> ${fmtDate(b.data)}</div><div><b>Válido até:</b> ${fmtDate(b.validade)}</div></div>
    ${ops.map(o => `<div class="orcpd">${ops.length > 1 ? `<h2>${esc(o.nome)}</h2>` : ''}<table><tr><th>Tratamento</th><th>Dente/Região</th><th class="n">Qtd</th><th class="n">Valor</th><th class="n">Total</th></tr>${o.itens.map(i => `<tr><td>${esc(i.nome)}${i.sessoes > 1 ? `<br><small>${i.sessoes} sessões</small>` : ''}</td><td>${esc(i.dente || '')}</td><td class="n">${i.qtd}</td><td class="n">${brl(i.valor)}</td><td class="n">${brl(i.qtd * i.valor)}</td></tr>`).join('')}
    ${this.desconto(o) ? `<tr><td colspan="4" class="n">Subtotal</td><td class="n">${brl(this.subtotal(o))}</td></tr><tr><td colspan="4" class="n">Desconto${o.descontoTipo === '%' ? ` (${numBR(o.desconto)}%)` : ''}</td><td class="n">- ${brl(this.desconto(o))}</td></tr>` : ''}<tr class="t"><th colspan="4" class="n">Investimento total</th><th class="n">${brl(this.total(o))}</th></tr></table>${(c => c ? `<p style="margin:6px 0"><b>Pagamento:</b> ${esc(c)}</p>` : '')(b.assinatura && b.assCond || this.condicao(b, this.total(o)))}</div>`).join('')}
    ${b.condicoes ? `<p><b>Condições:</b> ${esc(b.condicoes)}</p>` : ''}${b.obs ? `<p><b>Observações:</b> <span class="prewrap">${esc(b.obs)}</span></p>` : ''}`, { declara: `<p style="font-size:10pt">${ops.length > 1 ? 'Opção escolhida: ______________________. ' : ''}Declaro estar de acordo com o plano de tratamento e os valores apresentados neste orçamento, de ${fmtDate(b.data)}: ${ops.map(o => `${ops.length > 1 ? esc(o.nome) + ', ' : ''}<b>${brl(this.total(o))}</b>`).join('; ')}.${b.assinadoEm ? ` Assinado em ${fmtDate(b.assinadoEm)}.` : ''}</p>`, pacienteNome: p?.nome, sigPaciente: b.assinatura, rodape: [p?.nome, 'Orçamento', fmtDate(b.data)].filter(Boolean).join(' · ') });
  },
  texto(b) {
    const p = pac(b.pacienteId), ops = this.aberto(b) ? this.opcoes(b) : [b], li = o => o.itens.map(i => `• ${i.nome}${i.dente ? ' (' + i.dente + ')' : ''}${i.qtd > 1 ? ' x' + i.qtd : ''}${i.sessoes > 1 ? `, ${i.sessoes} sessões` : ''}: ${brl(i.qtd * i.valor)}`).join('\n') + (this.desconto(o) ? `\nDesconto: - ${brl(this.desconto(o))}` : '');
    const itens = ops.length > 1 ? ops.map(o => `*${o.nome}: ${brl(this.total(o))}*\n${li(o)}${this.condicao(b, this.total(o)) ? '\n' + this.condicao(b, this.total(o)) : ''}`).join('\n\n') : li(ops[0]);
    const cond = [ops.length > 1 ? '' : this.condicao(b), b.condicoes].filter(Boolean).join('. ');
    // linha que ficaria pela metade (sem validade ou sem condições) não vai na mensagem
    const vazia = l => l.length < 60 && ((!b.validade && l.includes('{{validade}}')) || (!cond && l.includes('{{condicoes}}')));
    return fillTpl(String(S().msgs.orcamento || '').split('\n').filter(l => !vazia(l)).join('\n'), msgVars(p, { itens, total: ops.length > 1 ? ops.map(o => brl(this.total(o))).join(' ou ') : brl(this.total(b)), condicoes: cond ? 'Pagamento: ' + cond : '', validade: fmtDate(b.validade) }));
  },
  contato(id, via) { const b = DB.get('budgets', id); if (b) DB.put('budgets', { ...b, ultimoContato: todayISO(), contatos: [...(b.contatos || []), { em: new Date().toISOString(), via }].slice(-30), ...(b.retornoEm && b.retornoEm <= todayISO() ? { retornoEm: addDays(todayISO(), 7) } : {}) }); },
  async wa(id) { const b = DB.get('budgets', id), p = pac(b.pacienteId); if (b.anulado) return UI.toast('Este orçamento foi cancelado', 'err'); if (!digits(p?.celular)) return openWA('', ''); if (!(await Fin.waOk(p))) return; openWA(p.celular, this.texto(DB.get('budgets', id) || b)); this.contato(id, 'envio'); refresh(); },
};
Pages.orcamentos = {
  title: () => 'Orçamentos',
  render() {
    const todos = DB.all('budgets'), all = todos.filter(b => !b.anulado), can = todos.length > all.length, f = state.orcFiltro, q = norm(state.orcBusca || ''), ret = Orc.retomar();
    const bs = todos.filter(b => (f === 'todos' || (b.anulado ? 'Cancelado' : b.status) === f) && (!q || norm(pacNome(b.pacienteId) + ' ' + (b.itens || []).map(i => i.nome).join(' ')).includes(q))).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    const S_ = s => all.filter(b => b.status === s), tot = l => orcR(sum(l.map(b => Orc.total(b)))), ab = S_('Em aberto'), ok = all.filter(b => ['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status)), rc = S_('Recusado'), dec = ok.length + rc.length;
    const fx = [['Até 7 dias', b => Orc.diasParado(b) < 7], ['7 a 30 dias', b => Orc.diasParado(b) >= 7 && Orc.diasParado(b) <= 30], ['Mais de 30 dias', b => Orc.diasParado(b) > 30]].map(([n, k]) => [n, ab.filter(k)]), mot = rc.reduce((o, b) => { const m = b.motivoRecusa || 'Não informado'; o[m] = o[m] || [0, 0]; o[m][0]++; o[m][1] += Orc.total(b); return o; }, {});
    if (!todos.length) return Orc.vazio();
    const lim = state.orcMais ? 1e9 : 40, val = Perfil.pode('financeiro') || Perfil.pode('relatorios'); // a recepção vê cada orçamento, mas não a soma de todos
    return `<div class="toolbar"><input type="search" class="orc-busca" placeholder="Buscar por paciente ou tratamento" aria-label="Buscar orçamento" value="${esc(state.orcBusca || '')}" onchange="state.orcBusca=this.value;refresh()"><div class="grow"></div><button class="btn primary" onclick="App.editBudget()">${icon('plus', 18)} Novo orçamento</button></div>
    <div class="orc-funil mb">${[['Em aberto', ab, 'info'], ['Aprovado', S_('Aprovado'), 'ok'], ['Em tratamento', S_('Em tratamento'), 'warn'], ['Concluído', S_('Concluído'), 'ac'], ['Recusado', rc, 'err']].map(([n, l, c]) => `<button class="card orc-et ${c} ${f === n ? 'on' : ''}" onclick="state.orcFiltro=state.orcFiltro==='${n}'?'todos':'${n}';refresh()"><span>${val ? `${n} · ${l.length}` : n}</span><b>${val ? brl(tot(l)) : l.length}</b></button>`).join('')}</div>
    ${ret.length ? `<div class="card mb"><h3><span class="grow">${icon('clock')} Hora de retomar</span>${val ? `<span class="pill warn">${brl(tot(ret))} parado</span>` : ''}</h3>${ret.slice(0, 6).map(b => `<div class="li" onclick="App.editBudget('${b.id}')"><div class="grow"><div class="t">${esc(pacNome(b.pacienteId))} · ${brl(Orc.total(b))}</div><div class="s">${b.retornoEm ? 'Combinado para ' + fmtDate(b.retornoEm) : `Sem contato há ${Orc.diasParado(b)} dias`} · ${esc((b.itens || [])[0]?.nome || '')}</div></div><button class="btn" onclick="event.stopPropagation();App.orcRetomar('${b.id}')">${icon('wa', 18)} <span class="hide-sm">Retomar</span></button></div>`).join('')}${ret.length > 6 ? `<div class="muted small mt">e mais ${ret.length - 6}.</div>` : ''}</div>` : ''}
    ${(l => l.length ? `<div class="card mb" id="orcSem"><h3>${icon('alert')} Aprovados com valor sem cobrança</h3>${l.slice(0, state.orcSemTudo ? 1e9 : 4).map(b => `<div class="li" onclick="App.editBudget('${b.id}')"><div class="grow"><div class="t">${esc(pacNome(b.pacienteId))}</div><div class="s" style="white-space:normal">Falta cobrar <b>${brl(Orc.falta(b))}</b> de ${brl(Orc.total(b))}</div></div><button class="btn" onclick="event.stopPropagation();App.approveBudget('${b.id}',true)">${icon('wallet', 18)} Cobrar</button></div>`).join('')}${l.length > 4 && !state.orcSemTudo ? `<button class="btn ghost" style="width:100%" onclick="state.orcSemTudo=1;refresh()">Mostrar todos (${l.length})</button>` : ''}</div>` : '')(Orc.semCobranca())}
    <div class="toolbar"><div class="seg orc-seg">${['todos', ...ORC_ST, ...(can ? ['Cancelado'] : [])].map(s => `<button class="${f === s ? 'on' : ''}" onclick="state.orcFiltro='${s}';refresh()">${s === 'todos' ? 'Todos' : s}</button>`).join('')}</div></div>
    <div class="card mb" style="padding:6px 16px">${bs.length ? bs.slice(0, lim).map(b => Orc.row(b)).join('') + (bs.length > lim ? `<button class="btn ghost" style="width:100%" onclick="state.orcMais=1;refresh()">Mostrar todos (${bs.length})</button>` : '') : empty(q ? 'Nada encontrado.' : 'Nenhum orçamento aqui.', 'file')}</div>
    ${!val ? '' : `<div class="grid g3"><div class="card"><h3>${icon('chart')} Conversão</h3><div class="orc-pct">${dec ? Math.round(ok.length / dec * 100) : 0}%</div><div class="small muted">${ok.length} ${ok.length === 1 ? 'aprovado' : 'aprovados'} de ${dec} já ${dec === 1 ? 'decidido' : 'decididos'}<br>${dec ? Math.round(tot(ok) / (tot(ok) + tot(rc) || 1) * 100) : 0}% do valor (${brl(tot(ok))})</div></div>
    <div class="card"><h3>${icon('clock')} Dinheiro parado</h3>${fx.map(([n, l]) => `<div class="hbar"><div class="top"><span>${n} · ${l.length}</span><b>${brl(tot(l))}</b></div><div class="track"><div class="fill" style="width:${tot(ab) ? tot(l) / tot(ab) * 100 : 0}%"></div></div></div>`).join('')}</div>
    <div class="card"><h3>${icon('x')} Por que recusaram</h3>${rc.length ? Object.entries(mot).sort((a, b) => b[1][1] - a[1][1]).map(([k, [n, v]]) => `<div class="hbar"><div class="top"><span>${esc(k)} · ${n}</span><b>${brl(v)}</b></div></div>`).join('') : '<div class="muted small">Nenhuma recusa registrada.</div>'}</div></div>`}`;
  },
};
// havia um orçamento novo pela metade: continuar ou começar outro (o nome do paciente fica sempre à vista)
App.orcContinuar = (rs, pre = {}) => {
  const quando = s => { const d = new Date(s), h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return iso(d) === todayISO() ? `hoje às ${h}` : `${fmtDate(iso(d)).slice(0, 5)} às ${h}`; }, abre = r => { const { _em, ...b } = r.b; App.editBudget(null, b, r.chave); }, um = rs.length === 1;
  const m = UI.modal({ title: um ? 'Continuar o rascunho?' : 'Continuar um rascunho?', size: 'sm', body: `<p style="margin-top:0">${um ? 'Este orçamento ficou pela metade, sem salvar.' : 'Estes orçamentos ficaram pela metade, sem salvar. Toque em um para continuar.'}</p>${rs.map((r, i) => { const n = (r.b.itens || []).length; return `<div class="li orc-ra" data-r="${i}" role="button" tabindex="0"><div class="grow"><div class="t">${pac(r.b.pacienteId) ? esc(pacNome(r.b.pacienteId)) : 'Paciente ainda não escolhido'}</div><div class="s">${n ? `${n} ${n === 1 ? 'item' : 'itens'} · ${brl(Orc.total(r.b))} · ` : ''}${quando(r.b._em)}</div></div>${icon('right', 18)}</div>`; }).join('')}<p class="muted small" style="margin-bottom:0">Começar do zero apaga ${um ? 'este rascunho' : 'estes rascunhos'}.</p>`,
    actions: [{ label: 'Começar do zero', cls: um ? '' : 'ghost', onClick: () => { rs.forEach(r => Rasc.apagar('orcamento', r.chave)); setTimeout(() => App.editBudget(null, pre), 0); } }, ...(um ? [{ label: 'Continuar', cls: 'primary', onClick: () => { setTimeout(() => abre(rs[0]), 0); } }] : [])] });
  $$('[data-r]', m).forEach(d => { d.onclick = () => { UI.close(m); abre(rs[+d.dataset.r]); }; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.click(); } }; });
  return m;
};
App.editBudget = (id, pre = {}, rasc = '') => {
  if (id && !DB.get('budgets', id)) return UI.toast('Este orçamento não existe mais', 'err');
  if (id && Orc.cancelado(DB.get('budgets', id))) return App.orcVer(id);
  // quem abre com itens prontos (odontograma, plano) vai direto; com paciente definido, só vale rascunho dele mesmo
  if (!id && !rasc && !pre.itens?.length) { const rs = Orc.rascunhos(pre.pacienteId); if (rs.length) return App.orcContinuar(rs, pre); }
  const b = id ? clone(DB.get('budgets', id)) : { data: todayISO(), validade: addDays(todayISO(), 30), status: 'Em aberto', itens: [], desconto: 0, descontoTipo: 'R$', condicoes: '', obs: '', ...clone(pre) };
  const nItem = i => ({ ...i, procId: i.procId || '_custom', nome: String(i.nome || '').trim(), dente: String(i.dente || '').trim(), qtd: finInt(i.qtd, 1, 999), sessoes: finInt(i.sessoes, 1, 99), valor: Math.max(0, orcR(i.valor)), tabela: Math.max(+i.tabela || 0, orcR(i.valor)) });
  const ops = clone(Orc.opcoes(b)).map(o => ({ ...o, itens: (o.itens || []).map(nItem), desconto: Math.max(0, +o.desconto || 0), descontoTipo: o.descontoTipo || 'R$' })); let at = Math.min(b.opcao || 0, ops.length - 1); const aberto = Orc.aberto(b), pg = { entrada: '', formaEntrada: 'Pix', parcelas: 1, forma: 'Cartão de crédito', ...(b.pag || {}) }, fs = v => [...new Set([...S().formas.map(f => f.nome), v].filter(Boolean))], temParc = id ? Orc.parcelas(id) : [], ve = Perfil.pode('financeiro'), chR = rasc || uid(); let salvou = false, ini = '';
  // o que faz diferença depois de aprovado (itens e valores da opção escolhida, forma de pagamento) e, se assinado, tudo o que o paciente leu
  const itK = l => (l || []).map(i => { const n = nItem(i); return [n.nome, n.dente, n.qtd, n.valor, n.sessoes]; }), chave = z => JSON.stringify([itK(z.itens), Orc.total(z), Orc.opcoes(z).map(o => [itK(o.itens), Orc.total(o)])]);
  const cond = z => Orc.condicao({ pag: { formaEntrada: 'Pix', parcelas: 1, forma: 'Cartão de crédito', ...(z.pag || {}) } }, Orc.total(z)), chaveAss = z => JSON.stringify([chave(z), cond(z), z.pacienteId, Orc.opcoes(z).map(o => o.nome || ''), String(z.condicoes || '').trim(), String(z.obs || '').trim()]), antes = chaveAss(b);
  const fParc = id ? Orc.falta(b) : 0, dParc = temParc.length && !aberto ? orcR(Math.max(0, Orc.cobrado(id) - Fin.devolvido(temParc) - Orc.total(b))) : 0, devP = Fin.devolvido(temParc);
  const uso = {}; DB.all('budgets').forEach(z => (z.itens || []).forEach(i => uso[i.procId] = (uso[i.procId] || 0) + 1)); DB.all('appointments').forEach(z => (z.procedimentos || []).forEach(p => uso[p] = (uso[p] || 0) + 1));
  const procs = DB.all('procedures').filter(p => p.ativo !== false).sort((x, y) => x.nome.localeCompare(y.nome)), fav = [...procs].sort((x, y) => (uso[y.id] || 0) - (uso[x.id] || 0)).slice(0, 6);
  // limite da recepção, por opção. de[i]: posição da opção no orçamento gravado (-1 = nova). O desconto que já estava lá continua valendo, mas não cresce
  const antesV = {}, de = ops.map((_, i) => id ? i : -1); Orc.opcoes(b).forEach(o => (o.itens || []).forEach(i => { const k = norm(i.nome).trim(), v = Math.max(+i.tabela || 0, +i.valor || 0); if (k) antesV[k] = Math.min(antesV[k] ?? v, v); }));
  const limite = (i, z0) => {
    const o = ops[i], o0 = z0 && Orc.opcoes(z0)[de[i]], a = Orc.abaixo(o, antesV), txt = (z, t) => z ? Orc.descTexto([z.condicoes, z.obs].join('\n'), t) : 0, t = txt(F.read(m), a.tab), bx = z0 ? Fin.descontoBaixas(Orc.parcelas(z0.id)) : 0;
    const escrito = t > (z0?.condRec ? 0 : txt(z0, a.tab)) ? t : 0, desc = orcR(a.desc + escrito + bx), g = o0 ? Orc.abaixo(o0, antesV) : { tab: 0, desc: 0 }; // desconto que a dentista escreveu nas condições não conta
    const { max, passou } = Fin.limiteDesc(a.tab, desc, g.tab, g.desc + (o0 && z0.condRec ? txt(z0, g.tab) : 0) + bx);
    return { max, escrito, passou, msg: `${ops.length > 1 ? o.nome + ': o' : 'O'} desconto soma ${brl(desc)} e o seu limite aqui é ${brl(max)}.${a.desc > Orc.desconto(o) + .005 ? ' Valor abaixo da tabela conta como desconto.' : ''}${escrito ? ' O desconto escrito nas condições também conta.' : ''}${bx ? ` Já entram ${brl(bx)} dados ao receber.` : ''} Acima disso, peça para a dentista fazer.` };
  };
  const depois = fn => async mm => { const s = await save(mm); if (!s) return false; setTimeout(() => fn(s.id), 0); };
  const m = UI.modal({ title: id ? `Orçamento ${Orc.pill(b.status)}` : 'Novo orçamento', size: 'lg', onClose: () => { solta(); if (!id && !salvou && flush() && Rasc.ler('orcamento', chR)) UI.toast('Rascunho guardado. Em Novo orçamento você continua de onde parou.'); },
    body: `${b.assinatura ? `<div class="alert ok">${icon('pen')}<div><b>Assinado pelo paciente${b.assinadoEm ? ' em ' + fmtDate(b.assinadoEm) : ''}</b>${Orc.assinado(b) ? `<br>Total ${brl(Orc.total(b))}. Pagamento: ${esc(Orc.assinado(b))}` : ''}<br><img class="sig-img" alt="Assinatura" src="${esc(b.assinatura)}"></div></div>` : ''}${b.status === 'Recusado' ? `<div class="alert err">${icon('x')}<div><b>Recusado${b.recusadoEm ? ' em ' + fmtDate(b.recusadoEm) : ''}</b>${b.motivoRecusa ? ': ' + esc(b.motivoRecusa) : ''}${b.recusaObs ? '<br>' + esc(b.recusaObs) : ''}</div></div>` : ''}${id && Orc.credito(id) ? `<div class="alert info">${icon('wallet')}<div>${brl(Orc.credito(id))} de um pagamento feito antes já foram descontados deste orçamento.</div></div>` : ''}${temParc.length || fParc ? `<div class="alert ${fParc > (+b.semCobranca || 0) + .005 ? 'warn' : 'info'}">${icon('wallet')}<div>${temParc.length ? `${finPl(temParc.length, 'lançamento')} no financeiro: ${brl(Fin.recebido(temParc))} recebido${devP ? ` (já sem ${brl(devP)} devolvidos)` : ''}, ${brl(sum(temParc.filter(x => !x.pagoEm), 'valor'))} em aberto. Mudar os itens aqui não altera as parcelas já criadas.` : 'Este orçamento foi aprovado sem cobrança no financeiro.'}${dParc || fParc ? `<br>${temParc.length ? `<b>As parcelas somam ${brl(Orc.cobrado(id))} e o orçamento vale ${brl(Orc.total(b))}</b>: ` : ''}${dParc ? `o paciente está sendo cobrado a mais ${brl(dParc)}` : `${temParc.length ? 'falta' : 'Falta'} cobrar ${brl(fParc)}`}.` : ''}${temParc.length ? '<br><button type="button" class="fin-link" data-parc>Ver as parcelas</button>' : ''}${fParc ? `<div class="btns mt"><button type="button" class="btn sm" data-cobra>Cobrar o que falta</button>${fParc > (+b.semCobranca || 0) + .005 ? '<button type="button" class="btn sm ghost" data-calar>Não avisar mais</button>' : ''}</div>` : ''}</div></div>` : ''}
    <div class="form">${patientSelect('pacienteId', b.pacienteId)}
      ${F.input('Data', 'data', b.data, { type: 'date', col: 'c4 orc-dt' })}${F.input('Válido até', 'validade', b.validade, { type: 'date', col: 'c4 orc-dt' })}${id && !aberto ? F.select('Situação', 'status', ORC_ST, b.status, { col: 'c4' }) : F.input('Lembrar de retornar em', 'retornoEm', b.retornoEm || '', { type: 'date', col: 'c4' })}
      <div class="sec-t">Tratamento</div>
      <div class="orc-abas" data-skip id="orcAbas"></div>
      <div data-skip><div class="orc-add"><input type="search" id="orcProc" placeholder="Digite o procedimento para incluir" aria-label="Incluir procedimento" autocomplete="off"><div class="orc-res hide" id="orcRes"></div></div><div class="orc-fav">${fav.map(p => `<button type="button" class="chip" data-p="${p.id}">${icon('plus', 13)} ${esc(p.nome)}</button>`).join('')}</div></div>
      <div id="itens" data-skip></div>
      <div class="orc-tot" data-skip><label class="fld"><span>Desconto <em class="din-v" aria-live="polite"></em></span><input id="orcDesc" ${F.din} placeholder="0"></label><label class="fld"><span>Em</span><select id="orcDescT"><option value="R$">R$</option><option value="%">%</option></select></label><div class="total-box"><span class="small" id="orcSub"></span><span id="orcTot"></span></div></div>
      <div class="orc-cond" id="orcLim" aria-live="polite"></div>
      <div class="sec-t">Pagamento</div>
      ${F.money('Entrada (R$)', 'pag.entrada', pg.entrada, { col: 'c3' })}${F.select('Forma da entrada', 'pag.formaEntrada', fs(pg.formaEntrada), pg.formaEntrada, { col: 'c3' })}${F.input('Restante em (vezes)', 'pag.parcelas', pg.parcelas, { type: 'number', col: 'c3', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.select('Forma do restante', 'pag.forma', fs(pg.forma), pg.forma, { col: 'c3' })}
      <div class="orc-cond" id="orcCond"></div><div id="orcEx" aria-live="polite"></div>
      ${ve ? `<details class="fin-mais"><summary>${icon('lock', 15)} Só para você: taxa do cartão e ganho</summary><div class="orc-int" id="orcInt"></div></details>` : ''}
      ${F.input('Outras condições (o paciente vê)', 'condicoes', b.condicoes, { ph: 'Ex.: 5% de desconto à vista no Pix' })}
      ${F.textarea('Observações (o paciente vê)', 'obs', b.obs, { rows: 2 })}
      ${Orc.historicoHTML(b)}
    </div>`,
    left: id ? [Orc.jaAssinado(b) ? { icon: 'prontAnular', label: 'Cancelar orçamento', cls: 'ghost', keep: true, onClick: mm => { App.orcCancelar(id, mm); } } : { icon: 'trash', cls: 'ghost', onClick: async mm => {
      if (Orc.jaAssinado(DB.get('budgets', id) || b)) { App.orcCancelar(id, mm); return false; } // assinado em outro lugar enquanto estava aberto aqui
      const l = Orc.parcelas(id), ab = l.filter(x => !x.pagoEm), pago = Fin.recebido(l), msg = `Excluir este orçamento?${pago ? ` Os ${brl(pago)} já recebidos continuam no financeiro.` : ''}`;
      if (ab.length) { const r = await Fin.perguntaAberto(ab, { title: 'Excluir orçamento', msg, so: 'Só o orçamento', tudo: 'Orçamento e cobranças', porque: 'orçamento excluído' }); if (!r) return false; if (r === 'excluir') Fin.tiraAbertas(ab, 'orçamento excluído'); }
      else if (!(await UI.confirm(msg, { danger: true, ok: 'Excluir' }))) return false; Orc.planoVolta(DB.get('budgets', id) || b); DB.del('budgets', id); Fin.registra('Orçamento excluído', b, Orc.total(b), `${b.status.toLowerCase()}, de ${fmtDate(b.data)}`); UI.toast('Orçamento excluído'); refresh(); } }, ...(aberto ? [{ icon: 'x', label: 'Recusado', cls: 'ghost', onClick: depois(i => App.orcRecusar(i)) }] : [])] : [],
    actions: [
      { icon: 'print', label: 'Imprimir', onClick: depois(i => Orc.print(i)) },
      { icon: 'wa', label: 'Enviar', onClick: async mm => { const s = await save(mm); if (!s) return false; Orc.wa(s.id); } },
      { icon: 'orcTela', label: 'Apresentar', onClick: depois(i => App.orcMostrar(i)) },
      ...(b.assinatura || aberto ? [] : [{ icon: 'pen', label: 'Assinar', onClick: depois(i => App.orcAssinar(i)) }]),
      { label: 'Salvar', cls: id && aberto ? '' : 'primary', onClick: async mm => { if (!(await save(mm))) return false; UI.toast('Orçamento salvo'); } }, // principal: só o próximo passo, sempre o último
      ...(aberto ? [{ icon: 'check', label: 'Aprovar', cls: id ? 'primary' : '', onClick: depois(i => App.approveBudget(i)) }] : []),
    ] });
  m.classList.add('orc-ed'); const box = $('#itens', m);
  const addRow = (it = {}, foco) => {
    const d = document.createElement('div'); d.className = 'orc-it'; d._it = it; const custom = !it.nome;
    d.innerHTML = `<label class="fld orc-n"><span>Procedimento</span><input class="i-nome" value="${esc(it.nome || '')}" placeholder="Descreva"></label><label class="fld"><span>Dente ou região</span><input class="i-dente" value="${esc(it.dente || '')}" placeholder="Ex.: 11, 21"></label><label class="fld"><span>Qtd</span><input class="i-qtd" type="number" min="1" inputmode="numeric" value="${it.qtd || 1}"></label><label class="fld"><span>Sessões</span><input class="i-ses" type="number" min="1" inputmode="numeric" value="${it.sessoes || 1}"></label><label class="fld"><span>Valor de cada <em class="din-v" aria-live="polite"></em></span><input class="i-valor" ${F.din} placeholder="0,00" value="${it.valor ? dinTxt(it.valor) : ''}"></label><button type="button" class="btn icon ghost i-del" aria-label="Remover item">${icon('trash', 18)}</button>`;
    $('.i-del', d).onclick = () => { d.remove(); recalc(); }; $$('input', d).forEach(i => i.oninput = recalc); box.appendChild(d); if (foco) $(custom ? '.i-nome' : '.i-dente', d).focus();
  };
  const incluir = p => { addRow(p ? { procId: p.id, nome: p.nome, valor: p.preco, qtd: 1 } : { procId: '_custom', nome: '', qtd: 1 }, true); recalc(); };
  const readItens = () => $$('.orc-it', box).map(d => { const nome = $('.i-nome', d).value.trim(), pr = proc(d._it.procId); return { ...d._it, procId: pr && pr.nome === nome ? pr.id : procs.find(p => norm(p.nome).trim() === norm(nome))?.id || d._it.procId || '_custom', nome, dente: $('.i-dente', d).value.trim(), qtd: finInt($('.i-qtd', d).value, 1, 999), sessoes: finInt($('.i-ses', d).value, 1, 99), valor: Math.max(0, finDin($('.i-valor', d).value)) }; }).filter(i => i.nome || i.valor);
  // desconto: em R$ é campo de dinheiro; em % é número de 0 a 100 (7,5 vale sete e meio)
  const dc = $('#orcDesc', m), dt = $('#orcDescT', m), lerDesc = () => dt.value === '%' ? finPct(dc.value) : finDin(dc.value), tipoDesc = () => { if (dt.value === '%') delete dc.dataset.din; else dc.dataset.din = ''; dc.classList.remove('din-ruim'); $('.din-v', dc.closest('.fld')).textContent = ''; };
  const guarda = () => { ops[at] = { ...ops[at], itens: readItens(), desconto: Math.max(0, lerDesc() || 0), descontoTipo: dt.value }; return ops[at]; };
  const montar = (origem = b) => { guarda(); const f = F.read(m), o = ops[at], n = { ...origem, ...f, pag: { ...(origem.pag?.venc ? { venc: origem.pag.venc } : {}), ...f.pag }, itens: o.itens, desconto: o.desconto, descontoTipo: o.descontoTipo, opcao: at }; if (ops.length > 1) n.opcoes = ops; else { delete n.opcoes; n.opcao = 0; } return n; };
  // compara o que está na tela com o que abriu: vale para digitação e para o que foi feito só por botão
  const foto = () => { guarda(); return JSON.stringify([F.read(m), ops]); }, mudou = () => foto() !== ini;
  const flush = () => {
    if (id || salvou || !mudou()) return !id; const n = montar();
    if (!ops.some(o => o.itens.length) && !n.obs && !n.condicoes && !n.pag.entrada) { Rasc.apagar('orcamento', chR); return true; }
    Rasc.guardar('orcamento', chR, { ...n, _em: new Date().toISOString() }); return !!Rasc.ler('orcamento', chR);
  }, rascD = debounce(() => { if (m.isConnected) flush(); }, 350), sai = e => { if (!m.isConnected) solta(); else if (e.type === 'pagehide' || document.hidden) flush(); };
  function solta() { window.removeEventListener('pagehide', sai); document.removeEventListener('visibilitychange', sai); }
  const abas = () => { $('#orcAbas', m).innerHTML = `${ops.length > 1 ? ops.map((o, i) => `<button type="button" class="${i === at ? 'on' : ''}" data-o="${i}">${esc(o.nome)} <b>${brl(Orc.total(o))}</b></button>`).join('') : ''}${aberto && ops.length < 3 ? `<button type="button" data-nova>${icon('copy', 15)} ${ops.length > 1 ? 'Mais uma opção' : 'Oferecer opção A e B'}</button>` : ''}${ops.length > 1 && aberto ? `<button type="button" data-ren aria-label="Renomear opção">${icon('edit', 15)} Nome</button><button type="button" data-rem aria-label="Remover esta opção">${icon('trash', 15)}</button>` : ''}`; };
  const mostra = () => { box.innerHTML = ''; const o = ops[at]; (o.itens || []).forEach(i => addRow(i)); dt.value = o.descontoTipo || 'R$'; dc.value = !o.desconto ? '' : dt.value === '%' ? numBR(o.desconto) : dinTxt(o.desconto); tipoDesc(); recalc(); };
  const recalc = () => {
    const o = guarda(), f = F.read(m).pag, tot = Orc.total(o), dsc = Orc.desconto(o); f.parcelas = finInt(f.parcelas, 1, 48); abas(); $('#orcTot', m).textContent = brl(tot); $('#orcSub', m).textContent = dsc ? `${brl(Orc.subtotal(o))} − ${brl(dsc)}` : 'Total';
    $$('.i-valor', box).forEach(i => { if (dinheiro(i.value) < 0) i.classList.add('din-ruim'); }); const pd = lerDesc(), dRuim = Number.isNaN(pd) ? 'O desconto em % vai de 0 a 100.' : pd < 0 ? 'O desconto não pode ser negativo.' : dt.value !== '%' && pd > Orc.subtotal(o) && o.itens.length ? 'O desconto é maior que o total.' : ''; dc.classList.toggle('orc-ruim', !!dRuim); rascD();
    const e = +f.entrada || 0, passou = e > tot && tot > 0; $('#orcCond', m).innerHTML = dRuim ? `<span class="err-t">${dRuim}</span>` : passou ? '<span class="err-t">A entrada é maior que o total.</span>' : tot ? `<b>O paciente vai ver:</b> ${esc(Orc.condicao({ pag: { ...(b.pag?.venc ? { venc: b.pag.venc } : {}), ...f } }, tot))}` : '';
    const ex = [...new Set(o.itens.filter(i => i.valor > 0 && procPrecoExemplo(i.procId) && i.valor === +proc(i.procId)?.preco).map(i => i.nome))]; $('#orcEx', m).innerHTML = ex.length ? `<div class="alert warn mt">${icon('alert')}<div><b>Confira o valor:</b> ${esc(ex.join(', '))} ainda ${ex.length > 1 ? 'estão com preços de exemplo' : 'está com preço de exemplo'} do app.</div></div>` : '';
    const lim = Perfil.recepcao() && o.itens.length && !dRuim ? limite(at, id ? b : null) : null; $('#orcLim', m).innerHTML = !lim ? '' : lim.passou ? `<span class="err-t">${esc(lim.msg)}</span>` : `Seu limite de desconto aqui é ${brl(lim.max)}.`;
    if (!ve) return; const ent = Math.min(e, tot), re = tot - ent, tx = orcR(ent * Fin.taxa(f.formaEntrada) / 100) + orcR(re * Fin.taxa(f.forma, Fin.credito(f.forma) ? f.parcelas : 1) / 100), cu = sum(o.itens.map(i => (+proc(i.procId)?.custo || 0) * i.qtd)), g = tot - tx - cu;
    $('#orcInt', m).innerHTML = [['Total para o paciente', tot], ['Taxa da maquininha', -tx], ['Material (custo do cadastro)', -cu]].map(([n, v]) => `<div class="fin-linha"><span>${n}</span><span>${brl(v)}</span></div>`).join('') + `<div class="fin-linha"><b>Fica para a clínica</b><b class="${g >= 0 ? 'ok-t' : 'err-t'}">${brl(g)}${tot ? ` (${Math.round(g / tot * 100)}%)` : ''}</b></div>`;
  };
  $('#orcAbas', m).onclick = async e => {
    const k = e.target.closest('button'); if (!k) return; guarda();
    if (k.dataset.o) at = +k.dataset.o; else if ('nova' in k.dataset) { if (ops.length === 1) ops[0].nome = ops[0].nome || 'Opção A'; ops.push({ ...clone(ops[at]), nome: 'Opção ' + 'ABC'[ops.length] }); de.push(-1); at = ops.length - 1; } else if ('rem' in k.dataset) { if (!(await UI.confirm(`Remover ${esc(ops[at].nome)}?`, { danger: true, ok: 'Remover' }))) return; ops.splice(at, 1); de.splice(at, 1); at = 0; }
    else { const i = at; UI.modal({ title: 'Nome da opção', size: 'sm', body: F.input('Como o paciente vai ver', 'n', ops[i].nome, { ph: 'Ex.: Com porcelana' }), actions: [{ label: 'Pronto', cls: 'primary', onClick: q => { ops[i].nome = $('[name=n]', q).value.trim() || ops[i].nome; abas(); rascD(); } }] }); return; }
    mostra();
  };
  const bp = $('#orcProc', m), rs = $('#orcRes', m);
  bp.oninput = () => { const q = norm(bp.value).trim(); rs.classList.toggle('hide', !q); if (!q) return; const l = procs.filter(p => q.split(/\s+/).every(w => norm(p.nome + ' ' + p.categoria).includes(w))).slice(0, 7); rs.innerHTML = l.map(p => `<button type="button" data-p="${p.id}"><span>${esc(p.nome)}</span><b>${brl(p.preco)}</b></button>`).join('') + `<button type="button" data-livre>${icon('edit', 15)}<span>Incluir “${esc(bp.value.trim())}” como item avulso</span></button>`; };
  bp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('button', rs)?.click(); } };
  rs.onclick = e => { const k = e.target.closest('button'); if (!k) return; if (k.dataset.p) incluir(proc(k.dataset.p)); else { addRow({ procId: '_custom', nome: bp.value.trim(), qtd: 1 }); $('.orc-it:last-child .i-valor', box).focus(); recalc(); } bp.value = ''; rs.classList.add('hide'); };
  $('.orc-fav', m).onclick = e => { const k = e.target.closest('[data-p]'); if (k) incluir(proc(k.dataset.p)); };
  dt.addEventListener('input', () => { tipoDesc(); if (dt.value !== '%' && finDin(dc.value) > 0) dc.value = dinTxt(dc.value); }); $$('#orcDesc,#orcDescT,[name^="pag."],[name=condicoes],[name=obs]', m).forEach(i => i.addEventListener('input', recalc)); mostra();
  m.addEventListener('input', rascD); m.addEventListener('change', rascD); window.addEventListener('pagehide', sai); document.addEventListener('visibilitychange', sai); ini = foto();
  Object.defineProperty(m, '_alterado', { get: mudou, set() {} }); Object.defineProperty(m, '_guarda', { get: flush, set() {} });
  const cf = $('[data-cobra]', m), cl = $('[data-calar]', m); if (cf) cf.onclick = async () => { await UI.tryClose(m); if (!m.isConnected) App.approveBudget(id, true); };
  if (cl) cl.onclick = () => { const a = DB.get('budgets', id), v = a ? Orc.falta(a) : 0; if (Fin.soDona(`Faltam <b>${brl(v)}</b> para cobrar deste orçamento. Deixar de cobrar é só com a dentista.`, `Deixar de cobrar ${brl(v)} do orçamento de ${Fin.quem(b)}?`, b.pacienteId)) return; if (a) { DB.put('budgets', { ...a, semCobranca: v, historico: [...(a.historico || []), { em: new Date().toISOString(), quem: Perfil.autor(), de: v, para: v, txt: 'Deixou sem cobrança' }] }); Fin.registra('Valor deixado sem cobrança', a, v, 'orçamento aprovado'); } cl.remove(); UI.toast('Certo. Não aviso mais sobre este valor.'); refresh(); };
  const lp = $('[data-parc]', m); if (lp) lp.onclick = async () => { await UI.tryClose(m); if (!m.isConnected) location.hash = `#/paciente/${b.pacienteId}/financeiro`; };
  async function save(mm) { if (mm._salvando) return null; mm._salvando = true; try { return await salvar(mm); } finally { mm._salvando = false; } }
  async function salvar(mm) {
    const base = id ? DB.get('budgets', id) : null; if (id && !base) { UI.toast('Este orçamento não existe mais: foi excluído em outro aparelho', 'err'); return null; }
    if (base?.anulado) { UI.toast('Este orçamento foi cancelado e não pode mais ser alterado', 'err'); return null; }
    const ruim = $('input.din-ruim,input.orc-ruim', mm); if (ruim) { UI.toast(ruim === dc ? 'Confira o desconto' : 'Confira o valor em reais: não entendi o que foi digitado', 'err'); ruim.focus(); return null; }
    // parte do registro atual, e não da cópia aberta: o que outra tela gravou (aprovação, contato) não se perde
    const n = montar(base || b), f = n;
    if (!f.pacienteId) { UI.toast('Selecione o paciente', 'err'); return null; }
    const vazia = ops.find(z => !z.itens.length); if (vazia) { UI.toast(ops.length > 1 ? `Inclua um procedimento em ${vazia.nome}` : 'Adicione ao menos um procedimento', 'err'); return null; }
    const sn = ops.map(z => z.itens.find(i => !i.nome)).find(Boolean); if (sn) { UI.toast(`Escreva o nome do procedimento de ${brl(sn.valor)}`, 'err'); return null; }
    const dg = ops.find(z => z.descontoTipo !== '%' && z.desconto > Orc.subtotal(z)); if (dg) { UI.toast(`O desconto é maior que o total${ops.length > 1 ? ' em ' + dg.nome : ''}`, 'err'); return null; }
    if (!f.data) f.data = todayISO(); f.pag.parcelas = finInt(f.pag.parcelas, 1, 48); f.pag.entrada = orcR(f.pag.entrada); if (f.pag.entrada < 0) { UI.toast('A entrada não pode ser negativa', 'err'); return null; } if (f.pag.entrada > Math.min(...ops.map(z => Orc.total(z)))) { UI.toast('A entrada é maior que o total', 'err'); return null; }
    if (!Fin.credito(f.pag.forma) && Fin.parcLonge(f.pag.parcelas, $('[name="pag.parcelas"]', mm), Fin.parcJa(base?.pag))) return null;
    const rp = Perfil.recepcao(), ls = rp ? ops.map((_, i) => limite(i, base)) : [], pi = ls.findIndex(l => l.passou);
    if (pi >= 0) { if (pi !== at) { at = pi; mostra(); } UI.toast(ls[pi].msg, 'err'); dc.focus(); return null; }
    // o que a recepção reduziu guarda o valor de antes, para o limite não recomeçar a cada vez que salva; quando a dentista salva, vale o que ela deixou
    const semT = l => l.map(({ tabela, ...i }) => rp && tabela > i.valor ? { ...i, tabela } : i); n.itens = semT(n.itens); if (n.opcoes) n.opcoes = n.opcoes.map(o => ({ ...o, itens: semT(o.itens) })); if (ls.some(l => l.escrito)) n.condRec = true; else delete n.condRec;
    // recepção não aumenta sessões: no aprovado, barra; no que ainda está em aberto, guarda quantas eram e quem aprova é a dentista
    const mSes = rp ? Orc.sessoesDe(n, base) : {}, marca = l => l.map(({ sesRef, ...i }) => { const v = mSes[norm(i.nome).trim()] || 1; return rp && i.sessoes > v ? { ...i, sesRef: v } : i; }); n.itens = marca(n.itens); if (n.opcoes) n.opcoes = n.opcoes.map(o => ({ ...o, itens: marca(o.itens) }));
    if (rp && base && Orc.aprovado(base)) {
      const nSes = z => { const o = {}; (z.itens || []).forEach(i => (o[norm(i.nome).trim()] = o[norm(i.nome).trim()] || []).push(finInt(i.sessoes, 1, 99))); Object.values(o).forEach(l => l.sort((a, b) => b - a)); return o; }, s0 = nSes(base), s1 = nSes(n);
      const k = Object.keys(s1).find(k => s1[k].some((v, i) => v > (s0[k]?.[i] ?? s0[k]?.[0] ?? 1))), it = k !== undefined && n.itens.find(i => norm(i.nome).trim() === k);
      if (it) { Fin.soDona(`Este orçamento já foi aprovado. Aumentar o número de sessões de <b>${esc(it.nome)}</b> é só com a dentista.`, `Aumentar as sessões de ${it.nome} no orçamento de ${Fin.quem(base)}, para ${s1[k][0]}?`, base.pacienteId); return null; }
      if (!base.aprovadoEm) n.data = base.data; // é a data que diz quais atendimentos este orçamento cobre
    }
    let reabrir = false;
    if (base) {
      if (chaveAss(base) !== antes && chaveAss(n) !== chaveAss(base) && !(await UI.confirm('Este orçamento mudou em outro lugar enquanto estava aberto aqui. Salvar por cima do que está lá?', { ok: 'Salvar por cima', danger: true }))) return null;
      const ps = Orc.parcelas(id), ab = ps.filter(x => !x.pagoEm), dV = chave(n) !== chave(base), dP = cond(n) !== cond(base), assin = base.assinatura, tA = Orc.total(base), tN = Orc.total(n);
      if (rp && Orc.aprovado(base) && (tN < tA || (ps.length && n.pacienteId !== base.pacienteId))) { Fin.soDona(tN < tA ? `Este orçamento já foi aprovado por <b>${brl(tA)}</b>. Diminuir o valor para ${brl(tN)} é só com a dentista.` : 'Trocar o paciente de um orçamento já cobrado é só com a dentista.', tN < tA ? `Mudar o orçamento aprovado de ${Fin.quem(base)}, de ${brl(tA)} para ${brl(tN)}?` : `Trocar o paciente do orçamento de ${Fin.quem(base)}, ${brl(tA)}?`, base.pacienteId); return null; }
      if (assin ? chaveAss(n) !== chaveAss(base) : !Orc.aberto(base) && (dV || (dP && ps.length))) {
        if (!(await UI.confirm([assin ? 'O paciente já <b>assinou</b> este orçamento. Com a mudança, a assinatura é apagada e será preciso assinar de novo.' : 'Este orçamento já foi <b>aprovado</b>.', tA !== tN ? `O total passa de <b>${brl(tA)}</b> para <b>${brl(tN)}</b>.` : `O total continua ${brl(tN)}.`, ps.length ? 'As parcelas que já estão no financeiro <b>não mudam sozinhas</b>: confira e ajuste lá.' : '', 'A mudança fica registrada neste orçamento.'].filter(Boolean).join(' '), { title: 'Mudar o que foi combinado?', ok: assin ? 'Mudar e apagar assinatura' : 'Salvar mudança' }))) return null;
        n.historico = [...(base.historico || []), { em: new Date().toISOString(), quem: Perfil.autor(), de: tA, para: tN, oque: [dV ? 'itens ou valores' : '', dP ? 'pagamento' : '', !dV && !dP ? 'dados do orçamento' : ''].filter(Boolean).join(' e '), ...(assin ? { assinatura: assin, assinadoEm: base.assinadoEm || '', itens: base.itens, assCond: Orc.assinado(base) } : {}) }];
        if (assin) { delete n.assinatura; delete n.assinadoEm; delete n.assCond; }
      }
      if (n.status !== base.status) {
        if (['Recusado', 'Em aberto'].includes(n.status)) { if (!(await App.orcSoltar(id, n.status === 'Recusado' ? 'O orçamento passa para Recusado.' : 'O orçamento volta para Em aberto.', n.status === 'Recusado' ? undefined : 'orçamento voltou para em aberto'))) return null; if (n.status === 'Recusado') n.recusadoEm = todayISO(); }
        else if (base.status === 'Recusado' && orcR(tN - Orc.cobrado(id) + Fin.devolvido(ps)) > 0) { n.status = 'Em aberto'; reabrir = true; } // recusado que virou sim: passa pela aprovação, que é quem lança a cobrança
      }
    }
    if (base && Orc.aprovado(base) && Orc.aprovado(n) && chave(n) !== chave(base)) { Fin.registra('Orçamento aprovado alterado', base, Orc.total(base), `agora ${brl(Orc.total(n))}`); const ids = Orc.planoMarca(n); if (ids.length) n.planoItens = [...(n.planoItens || []), ...ids]; }
    if (base && Orc.aprovado(base) && !Orc.aprovado(n)) Fin.registra(`Orçamento aprovado voltou para ${n.status.toLowerCase()}`, base, Orc.total(base));
    const s = DB.put('budgets', n); if (base && Orc.aprovado(base) && !Orc.aprovado(s)) Orc.planoVolta(s); id = b.id = s.id; salvou = true; Rasc.apagar('orcamento', chR); refresh(); if (reabrir) setTimeout(() => App.approveBudget(s.id), 0); return s;
  }
};
// orçamento que deixa de valer: pergunta o que fazer com as cobranças em aberto. Devolve false se a pessoa desistiu
App.orcSoltar = async (id, msg, porque = 'orçamento recusado') => {
  const l = Orc.parcelas(id), ab = l.filter(x => !x.pagoEm), pago = Fin.recebido(l); if (!ab.length) return true;
  const r = await Fin.perguntaAberto(ab, { title: 'E as cobranças?', msg: msg + (pago ? ` Os ${brl(pago)} já recebidos continuam no financeiro.` : ''), so: 'Manter cobranças', tudo: 'Tirar cobranças', porque }); if (r === 'excluir') Fin.tiraAbertas(ab, porque); return !!r;
};
/* ---------- orçamento assinado não se apaga: é cancelado com motivo e continua guardado, com a assinatura ---------- */
App.orcCancelar = (id, pai) => {
  const b = DB.get('budgets', id); if (!b || b.anulado) return UI.toast(b ? 'Este orçamento já estava cancelado' : 'Este orçamento não existe mais', 'err'); const pago = Fin.recebido(Orc.parcelas(id));
  UI.modal({ title: 'Cancelar orçamento', size: 'sm', body: `<p style="margin-top:0">O paciente assinou este orçamento, por isso ele não é apagado. Fica guardado com a assinatura, marcado como cancelado, e sai das somas e dos lembretes. Não dá para desfazer.</p>${pago ? `<p>Os <b>${brl(pago)}</b> já recebidos continuam no financeiro. Se for devolver, abra o recebimento e toque em Devolver.</p>` : ''}<div class="form">${F.textarea('Motivo (obrigatório)', 'motivo', '', { rows: 3, ph: 'Ex.: paciente desistiu do tratamento' })}<div class="small muted">Quem cancela: <b>${esc(Perfil.autor())}</b></div></div>`,
    actions: [{ label: 'Voltar', cls: 'ghost' }, { label: 'Cancelar orçamento', cls: 'danger', onClick: async m => {
      const f = F.read(m); if (!f.motivo) { UI.toast('Escreva o motivo', 'err'); $('[name=motivo]', m).focus(); return false; }
      if (!(await App.orcSoltar(id, 'O orçamento vai ser cancelado.', 'orçamento cancelado'))) return false;
      const at = DB.get('budgets', id); if (!at || at.anulado) { UI.toast('Este orçamento já estava cancelado', 'err'); refresh(); return; }
      DB.put('budgets', { ...at, status: 'Cancelado', retornoEm: '', anulado: { em: new Date().toISOString(), autor: Perfil.autor(), motivo: f.motivo, antes: at.status } }); Orc.planoVolta(at); Fin.registra('Orçamento cancelado', at, Orc.total(at), `motivo: ${f.motivo}`); if (pai) UI.close(pai); UI.toast('Orçamento cancelado'); refresh();
    } }] });
};
// cancelado: só leitura, com tudo o que o paciente assinou
App.orcVer = id => {
  const b = DB.get('budgets', id), l = Orc.parcelas(id), rec = Fin.recebido(l), dv = Fin.devolvido(l), ab = sum(l.filter(x => !x.pagoEm), 'valor'), as = b.assinatura ? b : [...(b.historico || [])].reverse().find(h => h.assinatura), cond = Orc.assinado(b), L = (n, v) => `<div class="fin-linha"><span>${n}</span><b>${v}</b></div>`;
  return UI.modal({ title: `Orçamento ${Orc.pill('Cancelado')}`, size: 'lg', body: `<div class="alert err">${icon('prontAnular')}<div><b>Cancelado</b> ${Orc.canceladoTxt(b)}</div></div>
    <p style="margin:0 0 10px"><b>${esc(pacNome(b.pacienteId))}</b> · ${fmtDate(b.data)}${b.validade ? ` · válido até ${fmtDate(b.validade)}` : ''}</p>
    ${(b.itens || []).map(i => L(`${esc(i.nome)}${[i.dente ? esc(i.dente) : '', i.qtd > 1 ? `${i.qtd} unidades` : '', i.sessoes > 1 ? `${i.sessoes} sessões` : ''].filter(Boolean).map(t => ' · ' + t).join('')}`, brl((+i.qtd || 1) * i.valor))).join('')}${Orc.desconto(b) ? L('Desconto', '− ' + brl(Orc.desconto(b))) : ''}
    <div class="total-box mt"><span>Total</span><span>${brl(Orc.total(b))}</span></div>${cond ? `<p><b>Pagamento:</b> ${esc(cond)}</p>` : ''}${b.condicoes ? `<p><b>Condições:</b> ${esc(b.condicoes)}</p>` : ''}${b.obs ? `<p class="prewrap"><b>Observações:</b> ${esc(b.obs)}</p>` : ''}
    ${l.length ? `<div class="alert info mt">${icon('wallet')}<div>No financeiro: ${brl(rec)} recebido${dv ? ` (já sem ${brl(dv)} devolvidos)` : ''}, ${brl(ab)} em aberto.</div></div>` : ''}
    ${as ? `<div class="mt"><div class="muted small">Assinatura do paciente${as.assinadoEm ? ' em ' + fmtDate(as.assinadoEm) : ''}${as === b ? '' : ', antes da última mudança'}</div><img class="sig-img" alt="Assinatura" src="${esc(as.assinatura)}"></div>` : ''}<div class="mt">${Orc.historicoHTML(b)}</div>`,
    actions: [{ icon: 'copy', label: 'Fazer um novo igual', onClick: () => { setTimeout(() => App.editBudget(null, clone({ pacienteId: b.pacienteId, itens: b.itens, desconto: b.desconto, descontoTipo: b.descontoTipo, condicoes: b.condicoes, obs: b.obs, pag: b.pag })), 0); } }, { icon: 'print', label: 'Imprimir', keep: true, onClick: () => Orc.print(id) }, { label: 'Fechar', cls: 'primary' }] });
};
/* ---------- apresentação em tela cheia (nada interno aparece aqui) ---------- */
App.orcMostrar = id => {
  if (DB.get('budgets', id)?.anulado) return UI.toast('Este orçamento foi cancelado', 'err');
  const b = DB.get('budgets', id), p = pac(b.pacienteId), c = S().clinica, ops = Orc.aberto(b) ? Orc.opcoes(b) : [b]; let sel = ops.length > 1 ? -1 : 0; $('.orc-show')?.remove();
  const el = document.createElement('div'); el.className = 'orc-show'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Apresentação do plano de tratamento');
  el.innerHTML = `<button class="btn icon ghost orc-fx" aria-label="Fechar apresentação">${icon('x', 22)}</button><div class="orc-in">${c.logoCompleto ? `<img class="orc-logo" src="${esc(c.logoCompleto)}" alt="${esc(c.nome)}">` : `<div class="orc-marca">${esc(c.nome)}</div>`}<h1>${esc((p?.nome || '').split(' ')[0])}, este é o seu plano</h1><p class="orc-sb">Preparado em ${dataExtenso(b.data)}${b.validade ? ` · válido até ${fmtDate(b.validade)}` : ''}</p>
    <div class="orc-ops n${ops.length}">${ops.map((o, i) => `<section class="orc-op" data-i="${i}">${ops.length > 1 ? `<h2>${esc(o.nome)}</h2>` : ''}${o.itens.map(t => `<div class="orc-pi"><div><b>${esc(t.nome)}</b><small>${[t.dente ? (/^[\d,\s e]+$/.test(t.dente) ? (/[,e]/.test(t.dente) ? 'dentes ' : 'dente ') : '') + esc(t.dente) : '', t.qtd > 1 ? `${t.qtd} unidades` : '', t.sessoes > 1 ? `${t.sessoes} sessões` : ''].filter(Boolean).join(' · ')}</small></div><span>${brl(t.qtd * t.valor)}</span></div>`).join('')}
      ${Orc.desconto(o) ? `<div class="orc-pi dsc"><div>Seu desconto</div><span>− ${brl(Orc.desconto(o))}</span></div>` : ''}<div class="orc-pt"><small>Investimento</small><strong>${brl(Orc.total(o))}</strong>${(c => c ? `<p>${esc(c)}</p>` : '')(b.assinatura && b.assCond || Orc.condicao(b, Orc.total(o)))}</div>${ops.length > 1 ? `<button class="btn orc-esc" data-e="${i}">Prefiro esta</button>` : ''}</section>`).join('')}</div>
    ${b.condicoes ? `<p class="orc-ob">${esc(b.condicoes)}</p>` : ''}${b.obs ? `<p class="orc-ob prewrap">${esc(b.obs)}</p>` : ''}
    ${Orc.aberto(b) ? `<button class="btn primary orc-ok" ${sel < 0 ? 'disabled' : ''}>${icon('pen', 20)} Aprovar e assinar</button>${sel < 0 ? '<p class="orc-dica">Escolha uma das opções acima para continuar.</p>' : ''}` : b.assinatura ? `<div class="orc-as"><img src="${esc(b.assinatura)}" alt="Assinatura"><small>Assinado${b.assinadoEm ? ' em ' + fmtDate(b.assinadoEm) : ''}</small></div>` : ''}</div>`;
  document.body.appendChild(el); const fecha = () => { el.remove(); document.removeEventListener('keydown', tecla); }, tecla = e => { if (e.key === 'Escape' && !$('#modals .overlay')) fecha(); }; document.addEventListener('keydown', tecla); $('.orc-fx', el).onclick = fecha;
  $$('[data-e]', el).forEach(k => k.onclick = () => { sel = +k.dataset.e; $$('.orc-op', el).forEach(o => o.classList.toggle('on', +o.dataset.i === sel)); $$('[data-e]', el).forEach(z => z.innerHTML = +z.dataset.e === sel ? icon('check', 18) + ' Escolhida' : 'Prefiro esta'); $('.orc-ok', el).disabled = false; $('.orc-dica', el)?.remove(); });
  const ok = $('.orc-ok', el); if (ok) ok.onclick = async () => { ok.disabled = true; const s = await App.orcAssinar(id, sel); ok.disabled = false; if (s) { fecha(); App.approveBudget(id); } };
};
App.orcEscolher = (id, i) => { const b = DB.get('budgets', id), o = b.opcoes?.[i]; return o ? DB.put('budgets', { ...b, itens: o.itens, desconto: o.desconto, descontoTipo: o.descontoTipo, opcao: i }) : b; };
/* ---------- a forma de pagamento é combinada antes da assinatura, e é ela que aparece no que o paciente assina ---------- */
App.orcPagamento = (b, tot) => new Promise(res => {
  const t = todayISO(), pg = { entrada: '', formaEntrada: 'Pix', parcelas: 1, forma: 'Cartão de crédito', ...(b.pag || {}) }, fs = v => [...new Set([...S().formas.map(f => f.nome), v].filter(Boolean))];
  const ler = m => { const f = F.read(m); return { entrada: orcR(f.entrada), formaEntrada: f.formaEntrada, parcelas: finInt(f.parcelas, 1, 48), forma: f.forma, venc: f.venc }; };
  const m = UI.modal({ title: 'Como vai ser o pagamento?', body: `<div class="total-box mb"><span style="min-width:0">${esc(pacNome(b.pacienteId))}</span><span>${brl(tot)}</span></div><p class="muted small" style="margin-top:0">Combine antes de assinar. É isto que o paciente vai ler e assinar.</p><div class="form">
    ${F.money('Entrada (R$)', 'entrada', pg.entrada || '', { col: 'c6' })}${F.select('Forma da entrada', 'formaEntrada', fs(pg.formaEntrada), pg.formaEntrada, { col: 'c6' })}
    ${F.input('Restante em (vezes)', 'parcelas', pg.parcelas, { type: 'number', col: 'c4', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.select('Forma do restante', 'forma', fs(pg.forma), pg.forma, { col: 'c4' })}${F.input('1º vencimento', 'venc', pg.venc > t ? pg.venc : t, { type: 'date', col: 'c4', attrs: `min="${t}"` })}
    <div class="orc-cond" data-cond aria-live="polite"></div></div>`, onClose: () => res(null),
    actions: [{ label: 'Voltar', cls: 'ghost' }, { label: 'Continuar para assinar', cls: 'primary', icon: 'pen', onClick: mm => {
      const p = ler(mm), ruim = $('.din-ruim', mm); if (ruim) { UI.toast('Confira o valor em reais: não entendi o que foi digitado', 'err'); ruim.focus(); return false; }
      if (p.entrada < 0 || p.entrada > tot) { UI.toast(p.entrada < 0 ? 'A entrada não pode ser negativa' : 'A entrada é maior que o total', 'err'); return false; }
      if (p.entrada < tot) { if (!p.venc) { UI.toast('Informe o 1º vencimento', 'err'); return false; } if (p.venc < t) { UI.toast('O 1º vencimento não pode ser antes de hoje', 'err'); return false; } if (Fin.vencLonge(p.venc, $('[name=venc]', mm)) || !Fin.credito(p.forma) && Fin.parcLonge(p.parcelas, $('[name=parcelas]', mm), Fin.parcJa(b.pag))) return false; }
      mm._onClose = null; res(p);
    } }] });
  const up = () => { const p = ler(m); $('[data-cond]', m).innerHTML = p.entrada > tot ? '<span class="err-t">A entrada é maior que o total.</span>' : `<b>O paciente vai assinar:</b> ${esc(Orc.condicao({ pag: p }, tot))}`; }; $$('input,select', m).forEach(i => i.addEventListener('input', up)); up();
});
// a tela de assinatura mostra o valor e o pagamento combinado
App.orcRubrica = (tot, cond) => { const r = signaturePad(`Aceite do tratamento · ${brl(tot)}`), c = cond && $('#modals .overlay:last-child .sigpad'); if (c) { const d = document.createElement('div'); d.className = 'alert info'; d.dataset.assina = ''; d.style.margin = '0 0 12px'; d.innerHTML = `${icon('wallet')}<div><b>Pagamento combinado:</b> ${esc(cond)}</div>`; c.before(d); } return r; };
App.orcAssinar = async (id, i) => {
  const b0 = DB.get('budgets', id), o = b0.opcoes?.[i] || b0, tO = Orc.total(o), pag = tO && (Orc.aberto(b0) || !Orc.condicao(b0, tO)) && !Orc.parcelas(id).length ? await App.orcPagamento(b0, tO) : b0.pag; if (pag === null) return null;
  const sig = await App.orcRubrica(tO, Orc.condicao({ pag }, tO)); if (!sig) return null;
  const ag = DB.get('budgets', id); if (!ag || ag.anulado || Orc.total(ag.opcoes?.[i] || ag) !== Orc.total(o)) { UI.toast('O orçamento mudou durante a assinatura. Confira e assine de novo.', 'err'); refresh(); return null; }
  const b = i >= 0 ? App.orcEscolher(id, i) : DB.get('budgets', id); const s = DB.put('budgets', { ...b, ...(pag ? { pag } : {}), assinatura: sig, assinadoEm: todayISO(), assCond: Orc.condicao({ pag }, tO) }); refresh(); UI.toast('Assinatura registrada'); return s;
};
App.orcRecusar = id => {
  const b = DB.get('budgets', id);
  UI.modal({ title: 'O paciente não quis agora', size: 'sm', body: `<div class="form">${F.select('Motivo', 'motivoRecusa', ORC_MOTIVOS, b.motivoRecusa, { empty: '— escolha —' })}${F.textarea('Detalhe (só você vê)', 'recusaObs', b.recusaObs || '', { rows: 2 })}${F.input('Tentar de novo em (opcional)', 'retornoEm', '', { type: 'date' })}</div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Registrar', cls: 'primary', onClick: async m => { const f = F.read(m); if (!f.motivoRecusa) { UI.toast('Escolha o motivo', 'err'); return false; } if (DB.get('budgets', id)?.anulado) { UI.toast('Este orçamento foi cancelado', 'err'); return; } if (!(await App.orcSoltar(id, 'O orçamento passa para Recusado.'))) return false; DB.put('budgets', { ...DB.get('budgets', id), ...f, status: 'Recusado', recusadoEm: todayISO() }); UI.toast('Recusa registrada'); refresh(); } }] });
};
App.orcRetomar = id => {
  const b = DB.get('budgets', id), p = pac(b.pacienteId); if (!digits(p?.celular)) return UI.toast('Paciente sem celular cadastrado', 'err');
  const txt = fillTpl(S().msgs.orcRetorno ?? 'Olá, {{nome}}! Tudo bem? Aqui é da {{clinica}}. Queria saber se ficou alguma dúvida sobre o seu plano de tratamento. Se quiser, conversamos sobre as opções e a melhor forma de pagamento.', msgVars(p, { procedimento: b.itens?.[0]?.nome || 'tratamento' }));
  UI.modal({ title: 'Retomar orçamento', body: `<div class="form">${F.textarea(`Mensagem para ${esc(p.nome)}`, 'msg', txt, { rows: 5 })}${F.input('Se não responder, lembrar de novo em', 'ret', addDays(todayISO(), 7), { type: 'date' })}</div>`, actions: [{ label: 'Já falei com o paciente', cls: 'ghost', onClick: m => fim(m, 'conversa') }, { label: 'Abrir WhatsApp', icon: 'wa', cls: 'wa', onClick: async m => { if (!(await Fin.waOk(p))) return false; openWA(p.celular, $('[name=msg]', m).value); fim(m, 'WhatsApp'); } }] });
  const fim = (m, via) => { const r = $('[name=ret]', m).value; Orc.contato(id, via); DB.put('budgets', { ...DB.get('budgets', id), retornoEm: r }); refresh(); };
};
/* ---------- aprovação ---------- */
// so = true: já aprovado, só lança a cobrança do que falta
App.approveBudget = (id, so = false, pre = null) => {
  const b = DB.get('budgets', id); if (!b) return; if (so ? !Orc.aprovado(b) : !Orc.aberto(b)) return UI.toast(so ? 'Só dá para cobrar um orçamento aprovado' : 'Este orçamento já foi decidido', 'err'); if (so && !Orc.falta(b)) return UI.toast('O valor deste orçamento já está todo cobrado');
  const p = pac(b.pacienteId), pg = { entrada: '', formaEntrada: 'Pix', parcelas: 1, forma: 'Cartão de crédito', ...(b.pag || {}) }, fs = S().formas.map(f => f.nome), ja = [...Orc.parcelas(id), ...(pre || []).flatMap(z => z.g)], ops = b.assinatura || so ? [] : Orc.opcoes(b); let tot = Orc.total(b), falta = 0;
  // sinal pago antes, sem ligação com nada: se for deste tratamento, desconta em vez de cobrar de novo
  if (!pre) {
    let cabe = so ? Orc.falta(b) : orcR(Math.max(0, tot - Orc.cobrado(id) + Fin.devolvido(Orc.parcelas(id))));
    const l = agAvulso({ id: '', pacienteId: b.pacienteId, data: todayISO(), procedimentos: [...new Set((b.itens || []).map(i => i.procId).filter(Boolean))] }).filter(z => z.on).map(z => { const u = Math.min(z.v, cabe); if (!(u > 0)) return null; cabe = orcR(cabe - u); return u < z.v || z.x.usos ? { ...z, v: u, rec: Math.min(z.rec, u), parte: true } : z; }).filter(Boolean), v = orcR(sum(l, 'v'));
    if (l.length) return UI.confirm(`Este paciente já tem <b>${brl(v)}</b> ${l.some(z => z.rec < z.v) ? 'lançados' : 'pagos'} fora do orçamento: ${esc(l.map(z => `${z.x.descricao || 'recebimento'}, ${fmtDate(z.dia)}`).join('; '))}.<br><br>É deste tratamento?`, { title: 'Já existe um pagamento', ok: `Sim, descontar ${brl(v)}`, cancel: 'Não, é de outra coisa' }).then(s => App.approveBudget(id, so, s ? l : []));
  }
  const preV = orcR(sum(pre || [], 'v')), cheias = (pre || []).filter(z => !z.parte), sobras = (pre || []).filter(z => z.parte), jaT = [...Orc.parcelas(id), ...cheias.flatMap(z => z.g)]; // sobra: o pagamento é de outro atendimento, só uma parte entra aqui
  // já cobrado. Ao aprovar de novo, o que foi devolvido volta a ser cobrado
  const lancado = () => orcR(preV + Orc.cobrado(id) - (so ? 0 : Fin.devolvido(Orc.parcelas(id)))), resta = t => orcR(Math.max(0, t - lancado()));
  if (ja.length) { pg.entrada = ''; pg.parcelas = Math.max(1, finInt(pg.parcelas, 1, 48) - ja.filter(x => x.parcela).length); }
  const m = UI.modal({ title: so ? 'Cobrar o que falta' : 'Aprovar tratamento', body: `<div class="total-box mb"><span style="min-width:0">${esc(p?.nome)}</span><span data-tot></span></div><div class="form">
    ${ops.length > 1 ? F.select('Opção escolhida pelo paciente', '_op', ops.map((o, i) => [i, `${o.nome} · ${brl(Orc.total(o))}`]), b.opcao || 0) : ''}
    ${ja.length ? `<div class="alert info" style="margin:0" data-ja></div>` : ''}<div class="form" data-lanca>
    ${F.money('Entrada (R$)', 'entrada', pg.entrada || '', { col: 'c6' })}${F.select('Forma da entrada', 'formaEntrada', fs, pg.formaEntrada, { col: 'c6' })}
    <div class="orc-ent">${F.check('Entrada já recebida hoje', 'entPaga', true)}</div>
    ${F.input('Restante em (vezes)', 'parcelas', pg.parcelas, { type: 'number', col: 'c4', attrs: 'min="1" max="48" inputmode="numeric"' })}${F.select('Forma do restante', 'forma', fs, pg.forma, { col: 'c4' })}${F.input('1º vencimento', 'venc', !ja.length && pg.venc > todayISO() ? pg.venc : todayISO(), { type: 'date', col: 'c4' })}
    ${F.check('<span data-pg></span>', 'pagoPrimeira', false)}
    <div class="orc-cond" data-cond></div>
    ${so ? '' : F.check('Não lançar no financeiro (só aprovar)', 'semFin', false)}</div></div>`,
    actions: [{ label: so ? 'Lançar cobrança' : 'Aprovar', cls: 'primary', icon: 'check', onClick: async mm => {
      if (mm._indo) return false; const f = F.read(mm); if (f.semFin && falta && semCobrar()) return false;
      const it0 = f._op !== undefined ? ops[+f._op].itens : b.itens, sM = !so && Perfil.recepcao() ? Orc.sessoesAMais(it0) : []; if (sM.length && Fin.soDona(`O número de sessões foi aumentado: ${sM.map(([n, a, z]) => `<b>${esc(n)}</b>, de ${a} para ${z}`).join('; ')}. Aprovar assim é só com a dentista.`, `Aprovar o orçamento de ${Fin.quem(b)}, ${brl(tot)}, com mais sessões? ${sM.map(([n, a, z]) => `${n}: de ${a} para ${z}`).join('; ')}`, b.pacienteId)) return false;
      if (falta && !f.semFin && orcR(f.entrada) < falta) { if (Fin.vencLonge(f.venc, $('[name=venc]', mm)) || !Fin.credito(f.forma) && Fin.parcLonge(finInt(f.parcelas, 1, 48), $('[name=parcelas]', mm), Fin.parcJa(b.pag))) return false; if (f.pagoPrimeira && Fin.dataAntiga(f.venc, b, falta)) return false; }
      let assina = null, novaCond = ''; // o pagamento ficou diferente do assinado: assina de novo, ou segue sem assinatura
      if (!ja.length && !so && foraDoAssinado(f)) {
        const e = orcR(f.entrada); if (e < 0 || e > falta) { UI.toast('A entrada é maior que o total', 'err'); return false; }
        mm._indo = true; await new Promise(r => setTimeout(r, UI.toqueDuplo || 450)); // o segundo toque de um toque duplo fecharia a pergunta
        const nova = Orc.condicao({ pag: { entrada: e, formaEntrada: f.formaEntrada, parcelas: finInt(f.parcelas, 1, 48), forma: f.forma, venc: f.venc } }, tot), r = await perguntaAssina(nova); novaCond = nova; if (r) assina = r === 'sem' ? 'sem' : await App.orcRubrica(tot, nova); mm._indo = false; if (!assina) return false;
      }
      const at = DB.get('budgets', id), antes = at && clone(at), tinha = new Set(Orc.parcelas(id).map(x => x.id)); if (!at || (so ? !Orc.aprovado(at) : !Orc.aberto(at))) { UI.toast(so ? 'Este orçamento não está mais aprovado' : 'Este orçamento já foi aprovado', 'err'); return; }
      const ent = orcR(f.entrada), n = finInt(f.parcelas, 1, 48), venc = f.venc || ''; if (orcR(Orc.total(f._op !== undefined ? at.opcoes?.[+f._op] || at : at)) !== tot || resta(tot) !== falta) { UI.toast('O orçamento mudou enquanto esta janela estava aberta. Abra de novo para conferir.', 'err'); refresh(); return; }
      if (ent < 0) { UI.toast('A entrada não pode ser negativa', 'err'); return false; } if (falta && ent > falta) { UI.toast('A entrada é maior que o total', 'err'); return false; } if (falta && !f.semFin && !f.venc) { UI.toast('Informe o 1º vencimento', 'err'); return false; }
      const z0 = f._op !== undefined ? App.orcEscolher(id, +f._op) : at, z = clone(z0), outroPag = !!assina; if (!Perfil.recepcao()) (z.itens || []).forEach(i => delete i.sesRef); if (z.assinatura && !z.assCond && assinado) z.assCond = assinado; if (outroPag) { delete z.assinatura; delete z.assinadoEm; delete z.assCond; if (assina !== 'sem') { z.assinatura = assina; z.assinadoEm = todayISO(); z.assCond = novaCond; } } const noPlano = so ? [] : Orc.planoMarca(z), semL = !so && f.semFin && falta > 0, dep = DB.put('budgets', so ? { ...z, semCobranca: 0 } : { ...z, ...(outroPag || semL ? { historico: [...(z.historico || []), ...(semL ? [{ em: new Date().toISOString(), quem: Perfil.autor(), de: falta, para: falta, txt: 'Aprovou sem lançar a cobrança' }] : []), ...(!outroPag ? [] : [{ em: new Date().toISOString(), quem: Perfil.autor(), de: tot, para: tot, oque: `pagamento na aprovação. Assinado antes: ${assinado}`, assinatura: at.assinatura, assinadoEm: at.assinadoEm || '', assCond: at.assCond || assinado }])] } : {}), status: 'Aprovado', aprovadoEm: todayISO(), retornoEm: '', semCobranca: semL ? orcR(falta + preV) : 0, ...(noPlano.length ? { planoItens: noPlano } : {}), ...(ja.length ? {} : { pag: { entrada: ent, formaEntrada: f.formaEntrada, parcelas: n, forma: f.forma, ...(venc ? { venc } : {}) } }) });
      // aprovado sem lançar: o pagamento de antes continua livre e é descontado na visita, quando ela for cobrada
      if (!so) DB.all('transactions').filter(x => x.usos?.[id]).forEach(x => { const u = { ...x.usos }; delete u[id]; DB.put('transactions', { ...x, usos: u }); }); // de uma aprovação anterior
      if (!semL) sobras.forEach(y => { const w = DB.get('transactions', y.x.id); if (w) DB.put('transactions', { ...w, usos: { ...(w.usos || {}), [id]: orcR((+w.usos?.[id] || 0) + y.v) } }); });
      const eram = (semL ? [] : cheias).flatMap(y => y.g).map(x => DB.get('transactions', x.id)).filter(x => x && !x.orcamentoId).map(clone); eram.forEach(x => DB.put('transactions', { ...x, orcamentoId: id }));
      if (semL) Fin.registra('Orçamento aprovado sem cobrança', z, falta);
      if (!f.semFin && falta > 0) {
        const its = z.itens, base = { tipo: 'receita', categoria: 'Procedimentos', pacienteId: z.pacienteId, orcamentoId: id, competencia: todayISO(), descricao: 'Plano de tratamento: ' + (its[0]?.nome || '') + (its.length > 1 ? ` +${its.length - 1}` : '') + (ja.length ? ' (restante)' : '') };
        // o código das parcelas vem do orçamento: clicar duas vezes ou aprovar em dois aparelhos não duplica. Cobrança complementar usa o próximo número livre
        const cs = DB.all('transactions').map(x => x.id).filter(i => i.startsWith(`orc-${id}-`)); let cod = `orc-${id}-`; if (cs.length || ja.length) { let k = 1; while (cs.some(i => i.startsWith(`orc-${id}-r${k}-`))) k++; cod += `r${k}-`; }
        if (ent > 0) Fin.lancarParcelas({ ...base, descricao: base.descricao + ' (entrada)', valor: ent, forma: f.formaEntrada, parcelas: 1, venc: todayISO(), pagoPrimeira: f.entPaga, idBase: cod + 'e' });
        const re = orcR(falta - ent), cr = Fin.credito(f.forma); if (re > 0) { if (cr && !f.pagoPrimeira && n > 1) Fin.lancarParcelas({ ...base, valor: re, forma: f.forma, parcelas: 1, venc: f.venc, idBase: cod + 'p' }).forEach(x => DB.put('transactions', { ...x, cartaoParcelas: n })); else Fin.lancarParcelas({ ...base, valor: re, forma: f.forma, parcelas: n, venc: f.venc, pagoPrimeira: f.pagoPrimeira, idBase: cod + 'p' }); }
      }
      if (so) UI.toast('Cobrança lançada');
      else { // desfaz tudo junto: situação, cobranças criadas agora e itens do plano
        const em = dep.atualizadoEm, novas = Orc.parcelas(id).filter(x => !tinha.has(x.id) && !eram.some(y => y.id === x.id)).map(x => [x.id, x.atualizadoEm]), nP = noPlano.length;
        Agenda.barra(`Tratamento aprovado${nP ? `. ${nP === 1 ? '1 item marcado' : nP + ' itens marcados'} no plano` : ''}`, [{ l: 'Desfazer', fn: () => {
          const a = DB.get('budgets', id); if (!a || a.atualizadoEm !== em || novas.some(([i, e]) => DB.get('transactions', i)?.atualizadoEm !== e || Fin.devolucoes(i).length)) return UI.toast('Este orçamento já mudou depois da aprovação. Altere a situação dentro dele.', 'err');
          novas.forEach(([i]) => DB.del('transactions', i)); eram.forEach(x => { const y = DB.get('transactions', x.id); if (y?.orcamentoId === id) DB.put('transactions', { ...y, orcamentoId: '' }); }); sobras.forEach(s => { const w = DB.get('transactions', s.x.id); if (w?.usos?.[id]) { const u = { ...w.usos }; delete u[id]; DB.put('transactions', { ...w, usos: u }); } }); Orc.planoVolta(a); DB.put('budgets', antes); if (Perfil.recepcao()) Fin.registra('Aprovação de orçamento desfeita', a, Orc.total(a)); refresh(); UI.toast('Aprovação desfeita');
        } }]);
      }
      refresh();
    } }] });
  function semCobrar() { return Fin.soDona(`Aprovar sem lançar a cobrança de <b>${brl(falta)}</b> é só com a dentista.`, `Aprovar sem cobrança o orçamento de ${Fin.quem(b)}, ${brl(falta)}?`, b.pacienteId); }
  const sf = $('[name=semFin]', m); if (sf) sf.addEventListener('change', () => { if (sf.checked && semCobrar()) sf.checked = false; });
  // o paciente assinou uma condição de pagamento: se aqui for outra, pede nova assinatura. Se o vencimento assinado já passou, cobrar a partir de hoje é o mais perto do combinado e não pergunta; outra data pergunta
  const perguntaAssina = nova => new Promise(res => { const fim = r => q => { q._onClose = null; res(r); };
    UI.modal({ title: 'Precisa de nova assinatura', size: 'sm', onClose: () => res(null), body: `<p style="margin-top:0">O paciente assinou: <b>${esc(assinado)}</b>.</p><p>Agora ficou: <b>${esc(nova)}</b>.</p><p class="muted small" style="margin-bottom:0">A assinatura anterior não vale para esta condição. Ela fica guardada no histórico do orçamento.</p>`, actions: [{ label: 'Voltar', cls: 'ghost' }, { label: 'Aprovar sem assinatura', onClick: fim('sem') }, { label: 'Assinar de novo', cls: 'primary', icon: 'pen', onClick: fim('assinar') }] }); });
  const assinado = b.assinatura && b.pag ? Orc.condicao(b, tot) : '', foraDoAssinado = f => !!assinado && Orc.condicao({ pag: { entrada: orcR(f.entrada), formaEntrada: f.formaEntrada, parcelas: finInt(f.parcelas, 1, 48), forma: f.forma, venc: !b.pag.venc || b.pag.venc < todayISO() && f.venc && f.venc <= todayISO() ? b.pag.venc : f.venc } }, tot) !== assinado;
  const up = () => { const f = F.read(m); if (f._op !== undefined) tot = Orc.total(ops[+f._op]); falta = resta(tot); $('[data-tot]', m).textContent = brl(so ? falta : tot); $('[data-lanca]', m).classList.toggle('hide', !falta);
    if (ja.length) { const c = lancado(), dv = Fin.devolvido(jaT), rc = orcR(Fin.recebido(jaT) + sum(sobras, 'rec')); $('[data-ja]', m).innerHTML = `${icon('wallet')}<div>${falta ? `Este orçamento de ${brl(tot)} já tem <b>${brl(c)}</b> em cobranças (${brl(rc)} recebido${dv ? `, já sem ${brl(dv)} devolvidos` : ''}). <b>Falta cobrar ${brl(falta)}</b>: escolha abaixo como.` : `As cobranças que já estão no financeiro, ${brl(c)}, cobrem este orçamento. Aprovar agora <b>não cria parcelas repetidas</b>.${c > tot ? ` Elas passam do total em ${brl(c - tot)}: confira.` : ''}`}</div>`; } if (!falta) return; const n = finInt(f.parcelas, 1, 48), e = orcR(f.entrada), r = orcR(falta - e), cr = Fin.credito(f.forma); $('.orc-ent', m).classList.toggle('hide', !e); $('[data-pg]', m).textContent = cr ? 'Cartão já passado hoje' : 'Primeira parcela já foi paga';
    $('[data-cond]', m).innerHTML = e > falta ? '<span class="err-t">A entrada é maior que o total.</span>' : [e ? `Entrada de ${brl(e)}` : '', r ? Fin.resumoCobranca(r, n, f.forma, f.venc) : ''].filter(Boolean).join(' + ') + (!ja.length && !so && foraDoAssinado(f) ? `<br><span class="warn-t">Diferente do que o paciente assinou: ${esc(assinado)}. Vai precisar de nova assinatura.</span>` : ''); };
  $$('input,select', m).forEach(i => i.addEventListener('input', up)); up();
};
DEMO_EXTRA.push((ps, t) => {
  const P = n => DB.all('procedures').find(p => p.nome.startsWith(n)), I = (n, x = {}) => ({ procId: P(n).id, nome: P(n).nome, dente: '', qtd: 1, sessoes: 1, valor: P(n).preco, ...x });
  const a = { nome: 'Lentes de porcelana', itens: [I('Lente de contato dental', { dente: '12, 11, 21, 22', qtd: 4 }), I('Clareamento em consultório', { sessoes: 2 })], desconto: 5, descontoTipo: '%' }, b = { nome: 'Facetas em resina', itens: [I('Faceta em resina', { dente: '12, 11, 21, 22', qtd: 4 }), I('Clareamento em consultório', { sessoes: 2 })], desconto: 0, descontoTipo: 'R$' };
  DB.put('budgets', { pacienteId: ps[3].id, data: addDays(t, -12), validade: addDays(t, 18), status: 'Em aberto', itens: a.itens, desconto: a.desconto, descontoTipo: a.descontoTipo, opcoes: [a, b], opcao: 0, condicoes: '', obs: '', pag: { entrada: 1000, formaEntrada: 'Pix', parcelas: 10, forma: 'Cartão de crédito' } });
  DB.put('budgets', { pacienteId: ps[5].id, data: addDays(t, -38), validade: addDays(t, -8), status: 'Recusado', recusadoEm: addDays(t, -30), motivoRecusa: 'Momento financeiro', itens: [I('Bioestimulador')], desconto: 0, descontoTipo: 'R$', condicoes: '', obs: '' });
  DB.put('budgets', { pacienteId: ps[1].id, data: addDays(t, -34), validade: addDays(t, -4), status: 'Em tratamento', aprovadoEm: addDays(t, -31), itens: [I('Coroa em porcelana', { dente: '26' }), I('Tratamento de canal', { dente: '26', sessoes: 2 })], desconto: 450, descontoTipo: 'R$', condicoes: '', obs: '' });
});
