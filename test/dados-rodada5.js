// Quinta rodada, dados: a troca de nuvem com aparelhos em momentos diferentes, aparelho novo entrando primeiro, entrar depois, senha esquecida, recuperação em aparelho vazio.
// uso: node test/dados-rodada5.js <pastaDaBuild> [bloco]
const { abrir, criarNuvem } = require('./harness'), fs = require('fs'), os = require('os'), path = require('path'), { execSync } = require('child_process'); const [, , dir = '.', so = ''] = process.argv; let ruins = 0;
const ok = (c, m, x) => { if (!c) ruins++; console.log(c ? '  ✓' : '  ✗', m, c || x === undefined ? '' : JSON.stringify(x).slice(0, 900)); };
const P = { ativo: true, tags: [], endereco: {} }, novo = (nuvem, x = {}) => abrir({ dir, nuvem, demo: false, ...x });
const sinc = t => t.page.evaluate(async () => { for (let i = 0; i < 200 && Cloud.busy; i++) await new Promise(r => setTimeout(r, 30)); if (Cloud.gravado) await Cloud.gravado(); await Cloud.sync({ forcar: true }); await new Promise(r => setTimeout(r, 150)); return Cloud.status; });
const store = (t, s) => t.page.evaluate(s => DB.req(DB.db.transaction(s).objectStore(s).getAll()), s), pende = t => t.page.evaluate(() => Cloud.pendentes);
const preenche = async t => { const p = t.page; await p.waitForSelector('.gate [name=senha]'); await p.fill('.gate [name=email]', t.nuvem.email); await p.fill('.gate [name=senha]', t.nuvem.senha); await p.click('.gate [type=submit]'); };
const entrar = async t => { await preenche(t); await t.page.waitForSelector('.gate', { state: 'detached', timeout: 20000 }); };
const troca = async t => { t.serve.dir = dir; t.serve.tipo = 'firebase'; await t.page.reload(); }, muda = async t => { await troca(t); await entrar(t); await t.page.waitForTimeout(400); await sinc(t); };
const fim = async (...ts) => { for (const t of ts) { ok(!t.erros.length, 'sem erros na página', t.erros.map(x => x.slice(0, 200))); await t.fechar(); } };
// a versão que está no ar, tirada do histórico
let pastaNoAr; const noAr = () => { if (!pastaNoAr) { pastaNoAr = fs.mkdtempSync(path.join(os.tmpdir(), 'noar5-')); fs.writeFileSync(pastaNoAr + '/index.html', execSync('git show 33d4d3d:index.html', { cwd: __dirname, maxBuffer: 1e8 })); } return pastaNoAr; };
const ana = t => t.page.evaluate(P => { DB.put('patients', { id: 'p1', nome: 'Ana', celular: '911', obs: '', ...P }); DB.put('appointments', { id: 'a1', pacienteId: 'p1', data: '2027-01-05', hora: '10:00', duracao: 30, status: 'Agendado', obs: '', procedimentos: [] }); }, P);
const mexe = (t, col, id, o) => t.page.evaluate(([col, id, o]) => DB.put(col, { ...clone(DB.get(col, id)), ...o }), [col, id, o]);
const campos = async t => (await store(t, 'conflitos')).flatMap(c => (c.campos || []).map(f => `${c.oid}.${f.p[0]}:${[f.ficou, f.saiu].sort().join('/')}`)).sort().join();
const minha = t => t.page.evaluate(() => [!!S().pin, S().formas[3].taxa, S().metaMensal, S().clinica.documento, S().clinica.telefone, DB.all('procedures').length, DB.all('procedures').filter(p => p.nome.startsWith('Restauração em resina')).map(p => p.preco).join(), DB.all('patients').length].join('|'));
const blocos = {
  // B mandou uma alteração para a nuvem anterior depois que A já tinha passado para a nova: não pode sumir calada
  async atrasado() {
    for (const antiga of [true, false]) {
      const nuvem = criarNuvem('supabase'), op = antiga ? { dir: noAr() } : {}, a = await novo(nuvem, op); await ana(a); await sinc(a); const b = await novo(nuvem, op); await sinc(b); nuvem.tipo = 'firebase'; await muda(a);
      await mexe(b, 'patients', 'p1', { celular: '922' }); await mexe(b, 'appointments', 'a1', { data: '2027-01-12' }); await sinc(b); await mexe(a, 'patients', 'p1', { obs: 'Prefere manhã' }); await mexe(a, 'appointments', 'a1', { obs: 'trazer exame' }); await sinc(a); await muda(b); await sinc(a); await sinc(b);
      const c = await campos(b), n = antiga ? 'versão no ar' : 'versão nova'; ok(/p1\.celular:911\/922/.test(c) && /a1\.data:2027-01-05\/2027-01-12/.test(c), `${n}: telefone e data trocados em B aparecem para conferir`, c);
      for (const t of [a, b]) ok(await t.page.evaluate(() => pac('p1').obs === 'Prefere manhã' && DB.get('appointments', 'a1').obs === 'trazer exame'), `${n}: o texto escrito em A não é trocado por vazio`, await t.page.evaluate(() => pac('p1'))); await fim(a, b);
    }
  },
  // B não mandou nada depois: as duas alterações se juntam sozinhas, sem pergunta
  async emdia() {
    const nuvem = criarNuvem('supabase'), a = await novo(nuvem); await ana(a); await sinc(a); const b = await novo(nuvem); await sinc(b); await b.page.evaluate(() => { Cloud.sync = async () => {}; }); await mexe(b, 'patients', 'p1', { celular: '922' }); await b.page.waitForTimeout(200);
    nuvem.tipo = 'firebase'; await muda(a); await mexe(a, 'patients', 'p1', { obs: 'Prefere manhã' }); await sinc(a); await muda(b); await sinc(a);
    for (const t of [a, b]) ok(await t.page.evaluate(() => pac('p1').celular + pac('p1').obs) === '922Prefere manhã', 'telefone de B e observação de A juntos', await t.page.evaluate(() => pac('p1'))); ok(!(await campos(a)) && !(await campos(b)), 'nada a conferir', [await campos(a), await campos(b)]); await fim(a, b);
  },
  // um aparelho vazio entra primeiro na nuvem nova: o que vem de fábrica nunca vence o que a clínica preencheu
  async vazioprimeiro() {
    const nuvem = criarNuvem('supabase'), a = await novo(nuvem, { dir: noAr() }); await ana(a); await a.page.evaluate(async () => { const s = S(); s.pin = await hashPin('482915'); s.formas[3].taxa = 9.9; s.metaMensal = 50000; s.clinica.documento = '11.222.333/0001-81'; s.clinica.telefone = '(91) 90000-1234'; saveS(); const p = clone(DB.all('procedures').find(p => p.nome.startsWith('Restauração em resina'))); p.preco = 777; DB.put('procedures', p); }); await sinc(a); const certo = await minha(a);
    nuvem.tipo = 'firebase'; const b = await novo(nuvem, { login: false }); await entrar(b); await sinc(b); ok((await minha(b)).endsWith('|0'), 'o computador vazio entrou primeiro'); await troca(a); await a.page.waitForSelector('.gate, .lock2'); await entrar(a); await a.page.waitForTimeout(400); await sinc(a); await sinc(b); await b.page.waitForFunction(() => !$('#modals .overlay'), null, { timeout: 5000 }); /* a janela de boas-vindas fecha sozinha quando chegam pacientes */ for (let i = 0; i < 2; i++) for (const t of [b, a]) await sinc(t);
    for (const [t, n] of [[a, 'iPad'], [b, 'computador']]) ok(await minha(t) === certo, `${n}: senha, taxa, meta, CNPJ, telefone, preços e lista de procedimentos da clínica`, [certo, await minha(t)]); ok(!(await store(a, 'conflitos')).length && !(await store(b, 'conflitos')).length, 'sem perguntas'); await fim(a, b);
  },
  // o contrário: quem tem os dados entra primeiro
  async cheioprimeiro() {
    const nuvem = criarNuvem('supabase'), a = await novo(nuvem, { dir: noAr() }); await ana(a); await a.page.evaluate(() => { S().formas[3].taxa = 9.9; S().metaMensal = 50000; saveS(); }); await sinc(a); const certo = await minha(a); nuvem.tipo = 'firebase'; await muda(a);
    const b = await novo(nuvem, { login: false }); await entrar(b); await sinc(b); await sinc(a); for (const t of [a, b]) ok(await minha(t) === certo, 'tudo igual, sem procedimentos repetidos', [certo, await minha(t)]); await fim(a, b);
  },
  // procedimento de exemplo já usado no aparelho vazio não some
  async exemplousado() {
    const nuvem = criarNuvem('firebase'), b = await novo(nuvem); const id = await b.page.evaluate(P => { const x = DB.all('procedures')[0].id; DB.put('patients', { id: 'p9', nome: 'Bia', ...P }); DB.put('appointments', { id: 'a9', pacienteId: 'p9', data: '2027-02-01', hora: '09:00', duracao: 30, status: 'Agendado', procedimentos: [x] }); return x; }, P); await sinc(b);
    const velha = criarNuvem('supabase'), a = await novo(velha, { dir: noAr() }); await ana(a); await a.page.evaluate(() => { const p = clone(DB.all('procedures')[0]); p.nome = 'Meu procedimento'; DB.put('procedures', p); }); await sinc(a); await a.fechar(); ok(true, 'aparelho de comparação preparado');
    await b.page.evaluate(() => { DB.put('procedures', { id: 'meu', categoria: 'Outros', nome: 'Meu procedimento', preco: 10, custo: 0, duracao: 30, retornoDias: 0 }); return Cloud.limpaFabrica(new Set(['meu']), true); }); const r = await b.page.evaluate(i => [!!proc(i), !!proc('meu'), DB.all('procedures').length], id); ok(r[0] && r[1] && r[2] === 2, 'fica o que foi usado e o que é da clínica; o resto dos exemplos sai', r); await fim(b);
  },
  // sem conseguir entrar na nuvem nova, o consultório continua funcionando com o que está no aparelho
  async depois() {
    const nuvem = criarNuvem('supabase'), a = await novo(nuvem), p = a.page; await ana(a); await p.evaluate(async () => { S().pin = await hashPin('482915'); saveS(); }); await sinc(a); nuvem.tipo = 'firebase'; nuvem.falha = ({ u, E }) => u.hostname.startsWith('firestore') ? (E(403, 'PERMISSION_DENIED'), true) : false;
    await troca(a); await preenche(a); await p.waitForFunction(() => /recusou/.test($('.gate')?.innerText || '')); ok(await p.isVisible('.gate [data-depois]'), 'oferece usar o aparelho e entrar depois'); await p.click('.gate [data-depois]'); await p.click('.gate [type=submit]:has-text("Usar este aparelho")'); await p.waitForSelector('.gate', { state: 'detached' });
    ok(await p.evaluate(() => Lock.on), 'a senha do app continua sendo pedida'); for (const n of '482915') await p.click(`.lock2 [data-n="${n}"]`); await p.waitForSelector('.lock2', { state: 'detached' }); ok(await p.evaluate(() => !!pac('p1') && /só neste aparelho/i.test(Cloud.situacao()[1]) && /Falta entrar/.test($('#cfg-avisos')?.innerText || '')), 'dados abertos, com aviso', await p.evaluate(() => [Cloud.situacao(), $('#cfg-avisos')?.innerText]));
    await p.evaluate(P => DB.put('patients', { id: 'p2', nome: 'Feita no meio', ...P }), P); await p.waitForTimeout(200); await p.reload(); await p.waitForSelector('.lock2'); ok(!(await p.$('.gate')), 'fechar e abrir não prende na entrada'); for (const n of '482915') await p.click(`.lock2 [data-n="${n}"]`); await p.waitForSelector('.lock2', { state: 'detached' }); ok(await p.evaluate(() => !!pac('p2')), 'o que foi feito continua');
    nuvem.falha = null; await p.click('#cfg-avisos button:has-text("Entrar")'); await entrar(a); await sinc(a); await sinc(a); ok(nuvem.rows.filter(r => r.col === 'patients').length === 2 && await p.evaluate(() => !Cloud.depois() && Cloud.situacao()[0] === 'ok'), 'ao entrar, tudo sobe', [nuvem.rows.filter(r => r.col === 'patients').map(r => r.id), await p.evaluate(() => Cloud.situacao())]); await fim(a);
  },
  // fora da troca de nuvem não existe atalho: conta desconectada continua pedindo a entrada
  async sematalho() {
    const a = await novo(criarNuvem('firebase'), { login: false }); await a.page.waitForSelector('.gate'); ok(!(await a.page.$('.gate [data-depois]')), 'aparelho novo não tem o botão'); await fim(a);
  },
  // esqueci a senha do app: dá para voltar, e nada é desconectado antes de provar a conta
  async esqueci() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), p = a.page; await ana(a); await p.evaluate(async () => { S().pin = await hashPin('482915'); saveS(); }); await sinc(a); await p.reload(); await p.waitForSelector('.lock2'); const abre = async () => { await p.click('.lock2 >> text=Esqueci'); await p.click('.lock2 >> text=Continuar'); await p.waitForSelector('.gate [name=senha]'); };
    await abre(); ok(await p.evaluate(() => !!Cloud.sess && Lock.on), 'conta e bloqueio continuam'); await p.click('.gate [data-volta]'); await p.waitForTimeout(200); ok(await p.evaluate(() => !$('.gate') && Lock.on && !Lock.el.inert && !!Cloud.sess), 'voltar devolve o bloqueio'); await abre(); await a.ctx.setOffline(true); await p.click('.gate [data-volta]'); for (const n of '482915') await p.click(`.lock2 [data-n="${n}"]`); await p.waitForSelector('.lock2', { state: 'detached' }); ok(await p.evaluate(() => !!pac('p1')), 'sem internet, lembrar a senha basta');
    await a.ctx.setOffline(false); await p.evaluate(() => Lock.show()); await abre(); await p.fill('.gate [name=email]', nuvem.email); await p.fill('.gate [name=senha]', 'errada-errada'); await p.click('.gate [type=submit]'); await p.waitForTimeout(900); ok(await p.evaluate(() => Lock.on && !!$('.gate')), 'senha da nuvem errada não abre'); await p.fill('.gate [name=senha]', nuvem.senha); await p.click('.gate [type=submit]'); await p.waitForSelector('.gate', { state: 'detached' }); await p.waitForTimeout(500);
    ok(/senha/i.test(await p.evaluate(() => [...$$('.lock2, #modals')].map(e => e.innerText).join())), 'pede a senha nova', await p.evaluate(() => document.body.innerText.slice(0, 300))); await fim(a);
  },
  // recuperar o arquivo num aparelho vazio traz as configurações e não repete procedimentos
  async arquivo() {
    const a = await novo(criarNuvem('firebase')); await ana(a); const d = await a.page.evaluate(async () => { S().formas[3].taxa = 9.9; S().metaMensal = 50000; saveS(); DB.all('procedures').slice(0, 20).forEach(p => DB.del('procedures', p.id)); const r = clone(DB.all('procedures')[0]); DB.del('procedures', r.id); DB.put('procedures', { ...r, id: 'antigo1', preco: 777 }); await Cloud.gravado(); return JSON.parse(await (await CfgBackup.montar()).blob.text()); }), n = await a.page.evaluate(() => DB.all('procedures').length); await fim(a);
    const b = await novo(criarNuvem('firebase')), p = b.page; await p.evaluate(async () => { S().pin = await hashPin('482915'); saveS(); }); await p.evaluate(d => { CfgBackup.prever(d, { origem: 'Arquivo' }); }, d); await p.waitForSelector('#modals [name=modo]'); await p.waitForTimeout(300); ok(/configurações da cópia também voltam/.test(await p.innerText('#modals')), 'a tela avisa'); await p.click('#modals .overlay:last-child .modal-f .primary'); await p.waitForTimeout(1500); const r = await p.evaluate(() => [S().formas[3].taxa, S().metaMensal, !!S().pin, DB.all('procedures').length, !!proc('antigo1'), !!pac('p1')]); ok(r.join() === `9.9,50000,true,${n},true,true`, 'taxa, meta, procedimentos e paciente da cópia; a senha deste aparelho fica', [r, n]);
    await p.evaluate(() => { S().metaMensal = 1; saveS(); }); await p.evaluate(d => { CfgBackup.prever(d, { origem: 'Arquivo' }); }, d); await p.waitForSelector('#modals [name=modo]'); await p.waitForTimeout(300); ok(!/configurações da cópia também voltam/.test(await p.innerText('#modals')), 'com o aparelho em uso, as configurações de hoje ficam'); await fim(b);
  },
  // baixas do mesmo lote, sem internet, em dois aparelhos ainda com a versão que está no ar
  async lote() {
    for (const [na, nb] of [[1, 1], [4, 1]]) {
      const nuvem = criarNuvem('supabase'), op = { dir: noAr() }, a = await novo(nuvem, op); await ana(a); await a.page.evaluate(() => DB.put('products', { id: 'pr', nome: 'Toxina', categoria: 'Toxina botulínica', unidade: 'frasco', lotes: [{ lote: 'A', validade: '2031-01-01', qtd: 10 }] })); await sinc(a); const b = await novo(nuvem, op); await sinc(b); for (const [t, q] of [[a, na], [b, nb]]) { await t.page.evaluate(q => { Cloud.sync = async () => {}; Stock.saida('pr', { qtd: q, lote: 'A' }); }, q); await t.page.waitForTimeout(300); }
      nuvem.tipo = 'firebase'; await muda(a); await muda(b); await sinc(a); await sinc(b); for (const t of [a, b]) ok(await t.page.evaluate(() => Stock.saldo(DB.get('products', 'pr'))) === 10 - na - nb, `${na} + ${nb} usados: restam ${10 - na - nb}`, await t.page.evaluate(() => DB.get('products', 'pr').lotes)); await fim(a, b);
    }
  },
  // paciente respondendo a anamnese: o teclado não alcança os avisos da clínica atrás da tela
  async foco() {
    const nuvem = criarNuvem('firebase'), a = await novo(nuvem), p = a.page; await ana(a); await sinc(a); await p.evaluate(() => { const x = document.createElement('button'); x.id = 'xx'; Cloud.avisos(); $('#cfg-avisos')?.append(x); }); if (!(await p.$('#cfg-avisos'))) return ok(false, 'faixa de avisos existe');
    await p.evaluate(() => Anam.abrir('p1')); await p.waitForTimeout(500); const t = await p.evaluate(() => $('#cfg-avisos').inert); ok(t, 'avisos fora do alcance'); await p.evaluate(() => Anam.fechar()); ok(await p.evaluate(() => !$('#cfg-avisos').inert && !$('#app').inert), 'e voltam ao fechar'); await fim(a);
  },
};
(async () => { for (const [n, f] of Object.entries(blocos)) if (!so || so === '-' || so.split(',').includes(n)) { console.log(n); await f(); } if (pastaNoAr) fs.rmSync(pastaNoAr, { recursive: true, force: true }); console.log(ruins ? ruins + ' problema(s)' : 'TUDO OK'); process.exit(ruins ? 1 : 0); })().catch(e => { console.log('  ✗ parou:', e.message.slice(0, 500)); process.exit(1); });
