// Quarta rodada, um dia no iPad: anamnese que não esconde resposta, alertas nas telas do dia, finalizar com tudo à vista, odontograma e periograma.
// uso: node test/ipad-rodada4.js <pastaDaBuild> [bloco,bloco] [pastaFotos]
const { abrir } = require('./harness'); let falhas = 0; const FOTOS = process.argv[4];
const ok = (c, n, x = '') => { console.log(c ? '✓' : '✗', n, c ? '' : JSON.stringify(x)); if (!c) falhas++; };
const M = '#modals .overlay:last-child ', T = '.an-tela ';
async function ini(viewport = 'ipad') {
  const t = await abrir({ dir: process.argv[2] || '.', viewport }), p = t.page, ev = (f, a) => p.evaluate(f, a), pausa = n => p.waitForTimeout(n);
  return { t, p, ev, pausa, ir: t.ir, limpa: () => ev(() => $$('#modals .overlay').forEach(o => o.remove())), abertas: () => p.locator('#modals .overlay').count(), texto: () => p.locator(M).innerText().catch(() => ''),
    bt: async n => { await p.locator(M + '.modal-f button', { hasText: n }).last().click(); await pausa(250); }, foto: async n => { if (FOTOS) { await pausa(450); await p.screenshot({ path: `${FOTOS}/${n}-${viewport}.png` }); } },
    novo: o => ev(o => DB.put('patients', { nome: 'Vera Rodada ' + uid(), sexo: 'F', ativo: true, celular: '91999990000', cpf: '111.444.777-35', nascimento: '1980-02-02', tags: [], endereco: {}, criadoEm: todayISO(), ...o }).id, o || {}),
    fim: async () => { ok(!t.erros.length, 'sem erros no console', t.erros); await t.fechar(); } };
}
const TX = 'Toxina Quatro 100U', HA = 'Hialurônico Quatro 1ml';
const produtos = k => k.ev(([TX, HA]) => { const v = (n, c, u, l) => DB.put('products', { nome: n, categoria: c, unidade: u, minimo: 0, custo: 1, ativo: true, lotes: l.map(x => ({ lote: x, validade: addDays(todayISO(), 90), qtd: 5 })) }).id; return { tx: v(TX, 'Toxina botulínica', 'frasco', ['T1', 'T2']), ha: v(HA, 'Ácido hialurônico', 'seringa', ['H1', 'H2']) }; }, [TX, HA]);
const mapa = (k, id, pts) => k.ev(([id, pts]) => DB.put('facemaps', { pacienteId: id, data: todayISO(), criadoEm: new Date().toISOString(), pontos: pts.map(x => ({ id: uid(), v: 'frente', x: 150, y: 137, ...x })) }).id, [id, pts]);
const ag = (k, id, nome, o = {}) => k.ev(([id, nome, o]) => { const pr = DB.all('procedures').find(x => x.nome.startsWith(nome)); return DB.put('appointments', { pacienteId: id, data: todayISO(), hora: '00:05', duracao: 30, procedimentos: [pr.id], status: 'Em atendimento', valor: '', ...o }).id; }, [id, nome, o]);
const fin = async (k, a) => { await k.limpa(); await k.ev(a => { Rasc.apagar('finalizar', a); App.finishAppt(a); }, a); await k.pausa(250); };
const conclui = async k => { await k.bt('Finalizar atendimento'); for (let i = 0; i < 3 && await k.abertas(); i++) { await k.p.locator(M + '.modal-f button').last().click(); await k.pausa(250); } await k.pausa(400); };
const B = {
  async anamnese() {
    const k = await ini(), { p, ev } = k, id = await k.novo(), an = async s => { await p.locator(T + s).first().click(); await k.pausa(150); };
    await k.ir('paciente/' + id + '/anamnese'); await ev(id => Anam.abrir(id), id); await k.pausa(200); for (let i = 0; i < 3; i++) { await an('[data-a=naos]'); await an('[data-a=segue]'); }
    await an('[data-k=herpes] [data-v=S]'); await an('[data-k=neuromuscular] [data-v=S]'); await p.fill(T + '[data-k=neuromuscular] [data-c=d]', 'miastenia'); await an('[data-a=naos]');
    const r = await ev(() => Anam.st.r); ok(!r.interesseEst?.v && r.queloide?.v === 'N' && r.herpes.v === 'S', '“Não” em bloco não responde se quer estética', r); ok(/Responda você/.test(await p.innerText(T)) && await p.locator(T + '[data-k=herpes]').count() === 1, 'e diz qual falta'); await k.foto('naos');
    await an('[data-k=interesseEst] [data-v=N]'); ok(await p.locator(T + '[data-k=neuromuscular]').count() === 1 && await p.locator(T + '[data-k=queloide]').count() === 0, 'quem não quer estética continua vendo o que marcou Sim'); await an('[data-a=segue]'); const t = await p.innerText(T); ok(/miastenia/.test(t) && /herpes/i.test(t), 'a conferência lista os Sim', t);
    await an('[data-a=salvar]'); await k.pausa(600); ok(/miastenia/.test(await p.innerText('#ptab')), 'e a ficha também', await p.innerText('#ptab')); await k.fim();
  },
  async alertas() {
    const k = await ini(), { ev } = k, R = (r, x = {}) => ({ anamnese: { data: '2026-12-01', em: '2026-12-01T10:00:00Z', r, meds: [], ...x } }); const id = await k.novo(R({ neuromuscular: { v: 'S', d: 'miastenia' }, medicamentos: { v: 'S' }, herpes: { v: 'S' }, infecto: { v: 'S', d: 'HIV' } }, { meds: [{ nome: 'Xarelto', uso: '' }] }));
    const h = await ev(id => pacSaude(pac(id)), id); ok(/neuromuscular:<\/b> miastenia/.test(h) && /Xarelto/.test(h) && /Herpes/.test(h) && /Doença infecciosa/.test(h) && !/HIV/.test(h), 'faixa do dia mostra remédio que afeta sangramento e doença neuromuscular, sem expor detalhe', h);
    const n = await k.novo(R({ herpes: { v: 'N' } })); ok(await ev(id => pacSaude(pac(id)), n) === '', 'sem risco, sem faixa'); const a = await ag(k, id, 'Limpeza de pele'); await fin(k, a); ok(/Xarelto/.test(await k.texto()), 'e Finalizar também'); await k.foto('alertas'); await k.fim();
  },
  // mapa do dia: quantidade, região, termos dos dois produtos, lote num lugar só
  async mapadia() {
    const k = await ini(), { p, ev } = k, P = await produtos(k), id = await k.novo(); await ev(ha => { const pr = DB.all('procedures').find(x => /^Preenchimento/.test(x.nome)); DB.put('procedures', { ...pr, materiais: [{ produtoId: ha, qtd: 1 }] }); }, P.ha);
    const hap = { u: 0.5, un: 'ml', prod: HA, prodId: P.ha, lote: 'H1', reg: 'Lábio superior', y: 260 }; await mapa(k, id, [hap, { ...hap, reg: 'Lábio inferior' }, hap, { u: 10, un: 'U', prod: TX, prodId: P.tx, lote: '', reg: 'Glabela' }]); const a = await ag(k, id, 'Preenchimento', { valor: 1500 }); await fin(k, a);
    const l = await ev(() => App.readProdRows($$('#modals .modal').pop(), true)); ok(l.find(x => x.produtoId === P.ha)?.qtd === 1.5, 'a quantidade é a do mapa, não a do cadastro', l); const rg = await p.inputValue(M + '[name=regiao]'); ok(/Lábio superior/.test(rg) && /Glabela/.test(rg), 'região vem do mapa', rg);
    ok(await ev(([ha, tx]) => { const q = (u, un, pr) => { DB.put('patients', { id: 'qq', nome: 'Q', ativo: true, tags: [], endereco: {} }); DB.put('facemaps', { id: 'qm', pacienteId: 'qq', data: todayISO(), pontos: [{ id: '1', v: 'frente', x: 150, y: 137, u, un, prod: DB.get('products', pr).nome, prodId: pr, lote: 'H1' }] }); return agPropostos({ id: 'qa', pacienteId: 'qq', data: todayISO(), status: 'Em atendimento', procedimentos: [DB.all('procedures').find(x => /^Preenchimento/.test(x.nome)).id] }, { recs: [], trs: [] }).find(x => x.produtoId === pr)?.qtd; }, r = [q(0.4, 'ml', ha), q(2, 'ml', ha), q(20, 'U', tx)]; DB.del('facemaps', 'qm'); DB.del('patients', 'qq'); return r.join(); }, [P.ha, P.tx]) === '1,2,0.2', 'seringa aberta conta inteira; toxina conta o que foi aplicado');
    let t = await p.innerText(M + '[data-falta]'); ok(/Toxina Botulínica/.test(t) && /Ácido Hialurônico/.test(t) && /Anamnese/.test(t), 'cobra o termo do que foi aplicado, não só do que estava marcado', t); ok(await p.locator(M + '[data-semlote]').count() === 1 && !/: sem o lote/.test(t), 'lote que falta aparece uma vez', t); await k.foto('mapadia');
    ok(/Vai lançar.*1\.500,00 recebido · Pix/s.test(await p.innerText(M + '[data-resumo-pag]')), 'o dinheiro aparece ao lado do botão', await p.innerText(M + '[data-resumo-pag]')); await p.fill(M + '[name=descricao]', 'Feito.'); await p.selectOption(M + '[name=pago]', '0'); ok(/a receber/.test(await p.innerText(M + '[data-resumo-pag]')), 'e acompanha a mudança');
    await conclui(k); t = await p.innerText('body'); ok(/Atendimento finalizado · R\$\s1\.500,00 a receber · Pix/.test(t), 'o aviso final diz valor e forma', t.slice(-400));
    t = await ev(id => Docs.avisoFaltantes(pac(id)), id); ok(/Toxina Botulínica/.test(t) && /feito em/.test(t) && (t.match(/mr-aviso/g) || []).length === 2, 'depois de atendido, a falta dos termos continua à vista', t); await k.fim();
  },
  async odontologia() {
    const k = await ini(), { p, ev } = k, id = await k.novo(); await ev(id => { Odo.muda(id, [16, 26], (e, n) => { e.faces.O = 'carie'; if (n === 16) e.faces.M = 'carie'; }, 'teste'); }, id); const a = await ag(k, id, 'Restauração em resina', { valor: 280 }), faces = n => ev(([id, n]) => Object.values(Odo.le(pac(id).odontograma[n]).faces), [id, n]); ok((await faces(16)).filter(x => x === 'carie').length === 2, 'cárie marcada', await faces(16)); await fin(k, a);
    ok(/Anamnese não preenchida/.test(await p.innerText(M + '[data-falta]')), 'restauração sem anamnese também lembra'); const od = p.locator(M + '[data-odo]'); ok(!(await od.isVisible()), 'sem dente, não pergunta do odontograma'); await p.fill(M + '[name=regiao]', '16'); ok(await od.isVisible() && /: 16/.test(await od.innerText()) && /quais faces/.test(await od.innerText()), 'com o dente, oferece marcar e pergunta as faces'); for (const c of await od.locator('[data-face]').all()) await c.check({ force: true }); await k.foto('odonto'); await p.fill(M + '[name=descricao]', 'Feito.');
    await conclui(k); const x = [await faces(16), await faces(26)]; ok(!x[0].includes('carie') && x[0].includes('restauracao') && x[1].includes('carie'), 'o 16 fica restaurado e o 26 continua', x);
    await k.ir('paciente/' + id + '/evolucao'); ok(await p.locator('button:visible', { hasText: 'Nova evolução' }).count() === 1, 'um botão só de nova evolução', await p.locator('button:visible', { hasText: 'Nova evolução' }).count()); await k.foto('evolucao'); await k.fim();
  },
  async periograma() {
    const k = await ini(), { ev } = k; const r = await ev(() => { const c = d => { const x = Perio.calc(d); return [x.psg === null ? null : +x.psg.toFixed(1), x.sg, x.nsg, x.npl, x.sgViu, x.med, x.sitios]; }, N = null, m = { ps: [3, 2, 3, N, N, N], mg: [], sg: [0, 0, 0, 0, 0, 0], pl: [] }; const d = { 18: m, 17: { ...m, sg: [1, 0, 0, 0, 0, 0] }, 16: m }; return [c({ d }), c({ d: { 18: { ps: [3, 3, 3, 3, 3, 3], sg: [1], pl: [] } } }), c({ d: { 18: { ps: [], sg: [1, 0, 0, 0, 0, 0], pl: [], av: true } } }), c({ d: { 18: m }, avaliou: { sg: 3 } }), c({ d: { 18: m, 17: m }, avaliou: { sg: 3 } }), c({ d: { 18: m, 17: m }, avaliou: { sg: true } })]; });
    ok(r[0][0] === 11.1 && r[0][2] === 9 && r[1][2] === 6 && r[2][2] === 6, 'sangramento sobre os sítios examinados', r); ok(r[3][4] === true && r[4][4] === false && r[5][4] === true, '“avaliei: sem sangramento” vale para o que existia na hora', r); await k.fim();
  },
  // iPhone: o clique do mesmo toque não pode cair no botão que foi parar debaixo do dedo
  async toque() {
    const k = await ini('iphone'), { p, ev } = k, P = await produtos(k), id = await k.novo(); await ev(id => Face.edit(id), id); await k.pausa(500); await p.locator(M + `[data-prod="${TX}"]`).tap(); await k.pausa(300);
    for (const [x, y] of [[192, 104], [150, 137], [192, 260], [240, 180]]) { await ev(() => $('#modals [data-palco]').scrollIntoView({ block: 'center' })); await k.pausa(150); const n = await ev(() => document.querySelectorAll('#modals [data-pts] .pt').length), b = await p.locator(M + '.ce-svg').first().boundingBox(); await p.touchscreen.tap(b.x + x / 384 * b.width, b.y + y / 390 * b.height); await k.pausa(800);
      const v = await ev(() => [$('#modals [data-pin] [data-k=prod]')?.value, document.activeElement?.dataset?.k, document.querySelectorAll('#modals [data-pts] .pt').length, $('#modals [data-pin] [data-k=u]')?.getBoundingClientRect().top]); ok(v[0] === TX && v[2] === n + 1 && (n > 0 || v[1] === 'u' && v[3] > 0 && v[3] < 700), `ponto ${x},${y}: o produto escolhido fica${n ? '' : ', e o campo da quantidade está à vista'}`, v); if (x === 192 && y === 104) await k.foto('toque'); await p.keyboard.type('4'); await k.pausa(150); }
    ok(await ev(() => $$('#modals [data-pts] .pt').length) === 4 && !/Bioestimulador|Hialurônico/.test(await p.innerText(M + '[data-tot]')), 'os quatro pontos ficam com a toxina', await p.innerText(M + '[data-tot]'));
    await k.fim();
  },
  async atestado() {
    const k = await ini(), { p, ev } = k, id = await k.novo(); await ev(id => { Rasc.limpar(); Docs.edit(null, id, 'atestado'); }, id); await k.pausa(200); const c = p.locator(M + '[data-cidbox]'); ok(!(await c.isVisible()), 'CID só aparece com o consentimento'); await p.check(M + '[data-cidok]'); await k.pausa(150); ok(await c.isVisible(), 'e aparece quando marca'); await k.fim();
  },
};
(async () => { const so = process.argv[3] || '', nomes = so ? so.split(',') : Object.keys(B); for (const n of nomes) { console.log('— ' + n); try { await B[n](); } catch (e) { ok(false, n + ': parou', e.message.slice(0, 600)); } } console.log(falhas ? falhas + ' FALHA(S)' : 'IPAD RODADA 4 OK'); process.exit(falhas ? 1 : 0); })();
