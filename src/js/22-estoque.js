/* ======================= OPERAÇÃO: peças comuns (estoque, procedimentos, laboratório, esterilização) ======================= */
Object.assign(ICONS, {
  barcode: '<path d="M4 6v12M7.5 6v12M11 6v9M14 6v12M17 6v9M20 6v12"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10l2-8H6.3"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/>',
  truck: '<path d="M2.5 6h11v10h-11zM13.5 9.5h4l4 3.5v3h-8z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  trace: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.3 7.1 15.7 11M8.3 16.9l7.4-3.9"/>',
  percent: '<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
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
  parado: () => +(S().estoqueParadoDias ?? 90) || 90,
  lotes: p => (p.lotes || []).filter(l => l.qtd > 0),
  vencidos: (p, d = todayISO()) => Est.lotes(p).filter(l => l.validade && l.validade < d),
  // saldo que pode ser usado: desconta o que já venceu
  util: p => +(Stock.saldo(p) - sum(Est.vencidos(p), 'qtd')).toFixed(3),
  baixo: p => p.ativo !== false && Est.util(p) <= (+p.minimo || 0) && !(+p.minimo === 0 && Est.util(p) > 0),
  venceEm(p, dias) { const t = todayISO(), f = addDays(t, dias); return Est.lotes(p).filter(l => l.validade && l.validade >= t && l.validade <= f); },
  st(p) { const t = todayISO(); const lots = Est.lotes(p).filter(l => l.validade); if (lots.some(l => l.validade < t)) return 'vencido'; if (lots.some(l => l.validade <= addDays(t, 60))) return 'vencendo'; if (Stock.saldo(p) <= (+p.minimo || 0)) return 'baixo'; return 'ok'; },
  statusPill(p) { return { vencido: '<span class="pill err">Lote vencido</span>', vencendo: '<span class="pill warn">Vencendo</span>', baixo: '<span class="pill warn">Estoque baixo</span>', ok: '<span class="pill ok">OK</span>' }[this.st(p)]; },
  pills(p) {
    const r = [], v = Est.vencidos(p), w = Est.venceEm(p, 90).sort((a, b) => a.validade.localeCompare(b.validade))[0];
    if (v.length) r.push(`<span class="pill err">${Op.pl(sum(v, 'qtd'), 'vencido')}</span>`);
    if (Est.baixo(p)) r.push(`<span class="pill warn">${Est.util(p) <= 0 ? 'Acabou' : 'Abaixo do mínimo'}</span>`);
    if (w) r.push(`<span class="pill ${diffDays(todayISO(), w.validade) <= 30 ? 'warn' : ''}">Vence ${Op.prazo(w.validade)}</span>`);
    return r.join('') || '<span class="pill ok">Em dia</span>';
  },
  moves: id => DB.all('stockMoves').filter(x => x.produtoId === id).sort((a, b) => (b.data + b.atualizadoEm).localeCompare(a.data + a.atualizadoEm)),
  ajuste: x => !!x.inventarioId || /ajuste/i.test(x.motivo || ''),
  parados() {
    const lim = addDays(todayISO(), -Est.parado()), ult = {};
    DB.all('stockMoves').forEach(x => { if (Est.ajuste(x)) return; if (!ult[x.produtoId] || x.data > ult[x.produtoId]) ult[x.produtoId] = x.data; });
    return DB.all('products').filter(p => Stock.saldo(p) > 0 && ult[p.id] && ult[p.id] < lim);
  },
  consumoMes(id) { const ini = addDays(todayISO(), -90); const m = Est.moves(id).filter(x => x.tipo === 'saida' && x.data >= ini && !Est.ajuste(x) && !/descarte|perda/i.test(x.motivo || '')); return sum(m, 'qtd') / 3; },
  valor: p => Math.max(0, Stock.saldo(p)) * (+p.custo || 0),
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
      const ok = await UI.confirm(fal.map(i => { const v = sum(Est.vencidos(i.p, data), 'qtd'); return `<b>${esc(i.p.nome)}</b>: faltam ${numBR(i.plano.falta)} ${esc(i.p.unidade || '')} no saldo escolhido${v ? ` (há ${numBR(v)} em lote vencido, que não foi usado)` : ''}.`; }).join('<br>') + '<br><br>Se registrar, o que falta fica como saldo negativo sem lote até você lançar a entrada ou o inventário.', { ok: 'Registrar mesmo assim', title: 'Saldo insuficiente' });
      if (!ok) return null;
    }
    return extra;
  },
  codNorm: c => digits(c).replace(/^0+/, ''),
  achaCodigo(c) { const n = Est.codNorm(c); return DB.all('products').find(p => p.codigo && (p.codigo === c || (n.length > 5 && Est.codNorm(p.codigo) === n))); },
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
  // Rastreio: junta saídas do estoque, mapa facial e prontuário, sem repetir o mesmo atendimento
  rastrear(lote) {
    const k = Est.nl(lote), eh = v => String(v || '').split(/,\s*/).some(x => Est.nl(x) === k), usos = [], porRef = {};
    const add = (ref, u) => { const j = porRef[ref]; if (ref && j) { j.fontes.add(u.fonte); if (!j.produto) j.produto = u.produto; return; } const n = { ...u, fontes: new Set([u.fonte]) }; usos.push(n); if (ref) porRef[ref] = n; };
    const mv = DB.all('stockMoves').filter(x => eh(x.lote));
    mv.filter(x => x.tipo === 'saida' && x.pacienteId).forEach(x => add(x.ref ? x.ref + '|' + x.produtoId : '', { pacienteId: x.pacienteId, data: x.data, produto: DB.get('products', x.produtoId)?.nome || '', qtd: x.qtd, fonte: 'Estoque', ref: x.ref }));
    DB.all('records').forEach(r => (r.produtos || []).filter(x => eh(x.lote)).forEach(x => add(r.id + '|' + x.produtoId, { pacienteId: r.pacienteId, data: r.data, produto: x.nome || '', qtd: x.qtd, fonte: 'Prontuário', ref: r.id })));
    DB.all('facemaps').forEach(f => { const itens = [f, ...(Array.isArray(f.produtos) ? f.produtos : []), ...(Array.isArray(f.pontos) ? f.pontos : [])].filter(x => x && eh(x.lote)); if (!itens.length) return; const j = usos.find(u => u.ref === f.id); if (j) j.fontes.add('Mapa facial'); else add('fm' + f.id, { pacienteId: f.pacienteId, data: f.data, produto: itens[0].produto || itens[0].nome || f.produto || '', fonte: 'Mapa facial', ref: f.id }); });
    return { usos: usos.filter(u => u.pacienteId).sort((a, b) => b.data.localeCompare(a.data)), entradas: mv.filter(x => x.tipo === 'entrada'), outras: mv.filter(x => x.tipo === 'saida' && !x.pacienteId), saldo: DB.all('products').flatMap(p => (p.lotes || []).filter(l => eh(l.lote)).map(l => ({ p, l }))) };
  },
  todosLotes() { const m = {}; const add = (l, nome, v, d) => String(l || '').split(/,\s*/).forEach(x => { if (!x || x === 's/ lote') return; const k = Est.nl(x); m[k] = m[k] || { lote: x, nomes: new Set(), validade: '', data: '' }; if (nome) m[k].nomes.add(nome); if (v) m[k].validade = v; if (d > m[k].data) m[k].data = d; }); DB.all('stockMoves').forEach(x => add(x.lote, DB.get('products', x.produtoId)?.nome, x.validade, x.data)); DB.all('facemaps').forEach(f => { add(f.lote, f.produto, '', f.data); (Array.isArray(f.produtos) ? f.produtos : []).forEach(x => add(x.lote, x.nome || x.produto, '', f.data)); }); DB.all('records').forEach(r => (r.produtos || []).forEach(x => add(x.lote, x.nome, '', r.data))); return Object.values(m).sort((a, b) => b.data.localeCompare(a.data)); },
  irLote(l) { UI.close(); location.hash = '#/estoque/rastreio/' + encodeURIComponent(l); },

  /* ---------- lista de compras ---------- */
  compra: { qtd: {}, off: {}, extra: [] },
  sugestao: p => Math.max(1, Math.ceil((+p.ideal || Math.max(1, (+p.minimo || 0) * 2)) - Math.max(0, Est.util(p)))),
  listaCompra() { const c = Est.compra; return DB.all('products').filter(p => Est.baixo(p) || c.extra.includes(p.id)).map(p => ({ p, qtd: c.qtd[p.id] ?? Est.sugestao(p), on: !c.off[p.id], forn: p.fornecedor || 'Sem fornecedor' })); },
  gruposCompra() { const g = {}; Est.listaCompra().forEach(i => (g[i.forn] = g[i.forn] || []).push(i)); return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')); },
  txtCompra: its => `Olá! Aqui é da ${S().clinica.nome}. Gostaria de fazer este pedido:\n\n${its.map(i => `• ${numBR(i.qtd)} ${i.p.unidade || 'un.'} — ${i.p.nome}`).join('\n')}\n\nPode me passar valores, prazo de entrega e a validade dos lotes? Obrigada!`,
  whatsCompra(ix) { const [nome, its] = Est.gruposCompra()[ix]; const sel = its.filter(i => i.on && i.qtd > 0); if (!sel.length) return UI.toast('Marque ao menos um item', 'err'); Op.whats('Pedido para ' + esc(nome), Op.tel(Op.fornPorNome(nome)), Est.txtCompra(sel)); },
  whatsTudo() { const sel = Est.listaCompra().filter(i => i.on && i.qtd > 0); if (!sel.length) return UI.toast('A lista está vazia', 'err'); Op.whats('Lista de compras', '', `*Lista de compras — ${fmtDate(todayISO())}*\n` + Est.gruposCompra().map(([n, its]) => { const s = its.filter(i => i.on && i.qtd > 0); return s.length ? `\n*${n}*\n${s.map(i => `☐ ${numBR(i.qtd)} ${i.p.unidade || 'un.'} — ${i.p.nome}`).join('\n')}\n` : ''; }).join('')); },
  printCompra() { const g = Est.gruposCompra().map(([n, its]) => [n, its.filter(i => i.on && i.qtd > 0)]).filter(x => x[1].length); if (!g.length) return UI.toast('A lista está vazia', 'err'); printDoc('Lista de compras', `<p>Emitida em ${fmtDate(todayISO())}</p>` + g.map(([n, its]) => `<h2 class="op-h">${esc(n)}</h2><table><tr><th></th><th>Produto</th><th>Quantidade</th><th>Saldo atual</th><th>Último custo</th></tr>${its.map(i => `<tr><td>☐</td><td>${esc(i.p.nome)}</td><td>${numBR(i.qtd)} ${esc(i.p.unidade || '')}</td><td>${numBR(Est.util(i.p))}</td><td>${i.p.custo ? brl(i.p.custo) : '—'}</td></tr>`).join('')}</table>`).join(''), { semAssinatura: true }); },
  setCompra(id, v) { Est.compra.qtd[id] = Math.max(0, num(v)); const t = $('#opTotCompra'); if (t) t.textContent = brl(Est.totCompra()); },
  totCompra: () => sum(Est.listaCompra().filter(i => i.on).map(i => i.qtd * (+i.p.custo || 0))),

  /* ---------- inventário ---------- */
  inv: {},
  invCat: '',
  invLinhas: () => DB.all('products').filter(p => p.ativo !== false && (!Est.invCat || p.categoria === Est.invCat)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(p => ({ p, ls: (p.lotes || []).filter(l => l.qtd !== 0).length ? p.lotes.filter(l => l.qtd !== 0) : [{ lote: '', validade: '', qtd: 0 }] })),
  invSet(i) { const k = i.dataset.k; if (i.value === '') delete Est.inv[k]; else Est.inv[k] = Math.max(0, num(i.value)); const d = i.value === '' ? null : +(num(i.value) - +i.dataset.s).toFixed(3); const o = i.closest('.op-row').querySelector('.dif'); o.innerHTML = Est.invDif(d); $('#opInvN').textContent = Object.keys(Est.inv).length; },
  invDif: d => d === null ? '' : d === 0 ? '<span class="pill ok">Confere</span>' : `<span class="pill err">${d > 0 ? 'Sobra' : 'Falta'} ${numBR(Math.abs(d))}</span>`,
  async invFim() {
    const its = Object.entries(Est.inv).map(([k, v]) => { const [id, lote, validade] = JSON.parse(k); const p = DB.get('products', id); if (!p) return null; const l = (p.lotes || []).find(x => (x.lote || '') === lote && (x.validade || '') === validade); return { p, lote, validade, de: l ? l.qtd : 0, para: v }; }).filter(Boolean);
    if (!its.length) return UI.toast('Digite a contagem de ao menos um item', 'err');
    const dif = its.filter(i => i.de !== i.para);
    const f = await Op.pergunta('Finalizar inventário', `<p style="margin-top:0">${Op.pl(its.length, 'item contado', 'itens contados')}, <b>${dif.length} com diferença</b>. Efeito no valor do estoque: <b>${brl(sum(dif.map(i => (i.para - i.de) * (+i.p.custo || 0))))}</b>.</p>${dif.length ? `<div class="op-list mb">${dif.map(i => `<div class="op-row keep"><div class="m"><b>${esc(i.p.nome)}</b><small>${esc(i.lote ? 'Lote ' + i.lote : 'Sem lote')}</small></div><div class="q"><b>${numBR(i.de)} → ${numBR(i.para)}</b></div></div>`).join('')}</div><div class="form">${F.select('Motivo das diferenças *', 'motivo', ['Uso não lançado', 'Perda ou quebra', 'Descarte por vencimento', 'Erro em lançamento anterior', 'Entrada não lançada', 'Primeira contagem', 'Outro'], '', { empty: 'Escolha', col: 'c6' })}${F.input('Quem contou', 'resp', S().clinica.profissional, { col: 'c6' })}${F.textarea('Observação', 'obs', '', { rows: 2 })}</div>` : ''}`, dif.length ? 'Ajustar o estoque' : 'Concluir', 'primary', f => dif.length && !f.motivo ? 'Escolha o motivo' : '');
    if (!f) return;
    const inventarioId = uid(), data = todayISO();
    dif.forEach(i => { const p = DB.get('products', i.p.id); p.lotes = p.lotes || []; let l = p.lotes.find(x => (x.lote || '') === i.lote && (x.validade || '') === i.validade); if (!l) p.lotes.push(l = { lote: i.lote, validade: i.validade, qtd: 0 }); const d = +(i.para - l.qtd).toFixed(3); l.qtd = i.para; p.lotes = p.lotes.filter(x => x.qtd !== 0); DB.put('products', p); if (d) DB.put('stockMoves', { tipo: d > 0 ? 'entrada' : 'saida', produtoId: p.id, qtd: Math.abs(d), lote: i.lote, validade: i.validade, custo: 0, data, motivo: `Ajuste de inventário: ${f.motivo}`, obs: f.obs || '', responsavel: f.resp || '', inventarioId, pacienteId: '', ref: '' }); });
    S().ultimoInventario = data; saveS(); Est.inv = {}; UI.toast(dif.length ? 'Estoque ajustado' : 'Inventário concluído sem diferenças'); refresh();
  },
  motivoTxt: x => [x.motivo, x.fornecedor, x.obs && (x.tipo === 'entrada' && /^\d+$/.test(x.obs) ? 'NF ' + x.obs : x.obs), x.vencidoJustificativa && 'Justificativa do uso vencido: ' + x.vencidoJustificativa].filter(Boolean).join(' · '),
  linhaMov: (x, prod) => `<div class="op-row keep" style="min-height:56px"><div class="m"><b>${prod ? esc(DB.get('products', x.produtoId)?.nome || '(excluído)') : `${fmtDate(x.data)}${x.lote ? ` · lote ${esc(x.lote)}` : ''}`}</b><small>${prod ? `${fmtDate(x.data)}${x.lote ? ` · lote ${esc(x.lote)}` : ''} · ` : ''}${x.pacienteId ? `<a href="#/paciente/${x.pacienteId}" onclick="$$('#modals .overlay').forEach(o=>o.remove())">${esc(pacNome(x.pacienteId))}</a> · ` : ''}${esc(Est.motivoTxt(x))}</small></div><div class="q"><b class="${x.tipo === 'entrada' ? 'ok-t' : 'err-t'}">${x.tipo === 'entrada' ? '+' : '−'}${numBR(x.qtd)}</b></div></div>`,
};
const EST_TABS = () => [['', 'Produtos', 'box'], ['compras', 'Lista de compras', 'cart', DB.all('products').filter(Est.baixo).length], ['inventario', 'Inventário', 'clipboard'], ['rastreio', 'Rastrear lote', 'trace'], ['fornecedores', 'Fornecedores', 'truck']];

Pages.estoque = {
  title: () => 'Estoque',
  after: () => Op.aba(),
  render(tab = '', arg = '') { return `<div class="op">${Op.tabs('estoque', EST_TABS(), tab)}${(this[tab || 'produtos'] || this.produtos).call(this, arg)}</div>`; },
  produtos() {
    const all = DB.all('products'), f = state.estFiltro, par = Est.parados(), pid = new Set(par.map(p => p.id));
    const dias = +f || (f === 'vencendo' ? 60 : 0), vis = dias || 60;
    const ve = d => all.filter(p => Est.venceEm(p, d).length), bx = all.filter(Est.baixo), vc = all.filter(p => Est.vencidos(p).length);
    const ps = (dias ? ve(dias) : f === 'baixo' ? bx : f === 'vencido' ? vc : f === 'parado' ? par : all).slice().sort((a, b) => dias ? (Stock.proxValidade(a) || '').localeCompare(Stock.proxValidade(b) || '') : a.nome.localeCompare(b.nome, 'pt-BR'));
    const set = k => `state.estFiltro='${f === k ? 'todos' : k}';refresh()`;
    return `<div class="op-kpis">
      ${Op.kpi('Abaixo do mínimo', bx.length, bx.length ? 'Toque para ver e comprar' : 'Nada faltando', bx.length ? 'warn' : 'ok', set('baixo'), f === 'baixo')}
      ${Op.kpi(`Vencem em ${vis} dias`, ve(vis).length, `30 dias: ${ve(30).length} · 60: ${ve(60).length} · 90: ${ve(90).length}`, ve(vis).length ? 'warn' : 'ok', `state.estFiltro='${dias ? 'todos' : '60'}';refresh()`, !!dias)}
      ${Op.kpi('Vencidos', vc.length, vc.length ? 'Separe e registre o descarte' : 'Nenhum lote vencido', vc.length ? 'err' : 'ok', set('vencido'), f === 'vencido')}
      ${Op.kpi('Valor parado', brl(sum(par.map(Est.valor))), `${par.length} sem movimento há ${Est.parado()} dias · total em estoque ${brl(sum(all.map(Est.valor)))}`, '', set('parado'), f === 'parado')}</div>
    <div class="op-bar">${Op.find('Buscar ou ler o código do produto', 'id="opCod" onkeydown="if(event.key===\'Enter\'){event.preventDefault();App.stockCode(this.value)}"')}
      <button class="btn" onclick="App.stockScan()">${icon('barcode', 20)} Ler código</button><button class="btn" onclick="App.stockHistory()">${icon('history', 18)} Histórico</button><button class="btn" onclick="App.stockOutKit()">${icon('down', 18)} Saída por paciente</button><button class="btn primary" onclick="App.editProduct()">${icon('plus', 18)} Produto</button></div>
    ${dias ? `<div class="op-scroll">${[30, 60, 90].map(d => `<button class="${dias === d ? 'on' : ''}" onclick="state.estFiltro='${d}';refresh()">Vencem em ${d} dias (${ve(d).length})</button>`).join('')}<button onclick="state.estFiltro='todos';refresh()">Ver todos</button></div>` : ''}
    ${f === 'baixo' && bx.length ? `<div class="alert warn">${icon('cart')}<div>A lista de compras já está montada com estes itens. <a href="#/estoque/compras"><b>Abrir lista de compras</b></a></div></div>` : ''}
    ${ps.length ? `<div class="op-list">${ps.map(p => { const ven = Est.vencidos(p); return `<div class="op-row click" ${Op.q(p.nome, p.categoria, p.fornecedor, p.codigo, ...(p.lotes || []).map(l => l.lote))} onclick="App.editProduct('${p.id}')"><div class="m"><b>${esc(p.nome)}</b><small>${esc([p.categoria, p.fornecedor].filter(Boolean).join(' · '))}${pid.has(p.id) && f === 'parado' ? ` · ${brl(Est.valor(p))} parado` : ''}</small></div><div class="q"><b>${numBR(Stock.saldo(p))}</b><small>${esc(p.unidade || '')} · mín. ${numBR(p.minimo || 0)}</small></div><div class="st">${Est.pills(p)}</div><div class="ac" onclick="event.stopPropagation()">${ven.length && f === 'vencido' ? `<button class="btn sm" onclick="App.stockOut('${p.id}',{motivo:'Vencimento (descarte)'})">${icon('trash', 17)} Descartar</button>` : `<button class="btn sm icon" aria-label="Entrada" title="Entrada" onclick="App.stockIn('${p.id}')">${icon('plus', 18)}</button><button class="btn sm icon" aria-label="Saída" title="Saída" onclick="App.stockOut('${p.id}')">${icon('down', 18)}</button>`}</div></div>`; }).join('')}</div>` : `<div class="card">${empty(all.length ? 'Nenhum produto neste filtro.' : 'Cadastre seus produtos: toxinas, ácidos, anestésicos, resinas, descartáveis...', 'box')}</div>`}`;
  },
  compras() {
    const g = Est.gruposCompra(), ids = new Set(Est.listaCompra().map(i => i.p.id));
    const resto = DB.all('products').filter(p => !ids.has(p.id)).sort((a, b) => a.nome.localeCompare(b.nome));
    return `<div class="op-bar"><div class="grow muted small" style="flex:1 1 260px">Entra aqui tudo que chegou ao estoque mínimo. A quantidade sugerida completa o estoque ideal (ou o dobro do mínimo) e pode ser alterada.</div><button class="btn" onclick="Est.printCompra()">${icon('print', 18)} Imprimir</button><button class="btn wa" onclick="Est.whatsTudo()">${icon('wa', 18)} Enviar lista</button></div>
    ${g.map(([n, its], ix) => `<div class="op-list mb"><div class="op-grp"><span>${esc(n)}</span><span class="grow"></span><button class="btn sm" onclick="Est.whatsCompra(${ix})">${icon('wa', 17)} Pedir pelo WhatsApp</button></div>${its.map(i => `<div class="op-row keep"><input type="checkbox" aria-label="Incluir ${esc(i.p.nome)}" ${i.on ? 'checked' : ''} onchange="Est.compra.off['${i.p.id}']=!this.checked;refresh()"><div class="m"><b>${esc(i.p.nome)}</b><small>Tem ${numBR(Est.util(i.p))} · mínimo ${numBR(i.p.minimo || 0)}${i.p.custo ? ` · ${brl(i.p.custo)} cada` : ''}</small></div><input class="op-n" type="number" inputmode="decimal" min="0" step="any" aria-label="Quantidade" value="${i.qtd}" oninput="Est.setCompra('${i.p.id}',this.value)"></div>`).join('')}</div>`).join('') || `<div class="card mb">${empty('Nada a comprar: todos os produtos estão acima do mínimo.', 'check')}</div>`}
    ${resto.length ? `<div class="mb"><select aria-label="Acrescentar produto" onchange="if(this.value){Est.compra.extra.push(this.value);refresh()}"><option value="">+ Acrescentar outro produto à lista</option>${resto.map(p => `<option value="${p.id}">${esc(p.nome)}</option>`).join('')}</select></div>` : ''}
    ${g.length ? `<div class="total-box"><span>Estimativa pelo último custo</span><span id="opTotCompra">${brl(Est.totCompra())}</span></div>` : ''}`;
  },
  inventario() {
    const ls = Est.invLinhas(), n = Object.keys(Est.inv).length;
    return `<div class="op-bar">${Op.find('Buscar produto')}<select style="flex:0 1 230px" aria-label="Categoria" onchange="Est.invCat=this.value;refresh()"><option value="">Todas as categorias</option>${[...new Set(DB.all('products').map(p => p.categoria))].filter(Boolean).sort().map(c => `<option ${c === Est.invCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><button class="btn primary" onclick="Est.invFim()">${icon('check', 18)} <span>Finalizar (<span id="opInvN">${n}</span>)</span></button></div>
    <p class="muted small" style="margin-top:0">Conte o que há na prateleira e digite. O que ficar em branco não muda. ${S().ultimoInventario ? `Último inventário: ${fmtDate(S().ultimoInventario)}.` : ''}</p>
    ${ls.length ? `<div class="op-list">${ls.flatMap(({ p, ls }) => ls.map(l => { const k = JSON.stringify([p.id, l.lote || '', l.validade || '']), v = Est.inv[k]; return `<div class="op-row keep" ${Op.q(p.nome, l.lote, p.codigo)}><div class="m"><b>${esc(p.nome)}</b><small>${esc(l.lote ? 'Lote ' + l.lote : 'Sem lote')}${l.validade ? ` · val. ${fmtDate(l.validade)}` : ''} · no sistema: ${numBR(l.qtd)} ${esc(p.unidade || '')}</small><span class="dif">${Est.invDif(v === undefined ? null : +(v - l.qtd).toFixed(3))}</span></div><input class="op-n" type="number" inputmode="decimal" min="0" step="any" placeholder="Contei" aria-label="Contagem de ${esc(p.nome)}" data-k="${esc(k)}" data-s="${l.qtd}" value="${v ?? ''}" oninput="Est.invSet(this)"></div>`; })).join('')}</div>` : `<div class="card">${empty('Cadastre produtos para fazer o inventário.', 'box')}</div>`}`;
  },
  rastreio(arg) {
    let lote = ''; try { lote = decodeURIComponent(arg || ''); } catch { lote = arg; }
    const busca = `<div class="op-bar"><div class="op-find">${icon('trace', 18)}<input type="search" id="opLote" placeholder="Digite o número do lote" value="${esc(lote)}" autocomplete="off" oninput="if($('[data-q]'))Op.filtra(this)" onkeydown="if(event.key==='Enter'&&this.value.trim())Est.irLote(this.value.trim())"></div><button class="btn primary" onclick="const v=$('#opLote').value.trim();if(v)Est.irLote(v)">Rastrear</button></div>`;
    if (!lote) { const ls = Est.todosLotes(); return busca + `<p class="muted small" style="margin-top:0">Escolha um lote para ver quais pacientes o receberam. A busca cruza as saídas do estoque, o mapa facial e o prontuário.</p>` + (ls.length ? `<div class="op-list">${ls.slice(0, 80).map(l => `<div class="op-row keep click" ${Op.q(l.lote, ...l.nomes)} onclick="Est.irLote(${js(l.lote)})"><div class="m"><b>${esc(l.lote)}</b><small>${esc([...l.nomes].join(' · '))}${l.validade ? ` · val. ${fmtDate(l.validade)}` : ''}</small></div>${icon('right', 18)}</div>`).join('')}</div>` : `<div class="card">${empty('Nenhum lote registrado ainda.', 'trace')}</div>`); }
    const r = Est.rastrear(lote), pacs = new Set(r.usos.map(u => u.pacienteId));
    const val = r.saldo.find(x => x.l.validade)?.l.validade || r.entradas.find(x => x.validade)?.validade;
    const nomes = [...new Set([...r.entradas.map(x => DB.get('products', x.produtoId)?.nome), ...r.saldo.map(x => x.p.nome), ...r.usos.map(u => u.produto)].filter(Boolean))];
    return busca + `<div class="card mb"><h3><span class="grow">Lote ${esc(lote)}</span>${r.usos.length ? `<button class="btn" onclick="Est.printLote(${js(lote)})">${icon('print', 18)} Imprimir</button>` : ''}</h3><div class="muted mb">${esc(nomes.join(' · ') || 'Produto não identificado')}</div><div class="op-facts" style="margin:0"><div><small>Pacientes</small><b>${pacs.size}</b></div><div><small>Validade</small><b>${fmtDate(val) || '—'}</b></div><div><small>Entrou</small><b>${numBR(sum(r.entradas, 'qtd'))}</b></div><div><small>Ainda no estoque</small><b>${numBR(sum(r.saldo.map(x => x.l.qtd)))}</b></div></div>${r.entradas.length ? `<p class="small muted" style="margin-bottom:0">${r.entradas.map(x => `Entrada em ${fmtDate(x.data)}: ${esc(Est.motivoTxt(x)) || 'sem nota informada'}`).join('<br>')}</p>` : ''}</div>
    ${r.usos.length ? `<div class="op-list mb"><div class="op-grp">Pacientes que receberam este lote</div>${r.usos.map(u => { const p = pac(u.pacienteId); return `<div class="op-row"><div class="m"><b><a href="#/paciente/${u.pacienteId}">${esc(p?.nome || 'Paciente excluído')}</a></b><small>${fmtDate(u.data)} · ${esc(u.produto)}${u.qtd ? ` · ${numBR(u.qtd)}` : ''}</small></div><div class="st">${[...u.fontes].map(f => `<span class="pill">${f}</span>`).join('')}</div><div class="ac">${p?.celular ? `<button class="btn sm" onclick="Est.avisaLote('${u.pacienteId}','${u.data}')">${icon('wa', 18)} Contato</button>` : ''}</div></div>`; }).join('')}</div>` : `<div class="card mb">${empty('Nenhum paciente encontrado com este lote.', 'users')}</div>`}
    ${r.outras.length ? `<div class="op-list"><div class="op-grp">Outras saídas deste lote, sem paciente</div>${r.outras.map(x => Est.linhaMov(x, true)).join('')}</div>` : ''}`;
  },
  fornecedores() {
    const ss = DB.all('suppliers').slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const soltos = [...new Set(DB.all('products').map(p => p.fornecedor).filter(n => n && !Op.fornPorNome(n)))];
    return `<div class="op-bar">${Op.find('Buscar fornecedor')}<button class="btn primary" onclick="App.editSupplier()">${icon('plus', 18)} Fornecedor</button></div>
    ${soltos.length ? `<div class="alert info">${icon('truck')}<div>Citados nos produtos, mas sem cadastro de contato: ${soltos.map(n => `<a href="javascript:void 0" onclick="App.editSupplier(null,{nome:${js(n)}})"><b>${esc(n)}</b></a>`).join(', ')}. Toque no nome para cadastrar o WhatsApp.</div></div>` : ''}
    ${ss.length ? `<div class="op-list">${ss.map(s => { const mv = DB.all('stockMoves').filter(x => x.tipo === 'entrada' && norm(x.fornecedor) === norm(s.nome)), np = DB.all('products').filter(p => norm(p.fornecedor) === norm(s.nome)).length, lab = s.tipo === 'Laboratório', nl = DB.all('labs').filter(l => l.laboratorioId === s.id).length; return `<div class="op-row click ${s.ativo === false ? 'off' : ''}" ${Op.q(s.nome, s.contato, s.tipo)} onclick="App.editSupplier('${s.id}')"><div class="m"><b>${esc(s.nome)}</b><small>${esc([s.contato, Op.tel(s)].filter(Boolean).join(' · ') || 'Sem contato')}</small></div><div class="q"><b>${lab ? nl : np}</b><small>${lab ? (nl === 1 ? 'trabalho' : 'trabalhos') : np === 1 ? 'produto' : 'produtos'}</small></div><div class="st"><span class="pill ${lab ? 'ac' : 'p'}">${esc(s.tipo || 'Materiais')}</span>${mv.length ? `<span class="tiny muted">Última compra ${fmtDate(mv.map(x => x.data).sort().pop())}</span>` : ''}</div><div class="ac" onclick="event.stopPropagation()">${Op.tel(s) ? `<button class="btn sm icon" aria-label="WhatsApp" onclick="openWA(${js(Op.tel(s))},'')">${icon('wa', 18)}</button>` : ''}</div></div>`; }).join('')}</div>` : `<div class="card">${empty('Cadastre distribuidores e laboratórios para pedir pelo WhatsApp com um toque.', 'truck')}</div>`}`;
  },
};
Est.printLote = lote => { const r = Est.rastrear(lote); printDoc('Rastreio de lote', `<p><b>Lote:</b> ${esc(lote)}<br><b>Emitido em:</b> ${fmtDate(todayISO())}${r.entradas.map(x => `<br><b>Entrada:</b> ${fmtDate(x.data)} · ${esc(DB.get('products', x.produtoId)?.nome || '')} · ${numBR(x.qtd)} · val. ${fmtDate(x.validade) || '—'} · ${esc(Est.motivoTxt(x))}`).join('')}</p><table><tr><th>Data</th><th>Paciente</th><th>Telefone</th><th>Produto</th><th>Qtd.</th><th>Registro</th></tr>${r.usos.map(u => `<tr><td>${fmtDate(u.data)}</td><td>${esc(pacNome(u.pacienteId))}</td><td>${esc(pac(u.pacienteId)?.celular || '')}</td><td>${esc(u.produto)}</td><td>${u.qtd ? numBR(u.qtd) : '—'}</td><td>${[...u.fontes].join(', ')}</td></tr>`).join('')}</table>`, { pacienteNome: null }); };
Est.avisaLote = (pid, data) => { const p = pac(pid); Op.whats('Contato com ' + esc(p.nome), p.celular, `Olá, ${p.nome.split(' ')[0]}! Aqui é da ${S().clinica.nome}. Gostaria de falar com você sobre o seu atendimento do dia ${fmtDate(data)}. Qual o melhor horário para conversarmos?`); };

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
  const moves = id ? Est.moves(id) : [], cm = id ? Est.consumoMes(id) : 0, t = todayISO(), ls = (p.lotes || []).filter(l => l.qtd !== 0).sort((a, b) => (a.validade || '9999').localeCompare(b.validade || '9999'));
  const cad = `<div class="form">${F.input('Nome do produto *', 'nome', p.nome, { col: 'c8', ph: 'Ex.: Toxina botulínica 100U' })}${F.select('Categoria', 'categoria', CAT_PROD, p.categoria, { col: 'c4' })}
      ${F.select('Unidade', 'unidade', UNIDADES, p.unidade, { col: 'c4' })}${F.input('Estoque mínimo', 'minimo', p.minimo, { type: 'number', col: 'c4', attrs: 'step="0.01" min="0" inputmode="decimal"' })}${F.input('Estoque ideal', 'ideal', p.ideal ?? '', { type: 'number', col: 'c4', ph: 'Dobro do mínimo', attrs: 'step="0.01" min="0" inputmode="decimal"' })}
      ${F.money('Custo unitário (R$)', 'custo', p.custo ?? '', { col: 'c4' })}${F.input('Fornecedor', 'fornecedor', p.fornecedor, { col: 'c4', attrs: 'list="dlForn"' })}${F.input('Código de barras', 'codigo', p.codigo, { col: 'c4', ph: 'Digite ou use o leitor', attrs: 'inputmode="numeric" onkeydown="if(event.key===\'Enter\')event.preventDefault()"' })}
      ${F.input('Registro ANVISA / referência', 'anvisa', p.anvisa, { col: 'c6' })}${F.input('Onde fica guardado', 'local', p.local, { col: 'c6', ph: 'Ex.: armário 2, geladeira' })}${F.textarea('Observações', 'obs', p.obs, { rows: 2 })}${Op.dlForn()}</div>`;
  const m = UI.modal({ title: id ? esc(p.nome) : 'Novo produto', size: 'lg',
    body: `<div class="op">${id ? `<div class="seg mb" id="opSeg">${[['l', 'Lotes'], ['h', 'Histórico'], ['c', 'Cadastro']].map(([k, l], i) => `<button type="button" class="${i ? '' : 'on'}" data-s="${k}">${l}</button>`).join('')}</div>
      <div data-p="l"><div class="op-facts"><div><small>Pode usar</small><b>${numBR(Est.util(p))} ${esc(p.unidade || '')}</b></div><div><small>Mínimo</small><b>${numBR(p.minimo || 0)}</b></div><div><small>Uso por mês (90 dias)</small><b>${cm ? numBR(cm) : '—'}</b></div><div><small>Dura cerca de</small><b>${cm && Est.util(p) > 0 ? Math.round(Est.util(p) / cm * 30) + ' dias' : '—'}</b></div></div>
        ${ls.length ? `<div class="op-list">${ls.map(l => `<div class="op-row keep"><div class="m"><b>${l.lote ? 'Lote ' + esc(l.lote) : 'Sem lote'}</b><small>${l.validade ? `Validade ${fmtDate(l.validade)} (${Op.prazo(l.validade)})` : 'Sem validade informada'}</small>${l.validade && l.validade < t ? '<span class="pill err">Vencido</span>' : ''}</div><div class="q"><b>${numBR(l.qtd)}</b></div>${l.lote ? `<div class="ac"><button type="button" class="btn sm icon" title="Rastrear lote" aria-label="Rastrear lote" onclick="Est.irLote(${js(l.lote)})">${icon('trace', 18)}</button></div>` : ''}</div>`).join('')}</div>` : '<div class="op-box muted">Sem saldo. Registre uma entrada.</div>'}</div>
      <div data-p="h" class="hide">${moves.length ? `<div class="op-list">${moves.slice(0, 150).map(x => Est.linhaMov(x)).join('')}</div>${moves.length > 150 ? `<p class="muted small">Mostrando as 150 mais recentes de ${moves.length}.</p>` : ''}` : '<div class="op-box muted">Nenhuma movimentação.</div>'}</div>
      <div data-p="c" class="hide">${cad}</div>` : cad}</div>`,
    left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm(moves.some(x => x.pacienteId) ? 'Este produto já foi usado em pacientes. Excluir apaga também o <b>rastreio dos lotes</b>. Excluir mesmo assim?' : 'Excluir produto e histórico?', { danger: true, ok: 'Excluir' })) { DB.del('products', id); DB.all('stockMoves').filter(x => x.produtoId === id).forEach(x => DB.del('stockMoves', x.id)); refresh(); } else return false; } }] : [],
    actions: [...(id ? [{ label: 'Entrada', icon: 'plus', onClick: () => App.stockIn(id) }, { label: 'Saída', icon: 'down', onClick: () => App.stockOut(id) }] : []), { label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); if (!f.nome) { UI.toast('Informe o nome', 'err'); return false; } if (f.codigo) { f.codigo = Est.lerGS1(f.codigo).codigo || f.codigo; const d = Est.achaCodigo(f.codigo); if (d && d.id !== id) { UI.toast('Este código já é de: ' + d.nome, 'err'); return false; } } const s = DB.put('products', { ...p, ...f, lotes: id ? DB.get('products', id).lotes : [] }); Prc.custoMudou(s.id); UI.toast('Produto salvo'); refresh(); if (!id) App.stockIn(s.id, pre._gs1 || {}); } }] });
  $$('#opSeg button', m).forEach(b => b.onclick = () => { $$('#opSeg button', m).forEach(x => x.classList.toggle('on', x === b)); $$('[data-p]', m).forEach(x => x.classList.toggle('hide', x.dataset.p !== b.dataset.s)); });
};

App.stockIn = (id, pre = {}) => {
  const p = id ? DB.get('products', id) : null; const t = todayISO();
  const m = UI.modal({ title: p ? 'Entrada — ' + esc(p.nome) : 'Entrada de produto', body: `<div class="form op">${p ? '' : F.select('Produto *', '_prod', DB.all('products').sort((a, b) => a.nome.localeCompare(b.nome)).map(x => [x.id, x.nome]), '', { empty: 'Escolha o produto' })}
    ${F.input('Quantidade *', 'qtd', pre.qtd ?? '', { type: 'number', col: 'c4', attrs: 'step="0.01" min="0" inputmode="decimal"' })}${F.input('Lote', 'lote', pre.lote || '', { col: 'c4', attrs: 'autocapitalize="characters"' })}${F.input('Validade', 'validade', pre.validade || '', { type: 'date', col: 'c4' })}
    ${F.money('Custo unitário (R$)', 'custo', p?.custo ?? '', { col: 'c4' })}${F.input('Fornecedor', 'fornecedor', pre.fornecedor ?? p?.fornecedor ?? '', { col: 'c4', attrs: 'list="dlForn"' })}${F.input('Nota fiscal', 'obs', pre.obs || '', { col: 'c4' })}${F.input('Data da entrada', 'data', pre.data || t, { type: 'date', col: 'c4' })}${Op.dlForn()}
    <div>${F.check('Lançar como despesa no financeiro', '_desp', !!pre._desp, { attrs: 'onchange="$(\'#opDesp\').classList.toggle(\'hide\',!this.checked)"' })}<div id="opDesp" class="form ${pre._desp ? '' : 'hide'}">${F.input('Vencimento do pagamento', '_venc', pre._venc || t, { type: 'date', col: 'c6' })}<div class="c6" style="align-self:end">${F.check('Já está pago', '_pago', pre._pago ?? true)}</div></div></div></div>`,
    actions: [{ label: 'Salvar e lançar outro da nota', onClick: m => salvar(m, true) }, { label: 'Registrar entrada', cls: 'primary', onClick: m => salvar(m, false) }] });
  async function salvar(m, outro) {
    const f = F.read(m), pid = id || f._prod, pr = DB.get('products', pid);
    if (!pr) { UI.toast('Escolha o produto', 'err'); return false; } if (!(f.qtd > 0)) { UI.toast('Informe a quantidade', 'err'); return false; } if (f._desp && !(f.custo > 0)) { UI.toast('Informe o custo para lançar a despesa', 'err'); return false; }
    if (f.validade && f.validade < f.data && !await UI.confirm(`A validade <b>${fmtDate(f.validade)}</b> já passou na data da entrada. Registrar este lote vencido?`, { danger: true, ok: 'Registrar', title: 'Validade vencida' })) return false;
    if (f.obs && Est.moves(pid).some(x => x.tipo === 'entrada' && x.obs === f.obs && x.lote === f.lote && norm(x.fornecedor) === norm(f.fornecedor)) && !await UI.confirm('Já existe uma entrada deste produto com a mesma nota e o mesmo lote. Registrar de novo?', { ok: 'Registrar de novo', title: 'Entrada repetida?' })) return false;
    const { _desp, _venc, _pago, _prod, ...e } = f; Stock.entrada(pid, { ...e, custo: +e.custo || 0 });
    const novo = DB.get('products', pid); if (f.fornecedor && !novo.fornecedor) DB.put('products', { ...novo, fornecedor: f.fornecedor }); Prc.custoMudou(pid);
    if (_desp) { // itens da mesma nota somam numa única despesa
      const valor = +(f.qtd * f.custo).toFixed(2), notaRef = f.obs ? norm(f.fornecedor) + '|' + f.obs : '', ja = notaRef && DB.all('transactions').find(x => x.notaRef === notaRef && x.vencimento === _venc && !!x.pagoEm === !!_pago);
      if (ja) DB.put('transactions', { ...ja, valor: +(ja.valor + valor).toFixed(2), descricao: `Compra NF ${f.obs}${f.fornecedor ? ' — ' + f.fornecedor : ''}`, obs: `${ja.obs || ''}\n${numBR(f.qtd)} × ${pr.nome}`.trim() });
      else DB.put('transactions', { tipo: 'despesa', descricao: `Compra: ${pr.nome} (${numBR(f.qtd)} ${pr.unidade})`, categoria: 'Materiais e insumos', valor, vencimento: _venc || f.data, pagoEm: _pago ? (_venc && _venc < t ? _venc : f.data) : null, forma: 'Pix', notaRef, obs: `${numBR(f.qtd)} × ${pr.nome}` });
    }
    UI.toast('Entrada registrada'); refresh(); if (outro) App.stockIn(null, { fornecedor: f.fornecedor, obs: f.obs, data: f.data, _desp, _venc, _pago });
  }
  return m;
};
const EST_MOTIVOS = ['Uso em procedimento', 'Venda ao paciente', 'Perda / quebra', 'Vencimento (descarte)', 'Ajuste de inventário', 'Outro'];
App.stockOut = (id, pre = {}) => {
  const p = DB.get('products', id), t = todayISO(), lots = Est.lotes(p).sort((a, b) => (a.validade || '9999').localeCompare(b.validade || '9999'));
  const descarte = pre.motivo === 'Vencimento (descarte)', ini = descarte ? Est.vencidos(p)[0] : null, auto = Est.alocar(p, 1, '').al[0];
  UI.modal({ title: 'Saída — ' + esc(p.nome), body: `<div class="form op">${F.input('Quantidade *', 'qtd', ini ? ini.qtd : 1, { type: 'number', col: 'c4', attrs: 'step="0.01" min="0" inputmode="decimal"' })}${F.select('Motivo', 'motivo', EST_MOTIVOS, pre.motivo || EST_MOTIVOS[0], { col: 'c4' })}${F.input('Data', 'data', t, { type: 'date', col: 'c4' })}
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
  const lin = (pid = '', qtd = 1) => `<div class="op-line l3" data-l><select aria-label="Material"><option value="">Escolha o material</option>${prodOptions().map(([v, l]) => `<option value="${v}" ${v === pid ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><input type="number" step="0.01" min="0" inputmode="decimal" aria-label="Quantidade" value="${qtd}"><button type="button" class="btn icon ghost" aria-label="Remover" onclick="this.parentNode.remove()">${icon('x', 18)}</button></div>`;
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
  UI.modal({ title: 'Histórico do estoque', size: 'lg', body: mv.length ? `<div class="op-list">${mv.slice(0, 300).map(x => Est.linhaMov(x, true)).join('')}</div>` : empty('Sem movimentações.', 'box'), left: mv.length ? [{ label: 'Baixar planilha', icon: 'download', cls: 'ghost', onClick: () => { downloadFile(`estoque-${todayISO()}.csv`, toCSV([['Data', 'Produto', 'Tipo', 'Lote', 'Validade', 'Quantidade', 'Paciente', 'Detalhe'], ...mv.map(x => [fmtDate(x.data), DB.get('products', x.produtoId)?.nome || '', x.tipo === 'entrada' ? 'Entrada' : 'Saída', x.lote, fmtDate(x.validade), numBR(x.qtd), x.pacienteId ? pacNome(x.pacienteId) : '', Est.motivoTxt(x)])]), 'text/csv'); return false; } }] : [] });
};
// Código lido (câmera, leitor USB/Bluetooth ou digitado)
App.stockCode = raw => {
  raw = String(raw || '').trim(); if (!raw) return; const g = Est.lerGS1(raw), p = Est.achaCodigo(g.codigo || raw), i = $('#opCod'); if (i) { i.value = ''; Op.filtra(i); }
  if (!p) { if (!/^\d{6,}$/.test(g.codigo || '')) { if (i) { i.value = raw; Op.filtra(i); } return; }
    const ps = DB.all('products').filter(x => !x.codigo).sort((a, b) => a.nome.localeCompare(b.nome));
    return UI.modal({ title: 'Código ainda não cadastrado', body: `<div class="form op"><p style="margin:0">Código <b>${esc(g.codigo)}</b>${g.lote ? ` · lote ${esc(g.lote)}` : ''}${g.validade ? ` · val. ${fmtDate(g.validade)}` : ''}</p>${ps.length ? F.select('É de um produto que já existe?', 'prod', ps.map(x => [x.id, x.nome]), '', { empty: 'Escolha para vincular o código' }) : ''}</div>`, actions: [{ label: 'Cadastrar produto novo', onClick: () => App.editProduct(null, { codigo: g.codigo, _gs1: { lote: g.lote, validade: g.validade } }) }, { label: 'Vincular', cls: 'primary', onClick: m => { const id = $('[name=prod]', m)?.value; if (!id) { UI.toast('Escolha o produto', 'err'); return false; } DB.put('products', { ...DB.get('products', id), codigo: g.codigo }); UI.toast('Código vinculado'); refresh(); App.stockIn(id, g); } }] }); }
  UI.modal({ title: esc(p.nome), size: 'sm', body: `<div class="op"><p style="margin-top:0">Pode usar: <b>${numBR(Est.util(p))} ${esc(p.unidade || '')}</b>${g.lote ? `<br>Lote lido: <b>${esc(g.lote)}</b>` : ''}${g.validade ? ` · val. ${fmtDate(g.validade)}` : ''}</p>${g.validade && g.validade < todayISO() ? `<div class="alert err">${icon('alert')}<div><b>Embalagem vencida.</b> Separe para descarte.</div></div>` : ''}<div class="qa"><button id="opE">${icon('plus', 28)}Entrada</button><button id="opS">${icon('down', 28)}Saída</button></div></div>`, onOpen: m => { $('#opE', m).onclick = () => { UI.close(m); App.stockIn(p.id, g); }; $('#opS', m).onclick = () => { UI.close(m); App.stockOut(p.id); }; } });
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
    const mv = DB.all('stockMoves').filter(x => x.pacienteId === p.id && x.tipo === 'saida').sort((a, b) => b.data.localeCompare(a.data)), es = Ester.doPaciente(p.id), lb = DB.all('labs').filter(l => l.pacienteId === p.id).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
    return `<div class="op"><div class="op-bar"><div class="muted small" style="flex:1 1 240px">Tudo que foi usado neste paciente: lotes, pacotes esterilizados e próteses.</div><button class="btn" onclick="App.stockOutKit('${p.id}')">${icon('down', 18)} Material</button><button class="btn" onclick="App.esterUsar('','','${p.id}')">${icon('autoclave', 18)} Pacote estéril</button><button class="btn" onclick="App.editLab(null,{pacienteId:'${p.id}'})">${icon('tooth', 18)} Prótese</button></div>
    ${[['Próteses', lb.map(l => `<div class="op-row keep click" onclick="App.editLab('${l.id}')"><div class="m"><b>${esc(l.tipo)}${l.dentes ? ` · ${esc(l.dentes)}` : ''}</b><small>${esc([l.laboratorio, l.cor && 'cor ' + l.cor, l.material].filter(Boolean).join(' · '))}</small></div>${Lab.pill(l)}</div>`)], ['Materiais e lotes', mv.map(x => Est.linhaMov(x, true))], ['Pacotes esterilizados', es.map(({ c, u }) => `<div class="op-row keep click" onclick="App.editCiclo('${c.id}')"><div class="op-num ${Ester.cor(c)}">${c.numero}</div><div class="m"><b>${esc(u.item)}${u.qtd > 1 ? ` (${u.qtd})` : ''}</b><small>Usado em ${fmtDate(u.data)} · ciclo de ${fmtDate(c.data)} · ${esc(c.equipamento || '')}</small></div>${Ester.pill(c)}</div>`)]].map(([t, l]) => `<div class="op-list mb"><div class="op-grp">${t}</div>${l.join('') || '<div class="op-row muted small">Nada registrado.</div>'}</div>`).join('')}</div>`;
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
