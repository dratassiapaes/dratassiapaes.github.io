// Quarta rodada: a evolução acompanha o mapa que mudou ou sumiu, cada termo só com o seu produto, produto errado se corrige, alergia sem pergunta à toa.
// uso: node test/prontuario-rodada4.js <pastaDaBuild> [bloco,bloco] [pastaFotos]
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
const pontoEm = async (k, x, y) => { const c = await k.ev(([x, y]) => { const s = $('#modals .ce-mod [data-palco] svg, #modals [data-palco] svg'); s.scrollIntoView({ block: 'center' }); const q = new DOMPoint(x, y).matrixTransform(s.getScreenCTM()); return [q.x, q.y]; }, [x, y]); await k.p.mouse.click(...c); await k.pausa(120); };
const TX = 'Toxina Quatro 100U', HA = 'Hialurônico Quatro 1ml';
const produtos = k => k.ev(([TX, HA]) => { const v = (n, c, u, l) => DB.put('products', { nome: n, categoria: c, unidade: u, minimo: 0, custo: 1, ativo: true, lotes: l.map(x => ({ lote: x, validade: addDays(todayISO(), 90), qtd: 5 })) }).id; return { tx: v(TX, 'Toxina botulínica', 'frasco', ['T1', 'T2']), ha: v(HA, 'Ácido hialurônico', 'seringa', ['H1', 'H2']) }; }, [TX, HA]);
const mapa = (k, id, pts, bx = []) => k.ev(([id, pts, bx]) => { const f = DB.put('facemaps', { pacienteId: id, data: todayISO(), criadoEm: new Date().toISOString(), pontos: pts.map(x => ({ id: uid(), v: 'frente', x: 150, y: 137, ...x })) }); if (bx.length) Face.baixarMapa(f.id, bx); return f.id; }, [id, pts, bx]);
const evol = (k, id, fm, o = {}) => k.ev(([id, fm, o]) => DB.put('records', { pacienteId: id, data: todayISO(), criadoEm: new Date().toISOString(), descricao: 'Aplicação.', profissional: 'Dra. Teste', procedimentos: [], produtos: fm ? Pront.mapaProds(DB.get('facemaps', fm)) : [], ...o }).id, [id, fm, o]);
const rec = (k, i) => k.ev(i => DB.get('records', i), i), qt = (k, p, l) => k.ev(([p, l]) => sum((DB.get('products', p).lotes || []).filter(x => x.lote === l), 'qtd'), [p, l]);
const B = {
  // mapa excluído ou anulado
  async sumiu() {
    const k = await ini(), { p, ev } = k, P = await produtos(k), pt = { u: 8, un: 'U', prod: TX, prodId: P.tx, lote: 'T1', reg: 'Glabela' }, bx = [{ produtoId: P.tx, qtd: 1, lote: 'T1' }];
    const exclui = async (fm, dev) => { await ev(fm => Face.edit(DB.get('facemaps', fm).pacienteId, fm), fm); await k.pausa(150); await p.locator(M + '.modal-f button', { hasText: /^\s*$/ }).first().click().catch(() => {}); if (!(await p.locator(M + '.modal-h h2', { hasText: 'Excluir' }).count())) await p.locator(M + '.modal-f button').first().click(); await k.pausa(150); if (dev) await p.check(M + '[name=devolve]'); await k.bt('Excluir'); await k.pausa(700); };
    let id = await k.novo(), fm = await mapa(k, id, [pt], bx), r = await evol(k, id, fm); ok((await rec(k, r)).produtos.length === 1 && await qt(k, P.tx, 'T1') === 4, 'evolução cita o produto do mapa');
    await exclui(fm, true); let x = await rec(k, r); ok(!x.produtos.length && x.historico?.length && await qt(k, P.tx, 'T1') === 5, 'mapa excluído com devolução: o produto sai da evolução aberta', x); ok(/saiu da evolução/.test(await p.innerText('body')), 'e o app avisa'); await k.foto('sumiu');
    id = await k.novo(); fm = await mapa(k, id, [pt], bx); r = await evol(k, id, fm); await exclui(fm, false); x = await rec(k, r); ok(x.produtos.length === 1 && /continua citando/.test(await p.innerText('body')), 'saída mantida: o produto fica e o app avisa', x.produtos);
    id = await k.novo(); fm = await mapa(k, id, [pt], bx); r = await evol(k, id, fm, { trancado: true, assinaturaProf: 'data:image/png;base64,x' }); await ev(fm => Face.anular(fm), fm); await p.fill(M + '[name=motivo]', 'Paciente errado'); await p.check(M + '[name=devolver]'); await k.bt('Anular'); await k.pausa(900); x = await rec(k, r); ok(x.produtos.length === 1 && /já está assinada e ainda cita o que veio do mapa anulado/.test(await p.innerText('body')), 'assinada não muda e oferece adendo', await p.innerText('body').then(t => t.slice(-300)));
    await k.fim();
  },
  // cada termo e cada modelo só com o que é dele
  async regioes() {
    const k = await ini(), { p, ev } = k, P = await produtos(k), id = await k.novo(); await mapa(k, id, [{ u: 12, un: 'U', prod: TX, prodId: P.tx, lote: 'T1', reg: 'Glabela' }, { u: 0.5, un: 'ml', prod: HA, prodId: P.ha, lote: 'H1', reg: 'Lábio superior', y: 260 }]);
    const termo = async t => { await k.limpa(); await ev(([id, t]) => { Rasc.limpar(); Docs.edit(null, id, t); }, [id, t]); await k.pausa(200); return ev(() => $$('#modals .overlay:last-child input, #modals .overlay:last-child textarea').map(i => i.value).filter(v => /^(Glabela|Lábio)/.test(v)).join('|')); };
    ok(await termo('tcle_toxina') === 'Glabela', 'termo de toxina: só a região da toxina', await termo('tcle_toxina')); ok(await termo('tcle_preench') === 'Lábio superior', 'termo de preenchimento: só a do preenchedor', await termo('tcle_preench')); ok(await termo('tcle_bio') === '', 'termo de produto que não foi usado: em branco');
    await k.limpa(); await ev(id => App.editRecord(id), id); await k.pausa(150); await p.selectOption(M + '[data-todos]', 'ev_toxina'); await k.pausa(100); let t = await ev(() => $$('#modals [data-mod-box] input, #modals [data-mod-box] textarea').map(i => i.value).join('|')); ok(/Glabela 12 U/.test(t) && !/Lábio/.test(t), 'modelo de toxina não mistura o preenchedor', t); await k.foto('modelo');
    // modelo aberto e já respondido pelo mapa: Salvar aproveita, sem perguntar pela descrição vazia
    await k.bt('Salvar'); await k.pausa(200); const r = await ev(id => DB.all('records').find(r => r.pacienteId === id), id); ok(/Glabela 12 U/.test(r?.descricao || ''), 'Salvar aproveita o modelo já preenchido', r || await k.texto());
    ok(await ev(() => { const pt = (prod, un) => ({ prod, un, reg: prod }), n = (l, c) => Face.pontosDe(l, c).map(x => x.reg).join(); return [n([pt('Marca X', 'ml')], 'preench'), n([pt('Marca X', 'ml'), pt('Botox', 'U')], 'preench'), n([pt('Botox', 'U'), pt('Sculptra', 'ml')], ''), n([pt('Botox', 'U')], '')].join('|'); }) === 'Marca X|||Botox', 'produto desconhecido só entra quando não há outro tipo');
    await k.fim();
  },
  // produto errado na evolução: tirar e pôr o certo
  async corrigir(vp = 'ipad') {
    const k = await ini(vp), { p, ev } = k, P = await produtos(k), id = await k.novo();
    await ev(id => App.editRecord(id), id); await p.fill(M + '[name=descricao]', 'Aplicação.'); await ev(P => App.addProdRow($$('#modals .overlay').pop(), { produtoId: P.tx, lote: 'T1', qtd: 1 }), P); await k.bt('Salvar'); await k.pausa(200); const r = await ev(id => DB.all('records').find(r => r.pacienteId === id).id, id); ok(await qt(k, P.tx, 'T1') === 4, 'saiu do lote T1');
    const abre = async () => { await k.limpa(); await ev(([id, r]) => App.editRecord(id, r), [id, r]); await k.pausa(150); }; await abre(); await p.locator(M + '[data-tira-prod]').click(); ok(/volta ao estoque quando você salvar/.test(await p.innerText(M + '[data-tem]')) && await qt(k, P.tx, 'T1') === 4, 'diz o que vai acontecer, sem mexer ainda'); await k.foto('tirar');
    await p.locator(M + '[data-tira-prod]').click(); ok(!/volta ao estoque/.test(await p.innerText(M + '[data-tem]')), 'Manter desfaz'); await p.locator(M + '[data-tira-prod]').click();
    await ev(P => App.addProdRow($$('#modals .overlay').pop(), { produtoId: P.tx, lote: 'T2', qtd: 1 }), P); await k.bt('Salvar'); await k.pausa(250); const x = await rec(k, r); ok(!/já baixado/.test(await k.texto()), 'trocar não pergunta por baixa repetida', await k.texto());
    ok(x.produtos.length === 1 && x.produtos[0].lote === 'T2' && await qt(k, P.tx, 'T1') === 5 && await qt(k, P.tx, 'T2') === 4 && x.historico.some(h => (h.campos || []).some(c => /T1/.test(c.de) && /T2/.test(c.para))), 'produto trocado, estoque certo e histórico guardado', [x.produtos, await qt(k, P.tx, 'T1'), await qt(k, P.tx, 'T2')]);
    // rascunho guarda o que ia sair
    await abre(); await p.locator(M + '[data-tira-prod]').click(); await p.keyboard.press('Escape'); await k.pausa(250); await abre(); ok(/volta ao estoque/.test(await p.innerText(M + '[data-tem]')) && (await rec(k, r)).produtos.length === 1, 'rascunho lembra'); await k.fim();
  },
  corrigirfone: () => B.corrigir('iphone'),
  // lote trocado no mapa depois da baixa
  async lote() {
    const k = await ini(), { p, ev } = k, P = await produtos(k), pt = { u: 1, un: 'ml', prod: HA, prodId: P.ha, lote: 'H1', reg: 'Lábio superior' }, bx = [{ produtoId: P.ha, qtd: 1, lote: 'H1' }];
    const troca = async (fm, l) => { await ev(fm => Face.edit(DB.get('facemaps', fm).pacienteId, fm), fm); await k.pausa(150); await p.locator(M + '[data-pts] .pt').first().click(); await p.fill(M + '[data-pin] [data-k=lote]', l); await k.bt('Salvar mapa'); await k.pausa(150); };
    let id = await k.novo(), fm = await mapa(k, id, [pt], bx); await troca(fm, 'H2'); ok(/Saiu:.*lote H1.*Pelo mapa:.*lote H2/s.test(await k.texto()), 'pergunta pela baixa', await k.texto()); await k.foto('lote'); await k.bt('Acertar o estoque'); await k.pausa(250);
    let f = await ev(i => DB.get('facemaps', i), fm); ok(await qt(k, P.ha, 'H1') === 5 && await qt(k, P.ha, 'H2') === 4 && f.baixas.length === 1 && f.baixas[0].lote === 'H2' && await ev(i => Stock.usadoEm(i).length === 1 && Stock.usadoEm(i)[0].lote === 'H2', fm), 'a saída muda de lote, uma vez só', [f.baixas, await qt(k, P.ha, 'H1'), await qt(k, P.ha, 'H2')]);
    await ev(fm => Face.edit(DB.get('facemaps', fm).pacienteId, fm), fm); await k.pausa(100); await p.fill(M + '[data-pin] [data-k=u]', '1').catch(() => {}); await k.bt('Salvar mapa'); ok(!/Acertar o estoque\?/.test(await k.texto()), 'salvar de novo não repete a pergunta', await k.texto()); await k.limpa();
    id = await k.novo(); fm = await mapa(k, id, [pt], bx); await troca(fm, 'H2'); await k.bt('Só no mapa'); await k.pausa(250); f = await ev(i => DB.get('facemaps', i), fm); ok(f.pontos[0].lote === 'H2' && f.baixas[0].lote === 'H1', 'só no mapa: a saída fica', f.baixas);
    await k.fim();
  },
  // pergunta de alergia só quando há o que conferir
  async receita() {
    const k = await ini(), { p, ev } = k; const solta = d => ev(d => Docs.alergiaSolta({ anamnese: { data: todayISO(), r: { alergia: { v: 'S', d } } } }), d);
    for (const d of ['Camarão', 'Frutos do mar', 'Metais', 'Alimentos', 'Cosméticos', 'poeira e ácaro', 'picada de abelha', 'Níquel, Látex', 'pelo de gato', 'Produtos de limpeza']) ok(!(await solta(d)).length, 'não pergunta: ' + d, await solta(d));
    for (const d of ['Plasil', 'não sei o nome', '', 'camarão, Plasil', 'remédio de pressão', 'corante', 'produto']) ok((await solta(d)).length === 1, 'pergunta: ' + (d || '(em branco)'), await solta(d));
    const id = await k.novo({ anamnese: { data: '2026-06-01', r: { alergia: { v: 'S', d: 'Plasil' } }, meds: [], obs: '' } }), doc = await ev(id => DB.put('documents', { pacienteId: id, data: todayISO(), tipo: 'Receituário', titulo: 'Receita', base: '', texto: '', campos: {}, itens: [{ nome: 'Paracetamol 750 mg', pos: '1 a cada 6 h' }] }).id, id);
    const pede = () => ev(async d => { const q = Docs.alergiaOk(DB.get('documents', d), 'Imprimir'); await new Promise(r => setTimeout(r, 150)); const n = $$('#modals .overlay').length; if (n) $$('#modals .overlay:last-child .modal-f button').pop().click(); return [n, await q]; }, doc);
    ok((await pede()).join() === '1,true', 'nome desconhecido pergunta uma vez'); ok((await pede()).join() === '0,true', 'e não repete na mesma receita'); await ev(d => { const x = clone(DB.get('documents', d)); x.itens[0].nome = 'Metoclopramida'; DB.put('documents', x); }, doc); ok((await pede()).join() === '1,true', 'receita mudou: pergunta de novo');
    await k.fim();
  },
  // quem assina vê tudo; correção abandonada; mapa que mudou depois
  async assinar() {
    const k = await ini(), { p, ev } = k, P = await produtos(k); let id = await k.novo(), pt = { u: 8, un: 'U', prod: TX, prodId: P.tx, lote: 'T1', reg: 'Glabela' }, fm = await mapa(k, id, [pt]), r = await evol(k, id, fm, { anestesia: 'Lidocaína 1 tubete', intercorrencias: 'Hematoma leve', regiao: 'Glabela', orientacoes: 'Não deitar' });
    await ev(r => Pront.assinar(r), r); const t = await p.innerText(M + '.mr-resumo'); ok(/T1/.test(t) && /8 U/.test(t) && /Lidocaína/.test(t) && /Hematoma/.test(t) && /Não deitar/.test(t) && /Dra. Teste/.test(t), 'quem assina vê produto, lote, anestésico e intercorrência', t); await k.foto('assinar'); await k.limpa();
    // outro aparelho corrigiu o lote enquanto a evolução era gravada
    await ev(fm => { const f = clone(DB.get('facemaps', fm)); f.pontos[0].lote = 'T9'; DB.put('facemaps', f); }, fm); await k.ir(`paciente/${id}/evolucao`); ok(await p.locator('[data-mapa-mudou]').count() === 1, 'evolução que não bate com o mapa avisa'); await k.foto('mudou'); await p.locator('[data-mapa-mudou] button').click(); await k.pausa(600); ok((await rec(k, r)).produtos[0].lote === 'T9' && !(await p.locator('[data-mapa-mudou]').count()), 'Atualizar resolve', (await rec(k, r)).produtos);
    // assinada: mapa alterado no mesmo dia sai escrito no papel do mapa
    await ev(r => { const x = clone(DB.get('records', r)); x.trancado = true; x.assinaturaProf = 'data:image/png;base64,x'; DB.put('records', x); }, r); await ev(fm => Face.edit(DB.get('facemaps', fm).pacienteId, fm), fm); await k.pausa(150); await p.locator(M + '[data-pts] .pt').first().click(); await p.fill(M + '[data-pin] [data-k=u]', '6'); await k.bt('Salvar mapa'); await k.pausa(900); ok(await ev(fm => /depois de assinada a evolução/.test(Face.corpo(DB.get('facemaps', fm))), fm), 'o papel do mapa diz que mudou depois', await ev(fm => DB.get('facemaps', fm).historico, fm));
    await k.limpa(); await ev(() => refresh()); ok(await p.locator('[data-mapa-mudou]').count() === 1 && await p.locator('[data-mapa-mudou] button', { hasText: 'Fazer adendo' }).count() === 1, 'assinada oferece adendo'); await ev(r => { const x = clone(DB.get('records', r)); x.adendos = [{ id: 'z', em: new Date(Date.now() + 1000).toISOString(), autor: 'x', texto: 'Foram 6 U.' }]; DB.put('records', x); refresh(); }, r); ok(!(await p.locator('[data-mapa-mudou]').count()), 'com o adendo, o aviso some');
    // correção começada e abandonada
    id = await k.novo(); r = await ev(id => DB.put('records', { pacienteId: id, data: addDays(todayISO(), -1), criadoEm: addDays(todayISO(), -1) + 'T12:00:00.000Z', descricao: 'Ontem.', procedimentos: [], produtos: [] }).id, id); await ev(([id, r]) => App.editRecord(id, r, 'faltou o dente'), [id, r]); await k.pausa(100); await p.fill(M + '[name=descricao]', 'Ontem, dente 11.'); await p.keyboard.press('Escape'); await k.pausa(300); await k.limpa(); await ev(r => Pront.sobra(DB.get('records', r)), r); const s = await k.texto(); ok(/começado a corrigir.*fechou sem salvar/s.test(s) && !/terminou antes/.test(s), 'correção abandonada diz a verdade', s); await k.bt('Continuar a correção'); await k.pausa(200); ok(await p.inputValue(M + '[name=descricao]') === 'Ontem, dente 11.', 'e continua de onde parou');
    await k.fim();
  },
};
(async () => { for (const n of (process.argv[3] || Object.keys(B).join(',')).split(',')) { console.log('— ' + n); await B[n]().catch(e => { falhas++; console.log('✗', n, 'parou', e.message.split('\n').slice(0, 4).join(' | '), (e.stack || '').split('\n').filter(l => /rodada3/.test(l))[0] || ''); }); } console.log(falhas ? falhas + ' falha(s)' : 'RODADA 3 OK'); process.exit(falhas ? 1 : 0); })();
