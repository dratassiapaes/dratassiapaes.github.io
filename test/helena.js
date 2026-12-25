// Fluxos da casca do app e do Início. uso: node test/helena.js <pastaDaBuild> [pastaScreenshots]
const { abrir } = require('./harness'); const fs = require('fs');
const dir = process.argv[2] || '.', shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
let ruins = 0; const ok = (c, n) => { console.log(c ? '✓' : '✗', n); if (!c) ruins++; };
const foto = (p, n) => shots && p.screenshot({ path: `${shots}/h-${n}.png` });
const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const nModais = p => p.evaluate(() => document.querySelectorAll('#modals .overlay').length);

async function desktop() {
  const t = await abrir({ dir, viewport: 'desktop' }); const p = t.page;
  await p.evaluate(() => document.fonts.load('20px Marcellus', 'ção')); ok(await p.evaluate(() => document.fonts.check('20px Marcellus', 'ação')), 'fonte dos títulos carrega embutida');
  const itens = await p.$$eval('.nav a', l => l.map(a => a.dataset.nav)); ok(['inicio', 'tarefas', 'laboratorio', 'esterilizacao', 'config'].every(k => itens.includes(k)), 'menu agrupado com as telas novas');
  // busca pelo teclado
  await p.keyboard.press('Control+k'); await p.waitForSelector('.sh-pal'); await p.keyboard.type('jul ferr'); await foto(p, 'busca');
  await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => location.hash.startsWith('#/paciente/') && pac(location.hash.split('/')[2]).nome === 'Juliana Ferreira Alves'), 'busca abre paciente com Enter');
  await p.keyboard.press('Control+k'); await p.keyboard.type('toxina masseter'); ok((await p.textContent('.sh-pal .res')).includes('Procedimentos'), 'busca encontra procedimento');
  await p.fill('.sh-pal input', 'relatorio'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); ok(await p.evaluate(() => location.hash === '#/relatorios'), 'busca abre tela sem acento');
  await p.keyboard.press('Control+k'); await p.fill('.sh-pal input', 'novo agendamento'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  ok((await p.textContent('.modal h2')).toLowerCase().includes('agendamento'), 'busca executa ação rápida');
  // foco preso
  for (let i = 0; i < 60; i++) await p.keyboard.press('Tab'); ok(await p.evaluate(() => !!document.activeElement.closest('.modal')), 'foco não sai da janela com Tab');
  // proteção contra perda
  await p.fill('.modal textarea[name=obs]', 'texto digitado'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  ok(await nModais(p) === 2, 'Esc com formulário alterado pergunta antes'); await foto(p, 'sair');
  await p.click('.modal-f .btn:has-text("Continuar editando")'); ok(await p.inputValue('.modal textarea[name=obs]') === 'texto digitado', 'continuar preserva o texto');
  await p.mouse.click(5, 5); await p.waitForTimeout(150); ok(await nModais(p) === 2, 'clique fora também pergunta');
  await p.click('.modal-f .btn:has-text("Sair sem salvar")'); await p.waitForTimeout(150); ok(await nModais(p) === 0, 'sair sem salvar fecha tudo');
  await p.evaluate(() => { App.editPatient(); }); await p.waitForTimeout(100); await p.keyboard.press('Escape'); await p.waitForTimeout(100); ok(await nModais(p) === 0, 'Esc sem alteração fecha direto');
  // nomes acessíveis em todas as telas
  const sem = []; for (const r of await p.evaluate(() => Object.keys(Pages).filter(k => k !== 'paciente'))) { await t.ir(r); await p.waitForTimeout(250); const n = await p.$$eval('#app button', l => l.filter(b => b.offsetParent && !b.textContent.trim() && !b.title && !b.getAttribute('aria-label')).length); if (n) sem.push(r + ':' + n); }
  ok(!sem.length, 'todo botão de ícone tem nome ' + sem.join(' '));
  for (const tema of ['light', 'dark']) {
    await p.evaluate(x => { S().tema = x; applyTheme(); }, tema); await t.ir('inicio');
    const c = await p.evaluate(() => { const s = getComputedStyle(document.documentElement), d = document.createElement('i'); document.body.append(d); const v = n => { d.style.color = s.getPropertyValue(n); return getComputedStyle(d).color; }; const r = ['--text', '--muted', '--primary', '--ok', '--warn', '--err', '--info', '--accent'].map(n => [n, v(n), v('--surface')]); ['ok', 'warn', 'err', 'info', 'accent'].forEach(n => r.push([n + '-l', v('--' + n), v(`--${n}-l`)])); r.push(['botão', v('--on-primary'), tema()]); function tema() { return v('--primary'); } return r; });
    const f = c.filter(x => razao(x[1], x[2]) < 4.5).map(x => x[0] + ' ' + razao(x[1], x[2]).toFixed(1)); ok(!f.length, `contraste AA no tema ${tema} ` + f.join(', '));
  }
  ok(!t.erros.length, 'sem erros ' + t.erros.join('|').slice(0, 300)); await t.fechar();
}
async function ipad() {
  const t = await abrir({ dir, viewport: 'ipad' }); const p = t.page;
  // cenário fixo: um paciente com alergia daqui a 1 minuto, meta e conta vencida
  const id = await p.evaluate(() => {
    DB.all('appointments').filter(a => a.data === todayISO()).forEach(a => DB.del('appointments', a.id));
    const m = DB.all('patients').find(x => x.nome.startsWith('Mariana')), n = Ini.agora(), a = DB.put('appointments', { pacienteId: m.id, data: todayISO(), hora: min2hm(Math.min(n + 1, 1439)), duracao: 60, procedimentos: [], status: 'Confirmado', valor: 100, obs: 'Teste' });
    render(); return a.id;
  });
  const h = await p.textContent('.ini-hero'); ok(h.includes('Mariana') && h.includes('Dipirona'), 'próximo paciente em destaque com alerta de alergia');
  await p.click('.ini-hero .btn[aria-label=WhatsApp]'); ok((await p.evaluate(() => (window.__opened || []).pop() || '')).includes('wa.me'), 'WhatsApp do próximo paciente');
  await p.click('.ini-hero .btn.gold'); await p.waitForTimeout(400);
  ok(await p.evaluate(id => DB.get('appointments', id).status === 'Em atendimento' && location.hash.includes(DB.get('appointments', id).pacienteId), id), 'iniciar atendimento grava e abre a ficha');
  await t.ir('inicio'); ok((await p.textContent('.ini-hero')).includes('Finalizar atendimento'), 'central passa a oferecer finalizar');
  await p.click('text=Definir meta'); await p.fill('.modal [name=meta]', '50000'); await foto(p, 'meta'); await p.click('.modal-f .primary'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => S().metaMensal === 50000) && await p.$('.ini-bar'), 'meta mensal grava e mostra progresso');
  const am = await p.evaluate(() => { const x = DB.put('appointments', { pacienteId: DB.all('patients')[1].id, data: addDays(todayISO(), 1), hora: '07:15', duracao: 30, procedimentos: [], status: 'Agendado' }); state.iniAb = { confirmar: true }; render(); return x.id; });
  await p.click(`.ini-pend button[onclick*="Ini.status('${am}','Confirmado')"]`); ok(await p.evaluate(i => DB.get('appointments', i).status === 'Confirmado', am), 'confirmar amanhã direto do Início');
  await p.click('text=Ocultar valores'); ok(await p.$('.ini-ocultos'), 'ocultar valores com paciente na sala'); await foto(p, 'inicio-meta'); await p.click('text=Mostrar valores');
  // escolher paciente
  await p.evaluate(() => App.newAppt()); await p.fill('.psel input[type=search]', 'rafa'); await foto(p, 'escolha'); await p.click('.psel-l button'); ok((await p.$eval('.psel select', s => s.selectedOptions[0].textContent)).startsWith('Rafael'), 'paciente escolhido ao tocar no nome');
  ok(!(await t.vazamentos()).length, 'nada vaza na tela'); ok(!t.erros.length, 'sem erros ' + t.erros.join('|').slice(0, 300)); await t.fechar();
}
async function iphone() {
  const t = await abrir({ dir, viewport: 'iphone' }); const p = t.page;
  await p.click('.bottomnav [data-nav=_more]'); await p.waitForTimeout(350); await foto(p, 'mais'); await p.click('.sheet-menu a[href="#/estoque"]'); await p.waitForTimeout(200); ok(await p.evaluate(() => location.hash === '#/estoque' && !document.querySelector('#modals .overlay')), 'menu Mais abre a tela');
  await p.click('.sh-find'); await p.waitForTimeout(150); await foto(p, 'busca-iphone'); await p.click('.sh-pal [data-f]');
  await p.evaluate(() => App.editPatient()); await p.waitForTimeout(400); await foto(p, 'folha');
  const g = await p.evaluate(() => { const m = document.querySelector('.modal').getBoundingClientRect(), f = document.querySelector('.modal-f').getBoundingClientRect(); return [m.bottom, m.left, f.bottom, innerHeight]; }); ok(Math.abs(g[0] - g[3]) < 2 && g[1] === 0 && Math.abs(g[2] - g[3]) < 2, 'janela vira folha inferior com rodapé fixo');
  ok(!(await t.vazamentos()).length, 'nada vaza'); ok(!t.erros.length, 'sem erros ' + t.erros.join('|').slice(0, 300)); await t.fechar();
}
(async () => { for (const f of [desktop, ipad, iphone]) { console.log('— ' + f.name); await f(); } console.log(ruins ? ruins + ' falha(s)' : 'TUDO OK'); process.exit(ruins ? 1 : 0); })();
