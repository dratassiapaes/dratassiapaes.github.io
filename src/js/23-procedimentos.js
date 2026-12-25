/* ======================= PROCEDIMENTOS ======================= */
const Prc = {
  cat: '', ver: 'ativos',
  hora: () => +(S().custoHora ?? 0) || 0,
  taxa: () => +(S().procTaxa ?? 0) || 0,
  alvo: () => +(S().procMargem ?? 0) || 0,
  mat: ms => sum((ms || []).map(x => (+x.qtd || 0) * (+DB.get('products', x.produtoId)?.custo || 0))),
  outros: p => p.custoOutros ?? ((p.materiais || []).length ? 0 : (+p.custo || 0)),
  conta(p, alvo = Prc.alvo()) {
    const preco = +p.preco || 0, mat = Prc.mat(p.materiais), outros = +Prc.outros(p) || 0, cadeira = Prc.hora() * (+p.duracao || 0) / 60, taxa = preco * Prc.taxa() / 100;
    const fixo = mat + outros + cadeira, total = fixo + taxa, sobra = preco - total, div = 1 - (Prc.taxa() + alvo) / 100;
    return { preco, mat, outros, cadeira, taxa, total, sobra, margem: preco ? sobra / preco * 100 : null, minimo: div > 0 ? Math.ceil(fixo / div - 1e-9) : null, porHora: p.duracao ? sobra / (p.duracao / 60) : null };
  },
  // o custo gravado acompanha o preço dos materiais (relatórios usam p.custo)
  custoMudou(prodId) { DB.all('procedures').filter(p => (p.materiais || []).some(x => x.produtoId === prodId)).forEach(p => { const c = +(Prc.mat(p.materiais) + (+Prc.outros(p) || 0)).toFixed(2); if (c !== p.custo) DB.put('procedures', { ...p, custo: c }); }); },
  corM: c => c.margem === null ? '' : c.sobra < 0 ? 'err' : c.minimo !== null && c.preco < c.minimo ? 'warn' : 'ok',
  liga(id) { const p = proc(id); DB.put('procedures', { ...p, ativo: p.ativo === false }); UI.toast(p.ativo === false ? 'Procedimento ativado' : 'Procedimento desativado'); refresh(); },
};
Pages.procedimentos = {
  title: () => 'Procedimentos',
  render() {
    const all = DB.all('procedures'), at = all.filter(p => p.ativo !== false);
    const vis = all.filter(p => (Prc.ver === 'todos' || (p.ativo !== false) === (Prc.ver === 'ativos')) && (!Prc.cat || p.categoria === Prc.cat));
    const g = {}; vis.forEach(p => (g[p.categoria] = g[p.categoria] || []).push(p));
    const pagos = at.filter(p => p.preco > 0), cs = pagos.map(p => Prc.conta(p)), abaixo = cs.filter(c => c.minimo !== null && c.preco < c.minimo).length, ficha = at.filter(p => (p.materiais || []).length).length;
    const media = cs.length ? sum(cs.map(c => c.margem)) / cs.length : 0, ord = c => { const i = CAT_PROC.indexOf(c); return i < 0 ? 99 : i; };
    return `<div class="op"><div class="op-kpis">${Op.kpi('Margem média', Math.round(media) + '%', 'dos procedimentos ativos com preço', 'ok')}${Op.kpi('Abaixo do preço mínimo', abaixo, `para margem de ${numBR(Prc.alvo())}%`, abaixo ? 'warn' : 'ok')}${Op.kpi('Com ficha técnica', `${ficha} de ${at.length}`, 'material sai do custo do estoque')}${Op.kpi('Hora da cadeira', Prc.hora() ? brl(Prc.hora()) : 'Definir', `taxa ${numBR(Prc.taxa())}% · margem alvo ${numBR(Prc.alvo())}%`, Prc.hora() ? '' : 'warn', 'App.procCustos()')}</div>
    ${Prc.hora() ? '' : `<div class="alert info">${icon('clock')}<div>Falta o custo da hora da cadeira. Sem ele, a margem abaixo considera só materiais e taxas. <a href="javascript:void 0" onclick="App.procCustos()"><b>Definir agora</b></a></div></div>`}
    <div class="op-bar">${Op.find('Buscar procedimento')}<select style="flex:0 1 150px" aria-label="Situação" onchange="Prc.ver=this.value;refresh()">${[['ativos', 'Ativos'], ['inativos', 'Desativados'], ['todos', 'Todos']].map(([k, l]) => `<option value="${k}" ${Prc.ver === k ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn" onclick="App.procReajuste()">${icon('percent', 18)} Reajustar preços</button><button class="btn primary" onclick="App.editProc()">${icon('plus', 18)} Procedimento</button></div>
    <div class="op-scroll">${['', ...CAT_PROC].map(c => `<button class="${Prc.cat === c ? 'on' : ''}" onclick="Prc.cat=${js(c)};refresh()">${c || 'Todas'}</button>`).join('')}</div>
    ${Object.keys(g).sort((a, b) => ord(a) - ord(b)).map(cat => `<div class="op-list mb" data-grp><div class="op-grp">${esc(cat)} · ${g[cat].length}</div>${g[cat].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(p => { const c = Prc.conta(p), cor = Prc.corM(c), off = p.ativo === false; return `<div class="op-row click ${off ? 'off' : ''}" ${Op.q(p.nome, p.categoria)} onclick="App.editProc('${p.id}')"><i class="dot" style="background:${esc(p.cor || 'var(--primary)')}"></i><div class="m"><b>${esc(p.nome)}</b><small>${p.duracao || 0} min${p.retornoDias ? ` · retorno em ${p.retornoDias} dias` : ''}${(p.materiais || []).length ? ` · ${Op.pl(p.materiais.length, 'material', 'materiais')}` : ''}</small></div><div class="q"><b>${brl(p.preco)}</b><small>custo ${brl(c.total)}</small></div><div class="st">${c.margem === null ? '<span class="pill">Sem preço</span>' : `<span class="pill ${cor}">Margem ${Math.round(c.margem)}%</span>${cor === 'warn' || cor === 'err' ? `<span class="tiny muted">${c.minimo === null ? 'Taxa e margem somam 100% ou mais' : 'mínimo ' + brl(c.minimo)}</span>` : ''}`}</div><div class="ac" onclick="event.stopPropagation()"><button class="btn sm" onclick="Prc.liga('${p.id}')">${off ? 'Ativar' : 'Desativar'}</button></div></div>`; }).join('')}</div>`).join('') || `<div class="card">${empty('Nenhum procedimento aqui.', 'sparkles')}</div>`}</div>`;
  },
};
App.procCustos = () => {
  const t = todayISO().slice(0, 8) + '01', a = S().agenda || {}, ini = addMonths(t, -3), fora = /materia|laborat|equipamento|curso/i;
  const fixas = DB.all('transactions').filter(x => x.tipo === 'despesa' && x.pagoEm && x.pagoEm >= ini && x.pagoEm < t && !fora.test(x.categoria || '')), nm = new Set(fixas.map(x => x.pagoEm.slice(0, 7))).size, media = nm ? sum(fixas, 'valor') / nm : 0;
  const horas = Math.round((hm2min(a.fim || '18:00') - hm2min(a.inicio || '08:00')) / 60 * (a.dias || []).length * 52 / 12);
  const m = UI.modal({ title: 'Custos e margem', body: `<div class="form op"><div class="op-box"><b>Calcular a hora da cadeira</b><p class="small muted" style="margin:4px 0 12px">${nm ? `Média das despesas fixas pagas em ${Op.pl(nm, 'mês recente', 'meses recentes')}, sem materiais, laboratório, equipamentos e cursos.` : 'Sem despesas pagas nos últimos três meses: digite o total mensal.'} Confira os dois números.</p><div class="form">${F.money('Despesas fixas por mês (R$)', '_fx', media ? media.toFixed(2) : '', { col: 'c6' })}${F.input('Horas de atendimento por mês', '_hs', horas || '', { type: 'number', col: 'c6', attrs: 'min="1" inputmode="numeric"' })}</div><button type="button" class="btn mt" id="opCalcH">Usar este cálculo</button></div>
    ${F.money('Custo da hora da cadeira (R$)', 'custoHora', S().custoHora ?? '', { col: 'c4' })}${F.input('Taxas sobre o preço (%)', 'procTaxa', S().procTaxa ?? '', { type: 'number', col: 'c4', ph: 'Cartão + impostos', attrs: 'min="0" max="99" step="0.01" inputmode="decimal"' })}${F.input('Margem alvo (%)', 'procMargem', S().procMargem ?? '', { type: 'number', col: 'c4', ph: 'Ex.: 40', attrs: 'min="0" max="99" step="0.1" inputmode="decimal"' })}</div>`,
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if ((+f.procTaxa || 0) + (+f.procMargem || 0) >= 100) { UI.toast('Taxas e margem juntas precisam ficar abaixo de 100%', 'err'); return false; } Object.assign(S(), { custoHora: +f.custoHora || 0, procTaxa: +f.procTaxa || 0, procMargem: +f.procMargem || 0 }); saveS(); UI.toast('Custos salvos'); refresh(); } }] });
  $('#opCalcH', m).onclick = () => { const x = num($('[name=_fx]', m).value), h = num($('[name=_hs]', m).value); if (!(x > 0 && h > 0)) return UI.toast('Preencha despesas e horas', 'err'); $('[name=custoHora]', m).value = (x / h).toFixed(2); };
};
App.procReajuste = () => {
  const ult = DB.all('procedures').map(p => (p.precos || []).at(-1)).filter(Boolean).sort((a, b) => a.em.localeCompare(b.em)).pop();
  const lote = ult ? DB.all('procedures').filter(p => (p.precos || []).at(-1)?.loteId === ult.loteId && p.preco === p.precos.at(-1).para) : [];
  const m = UI.modal({ title: 'Reajustar preços', size: 'lg', body: `<div class="op"><div class="form mb">${F.input('Reajuste (%)', 'pct', '', { type: 'number', col: 'c4', ph: 'Ex.: 8 ou -5', attrs: 'step="0.1"' })}${F.select('Categoria', 'cat', CAT_PROC, Prc.cat, { empty: 'Todas', col: 'c4' })}${F.select('Arredondar para', 'arr', [['0.01', 'Sem arredondar'], ['1', 'R$ 1'], ['5', 'múltiplo de R$ 5'], ['10', 'múltiplo de R$ 10']], '5', { col: 'c4' })}</div>${lote.length ? `<div class="alert info">${icon('history')}<div>Último reajuste: ${Op.pl(lote.length, 'preço')} em ${fmtDate(ult.em)}. <a href="javascript:void 0" id="opDesf"><b>Desfazer</b></a></div></div>` : ''}<div class="op-list" id="opPrev"></div></div>`,
    actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Aplicar', cls: 'primary', onClick: async m => {
      const its = calc().filter(i => !fora.has(i.p.id) && i.para !== i.p.preco); if (!its.length) { UI.toast('Digite o percentual e deixe ao menos um item marcado', 'err'); return false; }
      if (!await UI.confirm(`Mudar o preço de <b>${Op.pl(its.length, 'procedimento')}</b>? Orçamentos já feitos não mudam.`, { ok: 'Aplicar reajuste' })) return false;
      const loteId = uid(), em = new Date().toISOString(); its.forEach(i => DB.put('procedures', { ...i.p, preco: i.para, precos: [...(i.p.precos || []), { de: i.p.preco, para: i.para, em, loteId }].slice(-20) })); UI.toast('Preços reajustados'); refresh(); } }] });
  const fora = new Set();
  const calc = () => { const f = F.read(m), a = +f.arr; return DB.all('procedures').filter(p => p.ativo !== false && p.preco > 0 && (!f.cat || p.categoria === f.cat)).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')).map(p => ({ p, para: f.pct ? Math.max(0, +(Math.round(p.preco * (1 + f.pct / 100) / a) * a).toFixed(2)) : p.preco })); };
  const des = () => { $('#opPrev', m).innerHTML = `<div class="op-grp">Prévia: nada muda até você aplicar</div>` + calc().map(({ p, para }) => `<label class="op-row keep" style="cursor:pointer"><input type="checkbox" value="${p.id}" ${fora.has(p.id) ? '' : 'checked'}><div class="m"><b>${esc(p.nome)}</b><small>hoje ${brl(p.preco)}</small></div><div class="q"><b>${brl(fora.has(p.id) ? p.preco : para)}</b>${!fora.has(p.id) && para !== p.preco ? `<small>${para > p.preco ? '+' : '−'}${brl(Math.abs(para - p.preco))}</small>` : ''}</div></label>`).join(''); };
  m.addEventListener('input', e => { if (e.target.closest('#opPrev')) { e.target.checked ? fora.delete(e.target.value) : fora.add(e.target.value); } des(); }); des();
  const d = $('#opDesf', m); if (d) d.onclick = async () => { if (!await UI.confirm(`Voltar ${Op.pl(lote.length, 'preço')} ao valor anterior?`, { ok: 'Desfazer' })) return; lote.forEach(p => DB.put('procedures', { ...p, preco: p.precos.at(-1).de, precos: p.precos.slice(0, -1) })); UI.close(m); UI.toast('Reajuste desfeito'); refresh(); };
};
App.editProc = id => {
  const p = id ? clone(proc(id)) : { categoria: CAT_PROC[0], ativo: true, duracao: 60, cor: '#b48b58' }, semFicha = !(p.materiais || []).length && +p.custo > 0;
  const prods = DB.all('products').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const lin = (x = {}) => `<div class="op-line" data-l data-skip><select aria-label="Material"><option value="">Escolha o material</option>${prods.map(q => `<option value="${q.id}" ${q.id === x.produtoId ? 'selected' : ''}>${esc(q.nome)} (${esc(q.unidade || 'un.')})</option>`).join('')}</select><input type="number" step="any" min="0" inputmode="decimal" aria-label="Quantidade" value="${x.qtd ?? 1}"><span class="v"></span><button type="button" class="btn icon ghost" aria-label="Remover" data-rm>${icon('x', 18)}</button></div>`;
  const m = UI.modal({ title: id ? 'Editar procedimento' : 'Novo procedimento', size: 'lg', body: `<div class="form op">${F.input('Nome *', 'nome', p.nome, { col: 'c8' })}${F.select('Categoria', 'categoria', CAT_PROC, p.categoria, { col: 'c4' })}
    ${F.money('Preço (R$)', 'preco', p.preco ?? '', { col: 'c3' })}${F.input('Duração (min)', 'duracao', p.duracao, { type: 'number', col: 'c3', attrs: 'min="0" inputmode="numeric"' })}${F.input('Retorno (dias)', 'retornoDias', p.retornoDias || '', { type: 'number', col: 'c3', ph: 'Sem retorno', attrs: 'min="0" inputmode="numeric"' })}${F.input('Cor na agenda', 'cor', p.cor, { type: 'color', col: 'c3' })}
    <div><div class="sec-t mb">Ficha técnica: o que se gasta em cada atendimento</div><div id="opMats">${(p.materiais || []).map(lin).join('')}</div><button type="button" class="btn sm" id="opMatAdd">${icon('plus', 16)} Material</button>${prods.length ? '' : '<p class="muted small">Cadastre produtos no Estoque para montar a ficha.</p>'}</div>
    <div class="c6">${F.money('Outros custos (R$)', 'custoOutros', Prc.outros(p) || '', { ph: 'Laboratório, itens fora do estoque' })}<p class="small warn-t hide" id="opDupl">Este era o custo total digitado antes. Se a ficha já inclui esses materiais, diminua ou zere o valor.</p>${F.input('Margem alvo para esta conta (%)', '_alvo', Prc.alvo() || '', { type: 'number', attrs: 'min="0" max="99" step="0.1" inputmode="decimal"' })}</div>
    <div class="c6 op-box op-calc" id="opCalc"></div>
    ${F.textarea('Descrição / orientações', 'descricao', p.descricao, { rows: 3 })}${F.check('Ativo (aparece na agenda e nos orçamentos)', 'ativo', p.ativo !== false)}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir procedimento? O histórico permanece, mas sem o nome vinculado. Prefira desativar.', { danger: true, ok: 'Excluir' })) { DB.del('procedures', id); refresh(); } else return false; } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; } delete f._alvo; const materiais = mats(), custoOutros = +f.custoOutros || 0; DB.put('procedures', { ...p, ...f, materiais, custoOutros, preco: +f.preco || 0, duracao: +f.duracao || 0, custo: +(Prc.mat(materiais) + custoOutros).toFixed(2), retornoDias: +f.retornoDias || 0 }); UI.toast('Procedimento salvo'); refresh(); } }] });
  const mats = () => { const o = {}; $$('[data-l]', m).forEach(d => { const k = $('select', d).value, q = num($('input', d).value); if (k && q > 0) o[k] = +((o[k] || 0) + q).toFixed(3); }); return Object.entries(o).map(([produtoId, qtd]) => ({ produtoId, qtd })); };
  const conta = () => {
    const f = F.read(m), ms = mats(), alvo = +f._alvo || 0, c = Prc.conta({ ...f, materiais: ms, custoOutros: +f.custoOutros || 0 }, alvo), li = (l, v, k = '') => `<div class="${k}"><span>${l}</span><span>${v}</span></div>`;
    $$('[data-l]', m).forEach(d => { const q = DB.get('products', $('select', d).value); $('.v', d).textContent = q ? brl(num($('input', d).value) * (+q.custo || 0)) : ''; });
    $('#opDupl', m).classList.toggle('hide', !(semFicha && ms.length && +f.custoOutros === +p.custo));
    $('#opCalc', m).innerHTML = li('Materiais da ficha', brl(c.mat)) + li('Outros custos', brl(c.outros)) + li(`Cadeira (${f.duracao || 0} min)`, Prc.hora() ? brl(c.cadeira) : 'não definido') + li(`Taxas (${numBR(Prc.taxa())}%)`, brl(c.taxa)) + li('Custo real', brl(c.total), 'tot') + li('Sobra por atendimento', `<b class="${c.sobra < 0 ? 'err-t' : 'ok-t'}">${brl(c.sobra)}${c.margem === null ? '' : ` (${Math.round(c.margem)}%)`}</b>`) + (c.porHora !== null && c.preco ? li('Sobra por hora', brl(c.porHora)) : '') + li(`Preço mínimo para ${numBR(alvo)}%`, c.minimo === null ? 'margem alta demais' : `<b class="${c.preco && c.preco < c.minimo ? 'warn-t' : ''}">${brl(c.minimo)}</b>`, 'tot');
  };
  $('#opMatAdd', m).onclick = () => { $('#opMats', m).insertAdjacentHTML('beforeend', lin()); conta(); };
  m.addEventListener('click', e => { if (e.target.closest('[data-rm]')) { e.target.closest('[data-l]').remove(); conta(); } });
  m.addEventListener('input', conta); m.addEventListener('change', conta); conta();
};

DEMO_EXTRA.push(() => {
  const Q = n => DB.all('products').find(p => p.nome.startsWith(n)), R = n => DB.all('procedures').find(p => p.nome.startsWith(n));
  [['Toxina botulínica — terço superior', [['Toxina', .5], ['Luvas', .02]], 15], ['Preenchimento labial', [['Ácido hialurônico', 1], ['Anestésico', 1], ['Luvas', .02]], 20], ['Restauração em resina', [['Resina', .1], ['Anestésico', 1], ['Luvas', .02]], 6], ['Clareamento em consultório', [['Gel clareador', 1], ['Luvas', .02]], 15]].forEach(([n, ms, custoOutros]) => { const p = R(n); if (!p || (p.materiais || []).length) return; const materiais = ms.map(([q, qtd]) => ({ produtoId: Q(q)?.id, qtd })).filter(x => x.produtoId); DB.put('procedures', { ...p, materiais, custoOutros, custo: +(Prc.mat(materiais) + custoOutros).toFixed(2) }); });
});
