// Versão de teste (teste/montar.py): abre sozinha com pacientes inventados, guarda, não fala com a nuvem anterior, só aceita conta de teste.
// uso: node test/versao-teste.js <pastaDaBuildDeTeste> [pastaFotos]
const { abrir, criarNuvem } = require('./harness'); const [, , dir, fotos] = process.argv; let ruins = 0;
const ok = (c, m, x) => { if (!c) ruins++; console.log(c ? '  ✓' : '  ✗', m, c || x === undefined ? '' : JSON.stringify(x)); };
const fecha = p => p.evaluate(() => $$('#modals .overlay').forEach(o => UI.close(o)));
(async () => {
  for (const viewport of ['iphone', 'ipad', 'desktop']) {
    const nuvem = criarNuvem('firebase'), t = await abrir({ dir, nuvem, viewport, login: false, sw: 'allow', demo: false }), p = t.page, n = () => p.evaluate(() => DB.all('patients').length);
    await p.waitForFunction(() => typeof DB !== 'undefined' && DB.cache.patients && DB.all('patients').length > 3 && $('#modals .modal')); ok(true, viewport + ': abre com pacientes inventados, sem senha');
    if (fotos) await p.screenshot({ path: `${fotos}/${viewport}-aviso.png` });
    await p.click('#modals .modal .btn.primary'); await p.waitForTimeout(400); await p.evaluate(() => { DB.put('patients', { id: 'zz', nome: 'Fica Guardada', ativo: true, tags: [], endereco: {} }); }); await p.waitForTimeout(500);
    if (fotos) await p.screenshot({ path: `${fotos}/${viewport}.png` });
    const q = await n(); await p.reload(); await p.waitForFunction(() => typeof DB !== 'undefined' && DB.cache.patients && DB.get('patients', 'zz')); await p.waitForTimeout(700);
    ok(await n() === q && !await p.evaluate(() => !!$('.gate') || !!$('#modals .modal')), 'fechou e abriu: continua tudo, sem repetir', [q, await n()]);
    ok(nuvem.pedidos.length === 0, 'não falou com nenhuma nuvem', nuvem.pedidos); ok(!(await t.vazamentos()).length, 'nada passa da tela'); ok(!t.erros.length, 'sem erros', t.erros); await t.fechar();
  }
  // com conta: dois aparelhos veem a mesma coisa
  const nuvem = criarNuvem('firebase'), ab = [];
  for (const viewport of ['ipad', 'iphone']) {
    const t = await abrir({ dir, nuvem, viewport, login: false, demo: false }), p = t.page; ab.push(t);
    await p.waitForFunction(() => typeof DB !== 'undefined' && DB.cache.patients && DB.all('patients').length > 3); await p.evaluate(() => { Teste.recomeca(true); }); await p.waitForSelector('.gate [name=email]');
    if (!ab[1]) {
      await p.fill('.gate [name=email]', 'outra@pessoa.com'); await p.fill('.gate [name=senha]', nuvem.senha); await p.click('.gate [type=submit]');
      await p.waitForFunction(() => /só entra a conta de teste/.test($('.gate').textContent)); ok(!nuvem.pedidos.length, 'recusa conta que não é de teste, sem perguntar à nuvem');
    }
    await p.fill('.gate [name=email]', nuvem.email); await p.fill('.gate [name=senha]', nuvem.senha); await p.click('.gate [type=submit]'); await p.waitForSelector('.gate', { state: 'detached' });
  }
  const s = t => t.page.evaluate(async () => { for (let i = 0; i < 300 && Cloud.busy; i++) await new Promise(r => setTimeout(r, 50)); await Cloud.gravado(); await Cloud.sync({ forcar: true }); });
  await ab[0].page.evaluate(() => { DB.put('patients', { id: 'np', nome: 'Feita no iPad', ativo: true, tags: [], endereco: {} }); }); await s(ab[0]); await s(ab[1]);
  ok(await ab[1].page.evaluate(() => DB.get('patients', 'np')?.nome) === 'Feita no iPad', 'o que foi feito no iPad aparece no iPhone');
  ok(!nuvem.pedidos.some(x => /registros|token/.test(x)), 'nada foi para a nuvem anterior'); ok(!ab[0].erros.length && !ab[1].erros.length, 'sem erros', [ab[0].erros, ab[1].erros]);
  for (const t of ab) await t.fechar(); console.log(ruins ? ruins + ' problema(s)' : 'TUDO OK'); process.exit(ruins ? 1 : 0);
})().catch(e => { console.log('  ✗ parou:', e.message.slice(0, 900)); process.exit(1); });
