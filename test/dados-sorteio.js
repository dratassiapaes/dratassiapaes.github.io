// Troca de nuvem com sequências sorteadas: aparelhos, listas, configurações, quedas, app antigo. Código real, sem navegador. Confere se nada some sem aviso.
// uso: node test/dados-sorteio.js [quantas] [semente] [r = relógios errados, m = app fechado no meio, n = aparelho novo, s = saiu da conta]; V=1 detalha
const { Aparelho, Nuvem, rel } = require('./simulador'); const J = JSON.stringify, OP = process.argv[4] || '';
const cl = o => JSON.parse(J(o));
const roda = async (semente, ver) => {
  let s = semente * 7919 + 13; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 65536) % n), log = []; let t = Date.parse('2026-12-01T10:00:00Z'); const passa = (m = 37) => { t += m * 6e4; rel.set(new Date(t).toISOString()); }; rel.set(new Date(t).toISOString());
  const sup = new Nuvem('supabase'), f = new Nuvem('firebase'), l = ['A', 'B', 'C'].map(n => new Aparelho(n, sup, f)), ops = {}, nota = (k, path, val, x) => (ops[k] ||= []).push({ path, val, t, x }); let v = 0;
  const P = ['p1', 'p2', 'p3'], B = ['b1', 'b2'], R = ['k1', 'k2'];
  if (OP.includes('r')) l.forEach(x => { x.skew = [0, 0, 5 * 864e5, -5 * 864e5, 36e5][rnd(5)]; });
  for (const x of l) { await x.abre('supabase'); if (x === l[0]) {
      for (const id of P) { await x.put('patients', { id, nome: id, celular: '0', obs: '0', tags: ['t0', 't1'], odontograma: { 11: 'c', 12: 'c' } }); for (const [a, b] of [['celular', '0'], ['obs', '0'], ['tags/t0', 1], ['tags/t1', 1], ['odontograma/11', 'c'], ['odontograma/12', 'c']]) nota('patients|' + id, a, b); }
      for (const id of B) { await x.put('budgets', { id, pacienteId: 'px', data: '2026-12-01', status: 'Em aberto', obs: '0', itens: [{ id: 'i0', nome: 'L', valor: 1 }, { id: 'i1', nome: 'M', valor: 2 }] }); for (const [a, b] of [['obs', '0'], ['itens/i0', 1], ['itens/i1', 2]]) nota('budgets|' + id, a, b); }
      for (const id of R) { await x.put('procedures', { id, nome: 'Proc ' + id, categoria: 'Outros', preco: 1, custo: 1, ativo: true }); for (const a of ['preco', 'custo']) nota('procedures|' + id, a, 1); }
    } await x.entra(); }
  const cai = async (x, fn) => { const k = rnd(4) ? 0 : 1 + rnd(6); let n = 0; sup.falha = f.falha = y => k && y === x && ++n >= k; let ok = true; try { await fn(); } catch (e) { if (!(k && n >= k)) throw e; ok = false; } sup.falha = f.falha = null; return ok; };
  // o app some no meio: nenhuma transação nova anda; depois reabre
  const morre = async (x, fn, tipo) => { let fim; const m = new Promise(r => { fim = r; }); x.vida = 1 + rnd(60); let morto = false; x.morreu = () => { morto = true; fim(); }; await Promise.race([fn().catch(() => {}), m]); x.vida = undefined; x.geracao++; if (morto) { log.push(x.nome + ' MORRE'); } await x.abre(tipo); return morto; };
  const get = (x, k) => { const i = k.indexOf('|'); const o = x.lojas[k.slice(0, i)].get(k.slice(i + 1)); return o && cl(o); };
  const val = (o, p) => { const [a, b] = p.split('/'); if (!b) return o[a]; if (a === 'tags' || a === 'catReceita') return (o[a] || []).includes(b) ? 1 : undefined; if (a === 'odontograma') return o[a]?.[b]; if (a === 'itens') return (o[a] || []).find(z => z.id === b)?.valor; if (a === 'clinica') return o[a]?.[b]; };
  const mexe = async x => { passa(); const q = rnd(10), k = q < 5 ? 'patients|' + P[rnd(3)] : q < 7 ? 'budgets|' + B[rnd(2)] : q < 8 ? 'procedures|' + R[rnd(2)] : 'settings|main', i = k.indexOf('|'), c = k.slice(0, i), id = k.slice(i + 1), o = get(x, k); if (!o) return; let p, z;
    if (c !== 'settings' && !rnd(8)) { log.push(`${x.nome} exclui ${id}`); await x.del(c, id); nota(k, 'DEL', 0, x.nome); return; }
    const texto = { patients: ['celular', 'obs'], budgets: ['obs'], procedures: ['preco', 'custo'], settings: ['clinica/telefone', 'clinica/email'] }[c], lista = { patients: ['tags', 'odontograma'], budgets: ['itens'], settings: ['catReceita'] }[c];
    if (!lista || rnd(2)) { p = texto[rnd(texto.length)]; z = c === 'procedures' ? 10 + ++v : x.nome + ++v; const [a, b] = p.split('/'); if (b) o[a][b] = z; else o[a] = z; }
    else { const a = lista[rnd(lista.length)], tem = a === 'odontograma' ? Object.keys(o[a] || {}) : a === 'itens' ? o[a].map(y => y.id) : (o[a] || []); if (tem.length && rnd(2)) { const e = tem[rnd(tem.length)]; p = a + '/' + e; z = undefined; if (a === 'odontograma') delete o[a][e]; else o[a] = o[a].filter(y => (y.id || y) !== e); } else { const e = a === 'odontograma' ? String(13 + rnd(4)) : 'n' + ++v; p = a + '/' + e; z = a === 'odontograma' ? x.nome + v++ : a === 'itens' ? 5 + v : 1; if (a === 'odontograma') (o[a] ||= {})[e] = z; else if (a === 'itens') o[a].push({ id: e, nome: 'N' + v, valor: z }); else (o[a] ||= []).push(e); } }
    log.push(`${x.nome} ${id}.${p}=${z}`); await x.put(c, o); nota(k, p, z, x.nome); };
  const semRasto = new Set(), novo = new Set(), dentro = x => novo.has(x) && x.Cloud.sess && x.Cloud.vinculado(); const esq = new Set(); let leu = false;
  for (let i = 0; i < 16; i++) { const x = l[rnd(3)]; if (rnd(5) < 3) await mexe(x); else { passa(3); log.push(x.nome + ' sinc'); await cai(x, () => x.sinc()); } }
  const ordem = [0, 1, 2].sort(() => rnd(2) - .5).map(i => l[i]);
  for (const x of ordem) {
    for (let i = rnd(4); i--;) { const y = l[rnd(3)]; if (!novo.has(y) || dentro(y)) { await mexe(y); if (!rnd(2)) { log.push(y.nome + ' sinc'); await cai(y, () => y.sinc()); } } }
    passa(); const buscar = rnd(2) === 0, antigo = !buscar && rnd(2) === 0; if (antigo) { const cur = x.lojas.sombra.get('_meta').cursor || 0; for (const o of x.lojas.sombra.values()) if (o.seq > cur) semRasto.add(o.id); x.comoAntigo(); esq.add(x.nome); if (OP.includes('s')) { delete x.ls.cs_seq; delete x.ls.cs_sess; x.ls.cs_ok ||= '1'; } } if (buscar) leu = true;
    log.push(`${x.nome} muda${buscar ? '' : ' sem buscar'}${antigo ? ' (app antigo)' : ''}`);
    const M = OP.includes('m') && rnd(2); if (M) { for (let n = 0; n < 3; n++) { await morre(x, () => x.muda({ buscar, entra: false }), 'firebase'); if (!x.Cloud.mudou) break; } if (x.Cloud.mudou) await x.muda({ buscar, entra: false }); } else await x.muda({ buscar, entra: false }); novo.add(x);
    const tenta = async () => { await x.Cloud.login('x', 's'); x.Gate._antes = null; x.Gate.tela(); await x.Gate.concluir({}); x.Gate.el = null; };
    for (let n = 0; n < 6 && !dentro(x); n++) { if (M && rnd(2)) await morre(x, tenta, 'firebase'); else await cai(x, tenta); x.Gate.el = null; passa(1); }
    if (!dentro(x)) await x.entra(); if (M && rnd(2)) await morre(x, () => x.sinc(), 'firebase'); if (rnd(2)) { if (!rnd(2)) { log.push(x.nome + ' fecha'); await x.abre('firebase'); } await cai(x, () => x.sinc()); }
    for (let i = rnd(3); i--;) await mexe(x);
  }
  const volta = async (l, n) => { for (let i = 0; i < n; i++) for (const x of l) { passa(2); if (!dentro(x)) await x.entra(); await x.sinc(); } };
  await volta(l, 1); if (OP.includes('n')) { const d = new Aparelho('D', sup, f); await d.abre('firebase'); novo.add(d); await d.entra(); l.push(d); await mexe(d); } await volta(l, 4);
  if (ver) for (const x of l) console.log(x.nome, x.Cloud.meta, x.conf());
  const erros = [], av = (k, p) => { const [c, id] = k.split('|'); return l.some(x => x.conf().some(z => { if (!z.startsWith(`${c} ${id} `)) return false; if (!z.startsWith(`${c} ${id} campos`)) return true; return !p || p.split('/').every(y => z.includes('"' + y + '"')); })); };
  for (const [k, h] of Object.entries(ops)) {
    const r = l.map(x => get(x, k)), ks = r.map(o => J(o && Object.fromEntries([...new Set(h.map(z => z.path))].filter(p => p !== 'DEL').map(p => [p, val(o, p) ?? null])))); if (new Set(ks).size > 1) erros.push(`${k} diferente: ${ks.join(' | ')}`);
    if (semRasto.has(k)) continue; h.sort((a, b) => a.t - b.t); const u = h.at(-1), iD = h.findLastIndex(z => z.path === 'DEL');
    if (iD === h.length - 1) { if (r[0] && !av(k) && !(esq.has(u.x) && !leu)) erros.push(`${k}: exclusão não valeu, sem aviso`); continue; } if (!r[0]) { if (!av(k)) erros.push(`${k}: sumiu, sem aviso`); continue; }
    const d = h.slice(iD + 1); for (const p of new Set(d.map(z => z.path))) { const e = d.filter(z => z.path === p).at(-1); if (iD >= 0 && e.val === undefined) continue; if (J(val(r[0], p)) !== J(e.val) && !av(k, p) && !(iD >= 0 && av(k))) erros.push(`${k}.${p}: devia ${e.val} (de ${e.x}), está ${J(val(r[0], p))}`); }
  }
  return { erros, log, perg: l.reduce((a, x) => a + x.conf().length, 0) };
};
(async () => { const n = +process.argv[2] || 50, de = +process.argv[3] || 1; let ruins = 0, pg = 0; for (let i = de; i < de + n; i++) { let r; try { r = await roda(i, process.env.V); } catch (e) { r = { erros: ['parou: ' + e.stack.slice(0, 500)], log: [], perg: 0 }; } pg += r.perg; if (r.erros.length) { ruins++; console.log(`✗ ${i}: ${r.erros.join('; ')}\n   ${r.log.join(', ')}`); } } console.log(`${n} sorteios, ${ruins} com erro, ${(pg / n).toFixed(1)} avisos em média`); console.log(ruins ? ruins + ' FALHA(S)' : '✓ nada some sem aviso'); process.exit(ruins ? 1 : 0); })();
