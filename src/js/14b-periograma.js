/* ---------- Periograma ----------
   Coleção perio: { pacienteId, data, obs, aus: [dentes fora do exame], d: { 16: { ps:[6], mg:[6], sg:[6], pl:[6], mob, fur:{V,M,D,L} } } }
   Ordem dos sítios: 0 DV, 1 V, 2 MV, 3 DL, 4 L, 5 ML. Margem: + recessão, – margem coronal à junção cemento-esmalte. NIC = PS + margem. */
const Perio = {
  SIT: ['DV', 'V', 'MV', 'DP', 'P', 'MP'], MM: 3.4, JCE: 50,
  sitio(n, i) { const s = this.SIT[i]; return Odo.isUp(n) ? s : s.replace('P', 'L'); },
  sitioNome(n, i) { return ['disto-vestibular', 'vestibular', 'mésio-vestibular', 'disto-palatino', 'palatino', 'mésio-palatino'][i].replace('palatino', Odo.isUp(n) ? 'palatino' : 'lingual'); },
  exames: pid => DB.all('perio').filter(x => x.pacienteId === pid).sort((a, b) => b.data.localeCompare(a.data) || (b.criadoEm || '').localeCompare(a.criadoEm || '')),
  ex: () => DB.get('perio', state.peId),

  /* ---- tranca, correção e anulação (regras em Tranca, 16-prontuario) ---- */
  corrigindo: ex => !!(ex && !ex.anulado && state.peCorr?.id === ex.id),
  aberto(ex) { return !!ex && !ex.anulado && (!Tranca.sim(ex) || this.corrigindo(ex)); },
  // antes de cada toque que muda o exame
  pode(ex) { if (this.aberto(ex)) return true; if (ex) { UI.toast(ex.anulado ? 'Este exame foi anulado' : 'Este exame está trancado. Para mudar, toque em “Corrigir registro”.', 'err'); if ($('#pePad')) refresh(); } return false; },
  difere(a, b) {
    const out = [], N = { ps: 'sondagem', mg: 'margem', sg: 'sangramento', pl: 'placa' }, val = (k, v) => k === 'sg' || k === 'pl' ? (v ? 'sim' : 'não') : this.tem(v) ? (v < 0 ? '−' + -v : String(v)) : 'vazio';
    const aa = new Set(a.aus || []), ab = new Set(b.aus || []);
    [...new Set([...Object.keys(a.d || {}), ...Object.keys(b.d || {}), ...aa, ...ab].map(Number))].sort((x, y) => x - y).forEach(n => {
      const x = a.d?.[n] || {}, y = b.d?.[n] || {}, de = [], para = [], poe = (r, v, w) => { if (v !== w) { de.push(`${r} ${v}`); para.push(`${r} ${w}`); } };
      Object.keys(N).forEach(k => { for (let i = 0; i < 6; i++) poe(`${N[k]} ${this.sitio(n, i)}`, val(k, x[k]?.[i]), val(k, y[k]?.[i])); });
      poe('mobilidade', String(x.mob || 0), String(y.mob || 0)); this.furcas(n).forEach(f => poe('furca ' + f, String(x.fur?.[f] || 0), String(y.fur?.[f] || 0)));
      if (aa.has(n) !== ab.has(n)) { de.push(aa.has(n) ? 'fora do exame' : 'no exame'); para.push(ab.has(n) ? 'fora do exame' : 'no exame'); }
      if (de.length) out.push({ campo: 'Dente ' + n, de: de.join(', '), para: para.join(', ') });
    });
    if ((a.obs || '') !== (b.obs || '')) out.push({ campo: 'Observações', de: a.obs || '', para: b.obs || '' }); return out;
  },
  async corrigir() {
    const ex = this.ex(); if (!ex || ex.anulado) return; const motivo = await Tranca.motivo(); if (!motivo) return;
    state.peCorr = { id: ex.id, h: 'h' + uid(), motivo, antes: clone({ d: ex.d || {}, aus: ex.aus || [], obs: ex.obs || '' }) }; state.peAberto = true; refresh(); this.rola();
  },
  // a correção é gravada a cada toque: a anotação no histórico acompanha
  anota(ex) {
    const c = state.peCorr; if (!this.corrigindo(ex)) return; const campos = this.difere(c.antes, ex), l = ex.historico = clone(ex.historico || []), i = l.findIndex(h => h.id === c.h);
    if (!campos.length) { if (i >= 0) l.splice(i, 1); return; }
    if (i >= 0) l[i].campos = campos; else Pront.log(ex, 'Registro corrigido', campos, { id: c.h, motivo: c.motivo, antes: c.antes }); Tranca.marca(ex);
  },
  terminar() { const c = state.peCorr, ex = this.ex(); state.peCorr = null; state.peAberto = false; UI.toast((ex?.historico || []).some(h => h.id === c?.h) ? 'Correção guardada no histórico' : 'Nada mudou no exame'); refresh(); },
  async concluir() { const ex = this.ex(); if (!this.pode(ex) || !(await UI.confirm('O exame abre só para leitura depois disso. Para mudar algo, será preciso informar o motivo.', { title: 'Concluir e trancar o exame?', ok: 'Concluir e trancar' }))) return; const n = clone(this.ex()); Tranca.marca(n); Pront.log(n, 'Concluído e trancado'); DB.put('perio', n); state.peAberto = false; refresh(); UI.toast('Exame trancado'); },
  salvaObs(v) { const ex = this.ex(); if (!this.pode(ex)) return refresh(); ex.obs = v.trim(); this.anota(ex); DB.put('perio', ex); UI.toast('Salvo'); },
  verAntes(i) { const ex = this.ex(), h = ex?.historico?.[i]; if (h?.antes) UI.modal({ title: 'Como era antes da correção', size: 'xl', body: `<p class="small muted mt0">Versão válida até ${Pront.fmtHora(h.em)}, quando foi corrigida por ${esc(h.autor)}.</p>${(() => { const f = (s, l) => `<div class="od-scroll mt">${this.arco(s, { ...ex, ...h.antes }, null, false, l)}</div>`; return matchMedia('(max-width:640px)').matches ? [true, false].map(s => `<div class="sec-t mt">Arcada ${s ? 'superior' : 'inferior'}</div>${['d1', 'd2', 'e1', 'e2'].map(l => f(s, l)).join('')}`).join('') : (this.estreito.matches ? ['d', 'e'] : ['']).map(l => f(true, l) + f(false, l)).join(''); })()}${h.antes.obs ? `<p><b>Observações:</b> ${esc(h.antes.obs)}</p>` : ''}`, actions: [{ label: 'Fechar' }] }); },

  /* ---- em tela estreita, um lado da boca por vez, sem rolar para o lado ---- */
  estreito: matchMedia('(max-width:1099px)'),
  lado() { return this.estreito.matches ? state.peLado || 'd' : ''; },
  segue() { state.peLado = Odo.isRight(state.peN) ? 'd' : 'e'; },
  ladoHTML() { const l = this.lado(); return l ? `<div class="seg pe-lado" role="group" aria-label="Lado da boca">${[['d', 'Lado direito'], ['e', 'Lado esquerdo']].map(([k, t]) => `<button type="button" class="${l === k ? 'on' : ''}" onclick="state.peLado='${k}';Perio.redraw(false)">${t}</button>`).join('')}</div>` : ''; },
  // da esquerda para a direita na tela
  ordX: (n, base) => (Odo.isRight(n) ? [0, 1, 2] : [2, 1, 0]).map(i => i + base),
  furcas(n) { const u = n % 10; return u >= 6 ? (Odo.isUp(n) ? ['V', 'M', 'D'] : ['V', 'L']) : u === 4 && Odo.isUp(n) ? ['M', 'D'] : []; },
  tem: v => v !== null && v !== undefined && v !== '',
  sequencia(ex) {
    const T = Odo.teeth(false), aus = new Set(ex.aus || []), ok = r => r.filter(n => !aus.has(n)), v = n => this.ordX(n, 0).map(i => [n, i]), l = n => this.ordX(n, 3).map(i => [n, i]);
    if ((S().perioOrdem ?? 'face') === 'dente') return [...ok(T.sup), ...ok([...T.inf])].flatMap(n => [...v(n), ...l(n)]);
    const volta = r => ok([...r].reverse()).flatMap(n => l(n).reverse());
    return [...ok(T.sup).flatMap(v), ...volta(T.sup), ...ok(T.inf).flatMap(v), ...volta(T.inf)];
  },
  calc(ex) {
    const aus = new Set(ex.aus || []), r = { dentes: 0, sitios: 0, nsg: 0, npl: 0, med: 0, sg: 0, pl: 0, s4: 0, s6: 0, somaPS: 0, nic: 0, somaNIC: 0 };
    Object.entries(ex.d || {}).forEach(([n, t]) => {
      if (aus.has(+n)) return; const algum = ['ps', 'mg', 'sg', 'pl'].some(k => (t[k] || []).some(x => this.tem(x) && x !== 0 || k === 'ps' && this.tem(x))) || t.av; if (!algum) return;
      // a porcentagem é sobre os sítios examinados: num exame pela metade, o que ainda não foi sondado não conta como "não sangrou"
      const son = [0, 1, 2, 3, 4, 5].filter(i => this.tem(t.ps?.[i])).length, vis = k => son ? [0, 1, 2, 3, 4, 5].filter(i => this.tem(t.ps?.[i]) || t[k]?.[i]).length : 6;
      r.dentes++; r.sitios += 6; r.nsg += vis('sg'); r.npl += vis('pl');
      for (let i = 0; i < 6; i++) { const ps = t.ps?.[i], mg = t.mg?.[i]; if (t.sg?.[i]) r.sg++; if (t.pl?.[i]) r.pl++; if (this.tem(ps)) { r.med++; r.somaPS += ps; if (ps >= 4) r.s4++; if (ps >= 6) r.s6++; if (this.tem(mg)) { r.nic++; r.somaNIC += ps + mg; } } }
    });
    const pc = (a, b) => b ? a / b * 100 : null;
    // zero só é zero quando alguém disse que avaliou (ex.avaliou): sem nenhuma marca, é "não avaliado"
    // a anotação vale para os sítios que existiam quando foi feita (guarda quantos eram)
    const viu = k => { const v = ex.avaliou?.[k]; return r[k] > 0 || (typeof v === 'number' ? v >= r['n' + k] : !!v); }; r.sgViu = viu('sg'); r.plViu = viu('pl');
    return { ...r, psg: r.sgViu ? pc(r.sg, r.nsg) : null, ppl: r.plViu ? pc(r.pl, r.npl) : null, mPS: r.med ? r.somaPS / r.med : null, mNIC: r.nic ? r.somaNIC / r.nic : null };
  },
  naoViu(ex, c, k) { const n = k === 'sg' ? 'sangramento' : 'placa'; return !c.sitios || !this.aberto(ex) ? 'nenhum sítio marcado' : `<button type="button" class="btn sm pe-zero" onclick="Perio.zero('${k}')">Avaliei: sem ${n}</button>`; },
  zero(k) { const ex = this.ex(); if (!this.pode(ex)) return; ex.avaliou = { ...(ex.avaliou || {}), [k]: this.calc(ex)['n' + k] }; this.grava(ex); UI.toast(k === 'sg' ? 'Anotado: avaliado, sem sangramento' : 'Anotado: avaliada, sem placa'); },
  f: (v, u = '') => v === null || v === undefined ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + u,

  /* ---- gráfico ---- */
  // lado: '' arcada inteira, 'd' ou 'e' metade, 'd1' 'd2' 'e1' 'e2' quatro dentes (celular)
  arco(sup, ex, ref, inter, lado = '') {
    const T = Odo.teeth(false)[sup ? 'sup' : 'inf'].filter(n => !lado || Odo.isRight(n) === (lado[0] === 'd')).filter((n, j) => !lado[1] || (j < 4) === (lado[1] === '1')), w = 54, X = j => 46 + j * w + (j >= 8 ? 14 : 0), W = 46 + T.length * w + (lado ? 6 : 18), aus = new Set(ex.aus || []), od = (pac(ex.pacienteId) || {}).odontograma || {}, mm = this.MM, J = this.JCE;
    const linhas = [['PS', 'ps'], ['Margem', 'mg'], ['NIC', 'nic'], ['', 'pts']], LH = 15, H = 96, bloco = linhas.length * LH + 4, meio = H + bloco, H2 = meio + 24 + bloco, tot = H2 + H + 4;
    let s = '';
    const faixa = (y0, base, raizCima) => {
      const Y = v => raizCima ? y0 + 1 + v : y0 + H - 1 - v; let g = '';
      for (let k = 0; k <= 12; k += 3) g += `<path class="pe-gr${k ? '' : ' j'}" d="M46,${Y(J - k * mm)}H${W - 4}"/>`;
      T.forEach((n, j) => { const art = `<g transform="translate(${X(j)} ${y0})">${raizCima === Odo.isUp(n) ? Odo.art(n, this.soImpl(od[n])) : `<g transform="translate(0 ${H - 2}) scale(1 -1)">${Odo.art(n, this.soImpl(od[n]))}</g>`}</g>`; g += aus.has(n) ? `<g opacity=".16">${art}</g>` : art; });
      const trac = (e, cls) => {
        let out = '', m = [], b = []; const sai = () => { if (m.length > 1) { if (cls === '') out += `<path class="pe-bolsa" d="M${m.join('L')}L${[...b].reverse().join('L')}Z"/>`; out += `<path class="pe-mg${cls}" d="M${m.join('L')}"/><path class="pe-fd${cls}" d="M${b.join('L')}"/>`; } m = []; b = []; };
        const ea = new Set(e.aus || []);
        T.forEach((n, j) => { const t = e.d?.[n]; if (j === 8 || ea.has(n) || !t) sai(); if (ea.has(n) || !t) return; this.ordX(n, base).forEach((i, q) => { const ps = t.ps?.[i], mg = this.tem(t.mg?.[i]) ? t.mg[i] : 0; if (!this.tem(ps)) return sai(); const x = X(j) + 9 + q * 18; m.push(`${x},${Y(J - mg * mm).toFixed(1)}`); b.push(`${x},${Y(Math.max(0, J - (mg + ps) * mm)).toFixed(1)}`); }); }); sai(); return out;
      };
      if (ref) g += trac(ref, ' ref'); return g + trac(ex, '');
    };
    const nums = (y0, base, desce) => {
      const ls = desce ? linhas : [...linhas].reverse(); let g = '';
      ls.forEach(([rot, k], li) => {
        const y = y0 + li * LH + 11; if (rot) g += `<text class="pe-rl" x="40" y="${y}">${rot}</text>`;
        T.forEach((n, j) => { if (aus.has(n)) return; const t = ex.d?.[n] || {}; this.ordX(n, base).forEach((i, q) => {
          const x = X(j) + 9 + q * 18, ps = t.ps?.[i], mg = t.mg?.[i];
          if (k === 'pts') { if (t.sg?.[i]) g += `<circle class="pe-sg" cx="${x - (t.pl?.[i] ? 4 : 0)}" cy="${y - 4}" r="3.6"/>`; if (t.pl?.[i]) g += `<rect class="pe-pl" x="${x + (t.sg?.[i] ? 1 : -3.2)}" y="${y - 7.2}" width="6.4" height="6.4" rx="1"/>`; return; }
          const v = k === 'ps' ? ps : k === 'mg' ? mg : this.tem(ps) && this.tem(mg) ? ps + mg : null; if (!this.tem(v)) return;
          g += `<text class="pe-n ${k}${k === 'ps' && v >= 6 ? ' r' : k === 'ps' && v >= 4 ? ' a' : ''}" x="${x}" y="${y}">${v < 0 ? '−' + -v : v}</text>`; }); });
      }); return g;
    };
    s += faixa(0, sup ? 0 : 3, true) + nums(H, sup ? 0 : 3, false) + nums(meio + 24, sup ? 3 : 0, true) + faixa(H2, sup ? 3 : 0, false);
    s += `<text class="pe-fx" x="4" y="14">${sup ? 'Vestibular' : 'Lingual'}</text><text class="pe-fx" x="4" y="${tot - 6}">${sup ? 'Palatina' : 'Vestibular'}</text>`;
    T.forEach((n, j) => { const t = ex.d?.[n] || {}, x = X(j), on = inter && state.peAberto && state.peN === n, ext = [t.mob ? 'M' + t.mob : '', ...Object.entries(t.fur || {}).filter(([, v]) => v).map(([f, v]) => 'F' + f + v)].filter(Boolean).join(' ');
      s += `<g class="pe-col" data-n="${n}">${inter ? `<rect class="pe-hit${on ? ' on' : ''}" x="${x + 1}" y="0" width="${w - 2}" height="${tot}" rx="8"/>` : ''}<rect class="pe-nb${on ? ' on' : ''}" x="${x + 5}" y="${meio + 1}" width="${w - 10}" height="21" rx="7"/><text class="pe-nn${aus.has(n) ? ' aus' : ''}${on ? ' on' : ''}" x="${x + w / 2}" y="${meio + 16}">${n}</text>${ext ? `<text class="pe-ex" x="${x + w / 2}" y="${sup ? 9 : tot - 2}">${ext}</text>` : ''}</g>`;
      if (on) { const i = this.ordX(n, state.peS > 2 ? 3 : 0).indexOf(state.peS), cima = sup === (state.peS < 3), y = cima ? H : meio + 24; s += `<rect class="pe-cur" x="${x + i * 18}" y="${y - 1}" width="18" height="${bloco}" rx="4"/>`; } });
    return `<svg class="od-svg pe-svg${inter ? '' : ' od-print'}${lado ? ' meio' : ''}${lado[1] ? ' quarto' : ''}" viewBox="0 0 ${W} ${tot}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  },
  soImpl(d) { const m = Odo.le(d).marks; return m.implante === 'ok' ? { marks: { implante: 'ok', coroa: m.coroa === 'ok' ? 'ok' : undefined } } : null; },

  /* ---- tela ---- */
  kpisHTML(ex, ref) {
    const c = this.calc(ex), r = ref && this.calc(ref), k = (l, v, sub, a, b) => { const d = r && a != null && b != null ? a - b : null; return `<div class="pe-kpi"><span class="lbl">${l}</span><b>${v}</b><span class="sub">${sub}${d !== null ? ` · <span class="nowrap">${d ? (d > 0 ? '+' : '−') + this.f(Math.abs(d)) + ' que antes' : 'igual ao anterior'}</span>` : ''}</span></div>`; };
    return k('Sangramento', c.sgViu ? this.f(c.psg, '%') : '<span class="pe-nao">não avaliado</span>', c.sgViu ? `${c.sg} de ${c.nsg} sítios` : this.naoViu(ex, c, 'sg'), c.psg, r?.psg) + k('Placa', c.plViu ? this.f(c.ppl, '%') : '<span class="pe-nao">não avaliada</span>', c.plViu ? `${c.pl} de ${c.npl} sítios` : this.naoViu(ex, c, 'pl'), c.ppl, r?.ppl) + k('Sondagem média', this.f(c.mPS, ' mm'), `${c.med && c.med < c.sitios ? `${c.med} de ${c.sitios} sítios medidos` : `${c.med} sítios medidos`}`, c.mPS, r?.mPS) + k('NIC médio', this.f(c.mNIC, ' mm'), `${c.nic} sítios com margem`, c.mNIC, r?.mNIC) + k('4 mm ou mais', c.s4, `${c.s6} com 6 mm ou mais`, c.s4, r?.s4) + k('Dentes avaliados', c.dentes, `${(ex.aus || []).length} fora do exame`, null, null);
  },
  padHTML(ex) {
    if (!this.aberto(ex)) return '';
    if (!state.peAberto) return `<button class="btn primary pe-abrir" onclick="Perio.abrePad(true)">${icon('edit', 18)} Digitar medidas</button>`;
    const n = state.peN, i = state.peS, t = ex.d?.[n] || {}, med = state.peMed, fora = (ex.aus || []).includes(n), alvo = this.alvo(), bin = med === 'sg' || med === 'pl';
    const cel = q => { const ps = t.ps?.[q], mg = t.mg?.[q], v = x => this.tem(x) ? (x < 0 ? '−' + -x : x) : '·'; return `<button class="pe-c${q === i ? ' on' : ''}" onclick="Perio.vai(${n},${q})" aria-label="${n} ${this.sitioNome(n, q)}"><small>${this.sitio(n, q)}</small><b class="${ps >= 6 ? 'r' : ps >= 4 ? 'a' : ''}">${v(ps)}</b><span>${this.tem(mg) ? `m ${v(mg)}${this.tem(ps) ? ` · NIC ${ps + mg}` : ''}` : ''}</span><i>${t.sg?.[q] ? '<em class="s"></em>' : ''}${t.pl?.[q] ? '<em class="p"></em>' : ''}</i></button>`; };
    const tec = (l, fn, cls = '', tt = '') => `<button class="${cls}" onclick="${fn}" ${tt ? `aria-label="${tt}"` : ''}>${l}</button>`;
    return `<div class="pe-pad" id="pePad">
      <div class="pe-ph"><button class="btn ghost icon" onclick="Perio.dente(-1)" aria-label="Dente anterior">${icon('left')}</button><div class="grow center"><b class="od-ln">${n}</b> <span class="od-lnome">${Odo.nome(n)}</span></div><button class="btn ghost icon" onclick="Perio.dente(1)" aria-label="Próximo dente">${icon('right')}</button><button class="btn ghost icon" onclick="Perio.abrePad(false)" aria-label="Fechar teclado">${icon('x')}</button></div>
      <div class="pe-corpo"><div class="pe-esq">${fora ? `<div class="pe-fora">Dente fora do exame<button class="btn" onclick="Perio.ausente()">Incluir no exame</button></div>` : `<div class="pe-sit">${this.ordX(n, 0).map(cel).join('')}${this.ordX(n, 3).map(cel).join('')}</div>`}
        <div class="pe-ext">${fora ? '' : `<button onclick="Perio.ciclo('mob')">Mobilidade <b>${t.mob || 0}</b></button>${this.furcas(n).map(f => `<button onclick="Perio.ciclo('fur','${f}')">Furca ${f === 'L' ? 'L' : f} <b>${t.fur?.[f] || 0}</b></button>`).join('')}<button onclick="Perio.ausente()">Ausente</button>`}</div></div>
      <div class="pe-dir"><div class="seg od-seg pe-med">${[['ps', 'Sondagem'], ['mg', 'Margem'], ['sg', 'Sangra'], ['pl', 'Placa']].map(([k, l]) => `<button class="${med === k ? 'on' : ''}" onclick="Perio.medida('${k}')">${l}</button>`).join('')}</div>
        ${bin ? `<div class="pe-sn">${tec('Não', 'Perio.tecla(0)')}${tec(med === 'sg' ? 'Sangra' : 'Tem placa', 'Perio.tecla(1)', med)}${tec(icon('left'), 'Perio.volta()', 'fn', 'Voltar um sítio')}</div>` : `<div class="pe-tec">${[1, 2, 3, 4, 5].map(d => tec(d, `Perio.tecla(${d})`)).join('')}${tec(icon('left', 22), 'Perio.volta()', 'fn', 'Voltar e apagar')}${[6, 7, 8, 9, 0].map(d => tec(d, `Perio.tecla(${d})`)).join('')}${med === 'mg' ? tec('−', 'Perio.neg()', 'fn' + (state.peNeg ? ' on' : ''), 'Valor negativo') : tec('1<sub>+</sub>', 'Perio.dez()', 'fn' + (state.peDez ? ' on' : ''), 'Dez ou mais')}</div>
        <div class="pe-tog"><button aria-pressed="${!!ex.d?.[alvo[0]]?.sg?.[alvo[1]]}" class="s ${t && alvo && ex.d?.[alvo[0]]?.sg?.[alvo[1]] ? 'on' : ''}" onclick="Perio.marca('sg')"><em class="s"></em>Sangrou <small>${alvo[0]} ${this.sitio(...alvo)}</small></button><button aria-pressed="${!!ex.d?.[alvo[0]]?.pl?.[alvo[1]]}" class="p ${ex.d?.[alvo[0]]?.pl?.[alvo[1]] ? 'on' : ''}" onclick="Perio.marca('pl')"><em class="p"></em>Placa <small>${alvo[0]} ${this.sitio(...alvo)}</small></button></div>`}
        <div class="tiny muted pe-dica">${med === 'mg' ? 'Recessão: número normal. Margem acima da junção: toque em − antes do número.' : med === 'ps' ? 'O número entra e o cursor avança. Para 10 mm ou mais: 1₊ e o segundo dígito.' : 'Responda e o cursor avança para o próximo sítio.'}</div></div></div></div>`;
  },
  alvo() { return state.peUlt || [state.peN, state.peS]; },
  dente_(ex, n) { ex.d = ex.d || {}; const t = ex.d[n] = ex.d[n] || {}; ['ps', 'mg', 'sg', 'pl'].forEach(k => t[k] = t[k] || [null, null, null, null, null, null]); return t; },
  grava(ex) { this.anota(ex); DB.put('perio', ex); this.redraw(); },
  redraw(rola = true) {
    const ex = this.ex(); if (!ex || !$('#peGraf')) return; const ref = DB.get('perio', state.peRef);
    $('#peKpi').innerHTML = this.kpisHTML(ex, ref); $('#peSup').innerHTML = this.arco(true, ex, ref, true, this.lado()); $('#peInf').innerHTML = this.arco(false, ex, ref, true, this.lado()); $('#peLado').innerHTML = this.ladoHTML(); $('#pePadBox').innerHTML = this.padHTML(ex); if (rola) this.rola();
  },
  rola() {
    requestAnimationFrame(() => { const c = $(`#peGraf .pe-col[data-n="${state.peN}"] .pe-nb`), pad = $('#pePad'); if (!c || !pad) return; const bx = c.closest('.od-scroll'), r = c.getBoundingClientRect(), b = bx.getBoundingClientRect();
      if (r.left < b.left + 30 || r.right > b.right - 30) bx.scrollLeft += r.left - b.left - b.width / 2 + r.width / 2;
      const a = bx.getBoundingClientRect(), topo = 70, fim = pad.getBoundingClientRect().top - 8, cima = Odo.isUp(state.peN) === state.peS < 3, k = a.height / 370, y0 = a.top + (cima ? 0 : 160 * k), y1 = a.top + (cima ? 190 * k : a.height);
      if (y1 > fim) window.scrollBy(0, Math.min(y1 - fim, y0 - topo)); else if (y0 < topo) window.scrollBy(0, y0 - topo); });
  },
  abrePad(on) { state.peAberto = on; if (on) this.segue(); this.redraw(on); },
  vai(n, i) { if (!this.pode(this.ex())) return; state.peAberto = true; state.peN = n; state.peS = i; this.segue(); state.peUlt = null; state.peDez = state.peNeg = false; this.redraw(); },
  medida(m) { state.peMed = m; state.peUlt = null; state.peDez = state.peNeg = false; this.redraw(false); },
  passo(d) { const s = this.sequencia(this.ex()); if (!s.length) return; const i = s.findIndex(x => x[0] === state.peN && x[1] === state.peS), j = i < 0 ? 0 : i + d; if (j >= s.length) { UI.toast('Fim da sequência'); return; } if (j < 0) return; [state.peN, state.peS] = s[j]; this.segue(); },
  dente(d) { const T = Odo.teeth(false), l = [...T.sup, ...T.inf], i = l.indexOf(state.peN); this.vai(l[(i + d + l.length) % l.length], this.ordX(l[(i + d + l.length) % l.length], 0)[0]); },
  tecla(v) {
    const ex = this.ex(), n = state.peN, i = state.peS, m = state.peMed; if (ex && !this.pode(ex)) return; if (!ex || (ex.aus || []).includes(n)) return UI.toast('Este dente está fora do exame', 'err');
    const t = this.dente_(ex, n); if (m === 'sg' || m === 'pl') { t[m][i] = v ? 1 : 0; t.av = true; } else { let x = v; if (state.peDez) x = 10 + v; if (state.peNeg) x = -v || 0; t[m][i] = x; }
    state.peDez = state.peNeg = false; state.peUlt = [n, i]; this.passo(1); this.grava(ex);
  },
  dez() { state.peDez = !state.peDez; this.redraw(false); }, neg() { state.peNeg = !state.peNeg; this.redraw(false); },
  volta() { const ex = this.ex(); if (!this.pode(ex)) return; const m = state.peMed, cur = () => ex.d?.[state.peN]?.[m]; if (!this.tem(cur()?.[state.peS])) this.passo(-1); if (cur()) cur()[state.peS] = null; state.peUlt = null; state.peDez = state.peNeg = false; this.grava(ex); },
  marca(k) { const ex = this.ex(), [n, i] = this.alvo(); if (!this.pode(ex)) return; if ((ex.aus || []).includes(n)) return; const t = this.dente_(ex, n); t[k][i] = t[k][i] ? 0 : 1; t.av = true; this.grava(ex); },
  ciclo(k, f) { const ex = this.ex(); if (!this.pode(ex)) return; const t = this.dente_(ex, state.peN); if (k === 'mob') t.mob = ((t.mob || 0) + 1) % 4; else { t.fur = t.fur || {}; t.fur[f] = ((t.fur[f] || 0) + 1) % 4; } this.grava(ex); },
  ausente() { const ex = this.ex(), n = state.peN; if (!this.pode(ex)) return; ex.aus = ex.aus || []; ex.aus = ex.aus.includes(n) ? ex.aus.filter(x => x !== n) : [...ex.aus, n]; this.grava(ex); },
  ordem(v) { S().perioOrdem = v; saveS(); this.redraw(); },
  novo(pid) {
    const p = pac(pid), od = p.odontograma || {}, aus = [...Odo.teeth(false).sup, ...Odo.teeth(false).inf].filter(n => { const m = Odo.le(od[n]).marks; return (m.ausente && m.implante !== 'ok') || m.nirr || m.incluso || m.ponte === 'ok' && m.ausente; });
    UI.modal({ title: 'Novo exame periodontal', size: 'sm', body: `<div class="form">${F.input('Data do exame', 'data', todayISO(), { type: 'date' })}</div><p class="small muted">${aus.length ? `Dentes fora do exame, conforme o odontograma: ${aus.join(', ')}. Dá para mudar durante o exame.` : 'Os dentes marcados como ausentes no odontograma são pulados.'}</p>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Começar', cls: 'primary', onClick: m => { const f = F.read(m); if (f.data > todayISO()) { UI.toast('A data do exame não pode ser depois de hoje', 'err'); return false; } const ex = DB.put('perio', { pacienteId: pid, data: f.data || todayISO(), criadoEm: new Date().toISOString(), criadoPor: Pront.autor(), profissional: S().clinica.profissional || '', aus, d: {}, obs: '' }); this.abre(ex); refresh(); this.rola(); } }] });
  },
  abre(ex) { if (state.peCorr?.id !== ex.id) state.peCorr = null; state.peId = ex.id; state.peMed = 'ps'; state.peUlt = null; state.peDez = state.peNeg = false; const s = this.sequencia(ex); const falta = s.find(([n, i]) => !this.tem(ex.d?.[n]?.ps?.[i])); state.peAberto = !!falta && this.aberto(ex); [state.peN, state.peS] = falta || s[0] || [18, 0]; this.segue(); const ant = this.exames(ex.pacienteId).find(x => x.id !== ex.id && !x.anulado && x.data <= ex.data); state.peRef = ant ? ant.id : ''; },
  async excluir() { const ex = this.ex(); if (ex && !Tranca.sim(ex) && await UI.confirm(`Excluir o exame periodontal de <b>${fmtDate(ex.data)}</b>?`, { danger: true, ok: 'Excluir' })) { if (Tranca.sim(this.ex())) return UI.toast('Este exame já foi trancado. Em vez de excluir, use “Anular”.', 'err'); DB.del('perio', ex.id); state.peId = ''; refresh(); } },
  tabelaCmp(ex, ref) {
    const a = this.calc(ref), b = this.calc(ex), L = (l, k, u = '') => { const d = a[k] !== null && b[k] !== null ? b[k] - a[k] : null; return `<tr><td>${l}</td><td class="right">${this.f(a[k], u)}</td><td class="right">${this.f(b[k], u)}</td><td class="right bold">${d === null ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '') + this.f(Math.abs(d), u)}</td></tr>`; };
    const mud = []; Object.keys(ex.d || {}).forEach(n => { if ((ex.aus || []).includes(+n) || (ref.aus || []).includes(+n)) return; for (let i = 0; i < 6; i++) { const x = ref.d?.[n]?.ps?.[i], y = ex.d[n].ps?.[i]; if (this.tem(x) && this.tem(y) && Math.abs(y - x) >= 2) mud.push([+n, i, x, y]); } });
    const li = c => mud.filter(c).sort((p, q) => Math.abs(q[3] - q[2]) - Math.abs(p[3] - p[2])).map(([n, i, x, y]) => `<span class="pill">${n} ${this.sitio(n, i)}: ${x} → ${y}</span>`).join(' ') || '<span class="muted small">nenhum</span>';
    return `<div class="tblwrap"><table class="tbl"><tr><th>Medida</th><th class="right">${fmtDate(ref.data)}</th><th class="right">${fmtDate(ex.data)}</th><th class="right">Diferença</th></tr>${L('Sangramento', 'psg', '%')}${L('Placa', 'ppl', '%')}${L('Sondagem média', 'mPS', ' mm')}${L('NIC médio', 'mNIC', ' mm')}${L('Sítios com 4 mm ou mais', 's4')}${L('Sítios com 6 mm ou mais', 's6')}</table></div>
      <p class="small"><b>Sondagem diminuiu 2 mm ou mais:</b><br>${li(m => m[3] < m[2])}</p><p class="small"><b>Sondagem aumentou 2 mm ou mais:</b><br>${li(m => m[3] > m[2])}</p>`;
  },
  leg: ref => `<div class="od-leg pe-leg"><span><i class="l1"></i>Margem gengival</span><span><i class="l2"></i>Fundo da sondagem</span>${ref ? `<span><i class="l3"></i>Exame de ${fmtDate(ref.data)}</span>` : ''}<span><i style="background:#d13f3f;border-radius:50%"></i>Sangramento</span><span><i style="background:#2f6fd0"></i>Placa</span><span><b class="a">4–5</b> <b class="r">6+</b> destaque visual, não é diagnóstico</span></div>`,
  corpo(ex, ref) {
    const c = this.calc(ex), linhas = Object.entries(ex.d || {}).filter(([n, t]) => !(ex.aus || []).includes(+n) && (t.mob || Object.values(t.fur || {}).some(Boolean)));
    return `${Tranca.carimbo(ex)}${Tranca.registro(ex, true) ? `<p style="font-size:9pt">${esc(Tranca.registro(ex, true))}.</p>` : ''}<table><tr><th>Sangramento</th><th>Placa</th><th>Sondagem média</th><th>NIC médio</th><th>Sítios ≥ 4 mm</th><th>Sítios ≥ 6 mm</th></tr><tr><td>${c.sgViu ? `${this.f(c.psg, '%')} (${c.sg}/${c.nsg})` : 'não avaliado'}</td><td>${c.plViu ? `${this.f(c.ppl, '%')} (${c.pl}/${c.npl})` : 'não avaliada'}</td><td>${this.f(c.mPS, ' mm')}</td><td>${this.f(c.mNIC, ' mm')}</td><td>${c.s4}</td><td>${c.s6}</td></tr></table>${c.med && c.med < c.sitios ? `<p style="font-size:9pt">Exame parcial: ${c.med} de ${c.sitios} sítios medidos nos dentes examinados. As porcentagens são sobre os sítios examinados.</p>` : ''}
      <div style="margin-top:12px">${this.arco(true, ex, null, false)}</div><div style="margin-top:8px">${this.arco(false, ex, null, false)}</div>${this.leg()}
      ${linhas.length ? `<p><b>Mobilidade e furca:</b> ${linhas.map(([n, t]) => `${n} (${[t.mob ? 'mobilidade ' + t.mob : '', ...Object.entries(t.fur || {}).filter(([, v]) => v).map(([f, v]) => `furca ${f} ${v}`)].filter(Boolean).join(', ')})`).join('; ')}</p>` : ''}
      ${(ex.aus || []).length ? `<p><b>Dentes fora do exame:</b> ${[...ex.aus].sort((a, b) => a - b).join(', ')}</p>` : ''}${ref ? `<h3>Comparação com ${fmtDate(ref.data)}</h3>${this.tabelaCmp(ex, ref)}` : ''}${ex.obs ? `<p><b>Observações:</b> <span class="prewrap">${esc(ex.obs)}</span></p>` : ''}
      <p style="font-size:9pt">Medidas em milímetros. NIC (nível de inserção clínica) = sondagem + margem; margem positiva indica recessão.</p>`;
  },
  imprimir() {
    const ex = this.ex(), p = pac(ex.pacienteId);
    printDoc('Periograma', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Data do exame:</b> ${fmtDate(ex.data)}${ex.profissional ? ` &nbsp; <b>Examinador(a):</b> ${esc(ex.profissional)}` : ''}</p>${this.corpo(ex, DB.get('perio', state.peRef))}`, { pacienteNome: null, assProf: false, rodape: `${p.nome} · Periograma de ${fmtDate(ex.data)}` });
  },
};
document.addEventListener('keydown', e => {
  if (!$('#pePad') || $('#modals .overlay') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (/^\d$/.test(k)) Perio.tecla(+k); else if (k === 's') Perio.marca('sg'); else if (k === 'p') Perio.marca('pl'); else if (k === '-') { if (state.peMed === 'mg') Perio.neg(); } else if (k === '+') Perio.dez(); else if (k === 'backspace') Perio.volta(); else if (k === 'arrowright' || k === 'arrowleft') { Perio.passo(k === 'arrowright' ? 1 : -1); state.peUlt = null; Perio.redraw(); } else return; e.preventDefault();
});
Perio.estreito.addEventListener('change', () => { if ($('#peGraf')) Perio.redraw(false); });
PT.periograma = p => {
  const l = Perio.exames(p.id); let ex = Perio.ex(); if (!ex || ex.pacienteId !== p.id) { ex = l.find(x => !x.anulado) || l[0]; if (ex) Perio.abre(ex); }
  if (!ex) return Op.vazio('chart', 'Nenhum exame periodontal', 'Você digita os números num teclado na tela e o cursor avança sozinho de sítio em sítio.', '+Novo exame', `Perio.novo('${p.id}')`);
  const tr = Tranca.sim(ex), corr = Perio.corrigindo(ex), ab = Perio.aberto(ex), bt = (t, ic, fn, cls = '') => `<button class="btn ${cls}" onclick="${fn}">${icon(ic, 18)} ${t}</button>`;
  const outros = l.filter(x => x.id !== ex.id && !x.anulado), ref = outros.find(x => x.id === state.peRef); if (!ref) state.peRef = ''; const lab = x => fmtDate(x.data) + (l.filter(y => y.data === x.data).length > 1 ? ` (${(x.criadoEm ? new Date(x.criadoEm) : new Date()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})` : '');
  return `<div class="card od-card">
    <div class="od-bar pe-topo"><label class="fld"><span>Exame</span><select id="peSel" onchange="Perio.abre(DB.get('perio',this.value));refresh()">${l.map(x => `<option value="${x.id}" ${x.id === ex.id ? 'selected' : ''}>${lab(x)}${x.anulado ? ' (anulado)' : ''}</option>`).join('')}</select></label>
      ${outros.length ? `<label class="fld"><span>Comparar com</span><select id="peCmp" onchange="state.peRef=this.value;refresh()"><option value="">Não comparar</option>${outros.map(x => `<option value="${x.id}" ${ref && x.id === ref.id ? 'selected' : ''}>${lab(x)}</option>`).join('')}</select></label>` : ''}
      <label class="fld"><span>O cursor avança</span><select onchange="Perio.ordem(this.value)"><option value="face">Pela arcada</option><option value="dente" ${S().perioOrdem === 'dente' ? 'selected' : ''}>Dente a dente</option></select></label><div class="grow"></div>
      ${tr ? '' : `<button class="btn icon" onclick="Perio.excluir()" aria-label="Excluir exame" title="Excluir exame">${icon('trash')}</button>`}<button class="btn icon" onclick="Perio.imprimir()" aria-label="Imprimir periograma" title="Imprimir">${icon('print')}</button><button class="btn primary" onclick="Perio.novo('${p.id}')">${icon('plus', 18)} Novo exame</button></div>
    <div class="pe-sit-ex ${corr ? 'corr' : ''}" data-tranca>${corr ? `<div class="grow small"><b>Corrigindo o exame.</b> Motivo: ${esc(state.peCorr.motivo)}. Cada toque já fica guardado.</div>${bt('Terminar correção', 'check', 'Perio.terminar()', 'primary')}` : `${Tranca.pill(ex)}<div class="grow">${Tranca.aviso(ex)}</div>${ex.anulado ? '' : tr ? bt('Anular', 'prontAnular', "Pront.anular(Perio.ex().id,'perio')", 'ghost') + bt('Corrigir registro', 'edit', 'Perio.corrigir()') : bt('Concluir e trancar', 'lock', 'Perio.concluir()')}`}</div>
    <div class="pe-kpis" id="peKpi">${Perio.kpisHTML(ex, ref)}</div>
    ${ab ? '<div class="small muted mb">Toque num dente para digitar as medidas.</div>' : ''}<div id="peLado">${Perio.ladoHTML()}</div>
    <div id="peGraf" role="group" tabindex="-1" aria-label="Gráfico do periograma" ${ex.anulado ? 'class="pe-anulado"' : ''} onclick="const c=event.target.closest('.pe-col');if(c){const n=+c.dataset.n,b=c.getBoundingClientRect(),cima=event.clientY<b.top+b.height/2;Perio.vai(n,Perio.ordX(n,Odo.isUp(n)===cima?0:3)[0])}"><div class="od-scroll" id="peSup">${Perio.arco(true, ex, ref, true, Perio.lado())}</div><div class="od-scroll" id="peInf">${Perio.arco(false, ex, ref, true, Perio.lado())}</div></div>
    ${Perio.leg(ref)}
    <div id="pePadBox">${Perio.padHTML(ex)}</div>
    ${ref ? `<div class="sec-t mt mb">Comparação entre exames</div><div id="peTab">${Perio.tabelaCmp(ex, ref)}</div>` : ''}
    <div class="form mt"><div class="fld"><span>Observações do exame</span><textarea rows="2" aria-label="Observações do exame" ${ab ? '' : 'readonly'} onchange="Perio.salvaObs(this.value)">${esc(ex.obs || '')}</textarea></div></div><div tabindex="-1" onclick="const b=event.target.closest('[data-antes]');if(b)Perio.verAntes(+b.dataset.antes)">${Pront.historicoHTML(ex)}</div></div>`;
};
