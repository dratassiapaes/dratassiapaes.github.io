/* ======================= Inicialização ======================= */
(async function boot() {
  try {
    await DB.open(); await DB.loadAll();
    const first = !DB.get('settings', 'main');
    ensureSettings(); if (first) seedProcedures();
    applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
    Cloud.load();
    buildShell(); render();
    window.addEventListener('hashchange', render);
    if (Cloud.enabled() && !Cloud.sess) Gate.show(); else if (S().pin) Lock.show();
    Lock.watch(); if (Cloud.enabled()) Cloud.start();
    if (!S().onboarding && !Gate.el) onboarding();
    navigator.storage?.persist?.();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const v = $('.viewer'); if (v) v.remove(); else UI.close(); } });
  } catch (e) {
    document.body.innerHTML = `<div style="padding:40px;font-family:sans-serif"><h2>Não foi possível abrir o banco de dados</h2><p>${esc(e.message)}</p><p>No Safari, desative a "Navegação Privada" e tente novamente.</p></div>`;
  }
})();
