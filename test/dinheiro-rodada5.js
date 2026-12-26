// Quinta rodada, dinheiro: o que já foi pago à parte entra no Finalizar, e o limite de desconto da recepção soma tudo.
// uso: node test/dinheiro-rodada5.js <pastaDaBuild> [bloco,bloco] [pastaFotos]
const { abrir } = require('./harness'); let falhas = 0; const FOTOS = process.argv[4], T = '#modals .overlay:last-child ';
const ok = (c, n, x = '') => { console.log(c ? '✓' : '✗', n, c ? '' : JSON.stringify(x)); if (!c) falhas++; };
async function ini(viewport = 'ipad') {
  const t = await abrir({ dir: process.argv[2] || '.', demo: false, viewport }), p = t.page, ev = (f, a) => p.evaluate(f, a), pausa = n => p.waitForTimeout(n);
  await ev(() => {
    S().clinica.profissional = 'Tassia Ficticia'; S().agendaPausas = []; Object.assign(S().agenda, { inicio: '00:00', fim: '23:59', dias: [0, 1, 2, 3, 4, 5, 6] }); saveS();
    DB.put('patients', { id: 'p1', nome: 'Rosa Fictícia', celular: '91900000001', ativo: true, tags: [], endereco: {}, criadoEm: todayISO() });
    DB.put('procedures', { id: 'tox', nome: 'Zz Toxina teste', preco: 1000, categoria: 'Outros', duracao: 30, ativo: true, custo: 0 });
  });
  const k = { t, p, ev, pausa,
    limpa: () => ev(() => $$('#modals .overlay').forEach(o => o.remove())),
    bt: async n => { await p.locator(T + '.modal-f button', { hasText: n }).last().click(); await pausa(300); },
    rec: ve => ev(ve => { S().pin = 'x'; S().equipe = { recepcao: { ativo: true, nome: 'Bia', pin: 'y', ve: ve || {} } }; Perfil.atual = 'recepcao'; Perfil.certo = true; buildShell(); render(); }, ve),
    ag: (id, o = {}) => ev(([id, o]) => { DB.put('appointments', { id, pacienteId: 'p1', data: todayISO(), hora: '00:10', duracao: 30, status: 'Agendado', valor: 1000, procedimentos: ['tox'], obs: '', ...o }); }, [id, o]),
    lanca: (valor, o = {}) => ev(([valor, o]) => { const d = addDays(todayISO(), o.dias || 0), x = { tipo: 'receita', descricao: o.descricao || 'Toxina', categoria: o.categoria ?? 'Procedimentos', valor, vencimento: d, pagoEm: o.aberto ? null : d, forma: 'Pix', pacienteId: 'p1', pacienteNome: 'Rosa Fictícia', ...(o.x || {}) }; return DB.put('transactions', x).id; }, [valor, o]),
    abre: async id => { await k.limpa(); await ev(id => { Rasc.apagar('finalizar', id); App.finishAppt(id); }, id); await pausa(300); },
    ve: async () => ({ liga: await p.isChecked(T + '[name=regPag]'), valor: await p.inputValue(T + '[name=valor]'), lista: await p.locator(T + '[data-avul]').innerText({ timeout: 500 }).catch(() => ''), pe: await p.innerText(T + '[data-resumo-pag]') }),
    fecha: async () => { if (await p.locator(T + '[data-sug] button').count()) await p.locator(T + '[data-sug] button').click(); await k.bt('Finalizar atendimento'); await pausa(400); },
    trs: () => ev(() => DB.all('transactions').map(x => [x.valor, !!x.pagoEm, x.agendamentoId || '', x.abat?.desc ?? null]).sort((a, b) => b[0] - a[0])), texto: () => p.locator(T).innerText({ timeout: 500 }).catch(() => ''),
    foto: async n => { if (FOTOS) { await pausa(400); await p.screenshot({ path: `${FOTOS}/${n}-${viewport}.png` }); } }, fim: async () => { ok(!t.erros.length, 'sem erros no console', t.erros); await t.fechar(); } };
  return k;
}
const B = {
  async pago() {
    const k = await ini(); await k.ag('a1'); await k.lanca(1000); await k.abre('a1'); let v = await k.ve(); ok(!v.liga && /1\.000,00.*recebido hoje/.test(v.lista) && /Já lançado/.test(v.pe), 'pago à parte hoje: aparece e não é cobrado de novo', v); await k.p.locator(T + '[data-avul]').scrollIntoViewIfNeeded(); await k.foto('pago');
    await k.fecha(); let l = await k.trs(); ok(l.length === 1 && l[0][2] === 'a1', 'finaliza com um recebimento só, ligado ao atendimento', l);
    await k.ag('a2', { hora: '02:00' }); await k.abre('a2'); v = await k.ve(); ok(v.liga && v.valor === '1.000,00' && !v.lista, 'o mesmo pagamento não cobre outro atendimento', v);
    await k.limpa(); await k.ag('a3', { hora: '03:00' }); await k.lanca(200, { descricao: 'Sinal' }); await k.abre('a3'); v = await k.ve(); ok(v.liga && v.valor === '800,00', 'sinal de hoje: propõe só a diferença', v);
    await k.p.locator(T + '[data-avul] input').uncheck(); await k.pausa(150); v = await k.ve(); ok(v.valor === '1.000,00', 'desmarcar devolve o valor cheio', v); await k.p.locator(T + '[data-avul] input').check(); await k.pausa(150); ok((await k.ve()).valor === '800,00', 'e marcar tira de novo');
    await k.p.fill(T + '[name=valor]', '1000'); await k.pausa(150); ok(/acima do preço/.test(await k.p.innerText(T + '[data-abat]')), 'avisa quando a soma passa do preço', await k.texto()); await k.p.fill(T + '[name=valor]', '800'); await k.fecha(); l = (await k.trs()).filter(x => x[2] === 'a3'); ok(l.length === 2 && l[0][0] + l[1][0] === 1000, 'soma certa: 200 + 800', l); await k.fim();
  },
  async parcial() {
    const k = await ini(); await k.rec(); await k.ag('a1'); const id = await k.lanca(1000, { aberto: true }); await k.ev(id => Fin.baixar(id, { recebido: 400, forma: 'Pix', vencSaldo: addMonths(todayISO(), 1) }), id);
    await k.abre('a1'); const v = await k.ve(); ok(!v.liga && /1\.000,00.*400,00.*em aberto/s.test(v.lista), 'parte paga e saldo aberto contam juntos', v); await k.fecha(); const l = await k.trs(); ok(l.length === 2 && l[0][0] === 600 && !l[0][1] && l[1][0] === 400 && l.every(x => x[2] === 'a1'), 'nada é cobrado de novo', [l, await k.texto()]); await k.fim();
  },
  async antes() {
    const k = await ini(); await k.rec(); await k.ag('a1'); await k.lanca(200, { dias: -1, descricao: 'Sinal da toxina' }); await k.abre('a1'); let v = await k.ve(); ok(v.liga && v.valor === '800,00' && /recebido em/.test(v.lista), 'sinal de ontem já vem descontado', v); await k.fecha(); ok(await k.ev(() => DB.get('appointments', 'a1').status) === 'Atendido', 'a recepção finaliza cobrando os 800', await k.texto());
    await k.ev(() => { const a = DB.get('appointments', 'a1'); DB.put('appointments', { ...a, data: addDays(todayISO(), -20) }); }); await k.ag('b1', { hora: '04:00' }); await k.lanca(150, { dias: -30, descricao: 'Clareamento' }); await k.lanca(70, { dias: -5, descricao: 'Clareamento' }); await k.abre('b1'); v = await k.ve(); ok(v.valor === '1.000,00' && /70,00/.test(v.lista) && /150,00/.test(v.lista) && !(await k.p.locator(T + '[data-avul] input:checked').count()), 'pagamento de outra coisa aparece, sem marcar', v);
    await k.p.locator(T + '[data-avul] input').first().check(); await k.fecha(); ok(await k.ev(() => DB.all('logs').some(l => /à parte usado/.test(l.oque))), 'e fica registrado quando a recepção usa', await k.ev(() => DB.all('logs').map(l => l.oque))); await k.fim();
  },
  async limite() {
    const k = await ini(); await k.rec(); await k.ag('a1'); let id = await k.lanca(900, { aberto: true }); await k.ev(id => Fin.baixar(id, { recebido: 810, desconto: 90, forma: 'Pix' }), id); await k.abre('a1'); let v = await k.ve(); ok(v.valor === '190,00', 'falta o que não entrou de fato', v); await k.p.locator(T + '[name=regPag]').uncheck(); await k.fecha(); const tx = await k.texto(); ok(/acima do seu limite/.test(tx) && /Faltam R\$\s190,00/.test(tx) && !/sem cobrança/i.test(tx.split('\n')[0]), 'dois descontos somados não passam do limite', tx); await k.foto('limite');
    await k.limpa(); await k.ev(() => { DB.all('transactions').forEach(x => DB.del('transactions', x.id)); }); await k.ag('a2', { hora: '05:00' }); id = await k.lanca(900, { aberto: true }); await k.abre('a2'); await k.p.locator(T + '[name=regPag]').uncheck().catch(() => {}); await k.fecha(); ok(await k.ev(() => DB.get('appointments', 'a2').status) === 'Atendido', 'desconto de 10% passa', await k.texto()); ok(await k.ev(id => Fin.descontoLivre(DB.get('transactions', id)), id) === 0, 'e na hora de receber não sobra desconto para dar'); await k.fim();
  },
  async resto() {
    const k = await ini(); await k.rec({ financeiro: true, financeiroCompleto: true }); await k.ev(() => { S().equipe.recepcao.parcelasMax = 3; saveS(); App.editTrans(null, { tipo: 'receita', pacienteId: 'p1' }); }); await k.pausa(250); await k.p.fill(T + '[name=descricao]', 'Mensal'); await k.p.fill(T + '[name=valor]', '100'); await k.ev(() => { $$('#modals details').forEach(d => d.open = true); }); await k.p.fill(T + '[name=_rep]', '12'); await k.bt('Salvar'); ok(await k.ev(() => DB.all('transactions').length) === 0 && /até 3 vezes/.test(await k.p.innerText('#toasts')), '“Repetir por” obedece ao limite de parcelas', await k.p.innerText('#toasts'));
    ok(await k.ev(() => Fin.mudouLugar({ categoria: 'Aluguel' }, { categoria: 'Retirada pessoal', competencia: '2026-10-01' }).join('; ')) === 'categoria de Aluguel para Retirada pessoal; mês a que pertence de mês do lançamento para 10/2026', 'mudança de categoria e de mês é descrita', await k.ev(() => Fin.mudouLugar({ categoria: 'Aluguel' }, { categoria: 'Retirada pessoal', competencia: '2026-10-01' })));
    await k.limpa(); await k.ev(() => { DB.put('transactions', { tipo: 'receita', descricao: 'x', valor: 120, pagoEm: todayISO(), vencimento: todayISO(), forma: 'Pix', pacienteId: 'foi', pacienteNome: 'Nome Antigo' }); Perfil.atual = 'dentista'; buildShell(); }); await k.t.ir('relatorios'); ok(/Nome Antigo \(excluído\)/.test(await k.p.innerText('.rel-tops')), 'paciente excluído aparece com o nome nos Relatórios', await k.p.innerText('.rel-tops')); await k.fim();
  },
};
(async () => { const so = process.argv[3] || '', nomes = so ? so.split(',') : Object.keys(B); for (const n of nomes) { console.log('— ' + n); try { await B[n](); } catch (e) { ok(false, n + ': parou', e.message.slice(0, 600)); } } console.log(falhas ? falhas + ' FALHA(S)' : 'DINHEIRO RODADA 5 OK'); process.exit(falhas ? 1 : 0); })();
