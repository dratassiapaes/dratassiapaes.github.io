// Agenda, recepção, encaixe, recorrência, finalizar e tarefas. uso: node test/otavio.js <pastaDaBuild>
const { abrir } = require('./harness'); let falhas = 0;
const ok = (c, n, x = '') => { console.log(c ? '✓' : '✗', n, c ? '' : JSON.stringify(x)); if (!c) falhas++; };
const DIA = '2027-03-10'; // quarta-feira distante: sem exemplos no caminho
(async () => {
  const dir = process.argv[2] || '.';
  const t = await abrir({ dir, viewport: 'ipad' }), { page } = t, ev = (f, a) => page.evaluate(f, a);
  const modal = '#modals .overlay:last-child', bot = async n => { await page.locator(`${modal} .modal-f button`, { hasText: n }).click(); await page.waitForTimeout(150); };
  const novo = o => ev(o => { const a = DB.put('appointments', { pacienteId: DB.all('patients')[0].id, data: '2027-03-10', hora: '09:00', duracao: 60, procedimentos: [], status: 'Agendado', valor: 0, obs: '', ...o }); return a.id; }, o || {});
  const ag = id => ev(id => { const a = DB.get('appointments', id); return a && JSON.parse(JSON.stringify(a)); }, id);
  const abre = async (v, d) => { await t.ir('agenda'); await ev(([v, d]) => { state.agDate = d; Agenda.ver(v); }, [v, d]); await page.waitForTimeout(150); };
  const ate = async (id, d, hm) => ev(([id, d, hm]) => { const e = document.querySelector(`.ev[data-id="${id}"]`), w = $('#agWrap'); w.scrollTop = Math.max(0, e.offsetTop - 80); const r = e.getBoundingClientRect(), b = document.querySelector(`.ag-body[data-dia="${d}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 12, x2: b.left + b.width / 2, y2: b.top + (hm2min(hm) - w.dataset.mi) * Agenda.PPM + 12 }; }, [id, d, hm]);

  // 1. arrastar com mouse: outro dia e hora, conflito, desfazer
  const a1 = await novo(), a2 = await novo({ hora: '11:00', pacienteId: await ev(() => DB.all('patients')[1].id) });
  await abre('semana', DIA); let p = await ate(a1, '2027-03-11', '10:15');
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 20, p.y + 20, { steps: 3 }); await page.mouse.move(p.x2, p.y2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(200);
  let a = await ag(a1); ok(a.data === '2027-03-11' && a.hora === '10:15', 'arrastar com o mouse muda dia e hora', a); ok(await page.locator(modal).count() === 0, 'soltar não abre o formulário');
  await page.locator('.agx-snack button', { hasText: 'Desfazer' }).click(); a = await ag(a1); ok(a.data === DIA && a.hora === '09:00', 'desfazer volta ao horário', a);
  p = await ate(a1, DIA, '11:30'); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x2, p.y2, { steps: 10 }); ok(await page.locator('.agx-chip.ruim').count() === 1, 'conflito aparece durante o arraste'); await page.mouse.up(); await page.waitForTimeout(200);
  ok((await page.locator(modal).innerText()).includes('Conflito'), 'conflito pede confirmação'); await bot('Cancelar'); ok((await ag(a1)).hora === '09:00', 'cancelar mantém o horário');

  // 1b. toque: segurar e arrastar; deslizar rápido não move
  const cdp = await t.ctx.newCDPSession(page), tq = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  p = await ate(a1, '2027-03-12', '14:00'); await tq('touchStart', p.x, p.y); await tq('touchMove', p.x, p.y + 60); await page.waitForTimeout(450); await tq('touchEnd'); await page.waitForTimeout(250); ok((await ag(a1)).hora === '09:00', 'deslizar o dedo só rola');
  await ev(() => $$('#modals .overlay').forEach(o => o.remove())); await page.waitForTimeout(300);
  p = await ate(a1, '2027-03-12', '10:30'); await tq('touchStart', p.x, p.y); await page.waitForTimeout(450); for (let i = 1; i <= 8; i++) await tq('touchMove', p.x + (p.x2 - p.x) * i / 8, p.y + (p.y2 - p.y) * i / 8); await tq('touchEnd'); await page.waitForTimeout(250);
  a = await ag(a1); ok(a.data === '2027-03-12' && a.hora === '10:30', 'segurar e arrastar com o dedo', a);

  // 1c. tocar em horário vago
  await abre('dia', DIA); const v = await ev(() => { const w = $('#agWrap'); w.scrollTop = 0; const b = $('.ag-body').getBoundingClientRect(); return { x: b.left + 200, y: b.top + (hm2min('08:30') - w.dataset.mi) * Agenda.PPM + 5 }; });
  await page.mouse.click(v.x, v.y); await page.waitForTimeout(150); ok(await page.inputValue(`${modal} [name=hora]`) === '08:30' && await page.inputValue(`${modal} [name=data]`) === DIA, 'tocar no vago já traz dia e hora'); await ev(() => UI.close());

  // 2. fluxo da recepção com relógio fixo
  const hj = await ev(() => todayISO()); const r1 = await ev(() => { DB.all('appointments').filter(a => a.data === todayISO()).forEach(a => DB.del('appointments', a.id)); const pr = DB.all('procedures').find(p => p.nome.startsWith('Toxina')); return DB.put('appointments', { pacienteId: DB.all('patients')[2].id, data: todayISO(), hora: '10:00', duracao: 45, procedimentos: [pr.id], status: 'Agendado', valor: 500, obs: '' }).id; });
  await abre('recepcao', hj); const card = n => page.locator('.agx-card .agx-bts button', { hasText: n });
  await card('Confirmar').click(); ok((await ag(r1)).status === 'Confirmado', 'um toque: confirmado'); await card('Chegou').click(); a = await ag(r1); ok(a.chegouEm && a.status === 'Confirmado', 'um toque: chegou grava a hora', a);
  await ev(id => { Agenda.gravar(id, { chegouEm: new Date(Date.now() - 12 * 6e4).toISOString() }); refresh(); }, r1); ok((await page.locator('.agx-col:nth-child(2)').innerText()).includes('12 min'), 'sala de espera mostra o tempo'); await card('Iniciar').click(); a = await ag(r1); ok(a.status === 'Em atendimento' && a.inicioEm, 'um toque: em atendimento grava início', a);

  // 6. finalizar: evolução, estoque e cobrança uma única vez
  const pid = await ev(() => DB.all('products').find(p => p.nome.startsWith('Toxina')).id), saldo = () => ev(id => Stock.saldo(DB.get('products', id)), pid), conta = () => ev(id => ({ r: DB.all('records').filter(x => x.agendamentoId === id).length, t: DB.all('transactions').filter(x => x.agendamentoId === id).length, m: DB.all('stockMoves').length }), r1);
  const s0 = await saldo(), c0 = await conta(); await card('Finalizar').click(); await page.locator(`${modal} button`, { hasText: 'Usar texto sugerido' }).click(); await ev(() => $$('#prodRows [aria-label="Remover produto"]').forEach(b => b.click())); /* os propostos pelo cadastro */ await page.locator(`${modal} button`, { hasText: 'Adicionar produto' }).click(); await page.selectOption(`${modal} [name=pr_id]`, pid); await page.fill(`${modal} [name=pr_qtd]`, '1'); await page.locator(`${modal} .modal-f button`, { hasText: 'Finalizar atendimento' }).dblclick(); await page.waitForTimeout(300);
  a = await ag(r1); let c = await conta(); ok(a.status === 'Atendido' && a.fimEm && c.r === 1 && c.t === 1 && c.m === c0.m + 1 && await saldo() === s0 - 1, 'finalizar (até com toque duplo) grava tudo uma vez', { a, c, s: await saldo() });
  await ev(id => { $$('#modals .overlay').forEach(o => o.remove()); App.finishAppt(id); }, r1); ok(!(await page.isChecked(`${modal} [name=regEvol]`)) && !(await page.isChecked(`${modal} [name=regPag]`)), 'refinalizar vem desmarcado'); await bot('Finalizar atendimento'); ok(JSON.stringify(await conta()) === JSON.stringify(c) && await saldo() === s0 - 1, 'finalizar de novo não duplica', await conta());
  await ev(id => { $$('#modals .overlay').forEach(o => o.remove()); App.editAppt(id); }, r1); await page.fill(`${modal} [name=obs]`, 'editado'); await bot('Salvar'); ok(JSON.stringify(await conta()) === JSON.stringify(c) && (await ag(r1)).obs === 'editado' && await page.locator(modal).count() === 0, 'editar finalizado não duplica', await conta());
  await ev(id => { App.finishAppt(id); }, r1); await page.locator(`${modal} .agx-ret .chip`, { hasText: '15 dias' }).click(); await bot('Finalizar atendimento'); const dr = await page.inputValue(`${modal} [name=data]`); ok(dr >= await ev(() => addDays(todayISO(), 15)), 'retorno abre já na data', dr); await ev(() => $$('#modals .overlay').forEach(o => o.remove()));

  // 3. cancelar sugere encaixe; WhatsApp e agendar
  await ev(() => { DB.all('waitlist').forEach(w => DB.del('waitlist', w.id)); DB.put('waitlist', { id: 'w-longo', pacienteId: DB.all('patients')[3].id, procedimentos: [], dias: [], duracao: 700, criadoEm: '2020-01-01' }); DB.put('waitlist', { id: 'w-fora', pacienteId: DB.all('patients')[4].id, procedimentos: [], dias: [1], duracao: 30, criadoEm: '2020-01-01' }); DB.put('waitlist', { id: 'w-ok', pacienteId: DB.all('patients')[5].id, procedimentos: [], dias: [3], periodo: 'manha', duracao: 45, criadoEm: '2024-01-01' }); });
  await ev(id => App.editAppt(id), a2); await page.locator(`${modal} button`, { hasText: 'Cancelar horário' }).click(); await page.waitForTimeout(200); const ids = await ev(() => $$('.agx-enc').map(e => e.dataset.w)); ok(ids.join() === 'w-ok,w-fora' && (await ag(a2)).status === 'Cancelado', 'cancelar sugere quem cabe, preferência primeiro', ids);
  await page.locator('.agx-enc[data-w="w-ok"] .btn.wa').click(); const url = await ev(() => decodeURIComponent((window.__opened || []).pop() || '')); ok(url.includes('wa.me/55') && url.includes('11:00') && (await ev(() => DB.get('waitlist', 'w-ok').status)) === 'chamado', 'chama pelo WhatsApp com dia e hora', url);
  await page.locator('.agx-enc[data-w="w-ok"] .btn.primary').click(); await bot('Salvar'); ok(await ev(() => { const w = DB.get('waitlist', 'w-ok'), a = DB.get('appointments', w.agendamentoId); return w.status === 'agendado' && a.hora === '11:00' && a.data === '2027-03-10' && !('_espera' in a); }), 'encaixe agendado sai da lista');

  // 4. recorrência com conflito ajustado, bloqueios, pausa e busca de horário
  const cf = await novo({ data: '2027-04-13', hora: '15:00' }); const n0 = await ev(() => DB.all('appointments').length);
  await ev(() => App.newAppt({ pacienteId: DB.all('patients')[6].id, data: '2027-04-06', hora: '15:00', duracao: 60 })); await page.selectOption(`${modal} [name=repetir]`, '7'); await page.fill(`${modal} [name=vezes]`, '4'); await page.waitForTimeout(100);
  ok((await page.locator(`${modal} .agx-ses`).innerText()).includes('1 com aviso'), 'recorrência avisa o conflito'); await page.locator(`${modal} [data-tr]`).first().click(); await bot('Salvar');
  const ss = await ev(() => DB.all('appointments').filter(a => a.sessoes === 4).sort((a, b) => a.sessao - b.sessao).map(a => a.data + ' ' + a.hora)); ok(ss.length === 4 && ss[0] === '2027-04-06 15:00' && ss[1] !== '2027-04-13 15:00' && ss[3] === '2027-04-27 15:00' && await ev(() => DB.all('appointments').length) === n0 + 4, '4 sessões, com a do conflito ajustada', ss);
  await ev(() => App.newBlock({ data: '2027-05-03', hora: '12:00', duracao: 60, bloqueio: true, status: 'Agendado', obs: 'Férias' })); await page.locator(`${modal} [data-t=dia]`).click(); await page.fill(`${modal} [name=ate]`, '2027-05-08'); await bot('Salvar'); ok(await ev(() => DB.all('appointments').filter(a => a.diaInteiro).length) === 6, 'férias bloqueiam os dias');
  ok(await ev(() => { S().agendaPausas = [{ id: 'x', nome: 'Almoço', inicio: '12:00', fim: '13:00', dias: [1, 2, 3, 4, 5, 6] }]; const l = Agenda.livres({ de: '2027-05-03', dur: 60, max: 12, porDia: 12 }); return l[0].data === '2027-05-10' && l.every(v => !(hm2min(v.hora) < 780 && hm2min(v.hora) + 60 > 720)); }), 'horário livre respeita férias e almoço');

  // bordas: meia-noite, duração, virada do dia
  await novo({ data: '2027-06-01', hora: '23:30', duracao: 90 }); ok(await ev(() => Agenda.conflitos({ data: '2027-06-02', hora: '00:30', duracao: 30 }).length === 1 && Agenda.conflitos({ data: '2027-06-02', hora: '01:00', duracao: 30 }).length === 0), 'conflito atravessa a meia-noite; encostar não é conflito');
  await abre('dia', '2027-06-02'); ok(await page.locator('.ev[data-cont]').count() === 1, 'continuação da véspera aparece'); await page.clock.setFixedTime(new Date('2027-06-01T23:59:00-03:00')); await ev(() => { Agenda._hoje = '2027-06-01'; state.agDate = '2027-06-01'; }); await page.clock.setFixedTime(new Date('2027-06-02T00:01:00-03:00')); ok(await ev(() => { Agenda.tick(); return state.agDate; }) === '2027-06-02', 'agenda aberta acompanha a virada do dia');

  // 5. tarefas
  await t.ir('tarefas'); await page.fill('.tar-add [name=titulo]', 'Ligar <b>já</b>'); await page.press('.tar-add [name=titulo]', 'Enter'); ok(await ev(() => DB.all('tasks').some(x => x.titulo === 'Ligar <b>já</b>' && x.prazo === todayISO())), 'tarefa rápida para hoje');
  ok(await ev(() => { const x = DB.put('tasks', { titulo: 'Mensal', prazo: '2027-01-31', repetir: 'mes', diaBase: 31 }); return Tarefas.proximo({ ...x, prazo: '2027-02-28' }); }) > '2027-06-02', 'repetição pula para depois de hoje');
  const mt = await ev(() => { const x = DB.put('tasks', { titulo: 'M31', prazo: '2027-05-31', repetir: 'mes' }); refresh(); return x.id; }); await page.locator('.tar-li', { hasText: 'M31' }).locator('.tar-ck').click(); ok(await ev(id => { const x = DB.get('tasks', id), n = DB.get('tasks', x.proximaId); return x.feitaEm && n.prazo === '2027-06-30' && Tarefas.proximo(n) === '2027-07-31'; }, mt), 'mensal no dia 31 não escorrega');
  await page.locator('.agx-snack button').click(); ok(await ev(id => !DB.get('tasks', id).feitaEm && DB.all('tasks').filter(x => x.titulo === 'M31').length === 1, mt), 'desfazer remove a repetição');
  await page.locator('.tar-it').first().click(); ok(await ev(() => Tarefas.feitos('abertura', todayISO())) === 1, 'marca a rotina do dia'); await page.locator('.tar-rot button[aria-label="Editar lista"]').first().click(); await page.locator(`${modal} [data-mais]`).click(); await page.locator(`${modal} .tar-ed input`).last().fill('Regar as plantas'); await bot('Salvar'); ok((await page.locator('.tar-rot').first().innerText()).includes('Regar as plantas') && await ev(() => Tarefas.feitos('abertura', todayISO())) === 1, 'lista editável sem perder marcas');
  ok(!t.erros.length, 'sem erros no console', t.erros); await t.fechar(); console.log(falhas ? falhas + ' falha(s)' : 'OTÁVIO OK'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('✗ interrompido:', e.message); process.exit(1); });
