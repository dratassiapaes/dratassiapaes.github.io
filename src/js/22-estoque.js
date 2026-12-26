/* ======================= OPERAÇÃO: peças comuns (estoque, procedimentos, laboratório, esterilização) ======================= */
Object.assign(ICONS, {
  barcode: '<path d="M4 6v12M7.5 6v12M11 6v9M14 6v12M17 6v9M20 6v12"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10l2-8H6.3"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/>',
  truck: '<path d="M2.5 6h11v10h-11zM13.5 9.5h4l4 3.5v3h-8z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  trace: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.3 7.1 15.7 11M8.3 16.9l7.4-3.9"/>',
  percent: '<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  estEntra: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  estSai: '<path d="M12 14V3M7.5 7.5 12 3l4.5 4.5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  autoclave: '<rect x="3" y="4" width="18" height="15" rx="2.5"/><circle cx="10" cy="11.5" r="4.5"/><path d="M17.5 8v.01M17.5 11.5v.01M6 19v2M18 19v2"/>',
});
const Op = {
  tabs: (base, tabs, cur) => `<div class="op-tabs">${tabs.map(([k, l, ic, n, cls]) => `<a href="#/${base}${k ? '/' + k : ''}" class="${(cur || '') === k ? 'on' : ''}">${icon(ic, 18)} ${l}${n ? `<span class="n ${cls || ''}">${n}</span>` : ''}</a>`).join('')}</div>`,
  kpi: (lbl, val, sub, cls = '', act = '', on = false) => `<${act ? 'button' : 'div'} class="op-kpi ${cls} ${on ? 'on' : ''}" ${act ? `onclick="${act}"` : ''}><span>${lbl}</span><b>${val}</b><small>${sub}</small></${act ? 'button' : 'div'}>`,
  // busca que filtra as linhas já desenhadas, sem perder o foco do teclado
  find: (ph, extra = '') => `<div class="op-find">${icon('search', 18)}<input type="search" placeholder="${ph}" oninput="Op.filtra(this)" autocomplete="off" ${extra}></div>`,
  filtra(inp) { const q = norm(inp.value); $$('#main [data-q]').forEach(r => r.classList.toggle('hide', !!q && !r.dataset.q.includes(q))); $$('#main [data-grp]').forEach(g => g.classList.toggle('hide', !$$('[data-q]:not(.hide)', g).length)); },
  q: (...a) => `data-q="${esc(norm(a.filter(Boolean).join(' ')))}"`,
  pl: (n, um, mais) => `${numBR(n)} ${+n === 1 ? um : mais || um + 's'}`,
  // quantidade com a unidade no plural certo; ml, g e U não mudam, e unidade escrita à mão só ganha "s" se for palavra
  um(q, u) { u = String(u || 'unidade').trim(); if (/^U\b/.test(u)) return 'U'; if ((q > 0 && q < 2) || !/^([a-zà-ú]{4,}|kit)$/i.test(u)) return u; return /m$/i.test(u) ? u.slice(0, -1) + 'ns' : /[aeiouãét]$/i.test(u) ? u + 's' : u; },
  qt: (q, u) => `${numBR(q)} ${Op.um(+q, u)}`,
  // tela sem nada ainda: o que é e o botão para começar. "+" na frente do botão põe o ícone de criar
  vazio: (ic, t, txt, btn, act) => `<div class="card an-vazia">${icon(ic, 44, 1.4)}<h3>${t}</h3>${txt ? `<p class="muted">${txt}</p>` : ''}${btn ? `<div class="btns" style="justify-content:center"><button class="btn ${btn[0] === '+' ? 'primary' : ''}" style="min-height:44px" onclick="${act}">${btn[0] === '+' ? icon('plus', 18) + ' ' + btn.slice(1) : btn}</button></div>` : ''}</div>`,
  // no iPhone a aba aberta pode estar fora da tela: traz para a vista
  aba() { const a = $('#main .op-tabs a.on'); if (a) a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.offsetLeft - 40; },
  prazo(d) { const n = diffDays(todayISO(), d); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 0 ? `em ${n} dias` : `há ${-n} dias`; },
  pergunta(title, body, ok = 'Confirmar', cls = 'primary', valida) { return new Promise(res => { let r = null; UI.modal({ title, body: `<div class="op">${body}</div>`, onClose: () => res(r), actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: ok, cls, onClick: m => { const f = F.read(m); const e = valida?.(f); if (e) { UI.toast(e, 'err'); return false; } r = f; } }] }); }); },
  // mensagem sempre revisada antes de abrir o WhatsApp; sem número, o WhatsApp deixa escolher o contato
  whats(titulo, tel, texto) { UI.modal({ title: titulo, body: `<div class="form">${F.textarea('Mensagem (pode editar)', 'msg', texto, { rows: 10 })}</div>${digits(tel) ? '' : '<p class="muted small">Sem número cadastrado: o WhatsApp vai pedir para você escolher o contato.</p>'}`, actions: [{ label: 'Copiar', icon: 'copy', keep: true, onClick: async m => { try { await navigator.clipboard.writeText($('[name=msg]', m).value); UI.toast('Mensagem copiada'); } catch { $('[name=msg]', m).select(); UI.toast('Selecione e copie o texto', 'err'); } } }, { label: 'Abrir WhatsApp', cls: 'wa', icon: 'wa', onClick: m => { const t = $('[name=msg]', m).value; window.open(waLink(tel, t) || 'https://wa.me/?text=' + encodeURIComponent(t), '_blank'); } }] }); },
  etiquetas(html) { $('#print-area').innerHTML = `<div class="op-etqs">${html}</div>`; setTimeout(() => window.print(), 120); },
  // Código 39: lido por qualquer leitor comum
  barras(txt) {
    const T = { 0: 'nnnwwnwnn', 1: 'wnnwnnnnw', 2: 'nnwwnnnnw', 3: 'wnwwnnnnn', 4: 'nnnwwnnnw', 5: 'wnnwwnnnn', 6: 'nnwwwnnnn', 7: 'nnnwnnwnw', 8: 'wnnwnnwnn', 9: 'nnwwnnwnn', C: 'wnwnnwnnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn' };
    let x = 10, r = ''; for (const c of `*${txt}*`) { [...T[c]].forEach((k, i) => { const w = k === 'w' ? 3 : 1; if (i % 2 === 0) r += `<rect x="${x}" y="0" width="${w}" height="30"/>`; x += w; }); x += 1; }
    return `<svg viewBox="0 0 ${x + 10} 30" preserveAspectRatio="none" fill="#000" shape-rendering="crispEdges">${r}</svg>`;
  },
  fornecedores: tipo => DB.all('suppliers').filter(s => s.ativo !== false && (!tipo || (s.tipo || 'Materiais') === tipo)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  fornPorNome: nome => nome ? DB.all('suppliers').find(s => norm(s.nome).trim() === norm(nome).trim()) : null,
  tel: s => s ? s.celular || s.telefone || '' : '',
  dlForn: tipo => `<datalist id="dlForn">${[...new Set([...Op.fornecedores(tipo).map(s => s.nome), ...(tipo ? [] : DB.all('products').map(p => p.fornecedor).filter(Boolean))])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>`,
};

/* ======================= ESTOQUE ======================= */
const Est = {
  // inativo: sai das listas e das escolhas, mas segue no rastreio e no histórico
  ativos: () => DB.all('products').filter(p => p.ativo !== false),
  // pacientes em que o produto foi usado (saída do estoque, evolução ou mapa facial)
  usadoEm(id) {
    const s = new Set(DB.all('stockMoves').filter(x => x.produtoId === id && x.pacienteId).map(x => x.pacienteId)), tem = l => Array.isArray(l) && l.some(x => x?.produtoId === id);
    DB.all('records').forEach(r => { if (tem(r.produtos)) s.add(r.pacienteId); }); DB.all('facemaps').forEach(f => { if (tem(f.baixas) || tem(f.produtos)) s.add(f.pacienteId); }); return s.size;
  },
  liga(id, v) { DB.put('products', { ...DB.get('products', id), ativo: v }); if (v && state.estFiltro === 'inativo' && Est.ativos().length === DB.all('products').length) state.estFiltro = 'todos'; UI.toast(v ? 'Produto de volta às listas' : 'Produto inativado'); refresh(); },
  // produto usado em paciente nunca é apagado: levaria junto o rastreio do lote. Devolve false se nada mudou
  async excluir(id) {
    const p = DB.get('products', id); if (!p) return; const n = Est.usadoEm(id), sd = Stock.saldo(p), resta = sd > 0 ? ` Ainda há <b>${numBR(sd)} ${esc(p.unidade || '')}</b> no saldo.` : '';
    if (n) {
      if (p.ativo === false) { UI.toast(`Já está inativo. Não dá para excluir porque foi usado em ${Op.pl(n, 'paciente')}`, 'err'); return false; }
      if (!await UI.confirm(`<b>${esc(p.nome)}</b> já foi usado em ${Op.pl(n, 'paciente')}. Para não perder o rastreio dos lotes, ele não é excluído: fica inativo. Sai das listas e das escolhas, continua no histórico, e você pode reativar quando quiser.${resta}`, { title: 'Inativar produto', ok: 'Inativar' })) return false;
      Est.liga(id, false); return;
    }
    if (!await UI.confirm(`Excluir <b>${esc(p.nome)}</b> e as entradas e saídas dele? Não foi usado em nenhum paciente.${resta} Não dá para desfazer.`, { danger: true, ok: 'Excluir', title: 'Excluir produto' })) return false;
    if (Est.usadoEm(id)) { UI.toast('Este produto acabou de ser usado em paciente. Nada foi excluído', 'err'); return false; }
    DB.del('products', id); DB.all('stockMoves').filter(x => x.produtoId === id).forEach(x => DB.del('stockMoves', x.id)); UI.toast('Produto excluído'); refresh();
  },
  parado: () => +(S().estoqueParadoDias ?? 90) || 90,
  lotes: p => (p.lotes || []).filter(l => l.qtd > 0),
  vencidos: (p, d = todayISO()) => Est.lotes(p).filter(l => l.validade && l.validade < d),
  // saldo que pode ser usado: desconta o que já venceu
  util: p => +(Stock.saldo(p) - sum(Est.vencidos(p), 'qtd')).toFixed(3),
  baixo: p => p.ativo !== false && Est.util(p) <= (+p.minimo || 0) && !(+p.minimo === 0 && Est.util(p) > 0),
  venceEm(p, dias) { const t = todayISO(), f = addDays(t, dias); return Est.lotes(p).filter(l => l.validade && l.validade >= t && l.validade <= f); },
  st(p) { if (p.ativo === false) return 'ok'; const t = todayISO(); const lots = Est.lotes(p).filter(l => l.validade); if (lots.some(l => l.validade < t)) return 'vencido'; if (lots.some(l => l.validade <= addDays(t, 60))) return 'vencendo'; if (Stock.saldo(p) <= (+p.minimo || 0)) return 'baixo'; return 'ok'; },
  statusPill(p) { return { vencido: '<span class="pill err">Lote vencido</span>', vencendo: '<span class="pill warn">Vencendo</span>', baixo: '<span class="pill warn">Estoque baixo</span>', ok: '<span class="pill ok">OK</span>' }[this.st(p)]; },
  // número grande da lista: só o que pode ser usado; o vencido aparece separado, com o que fazer
  pills(p) {
    const r = [], v = Est.vencidos(p), u = Est.util(p), w = Est.venceEm(p, 90).sort((a, b) => a.validade.localeCompare(b.validade))[0];
    if (v.length) r.push(`<span class="pill err">${u <= 0 ? 'Nenhum válido · ' : ''}${Op.pl(sum(v, 'qtd'), 'vencido')}, descarte</span>`);
    if (u < 0) r.push('<span class="pill err">Saldo negativo: conte e ajuste</span>');
    else if (Est.baixo(p) && !(v.length && u === 0)) r.push(`<span class="pill warn">${u === 0 ? 'Acabou' : 'Abaixo do mínimo'}</span>`);
    if (w) r.push(`<span class="pill ${diffDays(todayISO(), w.validade) <= 30 ? 'warn' : ''}">Vence ${Op.prazo(w.validade)}</span>`);
    return r.join('') || '<span class="pill ok">Em dia</span>';
  },
  moves: id => DB.all('stockMoves').filter(x => x.produtoId === id).sort((a, b) => (b.data + b.atualizadoEm).localeCompare(a.data + a.atualizadoEm)),
  ajuste: x => !!x.inventarioId || /ajuste/i.test(x.motivo || ''),
  parados() {
    const lim = addDays(todayISO(), -Est.parado()), ult = {};
    DB.all('stockMoves').forEach(x => { if (Est.ajuste(x)) return; if (!ult[x.produtoId] || x.data > ult[x.produtoId]) ult[x.produtoId] = x.data; });
    return Est.ativos().filter(p => Stock.saldo(p) > 0 && ult[p.id] && ult[p.id] < lim);
  },
  consumoMes(id) { const ini = addDays(todayISO(), -90); const m = Est.moves(id).filter(x => x.tipo === 'saida' && !x.devolvido && x.data >= ini && !Est.ajuste(x) && !/descarte|perda/i.test(x.motivo || '')); return sum(m, 'qtd') / 3; },
  entradasPor() { const m = {}; DB.all('stockMoves').forEach(x => { if (x.tipo === 'entrada' && !x.estorno) (m[x.produtoId] = m[x.produtoId] || []).push(x); }); return m; },
  /* Quanto vale o que está na prateleira: cada lote pelo que custou na compra (a mais nova primeiro, porque a mais velha já saiu).
     Sem custo gravado na entrada, usa o último custo do produto e marca est = true. */
  avalia(p, ents = Est.entradasPor()[p.id] || []) {
    const ult = +p.custo || 0, es = ents.filter(x => !Est.ajuste(x) && !/estorn|devol/i.test(x.obs || '')).sort((a, b) => (b.data + b.atualizadoEm).localeCompare(a.data + a.atualizadoEm));
    const ls = (p.lotes || []).map(l => { let r = l.qtd, v = 0, falta = 0; if (r > 0) for (const x of es) { if (r <= 0) break; if (Est.chave(x) !== Est.chave(l)) continue; const q = Math.min(r, x.qtd); r = +(r - q).toFixed(3); if (+x.custo > 0) v += q * x.custo; else falta += q; } falta += r; return { l, v: v + falta * ult, est: falta > 0 && ult > 0 }; });
    return { v: Math.max(0, +sum(ls, 'v').toFixed(2)), est: ls.some(x => x.est), ls };
  },
  valor: p => Est.avalia(p).v,
  // entrada lançada pela recepção: o valor da nota espera a dentista
  aConfirmar: () => DB.all('stockMoves').filter(x => x.aConfirmar && x.tipo === 'entrada' && DB.get('products', x.produtoId)).sort((a, b) => b.data.localeCompare(a.data)),
  // itens da mesma nota somam numa única despesa
  despesa(pr, { qtd, custo, fornecedor, obs, data }, venc, pago) {
    // data que ainda não chegou não é pagamento: fica em aberto, com vencimento nesse dia
    const t = todayISO(), fut = pago && [venc, data].filter(d => d > t).sort().pop(); if (fut) { pago = false; venc = fut; UI.toast(`O pagamento ficou em aberto, com vencimento em ${fmtDate(fut)}`); }
    const valor = +(qtd * custo).toFixed(2), notaRef = obs ? norm(fornecedor) + '|' + obs : '', ja = notaRef && DB.all('transactions').find(x => x.notaRef === notaRef && x.vencimento === venc && !!x.pagoEm === !!pago);
    if (ja) DB.put('transactions', { ...ja, valor: +(ja.valor + valor).toFixed(2), descricao: `Compra NF ${obs}${fornecedor ? ', ' + fornecedor : ''}`, obs: `${ja.obs || ''}\n${numBR(qtd)} × ${pr.nome}`.trim() });
    else DB.put('transactions', { tipo: 'despesa', descricao: `Compra: ${pr.nome} (${Op.qt(qtd, pr.unidade)})`, categoria: 'Materiais e insumos', valor, vencimento: venc || data, pagoEm: pago ? (venc && venc < t ? venc : data) : null, forma: 'Pix', notaRef, obs: `${numBR(qtd)} × ${pr.nome}` });
  },
  // escolhe os lotes: o que vence primeiro sai primeiro, e o vencido nunca entra sozinho
  alocar(p, qtd, chave, data = todayISO()) {
    const ls = chave ? Est.lotes(p).filter(l => Est.chave(l) === chave) : Est.lotes(p).filter(l => !l.validade || l.validade >= data).sort((a, b) => (a.validade || '9999').localeCompare(b.validade || '9999'));
    let r = qtd; const al = []; for (const l of ls) { if (r <= 0) break; const q = Math.min(l.qtd, r); al.push({ lote: l.lote || '', validade: l.validade || '', qtd: q }); r = +(r - q).toFixed(3); }
    return { al, falta: Math.max(0, r) };
  },
  chave: l => JSON.stringify([l.lote || '', l.validade || '']),
  baixar(id, { al, falta }, meta) {
    const p = DB.get('products', id); p.lotes = p.lotes || [];
    const tira = (lote, validade, qtd) => { let l = p.lotes.find(x => (x.lote || '') === lote && (x.validade || '') === validade); if (!l) p.lotes.push(l = { lote, validade, qtd: 0 }); l.qtd = +(l.qtd - qtd).toFixed(3); DB.put('stockMoves', { tipo: 'saida', produtoId: id, qtd, lote, validade, pacienteId: '', ref: '', ...meta }); };
    al.forEach(a => tira(a.lote, a.validade, a.qtd)); if (falta > 0) tira('', '', falta);
    p.lotes = p.lotes.filter(l => l.qtd !== 0); DB.put('products', p);
  },
  descarte: m => /descarte|perda|quebra/i.test(m || ''),
  // tira de uma vez todos os lotes vencidos do produto, com registro no histórico
  async descartar(id) {
    const p = DB.get('products', id), v = p ? Est.vencidos(p) : []; if (!v.length) return UI.toast('Este produto não tem lote vencido', 'err'); const un = esc(p.unidade || '');
    if (!await UI.confirm(`Tirar do estoque o que venceu de <b>${esc(p.nome)}</b>?<br><br>${v.map(l => `<b>${numBR(l.qtd)} ${un}</b> · ${l.lote ? 'lote ' + esc(l.lote) : 'sem lote'} · venceu em ${fmtDate(l.validade)}`).join('<br>')}<br><br><span class="muted small">Fica no histórico como “Vencimento (descarte)”. Para descartar só uma parte, use Saída.</span>`, { title: 'Descartar vencidos', ok: 'Descartar' })) return;
    Est.baixar(id, { al: Est.vencidos(DB.get('products', id)).map(l => ({ lote: l.lote || '', validade: l.validade, qtd: l.qtd })), falta: 0 }, { data: todayISO(), motivo: 'Vencimento (descarte)' });
    UI.toast(Est.baixo(DB.get('products', id)) ? 'Descarte registrado. O produto está na lista de compras.' : 'Descarte registrado'); refresh();
  },
  ve: () => Perfil.pode('relatorios'), // valor parado e custo só para quem pode ver os valores do consultório
  // regra única de segurança para qualquer saída desta tela
  async libera(itens, data, motivo) {
    const ven = itens.flatMap(i => i.plano.al.filter(a => a.validade && a.validade < data).map(a => `${esc(i.p.nome)} · lote ${esc(a.lote || 's/ lote')} · venceu em ${fmtDate(a.validade)}`));
    let extra = {};
    if (ven.length && !Est.descarte(motivo)) {
      const f = await Op.pergunta('Lote vencido', `<div class="alert err">${icon('alert')}<div><b>Este material está vencido na data informada.</b><br>${ven.join('<br>')}</div></div><p>Se for descarte, cancele e escolha o motivo “Vencimento (descarte)”. Para registrar outro uso, escreva a justificativa: ela fica gravada no histórico do lote.</p>${F.textarea('Justificativa *', 'just', '', { rows: 2 })}`, 'Registrar mesmo assim', 'danger', f => f.just.length < 5 ? 'Escreva a justificativa' : '');
      if (!f) return null; extra = { vencidoJustificativa: f.just };
    }
    const fal = itens.filter(i => i.plano.falta > 0);
    if (fal.length) {
      const ok = await UI.confirm(fal.map(i => { const v = sum(Est.vencidos(i.p, data), 'qtd'); return `<b>${esc(i.p.nome)}</b>: faltam ${esc(Op.qt(i.plano.falta, i.p.unidade))} no saldo escolhido${v ? ` (há ${numBR(v)} em lote vencido, que não foi usado)` : ''}.`; }).join('<br>') + '<br><br>Se registrar, o que falta fica como saldo negativo sem lote até você lançar a entrada ou o inventário.', { ok: 'Registrar mesmo assim', title: 'Saldo insuficiente' });
      if (!ok) return null;
    }
    return extra;
  },
  codNorm: c => digits(c).replace(/^0+/, ''),
  achaCodigo(c) { const n = Est.codNorm(c); const l = DB.all('products').filter(p => p.codigo && (p.codigo === c || (n.length > 5 && Est.codNorm(p.codigo) === n))); return l.find(p => p.ativo !== false) || l[0]; },
  // Códigos GS1 (caixinhas de medicamentos e implantes) trazem produto, validade e lote juntos
  lerGS1(raw) {
    let s = String(raw || '').trim().replace(/^\](C1|d2|Q3|e0)/, '').replace(/^\x1d/, ''); const r = {};
    if (/^\(\d{2}\)/.test(s)) s = s.replace(/\((\d{2})\)/g, (m, a, i) => (i ? '\x1d' : '') + a);
    if (!/^01\d{14}/.test(s)) return { codigo: s };
    const data = d => { const [y, m, dd] = [d.slice(0, 2), d.slice(2, 4), d.slice(4, 6)]; if (+m < 1 || +m > 12) return ''; return dd === '00' ? iso(new Date(2000 + +y, +m, 0)) : `20${y}-${m}-${dd}`; };
    while (s) {
      s = s.replace(/^\x1d+/, ''); const ai = s.slice(0, 2);
      if (ai === '01') { r.codigo = s.slice(2, 16).replace(/^0/, ''); s = s.slice(16); }
      else if (ai === '17') { r.validade = data(s.slice(2, 8)); s = s.slice(8); }
      else if (['11', '12', '13', '15', '16'].includes(ai)) s = s.slice(8);
      else if (['10', '21', '22', '30', '37'].includes(ai)) { const f = s.indexOf('\x1d'); const v = s.slice(2, f < 0 ? undefined : f); if (ai === '10') r.lote = v; s = f < 0 ? '' : s.slice(f); }
      else break;
    }
    return r;
  },
  nl: s => norm(s).replace(/\s+/g, ''),
  itensMapa: f => [f, ...(Array.isArray(f.produtos) ? f.produtos : []), ...(Array.isArray(f.pontos) ? f.pontos : []), ...(typeof cePts === 'function' ? cePts(f) : [])],
  // Rastreio: junta saídas do estoque, mapa facial e prontuário, sem repetir o mesmo atendimento
  // o que foi usado em cada paciente é dado de saúde: sem a área Prontuário, a recepção vê o movimento, mas não de quem foi
  clin: () => Perfil.pode('prontuario'),
  oculto: x => !!(x.pacienteId || x.pacienteNome) && !Est.clin(),
  usoNome: u => pac(u.pacienteId) ? pacNome(u.pacienteId) : u.pacienteNome ? `${u.pacienteNome} (cadastro excluído)` : pacNome(u.pacienteId),
  rastrear(lote) {
    const k = Est.nl(lote), eh = v => String(v || '').split(/,\s*/).some(x => Est.nl(x) === k), usos = [], porRef = {};
    const add = (ref, u) => { const j = porRef[ref]; if (ref && j) { j.fontes.add(u.fonte); if (u.fonte === 'Estoque') j.qtd = +((+j.qtd || 0) + (+u.qtd || 0)).toFixed(3); if (!j.produto) j.produto = u.produto; return; } const n = { ...u, fontes: new Set([u.fonte]) }; usos.push(n); if (ref) porRef[ref] = n; };
    const mv = DB.all('stockMoves').filter(x => eh(x.lote));
    mv.filter(x => x.tipo === 'saida' && x.pacienteId && !x.devolvido).forEach(x => add(x.ref ? x.ref + '|' + x.produtoId : '', { pacienteId: x.pacienteId, pacienteNome: x.pacienteNome, data: x.data, produto: DB.get('products', x.produtoId)?.nome || '', qtd: x.qtd, fonte: 'Estoque', ref: x.ref, excluido: x.regExcluido || null }));
    DB.all('records').forEach(r => (r.produtos || []).filter(x => eh(x.lote)).forEach(x => add((x.doMapa || r.id) + '|' + (x.produtoId || (x.doMapa ? x.nome : undefined)), { pacienteId: r.pacienteId, data: r.data, produto: x.nome || '', qtd: x.qtd, fonte: 'Prontuário', ref: x.doMapa || r.id })));
    DB.all('facemaps').forEach(f => { const itens = Est.itensMapa(f).filter(x => x && eh(x.lote)); if (!itens.length) return; const j = usos.find(u => u.ref === f.id); if (j) j.fontes.add('Mapa facial'); else add('fm' + f.id, { pacienteId: f.pacienteId, data: f.data, produto: itens[0].produto || itens[0].nome || itens[0].prod || f.produto || '', fonte: 'Mapa facial', ref: f.id }); });
    // registro anulado continua na lista, marcado: o material pode ter sido usado de verdade
    usos.forEach(u => { const f = u.ref && DB.get('facemaps', u.ref), r = u.ref && DB.get('records', u.ref); u.anulado = f?.anulado || r?.anulado || u.excluido || null; u.anuladoTxt = f?.anulado ? 'Mapa anulado' : r?.anulado ? 'Evolução anulada' : u.excluido ? 'Registro excluído' : ''; });
    return { usos: usos.filter(u => u.pacienteId).sort((a, b) => b.data.localeCompare(a.data)), entradas: mv.filter(x => x.tipo === 'entrada' && !x.estorno), outras: mv.filter(x => x.tipo === 'saida' && !x.pacienteId && !x.devolvido), saldo: DB.all('products').flatMap(p => (p.lotes || []).filter(l => eh(l.lote)).map(l => ({ p, l }))) };
  },
  todosLotes() { const m = {}; const add = (l, nome, v, d) => String(l || '').split(/,\s*/).forEach(x => { if (!x || x === 's/ lote') return; const k = Est.nl(x); m[k] = m[k] || { lote: x, nomes: new Set(), validade: '', data: '' }; if (nome) m[k].nomes.add(nome); if (v) m[k].validade = v; if (d > m[k].data) m[k].data = d; }); DB.all('stockMoves').forEach(x => add(x.lote, DB.get('products', x.produtoId)?.nome, x.validade, x.data)); DB.all('facemaps').forEach(f => { Est.itensMapa(f).forEach(x => x && add(x.lote, x.nome || x.produto || x.prod, '', f.data)); }); DB.all('records').forEach(r => (r.produtos || []).forEach(x => add(x.lote, x.nome, '', r.data))); return Object.values(m).sort((a, b) => b.data.localeCompare(a.data)); },
  irLote(l) { UI.close(); location.hash = '#/estoque/rastreio/' + encodeURIComponent(l); },

  /* ---------- lista de compras ---------- */
  compra: { qtd: {}, off: {}, extra: [] },
  sugestao: p => Math.max(1, Math.ceil((+p.ideal || Math.max(1, (+p.minimo || 0) * 2)) - Math.max(0, Est.util(p)))),
  listaCompra() { const c = Est.compra; return Est.ativos().filter(p => Est.baixo(p) || c.extra.includes(p.id)).map(p => ({ p, qtd: c.qtd[p.id] ?? Est.sugestao(p), on: !c.off[p.id], forn: p.fornecedor || 'Sem fornecedor' })); },
  gruposCompra() { const g = {}; Est.listaCompra().forEach(i => (g[i.forn] = g[i.forn] || []).push(i)); return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')); },
  txtCompra: its => `Olá! Aqui é da ${S().clinica.nome}. Gostaria de fazer este pedido:\n\n${its.map(i => `• ${i.p.nome}: ${Op.qt(i.qtd, i.p.unidade)}`).join('\n')}\n\nPode me passar valores, prazo de entrega e a validade dos lotes? Obrigada!`,
  whatsCompra(ix) { const [nome, its] = Est.gruposCompra()[ix]; const sel = its.filter(i => i.on && i.qtd > 0); if (!sel.length) return UI.toast('Marque ao menos um item', 'err'); Op.whats('Pedido para ' + esc(nome), Op.tel(Op.fornPorNome(nome)), Est.txtCompra(sel)); },
  whatsTudo() { const sel = Est.listaCompra().filter(i => i.on && i.qtd > 0); if (!sel.length) return UI.toast('A lista está vazia', 'err'); Op.whats('Lista de compras', '', `*Lista de compras de ${fmtDate(todayISO())}*\n` + Est.gruposCompra().map(([n, its]) => { const s = its.filter(i => i.on && i.qtd > 0); return s.length ? `\n*${n}*\n${s.map(i => `☐ ${i.p.nome}: ${Op.qt(i.qtd, i.p.unidade)}`).join('\n')}\n` : ''; }).join('')); },
  printCompra() { const g = Est.gruposCompra().map(([n, its]) => [n, its.filter(i => i.on && i.qtd > 0)]).filter(x => x[1].length); if (!g.length) return UI.toast('A lista está vazia', 'err'); printDoc('Lista de compras', `<p>Emitida em ${fmtDate(todayISO())}</p>` + g.map(([n, its]) => `<h2 class="op-h">${esc(n)}</h2><table><tr><th></th><th>Produto</th><th>Quantidade</th><th>Pode usar</th>${Est.ve() ? '<th>Último custo</th>' : ''}</tr>${its.map(i => `<tr><td>☐</td><td>${esc(i.p.nome)}</td><td>${esc(Op.qt(i.qtd, i.p.unidade))}</td><td>${numBR(Est.util(i.p))}</td>${Est.ve() ? `<td>${i.p.custo ? brl(i.p.custo) : '—'}</td>` : ''}</tr>`).join('')}</table>`).join(''), { semAssinatura: true }); },
  setCompra(id, v) { Est.compra.qtd[id] = Math.max(0, num(v)); const t = $('#opTotCompra'); if (t) t.textContent = brl(Est.totCompra()); },
  totCompra: () => sum(Est.listaCompra().filter(i => i.on).map(i => i.qtd * (+i.p.custo || 0))),

  /* ---------- inventário ---------- */
  inv: {},
  invCat: '',
  // a contagem é guardada enquanto se digita: recarregar o app no meio não faz contar tudo de novo
  invGuarda: debounce(() => { if (Object.keys(Est.inv).length) Rasc.guardar('inventario', 'todos', { em: Est.invEm = Est.invEm || todayISO(), inv: Est.inv }); else Rasc.apagar('inventario', 'todos'); }, 300),
  invLer() { if (Object.keys(Est.inv).length) return; const r = Rasc.ler('inventario', 'todos'); if (r?.inv) { Est.inv = r.inv; Est.invEm = r.em; } },
  async invZera() { if (!await UI.confirm('Apagar os números que você digitou e começar a contagem de novo? O estoque não muda.', { ok: 'Começar de novo' })) return; Est.inv = {}; Est.invEm = ''; Rasc.apagar('inventario', 'todos'); refresh(); },
  invLinhas: () => DB.all('products').filter(p => p.ativo !== false && (!Est.invCat || p.categoria === Est.invCat)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(p => ({ p, ls: (p.lotes || []).filter(l => l.qtd !== 0).length ? p.lotes.filter(l => l.qtd !== 0) : [{ lote: '', validade: '', qtd: 0 }] })),
  invSet(i) { const k = i.dataset.k; if (i.value === '') delete Est.inv[k]; else Est.inv[k] = Math.max(0, num(i.value)); const d = i.value === '' ? null : +(num(i.value) - +i.dataset.s).toFixed(3); const o = i.closest('.op-row').querySelector('.dif'); o.innerHTML = Est.invDif(d); $('#opInvN').textContent = Object.keys(Est.inv).length; Est.invGuarda(); },
  invDif: d => d === null ? '' : d === 0 ? '<span class="pill ok">Confere</span>' : `<span class="pill err">${d > 0 ? 'Sobra' : 'Falta'} ${numBR(Math.abs(d))}</span>`,
  // quanto o valor do estoque muda com a contagem, pela mesma conta da tela de produtos
  invEfeito: dif => sum([...new Set(dif.map(i => i.p.id))].map(id => { const p = clone(DB.get('products', id)), a = Est.valor(p); p.lotes = p.lotes || []; dif.filter(i => i.p.id === id).forEach(i => { const l = p.lotes.find(x => Est.chave(x) === Est.chave(i)); if (l) l.qtd = i.para; else p.lotes.push({ lote: i.lote, validade: i.validade, qtd: i.para }); }); return Est.valor(p) - a; })),
  async invFim() {
    const its = Object.entries(Est.inv).map(([k, v]) => { const [id, lote, validade] = JSON.parse(k); const p = DB.get('products', id); if (!p) return null; const l = (p.lotes || []).find(x => (x.lote || '') === lote && (x.validade || '') === validade); return { p, lote, validade, de: l ? l.qtd : 0, para: v }; }).filter(Boolean);
    if (!its.length) return UI.toast('Digite a contagem de ao menos um item', 'err');
    const dif = its.filter(i => i.de !== i.para);
    const f = await Op.pergunta('Finalizar inventário', `<p style="margin-top:0">${Op.pl(its.length, 'item contado', 'itens contados')}, <b>${dif.length} com diferença</b>.${Est.ve() && dif.length ? ` Efeito no valor do estoque: <b>${brl(Est.invEfeito(dif))}</b>.` : ''}</p>${dif.length ? `<div class="op-list mb">${dif.map(i => `<div class="op-row keep"><div class="m"><b>${esc(i.p.nome)}</b><small>${esc(i.lote ? 'Lote ' + i.lote : 'Sem lote')}</small></div><div class="q"><b>${numBR(i.de)} → ${numBR(i.para)}</b></div></div>`).join('')}</div><div class="form">${F.select('Motivo das diferenças *', 'motivo', ['Uso não lançado', 'Perda ou quebra', 'Descarte por vencimento', 'Erro em lançamento anterior', 'Entrada não lançada', 'Primeira contagem', 'Outro'], '', { empty: 'Escolha', col: 'c6' })}${F.input('Quem contou', 'resp', S().clinica.profissional, { col: 'c6' })}${F.textarea('Observação', 'obs', '', { rows: 2 })}</div>` : ''}`, dif.length ? 'Ajustar o estoque' : 'Concluir', 'primary', f => dif.length && !f.motivo ? 'Escolha o motivo' : '');
    if (!f) return;
    const inventarioId = uid(), data = todayISO();
    dif.forEach(i => { const p = DB.get('products', i.p.id); p.lotes = p.lotes || []; let l = p.lotes.find(x => (x.lote || '') === i.lote && (x.validade || '') === i.validade); if (!l) p.lotes.push(l = { lote: i.lote, validade: i.validade, qtd: 0 }); const d = +(i.para - l.qtd).toFixed(3); l.qtd = i.para; p.lotes = p.lotes.filter(x => x.qtd !== 0); DB.put('products', p); if (d) DB.put('stockMoves', { tipo: d > 0 ? 'entrada' : 'saida', produtoId: p.id, qtd: Math.abs(d), lote: i.lote, validade: i.validade, custo: 0, data, motivo: `Ajuste de inventário: ${f.motivo}`, obs: f.obs || '', responsavel: f.resp || '', inventarioId, pacienteId: '', ref: '' }); });
    S().ultimoInventario = data; saveS(); Est.inv = {}; Est.invEm = ''; Rasc.apagar('inventario', 'todos'); UI.toast(dif.length ? 'Estoque ajustado' : 'Inventário concluído sem diferenças'); refresh();
  },
  motivoTxt: x => [x.motivo, x.fornecedor, x.obs && (x.tipo === 'entrada' && /^\d+$/.test(x.obs) ? 'NF ' + x.obs : x.obs), x.cobriu > 0 && `${numBR(x.cobriu)} cobriu o que tinha saído sem saldo`, x.devolvido && 'devolvido ao estoque', x.vencidoJustificativa && 'Justificativa do uso vencido: ' + x.vencidoJustificativa].filter(Boolean).join(' · '),
  linhaMov: (x, prod) => `<div class="op-row keep" style="min-height:56px"><div class="m"><b>${prod ? esc(DB.get('products', x.produtoId)?.nome || '(excluído)') : `${fmtDate(x.data)}${x.lote ? ` · lote ${esc(x.lote)}` : ''}`}</b><small>${prod ? `${fmtDate(x.data)}${x.lote ? ` · lote ${esc(x.lote)}` : ''} · ` : ''}${Est.oculto(x) ? (x.tipo === 'entrada' ? 'Devolução ao estoque' : 'Uso em atendimento') : `${!x.pacienteId ? '' : pac(x.pacienteId) ? `<a href="#/paciente/${x.pacienteId}" onclick="$$('#modals .overlay').forEach(o=>o.remove())">${esc(pacNome(x.pacienteId))}</a> · ` : esc(Est.usoNome(x)) + ' · '}${esc(Est.motivoTxt(x))}`}</small></div><div class="q"><b class="${x.tipo === 'entrada' ? 'ok-t' : 'err-t'}">${x.tipo === 'entrada' ? '+' : '−'}${numBR(x.qtd)}</b></div></div>`,
};
const EST_TABS = () => [['', 'Produtos', 'box'], ['compras', 'Lista de compras', 'cart', DB.all('products').filter(Est.baixo).length], ['inventario', 'Inventário', 'clipboard'], ['rastreio', 'Rastrear lote', 'trace'], ['fornecedores', 'Fornecedores', 'truck']];

Pages.estoque = {
  title: () => 'Estoque',
  after: () => Op.aba(),
  render(tab = '', arg = '') { return `<div class="op">${Op.tabs('estoque', EST_TABS(), tab)}${(this[tab || 'produtos'] || this.produtos).call(this, arg)}</div>`; },
  produtos() {
    const todos = DB.all('products'), all = Est.ativos(), ina = todos.filter(p => p.ativo === false), f = state.estFiltro === 'inativo' && !ina.length ? 'todos' : state.estFiltro, par = Est.parados(), pid = new Set(par.map(p => p.id));
    const dias = +f || (f === 'vencendo' ? 60 : 0), vis = dias || 60;
    const ve = d => all.filter(p => Est.venceEm(p, d).length), vv = Est.ve(), bx = all.filter(Est.baixo), vc = all.filter(p => Est.vencidos(p).length);
    const ps = (dias ? ve(dias) : f === 'baixo' ? bx : f === 'vencido' ? vc : f === 'parado' ? par : f === 'inativo' ? ina : all).slice().sort((a, b) => dias ? (Stock.proxValidade(a) || '').localeCompare(Stock.proxValidade(b) || '') : a.nome.localeCompare(b.nome, 'pt-BR'));
    const ent = vv ? Est.entradasPor() : {}, val = vv ? Object.fromEntries(todos.map(p => [p.id, Est.avalia(p, ent[p.id] || [])])) : {}, soma = l => sum(l.map(p => val[p.id].v)), semC = vv ? all.filter(p => val[p.id].est).length : 0, conf = Perfil.recepcao() ? 0 : Est.aConfirmar().length;
    const set = k => `state.estFiltro='${f === k ? 'todos' : k}';refresh()`;
    return `${conf ? `<div class="alert info est-conf">${icon('file')}<div class="grow">${Op.pl(conf, 'entrada lançada', 'entradas lançadas')} pela recepção ${conf > 1 ? 'esperam' : 'espera'} o valor da nota.</div><button class="btn sm" onclick="App.stockConfirma()">Conferir</button></div>` : ''}<div class="op-kpis">
      ${Op.kpi('Abaixo do mínimo', bx.length, bx.length ? 'Toque para ver e comprar' : 'Nada faltando', bx.length ? 'warn' : 'ok', set('baixo'), f === 'baixo')}
      ${Op.kpi(`Vencem em ${vis} dias`, ve(vis).length, `30 dias: ${ve(30).length} · 60: ${ve(60).length} · 90: ${ve(90).length}`, ve(vis).length ? 'warn' : 'ok', `state.estFiltro='${dias ? 'todos' : '60'}';refresh()`, !!dias)}
      ${Op.kpi('Vencidos', vc.length, vc.length ? 'Separe e registre o descarte' : 'Nenhum lote vencido', vc.length ? 'err' : 'ok', set('vencido'), f === 'vencido')}
      ${vv ? Op.kpi('Valor parado', brl(soma(par)), `${par.length} sem movimento há ${Est.parado()} dias · total em estoque ${brl(soma(all))}${semC ? ` (${Op.pl(semC, 'produto')} pelo último custo)` : ''}`, '', set('parado'), f === 'parado') : Op.kpi('Parados', par.length, `sem movimento há ${Est.parado()} dias`, '', set('parado'), f === 'parado')}</div>
    <div class="op-bar cheia">${Op.find('Buscar produto ou código', 'id="opCod" onkeydown="if(event.key===\'Enter\'){event.preventDefault();App.stockCode(this.value)}"')}
      <button class="btn" onclick="App.stockScan()">${icon('barcode', 20)} Ler código</button><button class="btn" onclick="App.stockHistory()">${icon('history', 18)} Histórico</button><button class="btn" onclick="App.stockOutKit()">${icon('estSai', 18)} Saída por paciente</button><button class="btn primary" onclick="App.editProduct()">${icon('plus', 18)} Produto</button></div>
    ${dias ? `<div class="op-scroll">${[30, 60, 90].map(d => `<button class="${dias === d ? 'on' : ''}" onclick="state.estFiltro='${d}';refresh()">Vencem em ${d} dias (${ve(d).length})</button>`).join('')}<button onclick="state.estFiltro='todos';refresh()">Ver todos</button></div>` : ''}
    ${f === 'inativo' ? `<div class="alert info">${icon('box')}<div><b>Produtos inativos.</b> Não aparecem nas listas nem nas escolhas, mas continuam no rastreio dos lotes. <a class="op-lk" href="javascript:void 0" onclick="state.estFiltro='todos';refresh()"><b>Voltar aos ativos</b></a></div></div>` : ''}
    ${f === 'baixo' && bx.length ? `<div class="alert warn">${icon('cart')}<div>A lista de compras já está montada com estes itens. <a href="#/estoque/compras"><b>Abrir lista de compras</b></a></div></div>` : ''}
    ${ps.length ? `<div class="op-list">${ps.map(p => { const ven = Est.vencidos(p); return `<div class="op-row click ${p.ativo !== false && ven.length ? 'com-venc' : ''}" ${Op.q(p.nome, p.categoria, p.fornecedor, p.codigo, ...(p.lotes || []).map(l => l.lote))} onclick="App.editProduct('${p.id}')"><div class="m"><b>${esc(p.nome)}</b><small>${esc([p.categoria, p.fornecedor].filter(Boolean).join(' · '))}${vv && pid.has(p.id) && f === 'parado' ? ` · ${brl(val[p.id].v)} parado${val[p.id].est ? ' (pelo último custo)' : ''}` : ''}</small></div><div class="q"><b>${numBR(Est.util(p))}</b><small>${esc(Op.um(Est.util(p), p.unidade))} · mín. ${numBR(p.minimo || 0)}</small></div><div class="st">${p.ativo === false ? '<span class="pill">Inativo</span>' : Est.pills(p)}</div><div class="ac" onclick="event.stopPropagation()">${p.ativo === false ? `<button class="btn sm" onclick="Est.liga('${p.id}',true)">${icon('refresh', 17)} Reativar</button>` : `${ven.length ? `<button class="btn sm" onclick="Est.descartar('${p.id}')">${icon('trash', 17)} Descartar</button>` : ''}${`<button class="btn sm est-es" aria-label="Entrada" onclick="App.stockIn('${p.id}')">${icon('estEntra', 17)} Entrada</button>${ven.length && Est.util(p) <= 0 ? '' : `<button class="btn sm est-es" aria-label="Saída" onclick="App.stockOut('${p.id}')">${icon('estSai', 17)} Saída</button>`}`}`}</div></div>`; }).join('')}</div>` : all.length ? Op.vazio('box', 'Nenhum produto neste filtro', '', 'Ver todos', "state.estFiltro='todos';refresh()") : Op.vazio('box', ina.length ? 'Todos os produtos estão inativos' : 'Nenhum produto cadastrado', 'Cadastre toxinas, ácidos, anestésicos, resinas e descartáveis para acompanhar saldo, validade e lote.', '+Cadastrar produto', 'App.editProduct()')}
    ${ina.length && f !== 'inativo' ? `<div class="center mt"><button class="btn ghost" onclick="state.estFiltro='inativo';refresh()">Ver ${Op.pl(ina.length, 'produto inativo', 'produtos inativos')}</button></div>` : ''}`;
  },
  compras() {
    const g = Est.gruposCompra(), ids = new Set(Est.listaCompra().map(i => i.p.id));
    const resto = Est.ativos().filter(p => !ids.has(p.id)).sort((a, b) => a.nome.localeCompare(b.nome));
    return `<div class="op-bar"><div class="grow muted small" style="flex:1 1 260px">Entra aqui tudo que chegou ao estoque mínimo. A quantidade sugerida completa o estoque ideal (ou o dobro do mínimo) e pode ser alterada.</div><button class="btn" onclick="Est.printCompra()">${icon('print', 18)} Imprimir</button><button class="btn wa" onclick="Est.whatsTudo()">${icon('wa', 18)} Enviar lista</button></div>
    ${g.map(([n, its], ix) => `<div class="op-list mb"><div class="op-grp"><span>${esc(n)}</span><span class="grow"></span><button class="btn sm" onclick="Est.whatsCompra(${ix})">${icon('wa', 17)} Pedir pelo WhatsApp</button></div>${its.map(i => `<div class="op-row keep"><label class="op-ck"><input type="checkbox" aria-label="Incluir ${esc(i.p.nome)}" ${i.on ? 'checked' : ''} onchange="Est.compra.off['${i.p.id}']=!this.checked;refresh()"></label><div class="m"><b>${esc(i.p.nome)}</b><small>Tem ${numBR(Est.util(i.p))} · mínimo ${numBR(i.p.minimo || 0)}${i.p.custo && Est.ve() ? ` · ${brl(i.p.custo)} cada` : ''}</small></div><input class="op-n" type="number" inputmode="decimal" min="0" step="any" aria-label="Quantidade" value="${i.qtd}" oninput="Est.setCompra('${i.p.id}',this.value)"></div>`).join('')}</div>`).join('') || `<div class="card mb">${empty('Nada a comprar: todos os produtos estão acima do mínimo.', 'check')}</div>`}
    ${resto.length ? `<div class="mb"><select aria-label="Acrescentar produto" onchange="if(this.value){Est.compra.extra.push(this.value);refresh()}"><option value="">+ Acrescentar outro produto à lista</option>${resto.map(p => `<option value="${p.id}">${esc(p.nome)}</option>`).join('')}</select></div>` : ''}
    ${g.length && Est.ve() ? `<div class="total-box"><span>Estimativa pelo último custo</span><span id="opTotCompra">${brl(Est.totCompra())}</span></div>` : ''}`;
  },
  inventario() {
    Est.invLer(); const ls = Est.invLinhas(), n = Object.keys(Est.inv).length;
    return `<div class="op-bar">${Op.find('Buscar produto')}<select style="flex:0 1 230px" aria-label="Categoria" onchange="Est.invCat=this.value;refresh()"><option value="">Todas as categorias</option>${[...new Set(Est.ativos().map(p => p.categoria))].filter(Boolean).sort().map(c => `<option ${c === Est.invCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><button class="btn primary" onclick="Est.invFim()">${icon('check', 18)} <span>Finalizar (<span id="opInvN">${n}</span>)</span></button></div>
    <p class="muted small" style="margin-top:0">Conte o que há na prateleira e digite. O que ficar em branco não muda. ${S().ultimoInventario ? `Último inventário: ${fmtDate(S().ultimoInventario)}.` : ''}</p>${n && Est.invEm && Est.invEm < todayISO() ? `<div class="alert info">${icon('history')}<div>Contagem começada em ${fmtDate(Est.invEm)}. Se houve uso de material desde então, conte de novo. <a class="op-lk" href="javascript:void 0" onclick="Est.invZera()"><b>Começar de novo</b></a></div></div>` : ''}
    ${ls.length ? `<div class="op-list">${ls.flatMap(({ p, ls }) => ls.map(l => { const k = JSON.stringify([p.id, l.lote || '', l.validade || '']), v = Est.inv[k]; return `<div class="op-row keep" ${Op.q(p.nome, l.lote, p.codigo)}><div class="m"><b>${esc(p.nome)}</b><small>${esc(l.lote ? 'Lote ' + l.lote : 'Sem lote')}${l.validade ? ` · val. ${fmtDate(l.validade)}` : ''} · no sistema: ${esc(Op.qt(l.qtd, p.unidade))}</small><span class="dif">${Est.invDif(v === undefined ? null : +(v - l.qtd).toFixed(3))}</span></div><input class="op-n" type="number" inputmode="decimal" min="0" step="any" placeholder="Contei" aria-label="Contagem de ${esc(p.nome)}" data-k="${esc(k)}" data-s="${l.qtd}" value="${v ?? ''}" oninput="Est.invSet(this)"></div>`; })).join('')}</div>` : Op.vazio('clipboard', 'Nada para contar', 'O inventário compara a prateleira com os produtos cadastrados.', '+Cadastrar produto', 'App.editProduct()')}`;
  },
  rastreio(arg) {
    let lote = ''; try { lote = decodeURIComponent(arg || ''); } catch { lote = arg; }
    const busca = `<div class="op-bar"><div class="op-find">${icon('trace', 18)}<input type="search" id="opLote" placeholder="Digite o número do lote" value="${esc(lote)}" autocomplete="off" oninput="if($('[data-q]'))Op.filtra(this)" onkeydown="if(event.key==='Enter'&&this.value.trim())Est.irLote(this.value.trim())"></div><button class="btn primary" onclick="const v=$('#opLote').value.trim();if(v)Est.irLote(v)">Rastrear</button></div>`;
    if (!lote) { const ls = Est.todosLotes(); return busca + `<p class="muted small" style="margin-top:0">${Est.clin() ? 'Escolha um lote para ver quais pacientes o receberam. A busca cruza as saídas do estoque, o mapa facial e o prontuário.' : 'Escolha um lote para ver a entrada, a validade e o que ainda há no estoque.'}</p>` + (ls.length ? `<div class="op-list">${ls.slice(0, 80).map(l => `<div class="op-row keep click" ${Op.q(l.lote, ...l.nomes)} onclick="Est.irLote(${js(l.lote)})"><div class="m"><b>${esc(l.lote)}</b><small>${esc([...l.nomes].join(' · '))}${l.validade ? ` · val. ${fmtDate(l.validade)}` : ''}</small></div>${icon('right', 18)}</div>`).join('')}</div>${ls.length > 80 ? `<p class="muted small">Aqui estão os 80 lotes mais recentes de ${ls.length}. Para um lote mais antigo, digite o número e toque em Rastrear.</p>` : ''}` : Op.vazio('trace', 'Nenhum lote registrado', 'O lote é anotado na entrada de cada produto. Depois, aqui você acompanha onde ele foi parar.', 'Ver produtos', "location.hash='#/estoque'")); }
    const r = Est.rastrear(lote), pacs = new Set(r.usos.filter(u => !u.anulado).map(u => u.pacienteId)), soAnul = new Set(r.usos.filter(u => u.anulado && !pacs.has(u.pacienteId)).map(u => u.pacienteId)).size;
    const val = r.saldo.find(x => x.l.validade)?.l.validade || r.entradas.find(x => x.validade)?.validade;
    const nomes = [...new Set([...r.entradas.map(x => DB.get('products', x.produtoId)?.nome), ...r.saldo.map(x => x.p.nome), ...r.usos.map(u => u.produto)].filter(Boolean))];
    return busca + `<div class="card mb"><h3><span class="grow">Lote ${esc(lote)}</span>${r.usos.length && Est.clin() ? `<button class="btn" onclick="Est.printLote(${js(lote)})">${icon('print', 18)} Imprimir</button>` : ''}</h3><div class="muted mb">${esc(nomes.join(' · ') || 'Produto não identificado')}</div><div class="op-facts" style="margin:0">${Est.clin() ? `<div><small>Pacientes</small><b>${pacs.size}</b>${soAnul ? `<small>mais ${soAnul} só em registro anulado</small>` : ''}</div>` : ''}<div><small>Validade</small><b>${fmtDate(val) || '—'}</b></div><div><small>Entrou</small><b>${numBR(sum(r.entradas, 'qtd'))}</b></div><div><small>Ainda no estoque</small><b>${numBR(sum(r.saldo.map(x => x.l.qtd)))}</b></div></div>${r.entradas.length ? `<p class="small muted" style="margin-bottom:0">${r.entradas.map(x => `Entrada em ${fmtDate(x.data)}: ${esc(Est.motivoTxt(x)) || 'sem nota informada'}`).join('<br>')}</p>` : ''}</div>
    ${!Est.clin() ? `<div class="alert info">${icon('lock')}<div>Quem recebeu este lote faz parte do prontuário e só a dentista vê.</div></div>` : r.usos.length ? `<div class="op-list mb"><div class="op-grp">Pacientes que receberam este lote</div>${r.usos.map(u => { const p = pac(u.pacienteId); return `<div class="op-row"><div class="m"><b>${p ? `<a href="#/paciente/${u.pacienteId}">${esc(p.nome)}</a>` : esc(Est.usoNome(u))}</b><small>${fmtDate(u.data)} · ${esc(u.produto)}${u.qtd ? ` · ${numBR(u.qtd)}` : ''}${u.anulado?.motivo ? `<br>Motivo da anulação: ${esc(u.anulado.motivo)}` : ''}</small></div><div class="st">${u.anulado ? `<span class="pill err">${u.anuladoTxt}</span>` : ''}${[...u.fontes].map(f => `<span class="pill">${f}</span>`).join('')}</div><div class="ac">${p?.celular ? `<button class="btn sm" onclick="Est.avisaLote('${u.pacienteId}','${u.data}')">${icon('wa', 18)} Contato</button>` : ''}</div></div>`; }).join('')}</div>` : `<div class="card mb">${empty('Nenhum paciente encontrado com este lote.', 'users')}</div>`}
    ${r.outras.length ? `<div class="op-list"><div class="op-grp">Outras saídas deste lote, sem paciente</div>${r.outras.map(x => Est.linhaMov(x, true)).join('')}</div>` : ''}`;
  },
  fornecedores() {
    const ss = DB.all('suppliers').slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const soltos = [...new Set(DB.all('products').map(p => p.fornecedor).filter(n => n && !Op.fornPorNome(n)))];
    return `<div class="op-bar">${Op.find('Buscar fornecedor')}<button class="btn primary" onclick="App.editSupplier()">${icon('plus', 18)} Fornecedor</button></div>
    ${soltos.length ? `<div class="alert info">${icon('truck')}<div>Citados nos produtos, mas sem cadastro de contato: ${soltos.map(n => `<a href="javascript:void 0" onclick="App.editSupplier(null,{nome:${js(n)}})"><b>${esc(n)}</b></a>`).join(', ')}. Toque no nome para cadastrar o WhatsApp.</div></div>` : ''}
    ${ss.length ? `<div class="op-list">${ss.map(s => { const mv = DB.all('stockMoves').filter(x => x.tipo === 'entrada' && norm(x.fornecedor) === norm(s.nome)), np = Est.ativos().filter(p => norm(p.fornecedor) === norm(s.nome)).length, lab = s.tipo === 'Laboratório', nl = DB.all('labs').filter(l => l.laboratorioId === s.id).length; return `<div class="op-row click ${s.ativo === false ? 'off' : ''}" ${Op.q(s.nome, s.contato, s.tipo)} onclick="App.editSupplier('${s.id}')"><div class="m"><b>${esc(s.nome)}</b><small>${esc([s.contato, Op.tel(s)].filter(Boolean).join(' · ') || 'Sem contato')}</small></div><div class="q"><b>${lab ? nl : np}</b><small>${lab ? (nl === 1 ? 'trabalho' : 'trabalhos') : np === 1 ? 'produto' : 'produtos'}</small></div><div class="st"><span class="pill ${lab ? 'ac' : 'p'}">${esc(s.tipo || 'Materiais')}</span>${mv.length ? `<span class="tiny muted">Última compra ${fmtDate(mv.map(x => x.data).sort().pop())}</span>` : ''}</div><div class="ac" onclick="event.stopPropagation()">${Op.tel(s) ? `<button class="btn sm icon" aria-label="WhatsApp" onclick="openWA(${js(Op.tel(s))},'')">${icon('wa', 18)}</button>` : ''}</div></div>`; }).join('')}</div>` : Op.vazio('truck', 'Nenhum fornecedor cadastrado', 'Cadastre distribuidores e laboratórios para pedir pelo WhatsApp com um toque.', '+Cadastrar fornecedor', 'App.editSupplier()')}`;
  },
};
Est.printLote = lote => { if (!Est.clin()) return; const r = Est.rastrear(lote); printDoc('Rastreio de lote', `<p><b>Lote:</b> ${esc(lote)}<br><b>Emitido em:</b> ${fmtDate(todayISO())}${r.entradas.map(x => `<br><b>Entrada:</b> ${fmtDate(x.data)} · ${esc(DB.get('products', x.produtoId)?.nome || '')} · ${numBR(x.qtd)} · val. ${fmtDate(x.validade) || '—'} · ${esc(Est.motivoTxt(x))}`).join('')}</p><table><tr><th>Data</th><th>Paciente</th><th>Telefone</th><th>Produto</th><th>Qtd.</th><th>Registro</th></tr>${r.usos.map(u => `<tr><td>${fmtDate(u.data)}</td><td>${esc(Est.usoNome(u))}</td><td>${esc(pac(u.pacienteId)?.celular || '')}</td><td>${esc(u.produto)}</td><td>${u.qtd ? numBR(u.qtd) : '—'}</td><td>${[...u.fontes].join(', ')}${u.anulado ? ` (${u.anuladoTxt.toLowerCase()})` : ''}</td></tr>`).join('')}</table>`, { pacienteNome: null }); };
Est.avisaLote = (pid, data) => { if (!Est.clin()) return; const p = pac(pid); Op.whats('Contato com ' + esc(p.nome), p.celular, `Olá, ${p.nome.split(' ')[0]}! Aqui é da ${S().clinica.nome}. Gostaria de falar com você sobre o seu atendimento do dia ${fmtDate(data)}. Qual o melhor horário para conversarmos?`); };

App.editSupplier = (id, pre = {}, cb) => {
  const s = id ? clone(DB.get('suppliers', id)) : { tipo: 'Materiais', ativo: true, ...pre };
  UI.modal({ title: id ? 'Fornecedor' : s.tipo === 'Laboratório' ? 'Novo laboratório' : 'Novo fornecedor', body: `<div class="form op">${F.input('Nome *', 'nome', s.nome, { col: 'c8' })}${F.select('Tipo', 'tipo', ['Materiais', 'Laboratório', 'Assistência técnica', 'Outros'], s.tipo || 'Materiais', { col: 'c4' })}${F.input('Pessoa de contato', 'contato', s.contato, { col: 'c6' })}${F.phone('WhatsApp', 'celular', Op.tel(s), { col: 'c6' })}${F.input('E-mail', 'email', s.email, { type: 'email', col: 'c6' })}${F.input('CNPJ', 'documento', s.documento, { col: 'c6' })}${F.input('Prazo usual de entrega (dias)', 'prazoDias', s.prazoDias ?? '', { type: 'number', col: 'c6', attrs: 'min="0" inputmode="numeric"' })}${F.textarea('Observações', 'obs', s.obs, { rows: 2, ph: 'Pedido mínimo, dias de coleta, condições...' })}${F.check('Ativo', 'ativo', s.ativo !== false)}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir este fornecedor? O histórico de compras permanece.', { danger: true, ok: 'Excluir' })) { DB.del('suppliers', id); refresh(); } else return false; } }] : [],
    actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; } const dup = Op.fornPorNome(f.nome); if (dup && dup.id !== id) { UI.toast('Já existe um fornecedor com este nome', 'err'); return false; }
      if (id && s.nome !== f.nome) DB.all('products').filter(p => norm(p.fornecedor) === norm(s.nome)).forEach(p => DB.put('products', { ...p, fornecedor: f.nome })); // o vínculo é pelo nome
      const r = DB.put('suppliers', { ...s, ...f }); UI.toast('Fornecedor salvo'); if (cb) cb(r); else refresh(); } }] });
};

App.editProduct = (id, pre = {}) => {
  const p = id ? clone(DB.get('products', id)) : { unidade: 'unidade', minimo: 1, lotes: [], categoria: CAT_PROD[0], ...pre };
  const moves = id ? Est.moves(id) : [], cm = id ? Est.consumoMes(id) : 0, t = todayISO(), ls = (p.lotes || []).filter(l => l.qtd !== 0).sort((a, b) => (a.validade || '9999').localeCompare(b.validade || '9999')), av = id && Est.ve() ? Est.avalia(p).ls : [], cu = l => { const x = av.find(x => x.l === l); return x && l.qtd > 0 && x.v > 0 ? ` · ${brl(x.v / l.qtd)} cada${x.est ? ' (pelo último custo)' : ''}` : ''; };
  const cad = `<div class="form">${F.input('Nome do produto *', 'nome', p.nome, { col: 'c8', ph: 'Ex.: Toxina botulínica 100U' })}${F.select('Categoria', 'categoria', CAT_PROD, p.categoria, { col: 'c4' })}
      ${F.select('Unidade', 'unidade', UNIDADES, p.unidade, { col: 'c4' })}${F.input('Estoque mínimo', 'minimo', p.minimo, { type: 'number', col: 'c4', attrs: 'step="0.01" min="0" inputmode="decimal"' })}${F.input('Estoque ideal', 'ideal', p.ideal ?? '', { type: 'number', col: 'c4', ph: 'Dobro do mínimo', attrs: 'step="0.01" min="0" inputmode="decimal"' })}
      ${Est.ve() ? F.money('Custo unitário (R$)', 'custo', p.custo ?? '', { col: 'c4' }) : ''}${F.input('Fornecedor', 'fornecedor', p.fornecedor, { col: 'c4', attrs: 'list="dlForn"' })}${F.input('Código de barras', 'codigo', p.codigo, { col: 'c4', ph: 'Digite ou use o leitor', attrs: 'inputmode="numeric" onkeydown="if(event.key===\'Enter\')event.preventDefault()"' })}
      ${F.input('Registro ANVISA / referência', 'anvisa', p.anvisa, { col: 'c6' })}${F.input('Onde fica guardado', 'local', p.local, { col: 'c6', ph: 'Ex.: armário 2, geladeira' })}${F.textarea('Observações', 'obs', p.obs, { rows: 2 })}${Op.dlForn()}</div>`;
  const m = UI.modal({ title: id ? esc(p.nome) : 'Novo produto', size: 'lg',
    body: `<div class="op">${p.ativo === false ? `<div class="alert info">${icon('box')}<div class="grow"><b>Produto inativo.</b> Fora das listas e das escolhas. O histórico e o rastreio continuam.</div><button type="button" class="btn sm" onclick="this.closest('.overlay').remove();Est.liga('${id}',true)">Reativar</button></div>` : ''}${id ? `<div class="seg mb" id="opSeg">${[['l', 'Lotes'], ['h', 'Histórico'], ['c', 'Cadastro']].map(([k, l], i) => `<button type="button" class="${i ? '' : 'on'}" data-s="${k}">${l}</button>`).join('')}</div>
      <div data-p="l"><div class="op-facts"><div><small>Pode usar</small><b>${esc(Op.qt(Est.util(p), p.unidade))}</b></div><div><small>Mínimo</small><b>${numBR(p.minimo || 0)}</b></div><div><small>Uso por mês (90 dias)</small><b>${cm ? numBR(cm) : '—'}</b></div><div><small>Dura cerca de</small><b>${cm && Est.util(p) > 0 ? Math.round(Est.util(p) / cm * 30) + ' dias' : '—'}</b></div></div>
        ${ls.length ? `<div class="op-list">${ls.map(l => `<div class="op-row ${l.validade && l.validade < t ? '' : 'keep'}"><div class="m"><b>${l.lote ? 'Lote ' + esc(l.lote) : 'Sem lote'}</b><small>${l.validade ? `Validade ${fmtDate(l.validade)} (${Op.prazo(l.validade)})` : 'Sem validade informada'}${cu(l)}</small>${l.validade && l.validade < t ? '<span class="pill err">Vencido</span>' : ''}</div><div class="q"><b>${numBR(l.qtd)}</b></div>${l.validade && l.validade < t && l.qtd > 0 ? `<div class="ac"><button type="button" class="btn sm" onclick="UI.close();Est.descartar('${id}')">${icon('trash', 17)} Descartar</button></div>` : ''}${l.lote ? `<div class="ac"><button type="button" class="btn sm icon" title="Rastrear lote" aria-label="Rastrear lote" onclick="Est.irLote(${js(l.lote)})">${icon('trace', 18)}</button></div>` : ''}</div>`).join('')}</div>` : '<div class="op-box muted">Sem saldo. Registre uma entrada.</div>'}</div>
      <div data-p="h" class="hide">${moves.length ? `<div class="op-list">${moves.slice(0, 150).map(x => Est.linhaMov(x)).join('')}</div>${moves.length > 150 ? `<p class="muted small">Mostrando as 150 mais recentes de ${moves.length}.</p>` : ''}` : '<div class="op-box muted">Nenhuma movimentação.</div>'}</div>
      <div data-p="c" class="hide">${cad}</div>` : cad}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: () => Est.excluir(id) }] : [],
    actions: [...(id ? [{ label: 'Entrada', icon: 'estEntra', onClick: () => App.stockIn(id) }, { label: 'Saída', icon: 'estSai', onClick: () => App.stockOut(id) }] : []), { label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; } if (f.custo < 0) { UI.toast('O custo não pode ser negativo', 'err'); return false; } if (f.codigo) { f.codigo = Est.lerGS1(f.codigo).codigo || f.codigo; const d = Est.achaCodigo(f.codigo); if (d && d.id !== id) { UI.toast('Este código já é de: ' + d.nome + (d.ativo === false ? ' (inativo)' : ''), 'err'); return false; } } const s = DB.put('products', { ...p, ...f, lotes: id ? DB.get('products', id).lotes : [] }); Prc.custoMudou(s.id); UI.toast('Produto salvo'); refresh(); if (!id) App.stockIn(s.id, pre._gs1 || {}); } }] });
  $$('#opSeg button', m).forEach(b => b.onclick = () => { $$('#opSeg button', m).forEach(x => x.classList.toggle('on', x === b)); $$('[data-p]', m).forEach(x => x.classList.toggle('hide', x.dataset.p !== b.dataset.s)); });
};

App.stockIn = (id, pre = {}) => {
  const p = id ? DB.get('products', id) : null, rec = Perfil.recepcao(); const t = todayISO();
  const m = UI.modal({ title: p ? 'Entrada: ' + esc(p.nome) : 'Entrada de produto', body: `<div class="form op">${p ? '' : F.select('Produto *', '_prod', Est.ativos().sort((a, b) => a.nome.localeCompare(b.nome)).map(x => [x.id, x.nome]), '', { empty: 'Escolha o produto' })}
    ${F.input('Quantidade *', 'qtd', pre.qtd ?? '', { type: 'number', col: 'c4', attrs: 'step="0.01" min="0" inputmode="decimal"' })}${F.input('Lote', 'lote', pre.lote || '', { col: 'c4', attrs: 'autocapitalize="characters"' })}${F.input('Validade', 'validade', pre.validade || '', { type: 'date', col: 'c4' })}
    ${F.money(rec ? 'Valor unitário na nota (R$)' : 'Custo unitário (R$)', 'custo', !rec && Est.ve() ? p?.custo ?? '' : '', { col: 'c4' })}${F.input('Fornecedor', 'fornecedor', pre.fornecedor ?? p?.fornecedor ?? '', { col: 'c4', attrs: 'list="dlForn"' })}${F.input('Nota fiscal', 'obs', pre.obs || '', { col: 'c4' })}${F.input('Data da entrada', 'data', pre.data || t, { type: 'date', col: 'c4' })}${Op.dlForn()}
    ${rec ? '<p class="muted small" style="margin:0">A quantidade entra no estoque agora. O valor da nota fica para a dentista confirmar.</p></div>' : `<div>${F.check('Lançar como despesa no financeiro', '_desp', !!pre._desp, { attrs: 'onchange="$(\'#opDesp\').classList.toggle(\'hide\',!this.checked)"' })}<div id="opDesp" class="form ${pre._desp ? '' : 'hide'}">${F.input('Vencimento do pagamento', '_venc', pre._venc || t, { type: 'date', col: 'c6' })}<div class="c6" style="align-self:end">${F.check('Já está pago', '_pago', pre._pago ?? true)}</div></div></div></div>`}`,
    actions: [{ label: 'Salvar e lançar outro da nota', onClick: m => salvar(m, true) }, { label: 'Registrar entrada', cls: 'primary', onClick: m => salvar(m, false) }] });
  async function salvar(m, outro) {
    const f = F.read(m), pid = id || f._prod, pr = DB.get('products', pid);
    if (!pr) { UI.toast('Escolha o produto', 'err'); return false; } if (!(f.qtd > 0)) { UI.toast('Informe a quantidade', 'err'); return false; } if (f.custo < 0) { UI.toast('O custo não pode ser negativo', 'err'); return false; } if (f._desp && !(f.custo > 0)) { UI.toast('Informe o custo para lançar a despesa', 'err'); return false; }
    if (f.validade && f.validade < f.data && !await UI.confirm(`A validade <b>${fmtDate(f.validade)}</b> já passou na data da entrada. Registrar este lote vencido?`, { danger: true, ok: 'Registrar', title: 'Validade vencida' })) return false;
    if (f.obs && Est.moves(pid).some(x => x.tipo === 'entrada' && x.obs === f.obs && x.lote === f.lote && norm(x.fornecedor) === norm(f.fornecedor)) && !await UI.confirm('Já existe uma entrada deste produto com a mesma nota e o mesmo lote. Registrar de novo?', { ok: 'Registrar de novo', title: 'Entrada repetida?' })) return false;
    const { _desp, _venc, _pago, _prod, ...e } = f; const antes = new Set(Est.moves(pid).map(x => x.id)); Stock.entrada(pid, { ...e, custo: rec ? 0 : +e.custo || 0 });
    if (rec) Est.moves(pid).filter(x => !antes.has(x.id)).forEach(x => DB.put('stockMoves', { ...x, aConfirmar: { custo: +e.custo || 0, por: Perfil.autor(), em: new Date().toISOString() } }));
    const novo = DB.get('products', pid); if (f.fornecedor && !novo.fornecedor) DB.put('products', { ...novo, fornecedor: f.fornecedor }); Prc.custoMudou(pid);
    if (pr.ativo === false) DB.put('products', { ...DB.get('products', pid), ativo: true }); // chegou mais: volta às listas
    if (_desp && !rec) Est.despesa(pr, f, _venc, _pago);
    UI.toast(rec ? 'Entrada registrada. A dentista confirma o valor' : 'Entrada registrada'); refresh(); if (outro) App.stockIn(null, { fornecedor: f.fornecedor, obs: f.obs, data: f.data, _desp, _venc, _pago });
  }
  return m;
};
// a dentista confere o valor das entradas que a recepção lançou
App.stockConfirma = id => {
  if (Perfil.barra('Só a dentista confirma o valor da nota.')) return;
  if (!id) { const l = Est.aConfirmar(); if (!l.length) return UI.toast('Nenhuma entrada esperando valor');
    return UI.modal({ title: 'Valor das notas', body: `<div class="op"><p class="muted small" style="margin-top:0">A quantidade já está no estoque. Falta confirmar quanto custou.</p><div class="op-list">${l.map(x => { const p = DB.get('products', x.produtoId); return `<div class="op-row click" onclick="UI.close();App.stockConfirma('${x.id}')"><div class="m"><b>${esc(p.nome)}</b><small>${esc([fmtDate(x.data), Op.qt(x.qtd, p.unidade), x.lote && 'lote ' + x.lote, x.fornecedor, x.obs && 'NF ' + x.obs, x.aConfirmar.por && 'por ' + x.aConfirmar.por].filter(Boolean).join(' · '))}</small></div><div class="q"><b>${x.aConfirmar.custo ? brl(x.aConfirmar.custo * x.qtd) : '—'}</b><small>${x.aConfirmar.custo ? 'na nota' : 'sem valor'}</small></div></div>`; }).join('')}</div></div>` }); }
  const x = DB.get('stockMoves', id), p = x && DB.get('products', x.produtoId); if (!p || !x.aConfirmar) return UI.toast('Esta entrada já foi conferida');
  const fim = (custo, txt) => { const at = DB.get('stockMoves', id); if (!at?.aConfirmar) { UI.toast('Esta entrada já foi conferida'); refresh(); return false; } DB.put('stockMoves', { ...at, custo, aConfirmar: null }); UI.toast(txt); return true; }, segue = () => { refresh(); if (Est.aConfirmar().length) App.stockConfirma(); };
  UI.modal({ title: esc(p.nome), body: `<div class="form op"><p style="margin:0">Entrada de <b>${esc(Op.qt(x.qtd, p.unidade))}</b> em ${fmtDate(x.data)}${esc([x.lote && 'lote ' + x.lote, x.fornecedor, x.obs && 'NF ' + x.obs].filter(Boolean).map(s => ' · ' + s).join(''))}, lançada por ${esc(x.aConfirmar.por || 'recepção')}.${p.custo ? ` Último custo: <b>${brl(p.custo)}</b>.` : ''}</p>${F.money('Custo unitário (R$)', 'custo', x.aConfirmar.custo || '', { col: 'c6' })}
    <div>${F.check('Lançar como despesa no financeiro', '_desp', false, { attrs: 'onchange="$(\'#opDesp\').classList.toggle(\'hide\',!this.checked)"' })}<div id="opDesp" class="form hide">${F.input('Vencimento do pagamento', '_venc', x.data, { type: 'date', col: 'c6' })}<div class="c6" style="align-self:end">${F.check('Já está pago', '_pago', true)}</div></div></div></div>`,
    actions: [{ label: 'Deixar sem valor', cls: 'ghost', onClick: () => { if (fim(0, 'Entrada sem valor')) segue(); } }, { label: 'Confirmar valor', cls: 'primary', onClick: m => {
      const f = F.read(m); if (!(f.custo > 0)) { UI.toast('Informe o custo', 'err'); return false; } if (!fim(f.custo, 'Valor confirmado')) return;
      // nota antiga conferida depois de uma compra mais nova não muda o último custo
      if (!Est.moves(p.id).some(y => y.id !== id && y.tipo === 'entrada' && +y.custo > 0 && y.data > x.data)) { DB.put('products', { ...DB.get('products', p.id), custo: f.custo }); Prc.custoMudou(p.id); }
      if (f._desp) Est.despesa(p, { ...x, custo: f.custo }, f._venc, f._pago); segue(); } }] });
};
const EST_MOTIVOS = ['Uso em procedimento', 'Venda ao paciente', 'Perda / quebra', 'Vencimento (descarte)', 'Ajuste de inventário', 'Outro'];
App.stockOut = (id, pre = {}) => {
  const p = DB.get('products', id), t = todayISO(), lots = Est.lotes(p).sort((a, b) => (a.validade || '9999').localeCompare(b.validade || '9999'));
  const descarte = pre.motivo === 'Vencimento (descarte)', ini = descarte ? Est.vencidos(p)[0] : null, auto = Est.alocar(p, 1, '').al[0];
  UI.modal({ title: 'Saída: ' + esc(p.nome), body: `<div class="form op">${F.input('Quantidade *', 'qtd', ini ? ini.qtd : 1, { type: 'number', col: 'c4', attrs: 'step="0.01" min="0" inputmode="decimal"' })}${F.select('Motivo', 'motivo', EST_MOTIVOS, pre.motivo || EST_MOTIVOS[0], { col: 'c4' })}${F.input('Data', 'data', t, { type: 'date', col: 'c4' })}
    <div class="fld"><span>Lote</span><div class="op-opts"><label class="op-opt"><input type="radio" name="lote" value="" ${ini ? '' : 'checked'}><span class="m"><b>Automático</b><small>${auto ? `Usa primeiro o que vence antes: ${auto.lote ? 'lote ' + esc(auto.lote) : 'sem lote'}${auto.validade ? ', val. ' + fmtDate(auto.validade) : ''}` : 'Não há lote dentro da validade'}</small></span></label>${lots.map(l => { const v = l.validade && l.validade < t; return `<label class="op-opt ${v ? 'venc' : ''}"><input type="radio" name="lote" value="${esc(Est.chave(l))}" ${ini === l ? 'checked' : ''}><span class="m"><b>${esc(l.lote || 'Sem lote')}</b><small>Validade ${fmtDate(l.validade) || 'não informada'} · tem ${numBR(l.qtd)}</small></span>${v ? '<span class="pill err">Vencido</span>' : ''}</label>`; }).join('')}</div></div>
    ${patientSelect('pacienteId', pre.pacienteId || '')}</div>`,
    actions: [{ label: 'Registrar saída', cls: 'primary', onClick: async m => {
      const f = F.read(m); if (!(f.qtd > 0)) { UI.toast('Informe a quantidade', 'err'); return false; } const data = f.data || t, atual = DB.get('products', id), plano = Est.alocar(atual, f.qtd, f.lote, data);
      const ex = await Est.libera([{ p: atual, plano }], data, f.motivo); if (!ex) return false;
      Est.baixar(id, plano, { data, motivo: f.motivo, pacienteId: f.pacienteId || '', ...ex }); UI.toast('Saída registrada'); refresh(); } }] });
};
// Saída de vários materiais de uma vez, puxando a ficha técnica do procedimento
App.stockOutKit = (pacienteId = '', procId = '') => {
  const comFicha = DB.all('procedures').filter(p => (p.materiais || []).length && p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome));
  const lin = (pid = '', qtd = 1) => `<div class="op-line l3" data-l><select aria-label="Material"><option value="">Escolha o material</option>${prodOptions().filter(([v]) => v === pid || DB.get('products', v)?.ativo !== false).map(([v, l]) => `<option value="${v}" ${v === pid ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><input type="number" step="0.01" min="0" inputmode="decimal" aria-label="Quantidade" value="${qtd}"><button type="button" class="btn icon ghost" aria-label="Remover" onclick="this.parentNode.remove()">${icon('x', 18)}</button></div>`;
  const m = UI.modal({ title: 'Saída por paciente', body: `<div class="form op">${patientSelect('pacienteId', pacienteId)}${F.select('Procedimento (traz os materiais da ficha técnica)', 'proc', comFicha.map(p => [p.id, p.nome]), procId, { empty: comFicha.length ? 'Escolher materiais um a um' : 'Nenhum procedimento com ficha técnica', col: 'c8' })}${F.input('Data', 'data', todayISO(), { type: 'date', col: 'c4' })}<div><div class="sec-t mb">Materiais usados</div><div id="opKit"></div><button type="button" class="btn sm" id="opKitAdd">${icon('plus', 16)} Material</button><p class="muted small">Sai primeiro o lote que vence antes. Lote vencido nunca é usado no automático.</p></div></div>`,
    actions: [{ label: 'Registrar saída', cls: 'primary', onClick: async m => {
      const f = F.read(m), data = f.data || todayISO(); if (!f.pacienteId) { UI.toast('Escolha o paciente', 'err'); return false; }
      const q = {}; $$('[data-l]', m).forEach(d => { const id = $('select', d).value, n = num($('input', d).value); if (id && n > 0) q[id] = +((q[id] || 0) + n).toFixed(3); });
      const its = Object.entries(q).map(([id, n]) => { const p = DB.get('products', id); return { p, plano: Est.alocar(p, n, '', data) }; }); if (!its.length) { UI.toast('Inclua ao menos um material', 'err'); return false; }
      const ex = await Est.libera(its, data, 'Uso em procedimento'); if (!ex) return false; const nome = proc(f.proc)?.nome;
      its.forEach(i => Est.baixar(i.p.id, i.plano, { data, motivo: 'Uso em procedimento', obs: nome || '', procedimentoId: f.proc || '', pacienteId: f.pacienteId, ...ex })); UI.toast(Op.pl(its.length, 'material baixado', 'materiais baixados')); refresh(); } }] });
  const k = $('#opKit', m), enche = () => { const ms = proc($('[name=proc]', m).value)?.materiais || []; k.innerHTML = ms.length ? ms.map(x => lin(x.produtoId, x.qtd)).join('') : lin(); };
  $('[name=proc]', m).onchange = enche; $('#opKitAdd', m).onclick = () => k.insertAdjacentHTML('beforeend', lin()); enche();
};
App.stockHistory = () => {
  const mv = DB.all('stockMoves').slice().sort((a, b) => (b.data + b.atualizadoEm).localeCompare(a.data + a.atualizadoEm));
  UI.modal({ title: 'Histórico do estoque', size: 'lg', body: mv.length ? `<div class="op-list">${mv.slice(0, 300).map(x => Est.linhaMov(x, true)).join('')}</div>${mv.length > 300 ? `<p class="muted small">Aqui estão as 300 mais recentes de ${mv.length}. A planilha traz todas.</p>` : ''}` : empty('Sem movimentações.', 'box'), left: mv.length ? [{ label: 'Baixar planilha', icon: 'download', cls: 'ghost', onClick: () => { downloadFile(`estoque-${todayISO()}.csv`, toCSV([['Data', 'Produto', 'Tipo', 'Lote', 'Validade', 'Quantidade', 'Paciente', 'Detalhe'], ...mv.map(x => [fmtDate(x.data), DB.get('products', x.produtoId)?.nome || '', x.tipo === 'entrada' ? 'Entrada' : 'Saída', x.lote, fmtDate(x.validade), numBR(x.qtd), x.pacienteId && !Est.oculto(x) ? Est.usoNome(x) : '', Est.oculto(x) ? 'Uso em atendimento' : Est.motivoTxt(x)])]), 'text/csv'); return false; } }] : [] });
};
// Código lido (câmera, leitor USB/Bluetooth ou digitado)
App.stockCode = raw => {
  raw = String(raw || '').trim(); if (!raw) return; const g = Est.lerGS1(raw), p = Est.achaCodigo(g.codigo || raw), i = $('#opCod'); if (i) { i.value = ''; Op.filtra(i); }
  if (!p) { if (!/^\d{6,}$/.test(g.codigo || '')) { if (i) { i.value = raw; Op.filtra(i); } return; }
    const ps = Est.ativos().filter(x => !x.codigo).sort((a, b) => a.nome.localeCompare(b.nome));
    return UI.modal({ title: 'Código ainda não cadastrado', body: `<div class="form op"><p style="margin:0">Código <b>${esc(g.codigo)}</b>${g.lote ? ` · lote ${esc(g.lote)}` : ''}${g.validade ? ` · val. ${fmtDate(g.validade)}` : ''}</p>${ps.length ? F.select('É de um produto que já existe?', 'prod', ps.map(x => [x.id, x.nome]), '', { empty: 'Escolha para vincular o código' }) : ''}</div>`, actions: [{ label: 'Cadastrar produto novo', onClick: () => App.editProduct(null, { codigo: g.codigo, _gs1: { lote: g.lote, validade: g.validade } }) }, { label: 'Vincular', cls: 'primary', onClick: m => { const id = $('[name=prod]', m)?.value; if (!id) { UI.toast('Escolha o produto', 'err'); return false; } DB.put('products', { ...DB.get('products', id), codigo: g.codigo }); UI.toast('Código vinculado'); refresh(); App.stockIn(id, g); } }] }); }
  UI.modal({ title: esc(p.nome), size: 'sm', body: `<div class="op">${p.ativo === false ? `<div class="alert info">${icon('box')}<div><b>Produto inativo.</b> Ao registrar uma entrada, ele volta às listas.</div></div>` : ''}<p style="margin-top:0">Pode usar: <b>${esc(Op.qt(Est.util(p), p.unidade))}</b>${g.lote ? `<br>Lote lido: <b>${esc(g.lote)}</b>` : ''}${g.validade ? ` · val. ${fmtDate(g.validade)}` : ''}</p>${g.validade && g.validade < todayISO() ? `<div class="alert err">${icon('alert')}<div><b>Embalagem vencida.</b> Separe para descarte.</div></div>` : ''}<div class="qa"><button id="opE">${icon('plus', 28)}Entrada</button><button id="opS">${icon('down', 28)}Saída</button></div></div>`, onOpen: m => { $('#opE', m).onclick = () => { UI.close(m); App.stockIn(p.id, g); }; $('#opS', m).onclick = () => { UI.close(m); App.stockOut(p.id); }; } });
};
App.stockScan = async () => {
  const temCam = 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia; let st = null, vivo = true;
  const m = UI.modal({ title: 'Ler código', size: 'sm', onClose: () => { vivo = false; st?.getTracks().forEach(t => t.stop()); },
    body: `<div class="op">${temCam ? '<video class="op-cam mb" playsinline muted></video>' : ''}<p class="muted small" style="margin-top:0" id="opScanMsg">${temCam ? 'Aponte a câmera para o código da embalagem.' : 'Este navegador não lê códigos pela câmera. Use um leitor USB ou Bluetooth neste campo, ou digite o número.'}</p>${F.input('Código', 'cod', '', { attrs: 'autocomplete="off" autocapitalize="characters"' })}</div>`,
    actions: [{ label: 'Continuar', cls: 'primary', onClick: m => { const v = $('[name=cod]', m).value; if (!v.trim()) { UI.toast('Leia ou digite o código', 'err'); return false; } setTimeout(() => App.stockCode(v)); } }] });
  const inp = $('[name=cod]', m); inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const v = inp.value; if (v.trim()) { UI.close(m); App.stockCode(v); } } }; if (!temCam) return inp.focus();
  try {
    st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!vivo) return st.getTracks().forEach(t => t.stop());
    const v = $('video', m); v.srcObject = st; await v.play(); const fmts = await BarcodeDetector.getSupportedFormats(), det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'code_128', 'code_39', 'data_matrix', 'qr_code', 'itf'].filter(f => fmts.includes(f)) });
    while (vivo) { const r = await det.detect(v).catch(() => []); if (r[0] && vivo) { UI.close(m); return App.stockCode(r[0].rawValue); } await new Promise(r => setTimeout(r, 200)); }
  } catch { const x = $('#opScanMsg', m); if (x) { $('video', m).remove(); x.textContent = 'A câmera não abriu (sem permissão ou em uso). Digite o código ou use um leitor USB ou Bluetooth.'; } }
};

/* ---------- Aba "Materiais e rastreio" no paciente ---------- */
if (typeof PTABS !== 'undefined' && typeof PT !== 'undefined' && !PTABS.some(x => x[0] === 'rastreio')) {
  PTABS.push(['rastreio', 'Materiais', 'trace']);
  PT.rastreio = p => {
    if (!Est.clin()) return Pacs.vedada(p, 'rastreio');
    const mv = DB.all('stockMoves').filter(x => x.pacienteId === p.id && x.tipo === 'saida' && !x.devolvido).sort((a, b) => b.data.localeCompare(a.data)), es = Ester.doPaciente(p.id), lb = DB.all('labs').filter(l => l.pacienteId === p.id).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
    return `<div class="op"><div class="op-bar"><div class="muted small" style="flex:1 1 240px">Tudo que foi usado neste paciente: lotes, embalagens estéreis e próteses.</div><button class="btn" onclick="App.stockOutKit('${p.id}')">${icon('down', 18)} Material</button><button class="btn" onclick="App.esterUsar('','','${p.id}')">${icon('autoclave', 18)} Embalagem estéril</button><button class="btn" onclick="App.editLab(null,{pacienteId:'${p.id}'})">${icon('tooth', 18)} Prótese</button></div>
    ${[['Próteses', lb.map(l => `<div class="op-row keep click" onclick="App.editLab('${l.id}')"><div class="m"><b>${esc(l.tipo)}${l.dentes ? ` · ${esc(l.dentes)}` : ''}</b><small>${esc([l.laboratorio, l.cor && 'cor ' + l.cor, l.material].filter(Boolean).join(' · '))}</small></div>${Lab.pill(l)}</div>`)], ['Materiais e lotes', mv.map(x => Est.linhaMov(x, true))], ['Embalagens estéreis', es.map(({ c, u }) => `<div class="op-row keep click" onclick="App.editCiclo('${c.id}')"><div class="op-num ${Ester.cor(c)}">${esc(c.numero)}</div><div class="m"><b>${esc(u.item)}${u.qtd > 1 ? ` (${u.qtd})` : ''}</b><small>Usado em ${fmtDate(u.data)} · ciclo de ${fmtDate(c.data)} · ${esc(c.equipamento || '')}</small></div>${Ester.pill(c)}</div>`)]].map(([t, l]) => `<div class="op-list mb"><div class="op-grp">${t}</div>${l.join('') || '<div class="op-row muted small">Nada registrado.</div>'}</div>`).join('')}</div>`;
  };
}

DEMO_EXTRA.push((ps, t) => {
  const forn = (nome, celular, prazoDias) => Op.fornPorNome(nome) || DB.put('suppliers', { nome, tipo: 'Materiais', contato: 'Vendas', celular, prazoDias, obs: 'Fornecedor de exemplo', ativo: true });
  forn('Distribuidora', '(91) 90000-0001', 3); forn('Dental Exemplo', '(91) 90000-0002', 5);
  const P = n => DB.all('products').find(p => p.nome.startsWith(n)), novo = o => DB.put('products', { lotes: [], ...o });
  const g = novo({ nome: 'Papel grau cirúrgico (rolo)', categoria: 'Descartáveis / EPI', unidade: 'unidade', minimo: 2, ideal: 5, custo: 85, fornecedor: 'Dental Exemplo' }); Stock.entrada(g.id, { qtd: 1, lote: 'PG100', validade: addMonths(t, 18), custo: 85, data: addDays(t, -40), fornecedor: 'Dental Exemplo', obs: '10234' });
  const f = novo({ nome: 'Fio de PDO liso', categoria: 'Fios de PDO', unidade: 'pacote', minimo: 1, custo: 210, fornecedor: 'Dental Exemplo' }); Stock.entrada(f.id, { qtd: 3, lote: 'PDO77', validade: addDays(t, 75), custo: 210, data: addDays(t, -150), fornecedor: 'Dental Exemplo', obs: '9120' });
  const v = novo({ nome: 'Cimento resinoso', categoria: 'Materiais de moldagem / prótese', unidade: 'kit', minimo: 1, custo: 140, fornecedor: 'Dental Exemplo', codigo: '7891234567895' }); Stock.entrada(v.id, { qtd: 1, lote: 'CR090', validade: addDays(t, -12), custo: 140, data: addDays(t, -120), fornecedor: 'Dental Exemplo', obs: '9120' });
  const tx = P('Toxina'); if (tx) [[2, -20], [4, -9], [6, -3]].forEach(([i, d]) => Est.baixar(tx.id, Est.alocar(tx, 0.5, JSON.stringify(['TX2309A', tx.lotes.find(l => l.lote === 'TX2309A')?.validade || ''])), { data: addDays(t, d), motivo: 'Uso em procedimento', pacienteId: ps[i].id }));
  const an = P('Anestésico'); if (an) [[1, -14, 2], [8, -6, 3]].forEach(([i, d, q]) => Est.baixar(an.id, Est.alocar(an, q, ''), { data: addDays(t, d), motivo: 'Uso em procedimento', pacienteId: ps[i].id }));
});
