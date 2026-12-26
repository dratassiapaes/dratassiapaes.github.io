/* ======================= RELATÓRIOS =======================
   Rel.calc(de, ate) faz TODAS as contas (sem tela), para poder ser conferido em teste (test/julia.js). */
const relR = v => Math.round((v + Number.EPSILON) * 100) / 100;
const Rel = {
  fimMes: d => addDays(addMonths(d.slice(0, 8) + '01', 1), -1),
  /* período anterior equivalente: meses com meses (mesmos dias), o resto com a mesma quantidade de dias */
  anterior(de, ate) {
    if (de.slice(8) === '01') { const n = (+ate.slice(0, 4) - +de.slice(0, 4)) * 12 + +ate.slice(5, 7) - +de.slice(5, 7) + 1; const a = addMonths(de, -n); const b = ate === this.fimMes(ate) ? this.fimMes(addMonths(ate.slice(0, 8) + '01', -n)) : addMonths(ate, -n); return [a, b]; }
    const n = diffDays(de, ate) + 1; return [addDays(de, -n), addDays(de, -1)];
  },
  /* união de intervalos [s,e) recortada em [a,b): lista sem sobreposição */
  uniao(l, a, b) { const o = []; l.map(([s, e]) => [Math.max(s, a), Math.min(e, b)]).filter(([s, e]) => e > s).sort((x, y) => x[0] - y[0]).forEach(([s, e]) => { const u = o[o.length - 1]; if (u && s <= u[1]) u[1] = Math.max(u[1], e); else o.push([s, e]); }); return o; },
  tam: l => l.reduce((s, [a, b]) => s + b - a, 0),
  /* minutos em comum entre duas listas já unidas */
  comum(x, y) { let t = 0; x.forEach(([a, b]) => y.forEach(([c, d]) => { t += Math.max(0, Math.min(b, d) - Math.max(a, c)); })); return t; },
  ocupacao(de, ate) {
    const c = S().agenda, ini = hm2min(c.inicio), fim = hm2min(c.fim), dias = (c.dias || []).map(Number), pausas = S().agendaPausas ?? [], porDia = {};
    DB.all('appointments').forEach(a => { if (a.data >= de && a.data <= ate && !['Cancelado', 'Faltou'].includes(a.status)) (porDia[a.data] = porDia[a.data] || []).push(a); });
    const r = { usado: 0, disp: 0, dias: 0, turnos: {} };
    for (let d = de; d <= ate; d = addDays(d, 1)) {
      const w = parseISO(d).getDay(); if (!dias.includes(w) || fim <= ini) continue; r.dias++;
      const iv = a => a.diaInteiro ? [0, 1440] : [hm2min(a.hora), hm2min(a.hora) + (+a.duracao || +c.slot || 30)], l = porDia[d] || [];
      const ps = pausas.filter(p => (p.dias || []).map(Number).includes(w)).map(p => [hm2min(p.inicio), hm2min(p.fim)]);
      [['manha', ini, Math.min(fim, 720)], ['tarde', Math.max(ini, 720), fim]].forEach(([k, a, b]) => {
        if (b <= a) return; const at = this.uniao(l.filter(x => !x.bloqueio).map(iv), a, b), bl = this.uniao([...l.filter(x => x.bloqueio).map(iv), ...ps], a, b);
        const u = this.tam(at), disp = b - a - this.tam(bl) + this.comum(at, bl); r.usado += u; r.disp += disp; // atendimento feito em cima de pausa conta como hora aberta
        const q = r.turnos[w + k] = r.turnos[w + k] || { dia: w, turno: k, usado: 0, disp: 0 }; q.usado += u; q.disp += disp;
      });
    }
    r.pct = r.disp ? r.usado / r.disp * 100 : null; return r;
  },
  calc(de, ate) {
    const inP = d => !!d && d >= de && d <= ate, t = todayISO(), tr = DB.all('transactions'), todos = DB.all('appointments').filter(a => !a.bloqueio), ags = todos.filter(a => inP(a.data)), r = { de, ate };
    const add = (o, k, v) => { o[k] = relR((o[k] || 0) + v); };
    /* dinheiro */
    const pd = Fin.periodo(de, ate), { rec, dev, desp } = pd, arec = tr.filter(x => x.tipo === 'receita' && !x.pagoEm && inP(x.vencimento));
    r.recebido = pd.recebido; r.bruto = pd.bruto; r.devolvido = pd.devolvido; r.aReceber = relR(sum(arec, 'valor')); r.faturamento = relR(r.recebido + r.aReceber); r.vencido = relR(sum(arec.filter(x => x.vencimento < t), 'valor')); r.despesas = pd.despesas; r.taxas = pd.taxas; r.resultado = pd.sobrou; r.margem = r.recebido > 0 ? r.resultado / r.recebido * 100 : null;
    r.formas = Fin.porForma(pd); r.despCat = {}; desp.forEach(x => add(r.despCat, x.categoria || 'Outros', +x.valor || 0));
    // por paciente, a devolução também sai na data em que o dinheiro voltou
    const mov = [...rec.map(x => [x.pacienteId, +x.valor || 0, x.pagoEm]), ...dev.map(d => [d.pacienteId || DB.get('transactions', d.devolucaoDe)?.pacienteId, -d.valor || 0, d.pagoEm])];
    r.top = {}; mov.forEach(([p, v]) => { if (p) add(r.top, p, v); }); Object.keys(r.top).forEach(k => r.top[k] > 0 || delete r.top[k]);
    r.porDia = {}; mov.forEach(([, v, d]) => add(r.porDia, d, v));
    /* agenda */
    const at = ags.filter(a => a.status === 'Atendido'); r.atendimentos = at.length; r.faltas = ags.filter(a => a.status === 'Faltou').length; r.cancelados = ags.filter(a => a.status === 'Cancelado').length; r.agendados = ags.length;
    r.pctFaltas = r.atendimentos + r.faltas ? r.faltas / (r.atendimentos + r.faltas) * 100 : null; r.pctCancel = ags.length ? r.cancelados / ags.length * 100 : null; r.valorFaltas = relR(sum(ags.filter(a => a.status === 'Faltou'), 'valor'));
    r.ocup = this.ocupacao(de, ate); r.pctOcup = r.ocup.pct;
    r.pico = {}; r.picoN = 0; ags.filter(a => !['Cancelado', 'Faltou'].includes(a.status)).forEach(a => { const k = parseISO(a.data).getDay() + '-' + Math.floor(hm2min(a.hora) / 60); r.pico[k] = (r.pico[k] || 0) + 1; r.picoN++; });
    /* pacientes */
    const ids = new Set(at.map(a => a.pacienteId)); r.pacientes = ids.size; r.ticket = ids.size ? relR(r.recebido / ids.size) : null;
    const prim = {}; todos.forEach(a => { if (a.status === 'Atendido' && (!prim[a.pacienteId] || a.data < prim[a.pacienteId])) prim[a.pacienteId] = a.data; });
    r.novos = [...ids].filter(i => prim[i] >= de).length; r.recorrentes = ids.size - r.novos;
    const cad = DB.all('patients').filter(p => inP(p.criadoEm)); r.cadastros = cad.length; r.origem = {}; cad.forEach(p => { const o = p.origem || 'Não informado'; r.origem[o] = (r.origem[o] || 0) + 1; });
    r.origemRec = {}; mov.forEach(([i, v]) => { const p = i && pac(i); if (p) add(r.origemRec, p.origem || 'Não informado', v); });
    const ini = addDays(ate, -180), base = new Set(), volta = new Set(); todos.forEach(a => { if (a.status !== 'Atendido') return; if (a.data >= addDays(ate, -365) && a.data < ini) base.add(a.pacienteId); else if (a.data >= ini && a.data <= ate) volta.add(a.pacienteId); });
    r.retBase = base.size; r.retVolta = [...base].filter(i => volta.has(i)).length; r.retencao = base.size ? r.retVolta / base.size * 100 : null;
    /* orçamentos */
    const bs = DB.all('budgets').filter(b => inP(b.data) && !b.anulado && b.status !== 'Cancelado'), ok = bs.filter(b => ['Aprovado', 'Em tratamento', 'Concluído'].includes(b.status)); r.orc = bs.length; r.orcOk = ok.length; r.orcAberto = bs.filter(b => b.status === 'Em aberto').length; r.orcValor = relR(sum(bs.map(b => Orc.total(b)))); r.orcOkValor = relR(sum(ok.map(b => Orc.total(b)))); r.conversao = bs.length ? ok.length / bs.length * 100 : null;
    /* procedimentos: valor do atendimento dividido na proporção da tabela; sem valor lançado, usa a tabela */
    const m = {}; r.areas = {}; at.forEach(a => { const ps = (a.procedimentos || []).map(proc).filter(Boolean), tab = sum(ps, 'preco'), v = +a.valor || 0; ps.forEach(p => { const val = v > 0 ? (tab ? v * (+p.preco || 0) / tab : v / ps.length) : +p.preco || 0; const o = m[p.id] = m[p.id] || { id: p.id, nome: p.nome, cat: p.categoria, n: 0, valor: 0, custo: 0, min: 0 }; o.n++; o.valor += val; o.custo += +p.custo || 0; o.min += +p.duracao || 0; add(r.areas, p.categoria || 'Outros', val); }); });
    r.procs = Object.values(m).map(o => { const lucro = relR(o.valor - o.custo); return { ...o, valor: relR(o.valor), custo: relR(o.custo), lucro, margem: o.valor ? lucro / o.valor * 100 : null, hora: o.min ? relR(lucro / (o.min / 60)) : null }; });
    r.nps = CRM.nps(DB.all('surveys').filter(s => inP(s.data)));
    return r;
  },
  /* 12 meses até o mês informado: entrou x saiu (devolução sai do que entrou) */
  meses(ym) { const l = []; for (let i = 11; i >= 0; i--) l.push({ m: addMonths(ym + '-01', -i).slice(0, 7), r: 0, d: 0, t: 0 }); const ix = Object.fromEntries(l.map(x => [x.m, x])); DB.all('transactions').forEach(x => { const o = x.pagoEm && ix[x.pagoEm.slice(0, 7)]; if (!o) return; const v = +x.valor || 0; if (Fin.ehDevol(x)) o.r -= v; else o[x.tipo === 'receita' ? 'r' : 'd'] += v; o.t += Fin.valorTaxa(x); }); l.forEach(o => ['r', 'd', 't'].forEach(k => { o[k] = relR(o[k]); })); return l; },
  /* metas do mês da data final */
  metas(ate) {
    const de = ate.slice(0, 8) + '01', fim = this.fimMes(ate), t = todayISO(), r = this.calc(de, fim), g = S().metas ?? {}, dias = (S().agenda.dias || []).map(Number);
    let tot = 0, foi = 0; for (let d = de; d <= fim; d = addDays(d, 1)) if (dias.includes(parseISO(d).getDay())) { tot++; if (d <= t) foi++; }
    return { ym: ate.slice(0, 7), tot, foi, resta: tot - foi, l: [['recebido', 'Recebido', r.recebido, +(S().metaMensal ?? 0), brl], ['atendimentos', 'Atendimentos', r.atendimentos, +g.atendimentos || 0, String], ['novos', 'Pacientes novos', r.novos, +g.novos || 0, String]].filter(x => x[3] > 0).map(([k, l, v, alvo, f]) => ({ k, l, v, alvo, f, pct: v / alvo * 100 })) };
  },
};

const relPct = v => v === null || v === undefined ? '—' : `${v.toLocaleString('pt-BR', { maximumFractionDigits: v && Math.abs(v) < 10 ? 1 : 0 })}%`;
const relBrl = v => v === null ? '—' : brl(v); // sempre com centavos: lado a lado no mesmo formato e com o mesmo número do Financeiro
const relCurto = v => Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : numBR(Math.round(v));
const relH = m => `${numBR(Math.round(m / 6) / 10)} h`;
/* [campo, nome, formato, sobe é bom? (1, -1, 0), tipo de comparação, como é calculado, números usados] */
const REL_KPI = {
  Dinheiro: [
    ['faturamento', 'Faturamento', relBrl, 1, '%', 'O que os pacientes já pagaram no período mais as parcelas que vencem nele e ainda não foram pagas. É diferente da Receita em Financeiro, Resultado, que conta cada venda inteira no mês em que foi feita. Por isso os dois valores podem não bater. O que foi devolvido a pacientes já está descontado.', r => [['Recebido', brl(r.recebido)], ['A receber', brl(r.aReceber)]]],
    ['recebido', 'Recebido', relBrl, 1, '%', 'Soma do que os pacientes pagaram dentro do período, menos o que foi devolvido a eles no mesmo período. Antes das taxas de cartão.', r => [['Pago pelos pacientes', brl(r.bruto)], ['Devolvido a pacientes', r.devolvido ? '− ' + brl(r.devolvido) : brl(0)]]],
    ['aReceber', 'A receber', relBrl, 0, '%', 'Receitas ainda não pagas com vencimento dentro do período. Vencido é a parte cuja data já passou.', r => [['Total em aberto', brl(r.aReceber)], ['Já vencido', brl(r.vencido)]]],
    ['despesas', 'Despesas', relBrl, -1, '%', 'Soma das despesas com data de pagamento dentro do período. Devolução a paciente não entra aqui: ela já sai do recebido.', r => [['Despesas pagas', brl(r.despesas)]]],
    ['resultado', 'Sobrou', relBrl, 1, '%', 'Recebido menos as taxas de cartão e as despesas pagas no período. A margem é o que sobrou dividido pelo recebido.', r => [['Recebido', brl(r.recebido)], ['Taxas de cartão', brl(r.taxas)], ['Despesas', brl(r.despesas)], ['Margem', relPct(r.margem)]]],
    ['ticket', 'Valor médio por paciente', relBrl, 1, '%', 'Recebido no período dividido pelo número de pacientes diferentes atendidos no período.', r => [['Recebido', brl(r.recebido)], ['Pacientes atendidos', r.pacientes]]],
  ],
  Agenda: [
    ['atendimentos', 'Atendimentos', v => String(v), 1, '%', 'Agendamentos do período com situação Atendido.', r => [['Atendidos', r.atendimentos], ['Pacientes diferentes', r.pacientes]]],
    ['pctOcup', 'Ocupação', relPct, 1, 'pp', 'Horas com paciente divididas pelas horas abertas nos dias e no expediente das Configurações. Pausas e bloqueios saem das horas abertas; faltas, cancelamentos e horários fora do expediente não contam.', r => [['Horas usadas', relH(r.ocup.usado)], ['Horas abertas', relH(r.ocup.disp)], ['Dias de atendimento', r.ocup.dias]]],
    ['pctFaltas', 'Faltas', relPct, -1, 'pp', 'Faltas divididas por atendidos mais faltas.', r => [['Faltas', r.faltas], ['Atendidos', r.atendimentos], ['Valor previsto nas faltas', brl(r.valorFaltas)]]],
    ['pctCancel', 'Cancelamentos', relPct, -1, 'pp', 'Agendamentos cancelados divididos por todos os agendamentos do período.', r => [['Cancelados', r.cancelados], ['Agendamentos', r.agendados]]],
  ],
  Pacientes: [
    ['novos', 'Pacientes novos', v => String(v), 1, '%', 'Pacientes atendidos no período cujo primeiro atendimento registrado aconteceu dentro dele.', r => [['Novos', r.novos], ['Recorrentes', r.recorrentes], ['Cadastros criados', r.cadastros]]],
    ['retencao', 'Retenção', relPct, 1, 'pp', 'De quem foi atendido entre 12 e 6 meses antes do fim do período, quantos voltaram nos últimos 6 meses.', r => [['Atendidos antes', r.retBase], ['Voltaram', r.retVolta]]],
    ['conversao', 'Orçamentos aprovados', relPct, 1, 'pp', 'Dos orçamentos feitos no período, quantos já foram aprovados. Os que ainda estão em aberto contam no total, então o número pode subir depois.', r => [['Feitos', `${r.orc} (${brl(r.orcValor)})`], ['Aprovados', `${r.orcOk} (${brl(r.orcOkValor)})`], ['Em aberto', r.orcAberto]]],
    ['nps', 'Nota de satisfação', v => v === null ? '—' : (v > 0 ? '+' : '') + v, 1, 'pt', 'Porcentagem de notas 9 e 10 menos a porcentagem de notas 0 a 6 na pesquisa de satisfação. Vai de −100 a +100. É o índice conhecido como NPS.', r => [['Respostas', r.nps.n], ['Notas 9 e 10', r.nps.prom], ['Notas 0 a 6', r.nps.det]]],
  ],
};
const RelUI = {
  val: (r, k) => k === 'nps' ? r.nps.nps : r[k],
  delta(r, a, [k, , , bom, tipo]) {
    const v = this.val(r, k), p = this.val(a, k); if (v === null || p === null || (tipo === '%' && !p)) return { txt: 'sem comparação', cls: '' };
    const d = tipo === '%' ? (v - p) / Math.abs(p) * 100 : v - p, n = Math.round(d); if (!n) return { txt: 'igual ao anterior', cls: '' };
    return { txt: `${n > 0 ? '↑' : '↓'} ${numBR(Math.abs(n))}${tipo === '%' ? '%' : Math.abs(n) === 1 ? ' ponto' : ' pontos'}`, cls: !bom ? '' : n * bom > 0 ? 'ok-t' : 'err-t' };
  },
  explica(k) {
    const q = Object.values(REL_KPI).flat().find(x => x[0] === k), { r, a } = this.dados, f = q[2] === relBrl ? v => v === null ? '—' : brl(v) : q[2], A = q[6](a);
    UI.sheet(q[1], `<p style="margin-top:0"><b>Como é calculado.</b> ${q[5]}</p><table class="tbl"><thead><tr><th></th><th class="right">Período</th><th class="right">Anterior</th></tr></thead><tbody>${q[6](r).map(([l, v], i) => `<tr><td>${l}</td><td class="right">${v}</td><td class="right muted">${A[i][1]}</td></tr>`).join('')}<tr><td><b>${q[1]}</b></td><td class="right"><b>${f(this.val(r, k))}</b></td><td class="right muted">${f(this.val(a, k))}</td></tr></tbody></table><p class="muted small">Período: ${fmtDate(r.de)} a ${fmtDate(r.ate)}. Anterior: ${fmtDate(a.de)} a ${fmtDate(a.ate)}.</p>`);
  },
  /* ---------- gráficos ---------- */
  teto(v) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(x => x * p).find(x => x >= v) || v; },
  eixo(mx, W, L, T, H) { return [0, .5, 1].map(k => { const y = T + H - k * H; return `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" class="rel-g"/><text x="${L - 7}" y="${y + 4}" text-anchor="end">${relCurto(mx * k)}</text>`; }).join(''); },
  colunas(ms, W = 420) {
    const L = 58, T = 8, H = 170, mx = this.teto(Math.max(1, ...ms.flatMap(x => [x.r, x.d]))), bw = (W - L) / ms.length, w = Math.min(18, bw * .34);
    const col = (x, v, c) => { const h = v / mx * H; if (h <= 0) return ''; const q = Math.min(4, h, w / 2), y = T + H; return `<path class="${c}" d="M${x},${y}V${y - h + q}q0,${-q} ${q},${-q}h${w - 2 * q}q${q},0 ${q},${q}V${y}z"/>`; };
    return `<svg viewBox="0 0 ${W} ${T + H + 26}" role="img" aria-label="Recebido e despesas nos últimos 12 meses">${this.eixo(mx, W, L, T, H)}${ms.map((x, i) => { const cx = L + bw * (i + .5); return `<g class="rel-alvo" tabindex="0" data-i="${i}"><rect x="${L + bw * i}" y="${T}" width="${bw}" height="${H + 26}" class="rel-hit"/>${col(cx - w - 1, x.r, 'rel-f1')}${col(cx + 1, x.d, 'rel-f2')}<text x="${cx}" y="${T + H + 18}" text-anchor="middle">${MES_C[+x.m.slice(5) - 1]}</text></g>`; }).join('')}</svg>`;
  },
  /* recebido acumulado dia a dia, período x anterior */
  acum(r) { const n = diffDays(r.de, r.ate) + 1, o = []; let s = 0; for (let i = 0; i < n; i++) { s += r.porDia[addDays(r.de, i)] || 0; o.push(relR(s)); } return o; },
  linhas(r, a, W = 420) {
    const L = 58, T = 8, H = 170, P = 10, x1 = this.acum(r), x2 = this.acum(a), n = Math.max(x1.length, x2.length), hoje = r.ate > todayISO() ? Math.max(1, diffDays(r.de, todayISO()) + 1) : x1.length, y1 = x1.slice(0, hoje), mx = this.teto(Math.max(1, ...x1, ...x2)), X = i => L + P + (n > 1 ? i / (n - 1) : 0) * (W - L - 2 * P), Y = v => T + H - Math.max(0, v) / mx * H;
    const li = (y, c) => `<polyline class="${c}" points="${y.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`, u = y1.length - 1;
    return `<svg viewBox="0 0 ${W} ${T + H + 26}" class="rel-lin" data-n="${n}" data-l="${L + P}" data-w="${W - L - 2 * P}" data-t="${W}" tabindex="0" role="img" aria-label="Recebido acumulado no período comparado ao anterior">${this.eixo(mx, W, L, T, H)}${li(x2, 'rel-l0')}${li(y1, 'rel-l1')}<circle class="rel-p1" cx="${X(u)}" cy="${Y(y1[u])}" r="5"/><line class="rel-cur" y1="${T}" y2="${T + H}" x1="-9" x2="-9"/>${[0, Math.floor((n - 1) / 2), n - 1].filter((v, i, l) => l.indexOf(v) === i).map((i, j) => `<text x="${X(i)}" y="${T + H + 18}" text-anchor="${j === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${n > 45 ? fmtDate(addDays(r.de, i)).slice(0, 5) : `dia ${i + 1}`}</text>`).join('')}</svg>`;
  },
  lerLinha(i) { const { r, a } = this.dados, x = this.acum(r), y = this.acum(a), d = addDays(r.de, i); return `Até ${fmtDate(d).slice(0, 5)}: <b>${d > todayISO() || x[i] === undefined ? '—' : brl(x[i])}</b><span>anterior ${y[i] === undefined ? '—' : brl(y[i])}</span>`; },
  lerMes(x) { return `${MES_C[+x.m.slice(5) - 1]}/${x.m.slice(2, 4)}: entrou <b>${brl(x.r)}</b><span>saiu ${brl(x.d)}, sobrou ${brl(x.r - x.t - x.d)}</span>`; },
  pico(r) {
    const c = S().agenda, dias = [1, 2, 3, 4, 5, 6, 0].filter(d => (c.dias || []).map(Number).includes(d) || Object.keys(r.pico).some(k => +k.split('-')[0] === d)), hs = Object.keys(r.pico).map(k => +k.split('-')[1]); let a = Math.floor(hm2min(c.inicio) / 60), b = Math.ceil(hm2min(c.fim) / 60) - 1; if (hs.length) { a = Math.min(a, ...hs); b = Math.max(b, ...hs); }
    const mx = Math.max(1, ...Object.values(r.pico)); let h = `<table class="rel-pico"><thead><tr><th></th>${dias.map(d => `<th>${DIAS_C[d]}</th>`).join('')}</tr></thead><tbody>`;
    for (let i = a; i <= b; i++) h += `<tr><th>${i}h</th>${dias.map(d => { const v = r.pico[d + '-' + i] || 0; return `<td class="n${v ? Math.ceil(v / mx * 4) : 0}" aria-label="${DIAS[d]} às ${i}h: ${v}">${v || ''}</td>`; }).join('')}</tr>`;
    return h + '</tbody></table>';
  },
  barras(o, f = brl, extra) { const e = Object.entries(o).filter(x => x[1]).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...e.map(x => x[1])); return e.length ? `<div class="rel-hb">${e.map(([k, v]) => `<div><p><span>${esc(k)}</span><b>${f(v)}</b></p><div><i style="width:${Math.max(0, v / mx * 100)}%"></i></div>${extra ? `<small>${extra(k)}</small>` : ''}</div>`).join('')}</div>` : '<div class="muted small">Sem dados no período.</div>'; },
  ordenados(r, o) { return [...r.procs].sort((a, b) => o === 'n' ? b.n - a.n || b.valor - a.valor : (b[o] ?? -1e9) - (a[o] ?? -1e9)); },
  avisos(r, a) {
    const o = [], put = (ic, t, h) => o.push([ic, t, h]);
    if (r.faltas >= 2 && r.pctFaltas >= 8) put('alert', `<b>${r.faltas} faltas</b> no período (${relPct(r.pctFaltas)})${r.valorFaltas ? `, com ${brl(r.valorFaltas)} previstos` : ''}. Confirmar na véspera ajuda a reduzir.`, '#/crm/hoje/faltou');
    if (r.vencido > 0) put('wallet', `<b>${brl(r.vencido)}</b> venceram no período e ainda não entraram.`, '#/crm/hoje/cobranca');
    const ab = DB.all('budgets').filter(b => b.status === 'Em aberto' && diffDays(b.data, todayISO()) >= 3); if (ab.length) put('file', `<b>${brl(sum(ab.map(b => Orc.total(b))))}</b> parados em ${ab.length} orçamento${ab.length > 1 ? 's' : ''} em aberto.`, '#/crm/hoje/orcamento');
    const tu = Object.values(r.ocup.turnos).filter(x => x.disp >= 60).sort((x, y) => x.usado / x.disp - y.usado / y.disp)[0]; if (tu && r.ocup.dias >= 10 && Object.values(r.ocup.turnos).some(x => x.usado) && tu.usado / tu.disp < .5) put('clock', `<b>${DIAS[tu.dia]} de ${tu.turno === 'manha' ? 'manhã' : 'tarde'}</b> é o horário mais vazio: ${relPct(tu.usado / tu.disp * 100)} das horas usadas.`, '#/agenda');
    const h = r.procs.filter(p => p.n >= 2 && p.hora !== null).sort((x, y) => y.hora - x.hora)[0]; if (h && h.hora > 0) put('sparkles', `<b>${esc(h.nome)}</b> é o que mais rende por hora de cadeira: ${relBrl(h.hora)}.`, '');
    return o.slice(0, 4);
  },
  metas(ate) {
    const m = Rel.metas(ate), mes = MESES[+m.ym.slice(5) - 1].toLowerCase(), atual = m.ym === todayISO().slice(0, 7);
    if (!m.l.length) return `<div class="card rel-meta vazio"><div><b>Sem meta para o mês</b><span>Com uma meta, você vê quanto falta por dia de atendimento.</span></div><button class="btn primary crm-b" onclick="App.relMetas()">Definir meta</button></div>`;
    return `<div class="card rel-meta"><div class="rel-mt"><h3>Metas de ${mes}</h3><button class="btn crm-b" onclick="App.relMetas()">${icon('edit', 17)} Alterar</button></div><div class="rel-ms">${m.l.map(x => { const f = x.alvo - x.v; return `<div><p><b>${x.l}</b><strong>${Math.round(x.pct)}%</strong></p><div class="rel-mb" role="progressbar" aria-valuenow="${Math.round(x.pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${x.l}"><i style="width:${Math.max(0, Math.min(100, x.pct))}%"></i>${atual && m.foi < m.tot ? `<u style="left:${m.foi / m.tot * 100}%"></u>` : ''}</div><span>${x.f(x.v)} de ${x.f(x.alvo)}. ${f <= 0 ? 'Meta alcançada.' : atual && m.resta ? `Faltam ${x.k === 'recebido' ? `${brl(f)}, ${brl(f / m.resta)}` : `${f}, ${numBR(Math.ceil(f / m.resta * 10) / 10)}`} por dia de atendimento.` : `Faltaram ${x.f(f)}.`}</span></div>`; }).join('')}</div>${atual ? `<small class="muted">O traço marca o ritmo esperado: ${m.foi} de ${m.tot} dias de atendimento do mês.</small>` : ''}</div>`;
  },
  tabela: (cab, l) => `<details class="rel-tab"><summary>Ver em tabela</summary><div class="tblwrap"><table class="tbl"><thead><tr>${cab.map((c, i) => `<th class="${i ? 'right' : ''}">${c}</th>`).join('')}</tr></thead><tbody>${l.map(x => `<tr>${x.map((c, i) => `<td class="${i ? 'right nowrap' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`,
};
Pages.relatorios = {
  title: () => 'Relatórios',
  periodos() { const t = todayISO(), m = t.slice(0, 8) + '01', y = +t.slice(0, 4); return [['Este mês', m, t], ['Mês passado', addMonths(m, -1), addDays(m, -1)], ['90 dias', addDays(t, -89), t], ['Este ano', y + '-01-01', t], ['Ano passado', y - 1 + '-01-01', y - 1 + '-12-31']]; },
  render() {
    const de = state.relDe, ate = state.relAte, [ad, aa] = Rel.anterior(de, ate), r = Rel.calc(de, ate), a = Rel.calc(ad, aa); const ms = Rel.meses(ate.slice(0, 7)); RelUI.dados = { r, a, ms };
    const o = state.relOrd || 'n', ps = RelUI.ordenados(r, o), av = RelUI.avisos(r, a), mxp = Math.max(1, ...ps.map(p => p[o] || 0)), n = diffDays(de, ate) + 1, leg = (x, y, l = '') => `<div class="rel-leg ${l}"><span><i class="a"></i>${x}</span><span><i class="b"></i>${y}</span></div>`;
    const card = q => { const d = RelUI.delta(r, a, q); return `<button class="card rel-k" onclick="RelUI.explica('${q[0]}')" aria-label="${q[1]}: ver como é calculado"><span>${q[1]}<i>?</i></span><b>${q[2](RelUI.val(r, q[0]))}</b><small class="${d.cls}">${d.txt}</small></button>`; };
    return `<div class="rel-top"><div class="seg">${this.periodos().map(([l, x, y]) => `<button class="${de === x && ate === y ? 'on' : ''}" onclick="Pages.relatorios.ir('${x}','${y}')">${l}</button>`).join('')}</div>
      <div class="rel-datas"><input type="date" aria-label="De" value="${de}" onchange="Pages.relatorios.ir(this.value,state.relAte)"><span>até</span><input type="date" aria-label="Até" value="${ate}" onchange="Pages.relatorios.ir(state.relDe,this.value)"></div>
      <div class="btns"><button class="btn crm-b" onclick="Pages.relatorios.csv()">${icon('download', 18)} Planilha</button><button class="btn crm-b" onclick="Pages.relatorios.print()">${icon('print', 18)} Imprimir</button></div></div>
    <p class="muted small rel-cmp">Comparado com ${fmtDate(ad)} a ${fmtDate(aa)}. Toque em um número para ver como é calculado.</p>
    ${RelUI.metas(ate)}
    ${Object.entries(REL_KPI).map(([g, l], i) => `<h2 class="rel-h">${g}</h2>${i ? '' : '<p class="muted small rel-crit">Faturamento é o que entrou mais o que vence no período. A Receita em Financeiro, Resultado, conta a venda no mês em que foi feita, então os valores podem ser diferentes.</p>' + (r.devolvido ? `<p class="small rel-crit" data-devol>Recebido e Faturamento: ${Fin.devolTxt(r.devolvido)} a pacientes no período.</p>` : '')}<div class="rel-ks n${l.length}">${l.map(card).join('')}</div>`).join('')}
    ${av.length ? `<h2 class="rel-h">O que merece atenção</h2><div class="card rel-av">${av.map(([ic, t, h]) => `<${h ? `a href="${h}"` : 'div'}>${icon(ic, 20)}<span>${t}</span>${h ? icon('right', 17) : ''}</${h ? 'a' : 'div'}>`).join('')}</div>` : ''}
    <div class="grid g2 mt">
      <div class="card"><h3>Recebido acumulado</h3>${leg('Este período', 'Anterior', 'lin')}<div class="rel-ler" data-ler aria-live="polite">${RelUI.lerLinha(Math.max(0, Math.min(n - 1, diffDays(de, todayISO()))))}</div><div data-g="lin">${RelUI.linhas(r, a)}</div>${RelUI.tabela(['Dia', 'Recebido no dia', 'Acumulado'], (() => { let s = 0; return Object.keys(r.porDia).sort().map(d => { s = relR(s + r.porDia[d]); return [fmtDate(d), brl(r.porDia[d]), brl(s)]; }); })())}</div>
      <div class="card"><h3>Entrou e saiu, 12 meses</h3>${leg('Recebido', 'Despesas')}<div class="rel-ler" data-ler aria-live="polite">${RelUI.lerMes(ms[11])}</div><div data-g="mes">${RelUI.colunas(ms)}</div>${RelUI.tabela(['Mês', 'Recebido', 'Taxas', 'Despesas', 'Sobrou'], ms.map(x => [`${MES_C[+x.m.slice(5) - 1]}/${x.m.slice(0, 4)}`, brl(x.r), brl(x.t), brl(x.d), brl(x.r - x.t - x.d)]))}</div>
    </div>
    <div class="card mt"><div class="rel-ph"><h3>Procedimentos</h3><div class="seg">${[['n', 'Mais feitos'], ['lucro', 'Mais lucrativos'], ['hora', 'Rendem mais por hora']].map(([k, l]) => `<button class="${o === k ? 'on' : ''}" onclick="state.relOrd='${k}';refresh()">${l}</button>`).join('')}</div></div>
      ${ps.length ? `<div class="rel-ps">${ps.slice(0, 10).map(p => `<div><div class="rel-pn"><b>${esc(p.nome)}</b><div><i style="width:${Math.max(0, (p[o] || 0) / mxp * 100)}%"></i></div></div><dl><div><dt>Qtd</dt><dd>${p.n}</dd></div><div><dt>Valor</dt><dd>${relBrl(p.valor)}</dd></div><div><dt>Lucro</dt><dd>${relBrl(p.lucro)}</dd></div><div><dt>Por hora</dt><dd>${relBrl(p.hora)}</dd></div></dl></div>`).join('')}</div>` : empty('Nenhum atendimento finalizado no período.', 'sparkles')}
      <p class="muted small">Como é calculado: valor do atendimento dividido entre os procedimentos dele na proporção da tabela de preços; sem valor lançado, usa o preço da tabela. Lucro é o valor menos o custo cadastrado em Procedimentos, sem taxas nem despesas fixas. Por hora usa a duração cadastrada.</p></div>
    <div class="grid g2 mt rel-ini">
      <div class="card"><h3>Horários de pico</h3>${r.picoN ? RelUI.pico(r) : empty('Sem agendamentos no período.', 'clock')}<p class="muted small">Quantos atendimentos começam em cada hora, sem faltas e cancelamentos. Cor mais forte, mais cheio.</p></div>
      <div class="card"><h3>Novos e recorrentes</h3>${r.pacientes ? `<div class="rel-seg" role="img" aria-label="${r.novos} novos e ${r.recorrentes} recorrentes">${r.novos ? `<i class="a" style="flex:${r.novos}">${r.novos}</i>` : ''}${r.recorrentes ? `<i class="b" style="flex:${r.recorrentes}">${r.recorrentes}</i>` : ''}</div>${leg('Novos', 'Recorrentes')}` : '<div class="muted small">Sem atendimentos no período.</div>'}
        <h3 class="mt">De onde vieram os cadastros novos</h3>${RelUI.barras(r.origem, v => `${v} paciente${v > 1 ? 's' : ''}`, k => `${brl(r.origemRec[k] || 0)} recebidos no período de pacientes desta origem`)}</div>
      <div class="card"><h3>Recebido por forma de pagamento</h3>${RelUI.barras(r.formas)}<h3 class="mt">Produção por área</h3>${RelUI.barras(r.areas)}</div>
      <div class="card"><h3>Despesas por categoria</h3>${RelUI.barras(r.despCat)}</div>
    </div>
    <div class="mt">
      <div class="card rel-tops"><h3>Pacientes que mais investiram</h3>${Object.keys(r.top).length ? Object.entries(r.top).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([id, v], i) => `<div class="li" ${pac(id) ? `onclick="location.hash='#/paciente/${id}'"` : 'style="cursor:default"'}><b style="width:26px">${i + 1}º</b><div class="grow t">${esc(pac(id)?.nome || (DB.all('transactions').find(x => x.pacienteId === id && x.pacienteNome)?.pacienteNome || 'Paciente') + ' (excluído)')}</div><b>${brl(v)}</b></div>`).join('') : '<div class="muted small">Sem recebimentos ligados a pacientes.</div>'}</div>
    </div>`;
  },
  ir(de, ate) { if (!de || !ate) return; if (de > ate) [de, ate] = [ate, de]; if (diffDays(de, ate) > 1100) { UI.toast('Escolha até 3 anos por vez', 'err'); return refresh(); } state.relDe = de; state.relAte = ate; refresh(); },
  after() {
    const m = $('[data-g=mes]'), l = $('[data-g=lin]'); if (!m || !l) return; const { ms } = RelUI.dados;
    const mes = g => { if (!g) return; $$('.rel-alvo', m).forEach(x => x.classList.toggle('on', x === g)); m.parentElement.querySelector('[data-ler]').innerHTML = RelUI.lerMes(ms[+g.dataset.i]); };
    ['pointermove', 'pointerdown', 'focusin'].forEach(e => m.addEventListener(e, ev => mes(ev.target.closest?.('.rel-alvo'))));
    const sv = $('svg', l), n = +sv.dataset.n; let at = n - 1; const dia = i => { at = Math.max(0, Math.min(n - 1, i)); const x = +sv.dataset.l + (n > 1 ? at / (n - 1) : 0) * +sv.dataset.w, c = $('.rel-cur', sv); c.setAttribute('x1', x); c.setAttribute('x2', x); l.parentElement.querySelector('[data-ler]').innerHTML = RelUI.lerLinha(at); };
    ['pointermove', 'pointerdown'].forEach(e => sv.addEventListener(e, ev => { const b = sv.getBoundingClientRect(); dia(Math.round(((ev.clientX - b.left) / b.width * +sv.dataset.t - +sv.dataset.l) / +sv.dataset.w * (n - 1))); }));
    sv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); dia(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  },
  linhasCSV() {
    const { r, a, ms } = RelUI.dados, L = [['Relatório', `${fmtDate(r.de)} a ${fmtDate(r.ate)}`, `Anterior: ${fmtDate(a.de)} a ${fmtDate(a.ate)}`], [], ['Indicador', 'Período', 'Anterior', 'Como é calculado']]; const f = v => v === null ? '' : numBR(v).replace(/\./g, '');
    Object.values(REL_KPI).flat().forEach(q => L.push([q[1] + (q[4] === 'pp' ? ' (%)' : ''), f(RelUI.val(r, q[0])), f(RelUI.val(a, q[0])), q[5]]));
    if (r.devolvido || a.devolvido) L.push(['Devolvido a pacientes', f(r.devolvido), f(a.devolvido), 'Já descontado do Recebido e do Faturamento.']);
    L.push([], ['Procedimento', 'Quantidade', 'Valor', 'Custo', 'Lucro', 'Lucro por hora']); RelUI.ordenados(r, 'valor').forEach(p => L.push([p.nome, p.n, f(p.valor), f(p.custo), f(p.lucro), f(p.hora)]));
    [['Origem dos cadastros', r.origem], ['Forma de pagamento', r.formas], ['Despesa por categoria', r.despCat]].forEach(([t, o]) => { L.push([], [t, 'Total']); Object.entries(o).sort((x, y) => y[1] - x[1]).forEach(([k, v]) => L.push([k, f(v)])); });
    L.push([], ['Mês', 'Recebido', 'Despesas']); ms.forEach(x => L.push([x.m.split('-').reverse().join('/'), f(x.r), f(x.d)])); return L;
  },
  csv() { downloadFile(`relatorio-${state.relDe}-a-${state.relAte}.csv`, toCSV(this.linhasCSV()), 'text/csv'); },
  print() {
    const { r, a, ms } = RelUI.dados, top = (o, f) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${f(v)}</td></tr>`).join('') || '<tr><td>Sem dados</td><td></td></tr>';
    printDoc('', `<div class="rel-imp"><h1>Relatório de ${fmtDate(r.de)} a ${fmtDate(r.ate)}</h1><p>Entre parênteses, a variação sobre ${fmtDate(a.de)} a ${fmtDate(a.ate)}.${r.devolvido ? ` Recebido e Faturamento ${Fin.devolTxt(r.devolvido)} a pacientes.` : ''}</p>
      <div class="rel-ik">${Object.values(REL_KPI).flat().map(q => { const d = RelUI.delta(r, a, q); return `<div><span>${q[1]}</span><b>${q[2](RelUI.val(r, q[0]))}</b><small>${/^s/.test(d.txt) ? '' : `(${d.txt})`}</small></div>`; }).join('')}</div>
      <div class="rel-i2"><div><h4>Recebido acumulado (cinza: anterior)</h4>${RelUI.linhas(r, a)}</div><div><h4>Recebido e despesas (azul), 12 meses</h4>${RelUI.colunas(ms)}</div></div>
      <h4>Procedimentos</h4><table><tr><th>Procedimento</th><th>Qtd</th><th>Valor</th><th>Lucro</th><th>Por hora</th></tr>${RelUI.ordenados(r, 'lucro').slice(0, 6).map(p => `<tr><td>${esc(p.nome)}</td><td>${p.n}</td><td>${relBrl(p.valor)}</td><td>${relBrl(p.lucro)}</td><td>${relBrl(p.hora)}</td></tr>`).join('')}</table>
      <div class="rel-i3"><table><tr><th colspan="2">Cadastros por origem</th></tr>${top(r.origem, String)}</table><table><tr><th colspan="2">Formas de pagamento</th></tr>${top(r.formas, relBrl)}</table><table><tr><th colspan="2">Despesas</th></tr>${top(r.despCat, relBrl)}</table></div></div>`, { semAssinatura: true });
  },
};
App.relMetas = () => { const g = S().metas ?? {}; UI.modal({ title: 'Metas do mês', size: 'sm', body: `<div class="form">${F.money('Quanto deseja receber por mês (R$)', 'rec', S().metaMensal || '')}${F.input('Atendimentos no mês', 'atendimentos', g.atendimentos || '', { type: 'number', attrs: 'min="0" inputmode="numeric"' })}${F.input('Pacientes novos no mês', 'novos', g.novos || '', { type: 'number', attrs: 'min="0" inputmode="numeric"' })}</div><p class="muted small">Valem para todos os meses. Deixe em branco o que não quiser acompanhar.</p>`, actions: [{ label: 'Salvar metas', cls: 'primary', onClick: m => { const f = F.read(m); S().metaMensal = +f.rec || 0; S().metas = { ...g, atendimentos: +f.atendimentos || 0, novos: +f.novos || 0 }; saveS(); refresh(); UI.toast('Metas salvas'); } }] }); };
