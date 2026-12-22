/* ---------- Odontograma ---------- */
const Odo = {
  FACE_TOOLS: { carie: ['Cárie', '#d64545'], restauracao: ['Restaurado', '#3b6fd6'], restaurar: ['Restauração a fazer', '#f2a7a7'], selante: ['Selante', '#2f9e6a'], fratura: ['Fratura', '#e08a1e'] },
  TOOTH_TOOLS: { ausente: ['Ausente', '#8c7d77'], extrair: ['Extração indicada', '#d64545'], canal: ['Canal (endodontia)', '#9b59b6'], implante: ['Implante', '#3b6fd6'], coroa: ['Coroa / prótese', '#c7801f'], faceta: ['Faceta / lente', '#5f8d80'] },
  teeth(dec) { return dec ? { sup: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], inf: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75] } : { sup: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], inf: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38] }; },
  faceNames(n, upper) { const q = Math.floor(n / 10); const right = [1, 4, 5, 8].includes(q); const ant = n % 10 <= 3; return { top: upper ? 'V' : 'L', bottom: upper ? 'L' : 'V', left: right ? 'D' : 'M', right: right ? 'M' : 'D', center: ant ? 'I' : 'O' }; },
  tooth(n, d, x, y, upper, interactive) {
    const S_ = 36, fn = this.faceNames(n, upper), faces = (d && d.faces) || {}, st = d && d.status;
    const col = f => faces[f] ? this.FACE_TOOLS[faces[f]]?.[1] : '';
    const poly = (pos, pts) => `<polygon class="face" points="${pts}" ${col(fn[pos]) ? `style="fill:${col(fn[pos])}"` : ''} ${interactive ? `onclick="Odo.click(${n},'${fn[pos]}')"` : ''}><title>${n} ${fn[pos]}</title></polygon>`;
    const a = 11, b = S_ - 11;
    let g = `<g transform="translate(${x},${y})">`;
    g += `<text x="${S_ / 2}" y="${upper ? -6 : S_ + 15}" text-anchor="middle" ${interactive ? `style="cursor:pointer" onclick="Odo.info(${n})"` : ''}>${n}</text>`;
    g += poly('top', `0,0 ${S_},0 ${b},${a} ${a},${a}`) + poly('right', `${S_},0 ${S_},${S_} ${b},${b} ${b},${a}`) + poly('bottom', `${S_},${S_} 0,${S_} ${a},${b} ${b},${b}`) + poly('left', `0,${S_} 0,0 ${a},${a} ${a},${b}`);
    g += `<rect class="face" x="${a}" y="${a}" width="${b - a}" height="${b - a}" ${col(fn.center) ? `style="fill:${col(fn.center)}"` : ''} ${interactive ? `onclick="Odo.click(${n},'${fn.center}')"` : ''}><title>${n} ${fn.center}</title></rect>`;
    const sc = st && this.TOOTH_TOOLS[st]?.[1];
    const pe = 'style="pointer-events:none"';
    if (st === 'ausente') g += `<path d="M3 3L${S_ - 3} ${S_ - 3}M${S_ - 3} 3L3 ${S_ - 3}" stroke="${sc}" stroke-width="3" ${pe}/>`;
    if (st === 'extrair') g += `<path d="M3 3L${S_ - 3} ${S_ - 3}M${S_ - 3} 3L3 ${S_ - 3}" stroke="${sc}" stroke-width="3.5" ${pe}/>`;
    if (st === 'canal') g += `<path d="M${S_ / 2} ${upper ? -2 : S_ + 2}V${S_ / 2}" stroke="${sc}" stroke-width="4" ${pe}/><circle cx="${S_ / 2}" cy="${S_ / 2}" r="4" fill="${sc}" ${pe}/>`;
    if (st === 'implante') g += `<text x="${S_ / 2}" y="${S_ / 2 + 6}" text-anchor="middle" style="font-size:18px;fill:${sc};font-weight:800;pointer-events:none">I</text>`;
    if (st === 'coroa') g += `<circle cx="${S_ / 2}" cy="${S_ / 2}" r="${S_ / 2 + 2}" fill="none" stroke="${sc}" stroke-width="3" ${pe}/>`;
    if (st === 'faceta') g += `<rect x="-2" y="${upper ? -2 : S_ - 4}" width="${S_ + 4}" height="6" rx="2" fill="${sc}" ${pe}/>`;
    if (d && d.obs) g += `<circle cx="${S_ - 1}" cy="1" r="4" fill="#c7801f" ${pe}/>`;
    return g + '</g>';
  },
  svg(p, interactive = true) {
    const T = this.teeth(state.odoDec && interactive), od = p.odontograma || {}; const gap = 6, S_ = 36, step = S_ + gap;
    const n = T.sup.length, W = n * step + 20 + 20, mid = n / 2;
    const xOf = i => 10 + i * step + (i >= mid ? 20 : 0);
    let s = `<svg class="odo-svg" viewBox="0 -4 ${W} 140" xmlns="http://www.w3.org/2000/svg">`;
    s += `<line x1="${xOf(mid) - 13}" y1="0" x2="${xOf(mid) - 13}" y2="130" stroke="#ccc" stroke-dasharray="4 4"/><line x1="0" y1="64" x2="${W}" y2="64" stroke="#ddd" stroke-dasharray="4 4"/>`;
    T.sup.forEach((t, i) => s += this.tooth(t, od[t], xOf(i), 16, true, interactive));
    T.inf.forEach((t, i) => s += this.tooth(t, od[t], xOf(i), 76, false, interactive));
    return s + '</svg>';
  },
  listaHTML(p) {
    const od = p.odontograma || {}; const items = Object.keys(od).sort().map(n => { const d = od[n]; const parts = []; if (d.status) parts.push(this.TOOTH_TOOLS[d.status]?.[0]); Object.entries(d.faces || {}).forEach(([f, v]) => parts.push(`${this.FACE_TOOLS[v]?.[0]} (${f})`)); if (d.obs) parts.push('Obs.: ' + d.obs); return parts.length ? `<tr><td><b>${n}</b></td><td>${esc(parts.join(' · '))}</td></tr>` : ''; }).join('');
    return items ? `<table class="tbl" style="margin-top:10px"><tr><th style="width:70px">Dente</th><th>Situação</th></tr>${items}</table>` : '';
  },
  click(n, f) {
    const p = pac(state.curPid); p.odontograma = p.odontograma || {}; const d = p.odontograma[n] = p.odontograma[n] || { faces: {} }; d.faces = d.faces || {};
    const t = state.odoTool;
    if (t === 'limpar') delete p.odontograma[n];
    else if (t === 'info') return this.info(n);
    else if (this.FACE_TOOLS[t]) { if (d.faces[f] === t) delete d.faces[f]; else d.faces[f] = t; }
    else if (this.TOOTH_TOOLS[t]) d.status = d.status === t ? '' : t;
    if (p.odontograma[n] && !p.odontograma[n].status && !Object.keys(p.odontograma[n].faces).length && !p.odontograma[n].obs) delete p.odontograma[n];
    DB.put('patients', p); this.redraw(p);
  },
  info(n) {
    const p = pac(state.curPid); const d = (p.odontograma || {})[n] || { faces: {} };
    const hist = DB.all('records').filter(r => r.pacienteId === p.id && String(r.regiao || '').split(/[^0-9]+/).includes(String(n)));
    UI.modal({ title: `Dente ${n}`, size: 'sm', body: `<div class="form">${F.select('Situação do dente', 'status', [['', 'Sem marcação'], ...Object.entries(this.TOOTH_TOOLS).map(([k, v]) => [k, v[0]])], d.status)}${F.textarea('Observações do dente', 'obs', d.obs)}</div>
      <div class="sec-t mt">Histórico neste dente</div>${hist.length ? hist.map(r => `<div class="li"><div class="grow"><div class="t">${fmtDate(r.data)} · ${esc(procNames(r.procedimentos || [r.procedimentoId]))}</div><div class="s">${esc(r.descricao)}</div></div></div>`).join('') : '<div class="muted small mt">Nenhuma evolução registrada com este dente.</div>'}`,
      actions: [{ label: 'Salvar', cls: 'primary', onClick: m => { const f = F.read(m); p.odontograma = p.odontograma || {}; p.odontograma[n] = { ...d, faces: d.faces || {}, status: f.status, obs: f.obs }; DB.put('patients', p); this.redraw(p); } }] });
  },
  redraw(p) { const el = $('#odoBox'); if (el) el.innerHTML = this.svg(p); const l = $('#odoList'); if (l) l.innerHTML = this.listaHTML(p); },
  gerarOrcamento(pid) {
    const p = pac(pid); const od = p.odontograma || {}; const procs = DB.all('procedures');
    const find = s => procs.find(x => norm(x.nome).includes(s));
    const itens = [];
    Object.entries(od).forEach(([n, d]) => {
      const add = (pr, extra = '') => pr && itens.push({ procId: pr.id, nome: pr.nome, dente: n + extra, qtd: 1, valor: pr.preco });
      if (Object.values(d.faces || {}).some(v => v === 'carie' || v === 'restaurar')) add(find('restauracao'), ' (' + Object.entries(d.faces).filter(([, v]) => v === 'carie' || v === 'restaurar').map(([f]) => f).join('') + ')');
      if (d.status === 'extrair') add(find('extracao simples'));
      if (d.status === 'ausente') add(find('implante'));
    });
    if (!itens.length) return UI.toast('Marque cáries, restaurações a fazer, extrações ou ausências no odontograma', 'err');
    App.editBudget(null, { pacienteId: pid, itens });
  },
};
PT.odontograma = p => {
  state.curPid = p.id;
  const tools = [...Object.entries(Odo.FACE_TOOLS).map(([k, [l, c]]) => [k, l, `<i class="dot" style="background:${c}"></i>`]), ...Object.entries(Odo.TOOTH_TOOLS).map(([k, [l, c]]) => [k, l, `<i class="dot" style="background:none;border:2.5px solid ${c}"></i>`]), ['info', 'Ver/anotar dente', icon('edit', 15)], ['limpar', 'Limpar dente', icon('x', 15)]];
  return `<div class="card">
    <div class="toolbar"><div class="seg"><button class="${!state.odoDec ? 'on' : ''}" onclick="state.odoDec=false;refresh()">Permanentes</button><button class="${state.odoDec ? 'on' : ''}" onclick="state.odoDec=true;refresh()">Decíduos</button></div><div class="grow muted small">Escolha a ferramenta e toque na face do dente (V, L/P, M, D, O/I). Toque no número para anotações.</div>
      <button class="btn" onclick="Odo.gerarOrcamento('${p.id}')">${icon('file', 18)} Gerar orçamento</button></div>
    <div class="odo-tools">${tools.map(([k, l, ic]) => `<button class="${state.odoTool === k ? 'on' : ''}" onclick="state.odoTool='${k}';$$('.odo-tools button').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${ic} ${l}</button>`).join('')}</div>
    <div id="odoBox" style="overflow-x:auto">${Odo.svg(p)}</div>
    <div id="odoList">${Odo.listaHTML(p)}</div>
    <div class="form mt"><div class="fld"><span>Observações gerais do odontograma</span><textarea rows="2" onchange="const p=pac('${p.id}');p.odoObs=this.value;DB.put('patients',p);UI.toast('Salvo')">${esc(p.odoObs || '')}</textarea></div></div>
  </div>`;
};
