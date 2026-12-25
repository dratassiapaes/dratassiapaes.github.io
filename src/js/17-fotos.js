/* ---------- Fotos clínicas: captura guiada, sessões, comparação e exportação ---------- */
ICONS.virar = '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 3v5h-5M4 21v-5h5"/><circle cx="12" cy="12" r="2.500"/>';
ICONS.alinhar = '<path d="M12 3v18M3 12h18"/><path d="m9.500 5.500 2.500-2.500 2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500"/>';
const FT_ANG = [
  ['frente', 'Frente', 'Rosto', 'Olhar no horizonte, cabelo preso, sem expressão.'], ['45d', '45° direito', 'Rosto', 'Lado direito do paciente mais visível, corpo e cabeça girados juntos.'], ['45e', '45° esquerdo', 'Rosto', 'Lado esquerdo do paciente mais visível, corpo e cabeça girados juntos.'],
  ['perfd', 'Perfil direito', 'Rosto', 'Só o lado direito visível, queixo na altura natural.'], ['perfe', 'Perfil esquerdo', 'Rosto', 'Só o lado esquerdo visível, queixo na altura natural.'], ['sorriso', 'Sorriso', 'Rosto', 'Sorriso largo, mesma distância da foto de frente.'],
  ['intraf', 'Intraoral frontal', 'Boca', 'Afastador posicionado, dentes em oclusão.'], ['intrad', 'Intraoral direita', 'Boca', 'Lateral direita em oclusão.'], ['intrae', 'Intraoral esquerda', 'Boca', 'Lateral esquerda em oclusão.'], ['intras', 'Arcada superior', 'Boca', 'Com espelho, arcada inteira no quadro.'], ['intrai', 'Arcada inferior', 'Boca', 'Com espelho, arcada inteira no quadro.'],
  ['corpof', 'Corpo frente', 'Corpo', 'Pés paralelos, braços afastados do tronco.'], ['corpoc', 'Corpo costas', 'Corpo', 'Pés paralelos, braços afastados do tronco.'], ['corpol', 'Corpo lateral', 'Corpo', 'Braços cruzados à frente, postura natural.'], ['detalhe', 'Detalhe', 'Corpo', 'Aproxime da área tratada e use a foto anterior como guia.']];
const ftAng = k => FT_ANG.find(a => a[0] === k);
const FT_LEG = { 'Facial frontal': 'frente', 'Sorriso': 'sorriso' };
/* Onde desenhar uma imagem para cobrir o quadro W×H, com ampliação e deslocamento (em fração do quadro). */
function ftCobrir(iw, ih, W, H, t) { const s = Math.max(W / iw, H / ih) * t.z, w = iw * s, h = ih * s; return { x: (W - w) / 2 + t.x * W, y: (H - h) / 2 + t.y * H, w, h }; }
/* Não deixa sobrar borda vazia. */
function ftPrende(iw, ih, asp, t) { t.z = Math.min(6, Math.max(1, t.z)); const r = ftCobrir(iw, ih, asp, 1, { ...t, x: 0, y: 0 }), mx = (r.w - asp) / 2 / asp, my = (r.h - 1) / 2; t.x = Math.min(mx, Math.max(-mx, t.x)); t.y = Math.min(my, Math.max(-my, t.y)); return t; }
const ftEstilo = (iw, ih, asp, t) => { const r = ftCobrir(iw, ih, asp, 1, t); return `left:${r.x / asp * 100}%;top:${r.y * 100}%;width:${r.w / asp * 100}%;height:${r.h * 100}%`; };
/* Gestos: um dedo move, dois ampliam, roda do mouse amplia. "aplica(dz, dx, dy, fx, fy)" recebe frações do quadro. */
function ftGestos(el, aplica) {
  const d = new Map(); el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,input')) return; d.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
  el.addEventListener('pointermove', e => {
    if (!d.has(e.pointerId)) return; const r = (e.target.closest?.('[data-quadro]') || $('[data-quadro]', el) || el).getBoundingClientRect(), old = [...d.values()].map(x => [...x]); d.set(e.pointerId, [e.clientX, e.clientY]); const nw = [...d.values()];
    if (nw.length === 1) return aplica(1, (nw[0][0] - old[0][0]) / r.width, (nw[0][1] - old[0][1]) / r.height, .5, .5, e);
    const c = l => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], dist = l => Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1, a = c(old), b = c(nw); aplica(dist(nw) / dist(old), (b[0] - a[0]) / r.width, (b[1] - a[1]) / r.height, (b[0] - r.left) / r.width, (b[1] - r.top) / r.height, e);
  });
  const fim = e => d.delete(e.pointerId); el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  el.addEventListener('wheel', e => { e.preventDefault(); const r = el.getBoundingClientRect(); aplica(e.deltaY < 0 ? 1.12 : 1 / 1.12, 0, 0, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e); }, { passive: false });
}
const ftMove = (t, dz, dx, dy, fx = .5, fy = .5) => { const z0 = t.z; t.z = Math.min(6, Math.max(.4, t.z * dz)); const k = t.z / z0; t.x = (t.x - (fx - .5)) * k + (fx - .5) + dx; t.y = (t.y - (fy - .5)) * k + (fy - .5) + dy; return t; };
const ftImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Imagem inválida')); i.src = src; });
const FT_GUIA = { l: '#fff', l2: '#fff', p1: 'transparent', p2: 'transparent', som: 'transparent', cab: 'transparent', cab2: '#fff', lab: 'transparent', iris: 'transparent', olho: 'transparent', roupa: 'transparent', txt: '#fff', pup: 'transparent' };
function ftSilhueta(a) {
  const s = (b, vb = CE_CAIXA.join(' ')) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${b}</svg>`, L = (d, o = 1) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity="${o}"/>`;
  const v = { frente: 'frente', sorriso: 'frente', perfd: 'perfilD', perfe: 'perfilE', corpof: 'corpoF', corpoc: 'corpoC' }[a];
  const regua = v && v.startsWith('corpo') ? '' : `<path d="M-42 161 H342" stroke="#ffd98a" stroke-width="1" stroke-dasharray="5 5"/>`;
  if (v) return s(ceArte(v, FT_GUIA) + regua + (/frente|sorriso/.test(a) ? '<path d="M150 6 V396" stroke="#ffd98a" stroke-width="1" stroke-dasharray="5 5"/>' : ''));
  if (a === '45d' || a === '45e') return s(`<g ${a === '45e' ? 'transform="matrix(-1 0 0 1 300 0)"' : ''}>${L('M196 60 C 222 82 232 112 230 140 C 229 152 224 160 226 170 C 230 184 236 196 234 216 C 233 236 228 252 224 270 C 220 296 214 322 196 336 C 178 348 158 342 140 326 C 112 304 96 276 88 236')}${L('M196 60 C 150 20 66 40 58 120 C 55 160 62 200 76 226', .8)}${L('M88 236 C 78 230 66 204 74 188 C 82 178 92 190 92 206', .8)}${L('M110 330 C 112 356 100 376 60 392 M176 344 C 176 366 184 382 214 394', .6)}${L('M200 150 C 206 176 222 196 216 212 C 210 220 196 220 190 214', .8)}${L('M136 162 C 146 152 164 152 174 164 C 162 172 146 172 136 162 M206 160 C 212 154 222 154 227 160', .8)}${L('M168 272 C 182 264 192 262 198 264 C 206 262 214 268 218 272 C 206 288 184 290 168 272', .8)}</g>${regua}`);
  if (a.startsWith('intra')) return s(a === 'intras' || a === 'intrai' ? L(a === 'intras' ? 'M60 270 C 50 120 110 50 200 50 C 290 50 350 120 340 270' : 'M60 30 C 50 180 110 250 200 250 C 290 250 350 180 340 30') + L(a === 'intras' ? 'M128 270 C 120 170 150 128 200 128 C 250 128 280 170 272 270' : 'M128 30 C 120 130 150 172 200 172 C 250 172 280 130 272 30', .7) : `<rect x="26" y="50" width="348" height="200" rx="96" fill="none" stroke="#fff" stroke-width="1.800"/><path d="M20 150 H380" stroke="#ffd98a" stroke-width="1.200" stroke-dasharray="6 6"/>${a === 'intraf' ? '<path d="M200 40 V260" stroke="#ffd98a" stroke-width="1.200" stroke-dasharray="6 6"/>' : ''}`, '0 0 400 300');
  return s('<rect x="20" y="50" width="260" height="300" rx="20" fill="none" stroke="#fff" stroke-width="1.500" stroke-dasharray="8 8"/><path d="M150 180v40M130 200h40" stroke="#fff" stroke-width="1.500"/>');
}

const Photos = {
  list: [], sel: new Set(), cat: 'Todas',
  CATS: ['Antes', 'Depois', 'Durante', 'Intraoral', 'Sorriso', 'Facial frontal', 'Facial perfil', 'Corporal', 'Raio-X / exame', 'Documento', 'Outros'],
  angDe: f => f.angulo || FT_LEG[f.categoria] || '',
  nomeDe(f) { return ftAng(this.angDe(f))?.[1] || f.categoria || 'Foto'; },
  chave(f) { return this.angDe(f) || 'c:' + (f.categoria || 'Outros'); },
  async load(pid) { this.list = (await DB.photosOf(pid)).sort((a, b) => b.data.localeCompare(a.data) || FT_ANG.findIndex(x => x[0] === this.angDe(a)) - FT_ANG.findIndex(x => x[0] === this.angDe(b))); this.sel = new Set([...this.sel].filter(i => this.list.some(f => f.id === i))); this.draw(pid); },
  filtra() { return this.cat === 'Todas' ? this.list : this.list.filter(f => this.chave(f) === this.cat); },
  draw(pid) {
    const el = $('#photoGrid'); if (!el) return;
    const ks = [...new Set(this.list.map(f => this.chave(f)))].sort((a, b) => ((FT_ANG.findIndex(x => x[0] === a) + 99) % 99) - ((FT_ANG.findIndex(x => x[0] === b) + 99) % 99)); if (this.cat !== 'Todas' && !ks.includes(this.cat)) this.cat = 'Todas';
    $('#photoCats').innerHTML = this.list.length ? [['Todas', 'Todas'], ...ks.map(k => [k, k.startsWith('c:') ? k.slice(2) : ftAng(k)[1]])].map(([k, l]) => `<button class="${this.cat === k ? 'on' : ''}" data-k="${esc(k)}">${esc(l)}</button>`).join('') : '';
    $$('#photoCats button').forEach(b => b.onclick = () => { this.cat = b.dataset.k; this.draw(pid); });
    const b = $('#cmpBtn'); b.disabled = this.list.length < 2; $('span', b).textContent = this.sel.size === 2 ? 'Comparar as 2 escolhidas' : 'Comparar antes e depois';
    const fl = this.filtra();
    if (!fl.length) { el.className = ''; el.innerHTML = `<div class="card">${empty('Ainda não há fotos deste paciente.<br>A câmera guiada mostra uma silhueta para repetir sempre o mesmo ângulo.', 'camera')}</div>`; return; }
    const g = {}; fl.forEach(f => (g[f.data] = g[f.data] || []).push(f)); el.className = '';
    el.innerHTML = Object.entries(g).map(([d, l]) => `<div class="ag-day-title">${fmtDate(d)} · ${l.length} foto${l.length > 1 ? 's' : ''}</div><div class="photos ft-g">${l.map(f => { const on = this.sel.has(f.id); return `<div class="ph ${on ? 'sel' : ''}" data-f="${f.id}" role="button" tabindex="0" aria-label="Abrir foto ${esc(this.nomeDe(f))}"><img src="${f.thumb || f.img}" loading="lazy" alt="">${/^(Antes|Depois|Durante)$/.test(f.categoria) ? `<span class="ft-tag">${f.categoria}</span>` : ''}<div class="cap"><b>${esc(this.nomeDe(f))}</b>${f.descricao ? '<br>' + esc(f.descricao) : ''}</div><button class="ft-ck ${on ? 'on' : ''}" data-ck="${f.id}" aria-label="Escolher para comparar"><i>${on ? icon('check', 16, 3) : ''}</i></button></div>`; }).join('')}</div>`).join('');
    el.onclick = e => { const c = e.target.closest('[data-ck]'); if (c) return this.toggle(pid, c.dataset.ck); const f = e.target.closest('[data-f]'); if (f) this.tap(pid, f.dataset.f); };
  },
  toggle(pid, id) { if (this.sel.has(id)) this.sel.delete(id); else { if (this.sel.size >= 2) this.sel.delete([...this.sel][0]); this.sel.add(id); } this.draw(pid); },
  tap(pid, id) { const fl = this.filtra(); this.view(pid, fl, fl.findIndex(f => f.id === id)); },

  /* ---- compressão e gravação ---- */
  comprimir(c) { let q = .86, s = c.toDataURL('image/jpeg', q); while (s.length > 480000 && q > .6) { q -= .08; s = c.toDataURL('image/jpeg', q); } if (s.length > 560000 && c.width > 700) { const k = document.createElement('canvas'); k.width = Math.round(c.width * .8); k.height = Math.round(c.height * .8); k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); return this.comprimir(k); } return s; },
  async deArquivo(file) { const url = URL.createObjectURL(file); try { const i = await ftImg(url), s = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return this.comprimir(c); } finally { URL.revokeObjectURL(url); } },
  async guardar(pid, img, meta) { const i = await ftImg(img), s = Math.min(1, 380 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return DB.put('photos', { pacienteId: pid, ...meta, img, thumb: c.toDataURL('image/jpeg', .72) }); },
  momento(pid) { return this.list.some(f => f.pacienteId === pid) ? 'Depois' : 'Antes'; },
  formMeta(f, comAng) { return `<div class="form">${F.select('Momento ou tipo', 'categoria', this.CATS, f.categoria, { col: 'c6' })}${F.input('Data', 'data', f.data, { type: 'date', col: 'c6' })}${comAng ? F.select('Ângulo', 'angulo', FT_ANG.map(a => [a[0], a[1]]), this.angDe(f), { empty: 'Não informado' }) : ''}${F.input('Descrição', 'descricao', f.descricao, { ph: 'Ex.: lábios, 15 dias após' })}</div>`; },
  async add(pid) {
    const files = await pickFiles('image/*', true); if (!files.length) return;
    UI.modal({ title: files.length > 1 ? `Importar ${files.length} fotos` : 'Importar foto', size: 'sm', body: this.formMeta({ categoria: this.momento(pid), data: todayISO() }, true),
      actions: [{ label: 'Salvar fotos', cls: 'primary', onClick: async m => { const f = F.read(m); if (!f.data) { UI.toast('Informe a data', 'err'); return false; } if (m._indo) return false; m._indo = true; UI.toast('Preparando as fotos...'); let ok = 0; for (const file of files) { try { await this.guardar(pid, await this.deArquivo(file), f); ok++; } catch { UI.toast(`Não foi possível ler ${file.name}`, 'err'); } } await this.load(pid); if (ok) UI.toast(ok > 1 ? `${ok} fotos salvas` : 'Foto salva'); } }] });
  },
  editar(pid, f, depois) { UI.modal({ title: 'Dados da foto', size: 'sm', body: this.formMeta(f, true), actions: [{ label: 'Salvar', cls: 'primary', onClick: async m => { const d = F.read(m); if (!d.data) { UI.toast('Informe a data', 'err'); return false; } Object.assign(f, d); DB.put('photos', f); await this.load(pid); depois?.(); UI.toast('Foto atualizada'); } }] }); },
  async excluir(f) { const n = DB.all('facemaps').filter(x => (x.fotos || []).includes(f.id)).length; if (!(await UI.confirm(`Excluir esta foto (${esc(this.nomeDe(f))}, ${fmtDate(f.data)})? Ela sai de todos os aparelhos e não pode ser recuperada.${n ? '<br><br><b>Atenção:</b> ela é a base de um mapa de aplicação.' : ''}`, { danger: true, ok: 'Excluir foto' }))) return false; DB.del('photos', f.id); UI.toast('Foto excluída'); return true; },

  view(pid, fl, i) {
    const v = document.createElement('div'); v.className = 'viewer'; let t = { z: 1, x: 0, y: 0 };
    const poe = () => { const im = $('.vi img', v); if (im) im.style.transform = `translate(${t.x * 100}%,${t.y * 100}%) scale(${t.z})`; };
    const anda = n => { if (i + n >= 0 && i + n < fl.length) { i += n; t = { z: 1, x: 0, y: 0 }; draw(); } };
    const draw = () => { const f = fl[i]; v.innerHTML = `<div class="vt"><button class="btn icon" data-a="x" aria-label="Fechar">${icon('x')}</button><div class="grow"><b>${esc(this.nomeDe(f))}</b> · ${fmtDate(f.data)}<div class="small" style="opacity:.75">${esc([f.categoria, f.descricao].filter(Boolean).join(' · '))}</div></div><button class="btn icon" data-a="ed" aria-label="Editar dados">${icon('edit')}</button><button class="btn icon" data-a="dl" aria-label="Baixar">${icon('download')}</button><button class="btn icon" data-a="del" aria-label="Excluir">${icon('trash')}</button></div><div class="vi" style="overflow:hidden"><img src="${f.img}" alt="" draggable="false"></div><div class="vt" style="justify-content:center;padding-bottom:calc(14px + env(safe-area-inset-bottom))"><button class="btn icon" data-a="p" aria-label="Anterior" ${i ? '' : 'disabled'}>${icon('left')}</button><span>${i + 1} de ${fl.length}</span><button class="btn icon" data-a="n" aria-label="Próxima" ${i < fl.length - 1 ? '' : 'disabled'}>${icon('right')}</button></div>`;
      let sx = 0, sy = 0; const vi = $('.vi', v); ftGestos(vi, (dz, dx, dy, fx, fy) => { if (dz === 1 && t.z <= 1.01) return; ftMove(t, dz, dx, dy, fx, fy); if (t.z <= 1) t = { z: 1, x: 0, y: 0 }; poe(); });
      vi.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; }); vi.addEventListener('pointerup', e => { const dx = e.clientX - sx; if (t.z <= 1.01 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - sy)) anda(dx < 0 ? 1 : -1); }); vi.addEventListener('dblclick', () => { t = t.z > 1 ? { z: 1, x: 0, y: 0 } : { z: 2.5, x: 0, y: 0 }; poe(); }); };
    v.onclick = async e => { const a = e.target.closest('[data-a]')?.dataset.a, f = fl[i]; if (a === 'x') v.remove(); if (a === 'p') anda(-1); if (a === 'n') anda(1); if (a === 'ed') this.editar(pid, f, draw); if (a === 'dl') { const b = await (await fetch(f.img)).blob(); downloadFile(`foto-${f.data}.jpg`, b, 'image/jpeg'); } if (a === 'del' && await this.excluir(f)) { v.remove(); setTimeout(() => this.load(pid), 200); } };
    draw(); document.body.appendChild(v);
  },

  /* ================= Câmera guiada ================= */
  async capturar(pid, angIni) {
    await this.load(pid); const p = pac(pid);
    const C = { ang: angIni || 'frente', guia: 'sil', op: .5, lado: 'environment', fotos: [], rev: null, stream: null, semCam: false };
    const v = document.createElement('div'); v.className = 'viewer ft-cam'; document.body.appendChild(v);
    const asp = () => C.ang.startsWith('intra') ? 4 / 3 : 3 / 4, anterior = () => this.list.find(f => this.angDe(f) === C.ang);
    const para = () => { C.stream?.getTracks().forEach(t => t.stop()); C.stream = null; };
    const liga = async () => {
      para(); if (!navigator.mediaDevices?.getUserMedia) { C.semCam = true; return; }
      try { C.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: C.lado, width: { ideal: 1920 }, height: { ideal: 1440 } } }); C.semCam = false; if (!v.isConnected) para(); } catch (e) { C.semCam = true; C.erro = e?.name === 'NotAllowedError' ? 'O acesso direto à câmera não foi permitido.' : ''; }
    };
    const poeGuia = () => { const g = $('.ft-guia', v); if (!g) return; const a = anterior(); g.style.opacity = C.op; g.innerHTML = C.guia === 'ant' && a ? `<img src="${a.img}" alt="">` : C.guia === 'nada' ? '' : ftSilhueta(C.ang); g.classList.toggle('foto', C.guia === 'ant' && !!a); };
    const draw = () => {
      const a = ftAng(C.ang), ant = anterior(), feito = k => C.fotos.some(f => f.ang === k); if (C.guia === 'ant' && !ant) C.guia = 'sil';
      v.innerHTML = `<div class="vt"><button class="btn icon" data-a="x" aria-label="Fechar">${icon('x')}</button><div class="grow"><b>${a[1]}</b><div class="small ft-dica">${C.rev ? 'Arraste e amplie para encaixar na guia.' : a[3]}</div></div>${!C.rev && !C.semCam ? `<button class="btn icon" data-a="virar" aria-label="Trocar câmera">${icon('virar')}</button>` : ''}${C.fotos.length ? `<button class="btn ft-fim" data-a="fim">${icon('check', 18)} Concluir (${C.fotos.length})</button>` : ''}</div>
        <div class="ft-meio"><div class="ft-quadro" data-quadro style="aspect-ratio:${asp()};--asp:${asp()}">${C.rev ? `<img class="ft-rev" src="${C.rev.src}" alt="" draggable="false">` : C.semCam ? `<div class="ft-sem">${icon('camera', 40, 1.4)}<p>${C.erro || 'A câmera ao vivo não está disponível aqui.'}<br>Tire a foto com a câmera do aparelho e encaixe na guia.</p></div>` : '<video autoplay playsinline muted></video>'}<div class="ft-guia"></div></div></div>
        <div class="ft-pe"><div class="ft-op"><div class="seg">${[['sil', 'Silhueta'], ...(ant ? [['ant', 'Foto anterior']] : []), ['nada', 'Sem guia']].map(([k, l]) => `<button data-g="${k}" class="${C.guia === k ? 'on' : ''}">${l}</button>`).join('')}</div>${C.guia !== 'nada' ? `<label class="ft-tr"><span>Transparência</span><input type="range" min="10" max="90" value="${100 - C.op * 100}" aria-label="Transparência da guia"></label>` : ''}</div>
        ${C.rev ? `<div class="ft-ac"><button class="btn" data-a="refazer">${icon('refresh', 18)} Refazer</button><button class="btn primary" data-a="usar">${icon('check', 18)} Usar esta foto</button></div>` : `<div class="ft-tira">${FT_ANG.map((x, i) => `${i && FT_ANG[i - 1][2] !== x[2] ? '<i></i>' : ''}<button data-ang="${x[0]}" class="${x[0] === C.ang ? 'on' : ''}">${feito(x[0]) ? icon('check', 15, 3) : ''}${x[1]}</button>`).join('')}</div><div class="ft-ac">${C.semCam ? `<button class="btn primary" data-a="nativa">${icon('camera', 20)} Abrir câmera</button><button class="btn" data-a="galeria">${icon('image', 18)} Galeria</button>` : `<button class="ft-disp" data-a="tirar" aria-label="Fotografar"></button>`}</div>`}</div>`;
      poeGuia(); $('.ft-tira .on', v)?.scrollIntoView({ inline: 'center', block: 'nearest' });
      const vid = $('video', v); if (vid && C.stream) { vid.srcObject = C.stream; vid.style.transform = C.lado === 'user' ? 'scaleX(-1)' : ''; vid.play().catch(() => {}); }
      if (C.rev) { const q = $('.ft-quadro', v), im = $('.ft-rev', v), poe = () => { ftPrende(C.rev.w, C.rev.h, asp(), C.rev.t); im.style.cssText = ftEstilo(C.rev.w, C.rev.h, asp(), C.rev.t); }; poe(); ftGestos(q, (...a) => { ftMove(C.rev.t, ...a); poe(); }); }
      const r = $('input[type=range]', v); if (r) r.oninput = () => { C.op = (100 - r.value) / 100; $('.ft-guia', v).style.opacity = C.op; };
    };
    const revisar = async src => { const i = await ftImg(src); C.rev = { src, el: i, w: i.naturalWidth, h: i.naturalHeight, t: { z: 1, x: 0, y: 0 } }; draw(); };
    const fechar = () => { para(); v.remove(); };
    v.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (b.dataset.g) { C.guia = b.dataset.g; return draw(); }
      if (b.dataset.ang) { C.ang = b.dataset.ang; C.guia = anterior() && C.guia !== 'nada' ? 'ant' : C.guia === 'ant' ? 'sil' : C.guia; return draw(); }
      if (a === 'x') { if (C.fotos.length && !(await UI.confirm(`Sair sem salvar ${C.fotos.length} foto(s) desta sessão?`, { danger: true, ok: 'Sair sem salvar' }))) return; return fechar(); }
      if (a === 'virar') { C.lado = C.lado === 'user' ? 'environment' : 'user'; await liga(); return draw(); }
      if (a === 'tirar') { const vid = $('video', v); if (!vid?.videoWidth) return UI.toast('A câmera ainda está abrindo', 'err'); const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0); return revisar(c.toDataURL('image/jpeg', .95)); }
      if (a === 'nativa' || a === 'galeria') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (a === 'nativa') i.setAttribute('capture', 'environment'); i.style.display = 'none'; v.appendChild(i); i.onchange = async () => { const f = i.files[0]; if (f) try { await revisar(await this.deArquivo(f)); } catch { UI.toast('Não foi possível ler a foto', 'err'); } }; i.click(); return; }
      if (a === 'refazer') { C.rev = null; return draw(); }
      if (a === 'usar') {
        const R = C.rev, k = asp(), H = Math.min(k < 1 ? 1600 : 1200, Math.round(Math.min(R.h, R.w / k) / R.t.z)) || 800, W = Math.round(H * k), c = document.createElement('canvas'); c.width = W; c.height = H; const d = ftCobrir(R.w, R.h, W, H, R.t); c.getContext('2d').drawImage(R.el, d.x, d.y, d.w, d.h);
        C.fotos = C.fotos.filter(f => f.ang !== C.ang || C.ang === 'detalhe'); C.fotos.push({ ang: C.ang, img: this.comprimir(c) }); C.rev = null;
        const g = FT_ANG.filter(x => x[2] === ftAng(C.ang)[2]), prox = g.slice(g.findIndex(x => x[0] === C.ang) + 1).find(x => !C.fotos.some(f => f.ang === x[0])); if (prox) { C.ang = prox[0]; if (anterior() && C.guia !== 'nada') C.guia = 'ant'; else if (C.guia === 'ant') C.guia = 'sil'; } return draw();
      }
      if (a === 'fim') UI.modal({ title: `Salvar ${C.fotos.length} foto(s) de ${esc((p?.nome || '').split(' ')[0])}`, size: 'sm', body: this.formMeta({ categoria: this.momento(pid), data: todayISO() }), actions: [{ label: 'Continuar fotografando', cls: 'ghost' }, { label: 'Salvar', cls: 'primary', onClick: async m => { const f = F.read(m); if (!f.data) { UI.toast('Informe a data', 'err'); return false; } if (m._indo) return false; m._indo = true; for (const x of C.fotos) await this.guardar(pid, x.img, { ...f, angulo: x.ang }); fechar(); await this.load(pid); UI.toast('Fotos salvas'); } }] });
    };
    if (anterior()) C.guia = 'ant'; draw(); await liga(); if (v.isConnected) draw();
  },

  /* ================= Comparação ================= */
  async compare() {
    if (this.list.length < 2) return UI.toast('São necessárias duas fotos para comparar', 'err');
    const cron = [...this.list].sort((x, y) => x.data.localeCompare(y.data) || (x.atualizadoEm || '').localeCompare(y.atualizadoEm || '')), porAng = {}; cron.forEach(f => (porAng[this.chave(f)] = porAng[this.chave(f)] || []).push(f));
    const pares = Object.entries(porAng).filter(([, l]) => l.length > 1), par = l => [l.find(f => f.categoria === 'Antes') || l[0], [...l].reverse().find(f => f.categoria === 'Depois') || l[l.length - 1]];
    let a, b, pid; if (this.sel.size === 2) [a, b] = [...this.sel].map(i => cron.find(f => f.id === i)).sort((x, y) => cron.indexOf(x) - cron.indexOf(y)); else { const l = pares.find(([k]) => k === this.cat)?.[1] || pares[0]?.[1] || [cron[0], cron[cron.length - 1]];[a, b] = par(l); if (a === b) [a, b] = [l[0], l[l.length - 1]]; }
    pid = a.pacienteId; const K = { modo: 'slider', t: { z: 1, x: 0, y: 0 }, adj: { z: 1, x: 0, y: 0 }, alinhar: false, pos: 50 }; let ia, ib, asp = .75;
    const m = UI.modal({ title: 'Antes e depois', size: 'xl ft-mod', body: '<div data-top></div><div data-box class="ft-box"></div><div data-pe></div>', actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => { const p = pac(pid); printDoc('Comparativo Antes e Depois', `<p><b>Paciente:</b> ${esc(p.nome)}</p><div style="display:flex;gap:2%">${[a, b].map(f => `<div style="flex:1;text-align:center"><b>${fmtDate(f.data)} · ${esc(this.nomeDe(f))}</b><img src="${f.img}" style="width:100%"></div>`).join('')}</div>`, { semAssinatura: true }); } }, { label: 'Criar imagem', icon: 'image', cls: 'primary', keep: true, onClick: () => this.exportar(pid, { a, b, ia, ib, asp, ta: { ...K.t }, tb: tb() }) }] });
    const tb = () => ({ z: K.t.z * K.adj.z, x: K.t.x + K.adj.x * K.t.z, y: K.t.y + K.adj.y * K.t.z });
    const poe = () => { if (!ia) return; $$('[data-i=a]', m).forEach(x => x.style.cssText = ftEstilo(ia.naturalWidth, ia.naturalHeight, asp, K.t)); $$('[data-i=b]', m).forEach(x => x.style.cssText = ftEstilo(ib.naturalWidth, ib.naturalHeight, asp, tb())); const c = $('.ft-cima', m); if (c) { c.style.clipPath = `inset(0 ${100 - K.pos}% 0 0)`; c.style.opacity = K.alinhar ? .5 : 1; if (K.alinhar) c.style.clipPath = 'none'; $('.ft-barra', m).style.left = K.pos + '%'; $('.ft-barra', m).hidden = K.alinhar; $('.ft-alca', m).setAttribute('aria-valuenow', Math.round(K.pos)); } const z = $('[data-z]', m); if (z) z.textContent = Math.round(K.t.z * 100) + '%'; };
    const topo = () => {
      const op = s => cron.map(f => `<option value="${f.id}" ${f === s ? 'selected' : ''}>${fmtDate(f.data)} · ${esc(this.nomeDe(f))}${/Antes|Depois|Durante/.test(f.categoria) ? ' · ' + f.categoria : ''}</option>`).join('');
      $('[data-top]', m).innerHTML = `${pares.length > 1 ? `<div class="ce-abas mb">${pares.map(([k]) => `<button data-par="${esc(k)}" class="${this.chave(a) === k && this.chave(b) === k ? 'on' : ''}">${esc(k.startsWith('c:') ? k.slice(2) : ftAng(k)[1])}</button>`).join('')}</div>` : ''}<div class="ft-sels"><select data-s="a" aria-label="Foto de antes">${op(a)}</select><select data-s="b" aria-label="Foto de depois">${op(b)}</select></div>`;
      $$('[data-s]', m).forEach(s => s.onchange = () => { const f = cron.find(x => x.id === s.value); if (s.dataset.s === 'a') a = f; else b = f; abre(); });
      $$('[data-par]', m).forEach(x => x.onclick = () => { [a, b] = par(porAng[x.dataset.par]); if (a === b) [a, b] = [porAng[x.dataset.par][0], porAng[x.dataset.par].at(-1)]; abre(); });
    };
    const corpo = () => {
      const et = (f, l) => `<span class="ft-et">${l} · ${fmtDate(f.data)}</span>`, im = (f, k) => `<img data-i="${k}" src="${f.img}" alt="" draggable="false">`, box = $('[data-box]', m), q = h => `<div class="ft-q" data-quadro style="aspect-ratio:${asp};--asp:${asp}">${h}</div>`;
      box.className = 'ft-box ' + K.modo; box.innerHTML = K.modo === 'lado' ? q(im(a, 'a') + et(a, 'Antes')) + q(im(b, 'b') + et(b, 'Depois')) : q(im(b, 'b') + `<div class="ft-cima">${im(a, 'a')}</div><div class="ft-barra"><button class="ft-alca" role="slider" aria-label="Mover divisória" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">${icon('left', 16, 2.6)}${icon('right', 16, 2.6)}</button></div>` + et(a, 'Antes') + et(b, 'Depois').replace('ft-et', 'ft-et d'));
      const mexe = (dz, dx, dy, fx, fy) => { if (K.alinhar) { ftMove(K.adj, dz, dx / K.t.z, dy / K.t.z); } else { ftMove(K.t, dz, dx, dy, fx, fy); ftPrende(ia.naturalWidth, ia.naturalHeight, asp, K.t); } poe(); };
      $$('.ft-q', box).forEach(el => {
        if (K.modo === 'slider') { const alca = $('.ft-alca', el); alca.onkeydown = e => { const d = { ArrowLeft: -3, ArrowRight: 3 }[e.key]; if (d) { K.pos = Math.max(0, Math.min(100, K.pos + d)); poe(); e.preventDefault(); } }; el.addEventListener('pointerdown', e => { if (K.alinhar) return; const alvo = e.target.closest('.ft-alca'); if (alvo) { e.preventDefault(); const mv = ev => vai(ev); alca.setPointerCapture(e.pointerId); alca.onpointermove = mv; alca.onpointerup = alca.onpointercancel = () => alca.onpointermove = null; } }); const vai = e => { const r = el.getBoundingClientRect(); K.pos = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); poe(); };
          ftGestos(el, (dz, dx, dy, fx, fy, e) => { if (dz === 1 && !K.alinhar && (K.t.z <= 1.01)) return vai(e); mexe(dz, dx, dy, fx, fy); }); el.addEventListener('click', e => { if (!K.alinhar && K.t.z <= 1.01 && !e.target.closest('.ft-alca')) vai(e); }); }
        else ftGestos(el, mexe);
      });
      $('[data-pe]', m).innerHTML = `<div class="ft-ctl"><div class="seg"><button data-m="slider" class="${K.modo === 'slider' ? 'on' : ''}">Deslizar</button><button data-m="lado" class="${K.modo === 'lado' ? 'on' : ''}">Lado a lado</button></div><div class="btns"><button class="btn icon" data-zz="0.8" aria-label="Diminuir"><b>−</b></button><button class="btn ghost ce-z" data-zz="0" data-z aria-label="Voltar ao tamanho inteiro">100%</button><button class="btn icon" data-zz="1.25" aria-label="Ampliar"><b>+</b></button><button class="btn ${K.alinhar ? 'ce-on' : ''}" data-al>${icon('alinhar', 18)} ${K.alinhar ? 'Pronto' : 'Alinhar'}</button></div></div><div class="muted small center">${K.alinhar ? 'Arraste e amplie: só a foto de <b>depois</b> se move, até encaixar na de antes.' : K.modo === 'slider' ? 'Arraste a divisória. Use dois dedos para ampliar as duas fotos juntas.' : 'As duas fotos ampliam e se movem juntas.'}</div>`;
      $$('[data-m]', m).forEach(x => x.onclick = () => { K.modo = x.dataset.m; corpo(); }); $$('[data-zz]', m).forEach(x => x.onclick = () => { const z = +x.dataset.zz; if (!z) { K.t = { z: 1, x: 0, y: 0 }; if (K.alinhar) K.adj = { z: 1, x: 0, y: 0 }; poe(); } else mexe(z, 0, 0, .5, .5); }); $('[data-al]', m).onclick = () => { K.alinhar = !K.alinhar; corpo(); };
      poe();
    };
    const abre = async () => { K.t = { z: 1, x: 0, y: 0 }; K.adj = { z: 1, x: 0, y: 0 }; K.alinhar = false; [ia, ib] = await Promise.all([ftImg(a.img), ftImg(b.img)]); asp = Math.min(1.6, Math.max(.6, ia.naturalWidth / ia.naturalHeight)); topo(); corpo(); };
    try { await abre(); } catch { UI.close(m); UI.toast('Não foi possível abrir uma das fotos', 'err'); }
  },

  /* ================= Autorização de uso de imagem ================= */
  autorizado: p => !!(p?.autorizaImagem?.data && !p.autorizaImagem.revogadaEm),
  autorizar(pid) {
    const p = pac(pid), c = S().clinica, quem = p.responsavel ? `Eu, ${p.responsavel}, responsável por ${p.nome}` : `Eu, ${p.nome}`;
    const base = `${quem}${p.responsavel ? (p.responsavelCpf ? `, CPF ${p.responsavelCpf}` : '') : p.cpf ? `, CPF ${p.cpf}` : ''}, autorizo ${c.nome} a produzir imagens comparativas de antes e depois com as fotografias feitas durante o tratamento.`, mais = d => base + '\n\n' + (d ? 'Autorizo também a publicação dessas imagens em redes sociais e materiais de divulgação, sem o meu nome.' : 'Esta autorização não inclui publicação em redes sociais nem em materiais de divulgação.') + '\n\nPosso cancelar esta autorização a qualquer momento, avisando a clínica.';
    return new Promise(res => {
      let ok = false; const m = UI.modal({ title: 'Autorização de uso de imagem', onClose: () => { if (!ok) res(false); }, body: `<div class="form">${F.check('Inclui redes sociais e divulgação', 'divulgacao', false)}${F.textarea('Texto que o paciente vai assinar (você pode editar)', 'texto', mais(false), { rows: 9 })}</div>`, actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Assinar', cls: 'primary', icon: 'pen', onClick: async () => { const f = F.read(m); if (!f.texto) { UI.toast('O texto está vazio', 'err'); return false; } const sig = await signaturePad(`Assinatura de ${esc(p.responsavel || p.nome)}`); if (!sig) return false; const q = pac(pid), em = new Date().toISOString();
        q.autorizaImagem = { data: todayISO(), assinadaEm: em, divulgacao: f.divulgacao, texto: f.texto, assinatura: sig }; q.usoImagem = f.divulgacao; DB.put('patients', q); DB.put('documents', { pacienteId: pid, data: todayISO(), tipo: 'Autorização', titulo: 'Autorização de uso de imagem', texto: f.texto, assinatura: sig, assinadoEm: em }); ok = true; UI.toast('Autorização registrada'); res(true); refresh(); } }] });
      $('[name=divulgacao]', m).onchange = e => { const t = $('[name=texto]', m); if (t.value.trim() === mais(!e.target.checked).trim() || !t.dataset.ed) t.value = mais(e.target.checked); }; $('[name=texto]', m).oninput = e => e.target.dataset.ed = 1;
    });
  },
  verAut(pid) { const p = pac(pid), a = p.autorizaImagem; UI.modal({ title: 'Autorização de uso de imagem', body: `<p class="prewrap" style="margin-top:0">${esc(a.texto || '')}</p><div class="muted small">Assinada em ${fmtDate(a.data)} · ${a.divulgacao ? 'inclui redes sociais e divulgação' : 'não inclui redes sociais'}</div>${a.assinatura ? `<img class="sig-img mt" src="${a.assinatura}" alt="Assinatura">` : ''}`, left: [{ label: 'Cancelar autorização', cls: 'ghost err-t', onClick: async () => { if (!(await UI.confirm('O paciente cancelou a autorização? O app deixa de criar imagens comparativas. O documento assinado continua guardado.', { danger: true, ok: 'Sim, cancelar', title: 'Cancelar autorização' }))) return false; const q = pac(pid); q.autorizaImagem = { ...q.autorizaImagem, revogadaEm: todayISO() }; q.usoImagem = false; DB.put('patients', q); refresh(); UI.toast('Autorização cancelada'); } }], actions: [{ label: 'Fechar', cls: 'primary' }] }); },

  /* ================= Imagem comparativa ================= */
  async exportar(pid, d) {
    const falta = () => !this.autorizado(pac(pid));
    if (falta()) { if (!(await UI.confirm(`Para criar a imagem de antes e depois é preciso a autorização de uso de imagem de <b>${esc(pacNome(pid))}</b>, com data e assinatura.`, { ok: 'Colher assinatura agora', title: 'Falta a autorização' }))) return; await this.autorizar(pid); if (falta()) return; }
    const p = pac(pid), c = S().clinica; let logo = null; try { const l = c.logoCompleto || c.logo; if (l) logo = await ftImg(l); } catch {}
    const rosto = !/^(intra|corpo|c:)/.test(this.chave(d.a)), T = [{ x: .5, y: rosto && this.angDe(d.a).startsWith('perf') ? .4 : .4 }, { x: .5, y: .4 }], O = { tarja: rosto, tam: 70, rot: true };
    const W = 1600, M = 40, G = 16, w = (W - 2 * M - G) / 2, h = Math.round(w / d.asp), rod = 250, H = M + h + rod, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'ft-cv'; const x = cv.getContext('2d');
    const bw = () => w * O.tam / 100, bh = () => bw() * .2;
    const desenha = () => {
      x.fillStyle = '#fffdfa'; x.fillRect(0, 0, W, H);
      [[d.a, d.ia, d.ta], [d.b, d.ib, d.tb]].forEach(([f, im, t], i) => {
        const X = M + i * (w + G), r = ftCobrir(im.naturalWidth, im.naturalHeight, w, h, t); x.save(); x.beginPath(); x.rect(X, M, w, h); x.clip(); x.fillStyle = '#efe7dc'; x.fillRect(X, M, w, h); x.drawImage(im, X + r.x, M + r.y, r.w, r.h); if (O.tarja) { x.fillStyle = '#17120e'; x.fillRect(X + T[i].x * w - bw() / 2, M + T[i].y * h - bh() / 2, bw(), bh()); } x.restore();
        x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#6b5848'; if (O.rot) { x.font = '600 34px Optima, Georgia, serif'; x.fillText(i ? 'DEPOIS' : 'ANTES', X + w / 2, M + h + 50); } x.font = '26px -apple-system, "Segoe UI", Arial, sans-serif'; x.fillStyle = '#8f8174'; x.fillText(fmtDate(f.data), X + w / 2, M + h + (O.rot ? 86 : 56));
      });
      if (logo) { const s = Math.min(420 / logo.naturalWidth, 130 / logo.naturalHeight), lw = logo.naturalWidth * s, lh = logo.naturalHeight * s; x.drawImage(logo, (W - lw) / 2, H - lh - 22, lw, lh); } else { x.fillStyle = '#6b5848'; x.font = '600 40px Georgia, serif'; x.fillText(c.nome, W / 2, H - 60); }
    };
    const m = UI.modal({ title: 'Imagem de antes e depois', size: 'lg', body: `${p.autorizaImagem.divulgacao ? '' : `<div class="alert warn">${icon('alert')}<div>A autorização assinada <b>não inclui redes sociais</b>. Use esta imagem só no atendimento ou para entregar ao paciente.</div></div>`}<div data-cv class="ft-pv"></div><div class="ft-ctl mt">${F.check('Tarja nos olhos', 'tarja', O.tarja)}<label class="ft-tr" data-tm ${O.tarja ? '' : 'hidden'}><span>Tamanho da tarja</span><input type="range" min="25" max="100" value="${O.tam}"></label>${F.check('Escrever “antes” e “depois”', 'rot', true)}</div><div class="muted small" data-dica ${O.tarja ? '' : 'hidden'}>Arraste cada tarja até cobrir os olhos e confira antes de salvar. A posição não é automática.</div>`,
      actions: [{ label: 'Salvar ou compartilhar', cls: 'primary', icon: 'download', keep: true, onClick: () => { if (falta()) return UI.toast('A autorização foi cancelada', 'err'); cv.toBlob(b => downloadFile(`antes-e-depois-${d.b.data}.jpg`, b, 'image/jpeg'), 'image/jpeg', .92); } }] });
    $('[data-cv]', m).appendChild(cv); let pega = null; const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const sob = ([px, py]) => { if (!O.tarja) return null; const i = px > W / 2 ? 1 : 0, X = M + i * (w + G) + T[i].x * w, Y = M + T[i].y * h; return Math.abs(px - X) < bw() / 2 + 40 && Math.abs(py - Y) < bh() / 2 + 60 ? { i, ox: px - X, oy: py - Y } : null; };
    cv.addEventListener('touchstart', e => { const t = e.touches[0]; if (sob(pos(t))) e.preventDefault(); }, { passive: false });
    cv.onpointerdown = e => { pega = sob(pos(e)); if (pega) cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (!pega) return; const [px, py] = pos(e); T[pega.i].x = Math.min(1, Math.max(0, (px - pega.ox - M - pega.i * (w + G)) / w)); T[pega.i].y = Math.min(1, Math.max(0, (py - pega.oy - M) / h)); desenha(); }; cv.onpointerup = cv.onpointercancel = () => pega = null;
    $('[name=tarja]', m).onchange = e => { O.tarja = e.target.checked; $('[data-tm]', m).hidden = $('[data-dica]', m).hidden = !O.tarja; desenha(); }; $('[name=rot]', m).onchange = e => { O.rot = e.target.checked; desenha(); }; $('[data-tm] input', m).oninput = e => { O.tam = +e.target.value; desenha(); };
    desenha();
  },
};
PT.fotos = p => {
  const a = p.autorizaImagem, ok = Photos.autorizado(p);
  return `<div class="toolbar ft-tb"><div class="grow">${ok ? `<button class="btn sm ghost ft-aut" onclick="Photos.verAut('${p.id}')">${icon('shield', 18)} Uso de imagem autorizado em ${fmtDate(a.data)}</button>` : ''}</div><button class="btn" id="cmpBtn" disabled onclick="Photos.compare()">${icon('layers', 18)} <span>Comparar antes e depois</span></button><button class="btn" onclick="Photos.add('${p.id}')">${icon('image', 18)} Importar</button><button class="btn primary" onclick="Photos.capturar('${p.id}')">${icon('camera', 18)} Fotografar</button></div>
  ${ok ? '' : `<div class="alert warn ce-rasc">${icon('alert')}<div class="grow">${a?.revogadaEm ? `Autorização de uso de imagem <b>cancelada em ${fmtDate(a.revogadaEm)}</b>.` : p.usoImagem ? 'O cadastro indica que o paciente autoriza o uso de imagem, mas <b>falta a assinatura com data</b>.' : 'Paciente <b>sem autorização de uso de imagem</b>.'} O registro clínico continua liberado; criar imagem de antes e depois, não.</div><button class="btn sm" onclick="Photos.autorizar('${p.id}')">${icon('pen', 16)} Colher assinatura</button></div>`}
  <div class="ce-abas mb" id="photoCats"></div><div id="photoGrid"><div class="empty">Carregando...</div></div>`;
};
