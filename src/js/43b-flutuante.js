/* ======================= Ícone flutuante do assistente =======================
   Meio transparente até ser tocado. Arrastar leva para qualquer lado da tela; ao soltar, encosta no lado mais perto e fica guardado neste aparelho.
   O lugar é guardado como lado + altura relativa, para valer também com a tela virada. Nunca fica em cima do menu nem do topo. */
const Flut = {
  CH: 'cs_ass_lugar', M: 10,
  lugar() { try { const p = JSON.parse(localStorage.getItem(this.CH)); if (/^[edcb]$/.test(p.l) && p.f >= 0 && p.f <= 1) return p; } catch {} return { l: 'd', f: .97 }; }, // e d c b: esquerda, direita, cima, baixo
  guarda(l, f) { try { localStorage.setItem(this.CH, JSON.stringify({ l, f: +Math.min(1, Math.max(0, f)).toFixed(3) })); } catch {} this.poe(); },
  b: () => $('.sh-ass'),
  // onde o ícone pode ficar (canto de cima à esquerda dele): entre o menu, o topo e as bordas
  area() {
    const b = this.b(), c = getComputedStyle(b), s = k => parseFloat(c['scrollMargin' + k]) || 0, t = b.offsetWidth, r = e => { const q = e?.getBoundingClientRect(); return q?.width ? q : null; };
    const lado = r($('.sidebar')) || (menuEmbaixo() ? null : r($('.bottomnav'))), W = document.documentElement.clientWidth, H = innerHeight;
    const x0 = Math.max(lado ? lado.right : 0, s('Left')) + this.M, y0 = Math.max($('.topbar')?.offsetHeight || 0, s('Top')) + this.M;
    return { x0, y0, x1: Math.max(x0, W - s('Right') - this.M - t), y1: Math.max(y0, H - (barraAlt() || s('Bottom')) - this.M - t) };
  },
  poe() {
    const b = this.b(); if (!b || this.d?.leva) return; const a = this.area(), { l, f } = this.lugar();
    b.style.left = Math.round(l === 'e' ? a.x0 : l === 'd' ? a.x1 : a.x0 + f * (a.x1 - a.x0)) + 'px';
    b.style.top = Math.round(l === 'c' ? a.y0 : l === 'b' ? a.y1 : a.y0 + f * (a.y1 - a.y0)) + 'px';
  },
  acende() { const b = this.b(); if (!b) return; b.classList.add('viva'); clearTimeout(this._t); this._t = setTimeout(() => $('#modals .modal.ass') ? this.acende() : this.b()?.classList.remove('viva'), 2500); },
  solta(x, y) {
    const a = this.area(), fx = (x - a.x0) / (a.x1 - a.x0 || 1), fy = (y - a.y0) / (a.y1 - a.y0 || 1), [l] = [['e', x - a.x0], ['d', a.x1 - x], ['c', y - a.y0], ['b', a.y1 - y]].sort((p, q) => p[1] - q[1])[0];
    this.guarda(l, l === 'e' || l === 'd' ? fy : fx);
  },
  liga() {
    const b = this.b(); if (!b) return; this.d = null; let levou = false;
    b.onclick = () => { if (levou) { levou = false; return; } this.acende(); Ass.abrir(); };
    b.onpointerdown = e => { if (e.button) return; levou = false; const q = { x: parseFloat(b.style.left) || 0, y: parseFloat(b.style.top) || 0 }; this.d = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - q.x, dy: e.clientY - q.y }; this.acende(); try { b.setPointerCapture(e.pointerId); } catch {} };
    b.onpointermove = e => {
      const d = this.d; if (!d || d.id !== e.pointerId) return; if (!d.leva && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      if (!d.leva) { d.leva = true; d.a = this.area(); b.classList.add('leva'); } const a = d.a, cabe = (v, m, n) => Math.min(n, Math.max(m, v));
      d.px = cabe(e.clientX - d.dx, a.x0, a.x1); d.py = cabe(e.clientY - d.dy, a.y0, a.y1); b.style.left = d.px + 'px'; b.style.top = d.py + 'px';
    };
    const fim = e => { const d = this.d; if (!d || d.id !== e.pointerId) return; this.d = null; b.classList.remove('leva'); if (!d.leva) return; levou = e.type === 'pointerup'; setTimeout(() => { levou = false; }, 60); this.acende(); this.solta(d.px, d.py); };
    b.onpointerup = fim; b.onpointercancel = fim; b.ondragstart = () => false; b.oncontextmenu = e => e.preventDefault();
    b.onkeydown = e => { const { l, f } = this.lugar(), v = l === 'e' || l === 'd', k = { ArrowLeft: v ? ['e', f] : [l, f - .1], ArrowRight: v ? ['d', f] : [l, f + .1], ArrowUp: v ? [l, f - .1] : ['c', f], ArrowDown: v ? [l, f + .1] : ['b', f] }[e.key]; if (k) { e.preventDefault(); this.guarda(...k); } };
    this._ro?.disconnect(); if (window.ResizeObserver) { this._ro = new ResizeObserver(() => this.poe()); ['.topbar', '.bottomnav', '.sidebar'].forEach(s => $(s) && this._ro.observe($(s))); }
    this.poe();
  },
};
addEventListener('resize', () => Flut.poe());
