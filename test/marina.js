// Prontuário e documentos. uso: node test/marina.js [pastaDaBuild] [pastaDeSaida para PDF e telas]
const { abrir } = require('./harness'); const fs = require('fs');
const dir = process.argv[2] || '.', out = process.argv[3]; if (out) fs.mkdirSync(out, { recursive: true });
let ruim = 0; const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if (!c) ruim++; };
(async () => {
  const t = await abrir({ dir, viewport: 'ipad' }), { page } = t, topo = '#modals .overlay:last-child ';
  const foto = n => out ? page.screenshot({ path: `${out}/${n}.png` }) : 0, botao = n => page.locator(topo + '.modal-f button', { hasText: n }).first().click();
  const assina = async () => { const b = await page.locator(topo + 'canvas').boundingBox(); await page.mouse.move(b.x + 60, b.y + 90); await page.mouse.down(); for (let i = 1; i < 14; i++) await page.mouse.move(b.x + 60 + i * 24, b.y + 90 + (i % 2 ? 35 : -30)); await page.mouse.up(); await botao('Confirmar'); await page.waitForTimeout(150); };
  const pdf = async n => { await page.waitForTimeout(400); ok(await page.evaluate(() => $('#print-area').textContent.length > 200), 'impressão montada: ' + n); if (out) await page.pdf({ path: `${out}/${n}.pdf`, format: 'A4', preferCSSPageSize: true }); };
  const pid = await page.evaluate(() => DB.all('patients').find(p => p.nome.startsWith('Mariana')).id);

  // evolução com modelo, campos, dentes, intercorrência
  await t.ir(`paciente/${pid}/evolucao`); await foto('evolucao'); const antes = await page.evaluate(p => DB.all('records').filter(r => r.pacienteId === p).length, pid);
  await page.locator('#main button', { hasText: 'Nova evolução' }).click(); await page.fill(topo + '[data-fp]', 'extracao simples');
  const marcados = page.locator(topo + '[name="procedimentos[]"]:checked'); while (await marcados.count()) await marcados.first().evaluate(e => e.click());
  await page.locator(topo + '.chk:visible', { hasText: 'Extração simples' }).click(); await page.click(topo + '[data-abre-reg]'); await page.click(topo + '[data-reg="18"]');
  await page.click(topo + '[data-mod="ev_exo"]'); ok(await page.inputValue(topo + '[data-campo="Dente"]') === '18', 'dente escolhido preenche o modelo'); await foto('modelo');
  await page.locator(topo + '.chip', { hasText: 'sem retalho' }).click(); await page.locator(topo + '.chip', { hasText: 'por inteiro' }).click(); await page.fill(topo + '[data-campo="Sutura e fio"]', 'dois pontos simples, seda'); await page.click(topo + '[data-inserir]');
  await page.locator(topo + '.chip', { hasText: 'Não houve' }).click(); await page.fill(topo + '[name=anestesia]', 'Registro de teste'); await botao('Salvar e assinar'); await page.waitForTimeout(200); await foto('assinar');
  await page.click(topo + '[data-sig=pac]'); await assina(); await page.click(topo + '[data-prof]'); if (await page.locator(topo + 'canvas').count()) await assina(); await page.waitForTimeout(150); await botao('Trancar'); await page.waitForTimeout(300);
  const r = await page.evaluate(p => DB.all('records').filter(r => r.pacienteId === p).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''))[0], pid);
  ok(r.trancado && r.assinatura && r.assinaturaProf && r.codigo && r.regiao === '18' && /Sem intercorr/.test(r.intercorrencias) && /por inteiro/.test(r.descricao) && !/\[\[/.test(r.descricao), 'evolução gravada, assinada e trancada');
  ok(await page.evaluate(p => DB.all('records').filter(r => r.pacienteId === p).length, pid) === antes + 1, 'um único registro criado');
  await page.evaluate(([p, id]) => App.editRecord(p, id), [pid, r.id]); await page.waitForTimeout(200); ok(!(await page.locator(topo + '[name=descricao]').count()), 'registro trancado não abre para edição'); ok(/Conteúdo confere/.test(await page.textContent(topo)), 'código confere'); await foto('trancada');
  await botao('Adendo'); await page.fill(topo + '[name=texto]', 'Adendo de teste xyz'); await botao('Registrar adendo'); await page.waitForTimeout(200);
  const r2 = await page.evaluate(id => DB.get('records', id), r.id); ok(r2.descricao === r.descricao && r2.codigo === r.codigo && r2.adendos.length === 1 && r2.adendos[0].em, 'adendo entra e o original não muda');
  await page.fill('.mr-busca input', 'xyz'); await page.waitForTimeout(400); ok(await page.locator('#mrLista .mr-ev').count() === 1, 'busca encontra texto do adendo'); await page.fill('.mr-busca input', '');
  // edição antes de assinar gera histórico
  const r3 = await page.evaluate(p => DB.put('records', { pacienteId: p, data: todayISO(), procedimentos: [], descricao: 'primeiro texto', produtos: [] }).id, pid);
  await page.evaluate(([p, id]) => App.editRecord(p, id), [pid, r3]); await page.fill(topo + '[name=descricao]', 'segundo texto'); await botao('Salvar'); await page.waitForTimeout(150);
  const h = await page.evaluate(id => DB.get('records', id).historico, r3); ok(h?.[0]?.campos.some(c => c.de === 'primeiro texto' && c.para === 'segundo texto'), 'histórico guarda o texto anterior');
  // registro antigo, com assinatura e sem os campos novos
  ok(await page.evaluate(p => Pront.trancado({ pacienteId: p, assinatura: 'x' }) && !!Pront.evolHTML({ pacienteId: p, data: '2024-01-02', descricao: 'a', assinatura: 'x' }), pid), 'registro antigo assinado continua legível');

  // documentos: termo com pendência, campos e assinatura
  await t.ir(`paciente/${pid}/documentos`); ok(/Aguardando assinatura/.test(await page.textContent('#main')), 'pendências visíveis'); await foto('documentos');
  await page.locator('#main button', { hasText: 'Novo documento' }).click(); await page.waitForTimeout(150); await foto('biblioteca'); await page.fill(topo + '[data-q]', 'imagem'); await page.locator(topo + '[data-t=imagem]:visible').first().click(); await page.waitForTimeout(200);
  await botao('Assinar'); ok(/Marque a escolha/.test(await page.textContent('#toasts')), 'não assina autorização sem escolha marcada');
  for (const c of await page.locator(topo + '.mr-ops').all()) await c.locator('.chip').nth(1).click(); await foto('editor'); await botao('Assinar'); await page.waitForTimeout(300); await foto('assinaturas'); await page.click(topo + '[data-ass=paciente]'); await assina(); await page.waitForTimeout(300);
  const d = await page.evaluate(p => DB.all('documents').filter(d => d.pacienteId === p && d.tplId === 'imagem').sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''))[0], pid);
  ok(d.assinatura && d.assinadoEm && d.codigo && /\( X \) NÃO AUTORIZO/.test(d.texto), 'documento assinado e congelado com a escolha'); ok(await page.evaluate(p => pac(p).usoImagem === false, pid), 'escolha aparece na ficha');
  await page.evaluate(id => { UI.close(); Docs.edit(id); }, d.id); ok(!(await page.locator(topo + '[data-campo]').count()), 'documento assinado não abre para edição');
  // receita estruturada + duas vias
  await page.evaluate(p => { $$('#modals .overlay').forEach(o => o.remove()); Docs.edit(null, p, 'receita'); }, pid); await page.fill(topo + '[data-rx="0.nome"]', 'Medicamento de teste'); await page.fill(topo + '[data-rx="0.conc"]', 'concentração X'); await page.fill(topo + '[data-rx="0.pos"]', 'Posologia escrita pela profissional'); await page.selectOption(topo + '[data-rx="0.via"]', 'Oral');
  await page.click(topo + '[data-rx-add]'); ok(await page.inputValue(topo + '[data-rx="0.nome"]') === 'Medicamento de teste', 'novo item não apaga o anterior'); await foto('receita');
  await page.locator(topo + 'summary').last().click(); await page.check(topo + '[name=duasVias]'); await botao('Imprimir'); await page.waitForTimeout(400); if (await page.locator('#modals').getByText('sem o endereço do consultório').count()) await botao('Imprimir assim mesmo'); await pdf('receita'); ok(await page.locator('#print-area .mr-via').count() === 2, 'duas vias');
  const rx = await page.evaluate(p => DB.all('documents').find(d => d.pacienteId === p && d.tplId === 'receita'), pid); ok(rx.itens.length === 1 && /USO ORAL/.test(rx.texto), 'receita gravada em itens');
  // impressões
  for (const [n, id] of Object.entries(await page.evaluate(() => Object.fromEntries(['tcle_toxina', 'contrato', 'imagem', 'lgpd'].map(k => [k, DB.all('documents').find(d => d.tplId === k).id]))))) { await page.evaluate(id => Docs.print(id), id); await pdf(n); }
  await page.evaluate(p => { $$('#modals .overlay').forEach(o => o.remove()); App.printFicha(p); }, pid); await botao('Imprimir'); await pdf('prontuario');
  // todos os modelos: sem sobra de marcação, com paciente adulto e menor
  const sobras = await page.evaluate(() => { const ps = [DB.all('patients').find(p => !Docs.menor(p)), DB.all('patients').find(Docs.menor)]; return S().docs.filter(x => ps.some(p => /\[\[|\{\{|undefined|null/.test(Docs.compor({ pacienteId: p.id, data: todayISO(), base: x.texto, campos: {}, tipo: x.tipo })))).map(x => x.id); }); ok(!sobras.length, 'modelos sem marcação sobrando ' + sobras);
  ok(await page.evaluate(() => { const p = DB.all('patients').find(Docs.menor); return /responsável legal por/.test(Docs.compor({ pacienteId: p.id, data: todayISO(), base: Docs.modelo('tcle_endo').texto })); }), 'menor de idade: termo em nome do responsável');
  // mescla de modelos para quem já usa: personalizado fica, apagado não volta, novos chegam, roda uma vez só
  const mz = await page.evaluate(() => { const s = { docs: [{ id: 'tcle_toxina', tipo: 'Termo de consentimento', titulo: 'Meu', texto: 'texto da doutora' }, { id: 'meu1', titulo: 'Só meu', tipo: 'Outro', texto: 'abc' }] }, b = clone(s); docMesclarModelos(s); docMesclarModelos(b); const l = s.docs.length; const deNovo = docMesclarModelos(s); return { mantem: s.docs.find(x => x.id === 'tcle_toxina').texto === 'texto da doutora', meu: s.docs.some(x => x.id === 'meu1'), apagado: !s.docs.some(x => x.id === 'pos_toxina'), novo: s.docs.some(x => x.id === 'tcle_bio'), uma: !deNovo && s.docs.length === l, igual: JSON.stringify(s) === JSON.stringify(b), unicos: new Set(s.docs.map(x => x.id)).size === l }; }); ok(Object.values(mz).every(Boolean), 'mescla de modelos ' + JSON.stringify(mz));
  ok(await page.evaluate(() => { const s = S(); delete s.docsVersao; s.docs = [{ id: 'pos_preench', tipo: 'Orientações', titulo: 'Minhas orientações', texto: 'texto dela' }]; saveS(); ensureSettings(); const n = S().docs.length; ensureSettings(); return n > 25 && S().docs.length === n && S().docsVersao === DOC_VERSAO && S().docs.find(x => x.id === 'pos_preench').texto === 'texto dela'; }), 'atualização de quem já usa o app chega pela abertura normal');
  ok(!t.erros.length, 'sem erros no console ' + t.erros.slice(0, 3).join(' | ')); await t.fechar();
  // iPhone: sem rolagem lateral
  const i = await abrir({ dir, viewport: 'iphone' }); const ip = await i.page.evaluate(() => DB.all('patients').find(p => p.nome.startsWith('Mariana')).id);
  for (const [n, f] of [['evolucao', `location.hash='#/paciente/${ip}/evolucao'`], ['nova', `App.editRecord('${ip}')`], ['receita', `UI.close();Docs.edit(null,'${ip}','receita')`], ['termo', `UI.close();Docs.edit(null,'${ip}','tcle_toxina')`], ['documentos', `UI.close();location.hash='#/paciente/${ip}/documentos'`]]) { await i.page.evaluate(f => { (0, eval)(f); }, f); await i.page.waitForTimeout(300); const v = await i.vazamentos(); ok(!v.length, `iPhone ${n} sem vazar ${v}`); if (out) await i.page.screenshot({ path: `${out}/iphone-${n}.png` }); }
  await i.fechar(); console.log(ruim ? ruim + ' FALHA(S)' : 'TUDO OK'); process.exit(ruim ? 1 : 0);
})().catch(e => { console.error('✗ parou:', e.message.slice(0, 900), e.stack.split('\n').filter(l => /marina\.js/.test(l))[0]); process.exit(1); });
