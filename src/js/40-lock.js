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
async function pinConfere(p, st) {
  st = st || ''; p = String(p); if (!st) return false;
  if (st.startsWith('h')) return fnvPin(p) === st;
  if (!window.crypto?.subtle) return false;
  if (st.startsWith('p2')) { const [, v, sal, h] = st.split('$'); return (await lockDeriva(p, sal, +v)) === h; }
  return 's' + lockHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('clinica-studio:' + p))) === st;
}
// de quem é a senha digitada: 'dentista', 'recepcao' ou ''
async function pinDeQuem(p) { return await pinConfere(p, S().pin) ? 'dentista' : Perfil.ativo() && await pinConfere(p, Perfil.rec().pin) ? 'recepcao' : ''; }
const Lock = {
  on: false, el: null, last: Date.now(),
  tipoDe: p => String(p || '').startsWith('p26') ? '6' : String(p || '').startsWith('p2n') ? 'n' : 't',
  // com duas senhas em uso, o teclado serve para as duas
  tipo() { const t = [S().pin, ...(Perfil.ativo() ? [Perfil.rec().pin] : [])].map(this.tipoDe); return t.includes('t') ? 't' : t.includes('n') ? 'n' : '6'; },
  // erros seguidos: a espera cresce e continua valendo se o app for fechado e aberto
  tent() { try { return JSON.parse(localStorage.getItem('cs_tent')) || { n: 0, ate: 0 }; } catch { return { n: 0, ate: 0 }; } },
  falta() { return Math.min(900, Math.max(0, Math.ceil((this.tent().ate - Date.now()) / 1000))); },
  errou() { const t = this.tent(), ag = Date.now(); if (t.em && ag - Math.max(t.em, t.ate) > 36e5) t.n = 0; t.n++; t.em = ag; const s = t.n < 5 ? 0 : t.n === 5 ? 30 : t.n === 6 ? 60 : t.n === 7 ? 300 : 900; t.ate = s ? Date.now() + s * 1000 : 0; localStorage.setItem('cs_tent', JSON.stringify(t)); if (t.n === 5) Ativ.add('Várias tentativas de senha errada'); return t.n; },
  // só a senha da dentista zera os erros: a da recepção não pode servir para continuar tentando a dela. Sem erro novo por 1 hora, recomeça
  acertou(quem) { if (quem === 'dentista' || !Perfil.ativo()) localStorage.removeItem('cs_tent'); },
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
    const kd = e => { if (!el.isConnected) return document.removeEventListener('keydown', kd, true); if (el !== $$('.lock2').pop()) return; if (e.key === 'Tab' && !$('.gate')) return UI.prendeFoco(e, el); if (!num || $('.gate')) return; if (/^\d$/.test(e.key)) { tecla(e.key); e.preventDefault(); } else if (e.key === 'Backspace') { tecla('x'); e.preventDefault(); } else if (e.key === 'Enter' && tipo === 'n') { vai(); e.preventDefault(); } };
    document.addEventListener('keydown', kd, true);
    pinta(); conta(); document.body.appendChild(el); if (!num) setTimeout(() => f.pw?.focus(), 100);
    return el;
  },
  // deixa inerte tudo o que está atrás; ao soltar, só devolve o que ela mesma prendeu (a tela do paciente continua protegida)
  trava(sim) {
    if (!sim) { if (!$('.lock2,.gate')) { this._presos.forEach(e => e.inert = false); this._presos = []; } return; }
    const l = [...document.body.children].filter(e => !e.inert && !e.matches('.lock,#lock-capa,#toasts,script')); l.forEach(e => e.inert = true); this._presos.push(...l);
  },
  _presos: [], _abertas: new Set(),
  // fecha "código atual" e "crie um código" que ficaram abertos quando outra pessoa entrou
  cancelar() { [...this._abertas].forEach(f => f(false)); },
  // o aparelho está na mão do paciente (anamnese ou pesquisa): essas telas já pedem senha para sair
  comPaciente: () => !!($('.crm-kiosk') || (typeof Anam !== 'undefined' && Anam.el && Anam.st?.paciente)),
  show() {
    if (!S()?.pin || this.on || Gate.el || this._obrig) return; this.on = true; document.documentElement.classList.add('lock-on'); this.trava(true); document.activeElement?.blur?.(); $('#print-area').innerHTML = '';
    const t = this.tipo();
    this.el = this.tela({ titulo: 'App bloqueado', sub: Perfil.ativo() ? `Cada pessoa entra com ${t === 't' ? 'a sua senha' : 'o seu código'}` : t === 't' ? 'Digite a senha deste app' : 'Digite o seu código', tipo: t, espera: true, rodape: Cloud.enabled() ? [['Esqueci', () => this.esqueci()]] : [],
      aoDigitar: async v => {
        const quem = await pinDeQuem(v); if (!quem) { const n = this.errou(), r = t === 't' ? 'Senha incorreta' : 'Código incorreto'; return n >= 3 && n < 5 ? `${r}. Mais ${5 - n} ${5 - n > 1 ? 'erros' : 'erro'} e será preciso esperar.` : r; }
        if (quem === 'recepcao' && await Senha.vazada(v)) return 'Esta senha ficou exposta. Peça à dentista para criar outra.';
        this.acertou(quem); if (Perfil.ativo() || Perfil.recepcao()) Perfil.entrar(quem);
        if (quem === 'dentista' && (Senha.pinVazado() || await Senha.vazada(v))) { this.liberar(); this.vazou(v); return ''; }
        if (quem === 'dentista' && !S().pin.startsWith('p2') && window.crypto?.subtle) { S().pin = await hashPin(v); saveS(); } // guarda no formato mais seguro
        this.liberar(); return '';
      } });
  },
  liberar() { this.el?.remove(); this.el = null; this.on = false; document.documentElement.classList.remove('lock-on'); this.last = Date.now(); this.trava(false); setTimeout(() => Cloud.ocioso(), 50); },
  // a senha do aparelho é a que ficou exposta: se também for a da nuvem, troca as duas
  async vazou(v) {
    if (Cloud.on() && navigator.onLine) try { await Cloud.login(Cloud.sess.email, v); localStorage.setItem('cs_trocar', '1'); Gate.trocar(); return; } catch {}
    this.novaObrigatoria();
  },
  esqueci() {
    if (!navigator.onLine) { $('[data-msg]', this.el).textContent = 'Para criar outra senha é preciso internet.'; return; }
    this.perguntar({ titulo: 'Esqueci a senha do app', html: `${Perfil.ativo() ? 'Se a senha esquecida é a da recepção, peça à dentista para criar outra em Configurações, Recepção.<br><br>Para trocar a da dentista, ela entra' : 'Você vai entrar'} com o e-mail e a senha da nuvem e, em seguida, ${Perfil.ativo() ? 'cria' : 'criar'} uma senha nova para o app. Nada é apagado.` })
      .then(ok => { if (ok) Gate.show('Entre com sua conta para criar uma senha nova para o app.', false, { esq: true }); });
  },
  // pergunta feita com o app bloqueado: é uma tela própria. Nunca usar UI.modal aqui, porque as janelas que ficaram abertas mostram dados
  perguntar({ titulo, html, ok = 'Continuar', nao = 'Voltar' }) {
    return new Promise(res => {
      const el = document.createElement('div'); el.className = 'lock lock2'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', titulo);
      el.innerHTML = `<div class="lock2-c"><h2>${esc(titulo)}</h2><p>${html}</p><form novalidate><button class="btn primary" type="submit">${esc(ok)}</button><button class="btn ghost" type="button" data-nao>${esc(nao)}</button></form></div>`;
      const kd = e => { if (el !== $$('.lock2').pop()) return; if (e.key === 'Tab') UI.prendeFoco(e, el); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fim(false); } }, fim = r => { document.removeEventListener('keydown', kd, true); el.remove(); this._abertas.delete(fim); res(r); }; this._abertas.add(fim);
      $('form', el).onsubmit = e => { e.preventDefault(); fim(true); }; $('[data-nao]', el).onclick = () => fim(false); document.addEventListener('keydown', kd, true); document.body.appendChild(el); $('.btn.primary', el).focus();
    });
  },
  fraco: v => /^(\d{1,3})\1+$/.test(v) || '01234567890'.includes(v) || '09876543210'.includes(v),
  // cria senha nova (duas vezes), para a dentista ou para a recepção. Devolve Promise<bool>
  criar({ titulo = 'Crie um código de 6 números', aviso = '', obrigatoria = false, para = 'dentista', quieto = false } = {}) {
    if (this._criando) return this._criando; this.trava(true); this._obrig = obrigatoria; const rec = para === 'recepcao', da = rec ? 'da recepção' : 'do app';
    this._criando = new Promise(res => {
      let el, primeiro = ''; const fim = ok => { el.remove(); this._abertas.delete(fim); this._criando = null; this._obrig = false; if (!this.on) this.trava(false); res(ok); };
      this._abertas.add(fim);
      const passo = tipo => {
        el?.remove();
        el = this.tela({ titulo: primeiro ? 'Repita para confirmar' : tipo === '6' ? titulo : `Crie uma senha para ${rec ? 'a recepção' : 'o app'}`, sub: primeiro ? '' : rec ? 'Precisa ser diferente da sua.' : `Será pedido ao abrir o app e depois de um tempo parado.${Cloud.enabled() ? '' : ' Anote em lugar seguro: sem a nuvem, não há como recuperar.'}`, aviso: primeiro ? '' : aviso, tipo, rot: primeiro ? 'Salvar' : 'Continuar',
          rodape: primeiro ? [['Começar de novo', () => { primeiro = ''; passo(tipo); }]] : [[tipo === '6' ? 'Prefiro senha com letras' : 'Prefiro 6 números', () => passo(tipo === '6' ? 't' : '6')], ...(obrigatoria ? [] : [['Cancelar', () => fim(false)]])],
          aoDigitar: async v => {
            if (!primeiro) {
              if (tipo === '6' ? this.fraco(v) : v.length < 6) return tipo === '6' ? 'Muito fácil de adivinhar. Escolha outro.' : 'Use pelo menos 6 caracteres.'; if (await Senha.vazada(v)) return 'Essa senha já foi exposta. Escolha outra.';
              if (await pinConfere(v, rec ? S().pin : Perfil.rec().pin)) return rec ? 'Essa é a sua senha. A da recepção precisa ser outra.' : 'Essa é a senha da recepção. A sua precisa ser outra.';
              primeiro = v; setTimeout(() => passo(tipo)); return '';
            }
            if (v !== primeiro) { primeiro = ''; setTimeout(() => { passo(tipo); $('[data-msg]', el).textContent = 'Não ficou igual. Comece de novo.'; }); return ''; }
            const h = await hashPin(v), nova = !S().pin; if (rec) ((S().equipe ||= {}).recepcao ||= {}).pin = h; else { S().pin = h; localStorage.removeItem('cs_esqueci'); }
            if (S().autoLock === undefined || (nova && !S().autoLock)) S().autoLock = 5; saveS(); localStorage.removeItem('cs_tent'); Ativ.add(`Senha ${da} alterada`); fim(true); if (!quieto) UI.toast(`Senha ${da} salva`);
            if (!rec && (Perfil.ativo() || Perfil.recepcao())) Perfil.entrar('dentista'); return '';
          } });
      };
      passo('6');
    });
    return this._criando;
  },
  novaObrigatoria(esqueceu = false) { return this.criar({ obrigatoria: true, titulo: 'Crie um código novo para o app', aviso: esqueceu ? '' : 'A senha usada neste app ficou exposta. Escolha outra para proteger os dados dos seus pacientes.' }); },
  // pede a senha da dentista antes de uma ação sensível. Devolve Promise<bool>
  pedir(sub) {
    if (Perfil.barra()) return Promise.resolve(false); if (!S().pin) return Promise.resolve(true); this.trava(true);
    return new Promise(res => {
      const t = this.tipoDe(S().pin), fim = ok => { el.remove(); this._abertas.delete(fim); if (!this.on) this.trava(false); res(ok); }; this._abertas.add(fim);
      const el = this.tela({ titulo: t === 't' ? 'Senha atual do app' : 'Código atual', sub, tipo: t, espera: true, rot: 'Continuar', rodape: [['Cancelar', () => fim(false)]], aoDigitar: async v => { if (!(await pinConfere(v, S().pin))) { this.errou(); return t === 't' ? 'Senha incorreta' : 'Código incorreto'; } localStorage.removeItem('cs_tent'); fim(true); return ''; } });
    });
  },
  capa(sim) { document.documentElement.classList.toggle('lock-capa', sim); },
  watch() {
    const capa = document.createElement('div'); capa.id = 'lock-capa'; capa.innerHTML = icon('lock', 34); document.body.appendChild(capa);
    const venceu = desde => +S()?.autoLock && Date.now() - desde > +S().autoLock * 60000 && !this.comPaciente(), ve = () => { if (venceu(this.last)) this.show(); };
    // o toque que "acorda" o aparelho não conta como uso: se o tempo já passou, bloqueia em vez de deixar entrar
    const usa = e => { if (!this.on) { ve(); if (this.on) { if (e.cancelable && e.type !== 'wheel') e.preventDefault(); e.stopImmediatePropagation(); } } this.last = Date.now(); };
    ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, usa, true)); addEventListener('wheel', usa, { capture: true, passive: true });
    addEventListener('click', e => { if (this.on && e.isTrusted && !e.target.closest?.('.lock2,#modals,.gate')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    setInterval(ve, 15000); addEventListener('focus', ve);
    // ao sair do app o conteúdo some da tela (inclusive da miniatura de troca de apps); voltar pela seta do navegador é como abrir de novo
    addEventListener('pagehide', () => this.capa(true)); addEventListener('pageshow', e => { if (e.persisted && !this.comPaciente()) this.show(); this.capa(false); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.hiddenAt = Date.now(); this.capa(true); } else { if (this.hiddenAt && venceu(this.hiddenAt)) this.show(); this.capa(false); } });
  },
};
{
  // com a recepção ligada, configuração nova ou entrada na conta podem exigir que a pessoa se identifique
  const muda = afterRemoteChange; afterRemoteChange = function (cfg) { muda(cfg); if (cfg) Perfil.conferir(); };
  const entra = Gate.concluir; Gate.concluir = async function (...a) { await entra.apply(this, a); if (!Gate.el) Perfil.conferir(); };
  const some = Gate.hide; Gate.hide = function () { some.call(this); Lock.trava(false); }; // a entrada da nuvem também prende o fundo: ao sair, solta se não houver bloqueio
  // link de senha do e-mail: enquanto confere o link, nada do app aparece
  const rec = Gate.recuperar; Gate.recuperar = async function () { Lock.capa(true); try { await rec.call(this); } finally { Lock.capa(false); } };
}
