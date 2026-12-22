/* ======================= PROCEDIMENTOS ======================= */
Pages.procedimentos = {
  title: () => 'Procedimentos',
  render() {
    const g = {}; DB.all('procedures').forEach(p => (g[p.categoria] = g[p.categoria] || []).push(p));
    return `<div class="toolbar"><div class="grow muted small">Tabela de preços, custos, duração e prazo de retorno de cada procedimento. O retorno alimenta os lembretes em Relacionamento.</div><button class="btn primary" onclick="App.editProc()">${icon('plus', 18)} Procedimento</button></div>
    ${Object.keys(g).sort((a, b) => CAT_PROC.indexOf(a) - CAT_PROC.indexOf(b)).map(cat => `<div class="card mb tblwrap"><h3>${esc(cat)} <span class="pill">${g[cat].length}</span></h3><table class="tbl"><thead><tr><th>Procedimento</th><th class="right">Preço</th><th class="right hide-sm">Custo</th><th class="right hide-sm">Margem</th><th class="right hide-sm">Duração</th><th class="right hide-sm">Retorno</th></tr></thead><tbody>${g[cat].sort((a, b) => a.nome.localeCompare(b.nome)).map(p => `<tr class="click" onclick="App.editProc('${p.id}')" style="${p.ativo === false ? 'opacity:.45' : ''}"><td><i class="dot" style="background:${p.cor || 'var(--primary)'};margin-right:8px"></i>${esc(p.nome)}</td><td class="right bold nowrap">${brl(p.preco)}</td><td class="right hide-sm nowrap">${brl(p.custo)}</td><td class="right hide-sm">${p.preco ? Math.round((p.preco - (p.custo || 0)) / p.preco * 100) + '%' : '—'}</td><td class="right hide-sm">${p.duracao || 0} min</td><td class="right hide-sm">${p.retornoDias ? p.retornoDias + ' dias' : '—'}</td></tr>`).join('')}</tbody></table></div>`).join('') || `<div class="card">${empty('Nenhum procedimento.', 'sparkles')}</div>`}`;
  },
};
App.editProc = id => {
  const p = id ? clone(proc(id)) : { categoria: CAT_PROC[0], ativo: true, duracao: 60, cor: '#b48b58' };
  UI.modal({ title: id ? 'Editar procedimento' : 'Novo procedimento', body: `<div class="form">${F.input('Nome *', 'nome', p.nome, { col: 'c8' })}${F.select('Categoria', 'categoria', CAT_PROC, p.categoria, { col: 'c4' })}
    ${F.money('Preço (R$)', 'preco', p.preco ?? '', { col: 'c4' })}${F.money('Custo de material (R$)', 'custo', p.custo ?? '', { col: 'c4' })}${F.input('Duração (min)', 'duracao', p.duracao, { type: 'number', col: 'c4' })}
    ${F.input('Retorno recomendado (dias)', 'retornoDias', p.retornoDias || '', { type: 'number', col: 'c6', ph: 'Ex.: 120 para toxina' })}${F.input('Cor na agenda', 'cor', p.cor, { type: 'color', col: 'c6' })}
    ${F.textarea('Descrição / orientações', 'descricao', p.descricao, { rows: 3 })}${F.check('Ativo', 'ativo', p.ativo !== false)}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir procedimento? (o histórico permanece, mas sem o nome vinculado). Prefira desativar.', { danger: true, ok: 'Excluir' })) { DB.del('procedures', id); refresh(); } else return false; } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; } DB.put('procedures', { ...p, ...f, preco: +f.preco || 0, custo: +f.custo || 0, retornoDias: +f.retornoDias || 0 }); UI.toast('Procedimento salvo'); refresh(); } }] });
};
