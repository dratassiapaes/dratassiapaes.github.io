// Fluxos de estoque, procedimentos, laboratório e esterilização, clicando na tela e conferindo o que foi gravado.
// uso: node test/livia.js <pastaDaBuild> [ipad|iphone]
const { abrir } = require('./harness');
(async () => {
  const t = await abrir({ dir: process.argv[2] || '.', viewport: process.argv[3] || 'ipad' }), { page } = t; let ruim = 0, n = 0; page.setDefaultTimeout(8000);
  const ok = (nome, v, extra = '') => { n++; if (!v) { ruim++; console.log('✗', nome, extra); } else console.log('✓', nome); };
  const M = '#modals .overlay:last-child ', bt = async x => { await page.locator(M + '.modal-f button', { hasText: x }).first().click(); await page.waitForTimeout(480); /* o app ignora um segundo toque no mesmo lugar em menos de 450 ms */ }, fecha = () => page.evaluate(() => $$('#modals .overlay').forEach(o => o.remove()));
  const f = (nome, v) => page.fill(`${M}[name="${nome}"]`, String(v)), sel = (nome, v) => page.selectOption(`${M}[name="${nome}"]`, v), ev = (fn, a) => page.evaluate(fn, a);
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { ok(nome + ' (não concluiu)', false, e.message.split('\n')[0]); } await fecha(); };
  const hoje = await ev(() => todayISO()), dia = d => ev(d => addDays(todayISO(), d), d), P0 = await ev(() => DB.all('patients')[0].id);

  await passo('entrada', async () => {
    await t.ir('estoque'); await page.click('.op-row:has-text("Cimento resinoso") [aria-label="Entrada"]');
    for (const [k, v] of [['qtd', 4], ['lote', 'NOVO1'], ['validade', await dia(200)], ['custo', 100], ['fornecedor', 'Dental Exemplo'], ['obs', '555']]) await f(k, v);
    await page.check(M + '[name=_desp]'); await bt('outro da nota');
    ok('segundo item da nota já vem com fornecedor e nota', await page.inputValue(M + '[name=obs]') === '555');
    await sel('_prod', await ev(() => DB.all('products').find(p => p.nome.startsWith('Luvas')).id)); await f('qtd', 2); await f('custo', 40); await bt('Registrar entrada');
    const r = await ev(() => { const p = DB.all('products').find(p => p.nome === 'Cimento resinoso'); return { l: p.lotes.find(l => l.lote === 'NOVO1')?.qtd, m: DB.all('stockMoves').filter(x => x.produtoId === p.id && x.lote === 'NOVO1').length, tx: DB.all('transactions').filter(x => x.notaRef?.endsWith('|555')).map(x => x.valor) }; });
    ok('entrada com lote, nota e movimento', r.l === 4 && r.m === 1); ok('nota com dois itens vira uma despesa só (480)', r.tx.length === 1 && r.tx[0] === 480, JSON.stringify(r.tx));
  });
  await passo('vencido', async () => {
    await ev(() => App.stockOut(DB.all('products').find(p => p.nome === 'Cimento resinoso').id)); await sel('pacienteId', P0); await bt('Registrar saída');
    ok('automático pula o lote vencido', await ev(() => { const p = DB.all('products').find(p => p.nome === 'Cimento resinoso'); return p.lotes.find(l => l.lote === 'NOVO1').qtd === 3 && p.lotes.find(l => l.lote === 'CR090').qtd === 1; }));
    await ev(() => App.stockOut(DB.all('products').find(p => p.nome === 'Cimento resinoso').id)); await page.click(M + '.op-opt.venc'); await sel('pacienteId', P0); await bt('Registrar saída');
    ok('lote vencido abre bloqueio', (await page.textContent(M + 'h2')) === 'Lote vencido'); await bt('Registrar mesmo assim');
    ok('sem justificativa não grava', await ev(() => !DB.all('stockMoves').some(x => x.vencidoJustificativa) && DB.all('products').find(p => p.nome === 'Cimento resinoso').lotes.some(l => l.lote === 'CR090')));
    await f('just', 'Teste de bancada'); await bt('Registrar mesmo assim'); await page.waitForTimeout(150);
    ok('com justificativa grava no histórico', await ev(() => DB.all('stockMoves').filter(x => x.vencidoJustificativa === 'Teste de bancada' && x.lote === 'CR090').length === 1));
  });
  await passo('rastreio', async () => {
    await t.ir('estoque/rastreio'); await page.fill('#opLote', 'novo1'); await page.press('#opLote', 'Enter'); await page.waitForTimeout(200);
    ok('rastreio mostra o paciente do lote', (await page.textContent('#main')).includes(await ev(id => pacNome(id), P0)));
    const r = await ev(() => { const p = DB.all('products').find(p => p.nome.startsWith('Toxina')), a = DB.all('patients')[7].id; DB.put('facemaps', { id: 'fmT', pacienteId: a, data: todayISO(), produto: p.nome, lote: 'XX9', pontos: [] }); DB.put('stockMoves', { tipo: 'saida', produtoId: p.id, qtd: 1, lote: 'XX9', pacienteId: a, ref: 'fmT', data: todayISO() }); const b = DB.all('patients')[8].id; DB.put('records', { pacienteId: b, data: todayISO(), descricao: 'x', produtos: [{ produtoId: p.id, nome: p.nome, lote: 'xx9', qtd: 1 }] }); return Est.rastrear('XX 9').usos.map(u => [...u.fontes].join('+')); });
    ok('cruza estoque, mapa facial e prontuário sem repetir', r.length === 2 && r.includes('Estoque+Mapa facial') && r.includes('Prontuário'), JSON.stringify(r));
  });
  await passo('código', async () => {
    const g = await ev(() => Est.lerGS1(']d201078912345678951730033110AB12\x1d21SER')); ok('código GS1 separa produto, validade e lote', g.codigo === '7891234567895' && g.validade === '2030-03-31' && g.lote === 'AB12', JSON.stringify(g));
    await t.ir('estoque'); await page.fill('#opCod', '7891234567895'); await page.press('#opCod', 'Enter'); ok('leitor USB abre o produto', (await page.textContent(M + 'h2')) === 'Cimento resinoso');
    await fecha(); await page.click('button:has-text("Ler código")'); ok('sem câmera compatível há campo para o leitor', await page.isVisible(M + '[name=cod]'));
  });
  await passo('compras', async () => {
    await t.ir('estoque/compras'); await page.locator('#main .btn', { hasText: 'Pedir pelo WhatsApp' }).first().click(); const txt = await page.inputValue(M + '[name=msg]'); ok('pedido pronto para o fornecedor', /•/.test(txt) && /Papel grau/.test(txt), txt.slice(0, 90));
    await bt('Abrir WhatsApp'); ok('abre WhatsApp do fornecedor', (await ev(() => window.__opened?.at(-1) || '')).includes('wa.me/5591900000002')); await fecha(); await page.click('button:has-text("Imprimir")'); await page.waitForTimeout(200); ok('lista impressa', (await page.textContent('#print-area')).includes('Lista de compras'.toString()) && await ev(() => window.__printed > 0));
  });
  await passo('inventário', async () => {
    await t.ir('estoque/inventario'); const i = page.locator('[aria-label="Contagem de Bioestimulador (frasco)"]').first(); const de = +(await i.getAttribute('data-s')); await i.fill(String(de - 1)); await page.click('button:has-text("Finalizar")'); await bt('Ajustar'); ok('exige motivo', await page.isVisible(M + '[name=motivo]')); await sel('motivo', 'Perda ou quebra'); await bt('Ajustar');
    ok('inventário ajusta saldo e guarda motivo', await ev(de => { const p = DB.all('products').find(p => p.nome.startsWith('Bioest')); return Stock.saldo(p) === de - 1 && DB.all('stockMoves').some(x => x.inventarioId && x.qtd === 1 && /Perda ou quebra/.test(x.motivo)); }, de));
  });
  await passo('ficha técnica', async () => {
    await ev(() => { Object.assign(S(), { custoHora: 120, procTaxa: 10, procMargem: 40 }); saveS(); }); await t.ir('procedimentos'); await page.fill('#main .op-find input', 'profilaxia'); await page.click('.op-row:visible:has-text("Profilaxia")'); await page.click('#opMatAdd');
    const L = await ev(() => DB.all('products').find(p => p.nome.startsWith('Luvas')).id); await page.selectOption('#opMats select', L); await page.fill('#opMats input', '0.5'); await f('custoOutros', 10); await f('preco', 200); await f('duracao', 60);
    // 20 luvas + 10 outros + 120 cadeira = 150 → 150 / (1 - 0,10 - 0,40) = 300
    const c = await page.textContent('#opCalc'); ok('custo real 170, preço mínimo 300', /170,00/.test(c) && /300,00/.test(c), c); await bt('Salvar'); ok('ficha gravada em materiais', await ev(L => { const p = DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')); return p.materiais[0].produtoId === L && p.materiais[0].qtd === .5 && p.custo === 30; }, L));
    await ev(L => { DB.put('products', { ...DB.get('products', L), custo: 60 }); Prc.custoMudou(L); }, L); ok('custo acompanha o preço do material', await ev(() => DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).custo === 40));
    await t.ir('procedimentos'); await page.click('button:has-text("Reajustar preços")'); await f('pct', 10); ok('prévia não grava', await ev(() => DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).preco === 200)); await bt('Aplicar'); await bt('Aplicar reajuste'); await page.waitForTimeout(150); ok('reajuste de 10% aplicado', await ev(() => DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).preco === 220));
    await fecha(); await page.click('button:has-text("Reajustar preços")'); await page.click('#opDesf'); await bt('Desfazer'); await page.waitForTimeout(150); ok('reajuste desfeito', await ev(() => DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).preco === 200)); await fecha();
    await page.locator('.op-row', { hasText: 'Profilaxia' }).locator('button', { hasText: 'Desativar' }).click(); ok('desativa com um toque', await ev(() => DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).ativo === false)); await ev(() => Prc.liga(DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).id));
  });
  await passo('saída por ficha', async () => {
    const id = await ev(() => DB.all('procedures').find(p => p.nome.startsWith('Profilaxia')).id), a = await ev(() => Stock.saldo(DB.all('products').find(p => p.nome.startsWith('Luvas')))); await ev(([p, i]) => App.stockOutKit(p, i), [P0, id]); await bt('Registrar saída'); ok('ficha técnica baixa o estoque no paciente', await ev(([a, P0]) => Stock.saldo(DB.all('products').find(p => p.nome.startsWith('Luvas'))) === a - .5 && DB.all('stockMoves').some(x => x.pacienteId === P0 && x.procedimentoId), [a, P0]));
  });
  let lab;
  await passo('laboratório', async () => {
    await t.ir('laboratorio'); await page.click('#main button:has-text("Pedido")'); await sel('pacienteId', P0); for (const [k, v] of [['dentes', '15'], ['cor', 'A1'], ['laboratorio', 'Lab Novo'], ['custo', 300]]) await f(k, v); await page.check(M + '[name=_desp]'); await bt('Salvar');
    lab = await ev(() => DB.all('labs').find(l => l.dentes === '15')?.id); ok('pedido e laboratório cadastrados', lab && await ev(id => DB.get('suppliers', DB.get('labs', id).laboratorioId)?.tipo === 'Laboratório', lab));
    const av = async (campos, b = 'Registrar') => { await ev(id => App.labAvanca(id), lab); for (const [k, v] of campos) await f(k, v); await bt(b); };
    await av([['data', await dia(-10)], ['previsao', await dia(-2)]]); ok('mensagem do envio não leva o nome completo', !(await page.inputValue(M + '[name=msg]')).includes(await ev(id => pacNome(id), P0))); await fecha();
    await t.ir('laboratorio'); ok('atrasado em destaque', await page.locator('.op-card.late', { hasText: '15' }).count() === 1); await av([]); ok('recebido', await ev(id => Lab.et(DB.get('labs', id)) === 'recebido', lab));
    await ev(id => App.labAvanca(id), lab); await bt('Devolver'); await f('motivo', 'Cor acima do pedido'); await sel('tipo', 'Refação'); await page.uncheck(M + '[name=_wa]'); await bt('Registrar devolução'); ok('refação guarda o histórico e volta ao laboratório', await ev(id => { const l = DB.get('labs', id); return Lab.et(l) === 'lab' && l.refacoes.length === 1 && !!l.refacoes[0].recebido; }, lab));
    await ev(id => App.editLab(id), lab); await f('custo', 350); await bt('Salvar'); await ev(id => App.editLab(id), lab); await bt('Salvar'); ok('despesa única, valor acompanha o custo', await ev(id => { const x = DB.all('transactions').filter(x => x.labId === id); return x.length === 1 && x[0].valor === 350; }, lab));
    await ev(id => Lab.ficha(id), lab); ok('ficha impressa', (await page.textContent('#print-area')).includes('Ordem de serviço'));
  });
  await passo('esterilização', async () => {
    await t.ir('esterilizacao'); ok('avisa teste biológico fora do intervalo', (await page.textContent('#main')).includes('teste biológico sem registro há 9 dias')); await page.click('button:has-text("Novo ciclo")'); await page.click(M + '[data-add="Kit clínico"]'); await page.click(M + '[data-add="Kit clínico"]'); await f('temperatura', 121); await f('tempo', 20); await f('responsavel', 'Bia'); await bt('Salvar ciclo');
    const c = await ev(() => { const c = Ester.achar('C00007'); return c && { id: c.id, q: c.itens[0].qtd, v: c.validade, st: Ester.st(c), tm: c.temperatura }; }); ok('ciclo 7 com 2 pacotes, aguardando químico', c && c.q === 2 && c.st === 'pendente' && c.tm === 121 && c.v === await dia(30), JSON.stringify(c));
    const usar = async () => { await ev(() => App.esterUsar()); await sel('pacienteId', P0); await page.fill('#opPk', 'C00007'); await page.press('#opPk', 'Enter'); await bt('Registrar uso'); };
    await usar(); ok('pacote sem indicador pede justificativa', (await page.textContent(M + 'h2')) === 'Embalagem com pendência'); await fecha(); ok('sem justificativa não registra', await ev(id => !(DB.get('sterilizations', id).pacientes || []).length, c.id));
    await ev(id => App.esterResultado(id), c.id); await page.click(M + '.op-res label.bom:has([name=quimico])'); await page.click(M + '.op-res label.bom:has([name=biologico])'); await bt('Salvar resultado'); ok('resultado libera o ciclo e zera o aviso', await ev(id => Ester.st(DB.get('sterilizations', id)) === 'liberado' && !Ester.alertas().bio.length, c.id));
    await usar(); ok('etiqueta lida liga o ciclo ao paciente', await ev(([id, p]) => { const x = DB.get('sterilizations', id); return x.pacientes?.length === 1 && x.pacientes[0].pacienteId === p && Ester.resta(x, x.itens[0]) === 1; }, [c.id, P0]));
    await ev(id => Ester.etiquetas(id), c.id); await bt('Imprimir'); await page.waitForTimeout(150); ok('duas etiquetas com código de barras', await page.locator('#print-area .op-etq svg').count() === 2); await fecha();
    await ev(id => App.esterResultado(id), c.id); await page.click(M + '.op-res label.ruim:has([name=biologico])'); await bt('Salvar resultado'); await page.waitForTimeout(200); ok('reprovação lista os pacientes', (await page.textContent(M + '.modal-b')).includes(await ev(id => pacNome(id), P0))); await fecha();
    ok('ciclo reprovado sai dos pacotes', await ev(id => !Ester.pacotes().some(x => x.c.id === id) && DB.get('sterilizations', id).resultados.length === 2, c.id));
    await ev(id => App.editCiclo(id), c.id); await page.locator(M + '.modal-f .left button').click(); ok('ciclo com paciente não pode ser excluído', await ev(id => !!DB.get('sterilizations', id), c.id)); await fecha();
    await ev(() => App.editManut(Ester.equips()[0].id)); await f('descricao', 'Revisão'); await f('proxima', await dia(180)); await bt('Salvar'); ok('manutenção reagenda a próxima', await ev(() => !Ester.alertas().manut.length));
    await t.ir('esterilizacao/livro'); await page.fill('[name=de]', await dia(-60)); await page.dispatchEvent('[name=de]', 'change'); await page.waitForTimeout(150); await page.click('button:has-text("Imprimir livro")'); ok('livro impresso com os 7 ciclos', await page.locator('#print-area .op-livro').first().locator('tbody tr').count() === 7);
  });
  await passo('paciente', async () => { await t.ir(`paciente/${P0}/rastreio`); const x = await page.textContent('#main'); ok('aba Materiais reúne prótese, lote e pacote', x.includes('NOVO1') && x.includes('Refação') === false && x.includes('Lab Novo') && x.includes('Kit clínico')); });
  // regressão: dados antigos, sem nenhum campo novo
  await passo('dados antigos', async () => { await ev(() => { DB.put('products', { id: 'velho', nome: 'Produto <b>antigo</b>', categoria: 'Outros' }); DB.put('procedures', { id: 'pvelho', nome: 'Procedimento antigo', categoria: 'Outros', preco: 100, custo: 25 }); DB.put('sterilizations', { id: 'cv', data: todayISO(), numero: 1 }); DB.put('labs', { id: 'lv', pacienteId: 'inexistente', tipo: 'Coroa' }); }); for (const r of ['estoque', 'estoque/compras', 'estoque/inventario', 'estoque/rastreio', 'estoque/fornecedores', 'procedimentos', 'laboratorio', 'esterilizacao', 'esterilizacao/pacotes', 'esterilizacao/equipamentos', 'esterilizacao/livro']) { await t.ir(r); const v = await t.vazamentos(); if (v.length) ok('sem vazar em ' + r, false, v.join()); } ok('registro antigo mantém o custo digitado', await ev(() => Prc.conta(proc('pvelho')).outros === 25)); await ev(() => { App.editProduct('velho'); App.editProc('pvelho'); App.editLab('lv'); App.editCiclo('cv'); }); });
  const er = t.erros.filter(e => !/reading 'waiting'/.test(e)); // serviço de atualização é bloqueado no harness
  ok('sem erros no console', !er.length, er.join(' | ')); console.log(ruim ? `${ruim} de ${n} falharam` : `TUDO OK (${n})`); await t.fechar(); process.exit(ruim ? 1 : 0);
})();
