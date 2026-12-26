// Lote vencido nunca sai sozinho; lote informado baixa só dele.
const { abrir } = require('./harness');
(async () => { const t = await abrir({ dir: process.argv[2] || '.', demo: false }); const r = await t.page.evaluate(() => {
  const h = todayISO(), novo = () => DB.put('products', { nome: 'X', lotes: [{ lote: 'VELHO', validade: addDays(h, -5), qtd: 5 }, { lote: 'BOM', validade: addDays(h, 50), qtd: 5 }] });
  const q = (id, l) => DB.get('products', id).lotes.find(x => x.lote === l)?.qtd ?? 0, mv = id => DB.all('stockMoves').filter(x => x.produtoId === id);
  const a = novo(); Stock.saida(a.id, { qtd: 7 }); const b = novo(); Stock.saida(b.id, { qtd: 2, lote: 'VELHO' });
  return { a: [q(a.id, 'VELHO'), q(a.id, 'BOM'), q(a.id, ''), mv(a.id).map(x => [x.lote, x.qtd, !!x.semSaldo]).sort((x, y) => y[1] - x[1])], b: [q(b.id, 'VELHO'), q(b.id, 'BOM'), mv(b.id).length === 1 && !!mv(b.id)[0].vencido] }; });
  const ok = JSON.stringify(r) === JSON.stringify({ a: [5, 0, -2, [['BOM', 5, false], ['', 2, true]]], b: [3, 5, true] }) && !t.erros.length; console.log(ok ? 'VENCIDO OK' : 'FALHOU ' + JSON.stringify(r) + t.erros); await t.fechar(); process.exit(ok ? 0 : 1); })();
