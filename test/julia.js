// Relacionamento e Relatórios: contas em dados conhecidos + cliques de verdade. uso: node test/julia.js [build] [pasta de capturas]
const { abrir } = require('./harness'); const dir = process.argv[2] || '.', shots = process.argv[3]; let ruim = 0;
const ok = (n, a, b = true) => { const c = JSON.stringify(a) === JSON.stringify(b); if (!c) ruim++; console.log(c ? '✓' : '✗', n, c ? '' : `→ ${JSON.stringify(a)} (esperado ${JSON.stringify(b)})`); };
(async () => {
  /* ---------- 1. contas: março/2025 (segundas 8h–12h e 13h–18h) ---------- */
  let t = await abrir({ dir, demo: false }), p = t.page;
  const r = await p.evaluate(() => {
    ['patients', 'appointments', 'transactions', 'budgets', 'surveys', 'leads', 'procedures'].forEach(c => [...DB.all(c)].forEach(x => DB.del(c, x.id)));
    Object.assign(S().agenda, { inicio: '08:00', fim: '18:00', dias: [1], slot: 30 }); S().agendaPausas = [{ nome: 'Almoço', inicio: '12:00', fim: '13:00', dias: [1] }]; S().metaMensal = 2000;
    const P = (id, x) => DB.put('patients', { id, nome: id, ativo: true, criadoEm: '2024-01-01', ...x }), A = (d, hora, dur, pid, st, valor, procs, x) => DB.put('appointments', { data: d, hora, duracao: dur, pacienteId: pid, status: st, valor, procedimentos: procs, ...x }), T = (tipo, valor, venc, pago, x) => DB.put('transactions', { tipo, valor, vencimento: venc, pagoEm: pago, descricao: 'x', categoria: 'c', forma: 'Pix', ...x });
    P('a', { criadoEm: '2025-03-02', origem: 'Google' }); P('b', { origem: 'Instagram' }); P('c', {});
    DB.put('procedures', { id: 'x', nome: 'X', preco: 300, custo: 50, duracao: 60, categoria: 'Odontologia' }); DB.put('procedures', { id: 'y', nome: 'Y', preco: 100, custo: 10, duracao: 30, categoria: 'Odontologia' });
    A('2025-03-03', '08:00', 60, 'a', 'Atendido', 200, ['x', 'y']);           // 150 + 50
    A('2025-03-03', '08:30', 60, 'b', 'Atendido', 0, ['y']);                  // sobreposto: união 8h–9h30; tabela 100
    A('2025-03-10', '11:30', 60, 'c', 'Faltou', 90, ['y']); A('2025-03-10', '15:00', 60, 'c', 'Cancelado', 90, ['y']);
    A('2025-03-17', '08:00', 240, '', 'Agendado', 0, [], { bloqueio: true }); // tira 4h
    A('2024-06-10', '08:00', 60, 'b', 'Atendido', 0, []); A('2024-06-10', '09:00', 60, 'c', 'Atendido', 0, []);
    T('receita', 1000, '2025-03-05', '2025-03-05', { pacienteId: 'a' }); T('receita', 500, '2025-02-10', '2025-03-31'); T('receita', 250, '2025-03-20', null); T('receita', 999, '2025-04-01', null); T('despesa', 600, '2025-03-10', '2025-03-10'); T('receita', 750, '2025-02-28', '2025-02-28');
    const B = (st, v) => DB.put('budgets', { pacienteId: 'a', data: '2025-03-10', status: st, itens: [{ procId: 'x', nome: 'X', qtd: 1, valor: v }], desconto: 0 }); B('Aprovado', 100); B('Em aberto', 100); B('Recusado', 100); B('Concluído', 100);
    [10, 9, 7, 3].forEach(nota => DB.put('surveys', { nota, data: '2025-03-15', pacienteId: 'a' }));
    const r = Rel.calc('2025-03-01', '2025-03-31'), q = k => r.procs.find(z => z.id === k);
    return { r, x: q('x'), y: q('y'), ant: [Rel.anterior('2025-03-01', '2025-03-31'), Rel.anterior('2025-03-01', '2025-03-15'), Rel.anterior('2025-03-10', '2025-03-19'), Rel.anterior('2025-01-01', '2025-12-31')], antRec: Rel.calc('2025-02-01', '2025-02-28').recebido, meta: Rel.metas('2025-03-31').l[0].pct };
  });
  const R = r.r; ok('recebido', R.recebido, 1500); ok('a receber', R.aReceber, 250); ok('faturamento', R.faturamento, 1750); ok('despesas e resultado', [R.despesas, R.resultado], [600, 900]); ok('ticket médio', R.ticket, 750); ok('recebido anterior', r.antRec, 750);
  ok('faltas 1 de 3', Math.round(R.pctFaltas), 33); ok('cancelamentos 1 de 4', R.pctCancel, 25); ok('ocupação: 90 min de 5×540−240', [R.ocup.usado, R.ocup.disp, R.ocup.dias], [90, 2460, 5]);
  ok('novos e recorrentes', [R.novos, R.recorrentes, R.cadastros], [1, 1, 1]); ok('retenção 1 de 2', [R.retBase, R.retVolta, R.retencao], [2, 1, 50]); ok('orçamentos 2 de 4', R.conversao, 50); ok('NPS', R.nps.nps, 25);
  ok('procedimento X', [r.x.n, r.x.valor, r.x.lucro, r.x.hora], [1, 150, 100, 100]); ok('procedimento Y', [r.y.n, r.y.valor, r.y.lucro, r.y.hora], [2, 150, 130, 130]); ok('meta', r.meta, 75);
  ok('períodos anteriores', r.ant, [['2025-02-01', '2025-02-28'], ['2025-02-01', '2025-02-15'], ['2025-02-28', '2025-03-09'], ['2024-01-01', '2024-12-31']]); ok('sem erros', t.erros, []); await t.fechar();

  /* ---------- 2. cliques ---------- */
  for (const vp of ['ipad', 'iphone']) {
    t = await abrir({ dir, viewport: vp }); p = t.page; const foto = async n => { if (shots) { await p.waitForTimeout(300); await p.screenshot({ path: `${shots}/${vp}-j-${n}.png`, fullPage: vp === 'ipad' && !/^m-/.test(n) }); } const v = await t.vazamentos(); ok(`${vp} ${n} cabe na tela`, v, []); };
    const ev = f => p.evaluate(f);
    await t.ir('crm/hoje/confirmar'); await foto('hoje');
    // sequência: abre um por vez, só registra depois de confirmado, não repete
    const antes = await ev(() => { const k = CRM_FILAS.map(f => f.k).find(k => !['leads', 'confirmar'].includes(k) && CRM.separa(k, CRM.indice()).falar.length > 1), l = CRM.separa(k, CRM.indice()).falar; return { k, n: l.length, ids: l.map(i => i.p.id) }; });
    await t.ir('crm/hoje/' + antes.k); await p.click('text=Enviar em sequência'); await p.fill('[data-txt]', 'Texto meu'); await p.click('[data-a=abrir]');
    ok(`${vp} abriu o WhatsApp com o texto`, await ev(() => decodeURIComponent(__opened.at(-1)).endsWith('text=Texto meu') && __opened.length === 1)); ok(`${vp} ainda não registrou`, await p.evaluate(id => (pac(id).contatos || []).length, antes.ids[0]), 0); await foto('m-envio');
    await p.click('[data-a=enviei]'); const c = await p.evaluate(id => pac(id).contatos[0], antes.ids[0]); ok(`${vp} registrou quem e quando`, [c.tipo, c.canal, !!c.por, !!c.em], [antes.k, 'whatsapp', true, true]);
    ok(`${vp} saiu da fila`, await p.evaluate(k => CRM.separa(k, CRM.indice()).falar.length, antes.k), antes.n - 1);
    ok(`${vp} respeita quem não autorizou`, await ev(() => { const q = DB.all('patients').find(x => x.waOk === 'N'); return !CRM.tudo().some(i => i.p.id === q.id) && !CRM_FILAS.some(f => CRM.separa(f.k, CRM.indice()).falar.some(i => i.p.id === q.id)); }));
    // captação sem duplicar
    await t.ir('crm/captacao'); await foto('captacao'); const nP = await ev(() => { const d = DB.all('patients')[3]; DB.put('leads', { id: 'dup', nome: 'Outra grafia', celular: '+55 ' + d.celular, etapa: 'novo', origem: 'Google', criadoEm: todayISO() }); window._d = d.id; return DB.all('patients').length; });
    await ev(() => { CRM.mover('dup', 'fechou'); }); await p.click('text=Sim, usar este'); await p.waitForTimeout(150); ok(`${vp} converteu sem duplicar`, await ev(() => [DB.all('patients').length, DB.get('leads', 'dup').pacienteId === window._d, DB.get('leads', 'dup').etapa]), [nP, true, 'fechou']);
    await ev(() => { App.crmPerdeu(DB.all('leads').find(l => l.etapa === 'novo').id); }); await p.selectOption('[name=motivo]', 'Preço'); await p.click('.modal-f .btn.primary'); ok(`${vp} perda com motivo`, await ev(() => DB.all('leads').filter(l => l.etapa === 'perdeu' && l.motivoPerda === 'Preço').length), 2);
    await t.ir('crm/indicacoes'); await foto('indicacoes');
    // pesquisa
    await ev(() => App.crmPesquisa(DB.all('patients')[4].id)); await p.click('[data-n="4"]'); await p.fill('.crm-kiosk textarea', 'Demorou'); await foto('m-pesquisa'); await p.click('.crm-k-ok'); await p.click('[data-sair]'); ok(`${vp} toque simples não sai da pesquisa`, await p.locator('.crm-kiosk').count(), 1);
    await p.locator('[data-sair]').click({ delay: 1200 }).catch(() => {}); await p.waitForTimeout(100); ok(`${vp} segurar sai`, await p.locator('.crm-kiosk').count(), 0);
    ok(`${vp} nota baixa virou tarefa`, await ev(() => { const s = DB.all('surveys').find(x => x.comentario === 'Demorou'), k = DB.get('tasks', s.tarefaId); return [s.nota, k.pacienteId === s.pacienteId, Tarefas.abertas().some(x => x.id === k.id)]; }), [4, true, true]);
    await t.ir('crm/satisfacao'); await foto('satisfacao');
    // relatórios
    await ev(() => { S().metaMensal = 20000; }); await t.ir('relatorios'); await foto('rel'); await p.click('.rel-k >> nth=5'); ok(`${vp} explica o cálculo`, await p.locator('.modal:has-text("Como é calculado")').count(), 1); await ev(() => UI.close());
    await p.click('text=Mês passado'); await p.locator('.rel-alvo').nth(8).click(); ok(`${vp} toque mostra o valor`, /entrou R\$/.test((await p.locator('[data-ler]').nth(1).innerText()).replace(/\s/g, ' ')));
    ok(`${vp} csv`, await ev(() => Pages.relatorios.linhasCSV().filter(l => l[0] === 'Faturamento').length), 1);
    if (vp === 'ipad') { await p.click('text=Imprimir'); await p.waitForTimeout(300); const pdf = await p.pdf({ format: 'A4', preferCSSPageSize: true, path: shots ? `${shots}/relatorio.pdf` : undefined }); ok('impressão em 1 página', (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, 1); }
    ok(`${vp} sem erros`, t.erros, []); await t.fechar();
  }
  t = await abrir({ dir, tema: 'dark' }); await t.ir('relatorios'); if (shots) await t.page.screenshot({ path: `${shots}/escuro-rel.png`, fullPage: true }); ok('escuro sem erros', t.erros, []); await t.fechar();
  console.log(ruim ? ruim + ' FALHA(S)' : 'TUDO OK'); process.exit(ruim ? 1 : 0);
})().catch(e => { console.error('PAROU:', e.message.slice(0, 900)); process.exit(1); });
