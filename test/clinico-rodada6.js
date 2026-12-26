// Sexta rodada, clínico: o que o mapa diz e o que saiu do estoque se acertam com uma pergunta só, antes ou depois de Finalizar; odontograma com a face certa.
// uso: node test/clinico-rodada6.js <pastaDaBuild> [bloco,bloco] [pastaFotos]
const { abrir } = require('./harness'); let falhas = 0; const FOTOS = process.argv[4], J = JSON.stringify;
const ok = (c, n, x = '') => { console.log(c ? '✓' : '✗', n, c ? '' : J(x)); if (!c) falhas++; };
const TX = 'Botulift 100U', TX2 = 'Dysport 300U', AH = 'Restylane Kysse 1ml';
const ini = async () => { const t = await abrir({ dir: process.argv[2] || '.', demo: false, viewport: 'ipad' }), p = t.page; p.setDefaultTimeout(5000);
  await p.evaluate(([TX,TX2,AH])=>{ S().clinica.profissional='Tassia Ficticia'; S().clinica.cro='CRO-PA 0000'; S().agendaPausas=[]; Object.assign(S().agenda,{inicio:'00:00',fim:'23:59',dias:[0,1,2,3,4,5,6]}); saveS(); const v=addDays(todayISO(),200);
    DB.put('patients',{id:'p1',nome:'Rosa Fictícia Lima',sexo:'F',nascimento:'1985-03-10',celular:'91900000001',ativo:true,tags:[],endereco:{},criadoEm:todayISO()});
    const P=(id,nome,categoria,unidade,ls)=>DB.put('products',{id,nome,categoria,unidade,ativo:true,custo:100,minimo:0,lotes:ls.map(([lote,qtd])=>({lote,qtd,validade:v}))});
    P('tox',TX,'Toxina Botulínica','frasco',[['LA',2],['LB',2]]); P('dys',TX2,'Toxina Botulínica','frasco',[['D1',2]]); P('ah',AH,'Ácido Hialurônico','seringa',[['AH1',3],['AH2',3]]); P('luva','Luvas de procedimento','Descartáveis','caixa',[['',5]]); P('anes','Lidocaína 2%','Anestésicos','tubete',[['AN1',9]]);
    const R=(id,nome,preco,m)=>DB.put('procedures',{id,nome,preco,categoria:'Outros',duracao:30,ativo:true,custo:0,materiais:m||[]});
    R('ptox','Toxina botulínica',1000,[{produtoId:'luva',qtd:.02}]); R('pah','Preenchimento labial',1500,[{produtoId:'ah',qtd:1}]); R('rest','Restauração em resina',200,[{produtoId:'anes',qtd:1}]); },[TX,TX2,AH]);
  const T='#modals .overlay:last-child ';
  const k={t,p,T,ir:t.ir,ev:(f,a)=>p.evaluate(f,a),pausa:n=>p.waitForTimeout(n),
    foto:async n=>{ if(FOTOS){ await p.waitForTimeout(400); await p.screenshot({path:FOTOS+'/'+n+'.png'}); } }, tap:async(s,i=0)=>{const l=(typeof s==='string'?p.locator(s):s).filter({visible:true}).nth(i); await l.scrollIntoViewIfNeeded(); await l.tap(); await p.waitForTimeout(250);},
    bt:async n=>{ await p.locator(T+'.modal-f button',{hasText:n}).filter({visible:true}).last().tap(); await p.waitForTimeout(450);},
    tx:async()=>await p.locator('#modals .overlay').count()?(await p.locator(T).innerText()).replace(/\n+/g,' | '):'(sem janela)',
    main:async()=>(await p.locator('#main').innerText()).replace(/\n+/g,' | '),
    toasts:()=>p.evaluate(()=>$('#toasts')?.innerText.replace(/\n+/g,' | ')||''),
    fecha:()=>p.evaluate(()=>$$('#modals .overlay').forEach(o=>o.remove())),
    ag:(o={})=>p.evaluate(o=>{DB.put('appointments',{id:'a1',pacienteId:'p1',data:todayISO(),hora:'00:10',duracao:30,status:'Em atendimento',valor:1000,procedimentos:['ptox'],obs:'',...o});refresh();},o),
    pt:async(x,y)=>{const q=await p.evaluate(([x,y])=>{const s=$('#modals [data-palco] svg');s.scrollIntoView({block:'center'});const r=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [r.x,r.y];},[x,y]);await p.touchscreen.tap(...q);await p.waitForTimeout(600);},
    prod:async n=>{await p.locator(`[data-prod="${n}"]`).tap();await p.waitForTimeout(250);}, lote:async n=>{await p.locator(`[data-pin] [data-lote="${n}"]`).tap();await p.waitForTimeout(250);},
    dose:async v=>{const i=p.locator('[data-pin] [data-k=u]');await i.tap();await i.fill(String(v));await p.waitForTimeout(150);},
    salvaMapa:async()=>{await k.bt('Salvar mapa');const r=[];for(let i=0;i<4&&await p.locator(T+'.modal-f button',{hasText:'Salvar assim mesmo'}).count();i++){r.push(await k.tx());await k.bt('Salvar assim mesmo');}return r;},
    est:()=>p.evaluate(()=>({saldo:Object.fromEntries(DB.all('products').map(x=>[x.id,(x.lotes||[]).map(l=>(l.lote||'-')+':'+l.qtd).join(' ')])),sai:DB.all('stockMoves').filter(m=>m.tipo==='saida'&&!m.devolvido).map(m=>m.produtoId+' '+m.lote+' '+m.qtd),recs:DB.all('records').map(r=>({p:Pront.produtosTxt(r),reg:r.regiao,d:(r.descricao||'').slice(0,200),as:Pront.trancado(r),an:!!r.anulado,ad:(r.adendos||[]).length})),maps:DB.all('facemaps').map(f=>({pts:cePts(f).map(q=>[q.reg,q.u,q.un,q.prod,q.lote].join(' ')),bx:Face.baixasTxt(Face.baixasDe(f)),an:!!f.anulado})),fin:DB.all('transactions').map(x=>[x.descricao,x.valor,x.vencimento,x.pagoEm,x.forma].join(' · '))})),
    assina:async()=>{const c=p.locator('.sigpad').last();const b=await c.boundingBox();await p.mouse.move(b.x+40,b.y+b.height/2);await p.mouse.down();for(let i=1;i<12;i++)await p.mouse.move(b.x+40+i*20,b.y+b.height/2+(i%2?18:-18));await p.mouse.up();await p.waitForTimeout(200);}};
  k.fim = async () => { ok(!t.erros.length, 'sem erros no console', t.erros); await t.fechar(); };
  k.mapa = async pts => { await k.ev(() => Face.edit('p1')); await k.pausa(300); await k.poe(pts); return k.salvaMapa(); };
  k.poe = async pts => { let pr = ''; for (const [prod, lote, x, y, u] of pts) { if (pr !== prod) { await k.prod(prod); pr = prod; } if (lote) await k.lote(lote); await k.pt(x, y); if (!(await p.locator('[data-pin].ce-sel').count())) await k.pt(x, y); await k.dose(u); await k.tap('[data-a=fechar]'); } };
  k.fin = async () => { await k.ev(() => App.finishAppt('a1')); await k.pausa(400); await k.tap('[data-sug] button'); await k.tap(p.locator(k.T + '.chip', { hasText: 'Não houve' })); await k.bt('Finalizar atendimento'); await k.pausa(300); };
  k.abreMapa = async () => { await k.fecha(); await k.ev(() => Face.edit('p1', DB.all('facemaps').at(-1).id)); await k.pausa(400); };
  k.salva = async (nao) => { const r = []; await k.bt('Salvar mapa'); for (let i = 0; i < 4; i++) { const x = await k.tx(); if (/Salvar assim mesmo/.test(x)) await k.bt('Salvar assim mesmo'); else if (/Acertar o estoque\?/.test(x)) { r.push(x); await k.bt(nao ? 'Só no mapa' : 'Acertar o estoque'); } else break; } await k.pausa(700); return r; };
  k.mapaDepois = async pts => { await k.fecha(); await k.ev(() => Face.edit('p1')); await k.pausa(300); await k.poe(pts); return k.salva(); };
  return k; };
const sai = e => e.sai.filter(x => !x.startsWith('luva')).sort().join(), prods = e => e.recs[0]?.p || '';
const B = {
  async dose() {
    const k = await ini(); await k.ag(); await k.mapa([[TX, 'LA', 110, 115, 8], [TX, 'LB', 190, 115, 8]]); await k.fin(); let e = await k.est(); ok(sai(e) === 'tox LA 0.08,tox LB 0.08', 'finalizou com dois lotes', e.sai);
    await k.abreMapa(); await k.pt(110, 115); await k.dose(20); await k.tap('[data-a=fechar]'); let r = await k.salva(); ok(r.length === 1 && /0,2 frasco do lote LA/.test(r[0]), 'dose mudou num de dois lotes: uma pergunta', r); e = await k.est(); ok(sai(e) === 'tox LA 0.2,tox LB 0.08' && e.saldo.tox === 'LA:1.8 LB:1.92' && /LA · 20 U/.test(prods(e)), 'cada lote com a saída dele, e a evolução acompanha', e);
    await k.abreMapa(); r = await k.salva(); ok(!r.length, 'salvar de novo não pergunta', r); await k.fim();
  },
  async produto() {
    const k = await ini(); await k.ag(); await k.mapa([[TX, 'LA', 110, 115, 8]]); await k.fin(); await k.abreMapa(); await k.poe([[AH, 'AH1', 150, 260, '0,5']]); let r = await k.salva(); ok(r.length === 1 && /1 seringa do lote AH1/.test(r[0]), 'preenchedor posto depois: baixa a seringa inteira', r); let e = await k.est(); ok(sai(e) === 'ah AH1 1,tox LA 0.08' && /Kysse/.test(prods(e)), 'saiu e está na evolução', e); await k.foto('produto');
    await k.abreMapa(); await k.pt(110, 115); await k.prod(TX2); await k.dose(24); await k.tap('[data-a=fechar]'); r = await k.salva(); e = await k.est(); ok(r.length === 1 && sai(e) === 'ah AH1 1,dys D1 0.08' && e.saldo.tox === 'LA:2 LB:2' && !/Botulift/.test(prods(e)), 'marca trocada: devolve uma e baixa a outra', [r, e]); await k.fim();
  },
  async tira() {
    const k = await ini(); await k.ag(); await k.mapa([[TX, 'LA', 110, 115, 8], [AH, 'AH1', 150, 260, 1]]); await k.fin(); await k.abreMapa(); await k.pt(150, 260); await k.tap('[data-a=apagar]'); const r = await k.salva('não'), e = await k.est(); ok(r.length === 1 && /nada/.test(r[0]) && /ah AH1 1/.test(sai(e)), '“Só no mapa”: a seringa continua como usada', [r, e.sai]); ok(!/Kysse/.test(prods(e)) && /Botulift/.test(prods(e)), 'e a evolução deixa de citar o que saiu do mapa', prods(e)); await k.fim();
  },
  // produto informado ao finalizar, mapa feito depois
  async depois() {
    const k = await ini(); await k.ag(); await k.ev(() => App.finishAppt('a1')); await k.pausa(400); await k.ev(() => App.addProdRow($$('#modals .modal').at(-1), { produtoId: 'tox', lote: 'LB', qtd: .04 })); await k.tap('[data-sug] button'); await k.tap(k.p.locator(k.T + '.chip', { hasText: 'Não houve' })); await k.bt('Finalizar atendimento'); await k.pausa(300); let e = await k.est(); ok(sai(e) === 'tox LB 0.04', 'saiu pelo Finalizar', e);
    const r = await k.mapaDepois([[TX, 'LA', 150, 90, 9]]); e = await k.est(); ok(r.length === 1 && /0,04 frasco do lote LB/.test(r[0]) && /0,09 frasco do lote LA/.test(r[0]), 'o mapa mostra a diferença', r); ok(sai(e) === 'tox LA 0.09' && e.saldo.tox === 'LA:1.91 LB:2' && (prods(e).match(/Botulift/g) || []).length === 1, 'acerta, e o produto aparece uma vez só na evolução', e); await k.fim();
  },
  // dois produtos digitados ao finalizar, um deles igual ao do mapa: nenhum aparece duas vezes
  async doisprodutos() {
    const k = await ini(); await k.ag(); await k.ev(() => App.finishAppt('a1')); await k.pausa(400); await k.ev(() => { const m = $$('#modals .modal').at(-1); App.addProdRow(m, { produtoId: 'tox', lote: 'LA', qtd: 1 }); App.addProdRow(m, { produtoId: 'ah', lote: 'AH1', qtd: 1 }); }); await k.tap('[data-sug] button'); await k.tap(k.p.locator(k.T + '.chip', { hasText: 'Não houve' })); await k.bt('Finalizar atendimento'); await k.pausa(300);
    await k.mapaDepois([[TX, 'LA', 110, 115, 40], [AH, 'AH1', 150, 260, 1]]); const e = await k.est(), t = prods(e); ok((t.match(/Botulift/g) || []).length === 1 && (t.match(/Kysse/g) || []).length === 1, 'cada produto uma vez só na evolução', t); ok(sai(e) === 'ah AH1 1,tox LA 0.4', 'e o estoque pelo mapa', e.sai); await k.fim();
  },
  // outro horário do dia ainda aberto: a baixa é do Finalizar dele, e a evolução da consulta anterior não recebe o produto
  async outrohorario() {
    const k = await ini(); await k.ag({ procedimentos: ['rest'], valor: 200 }); await k.ev(() => { DB.put('appointments', { ...DB.get('appointments', 'a1'), status: 'Atendido' }); DB.put('records', { id: 'r1', pacienteId: 'p1', data: todayISO(), descricao: 'consulta', produtos: [], agendamentoId: 'a1', criadoEm: new Date().toISOString() }); DB.put('appointments', { id: 'a2', pacienteId: 'p1', data: todayISO(), hora: '00:40', duracao: 30, status: 'Em atendimento', valor: 1000, procedimentos: ['ptox'], obs: '' }); });
    const r = await k.mapaDepois([[TX, 'LA', 110, 115, 20]]); let e = await k.est(); ok(!r.length && !sai(e) && !prods(e), 'mapa antes de finalizar o segundo: não pergunta nem baixa', [r, e]);
    await k.fecha(); await k.ev(() => App.finishAppt('a2')); await k.pausa(400); await k.tap('[data-sug] button'); await k.tap(k.p.locator(k.T + '.chip', { hasText: 'Não houve' })); await k.bt('Finalizar atendimento'); await k.pausa(400); e = await k.est(); ok(sai(e) === 'tox LA 0.2' && e.recs.length === 2 && !/Botulift/.test(e.recs[0].p) && /Botulift/.test(e.recs[1].p), 'o produto fica na evolução certa', e); await k.fim();
  },
  // finalizado sem evolução, e o mapa vem depois: salva uma vez só
  async semevolucao() {
    const k = await ini(); await k.ag({ status: 'Atendido' }); const r = await k.mapaDepois([[TX, 'LA', 110, 115, 40]]), e = await k.est(); ok(r.length === 1 && sai(e) === 'tox LA 0.4' && e.maps.length === 1, 'um mapa e uma saída', [r, e]); ok(await k.tx() === '(sem janela)' && /Mapa salvo/.test(await k.toasts()), 'a janela fecha e avisa', [await k.tx(), await k.toasts()]); await k.fim();
  },
  async doismapas() {
    const k = await ini(); await k.ag(); await k.mapa([[TX, 'LA', 110, 115, 30]]); await k.mapa([[TX, 'LA', 150, 90, 20]]); await k.fin(); let e = await k.est(); ok(e.saldo.tox === 'LA:1.5 LB:2' && e.maps.every(m => m.bx), 'a saída se divide entre os dois mapas', e);
    await k.abreMapa(); await k.pt(150, 90); await k.dose(25); await k.tap('[data-a=fechar]'); const r = await k.salva(); e = await k.est(); ok(r.length === 1 && e.saldo.tox === 'LA:1.45 LB:2', 'mudar um deles acerta só a diferença', [r, e.saldo]); await k.fim();
  },
  // mapa anulado guardando a saída: o produto pode ser tirado da evolução
  async preso() {
    const k = await ini(); await k.ag(); await k.mapa([[TX, 'LA', 110, 115, 8]]); await k.fin(); await k.fecha(); await k.ev(() => { const f = DB.all('facemaps')[0]; DB.put('facemaps', { ...f, anulado: { em: new Date().toISOString(), autor: 'x', motivo: 'teste' } }); App.editRecord('p1', DB.all('records')[0].id); }); await k.pausa(400);
    const b = k.p.locator(k.T + '[data-tira-prod]'); ok(await b.count() === 2, 'os dois produtos têm “Tirar”', await k.tx()); await b.filter({ visible: true }).first().click(); await k.pausa(200); await k.bt('Salvar'); for (let i = 0; i < 3 && await k.tx() !== '(sem janela)'; i++) await k.p.locator(k.T + '.modal-f button').last().click().then(() => k.pausa(400)); const e = await k.est(); ok(e.saldo.tox === 'LA:2 LB:2' && !/Botulift/.test(prods(e)), 'tirou e voltou para o estoque', e); await k.fim();
  },
  async saude() {
    const k = await ini(); await k.ev(() => DB.put('patients', { ...pac('p1'), anamnese: { data: todayISO(), em: new Date().toISOString(), r: { alergia: { v: 'S', d: 'Látex' }, gestante: { v: 'S', d: '' } }, meds: [] } })); await k.ev(() => Face.edit('p1')); await k.pausa(400); const x = await k.tx(); ok(/Látex/i.test(x), 'a faixa de saúde aparece no mapa', x.slice(0, 500)); ok(!(await k.t.vazamentos()).length, 'e cabe na tela', await k.t.vazamentos()); await k.foto('saude'); await k.fim();
  },
  async faces() {
    const k = await ini(), f = s => k.ev(s => Object.entries(Odo.facesDe(s)).map(([n, x]) => n + x).join(), s);
    for (const [s, e] of [['16 (OD), 26 (O)', '16OD,26O'], ['16 O', '16O'], ['16-OD 26', '16OD,26'], ['16 face oclusal', '16O'], ['16 oclusal e distal, 11 palatina', '11L,16OD'], ['16 e 26', '16,26'], ['dente 16 com dor', '16'], ['16 (P)', '16L'], ['11 O', '11I']]) ok(await f(s) === e, `lê “${s}”`, await f(s));
    await k.ag({ procedimentos: ['rest'], valor: 200 }); await k.ev(() => Odo.muda('p1', ['16'], e => { e.faces.O = 'carie'; e.faces.D = 'carie'; }, 'teste')); await k.ev(() => App.finishAppt('a1')); await k.pausa(400); await k.p.fill(k.T + '[name=regiao]', '16'); await k.pausa(200); const cx = k.p.locator(k.T + '[data-faces]'); ok(/Dente 16.*Oclusal.*Distal/s.test(await cx.innerText()), 'dente com duas cáries: pergunta a face', await cx.innerText()); await k.foto('faces');
    await k.tap('[data-sug] button'); await k.bt('Finalizar atendimento'); ok(/Escolha as faces tratadas no dente 16/.test(await k.toasts()) && !(await k.est()).recs.length, 'sem escolher, não grava', await k.toasts()); await k.p.locator(k.T + '[data-face="16|O"]').check({ force: true }); await k.bt('Finalizar atendimento'); await k.pausa(400); const o = await k.ev(() => Odo.le(pac('p1').odontograma['16']).faces); ok(o.O === 'restauracao' && o.D === 'carie', 'só a face tratada muda; a outra cárie continua', [o, await k.tx()]); await k.fim();
  },
  async assinada() {
    const k = await ini(); await k.ag(); await k.mapa([[TX, 'LA', 110, 115, 8]]); await k.fin(); await k.fecha(); const imp = () => k.ev(() => Pront.evolHTML(DB.all('records')[0], true));
    await k.ev(() => { const r = clone(DB.all('records')[0]); r.assinaturaProf = 'data:image/png;base64,AAAA'; r.trancado = true; r.trancadoEm = new Date().toISOString(); DB.put('records', r); }); await k.pausa(20); const tr = await k.ev(() => Pront.fechado(DB.all('records')[0])); ok(tr, 'a evolução está assinada'); const antes = prods(await k.est());
    await k.abreMapa(); await k.pt(110, 115); await k.dose(12); await k.tap('[data-a=fechar]'); const r = await k.salva(), e = await k.est(); ok(r.length === 1 && sai(e) === 'tox LA 0.12', 'o estoque acerta', [r, e.sai]); ok(prods(e) === antes, 'o que foi assinado não muda', [antes, prods(e)]); const h = await imp().catch(x => 'ERRO ' + x.message); ok(/alterado depois desta assinatura/.test(h), 'impresso sozinho, avisa que o mapa mudou', h.slice(0, 300)); await k.fim();
  },
};
(async () => { const so = process.argv[3] || '', nomes = so ? so.split(',') : Object.keys(B); for (const n of nomes) { console.log('— ' + n); try { await B[n](); } catch (e) { ok(false, n + ': parou', e.message.slice(0, 600)); } } console.log(falhas ? falhas + ' FALHA(S)' : 'CLÍNICO RODADA 6 OK'); process.exit(falhas ? 1 : 0); })();
