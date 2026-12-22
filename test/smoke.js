// Fumaça: abre todas as telas em todos os formatos (em paralelo).
// uso: node test/smoke.js [pastaDaBuild] [pastaScreenshots|-] [formatos: ipad,iphone] [filtro de tela: financeiro,pac]
const { abrir } = require('./harness'); const fs = require('fs');
(async () => { const dir = process.argv[2] || '.', shots = process.argv[3] === '-' ? '' : process.argv[3], vps = (process.argv[4] || 'ipad,ipadv,iphone,desktop').split(','), filtro = (process.argv[5] || '').split(','); if (shots) fs.mkdirSync(shots, { recursive: true }); let ruim = 0;
  await Promise.all(vps.map(async vp => { const t = await abrir({ dir, viewport: vp });
    const rotas = await t.page.evaluate(() => { const p = DB.all('patients')[0].id; return [...Object.keys(Pages).filter(k => k !== 'paciente'), ...PTABS.map(x => `paciente/${p}/${x[0]}`)]; });
    for (const r of rotas.filter(r => filtro.some(f => r.replace(/paciente\/[^/]+\//, 'pac-').includes(f)))) { const n = t.erros.length; await t.ir(r); const v = await t.vazamentos(); if (shots) await t.page.screenshot({ path: `${shots}/${vp}-${r.replace(/paciente\/[^/]+\//, 'pac-')}.png`, fullPage: vp !== 'iphone' });
      if (v.length || t.erros.length > n) { ruim++; console.log('✗', vp, r.replace(/\/[^/]{12,}\//, '/ID/'), v.join(', '), t.erros.slice(n).join(' | ')); } }
    console.log(vp, rotas.length, 'telas'); await t.fechar(); }));
  console.log(ruim ? ruim + ' problema(s)' : 'TUDO OK'); process.exit(ruim ? 1 : 0); })();
