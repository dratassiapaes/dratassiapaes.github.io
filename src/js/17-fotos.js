/* ---------- Fotos ---------- */
const Photos = {
  list: [], sel: new Set(), cat: 'Todas',
  CATS: ['Antes', 'Depois', 'Durante', 'Intraoral', 'Sorriso', 'Facial frontal', 'Facial perfil', 'Corporal', 'Raio-X / exame', 'Documento', 'Outros'],
  async load(pid) { this.list = (await DB.photosOf(pid)).sort((a, b) => b.data.localeCompare(a.data)); this.sel.clear(); this.draw(pid); },
  draw(pid) {
    const el = $('#photoGrid'); if (!el) return;
    const fl = this.cat === 'Todas' ? this.list : this.list.filter(f => f.categoria === this.cat);
    $('#photoCats').innerHTML = ['Todas', ...this.CATS.filter(c => this.list.some(f => f.categoria === c))].map(c => `<button class="${this.cat === c ? 'on' : ''}" onclick="Photos.cat='${c}';Photos.draw('${pid}')">${c}</button>`).join('');
    $('#cmpBtn').disabled = this.sel.size !== 2;
    if (!fl.length) { el.innerHTML = empty('Nenhuma foto. Use o botão acima para fotografar ou importar da galeria.', 'camera'); return; }
    let cur = '', html = '';
    fl.forEach(f => { if (f.data !== cur) { cur = f.data; html += `<div style="grid-column:1/-1" class="ag-day-title">${fmtDate(f.data)}</div>`; } html += `<div class="ph ${this.sel.has(f.id) ? 'sel' : ''}" onclick="Photos.tap('${pid}','${f.id}',event)"><img src="${f.img}" loading="lazy"><div class="cap">${esc(f.categoria)}${f.descricao ? ' · ' + esc(f.descricao) : ''}</div><div class="ck" onclick="event.stopPropagation();Photos.toggle('${pid}','${f.id}')">${this.sel.has(f.id) ? icon('check', 16, 3) : ''}</div></div>`; });
    el.innerHTML = html;
  },
  toggle(pid, id) { if (this.sel.has(id)) this.sel.delete(id); else { if (this.sel.size >= 2) this.sel.delete([...this.sel][0]); this.sel.add(id); } this.draw(pid); },
  tap(pid, id) { const fl = this.cat === 'Todas' ? this.list : this.list.filter(f => f.categoria === this.cat); this.view(pid, fl, fl.findIndex(f => f.id === id)); },
  async add(pid) {
    const files = await pickFiles('image/*', true); if (!files.length) return;
    UI.modal({ title: `Adicionar ${files.length} foto(s)`, size: 'sm', body: `<div class="form">${F.select('Categoria', 'categoria', this.CATS, 'Antes')}${F.input('Data', 'data', todayISO(), { type: 'date' })}${F.input('Descrição', 'descricao', '', { ph: 'Ex.: lábios, sorriso frontal...' })}</div>`,
      actions: [{ label: 'Salvar fotos', cls: 'primary', onClick: async m => { const f = F.read(m); UI.toast('Processando fotos...'); for (const file of files) { try { const img = await readImage(file); DB.put('photos', { pacienteId: pid, ...f, img }); } catch { UI.toast('Uma imagem não pôde ser lida', 'err'); } } setTimeout(() => this.load(pid), 300); UI.toast('Fotos salvas'); } }] });
  },
  view(pid, fl, i) {
    const v = document.createElement('div'); v.className = 'viewer';
    const draw = () => { const f = fl[i]; v.innerHTML = `<div class="vt"><button class="btn icon" data-a="x">${icon('x')}</button><div class="grow"><b>${esc(f.categoria)}</b> · ${fmtDate(f.data)}<div class="small" style="opacity:.7">${esc(f.descricao || '')}</div></div><button class="btn icon" data-a="dl">${icon('download')}</button><button class="btn icon" data-a="del">${icon('trash')}</button></div><div class="vi"><img src="${f.img}"></div><div class="vt" style="justify-content:center;padding-bottom:calc(14px + env(safe-area-inset-bottom))"><button class="btn icon" data-a="p" ${i ? '' : 'disabled'}>${icon('left')}</button><span>${i + 1} / ${fl.length}</span><button class="btn icon" data-a="n" ${i < fl.length - 1 ? '' : 'disabled'}>${icon('right')}</button></div>`; };
    v.onclick = async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'x') v.remove(); if (a === 'p' && i > 0) { i--; draw(); } if (a === 'n' && i < fl.length - 1) { i++; draw(); } if (a === 'dl') { const b = await (await fetch(fl[i].img)).blob(); downloadFile(`foto-${fl[i].data}.jpg`, b, 'image/jpeg'); } if (a === 'del' && await UI.confirm('Excluir esta foto?', { danger: true, ok: 'Excluir' })) { DB.del('photos', fl[i].id); v.remove(); setTimeout(() => this.load(pid), 200); } };
    let sx = 0; v.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true }); v.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) { if (dx < 0 && i < fl.length - 1) i++; else if (dx > 0 && i > 0) i--; draw(); } });
    draw(); document.body.appendChild(v);
  },
  compare() {
    const [a, b] = [...this.sel].map(id => this.list.find(f => f.id === id)).sort((x, y) => x.data.localeCompare(y.data));
    const m = UI.modal({ title: 'Comparar antes e depois', size: 'xl', body: `<div class="seg mb"><button class="on" data-m="lado">Lado a lado</button><button data-m="slider">Deslizar</button></div><div id="cmpBox"></div>`, actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => { const p = pac(a.pacienteId); printDoc('Comparativo Antes e Depois', `<p><b>Paciente:</b> ${esc(p.nome)}</p><div style="display:flex;gap:2%"><div style="flex:1;text-align:center"><b>${fmtDate(a.data)} — ${esc(a.categoria)}</b><img src="${a.img}" style="width:100%"></div><div style="flex:1;text-align:center"><b>${fmtDate(b.data)} — ${esc(b.categoria)}</b><img src="${b.img}" style="width:100%"></div></div>`, { semAssinatura: true }); } }] });
    const box = $('#cmpBox', m);
    const side = () => box.innerHTML = `<div class="cmp-side"><div><div class="l">${fmtDate(a.data)} · ${esc(a.categoria)}</div><img src="${a.img}"></div><div><div class="l">${fmtDate(b.data)} · ${esc(b.categoria)}</div><img src="${b.img}"></div></div>`;
    const slider = () => { box.innerHTML = `<div class="cmp"><img src="${b.img}"><div class="top" style="width:50%"><img src="${a.img}" style="width:${box.clientWidth}px;max-width:none"></div><div class="bar" style="left:50%"></div></div><input type="range" min="0" max="100" value="50" class="mt"><div class="btns small muted" style="justify-content:space-between"><span>◀ ${fmtDate(a.data)}</span><span>${fmtDate(b.data)} ▶</span></div>`; const rg = $('input', box); rg.oninput = () => { $('.top', box).style.width = rg.value + '%'; $('.bar', box).style.left = rg.value + '%'; }; };
    $$('[data-m]', m).forEach(btn => btn.onclick = () => { $$('[data-m]', m).forEach(x => x.classList.remove('on')); btn.classList.add('on'); btn.dataset.m === 'lado' ? side() : slider(); });
    side();
  },
};
PT.fotos = p => `<div class="toolbar"><div class="seg" id="photoCats"></div><div class="grow"></div><button class="btn" id="cmpBtn" disabled onclick="Photos.compare()">${icon('layers', 18)} Comparar (selecione 2)</button><button class="btn primary" onclick="Photos.add('${p.id}')">${icon('camera', 18)} Adicionar fotos</button></div>
  ${!p.usoImagem ? `<div class="alert warn">${icon('alert')}<div>Paciente <b>sem autorização de uso de imagem</b> para divulgação. Registro clínico permitido; para redes sociais, colha o termo em Documentos.</div></div>` : ''}
  <div class="photos" id="photoGrid"><div class="empty">Carregando...</div></div>`;
