// Quarta rodada, dados: aparelho cheio, troca de nuvem, união com três aparelhos, saída, cópias. uso: node test/dados-rodada4.js <pastaDaBuild> [bloco]
const { abrir, criarNuvem } = require('./harness'); const [, , dir = '.', so = ''] = process.argv; let ruins = 0;
const ok = (c, m, x) => { if (!c) ruins++; console.log(c ? '  ✓' : '  ✗', m, c || x === undefined ? '' : JSON.stringify(x).slice(0, 900)); };
const P = { ativo: true, tags: [], endereco: {} }, novo = (nuvem, x = {}) => abrir({ dir, nuvem, demo: false, ...x });
const sinc = t => t.page.evaluate(async () => { for (let i = 0; i < 60 && Cloud.busy; i++) await new Promise(r => setTimeout(r, 100)); await Cloud.gravado(); await Cloud.sync({ forcar: true }); await Cloud.contar(); return Cloud.status; });
const store = (t, s) => t.page.evaluate(s => DB.req(DB.db.transaction(s).objectStore(s).getAll()), s), quieta = t => t.page.evaluate(() => { Cloud.soon = () => {}; });
const entrar = async t => { const p = t.page; await p.waitForSelector('.gate [name=senha]'); await p.fill('.gate [name=email]', t.nuvem.email); await p.fill('.gate [name=senha]', t.nuvem.senha); await p.click('.gate [type=submit]'); await p.waitForSelector('.gate', { state: 'detached', timeout: 20000 }); };
// aparelho cheio: a transação com algo maior que a folga é desfeita no fim, como faz o navegador
const cheio = (t, folga) => t.page.evaluate(folga => { window.__put ||= IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = folga ? function (x, ...k) { const r = window.__put.call(this, x, ...k), tx = this.transaction; if (JSON.stringify(x).length > folga) r.addEventListener('success', () => { Object.defineProperty(tx, 'error', { get: () => new DOMException('Quota exceeded', 'QuotaExceededError') }); tx.abort(); }); return r; } : window.__put; }, folga);
const fim = async (...ts) => { for (const t of ts) { const e = t.erros.filter(x => !/QuotaExceeded/.test(x)); ok(!e.length, 'sem erros na página', e.map(x => x.slice(0, 200))); await t.fechar(); } };
const blocos = {
  // a edição não coube aqui e outro aparelho mudou o mesmo cadastro
  async editacheio() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), b = await novo(nuvem), v = t => t.page.evaluate(() => [pac('p1').celular, (pac('p1').obs || '').length]);
    await a.page.evaluate(P => DB.put('patients', { id: 'p1', nome: 'Ana', obs: '', celular: '1', ...P }), P); await sinc(a); await sinc(b); await quieta(a);
    await b.page.evaluate(() => { const p = clone(pac('p1')); p.celular = '2'; DB.put('patients', p); }); await sinc(b);
    await cheio(a, 300000); await a.page.evaluate(() => { const p = clone(pac('p1')); p.obs = 'x'.repeat(900000); DB.put('patients', p); }); await a.page.waitForTimeout(700); ok(/não salva no aparelho/.test(await a.page.evaluate(() => Cloud.situacao()[1])), 'avisa que não coube');
    await sinc(a); let x = await v(a); ok(x[0] === '2' && x[1] === 900000, 'as duas edições somadas no aparelho cheio', x); ok(JSON.parse(JSON.stringify(nuvem.rows.find(r => r.id === 'p1').data)).obs.length === 900000, 'e na nuvem');
    await cheio(a, 0); await sinc(a); await sinc(b); x = [await v(a), await v(b)]; ok(x.every(y => y[0] === '2' && y[1] === 900000), 'com espaço de novo, igual nos dois', x); await fim(a, b);
  },
  // a mesma informação mudada nos dois, com um deles cheio: ninguém some sem aviso
  async mesmocampo() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), b = await novo(nuvem); await a.page.evaluate(P => DB.put('patients', { id: 'p1', nome: 'Ana', obs: 'o', celular: '1', ...P }), P); await sinc(a); await sinc(b); await quieta(a);
    await b.page.evaluate(() => { const p = clone(pac('p1')); p.celular = '2'; DB.put('patients', p); }); await sinc(b); await cheio(a, 300000); await a.page.evaluate(() => { const p = clone(pac('p1')); p.celular = '3'; p.obs = 'y'.repeat(900000); DB.put('patients', p); }); await a.page.waitForTimeout(500); await sinc(a);
    const c = await store(a, 'conflitos'); ok(c.some(x => x.campos?.some(f => f.p[0] === 'celular' && [f.ficou, f.saiu].sort().join() === '2,3')), 'o valor que ficou de fora vai para conferência', c); await cheio(a, 0); await fim(a, b);
  },
  // sem espaço para o que chega: o resto entra e o que foi feito aqui sai
  async recebecheio() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), b = await novo(nuvem); await sinc(a); await sinc(b); await quieta(a); await cheio(a, 300000);
    await b.page.evaluate(P => { DB.put('photos', { id: 'grande', pacienteId: 'z', img: 'data:image/png;base64,' + 'A'.repeat(1500000) }); DB.put('patients', { id: 'p2', nome: 'Feito no outro', ...P }); }, P); await sinc(b);
    await a.page.evaluate(P => { DB.put('patients', { id: 'p1', nome: 'Feito aqui', ...P }); }, P); await a.page.waitForTimeout(300); await sinc(a);
    ok(nuvem.rows.some(r => r.id === 'p1'), 'o que foi feito aqui chega à nuvem'); ok(await a.page.evaluate(() => !!pac('p2')), 'o pequeno que veio de fora entra'); let s = await a.page.evaluate(() => Cloud.situacao().join()); ok(/Memória deste aparelho cheia/.test(s), 'a situação diz o motivo', s);
    await a.page.evaluate(() => Cloud.painel()); await a.page.waitForTimeout(200); const t = await a.page.innerText('.modal'); ok(/continua indo para a nuvem/.test(t) && !/quota/i.test(t), 'painel explica em português', t); await a.page.evaluate(() => UI.closeAll?.());
    await a.page.reload(); await a.page.waitForFunction(() => typeof Cloud !== 'undefined' && Cloud.sess && $('#main'), null, { timeout: 8000 }).catch(() => {}); await sinc(a); ok((await store(a, 'photos')).length === 1 && await a.page.evaluate(() => !Cloud.meta.refazer?.length && Cloud.situacao()[0] === 'ok'), 'com espaço, a foto que faltava chega sozinha', await a.page.evaluate(() => [Cloud.meta.refazer, Cloud.situacao()])); await fim(a, b);
  },
  // exclusão feita sem internet, ainda por enviar, na hora da troca de nuvem
  async exclusao() {
    const nuvem = criarNuvem('supabase'), a = await novo(nuvem), b = await novo(nuvem); await a.page.evaluate(P => { DB.put('patients', { id: 'p1', nome: 'Ana', ...P }); DB.put('transactions', { id: 't1', tipo: 'receita', valor: 500, descricao: 'x', vencimento: todayISO(), pagoEm: todayISO() }); }, P); await sinc(a); await sinc(b);
    await a.ctx.setOffline(true); await a.page.evaluate(() => { Cloud.sync = async () => {}; Cloud.soon = () => {}; DB.del('patients', 'p1'); DB.del('transactions', 't1'); }); await a.page.waitForTimeout(300); await a.ctx.setOffline(false);
    nuvem.tipo = 'firebase'; for (const t of [a, b]) { t.serve.tipo = 'firebase'; await t.page.reload(); await entrar(t); await sinc(t); } await sinc(a); await sinc(b);
    for (const t of [a, b]) { const x = await t.page.evaluate(() => [!!pac('p1'), !!DB.get('transactions', 't1')]); ok(!x[0] && !x[1], 'excluído não volta com a troca de nuvem', x); } await fim(a, b);
  },
  // o navegador apagou o banco e deixou o resto
  async bancosumiu() {
    const a = await novo(criarNuvem('firebase')), p = a.page; await p.evaluate(P => DB.put('patients', { id: 'p1', nome: 'Ana', ...P }), P); await sinc(a); await p.goto(a.url + 'icon-180.png');
    await p.evaluate(() => new Promise((r, e) => { const q = indexedDB.deleteDatabase('clinica-studio'); q.onsuccess = r; q.onerror = e; q.onblocked = () => e(new Error('preso')); })); await p.goto(a.url); await p.waitForSelector('.gate'); const t = await p.innerText('.gate'); ok(!/mudou de nuvem/.test(t) && /Entre de novo/.test(t), 'pede para entrar de novo, sem falar em troca de nuvem', t);
    await entrar(a); await sinc(a); ok(await p.evaluate(() => pac('p1')?.nome) === 'Ana', 'e os dados voltam da nuvem'); await fim(a);
  },
  // A une dois cadastros; B e C tinham mexido, sem internet, no que saiu
  async tres() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), b = await novo(nuvem), c = await novo(nuvem);
    await a.page.evaluate(P => { DB.put('patients', { id: 'f1', nome: 'Marina Souza', celular: '', ...P }); DB.put('patients', { id: 's1', nome: 'Marina Sousa', celular: '91911111111', email: 'velho@x.com', ...P }); }, P); for (const t of [a, b, c]) await sinc(t); await b.ctx.setOffline(true); await c.ctx.setOffline(true);
    await b.page.evaluate(() => { const p = clone(pac('s1')); p.celular = '91922222222'; p.email = 'novo@x.com'; DB.put('patients', p); }); await c.page.evaluate(() => { const p = clone(pac('s1')); p.obs = 'Prefere manhã'; DB.put('patients', p); });
    await a.page.evaluate(() => Pacs.unir('f1', 's1')); await sinc(a); await b.ctx.setOffline(false); await sinc(b); await sinc(a); await c.ctx.setOffline(false); for (const t of [c, a, b, c]) await sinc(t);
    for (const t of [a, c]) { const x = await t.page.evaluate(() => DB.all('patients').map(p => [p.id, p.celular, p.email, /Prefere manhã/.test(p.obs)].join())); ok(x.join('|') === 'f1,91922222222,novo@x.com,true', 'telefone e e-mail novos ficam, e a observação do terceiro entra', x); } await fim(a, b, c);
  },
  // cobrança lançada sem internet para quem já tinha sido excluído
  async semnome() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), b = await novo(nuvem); await a.page.evaluate(P => DB.put('patients', { id: 'p1', nome: 'Ana Devedora', ...P }), P); await sinc(a); await sinc(b); await b.ctx.setOffline(true);
    await b.page.evaluate(() => DB.put('transactions', { id: 't1', pacienteId: 'p1', tipo: 'receita', valor: 900, descricao: 'Lente', vencimento: todayISO() })); await a.page.evaluate(() => DB.del('patients', 'p1')); await sinc(a); await b.ctx.setOffline(false); for (const t of [b, a, b]) await sinc(t);
    for (const t of [a, b]) ok(await t.page.evaluate(() => !pac('p1') && DB.get('transactions', 't1')?.pacienteNome) === 'Ana Devedora', 'a cobrança fica com o nome', await t.page.evaluate(() => DB.get('transactions', 't1')));
    const n = (await store(a, 'conflitos')).length + (await store(b, 'conflitos')).length; ok(n === 1, 'e avisa uma vez', n); const t = (await store(b, 'conflitos')).length ? b : a; await t.page.evaluate(() => Cloud.painel()); await t.page.waitForTimeout(200); ok(/já tinha sido excluído em outro/.test(await t.page.innerText('.modal')), 'o painel explica'); await fim(a, b);
  },
  // sair removendo os dados com alterações por conferir
  async saida() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), b = await novo(nuvem), p = b.page, poe = (t, o) => t.page.evaluate(o => { const p = clone(pac('p1')); p.obs = o; DB.put('patients', p); }, o); await a.page.evaluate(P => DB.put('patients', { id: 'p1', nome: 'Ana', obs: 'o', ...P }), P); await sinc(a); await sinc(b);
    await b.ctx.setOffline(true); await poe(b, 'Texto de B'); await a.page.waitForTimeout(50); await poe(a, 'Texto de A'); await sinc(a); await b.ctx.setOffline(false); await sinc(b); ok((await store(b, 'conflitos')).length === 1, 'há o que conferir');
    const sai = async () => { await p.evaluate(() => App.cloudLogout()); await p.click('.modal label:has([name=limpa])'); await p.click('.modal-f .primary'); await p.waitForTimeout(700); }; await sai(); const t = await p.innerText('#modals .overlay:last-child'); ok(/para conferir/.test(t), 'pergunta antes de apagar', t);
    await p.click('#modals .overlay:last-child button:has-text("Voltar e conferir")'); await p.waitForTimeout(500); ok(/Alterações para conferir/i.test(await p.innerText('#modals')) && (await store(b, 'conflitos')).length === 1 && await p.evaluate(() => !!Cloud.sess), 'voltar abre a conferência e nada se perde', await p.innerText('#modals')); await fim(a, b);
  },
  // cópias: as suas não somem por causa das do app, e a recém-feita sempre fica
  async copias() {
    const a = await novo(criarNuvem('firebase')), p = a.page; await p.evaluate(P => DB.put('patients', { id: 'p1', nome: 'Ana', ...P }), P); await p.waitForTimeout(200);
    const r = await p.evaluate(async () => { const D = Date.now, tx = () => DB.db.transaction('copias', 'readwrite'), lista = () => CfgCopias.todas().then(l => l.map(c => c.motivo)); for (let i = 0; i < 4; i++) { Date.now = () => D() + 4e10 + i; await CfgCopias.criar('Feita por você', true); } Date.now = D; const t = tx(), s = t.objectStore('copias'); (await DB.req(s.getAll())).filter(x => x.id.startsWith('c-x')).forEach((x, i) => s.put({ ...x, quando: '2028-01-0' + (i + 1) + 'T10:00:00Z' })); await DB.done(t); const id = await CfgCopias.criar('Antes de recuperar', true), l = await lista(); return [l.filter(x => x === 'Feita por você').length, l.includes('Antes de recuperar'), !!(await DB.req(DB.db.transaction('copias').objectStore('copias').get(id)))]; });
    ok(r[0] === 3 && r[1] && r[2], 'relógio adiantado não derruba a cópia de antes de recuperar', r); await fim(a);
  },
};
(async () => { for (const [n, f] of Object.entries(blocos)) if (!so || so === '-' || so.split(',').includes(n)) { console.log(n); await f(); } console.log(ruins ? ruins + ' problema(s)' : 'TUDO OK'); process.exit(ruins ? 1 : 0); })().catch(e => { console.log('  ✗ parou:', e.message.slice(0, 500)); process.exit(1); });
