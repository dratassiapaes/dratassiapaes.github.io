/* ======================= RELATÓRIOS ======================= */
Pages.relatorios = {
  title: () => 'Relatórios',
  render() {
    const de = state.relDe, ate = state.relAte, inP = d => d && d >= de && d <= ate;
    const tr = DB.all('transactions'), ags = DB.all('appointments').filter(a => !a.bloqueio && inP(a.data));
    const rec = tr.filter(x => x.tipo === 'receita' && inP(x.pagoEm)), desp = tr.filter(x => x.tipo === 'despesa' && inP(x.pagoEm));
    const R = sum(rec, 'valor'), D = sum(desp, 'valor'), at = ags.filter(a => a.status === 'Atendido'), falt = ags.filter(a => a.status === 'Faltou'), canc = ags.filter(a => a.status === 'Cancelado');
    const novos = DB.all('patients').filter(p => inP(p.criadoEm));
    const pacAt = new Set(at.map(a => a.pacienteId)).size;
    const porProc = {}; at.forEach(a => (a.procedimentos || []).forEach(id => { const p = proc(id); if (!p) return; porProc[p.nome] = porProc[p.nome] || { n: 0, v: 0, c: 0 }; porProc[p.nome].n++; porProc[p.nome].v += +p.preco || 0; porProc[p.nome].c += +p.custo || 0; }));
    const porCat = {}; at.forEach(a => (a.procedimentos || []).forEach(id => { const p = proc(id); if (p) porCat[p.categoria] = (porCat[p.categoria] || 0) + (+p.preco || 0); }));
    const top = {}; rec.filter(x => x.pacienteId).forEach(x => top[x.pacienteId] = (top[x.pacienteId] || 0) + x.valor);
    const origem = {}; novos.forEach(p => origem[p.origem || 'Não informado'] = (origem[p.origem || 'Não informado'] || 0) + 1);
    const forma = {}; rec.forEach(x => forma[x.forma || 'Outro'] = (forma[x.forma || 'Outro'] || 0) + x.valor);
    const dcat = {}; desp.forEach(x => dcat[x.categoria] = (dcat[x.categoria] || 0) + x.valor);
    const hb = (obj, fmt = brl, color = '') => { const e = Object.entries(obj).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...e.map(x => x[1])); return e.length ? e.map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)}</span><b>${fmt(v)}</b></div><div class="track"><div class="fill" style="width:${v / mx * 100}%;${color ? 'background:' + color : ''}"></div></div></div>`).join('') : '<div class="muted small">Sem dados no período.</div>'; };
    const t = todayISO(), y = t.slice(0, 4);
    const quick = [['Este mês', t.slice(0, 8) + '01', t], ['Mês passado', addMonths(t.slice(0, 8) + '01', -1), addDays(t.slice(0, 8) + '01', -1)], ['Últimos 90 dias', addDays(t, -90), t], ['Este ano', y + '-01-01', t], ['Ano passado', (y - 1) + '-01-01', (y - 1) + '-12-31']];
    return `<div class="toolbar"><input type="date" value="${de}" style="width:auto" onchange="state.relDe=this.value;refresh()"><span class="muted">até</span><input type="date" value="${ate}" style="width:auto" onchange="state.relAte=this.value;refresh()">
      <div class="seg">${quick.map(([l, a, b]) => `<button class="${de === a && ate === b ? 'on' : ''}" onclick="state.relDe='${a}';state.relAte='${b}';refresh()">${l}</button>`).join('')}</div><div class="grow"></div><button class="btn" onclick="Pages.relatorios.print()">${icon('print', 18)} Imprimir</button></div>
    <div class="grid g4 mb">
      <div class="card kpi ok"><span class="lbl">Receitas</span><span class="val">${brl(R)}</span></div>
      <div class="card kpi err"><span class="lbl">Despesas</span><span class="val">${brl(D)}</span></div>
      <div class="card kpi p"><span class="lbl">Lucro</span><span class="val">${brl(R - D)}</span><span class="sub">Margem ${R ? Math.round((R - D) / R * 100) : 0}%</span></div>
      <div class="card kpi"><span class="lbl">Ticket médio</span><span class="val">${brl(pacAt ? R / pacAt : 0)}</span><span class="sub">por paciente atendido</span></div>
      <div class="card kpi"><span class="lbl">Atendimentos realizados</span><span class="val">${at.length}</span><span class="sub">${pacAt} paciente(s) único(s)</span></div>
      <div class="card kpi warn"><span class="lbl">Faltas</span><span class="val">${falt.length}</span><span class="sub">${ags.length ? Math.round(falt.length / ags.length * 100) : 0}% dos agendamentos</span></div>
      <div class="card kpi"><span class="lbl">Cancelamentos</span><span class="val">${canc.length}</span></div>
      <div class="card kpi ok"><span class="lbl">Novos pacientes</span><span class="val">${novos.length}</span></div></div>
    <div class="grid g2" id="relBody">
      <div class="card"><h3>${icon('sparkles')} Procedimentos realizados</h3>${Object.keys(porProc).length ? `<table class="tbl"><tr><th>Procedimento</th><th class="right">Qtd</th><th class="right">Valor (tabela)</th><th class="right hide-sm">Lucro bruto</th></tr>${Object.entries(porProc).sort((a, b) => b[1].v - a[1].v).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="right">${v.n}</td><td class="right nowrap">${brl(v.v)}</td><td class="right nowrap hide-sm">${brl(v.v - v.c)}</td></tr>`).join('')}</table>` : '<div class="muted small">Sem atendimentos no período.</div>'}</div>
      <div class="card"><h3>${icon('layers')} Faturamento por área (valor de tabela)</h3>${hb(porCat)}<h3 class="mt">${icon('money')} Recebido por forma de pagamento</h3>${hb(forma)}</div>
      <div class="card"><h3>${icon('star')} Top 10 pacientes (receita)</h3>${Object.keys(top).length ? Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, v], i) => `<div class="li" onclick="location.hash='#/paciente/${id}'"><b style="width:22px">${i + 1}º</b><div class="grow t">${esc(pacNome(id))}</div><b>${brl(v)}</b></div>`).join('') : '<div class="muted small">Sem dados.</div>'}</div>
      <div class="card"><h3>${icon('chart')} Despesas por categoria</h3>${hb(dcat, brl, '#c9a87e')}<h3 class="mt">${icon('users')} Origem dos novos pacientes</h3>${hb(origem, v => v + ' paciente(s)', 'var(--accent)')}</div>
    </div>`;
  },
  print() { const el = $('#main').cloneNode(true); $$('.toolbar,button,input', el).forEach(x => x.remove()); printDoc(`Relatório gerencial — ${fmtDate(state.relDe)} a ${fmtDate(state.relAte)}`, `<style>.grid{display:block}.card{border:1px solid #ddd;border-radius:8px;padding:10px;margin-bottom:10px;page-break-inside:avoid}.kpi{display:inline-block;width:23%;margin:0 1% 8px 0;vertical-align:top}.kpi .lbl{font-size:9pt;color:#666;display:block}.kpi .val{font-size:13pt;font-weight:bold}.kpi .sub{font-size:8pt;color:#666;display:block}.ic{display:none}.hbar .top{display:flex;justify-content:space-between;font-size:10pt}.hbar .track{height:6px;background:#eee;border-radius:4px}.hbar .fill{height:6px;background:#c9a06c;border-radius:4px}.li{display:flex;gap:8px;font-size:10pt}.li .grow{flex:1}.hide-sm{display:table-cell}</style>${el.innerHTML}`, { semAssinatura: true }); },
};

'use strict';
