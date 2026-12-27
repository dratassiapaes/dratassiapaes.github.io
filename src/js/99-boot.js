/* ======================= Nova versão do app ======================= */
const Atualizador = {
  reg: null,
  async ligar() {
    if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (this._quer) { this._quer = false; location.reload(); } });
    try {
      this.reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      if (!this.reg) return;
      const avisa = async () => {
        const w = this.reg?.waiting; if (!w || !navigator.serviceWorker.controller) return;
        // se esta tela já é a versão nova, só troca o cache, sem incomodar
        const t = await fetch('./index.html', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').catch(() => ''); if (!t) return;
        if (t.includes(document.scripts[0].textContent)) return w.postMessage('atualizar');
        Cloud.temNova = true; Cloud.avisos();
      };
      const segue = w => w?.addEventListener('statechange', () => { if (w.state === 'installed') avisa(); });
      avisa(); segue(this.reg.installing); this.reg.addEventListener('updatefound', () => segue(this.reg.installing));
      const ver = () => { if (navigator.onLine) this.reg.update().catch(() => {}); };
      setInterval(ver, 600e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) ver(); });
    } catch {}
  },
  // barra destacada embaixo: aparece em todo aparelho que está com a versão anterior aberta e só sai depois de atualizar
  barra() {
    let el = $('#cfg-nova'); if (!el) { if (!Cloud.temNova) return; el = document.createElement('div'); el.id = 'cfg-nova'; el.setAttribute('role', 'status'); document.body.appendChild(el); if (window.ResizeObserver) new ResizeObserver(() => this.mede()).observe(el); }
    const h = !Cloud.temNova ? '' : `${icon('refresh', 24)}<span><b>Nova versão pronta</b><small>Leva alguns segundos. Seus dados continuam como estão.</small></span><button type="button" class="btn" onclick="Atualizador.aplicar()" ${this._quer ? 'disabled' : ''}>${this._quer ? 'Atualizando…' : 'Atualizar o sistema agora'}</button>`;
    if (el._h !== h) { el._h = h; el.innerHTML = h; this.mede(); }
  },
  mede() { const el = $('#cfg-nova'), pe = el && parseFloat(getComputedStyle(el).paddingBottom) - 8 || 0; document.documentElement.style.setProperty('--nova', (el?.offsetHeight ? Math.round(el.offsetHeight - Math.max(0, pe)) : 0) + 'px'); Flut.poe(); },
  aplicar() {
    if (Cloud.ocupado()) return UI.toast('Salve ou feche o que está aberto antes de atualizar.', 'err');
    this._quer = true; this.barra(); this.reg?.waiting?.postMessage('atualizar'); setTimeout(() => location.reload(), 2500);
  },
};
/* ======================= Inicialização ======================= */
(async function boot() {
  try {
    await DB.open(); await DB.loadAll();
    const first = !DB.get('settings', 'main');
    ensureSettings(); if (first) seedProcedures();
    applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
    await Cloud.preparar(); if (Perfil.ativo()) Perfil.atual = 'recepcao'; // até alguém digitar a senha, vale o acesso menor
    // a tela de entrada ou de bloqueio cobre tudo antes de qualquer dado aparecer
    if (Cloud.mudou) Gate.mudanca();
    else if (Cloud.enabled() && Recupera.dados) Gate.recuperar().then(() => { if (!Gate.el) Lock.show(); });
    else if (Cloud.enabled() && !Cloud.sess && !Cloud.depois()) Gate.show();
    else if (Cloud.sess && localStorage.getItem('cs_trocar')) Gate.trocar();
    else if (Cloud.enabled() && Cloud.sess && !Cloud.vinculado()) { Cloud.logout(); Gate.show('Entre de novo para terminar de conectar este aparelho.'); } // a entrada foi interrompida antes de vincular os dados à conta
    else if (S().pin) Lock.show();
    buildShell(); render();
    window.addEventListener('hashchange', render);
    Lock.watch(); if (Cloud.enabled()) Cloud.start(); Cloud.setStatus();
    if (!S().onboarding && !Gate.el && !Lock.on) onboarding();
    navigator.storage?.persist?.();
    Atualizador.ligar(); CfgCopias.ligar();
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('.lock')) { const v = $('.viewer'); const x = v && $('[data-a=x]', v); if (!v || $('#modals .overlay')) UI.tryClose(); else x ? x.click() : v.remove(); } });
  } catch (e) {
    console.error('boot', e);
    document.body.innerHTML = `<div style="padding:40px;font-family:sans-serif"><h2>Não foi possível abrir os dados deste aparelho</h2><p>Feche o app e abra de novo. No Safari, desative a Navegação Privada. O que já foi para a nuvem continua guardado: você pode entrar por outro aparelho.</p><p style="color:#777">${esc(e.message)}</p><p><button onclick="location.reload()" style="padding:12px 18px;font-size:16px">Tentar de novo</button></p></div>`;
  }
})();
