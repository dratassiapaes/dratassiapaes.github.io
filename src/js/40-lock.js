/* ======================= Bloqueio do aparelho =======================
   Formato novo da senha guardada: p2<tipo>$<voltas>$<sal>$<resultado> (PBKDF2-SHA256).
   tipo: 6 = seis números, n = números de outro tamanho, t = texto. Os formatos antigos continuam aceitos. */
const LOCK_VOLTAS = 210000;
const lockHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function lockDeriva(p, sal, voltas) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits']);
  return lockHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: voltas }, k, 256));
}
function fnvPin(p) { let h = 2166136261; const s = 'clinica-studio:' + p; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 'h' + (h >>> 0).toString(36); }
async function hashPin(p) {
  p = String(p); if (!window.crypto?.subtle) return fnvPin(p);
  const sal = lockHex(crypto.getRandomValues(new Uint8Array(16)));
  return `p2${/^\d{6}$/.test(p) ? '6' : /^\d+$/.test(p) ? 'n' : 't'}$${LOCK_VOLTAS}$${sal}$${await lockDeriva(p, sal, LOCK_VOLTAS)}`;
}
async function checkPin(p) {
  const st = S().pin || ''; p = String(p);
  if (st.startsWith('h')) return fnvPin(p) === st;
  if (!window.crypto?.subtle) return false;
  if (st.startsWith('p2')) { const [, v, sal, h] = st.split('$'); return (await lockDeriva(p, sal, +v)) === h; }
  return 's' + lockHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('clinica-studio:' + p))) === st;
}
const Lock = {
  on: false, el: null, last: Date.now(),
  tipo() { const p = S().pin || ''; return p.startsWith('p26') ? '6' : p.startsWith('p2n') ? 'n' : 't'; },
  // erros seguidos: a espera cresce e continua valendo se o app for fechado e aberto
  tent() { try { return JSON.parse(localStorage.getItem('cs_tent')) || { n: 0, ate: 0 }; } catch { return { n: 0, ate: 0 }; } },
  falta() { return Math.min(900, Math.max(0, Math.ceil((this.tent().ate - Date.now()) / 1000))); },
  errou() { const t = this.tent(); t.n++; const s = t.n < 5 ? 0 : t.n === 5 ? 30 : t.n === 6 ? 60 : t.n === 7 ? 300 : 900; t.ate = s ? Date.now() + s * 1000 : 0; localStorage.setItem('cs_tent', JSON.stringify(t)); if (t.n === 5) Ativ.add('Várias tentativas de senha errada'); return t.n; },
  espera: s => s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`,

  /* tela cheia genérica. aoDigitar(valor) devolve '' quando aceita, ou a mensagem de erro */
  tela({ titulo, sub = '', tipo = 't', rot = 'Entrar', rodape = [], aoDigitar, espera = false, aviso = '' }) {
    const el = document.createElement('div'); el.className = 'lock lock2'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', titulo); const c = S().clinica, num = tipo !== 't';
    el.innerHTML = `<div class="lock2-c">${c.logoCompleto ? `<img class="logo-full" src="${esc(c.logoCompleto)}" alt="${esc(c.nome)}">` : `<div class="lock2-l">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : icon('lock', 32)}</div>`}
      <h2>${esc(titulo)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}${aviso ? `<div class="alert warn">${icon('shield', 18)}<div>${esc(aviso)}</div></div>` : ''}
      <form novalidate>${num ? `<div class="dots" aria-hidden="true"></div>` : `<label class="fld"><span>Senha</span><span class="cfg-olho"><input name="pw" type="password" autocomplete="off"><button type="button" class="btn ghost sm" onclick="Senha.ver(this)">Mostrar</button></span></label>`}
      <div class="lock2-m" role="alert" data-msg></div>
      ${num ? `<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}${tipo === 'n' ? '<button type="submit" class="lock2-ok">OK</button>' : '<span></span>'}<button type="button" data-n="0">0</button><button type="button" data-n="x" aria-label="Apagar" class="lock2-x">${icon('left', 26)}</button></div>` : `<button class="btn primary" type="submit">${esc(rot)}</button>`}</form>
      <div class="lock2-r">${rodape.map((r, i) => `<button type="button" class="btn ghost" data-r="${i}">${esc(r[0])}</button>`).join('')}</div></div>`;
    const f = $('form', el), msg = $('[data-msg]', el), dots = $('.dots', el); let v = '', ocup = false, rel;
    const pinta = () => { if (dots) dots.innerHTML = Array.from({ length: tipo === '6' ? 6 : Math.max(4, v.length) }, (_, i) => `<i class="${i < v.length ? 'f' : ''}"></i>`).join(''); };
    const conta = () => { clearInterval(rel); const m = () => { const s = espera ? this.falta() : 0; el.classList.toggle('lock2-par', s > 0); if (s) msg.textContent = `Muitas tentativas. Espere ${this.espera(s)}.`; else { clearInterval(rel); if (/^Muitas/.test(msg.textContent)) msg.textContent = ''; } }; if (espera && this.falta()) rel = setInterval(m, 1000); m(); };
    const vai = async () => {
      if (ocup || (espera && this.falta())) return; const val = num ? v : f.pw.value; if (!val) return; ocup = true; msg.textContent = '';
      let e; try { e = await aoDigitar(val); } catch (x) { e = x.message; } ocup = false; if (!e) return;
      msg.textContent = e; v = ''; pinta(); if (!num) f.pw.select(); f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 450); conta();
    };
    const tecla = k => { if (ocup || (espera && this.falta())) return; if (k === 'x') v = v.slice(0, -1); else if (v.length < (tipo === '6' ? 6 : 12)) v += k; pinta(); if (tipo === '6' && v.length === 6) setTimeout(vai, 90); };
    f.onsubmit = e => { e.preventDefault(); vai(); };
    el.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.n) tecla(b.dataset.n); if (b?.dataset.r) rodape[+b.dataset.r][1](); };
    const kd = e => { if (!el.isConnected) return document.removeEventListener('keydown', kd, true); if (!num || $('.gate')) return; if (/^\d$/.test(e.key)) { tecla(e.key); e.preventDefault(); } else if (e.key === 'Backspace') { tecla('x'); e.preventDefault(); } else if (e.key === 'Enter' && tipo === 'n') { vai(); e.preventDefault(); } };
    document.addEventListener('keydown', kd, true);
    pinta(); conta(); document.body.appendChild(el); if (!num) setTimeout(() => f.pw?.focus(), 100);
    return el;
  },
  trava(sim) { ['#app', '#modals'].forEach(q => { const e = $(q); if (e) e.inert = sim; }); },
  show() {
    if (!S()?.pin || this.on || Gate.el || this._criando) return; this.on = true; this.trava(true); document.activeElement?.blur?.();
    const t = this.tipo();
    this.el = this.tela({ titulo: 'App bloqueado', sub: t === 't' ? 'Digite a senha deste app' : 'Digite o seu código', tipo: t, espera: true, rodape: Cloud.enabled() ? [['Esqueci', () => this.esqueci()]] : [],
      aoDigitar: async v => {
        if (!(await checkPin(v))) { const n = this.errou(), r = t === 't' ? 'Senha incorreta' : 'Código incorreto'; return n >= 3 && n < 5 ? `${r}. Mais ${5 - n} ${5 - n > 1 ? 'erros' : 'erro'} e será preciso esperar.` : r; }
        localStorage.removeItem('cs_tent');
        if (Senha.pinVazado()) { this.liberar(); this.vazou(v); return ''; }
        if (!S().pin.startsWith('p2') && window.crypto?.subtle) { S().pin = await hashPin(v); saveS(); } // guarda no formato mais seguro
        this.liberar(); return '';
      } });
  },
  liberar() { this.el?.remove(); this.el = null; this.on = false; this.last = Date.now(); this.trava(false); setTimeout(() => Cloud.ocioso(), 50); },
  // a senha do aparelho é a que ficou exposta: se também for a da nuvem, troca as duas
  async vazou(v) {
    if (Cloud.on() && navigator.onLine) try { await Cloud.login(Cloud.sess.email, v); localStorage.setItem('cs_trocar', '1'); Gate.trocar(); return; } catch {}
    this.novaObrigatoria();
  },
  esqueci() {
    if (!navigator.onLine) { $('[data-msg]', this.el).textContent = 'Para criar outra senha é preciso internet.'; return; }
    const mo = $('#modals'); mo.inert = false; mo.classList.add('lock2-sobre');
    UI.confirm('Você vai entrar com o e-mail e a senha da nuvem e, em seguida, criar uma senha nova para o app. Nada é apagado.', { title: 'Esqueci a senha do app', ok: 'Continuar' }).then(ok => { mo.classList.remove('lock2-sobre'); if (!ok) { mo.inert = true; return; } localStorage.setItem('cs_esqueci', '1'); Cloud.logout(); this.liberar(); Gate.show('Entre com sua conta para criar uma senha nova para o app.'); });
  },
  fraco: v => /^(\d)\1+$/.test(v) || '01234567890'.includes(v) || '09876543210'.includes(v),
  // cria senha nova (duas vezes). Devolve Promise<bool>
  criar({ titulo = 'Crie um código de 6 números', aviso = '', obrigatoria = false } = {}) {
    if (this._criando) return this._criando; this.trava(true);
    this._criando = new Promise(res => {
      let el, primeiro = ''; const fim = ok => { el.remove(); this._criando = null; if (!this.on) this.trava(false); res(ok); };
      const passo = tipo => {
        el?.remove();
        el = this.tela({ titulo: primeiro ? 'Repita para confirmar' : tipo === '6' ? titulo : 'Crie uma senha para o app', sub: primeiro ? '' : 'Será pedido ao abrir o app e depois de um tempo parado.', aviso: primeiro ? '' : aviso, tipo, rot: primeiro ? 'Salvar' : 'Continuar',
          rodape: primeiro ? [['Começar de novo', () => { primeiro = ''; passo(tipo); }]] : [[tipo === '6' ? 'Prefiro senha com letras' : 'Prefiro 6 números', () => passo(tipo === '6' ? 't' : '6')], ...(obrigatoria ? [] : [['Cancelar', () => fim(false)]])],
          aoDigitar: async v => {
            if (!primeiro) { if (tipo === '6' ? this.fraco(v) : v.length < 6) return tipo === '6' ? 'Muito fácil de adivinhar. Escolha outro.' : 'Use pelo menos 6 caracteres.'; if (await Senha.vazada(v)) return 'Essa senha já foi exposta. Escolha outra.'; primeiro = v; setTimeout(() => passo(tipo)); return ''; }
            if (v !== primeiro) { primeiro = ''; setTimeout(() => { passo(tipo); $('[data-msg]', el).textContent = 'Não ficou igual. Comece de novo.'; }); return ''; }
            S().pin = await hashPin(v); if (S().autoLock === undefined) S().autoLock = 5; saveS(); localStorage.removeItem('cs_tent'); localStorage.removeItem('cs_esqueci'); Ativ.add('Senha do app alterada'); fim(true); UI.toast('Senha do app salva'); return '';
          } });
      };
      passo('6');
    });
    return this._criando;
  },
  novaObrigatoria(esqueceu = false) { return this.criar({ obrigatoria: true, titulo: 'Crie um código novo para o app', aviso: esqueceu ? '' : 'A senha usada neste app ficou exposta. Escolha outra para proteger os dados dos seus pacientes.' }); },
  // pede a senha atual antes de uma ação sensível. Devolve Promise<bool>
  pedir(sub) {
    if (!S().pin) return Promise.resolve(true);
    return new Promise(res => { const t = this.tipo(), fim = ok => { el.remove(); res(ok); }; const el = this.tela({ titulo: t === 't' ? 'Senha atual do app' : 'Código atual', sub, tipo: t, espera: true, rot: 'Continuar', rodape: [['Cancelar', () => fim(false)]], aoDigitar: async v => { if (!(await checkPin(v))) { this.errou(); return t === 't' ? 'Senha incorreta' : 'Código incorreto'; } localStorage.removeItem('cs_tent'); fim(true); return ''; } }); });
  },
  capa(sim) { document.documentElement.classList.toggle('lock-capa', sim); },
  watch() {
    const capa = document.createElement('div'); capa.id = 'lock-capa'; capa.innerHTML = icon('lock', 34); document.body.appendChild(capa);
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => this.last = Date.now(), { passive: true }));
    const venceu = desde => +S().autoLock && Date.now() - desde > +S().autoLock * 60000;
    setInterval(() => { if (venceu(this.last)) this.show(); }, 15000);
    // ao sair do app o conteúdo some da tela (inclusive da miniatura de troca de apps)
    addEventListener('pagehide', () => this.capa(true)); addEventListener('pageshow', () => this.capa(false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.hiddenAt = Date.now(); this.capa(true); } else { if (this.hiddenAt && venceu(this.hiddenAt)) this.show(); this.capa(false); } });
  },
};
