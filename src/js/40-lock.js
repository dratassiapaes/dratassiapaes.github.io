/* ======================= Bloqueio ======================= */
const Lock = {
  on: false,
  show() {
    if (!S().pin || this.on || Gate.el) return; this.on = true;
    const el = document.createElement('div'); el.className = 'lock'; const c = S().clinica;
    el.innerHTML = `<div class="brand" style="flex-direction:column;text-align:center">${c.logoCompleto ? `<img class="logo-full" src="${c.logoCompleto}">` : `<div class="logo" style="width:72px;height:72px;border-radius:20px">${c.logo ? `<img src="${c.logo}">` : icon('lock', 32)}</div><b style="font-size:20px;margin-top:8px">${esc(c.nome)}</b>`}<small style="margin-top:10px">Digite sua senha para entrar</small></div>
      <form class="card" style="width:min(340px,88vw);display:flex;flex-direction:column;gap:12px"><div style="position:relative"><input name="pw" type="password" placeholder="Senha" autocomplete="current-password" style="padding-right:48px"><button type="button" class="btn ghost sm icon" data-eye style="position:absolute;right:4px;top:5px">👁</button></div><div class="err-t small" data-msg></div><button class="btn primary" type="submit">${icon('lock', 18)} Entrar</button></form>`;
    const f = $('form', el), inp = f.pw;
    $('[data-eye]', el).onclick = () => { inp.type = inp.type === 'password' ? 'text' : 'password'; };
    f.onsubmit = async e => { e.preventDefault(); if (await checkPin(inp.value)) { el.remove(); this.on = false; this.last = Date.now(); } else { $('[data-msg]', el).textContent = 'Senha incorreta'; f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 450); inp.select(); } };
    document.body.appendChild(el); setTimeout(() => inp.focus(), 100);
  },
  last: Date.now(),
  watch() {
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => this.last = Date.now(), { passive: true }));
    setInterval(() => { const m = +S().autoLock; if (m && Date.now() - this.last > m * 60000) this.show(); }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.hiddenAt = Date.now(); else if (this.hiddenAt && +S().autoLock && Date.now() - this.hiddenAt > +S().autoLock * 60000) this.show(); });
  },
};
