/* ---------- Odontograma ----------
   Dados em paciente.odontograma[n] = { faces: {V:'carie'...}, status, obs, marks? }
   - status: campo original (uma situação por dente), continua sendo gravado.
   - marks (novo, opcional): várias situações por dente, { canal:'ok', coroa:'plan', periapical:'c' } (c = condição, plan = a realizar, ok = realizado).
   Histórico em paciente.odoHist = [{ n, d: data, a: antes, b: depois, em: última mudança do dia, por: quem marcou }] (um registro por dente e por dia; em e por são opcionais). */
Object.assign(ICONS, {
  odUndo: '<path d="M8 5 3.5 9.5 8 14"/><path d="M4 9.5h10a6 6 0 0 1 0 12h-3"/>',
  odErase: '<path d="m8.5 19.5-5-5L14 4l6.5 6.5-9 9z"/><path d="M8.5 9.5 15 16M8 20h12"/>',
  odMulti: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><path d="m14.5 7 2 2L20.5 5M4.5 17l2 2 4-4"/>',
  odCompare: '<rect x="3" y="4" width="7.5" height="16" rx="2"/><rect x="13.5" y="4" width="7.5" height="16" rx="2"/><path d="M5.5 9h2.5M5.5 13h2.5M16 9h2.5M16 13h2.5"/>',
});
const ODO_RED = '#d13f3f', ODO_BLUE = '#2f6fd0';
const Odo = {
  // nome, cor — os seis primeiros de cada grupo mantêm as chaves já gravadas
  FACE_TOOLS: { carie: ['Cárie', '#d13f3f'], restauracao: ['Restaurado', '#2f6fd0'], restaurar: ['Restauração a fazer', '#f4a9a9'], selante: ['Selante', '#8db8f0'], fratura: ['Fratura', '#e08a1e'],
    trocar: ['Restauração a trocar', '#2f6fd0'], cervical: ['Lesão cervical / desgaste', '#9b6bc4'], selante_fazer: ['Selante a fazer', '#fbdcdc'] },
  TOOTH_TOOLS: { ausente: ['Ausente', '#8c7d77'], extrair: ['Extração indicada', '#d13f3f'], canal: ['Canal (endodontia)', '#2f6fd0'], implante: ['Implante', '#2f6fd0'], coroa: ['Coroa', '#2f6fd0'], faceta: ['Faceta / lente', '#2f6fd0'],
    nucleo: ['Núcleo / pino', '#2f6fd0'], ponte: ['Prótese fixa (ponte)', '#2f6fd0'], ppr: ['Prótese removível', '#2f6fd0'], raiz: ['Raiz residual', '#8a5a2b'], incluso: ['Incluso / impactado', '#9b6bc4'], periapical: ['Lesão periapical', '#b3541e'], nirr: ['Não irrompido', '#8c7d77'] },
  MODOS: {
    c: ['Condição', ['carie', 'trocar', 'fratura', 'cervical', 'ausente', 'raiz', 'incluso', 'periapical', 'nirr']],
    plan: ['A realizar', ['restaurar', 'selante_fazer', 'canal', 'nucleo', 'coroa', 'faceta', 'implante', 'ponte', 'ppr', 'extrair']],
    ok: ['Realizado', ['restauracao', 'selante', 'canal', 'nucleo', 'coroa', 'faceta', 'implante', 'ponte', 'ppr', 'extraido']],
  },
  LEGACY: ['ausente', 'implante', 'extrair', 'coroa', 'canal', 'faceta'],
  CONDS: ['ausente', 'raiz', 'incluso', 'periapical', 'nirr'],
  FORDER: ['V', 'L', 'M', 'D', 'O', 'I'],
  teeth(dec) { return dec ? { sup: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], inf: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75] } : { sup: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], inf: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38] }; },
  isUp: n => [1, 2, 5, 6].includes(Math.floor(n / 10)), isDec: n => n > 50, isRight: n => [1, 4, 5, 8].includes(Math.floor(n / 10)),
  faceNames(n, upper = this.isUp(n)) { const right = this.isRight(n), ant = n % 10 <= 3; return { top: upper ? 'V' : 'L', bottom: upper ? 'L' : 'V', left: right ? 'D' : 'M', right: right ? 'M' : 'D', center: ant ? 'I' : 'O' }; },
  faceLabel(n, f) { return { V: 'Vestibular', L: this.isUp(n) ? 'Palatina' : 'Lingual', M: 'Mesial', D: 'Distal', O: 'Oclusal', I: 'Incisal' }[f] || f; },
  nome(n) { n = +n; const u = n % 10, dec = this.isDec(n); const t = dec ? ['', 'incisivo central', 'incisivo lateral', 'canino', '1º molar', '2º molar'][u] : ['', 'incisivo central', 'incisivo lateral', 'canino', '1º pré-molar', '2º pré-molar', '1º molar', '2º molar', '3º molar (siso)'][u]; return `${t} ${this.isUp(n) ? 'superior' : 'inferior'} ${this.isRight(n) ? 'direito' : 'esquerdo'}${dec ? ' (de leite)' : ''}`; },
  dentesDe: s => (String(s || '').match(/\b[1-8][1-8]\b/g) || []).filter(x => +x[0] < 5 || +x[1] < 6),
  // faces escritas ao lado de cada dente: "16 (OD), 26 O, 11 mesial"
  facesDe(s) {
    const t = String(s || ''), ms = [...t.matchAll(/\b([1-8][1-8])\b/g)], out = {}, P = { vestib: 'V', lingu: 'L', palat: 'L', mesi: 'M', dist: 'D', oclus: 'O', incis: 'I' };
    ms.forEach((x, i) => {
      const cauda = t.slice(x.index + 2, ms[i + 1]?.index ?? t.length), m = cauda.match(/^\s*(?:[-:/]\s*)?(?:\(\s*([VLPMDOI]{1,5})\s*\)|([VLPMDOI]{1,5})(?![A-Za-zÀ-ú]))/) || cauda.match(/^\s*\(\s*([vlpmdoi]{1,5})\s*\)/), centro = this.faceNames(+x[1]).center;
      const fs = (m ? [...(m[1] || m[2]).toUpperCase().replace(/P/g, 'L')] : (norm(cauda).match(/vestib|lingu|palat|mesi|dist|oclus|incis/g) || []).map(w => P[w])).map(f => 'OI'.includes(f) ? centro : f);
      out[x[1]] = [...new Set([...(out[x[1]] || ''), ...fs])].join('');
    }); return out;
  },

  /* ---- leitura e gravação de um dente ---- */
  le(d) {
    const faces = { ...((d && d.faces) || {}) }, marks = { ...((d && d.marks) || {}) }, st = d && d.status;
    if (st && !marks[st]) marks[st] = st === 'extrair' ? 'plan' : st === 'ausente' ? 'c' : 'ok';
    return { faces, marks, obs: (d && d.obs) || '' };
  },
  monta(e) {
    if (!Object.keys(e.faces).length && !Object.keys(e.marks).length && !e.obs) return null;
    // o campo original não distingue "a realizar" de "realizado": só recebe o que já significava antes
    const o = { faces: e.faces, status: this.LEGACY.find(k => e.marks[k] && (k === 'extrair' || k === 'ausente' || e.marks[k] === 'ok')) || '', marks: e.marks }; if (e.obs) o.obs = e.obs; return o;
  },
  igual(a, b) { const s = d => { const e = this.le(d); const o = x => Object.keys(x).sort().map(k => k + x[k]).join(); return o(e.faces) + '|' + o(e.marks) + '|' + e.obs; }; return s(a) === s(b); },
  rot(k, st) { const l = this.TOOTH_TOOLS[k]?.[0] || k; if (k === 'ausente') return st === 'ok' ? 'Ausente (extraído)' : l; if (this.CONDS.includes(k) || k === 'extrair') return l; return l + (st === 'plan' ? ' a realizar' : ' realizado'); },
  partes(d) {
    const e = this.le(d), out = Object.entries(e.marks).map(([k, st]) => this.rot(k, st)), g = {};
    Object.entries(e.faces).forEach(([f, v]) => (g[v] = g[v] || []).push(f));
    Object.entries(g).forEach(([v, fs]) => out.push(`${this.FACE_TOOLS[v]?.[0] || v} (${fs.sort((a, b) => this.FORDER.indexOf(a) - this.FORDER.indexOf(b)).join('')})`));
    return out;
  },
  // aplica fn(e) em cada dente, com histórico e desfazer
  muda(pid, ns, fn, txt = '') {
    const p = pac(pid); if (!p) return false; p.odontograma = p.odontograma || {}; const hist = p.odoHist = p.odoHist || [], hoje = todayISO(), un = [], em = new Date().toISOString(), eu = Pront.autor(), quem = h => { h.em = em; h.por = !h.por || h.por.split(', ').includes(eu) ? h.por || eu : h.por + ', ' + eu; return h; };
    ns.forEach(n => {
      n = +n; const antes = p.odontograma[n] ? clone(p.odontograma[n]) : null, e = this.le(antes); fn(e, n); const dep = this.monta(e);
      if (this.igual(antes, dep)) return;
      const i = hist.findIndex(h => h.n === n && h.d === hoje); un.push({ n, antes, em, h: i >= 0 ? clone(hist[i]) : null });
      if (dep) p.odontograma[n] = dep; else delete p.odontograma[n];
      if (i >= 0) { quem(hist[i]).b = clone(dep); if (this.igual(hist[i].a, dep)) hist.splice(i, 1); } else hist.push(quem({ n, d: hoje, a: antes, b: clone(dep) }));
    });
    if (!un.length) return false;
    this._undo.push({ pid, un, txt }); if (this._undo.length > 40) this._undo.shift();
    DB.put('patients', p); return true;
  },
  _undo: [],
  desfazer(pid) {
    const i = this._undo.findLastIndex ? this._undo.findLastIndex(u => u.pid === pid) : this._undo.map(u => u.pid).lastIndexOf(pid); if (i < 0) return UI.toast('Nada para desfazer');
    const [u] = this._undo.splice(i, 1), p = pac(pid), hoje = todayISO();
    u.un.forEach(({ n, antes, em, h }) => { if (antes) p.odontograma[n] = antes; else delete p.odontograma[n]; p.odoHist = (p.odoHist || []).filter(x => !(x.n === n && x.d === hoje && x.em === em)); if (h) p.odoHist.push(h); });
    DB.put('patients', p); UI.toast('Desfeito' + (u.txt ? ': ' + u.txt : '')); this.redraw(p);
  },
  // estado do odontograma ao fim de um dia (desfaz o histórico posterior)
  em(p, data) { const od = clone(p.odontograma || {}); [...(p.odoHist || [])].sort((a, b) => b.d.localeCompare(a.d)).filter(h => h.d > data).forEach(h => { if (h.a) od[h.n] = clone(h.a); else delete od[h.n]; }); return od; },

  /* ---- desenho anatômico (caixa 54 x 92, dente superior; o inferior é espelhado) ---- */
  LARG: { p: [0, 21, 16, 18.5, 17.5, 17, 24.5, 23, 21], i: [0, 12.5, 14, 17, 17, 17.5, 25, 24, 22], dp: [0, 17, 14, 16, 19.5, 23], di: [0, 11.5, 13, 15, 20, 24] },
  art(n, d) {
    const up = this.isUp(n), dec = this.isDec(n), u = n % 10, mol = dec ? u >= 4 : u >= 6, pre = !dec && (u === 4 || u === 5), can = u === 3;
    const h = this.LARG[(dec ? 'd' : '') + (up ? 'p' : 'i')][u], k = h * .72, ay = dec ? 22 : can ? 4 : mol ? (u === 8 ? 24 : 14) : up && u === 1 ? 14 : 12;
    const { faces: F_, marks: m } = this.le(d);
    const root = (cx, w, ax, y) => `M${cx - w},52 C${cx - w},38 ${ax - 4.5},${y + 16} ${ax - 2.2},${y + 2.5} Q${ax},${y - 1.5} ${ax + 2.2},${y + 2.5} C${ax + 4.5},${y + 16} ${cx + w},38 ${cx + w},52Z`;
    const eixos = mol ? (up ? [[-h * .42, h * .32, -h * .5, ay], [h * .42, h * .3, h * .54, ay + 4]] : [[-h * .38, h * .36, -h * .42, ay], [h * .38, h * .34, h * .52, ay + 3]]) : [[0, k * (pre ? .86 : .92), 2, ay]];
    const tras = mol && up ? root(0, h * .4, 1, ay + 5) : pre && up && u === 4 ? root(3, k * .7, 6, ay + 5) : '';
    const lado = (a, b) => `C${-h * 1.03},${a} ${-h * 1.05},${b}`, dir = (a, b) => `C${h * 1.05},${b} ${h * 1.03},${a}`;
    const coroa = mol ? `M${-k},51 ${lado(57, 68)} ${-h * .94},78 Q${-h * .88},85 ${-h * .55},86 Q${-h * .22},86 0,81 Q${h * .22},86 ${h * .55},86 Q${h * .88},85 ${h * .94},78 ${dir(57, 68)} ${k},51 Q0,45 ${-k},51Z`
      : pre ? `M${-k},51 ${lado(58, 68)} ${-h * .95},75 Q${-h * .7},82 ${-h * .22},86 Q0,88 ${h * .22},86 Q${h * .7},82 ${h * .95},75 ${dir(58, 68)} ${k},51 Q0,43 ${-k},51Z`
      : can ? `M${-k},51 ${lado(58, 68)} ${-h * .93},73 Q${-h * .5},82 ${-h * .12},87.5 Q0,89.5 ${h * .16},87.5 Q${h * .62},81 ${h * .93},75 ${dir(58, 68)} ${k},51 Q0,42 ${-k},51Z`
      : `M${-k},51 ${lado(60, 72)} ${-h * .97},82 Q${-h * .95},86 ${-h * .78},86 L${h * .72},86 Q${h * .95},85.5 ${h * .96},80 ${dir(60, 72)} ${k},51 Q0,42 ${-k},51Z`;
    const det = mol ? `M0,81 Q1.5,74 0,67 M${-h * .5},80 Q${-h * .42},76 ${-h * .46},73 M${h * .5},80 Q${h * .42},76 ${h * .46},73` : pre || can ? `M0,83 Q-1,74 0,64` : `M${-h * .32},82 L${-h * .3},73 M${h * .3},82 L${h * .28},73`;
    const cor = st => st === 'plan' ? ODO_RED : ODO_BLUE;
    const aus = m.ausente, semRaiz = m.implante || (aus && (m.ponte || m.ppr)), fant = (aus && !m.implante && !m.ponte && !m.ppr) || m.nirr, coroaVis = !(m.raiz || (m.implante && !m.coroa && !m.ponte));
    let g = '';
    const raizes = `${tras ? `<path class="od-root2" d="${tras}"/>` : ''}${eixos.map(e => `<path class="od-root" d="${root(...e)}"/>`).join('')}`;
    if (!semRaiz) g += raizes;
    if (m.canal) g += eixos.map(([cx, , ax]) => `<path d="M${cx * .55},62 Q${cx},46 ${ax},${ay + 7}" fill="none" stroke="${cor(m.canal)}" stroke-width="${mol ? 3.4 : 4}" stroke-linecap="round"/>`).join('');
    if (m.implante) { const c = cor(m.implante); g += `<path d="M-7,50 L-6.4,20 Q0,8 6.4,20 L7,50Z" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="1.8"/>` + [24, 30, 36, 42].map(y => `<path d="M-8.4,${y + 2} L8.4,${y - 2}" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`).join('') + `<path d="M-4,50 L-3,57 L3,57 L4,50Z" fill="${c}"/>`; }
    g += `<path class="od-crown${coroaVis ? '' : ' od-vazio'}" d="${coroa}"/>`;
    if (coroaVis) {
      if (F_.V) { const c = this.FACE_TOOLS[F_.V]; g += `<ellipse cx="0" cy="67" rx="${h * .5}" ry="9.5" fill="${c?.[1]}" ${F_.V === 'trocar' ? `stroke="${ODO_RED}" stroke-width="2.4"` : F_.V.endsWith('r') && F_.V !== 'trocar' ? `stroke="${ODO_RED}" stroke-width="1.6"` : ''}/>`; }
      g += `<path class="od-det" d="${det}"/><path class="od-bri" d="M${-h * .62},58 Q${-h * .78},66 ${-h * .68},74"/>`;
    }
    if (m.nucleo) g += `<path d="M0,${mol ? 40 : 34} V63" stroke="${cor(m.nucleo)}" stroke-width="5.5" stroke-linecap="round"/><path d="M-6,63 H6" stroke="${cor(m.nucleo)}" stroke-width="5" stroke-linecap="round"/>`;
    ['coroa', 'ponte'].forEach(x => { if (m[x]) g += `<path d="${coroa}" fill="${cor(m[x])}" fill-opacity=".3" stroke="${cor(m[x])}" stroke-width="2.8"/>`; });
    if (m.ponte) g += `<path d="M-27,66 H${-h * .98} M${h * .98},66 H27" stroke="${cor(m.ponte)}" stroke-width="5"/>`;
    if (m.faceta) g += `<path d="${coroa}" transform="translate(0 15.5) scale(.76 .78)" fill="${cor(m.faceta)}" fill-opacity=".28" stroke="${cor(m.faceta)}" stroke-width="2.4" stroke-dasharray="4 2.4"/>`;
    if (fant) g = `<g class="od-fant">${g}</g>`;
    if (!this.isRight(n)) g = `<g>${g}</g>`; else g = `<g transform="scale(-1 1)">${g}</g>`;
    if (m.ppr) g += `<path d="M-27,89 H27 M-27,84.5 H27" stroke="${cor(m.ppr)}" stroke-width="2"/>`;
    if (m.raiz) g += `<path d="M-13,55 L-6,51 L0,56 L7,51 L13,55" fill="none" stroke="#8a5a2b" stroke-width="2.6" stroke-linejoin="round"/>`;
    if (m.incluso) g += `<ellipse cx="0" cy="48" rx="25.5" ry="43" fill="none" stroke="#9b6bc4" stroke-width="2.4" stroke-dasharray="5 3"/>`;
    if (m.periapical) g += `<circle cx="${mol ? 0 : this.isRight(n) ? -2 : 2}" cy="${ay + 1}" r="6.5" fill="#b3541e" fill-opacity=".35" stroke="#b3541e" stroke-width="2.2"/>`;
    if (aus && !semRaiz) g += `<path d="M-15,24 L15,72 M15,24 L-15,72" stroke="#8c7d77" stroke-width="3.2" stroke-linecap="round"/>`;
    if (m.extrair && !aus) g += `<path d="M-19,18 L19,84 M19,18 L-19,84" stroke="${ODO_RED}" stroke-width="3.8" stroke-linecap="round"/>`;
    return `<g transform="${up ? 'translate(27 1)' : 'translate(27 91) scale(1 -1)'}">${g}</g>`;
  },
  // as cinco faces num quadrado de lado s
  faces(n, d, s = 42, { letras = false } = {}) {
    const fn = this.faceNames(n), e = this.le(d), ant = n % 10 <= 3, a = s * .3, b = s * .7, ya = ant ? s * .35 : a, yb = ant ? s * .65 : b, c = s * .06, r = s * .2;
    const P = {
      top: `M${c},${c} Q${c * 1.6},0 ${r},0 L${s - r},0 Q${s - c * 1.6},0 ${s - c},${c} L${b},${ya} L${a},${ya}Z`, bottom: `M${c},${s - c} Q${c * 1.6},${s} ${r},${s} L${s - r},${s} Q${s - c * 1.6},${s} ${s - c},${s - c} L${b},${yb} L${a},${yb}Z`,
      left: `M${c},${c} Q0,${c * 1.6} 0,${r} L0,${s - r} Q0,${s - c * 1.6} ${c},${s - c} L${a},${yb} L${a},${ya}Z`, right: `M${s - c},${c} Q${s},${c * 1.6} ${s},${r} L${s},${s - r} Q${s},${s - c * 1.6} ${s - c},${s - c} L${b},${yb} L${b},${ya}Z`,
      center: `M${a},${ya}H${b}V${yb}H${a}Z`,
    };
    const C = { top: [s / 2, ya / 2], bottom: [s / 2, s - ya / 2], left: [a / 2, s / 2], right: [s - a / 2, s / 2], center: [s / 2, s / 2] }, w = Math.max(1, s / 42);
    let base = '', topo = '';
    Object.keys(P).forEach(pos => {
      const f = fn[pos], v = e.faces[f], col = v && (this.FACE_TOOLS[v]?.[1] || '#999'), [x, y] = C[pos], borda = v === 'trocar' || v === 'restaurar' || v === 'selante_fazer';
      const path = `<path class="od-face" data-f="${f}" ${letras ? `role="button" tabindex="0" aria-label="${this.faceLabel(n, f)}: ${v ? this.FACE_TOOLS[v]?.[0] || 'marcada' : 'sem marcação'}"` : ''} d="${P[pos]}" ${v ? `style="fill:${col}${borda ? `;stroke:${ODO_RED};stroke-width:${(v === 'trocar' ? 3 : 1.8) * w}` : ''}"` : ''}><title>${n} ${this.faceLabel(n, f)}</title></path>`;
      if (borda) topo += path; else base += path;
      const t = v === 'selante' || v === 'selante_fazer' ? 'S' : '';
      if (letras) topo += `<text class="od-fl${v && !['restaurar', 'selante_fazer', 'selante'].includes(v) ? ' od-claro' : ''}" x="${x}" y="${y}" dy=".35em">${n && this.isUp(n) && f === 'L' ? 'P' : f}</text>`;
      else if (t) topo += `<text class="od-gl" x="${x}" y="${y}" dy=".36em">${t}</text>`;
      if (v === 'fratura') topo += `<path class="od-np" d="M${x - 5 * w},${y - 2 * w} l${3.4 * w},${4 * w} l${3 * w},${-5 * w} l${3.6 * w},${4 * w}" fill="none" stroke="#fff" stroke-width="${1.5 * w}"/>`;
    });
    const cc = e.marks.coroa || e.marks.ponte; if (cc) topo += `<rect class="od-np" x="${-2 * w}" y="${-2 * w}" width="${s + 4 * w}" height="${s + 4 * w}" rx="${s * .24}" fill="none" stroke="${cc === 'plan' ? ODO_RED : ODO_BLUE}" stroke-width="${2.6 * w}"/>`;
    return `<g ${(e.marks.ausente && !e.marks.implante && !e.marks.ponte && !e.marks.ppr) || e.marks.nirr ? 'opacity=".3"' : ''}>${base}${topo}</g>`;
  },
  CEL: 54, ALT: 154,
  tooth(n, d, x, y, sel, a11y = '') {
    const up = this.isUp(n), w = this.CEL, obs = d && d.obs;
    return `<g class="od-cel" data-n="${n}" ${a11y} transform="translate(${x} ${y})"><rect class="od-hit${sel ? ' on' : ''}" x="1" y="0" width="${w - 2}" height="${this.ALT}" rx="10"/>
      <text class="od-num" data-num="1" x="${w / 2}" y="${up ? 13 : this.ALT - 5}">${n}</text>${obs ? `<path d="M${w - 9} ${(up ? 9 : this.ALT - 9) - 5}l5 5-5 5-5-5z" fill="#12726d" stroke="#fff" stroke-width=".8"/>` : ''}
      <g transform="translate(0 ${up ? 16 : 46})">${this.art(n, d)}</g><g transform="translate(6 ${up ? 109 : 3})">${this.faces(n, d)}</g></g>`;
  },
  // fileiras visíveis para a dentição (e quadrante) escolhidos
  fileiras(dent, quad = 0) {
    const P = this.teeth(false), D = this.teeth(true), comP = dent !== 'dec', comD = dent !== 'perm', rows = [];
    const lado = r => quad ? r.filter(n => ({ 1: [1, 5], 2: [2, 6], 3: [3, 7], 4: [4, 8] }[quad]).includes(Math.floor(n / 10))) : r;
    [[comP, P.sup, 0], [comD, D.sup, 1], [comD, D.inf, 1], [comP, P.inf, 0]].forEach(([on, r, dec]) => { if (!on) return; const l = lado(r); if (l.length) rows.push({ t: l, dec: !!dec, up: this.isUp(l[0]) }); });
    return rows;
  },
  dentDe(p) {
    if (p.odoDent) return p.odoDent; const ks = Object.keys(p.odontograma || {}).map(Number), a = ks.some(n => n < 50), b = ks.some(n => n > 50);
    if (a && b) return 'mista'; if (b) return state.odoDec ? 'dec' : 'mista'; const i = p.nascimento ? +idade(p.nascimento) : 99; return !a && i < 6 ? 'dec' : i < 12 ? 'mista' : 'perm';
  },
  svg(p, interactive = true, o = {}) {
    const od = o.od || p.odontograma || {}, rows = this.fileiras(o.dent || this.dentDe(p), o.quad || 0), w = this.CEL, gap = o.quad ? 0 : 16, tem8 = rows.some(r => !r.dec), cols = (tem8 ? 8 : 5) * (o.quad ? 1 : 2), W = cols * w + gap + 8, sel = interactive ? this.selecao() : [], todos = rows.flatMap(r => r.t), foco = todos.includes(state.odoTab) ? state.odoTab : todos.includes(sel[0]) ? sel[0] : todos[0];
    // um dente por vez na ordem do Tab; as setas andam pelos outros
    const a11y = n => interactive ? `role="button" tabindex="${n === foco ? 0 : -1}" aria-pressed="${sel.includes(n)}" aria-label="${esc(`Dente ${n}, ${this.nome(n)}: ${[...this.partes(od[n]), od[n]?.obs ? 'tem anotação' : ''].filter(Boolean).join(', ') || 'sem marcações'}`)}"` : '';
    let y = 4, s = '', meio = 0;
    rows.forEach((r, i) => {
      if (i && r.up !== rows[i - 1].up) { y += 8; meio = y; y += 8; } else if (i) y += 4;
      r.t.forEach((n, j) => { const dir = o.quad ? 0 : j >= r.t.length / 2, rec = r.dec && tem8 ? (o.quad ? ([1, 4].includes(o.quad) ? 3 : 0) : 3) : 0; s += this.tooth(n, od[n], 4 + (rec + j) * w + (dir ? gap : 0), y, sel.includes(n), a11y(n)); });
      y += this.ALT;
    });
    const g = `${meio ? `<path class="od-eixo" d="M4,${meio}H${W - 4}"/>` : ''}${o.quad ? '' : `<path class="od-eixo" d="M${W / 2},4V${y}"/>`}`;
    return `<svg class="od-svg${interactive ? '' : ' od-print'}" viewBox="0 0 ${W} ${y + 4}" xmlns="http://www.w3.org/2000/svg" ${interactive ? `style="--od-c:${cols}"` : ''}>${g}${s}</svg>`;
  },
  mini(k, modo) {
    if (this.FACE_TOOLS[k]) return `<svg class="od-svg od-mini" viewBox="-3 -3 48 48">${this.faces(16, { faces: { O: k } })}</svg>`;
    const kk = k === 'extraido' ? 'ausente' : k, n = ['ponte', 'canal', 'coroa', 'implante', 'nucleo', 'ppr'].includes(kk) ? 15 : 11;
    return `<svg class="od-svg od-mini alto" viewBox="0 0 54 94">${this.art(n, { marks: { [kk]: modo === 'plan' ? 'plan' : 'ok' } })}</svg>`;
  },
  listaHTML(p, od = p.odontograma || {}) {
    const items = Object.keys(od).sort((a, b) => a - b).map(n => { const parts = this.partes(od[n]); if (od[n].obs) parts.push('Obs.: ' + od[n].obs); return parts.length ? `<tr data-n="${n}" tabindex="0"><td><b>${n}</b></td><td>${esc(parts.join(' · '))}</td></tr>` : ''; }).join('');
    return items ? `<table class="tbl" style="margin-top:10px"><tr><th style="width:70px">Dente</th><th>Situação</th></tr>${items}</table>` : '';
  },
  legendaHTML() {
    const L = (t, c) => `<span><i style="background:${c}"></i>${t}</span>`;
    return `<div class="od-leg">${L('Vermelho: a realizar', ODO_RED)}${L('Azul: realizado ou já existente', ODO_BLUE)}${L('Fratura', '#e08a1e')}${L('Lesão cervical / incluso', '#9b6bc4')}${L('Raiz residual / lesão periapical', '#a8571f')}${L('Ausente', '#8c7d77')}<span><i class="od-nota"></i>Tem anotação</span></div>`;
  },

  /* ---- interação ---- */
  modo: () => state.odoModo || 'c',
  selecao: () => state.odoMulti ? state.odoSel || [] : state.odoFoco ? [state.odoFoco] : [],
  ehFace(t = state.odoTool) { return !!this.FACE_TOOLS[t]; },
  nomeTool(t = state.odoTool) { return t === 'limpar' ? 'Apagar' : t === 'extraido' ? 'Extraído' : (this.FACE_TOOLS[t] || this.TOOTH_TOOLS[t] || ['Ver'])[0]; },
  setModo(m) { state.odoModo = m; state.odoTool = this.MODOS[m][1][0]; this.redraw(pac(state.curPid)); },
  setTool(t) { state.odoTool = t; this.redraw(pac(state.curPid)); },
  toque(ev) {
    const c = ev.target.closest('.od-cel'); if (!c) return; const n = +c.dataset.n, pid = state.curPid;
    if (state.odoMulti) { const s = state.odoSel = state.odoSel || []; const i = s.indexOf(n); if (i >= 0) s.splice(i, 1); else s.push(n); return this.redraw(pac(pid)); }
    if (ev.target.dataset.num) return this.info(n);
    const f = ev.target.dataset.f, t = state.odoTool, face = this.ehFace(t); state.odoFoco = n;
    // no dedo, face pequena demais: só abre a lupa do dente, com faces grandes
    const dedo = this._ptr === 'touch', px = f ? ev.target.closest('.od-svg').getBoundingClientRect().width / ev.target.closest('.od-svg').viewBox.baseVal.width * 42 : 0;
    if (t === 'limpar') this.limpar(n);
    else if (!face) this.aplica([n]);
    else if (f && (!dedo || px >= 88)) this.aplica([n], [f]);
    this.redraw(pac(pid)); this.mostraLupa(c.dataset.n);
  },
  // teclado: Enter ou espaço marca, setas andam pela arcada e trocam de arcada
  tecla(ev) {
    const c = ev.target.closest('.od-cel'), n = c && +c.dataset.n; if (!c || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const vai = x => { state.odoTab = x; this.foca(`#odoBox .od-cel[data-n="${x}"]`); };
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); state.odoTab = n; this._ptr = ''; this.toque({ target: c }); return vai(n); }
    const rows = this.fileiras(this.dentDe(pac(state.curPid)), state.odoQuad || 0).map(r => r.t), i = rows.findIndex(r => r.includes(n)), j = rows[i].indexOf(n), l = { ArrowLeft: rows[i][j - 1], ArrowRight: rows[i][j + 1], ArrowUp: rows[i - 1]?.[Math.round(j * (rows[i - 1].length - 1) / (rows[i].length - 1))], ArrowDown: rows[i + 1]?.[Math.round(j * (rows[i + 1].length - 1) / (rows[i].length - 1))], Home: rows[i][0], End: rows[i][rows[i].length - 1] };
    if (!(ev.key in l)) return; ev.preventDefault(); if (l[ev.key]) vai(l[ev.key]);
  },
  teclaFace(ev) { const f = ev.target.dataset?.f; if (!f || (ev.key !== 'Enter' && ev.key !== ' ')) return; ev.preventDefault(); this.naLupa(f); this.foca(`#odoLupa .od-face[data-f="${f}"]`); },
  foca(s) { const e = $(s); if (!e) return; if (e.matches('.od-cel')) $$('#odoBox .od-cel').forEach(x => x.setAttribute('tabindex', x === e ? 0 : -1)); e.focus(); },
  mostraLupa(n) { // a lupa flutua no rodapé: garante que o dente tocado continue visível
    requestAnimationFrame(() => { const c = $(`#odoBox .od-cel[data-n="${n}"]`), l = $('#odoLupa .od-lupa'); if (!c || !l) return; const a = c.getBoundingClientRect(), b = l.getBoundingClientRect(); if (a.bottom > b.top - 6) window.scrollBy({ top: a.bottom - b.top + 10, behavior: 'smooth' }); });
  },
  aplica(ns, fs = []) {
    const t = state.odoTool, m = this.modo(), pid = state.curPid; let r;
    if (this.ehFace(t)) {
      if (!fs.length) return false; const chave = (n, f) => 'OI'.includes(f) ? this.faceNames(n).center : f, od = pac(pid).odontograma || {};
      const todos = ns.every(n => fs.every(f => od[n]?.faces?.[chave(n, f)] === t));
      r = this.muda(pid, ns, (e, n) => fs.forEach(f => { const k = chave(n, f); if (todos) delete e.faces[k]; else e.faces[k] = t; }), this.nomeTool());
    } else {
      const k = t === 'extraido' ? 'ausente' : t, st = this.CONDS.includes(t) ? 'c' : m === 'plan' || t === 'extrair' ? 'plan' : 'ok', od = pac(pid).odontograma || {}, todos = ns.every(n => this.le(od[n]).marks[k] === st);
      r = this.muda(pid, ns, e => { if (todos) delete e.marks[k]; else { if (t === 'extraido') { e.faces = {}; e.marks = {}; } e.marks[k] = st; } }, this.nomeTool());
    }
    return r;
  },
  limpar(n) { this.muda(state.curPid, [].concat(n), e => { e.faces = {}; e.marks = {}; }, 'apagar marcações'); },
  naLupa(f) { const ns = this.selecao(); if (!ns.length) return; if (state.odoTool === 'limpar') this.muda(state.curPid, ns, (e, n) => { delete e.faces[f === 'C' ? this.faceNames(n).center : f]; }, 'apagar face'); else if (!this.ehFace()) return UI.toast(`${this.nomeTool()} vale para o dente inteiro. Use o botão ao lado.`); else this.aplica(ns, [f === 'C' ? 'O' : f]); this.redraw(pac(state.curPid)); if (!state.odoMulti) this.mostraLupa(ns[0]); },
  aplicarSel() { if (state.odoTool === 'limpar') this.limpar(this.selecao()); else this.aplica(this.selecao()); this.redraw(pac(state.curPid)); },
  tira(tipo, k) { const ns = this.selecao(); this.muda(state.curPid, ns, e => { delete e[tipo][k]; }, 'retirar marcação'); this.redraw(pac(state.curPid)); },
  anda(d) { const l = this.fileiras(this.dentDe(pac(state.curPid))).flatMap(r => r.t), i = l.indexOf(state.odoFoco); state.odoFoco = l[(i + d + l.length) % l.length]; if (state.odoQuad) { const q = Math.floor(state.odoFoco / 10); state.odoQuad = q > 4 ? q - 4 : q; } this.redraw(pac(state.curPid)); const c = $(`#odoBox .od-cel[data-n="${state.odoFoco}"]`), b = $('#odoBox'); if (c) { const r = c.getBoundingClientRect(), k = b.getBoundingClientRect(); b.scrollLeft += r.left - k.left - k.width / 2 + r.width / 2; } this.mostraLupa(state.odoFoco); },
  multi() { state.odoMulti = !state.odoMulti; state.odoSel = []; state.odoFoco = null; this.redraw(pac(state.curPid)); },
  fecha() { state.odoFoco = null; state.odoMulti = false; state.odoSel = []; this.redraw(pac(state.curPid)); },
  selGrupo(g) { const l = this.fileiras(this.dentDe(pac(state.curPid)), state.odoQuad).flatMap(r => r.t); state.odoSel = l.filter(n => g === 'todos' || (g === 'sup' ? this.isUp(n) : g === 'inf' ? !this.isUp(n) : false)); this.redraw(pac(state.curPid)); },
  lupaHTML(p) {
    const ns = this.selecao(), multi = state.odoMulti; if (!ns.length && !multi) return ''; const n = ns[0], d = n && !multi ? (p.odontograma || {})[n] : null, e = this.le(d), face = this.ehFace(), t = state.odoTool;
    const ap = `<button class="btn primary" ${ns.length ? '' : 'disabled'} onclick="Odo.aplicarSel()">${icon(t === 'limpar' ? 'odErase' : 'plus', 18)} ${t === 'limpar' ? 'Apagar marcações' : 'Marcar: ' + esc(this.nomeTool()) + (this.modo() === 'plan' && t !== 'extrair' ? ' (a realizar)' : '')}</button>`;
    if (multi) return `<div class="od-lupa"><div class="od-lh"><div class="grow"><b>${ns.length ? `${ns.length} dente(s) selecionado(s)` : 'Toque nos dentes para selecionar'}</b><div class="small muted">${ns.length ? [...ns].sort((a, b) => a - b).join(', ') : 'Depois escolha o que aplicar em todos de uma vez'}</div></div><button class="btn ghost icon" onclick="Odo.fecha()" aria-label="Fechar seleção">${icon('x')}</button></div>
      <div class="btns"><button class="btn" onclick="Odo.selGrupo('sup')">Superiores</button><button class="btn" onclick="Odo.selGrupo('inf')">Inferiores</button><button class="btn" onclick="Odo.selGrupo('todos')">Todos</button><button class="btn ghost" onclick="Odo.selGrupo('')">Nenhum</button></div>
      <div class="od-apl">${face ? `<span class="small bold">Aplicar “${esc(this.nomeTool())}” na face:</span><div class="btns">${[['V', 'Vestibular'], ['L', 'Palatina / lingual'], ['M', 'Mesial'], ['D', 'Distal'], ['C', 'Oclusal / incisal']].map(([f, l]) => `<button class="btn" ${ns.length ? '' : 'disabled'} onclick="Odo.naLupa('${f}')">${l}</button>`).join('')}</div>` : ap}</div></div>`;
    const chip = (tipo, k, l, c) => `<button class="od-ch" onclick="Odo.tira('${tipo}','${k}')" aria-label="Retirar ${esc(l)}"><i style="background:${c}"></i>${esc(l)}${icon('x', 14)}</button>`;
    const cs = Object.entries(e.marks).map(([k, st]) => chip('marks', k, this.rot(k, st), this.CONDS.includes(k) ? this.TOOTH_TOOLS[k][1] : st === 'plan' ? ODO_RED : ODO_BLUE)).join('') + Object.entries(e.faces).map(([f, v]) => chip('faces', f, `${this.FACE_TOOLS[v]?.[0] || v} · ${this.faceLabel(n, f)}`, this.FACE_TOOLS[v]?.[1] || '#999')).join('');
    return `<div class="od-lupa"><div class="od-lh"><button class="btn ghost icon" onclick="Odo.anda(-1)" aria-label="Dente anterior">${icon('left')}</button><div class="grow center"><b class="od-ln">${n}</b> <span class="od-lnome">${this.nome(n)}</span></div><button class="btn ghost icon" onclick="Odo.anda(1)" aria-label="Próximo dente">${icon('right')}</button><button class="btn ghost icon" onclick="Odo.fecha()" aria-label="Fechar">${icon('x')}</button></div>
      <div class="od-lc"><svg class="od-svg od-big" viewBox="-4 -4 108 108" onclick="const f=event.target.dataset.f;f&&Odo.naLupa(f)" onkeydown="Odo.teclaFace(event)">${this.faces(n, d, 100, { letras: true })}</svg>
      <div class="od-li"><div class="small muted">${face ? `Toque na face para marcar <b>${esc(this.nomeTool())}</b>` : t === 'limpar' ? 'Toque na face para apagar só ela' : 'Marcação para o dente inteiro'}</div>${face ? '' : ap}
        <div class="od-chs">${cs || '<span class="small muted">Sem marcações neste dente.</span>'}</div>${e.obs ? `<div class="small prewrap">${icon('edit', 14)} ${esc(e.obs)}</div>` : ''}
        <button class="btn" onclick="Odo.info(${n})">${icon('history', 18)} Histórico e anotação</button></div></div></div>`;
  },
  redraw(p) {
    if (!p || !$('#odoBox')) return; const T = $('#odoTools'), sx = $('.od-tools', T)?.scrollLeft || 0; T.innerHTML = this.toolsHTML(p); $('.od-tools', T).scrollLeft = sx; $('#odoBox').innerHTML = this.svg(p, true, { quad: state.odoQuad || 0 }); $('#odoLupa').innerHTML = this.lupaHTML(p); $('#odoList').innerHTML = this.listaHTML(p);
  },
  toolsHTML(p) {
    const m = this.modo(), t = state.odoTool, tem = this._undo.some(u => u.pid === p.id);
    return `<div class="od-bar od-bmodo"><div class="seg od-seg od-modo">${Object.entries(this.MODOS).map(([k, [l]]) => `<button class="${m === k ? 'on' : ''}" onclick="Odo.setModo('${k}')"><i class="od-bol ${k}"></i>${l}</button>`).join('')}</div><div class="grow"></div>
      <div class="btns od-edit"><button class="btn ${state.odoMulti ? 'od-on' : ''}" aria-pressed="${!!state.odoMulti}" onclick="Odo.multi()">${icon('odMulti', 18)} Vários dentes</button><button class="btn ${t === 'limpar' ? 'od-on' : ''}" aria-pressed="${t === 'limpar'}" onclick="Odo.setTool('limpar')">${icon('odErase', 18)} Apagar</button><button class="btn" ${tem ? '' : 'disabled'} onclick="Odo.desfazer('${p.id}')">${icon('odUndo', 18)} Desfazer</button></div></div>
      <div class="od-tools">${this.MODOS[m][1].map(k => `<button class="${t === k ? 'on' : ''}" data-t="${k}" onclick="Odo.setTool('${k}')">${this.mini(k, m)}<span>${k === 'extraido' ? 'Extraído' : k === 'extrair' ? 'Extração' : this.nomeTool(k).replace(' a fazer', '')}</span></button>`).join('')}</div>`;
  },
  setDent(d) { const p = pac(state.curPid); p.odoDent = d; DB.put('patients', p); state.odoFoco = null; state.odoSel = []; refresh(); },
  setQuad(q) { state.odoQuad = q; state.odoFoco = null; refresh(); },

  /* ---- histórico ---- */
  dif(a, b) { const x = this.partes(a), y = this.partes(b), out = y.filter(t => !x.includes(t)).map(t => ['+', t]).concat(x.filter(t => !y.includes(t)).map(t => ['–', t])); const oa = (a && a.obs) || '', ob = (b && b.obs) || ''; if (oa !== ob) out.push(['✎', ob ? 'Anotação: ' + ob : 'Anotação apagada']); return out; },
  linha(p, n) {
    const ev = (p.odoHist || []).filter(h => h.n === +n).map(h => ({ d: h.d, q: this.quando(h), t: 'Odontograma', c: this.dif(h.a, h.b).map(([s, t]) => `<div>${s} ${esc(t)}</div>`).join('') || '<div>Marcações alteradas</div>' }));
    DB.all('records').filter(r => r.pacienteId === p.id && this.dentesDe(r.regiao).includes(String(n))).forEach(r => ev.push({ d: r.data, t: Pront.procs(r) + (r.anulado ? ' (registro anulado)' : ''), c: r.anulado ? `<s>${esc(r.descricao)}</s>` : esc(r.descricao), rec: r.id }));
    DB.all('plans').filter(l => l.pacienteId === p.id).forEach(l => (l.itens || []).filter(i => i.status !== 'concluido' && this.dentesDe(i.dente).includes(String(n))).forEach(i => ev.push({ d: l.data, t: 'No plano: ' + i.nome, c: esc(l.titulo || '') })));
    return ev.sort((a, b) => b.d.localeCompare(a.d));
  },
  quando: h => (h.em ? Pront.fmtHora(h.em) : fmtDate(h.d)) + (h.por ? ' por ' + h.por : ''),
  // impressão: tudo o que mudou, com data, hora e quem marcou
  historicoHTML(p, ok = () => true) {
    const l = (p.odoHist || []).filter(h => ok(h.d)).sort((a, b) => a.d.localeCompare(b.d) || (a.em || '').localeCompare(b.em || '') || a.n - b.n); if (!l.length) return '';
    return `<table class="tbl" style="margin-top:14px"><thead><tr><th colspan="3">Histórico do odontograma</th></tr><tr><th style="width:34%">Quando e quem</th><th style="width:60px">Dente</th><th>O que mudou</th></tr></thead><tbody>${l.map(h => `<tr><td>${esc(this.quando(h))}</td><td><b>${h.n}</b></td><td>${this.dif(h.a, h.b).map(([s, t]) => `${{ '+': 'Marcado:', '–': 'Retirado:' }[s] || ''} ${esc(t)}`).join('<br>') || 'Marcações alteradas'}</td></tr>`).join('')}</tbody></table>`;
  },
  info(n) {
    const pid = state.curPid, p = pac(pid), d = (p.odontograma || {})[n], ev = this.linha(p, n);
    UI.modal({ title: `Dente ${n}`, body: `<div class="od-inf"><svg class="od-svg od-print od-infs" viewBox="0 0 54 ${this.ALT}">${this.tooth(+n, d, 0, 0, false)}</svg><div class="grow"><div class="bold">${this.nome(n).replace(/^./, c => c.toUpperCase())}</div><div class="small muted" style="margin:4px 0 10px">${esc(this.partes(d).join(' · ') || 'Sem marcações')}</div>${F.textarea('Anotação deste dente', 'obs', d && d.obs, { rows: 3, ph: 'Ex.: sensibilidade ao frio, acompanhar em 6 meses' })}</div></div>
      <div class="sec-t mt mb">Linha do tempo</div>${ev.length ? `<div class="timeline">${ev.map(x => `<div class="tl"><div class="small muted">${esc(x.q || fmtDate(x.d))}</div><b>${esc(x.t)}</b><div class="small prewrap">${x.c}</div></div>`).join('')}</div>` : '<div class="muted small">Nada registrado neste dente ainda. As marcações feitas daqui em diante aparecem aqui com a data.</div>'}`,
      actions: [{ label: 'Fechar', cls: 'ghost' }, { label: 'Salvar anotação', cls: 'primary', onClick: m => { const f = F.read(m); this.muda(pid, [n], e => { e.obs = f.obs; }, 'anotação'); UI.toast('Anotação salva'); this.redraw(pac(pid)); } }] });
  },
  comparar(pid) {
    const p = pac(pid), ds = [...new Set((p.odoHist || []).map(h => h.d))].sort(); if (!ds.length) return UI.toast('Ainda não há histórico. As próximas marcações guardam a data.', 'err');
    const ops = [['0000', 'Antes do 1º registro com data'], ...ds.map(d => [d, d === todayISO() ? 'Hoje, ' + fmtDate(d) : fmtDate(d)])];
    const m = UI.modal({ title: 'Comparar odontograma', size: 'xl', body: `<div class="form">${F.select('De', 'a', ops, '0000', { col: 'c6' })}${F.select('Até', 'b', ops.slice(1), ds[ds.length - 1], { col: 'c6' })}</div><div id="odoCmp"></div>` });
    const des = () => {
      const f = F.read(m), A = this.em(p, f.a), B = this.em(p, f.b), dent = this.dentDe(p), mud = [...new Set([...Object.keys(A), ...Object.keys(B)])].sort((a, b) => a - b).filter(n => !this.igual(A[n], B[n]));
      const l = v => ops.find(o => o[0] === v)[1];
      $('#odoCmp', m).innerHTML = `<div class="od-cmp"><div><div class="sec-t">${l(f.a)}</div><div class="od-scroll">${this.svg(p, false, { od: A, dent }).replace(' od-print', '')}</div></div><div><div class="sec-t">${l(f.b)}</div><div class="od-scroll">${this.svg(p, false, { od: B, dent }).replace(' od-print', '')}</div></div></div>
        <div class="sec-t mt">O que mudou</div>${mud.length ? `<table class="tbl"><tr><th style="width:70px">Dente</th><th>Mudança</th></tr>${mud.map(n => `<tr><td><b>${n}</b></td><td>${this.dif(A[n], B[n]).map(([s, t]) => `${s} ${esc(t)}`).join('<br>')}</td></tr>`).join('')}</table>` : '<p class="muted small">Nenhuma diferença entre essas datas.</p>'}`;
    };
    $$('select', m).forEach(s => s.onchange = des); des();
  },
  imprimir(pid) {
    const p = pac(pid);
    printDoc('Odontograma', `<p><b>Paciente:</b> ${esc(p.nome)}${p.nascimento ? ` &nbsp; <b>Nascimento:</b> ${fmtDate(p.nascimento)}` : ''} &nbsp; <b>Data:</b> ${fmtDate(todayISO())}</p>${this.svg(p, false)}${this.legendaHTML()}${this.listaHTML(p) || '<p>Sem marcações.</p>'}${p.odoObs ? `<p><b>Observações:</b> <span class="prewrap">${esc(p.odoObs)}</span></p>` : ''}${this.historicoHTML(p)}`, { pacienteNome: p.nome, assProf: false, rodape: `${p.nome} · Odontograma · ${fmtDate(todayISO())}` });
  },

  /* ---- achados -> plano ou orçamento ---- */
  BUSCA: { restaurar: ['restauracao'], selante_fazer: ['selante'], canal: ['canal', 'endodont'], nucleo: ['nucleo', 'pino'], coroa: ['coroa'], faceta: ['faceta', 'lente de contato'], implante: ['implante'], ponte: ['protese fixa', 'ponte'], ppr: ['removivel'], extrair: ['extracao simples', 'extracao', 'exodontia'] },
  NOMES: { restaurar: 'Restauração', selante_fazer: 'Selante', canal: 'Tratamento de canal', nucleo: 'Núcleo / pino', coroa: 'Coroa', faceta: 'Faceta', implante: 'Implante', ponte: 'Prótese fixa (ponte)', ppr: 'Prótese removível', extrair: 'Extração' },
  achaProc(tipo, n) { const ps = DB.all('procedures').filter(x => x.ativo !== false), b = [...(tipo === 'extrair' && n % 10 === 8 ? ['siso'] : []), ...(this.BUSCA[tipo] || [])]; for (const s of b) { const r = ps.find(x => norm(x.nome).includes(s)); if (r) return r; } return null; },
  tipoDe(nome) { const s = norm(nome); if (/orcamento|consulta|avaliacao|manutencao|remocao/.test(s)) return ''; if (/extracao|exodontia/.test(s)) return 'extrair'; return ['implante', 'selante_fazer', 'canal', 'nucleo', 'coroa', 'faceta', 'ponte', 'ppr', 'restaurar'].find(t => this.BUSCA[t].some(b => s.includes(b))) || ''; },
  achados(p) {
    const od = p.odontograma || {}, out = [], junta = {};
    const add = (tipo, ns, faces, motivo, on) => { const pr = this.achaProc(tipo, ns[0]); out.push({ tipo, dentes: ns, faces, motivo, on, procId: pr ? pr.id : '_custom', nome: pr ? pr.nome : this.NOMES[tipo], valor: pr ? +pr.preco || 0 : 0, dente: ns.join(', ') + (faces ? ` (${faces})` : '') }); };
    Object.keys(od).map(Number).sort((a, b) => a - b).forEach(n => {
      const e = this.le(od[n]), aus = e.marks.ausente, fs = v => Object.entries(e.faces).filter(([, x]) => v.includes(x)).map(([f]) => f).sort((a, b) => this.FORDER.indexOf(a) - this.FORDER.indexOf(b)).join('');
      if (!aus) {
        const r = fs(['carie', 'restaurar', 'trocar']); if (r) add('restaurar', [n], r, [...new Set(Object.values(e.faces).filter(v => ['carie', 'restaurar', 'trocar'].includes(v)).map(v => this.FACE_TOOLS[v][0]))].join(', '), true);
        const c = fs(['fratura', 'cervical']); if (c) add('restaurar', [n], c, [...new Set(Object.values(e.faces).filter(v => ['fratura', 'cervical'].includes(v)).map(v => this.FACE_TOOLS[v][0]))].join(', ') + ': você decide se trata', false);
        const s = fs(['selante_fazer']); if (s) add('selante_fazer', [n], s, 'Selante a fazer', true);
      }
      Object.entries(e.marks).filter(([, st]) => st === 'plan').forEach(([k]) => { if (k === 'ponte' || k === 'ppr') (junta[k + (this.isUp(n) ? 's' : 'i')] = junta[k + (this.isUp(n) ? 's' : 'i')] || []).push(n); else if (!(aus && k === 'extrair')) add(k, [n], '', this.rot(k, 'plan'), true); });
      if (aus && !['implante', 'ponte', 'ppr'].some(k => e.marks[k])) add('implante', [n], '', 'Dente ausente: você decide se repõe', false);
    });
    Object.entries(junta).forEach(([k, ns]) => add(k.slice(0, -1), ns, '', this.rot(k.slice(0, -1), 'plan'), true));
    return out;
  },
  escolher(pid, { titulo, ok, jaTem = () => false }, fn) {
    const l = this.achados(pac(pid)).filter(a => !jaTem(a)); if (!l.length) return UI.toast('Nada novo no odontograma. Marque cáries ou tratamentos a realizar.', 'err');
    UI.modal({ title: titulo, body: `<p class="small muted" style="margin-top:0">Vem do que está marcado no odontograma. Desmarque o que não entra.</p><div class="od-ach">${l.map((a, i) => `<label class="chk"><input type="checkbox" name="i" value="${i}" ${a.on ? 'checked' : ''}><span class="grow"><b>${esc(a.dente)}</b> · ${esc(a.nome)}<br><span class="small muted">${esc(a.motivo)}</span></span><span class="nowrap">${a.valor ? brl(a.valor) : '<span class="muted small">sem preço</span>'}</span></label>`).join('')}</div>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: ok, cls: 'primary', icon: 'check', onClick: m => { const s = $$('[name=i]:checked', m).map(x => l[+x.value]); if (!s.length) { UI.toast('Marque ao menos um item', 'err'); return false; } fn(s); } }] });
  },
  gerarOrcamento(pid) { this.escolher(pid, { titulo: 'Orçamento a partir do odontograma', ok: 'Montar orçamento' }, s => App.editBudget(null, { pacienteId: pid, itens: s.map(a => ({ procId: a.procId, nome: a.nome, dente: a.dente, qtd: 1, valor: a.valor })) })); },
  // chamado pelo plano ao concluir um item: passa de "a realizar" para "realizado"
  realizar(pid, { tipo, dentes, faces = {} }) {
    if (!tipo || !dentes.length) return false;
    return this.muda(pid, dentes, (e, n) => {
      if (tipo === 'restaurar' || tipo === 'selante_fazer') {
        const novo = tipo === 'restaurar' ? 'restauracao' : 'selante', alvo = tipo === 'restaurar' ? ['carie', 'restaurar', 'trocar'] : ['selante_fazer'];
        const fs = faces[n] ? [...faces[n]].filter(f => 'VLMDOI'.includes(f)) : Object.keys(e.faces).filter(f => alvo.includes(e.faces[f])); (fs.length ? fs : tipo === 'selante_fazer' ? [this.faceNames(n).center] : []).forEach(f => { e.faces[f] = novo; });
      } else if (tipo === 'extrair') { e.faces = {}; e.marks = { ausente: 'ok' }; } else { e.marks[tipo] = 'ok'; if (['coroa', 'faceta'].includes(tipo)) Object.keys(e.faces).forEach(f => { if (['carie', 'restaurar', 'trocar'].includes(e.faces[f])) e.faces[f] = 'restauracao'; }); }
    }, 'tratamento realizado');
  },
};
Object.values(Odo.MODOS).forEach(m => Object.freeze(m[1]));
PT.odontograma = p => {
  if (state.curPid !== p.id) { state.odoFoco = null; state.odoMulti = false; state.odoSel = []; } state.curPid = p.id;
  if (state.odoTool !== 'limpar' && !Odo.MODOS[Odo.modo()][1].includes(state.odoTool)) state.odoTool = Odo.MODOS[Odo.modo()][1][0];
  const dent = Odo.dentDe(p), q = state.odoQuad || 0;
  return `<div class="card od-card">
    <div class="od-bar od-bver"><div class="seg od-seg">${[['perm', 'Permanentes'], ['mista', 'Mista'], ['dec', 'Decíduos']].map(([k, l]) => `<button class="${dent === k ? 'on' : ''}" onclick="Odo.setDent('${k}')">${l}</button>`).join('')}</div>
      <div class="seg od-seg">${[[0, 'Arcadas'], [1, 'Q1'], [2, 'Q2'], [3, 'Q3'], [4, 'Q4']].map(([k, l]) => `<button class="${q === k ? 'on' : ''}" onclick="Odo.setQuad(${k})" ${k ? `title="Quadrante ${k}"` : ''}>${l}</button>`).join('')}</div><div class="grow"></div>
      <button class="btn primary" onclick="Plano.doOdonto('${p.id}')">${icon('clipboard', 18)} Levar ao plano</button></div>
    <div id="odoTools">${Odo.toolsHTML(p)}</div>
    <div id="odoBox" class="od-scroll" role="group" tabindex="-1" aria-label="Odontograma: use as setas para andar entre os dentes" onkeydown="Odo.tecla(event)" onpointerdown="Odo._ptr=event.pointerType" onclick="Odo.toque(event)">${Odo.svg(p, true, { quad: q })}</div>
    <div id="odoLupa">${Odo.lupaHTML(p)}</div>
    ${Odo.legendaHTML()}
    <div class="od-bar od-bhist"><b class="grow">Situação por dente</b><button class="btn" onclick="Odo.gerarOrcamento('${p.id}')">${icon('file', 18)} Orçamento</button><button class="btn" onclick="Odo.comparar('${p.id}')">${icon('odCompare', 18)} Comparar datas</button><button class="btn" onclick="Odo.imprimir('${p.id}')">${icon('print', 18)} Imprimir</button></div>
    <div id="odoList" role="group" tabindex="-1" aria-label="Situação por dente" onclick="const r=event.target.closest('tr[data-n]');r&&Odo.info(+r.dataset.n)" onkeydown="if((event.key==='Enter'||event.key===' ')&&event.target.matches('tr[data-n]')){event.preventDefault();event.target.click()}">${Odo.listaHTML(p)}</div>
    <div class="form mt"><div class="fld"><span>Observações gerais do odontograma</span><textarea rows="2" aria-label="Observações gerais do odontograma" onchange="const p=pac('${p.id}');p.odoObs=this.value;DB.put('patients',p);UI.toast('Salvo')">${esc(p.odoObs || '')}</textarea></div></div>
  </div>`;
};
