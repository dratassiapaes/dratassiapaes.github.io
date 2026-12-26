// Regras da nuvem (firestore.rules) no simulador oficial do Google. Não toca na nuvem de verdade.
// uso: java -jar cloud-firestore-emulator.jar --port 8790 --rules firestore.rules  e depois: node test/regras.js [porta]
const P = +(process.argv[2] || 8790), RAIZ = 'projects/teste/databases/(default)/documents', b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = uid => b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: uid, user_id: uid, uid, aud: 'teste', iss: 'https://securetoken.google.com/teste', iat: Date.now() / 1000 | 0, exp: (Date.now() / 1000 | 0) + 3600, firebase: { sign_in_provider: 'password', identities: {} } }) + '.';
const pede = async (acao, corpo, uid, pai = '') => { const r = await fetch(`http://127.0.0.1:${P}/v1/${RAIZ}${pai}:${acao}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer ' + token(uid) } : {}) }, body: JSON.stringify(corpo) }); const j = await r.json(); const e = (Array.isArray(j) ? j[0] : j)?.error; return e ? { erro: e.status } : { j }; };
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', cod = () => Array.from({ length: 24 }, () => L[Math.random() * L.length | 0]).join('');
const v = x => typeof x === 'number' ? { integerValue: String(x) } : x instanceof Date ? { timestampValue: x.toISOString() } : { stringValue: x }, fs = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
const n = (uid, pasta, id) => `${RAIZ}/clinicas/${uid}/${pasta}/${id}`, dia = Math.floor(Date.now() / 864e5), D = d => new Date(Date.now() + d * 864e5);
const conv = (uid, id, o) => pede('commit', { writes: [{ update: { name: n(uid, 'convites', id), fields: fs(o) } }] }, uid);
const resp = (uid, id, c, x = {}) => ({ update: { name: n(uid, 'respostas', id), fields: fs({ conv: c, txt: '{"v":1}', ...x }) }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } });
const conta = (uid, c, o) => ({ update: { name: n(uid, 'convites', c), fields: fs(o) }, updateMask: { fieldPaths: Object.keys(o) }, currentDocument: { exists: true } });
const le = (nome, uid) => pede('batchGet', { documents: [nome] }, uid), grava = (w, uid) => pede('commit', { writes: w }, uid);
let ok = 0, mal = 0; const deve = (t, r, passa) => { const foi = !r.erro; foi === passa && (passa || r.erro === 'PERMISSION_DENIED' || r.erro === 'ALREADY_EXISTS') ? ok++ : (mal++, console.log('FALHOU:', t, '→', r.erro || 'passou')); };
(async () => {
  const U = 'dona' + Date.now(), O = 'outra' + Date.now(), a = cod(), vencido = cod(), g = cod();
  deve('a dona cria convite', await conv(U, a, { tipo: 'ficha', ate: D(15), txt: '{}', pid: 'p1' }), true); await conv(U, vencido, { tipo: 'ficha', ate: D(-1), txt: '{}', pid: 'p1' }); await conv(U, g, { tipo: 'novo', ate: D(3650), txt: '{}', pid: '' });
  await grava([{ update: { name: n(U, 'registros', 'patients|p1'), fields: fs({ dados: 'segredo' }) } }], U);
  // o que já valia
  deve('a dona lê o próprio registro', await le(n(U, 'registros', 'patients|p1'), U), true); deve('outra conta não lê', await le(n(U, 'registros', 'patients|p1'), O), false); deve('sem conta não lê registro', await le(n(U, 'registros', 'patients|p1')), false);
  deve('sem conta não grava registro', await grava([{ update: { name: n(U, 'registros', 'patients|p2'), fields: fs({ dados: 'x' }) } }]), false); deve('sem conta não apaga registro', await grava([{ delete: n(U, 'registros', 'patients|p1') }]), false);
  deve('sem conta não lista registros', await pede('runQuery', { structuredQuery: { from: [{ collectionId: 'registros' }] } }, null, `/clinicas/${U}`), false);
  // convites
  deve('sem conta abre o convite pelo código', await le(n(U, 'convites', a)), true); deve('convite vencido não abre', await le(n(U, 'convites', vencido)), false); deve('código inventado não abre', await le(n(U, 'convites', cod())), false);
  for (const c of ['convites', 'respostas']) { deve('sem conta não lista ' + c, await pede('runQuery', { structuredQuery: { from: [{ collectionId: c }] } }, null, `/clinicas/${U}`), false); deve('não lista por grupo ' + c, await pede('runQuery', { structuredQuery: { from: [{ collectionId: c, allDescendants: true }] } }), false); }
  deve('sem conta não cria convite', await grava([{ update: { name: n(U, 'convites', cod()), fields: fs({ tipo: 'novo', ate: D(9), txt: '{}' }) } }]), false); deve('sem conta não muda convite de paciente', await grava([conta(U, a, { pid: 'p2' })]), false); deve('sem conta não estica a validade', await grava([conta(U, g, { ate: D(9999) })]), false); deve('sem conta não apaga convite', await grava([{ delete: n(U, 'convites', a) }]), false);
  // resposta de paciente
  deve('resposta com outro código', await grava([resp(U, cod(), a)]), false); deve('resposta de convite vencido', await grava([resp(U, vencido, vencido)]), false); deve('resposta sem convite', await grava([resp(U, a, cod())]), false); deve('resposta na conta errada', await grava([resp(O, a, a)]), false);
  deve('resposta com campo a mais', await grava([resp(U, a, a, { x: 'y' })]), false); deve('resposta enorme', await grava([resp(U, a, a, { txt: 'x'.repeat(220001) })]), false);
  { const w = resp(U, a, a); delete w.updateTransforms; w.update.fields.em = v(D(-3)); deve('hora inventada', await grava([w]), false); }
  deve('resposta certa', await grava([resp(U, a, a, { txt: 'x'.repeat(200000) })]), true); deve('segunda resposta no mesmo link', await grava([resp(U, a, a)]), false); { const w = resp(U, a, a); delete w.currentDocument; deve('trocar a resposta', await grava([w]), false); }
  deve('convite respondido não abre mais', await le(n(U, 'convites', a)), false); deve('sem conta não lê a resposta', await le(n(U, 'respostas', a)), false); deve('sem conta não apaga a resposta', await grava([{ delete: n(U, 'respostas', a) }]), false); deve('outra conta não lê a resposta', await le(n(U, 'respostas', a), O), false);
  deve('a dona lê a resposta', await pede('runQuery', { structuredQuery: { from: [{ collectionId: 'respostas' }], orderBy: [{ field: { fieldPath: 'em' }, direction: 'ASCENDING' }], limit: 10 } }, U, `/clinicas/${U}`), true); deve('a dona apaga convite e resposta', await grava([{ delete: n(U, 'convites', a) }, { delete: n(U, 'respostas', a) }], U), true); deve('depois de apagada, o link não vale mais', await grava([resp(U, a, a)]), false);
  // link aberto
  const nova = (k, r = cod(), d = dia) => grava([resp(U, r, g), conta(U, g, { dia: d, n: k, ult: r })]);
  deve('link aberto: resposta sem contar', await grava([resp(U, cod(), g)]), false); deve('contar sem resposta', await grava([conta(U, g, { dia, n: 1, ult: cod() })]), false); deve('primeira do dia', await nova(1), true); deve('voltar a contagem', await nova(1), false); deve('pular a contagem', await nova(5), false); deve('dia errado', await nova(1, cod(), dia - 1), false); deve('dia futuro', await nova(1, cod(), dia + 1), false);
  { const r1 = cod(), r2 = cod(); deve('duas respostas numa contagem só', await grava([resp(U, r1, g), resp(U, r2, g), conta(U, g, { dia, n: 2, ult: r1 })]), false); }
  deve('segunda do dia', await nova(2), true); const rep = cod(); deve('terceira', await nova(3, rep), true); deve('repetir o mesmo código', await nova(4, rep), false); { const r = cod(); deve('trocar o texto do convite junto', await grava([resp(U, r, g), conta(U, g, { dia, n: 4, ult: r, txt: 'golpe' })]), false); }
  for (let i = 4; i <= 60; i++) { const r = await nova(i); if (r.erro) { deve('resposta ' + i, r, true); break; } } deve('a 61ª do dia', await nova(61), false); deve('o convite aberto continua abrindo', await le(n(U, 'convites', g)), true);
  await conv(U, g, { tipo: 'novo', ate: D(3650), txt: '{}', pid: '', dia: dia - 1, n: 60, ult: cod() }); deve('no dia seguinte recomeça', await nova(1), true);
  await grava([{ delete: n(U, 'convites', g) }], U); deve('link trocado para de valer', await nova(1), false);
  console.log(`${ok} de ${ok + mal} regras conferidas`); process.exit(mal ? 1 : 0);
})();
