// Menu por aparelho e ícone flutuante do assistente. uso: node test/flutuante.js <pastaDaBuild> [bloco]
const { abrir } = require('./harness'); const [, , dir = '.', so = ''] = process.argv; let ruins = 0; const ok = (c, m, x) => { if (!c) ruins++; console.log(c ? '  ✓' : '  ✗', m, c || x === undefined ? '' : JSON.stringify(x)); };
const onde = p => p.evaluate(() => { const r = $('.sh-ass').getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, t: $('.sh-ass').offsetWidth, W: innerWidth, H: innerHeight, op: +getComputedStyle($('.sh-ass')).opacity }; });
const livre = p => p.evaluate(() => { const r = $('.sh-ass').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && ['.topbar', '.sidebar', '.bottomnav'].every(s => { const q = $(s).getBoundingClientRect(); return !q.width || !(q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top); }); });
const leva = async (p, x, y) => { const a = await onde(p); await p.mouse.move(a.x + a.t / 2, a.y + a.t / 2); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y - 30, { steps: 3 }); await p.mouse.move(x, y, { steps: 6 }); await p.waitForTimeout(250); const op = (await onde(p)).op; await p.mouse.up(); await p.waitForTimeout(350); return op; };
const blocos = {
  async icone() {
    for (const [n, viewport] of [['iPhone', 'iphone'], ['iPad em pé', 'ipadv'], ['iPad deitado', 'ipad'], ['celular deitado', { width: 844, height: 342 }], ['computador', 'desktop']]) {
      const t = await abrir({ dir, viewport }), p = t.page; await p.waitForTimeout(400); const a = await onde(p); ok(a.op < .6 && await livre(p), n + ': começa discreto e fora do menu e do topo', a);
      const lados = { esquerda: [5, a.H * .5, b => b.x < b.W * .4], cima: [a.W * .55, 5, b => b.y < b.H * .4], direita: [a.W - 5, a.H * .5, b => b.W - b.r < 60], baixo: [a.W * .55, a.H - 5, b => b.H - b.b < 110] };
      for (const [l, [x, y, vale]] of Object.entries(lados)) { const op = await leva(p, x, y); const b = await onde(p); ok(op > .9 && vale(b) && await livre(p) && !await p.evaluate(() => !!$('#modals .overlay')), `${n}: arrasta para ${l}, nítido, sem abrir`, [op, b]); }
      const b = await onde(p); await p.evaluate(() => { buildShell(); render(); }); const c = await onde(p); ok(Math.abs(b.x - c.x) < 2 && Math.abs(b.y - c.y) < 2, n + ': o lugar fica guardado', [b, c]);
      await p.click('.sh-ass'); await p.waitForTimeout(300); ok(await p.isVisible('.modal.ass') && (await onde(p)).op > .9, n + ': um toque abre o assistente e o ícone fica nítido'); await p.evaluate(() => UI.close()); await p.mouse.move(a.W / 2, a.H / 2); await p.waitForTimeout(5600); ok((await onde(p)).op < .6, n + ': depois volta a ficar discreto', await onde(p));
      ok(!t.erros.length, 'sem erros', t.erros); await t.fechar();
    }
  },
  async gira() {
    const t = await abrir({ dir, viewport: 'ipadv' }), p = t.page; for (const [x, y] of [[815, 1175], [400, 5], [5, 1170]]) { await leva(p, x, y); for (const v of [{ width: 1180, height: 820 }, { width: 590, height: 820 }, { width: 390, height: 700 }, { width: 700, height: 340 }, { width: 820, height: 1180 }]) { await p.setViewportSize(v); await p.waitForTimeout(350); if (!await livre(p)) ok(false, 'fora do lugar em ' + JSON.stringify(v), await onde(p)); } } ok(await livre(p), 'virar a tela e dividir a tela: o ícone continua à vista');
    await p.evaluate(() => { localStorage.setItem('cs_ass_lugar', '{"l":"z"'); Flut.poe(); }); await p.waitForTimeout(300); ok(await livre(p), 'lugar guardado estragado não some com o ícone');
    await p.focus('.sh-ass'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); const a = await onde(p); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(300); const b = await onde(p); ok(a.x < 200 && b.y < a.y && b.op === 1, 'setas do teclado movem', [a, b]); await p.keyboard.press('Enter'); await p.waitForTimeout(300); ok(await p.isVisible('.modal.ass'), 'Enter abre');
    ok(!t.erros.length, 'sem erros', t.erros); await t.fechar();
  },
  // tela entregue ao paciente: o ícone não aparece por cima
  async paciente() {
    const t = await abrir({ dir, viewport: 'ipad' }), p = t.page, emCima = () => p.evaluate(() => { const r = $('.sh-ass').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e?.closest('.sh-ass'); });
    ok(await emCima(), 'à vista no app'); await p.evaluate(() => Anam.abrir(DB.all('patients')[0].id, true)); await p.waitForTimeout(400); ok(!await emCima(), 'coberto na anamnese que o paciente responde'); ok(!t.erros.length, 'sem erros', t.erros); await t.fechar();
  },
  // barra de atualização: em toda a largura, acima do menu do celular, sem tapar menu, ícone nem o fim da página
  async nova() {
    for (const [n, viewport] of [['iPhone', 'iphone'], ['iPhone pequeno', { width: 320, height: 568 }], ['celular deitado', { width: 844, height: 342 }], ['iPad em pé', 'ipadv'], ['iPad deitado', 'ipad'], ['computador', 'desktop']]) {
      const t = await abrir({ dir, viewport }), p = t.page; await t.ir('pacientes'); await p.evaluate(() => { Cloud.temNova = true; Cloud.avisos(); }); await p.waitForTimeout(600);
      const m = await p.evaluate(() => { const r = e => $(e).getBoundingClientRect(), v = r('#cfg-nova'), b = r('#cfg-nova .btn'), i = r('.sh-ass'), t = (x, y) => x.width && y.width && x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 1 && x.bottom > y.top + 1; scrollTo(0, 1e6); const u = $('#main').lastElementChild.getBoundingClientRect(); return { menu: t(v, r('.bottomnav')) || t(v, r('.sidebar')), icone: t(v, i), alt: Math.round(v.height), botao: Math.round(b.height), dentro: b.left >= v.left && b.right <= v.right && v.right <= innerWidth && v.bottom <= innerHeight + 1, larga: v.width >= innerWidth - 260, fim: u.bottom <= v.top + 1, texto: $('#cfg-nova .btn').textContent, linha: $('#cfg-nova .btn').scrollWidth <= $('#cfg-nova .btn').clientWidth + 1 }; });
      ok(!m.menu && !m.icone && m.dentro && m.larga && m.fim && m.linha && m.botao >= 44 && m.texto === 'Atualizar o sistema agora', n + ': barra destacada sem tapar nada', m);
      await p.evaluate(() => App.editPatient()); await p.waitForTimeout(300); await p.evaluate(() => Atualizador.aplicar()); ok(/Salve ou feche/.test(await p.textContent('#toasts')), n + ': com cadastro aberto, não atualiza por cima'); await p.evaluate(() => { $$('#modals .overlay').forEach(o => o.remove()); Cloud.temNova = false; Cloud.avisos(); }); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !$('#cfg-nova').offsetHeight && getComputedStyle(document.documentElement).getPropertyValue('--nova').trim() === '0px'), n + ': sem versão nova, sem barra'); ok(!t.erros.length, 'sem erros', t.erros); await t.fechar();
    }
  },
  async menu() {
    const M = {}; for (const [n, viewport, tipo, min] of [['iphone', { width: 390, height: 700 }, 'baixo', 56], ['iphone pequeno', { width: 320, height: 568 }, 'baixo', 50], ['celular deitado', { width: 844, height: 342 }, 'lado', 50], ['iPad dividido', { width: 590, height: 820 }, 'baixo', 64], ['iPad mini em pé', { width: 744, height: 1080 }, 'trilho', 58], ['iPad Air em pé', { width: 820, height: 1106 }, 'trilho', 62], ['iPad Air deitado', { width: 1180, height: 820 }, 'menu', 54], ['iPad 13 deitado', { width: 1366, height: 950 }, 'menu', 58], ['computador', 'desktop', 'menu', 44]]) {
      const t = await abrir({ dir, viewport }), p = t.page; const m = await p.evaluate(() => { const vis = e => e.getClientRects().length, b = $$('.bottomnav a,.bottomnav button').filter(vis), i = b.length ? b : $$('.sidebar a[data-nav]').filter(vis), q = (b.length ? $('.bottomnav') : $('.sidebar')).getBoundingClientRect(), v = $('.nav'); return { tipo: b.length ? q.width > q.height ? 'baixo' : 'lado' : q.width < 200 ? 'trilho' : 'menu', min: Math.min(...i.map(e => e.offsetHeight)), maior: Math.max(...i.map(e => e.offsetHeight)), letra: parseFloat(getComputedStyle(i[0]).fontSize), corta: i.filter(e => e.scrollWidth > e.clientWidth + 1).length, rola: b.length ? 0 : v.scrollHeight - v.clientHeight, fora: i.filter(e => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1; }).length, lado: document.documentElement.scrollWidth > innerWidth + 1, cobre: q.width < q.height && $('#main').getBoundingClientRect().left < q.right - 1 }; });
      M[n] = m; ok(m.tipo === tipo && m.min >= min && !m.corta && m.rola <= 0 && !m.fora && !m.lado && !m.cobre, `${n}: ${m.tipo}, botões de ${m.min}`, m); await t.fechar();
    }
    ok(M['iPad dividido'].min > M.iphone.min && M['iPad Air em pé'].letra > 11 && M['iPad Air deitado'].maior >= 80 && M.computador.maior < 50, 'tamanhos diferentes no celular, no tablet e no computador');
  },
};
(async () => { for (const [n, f] of Object.entries(blocos)) if (!so || so === n) { console.log(n); try { await f(); } catch (e) { ruins++; console.log('  ✗ parou:', e.message.slice(0, 300)); } } console.log(ruins ? ruins + ' problema(s)' : 'TUDO OK'); process.exit(ruins ? 1 : 0); })();
