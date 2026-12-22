/* ---------- Mapa facial (harmonização) ---------- */
const FACE_SVG = `<path class="fl" d="M150 28 C 82 28 56 92 60 170 C 63 250 98 330 150 350 C 202 330 237 250 240 170 C 244 92 218 28 150 28 Z"/>
<path class="fl" d="M60 168 Q 44 170 47 196 Q 51 218 64 214"/><path class="fl" d="M240 168 Q 256 170 253 196 Q 249 218 236 214"/>
<path class="fl" d="M86 142 Q 108 126 136 137"/><path class="fl" d="M164 137 Q 192 126 214 142"/>
<path class="fl" d="M92 164 Q 112 151 133 164 Q 112 174 92 164 Z"/><path class="fl" d="M167 164 Q 188 151 208 164 Q 188 174 167 164 Z"/>
<circle cx="112" cy="163" r="4" fill="#b9a49b"/><circle cx="188" cy="163" r="4" fill="#b9a49b"/>
<path class="fl" d="M146 168 Q 144 205 134 228 Q 150 242 166 228 Q 156 205 154 168"/>
<path class="fl" d="M116 276 Q 134 262 150 268 Q 166 262 184 276 Q 150 284 116 276 Z"/><path class="fl" d="M116 276 Q 150 302 184 276"/>
<path class="fl" d="M118 330 Q 150 344 182 330" stroke-dasharray="3 4"/><path class="fl" d="M92 70 Q 150 50 208 70" stroke-dasharray="3 4"/>`;
const Face = {
  svg(pts, interactive) { return `<svg class="face-svg" viewBox="0 0 300 380" ${interactive ? 'id="faceSvg"' : ''} xmlns="http://www.w3.org/2000/svg">${FACE_SVG}<g id="facePts">${this.pts(pts)}</g></svg>`; },
  pts: pts => (pts || []).map((p, i) => `<g class="pt" data-i="${i}"><circle cx="${p.x}" cy="${p.y}" r="9" fill="#b48b58" fill-opacity=".92" stroke="#fff" stroke-width="2"/><text x="${p.x}" y="${p.y + 3.5}" text-anchor="middle" style="font-size:9.5px;fill:#fff;font-weight:700;pointer-events:none">${p.u}</text></g>`).join(''),
  edit(pid, id) {
    const fm = id ? clone(DB.get('facemaps', id)) : { pacienteId: pid, data: todayISO(), produto: '', lote: '', pontos: [], obs: '' };
    const toxinas = DB.all('products').filter(p => /toxina|hialur|bioestim/i.test(p.categoria + p.nome));
    const m = UI.modal({ title: 'Mapa facial — pontos de aplicação', size: 'xl',
      body: `<div class="face-wrap"><div style="flex:1 1 320px;max-width:380px">${this.svg(fm.pontos, true)}<div class="muted small mt">Toque no rosto para adicionar um ponto. Toque num ponto para removê-lo.</div></div>
        <div style="flex:1 1 300px"><div class="form">
          ${F.input('Data', 'data', fm.data, { type: 'date', col: 'c6' })}${F.input('Unidades por ponto', '_u', fm.pontos.at(-1)?.u || 4, { type: 'number', col: 'c6', attrs: 'data-skip step="0.5" min="0"' })}
          ${F.input('Produto', 'produto', fm.produto, { col: 'c8', attrs: 'list="dlFaceProd"' })}<datalist id="dlFaceProd">${toxinas.map(p => `<option value="${esc(p.nome)}">`).join('')}</datalist>${F.input('Lote', 'lote', fm.lote, { col: 'c4' })}
          ${F.input('Diluição', 'diluicao', fm.diluicao, { col: 'c6', ph: 'Ex.: 100U em 2,5 ml' })}${F.input('Região', 'regiao', fm.regiao, { col: 'c6', ph: 'Terço superior, masseter...' })}
          ${F.textarea('Observações', 'obs', fm.obs, { rows: 3 })}
          ${!id && toxinas.length ? `<div class="sec-t">Baixa de estoque (opcional)</div>${F.select('Produto do estoque', '_prod', toxinas.map(p => [p.id, `${p.nome} (saldo ${numBR(Stock.saldo(p))} ${p.unidade})`]), '', { empty: 'Não baixar', col: 'c8', attrs: 'data-skip' })}${F.input('Qtd a baixar', '_qtd', 1, { type: 'number', col: 'c4', attrs: 'data-skip step="0.1"' })}` : ''}
        </div><div class="total-box mt"><span>Total aplicado</span><span id="faceTot">${numBR(sum(fm.pontos, 'u'))} U</span></div></div></div>`,
      left: id ? [{ icon: 'trash', cls: 'ghost', onClick: async () => { if (await UI.confirm('Excluir este mapa?', { danger: true })) { DB.del('facemaps', id); refresh(); } else return false; } }, { icon: 'print', cls: 'ghost', onClick: () => { Face.print(id); return false; } }] : [],
      actions: [{ label: 'Salvar mapa', cls: 'primary', onClick: mm => {
        const f = F.read(mm); const prodSel = $('[name=_prod]', mm)?.value; const q = num($('[name=_qtd]', mm)?.value);
        const saved = DB.put('facemaps', { ...fm, ...f, total: sum(fm.pontos, 'u') });
        if (prodSel && q > 0) Stock.saida(prodSel, { qtd: q, lote: f.lote, pacienteId: pid, motivo: 'Aplicação (mapa facial)', ref: saved.id, data: f.data });
        UI.toast('Mapa facial salvo'); refresh();
      } }] });
    const svg = $('#faceSvg', m);
    svg.addEventListener('click', e => {
      const g = e.target.closest('.pt');
      if (g) fm.pontos.splice(+g.dataset.i, 1);
      else { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const r = pt.matrixTransform(svg.getScreenCTM().inverse()); fm.pontos.push({ x: Math.round(r.x), y: Math.round(r.y), u: num($('[name=_u]', m).value) || 0 }); }
      $('#facePts', m).innerHTML = this.pts(fm.pontos); $('#faceTot', m).textContent = numBR(sum(fm.pontos, 'u')) + ' U';
    });
  },
  print(id) { const fm = DB.get('facemaps', id); const p = pac(fm.pacienteId); printDoc('Mapa de Aplicação', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Data:</b> ${fmtDate(fm.data)}<br><b>Produto:</b> ${esc(fm.produto || '—')} &nbsp; <b>Lote:</b> ${esc(fm.lote || '—')} &nbsp; <b>Diluição:</b> ${esc(fm.diluicao || '—')}<br><b>Região:</b> ${esc(fm.regiao || '—')} &nbsp; <b>Total:</b> ${numBR(fm.total ?? sum(fm.pontos, 'u'))} U</p><div style="text-align:center">${this.svg(fm.pontos).replace('class="face-svg"', 'style="width:320px;border:1px solid #ddd;border-radius:10px"').replace(/class="fl"/g, 'fill="none" stroke="#999" stroke-width="1.6"')}</div>${fm.obs ? `<p><b>Obs.:</b> ${esc(fm.obs)}</p>` : ''}`, { pacienteNome: p.nome }); },
};
PT.facial = p => {
  const fms = DB.all('facemaps').filter(f => f.pacienteId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  return `<div class="toolbar"><div class="grow muted small">Registre os pontos e as unidades de toxina, preenchedores e bioestimuladores aplicados em cada sessão — com produto e lote para rastreabilidade.</div><button class="btn primary" onclick="Face.edit('${p.id}')">${icon('plus', 18)} Nova sessão</button></div>
  ${fms.length ? `<div class="grid g3">${fms.map(f => `<div class="card" style="cursor:pointer" onclick="Face.edit('${p.id}','${f.id}')"><div class="bold">${fmtDate(f.data)} · ${numBR(f.total ?? sum(f.pontos, 'u'))} U</div><div class="muted small mb">${esc(f.produto || 'Produto não informado')}${f.lote ? ' · lote ' + esc(f.lote) : ''}</div>${Face.svg(f.pontos)}</div>`).join('')}</div>` : `<div class="card">${empty('Nenhuma sessão registrada.', 'face')}</div>`}`;
};
