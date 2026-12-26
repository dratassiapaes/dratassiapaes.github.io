/* ======================= Versão de teste =======================
   Só entra na montagem feita por teste/montar.py. Abre com pacientes inventados e não alcança os dados de verdade:
   não fala com a nuvem anterior, só aceita conta de e-mail que comece com "teste" e se recusa a rodar no endereço do app em uso. */
const Teste = {
  conta: () => localStorage.getItem('teste_conta') === '1',
  // recomeça do zero, com ou sem conta. Apaga só o que está neste navegador, neste endereço de teste
  async recomeca(conta) {
    try { DB.db?.close(); } catch {} ['localStorage', 'sessionStorage'].forEach(k => window[k].clear()); if (conta) localStorage.setItem('teste_conta', '1');
    await new Promise(r => { const q = indexedDB.deleteDatabase('clinica-studio'); q.onsuccess = q.onerror = q.onblocked = r; }); location.reload();
  },
  janela() {
    const c = this.conta();
    UI.modal({ title: 'Versão de teste', size: 'sm', body: `<div class="alert info" style="margin:0">${icon('shield', 18)}<div>Os pacientes daqui são <b>inventados</b>. Pode cadastrar, assinar, cobrar e apagar à vontade: o app da doutora não muda.<br><br><b>Não coloque paciente de verdade aqui.</b></div></div><p class="small muted" style="margin-bottom:0">${c ? 'Este aparelho está no teste com conta: o que você faz em um aparelho aparece nos outros.' : 'O que você faz aqui fica só neste aparelho.'}</p>`,
      actions: [{ label: c ? 'Voltar ao teste sem conta' : 'Testar com conta', cls: 'ghost', onClick: () => { Teste.recomeca(!c); return false; } }, { label: 'Recomeçar', cls: 'ghost', onClick: () => { Teste.recomeca(c); return false; } }, { label: 'Entendi', cls: 'primary' }] });
  },
  liga() {
    if (/^dratassiapaes\.github\.io$/i.test(location.hostname)) { document.body.textContent = 'A versão de teste não abre neste endereço.'; throw new Error('endereço do app em uso'); }
    NUVEM.supabase = { url: '', key: '' }; if (!this.conta()) NUVEM.firebase = { apiKey: '', projectId: '' };
    const f = Cloud.login; Cloud.login = function (email, ...x) { if (!/^teste/i.test(email)) throw new Error('Aqui só entra a conta de teste, com e-mail que comece com "teste".'); return f.call(this, email, ...x); };
    const b = document.createElement('button'); b.type = 'button'; b.className = 'teste-selo'; b.textContent = 'TESTE'; b.setAttribute('aria-label', 'Versão de teste: saiba mais'); b.onclick = () => this.janela(); document.body.appendChild(b);
    const vigia = setInterval(() => { // depois que o app abre pela primeira vez, sem conta: carrega os pacientes inventados
      if (!$('#main')?.childElementCount || typeof S !== 'function' || !DB.get('settings', 'main')) return; clearInterval(vigia); if (this.conta() || temDados()) return;
      S().onboarding = true; saveS(); $$('#modals .overlay').forEach(o => o.remove()); loadDemo(); buildShell(); render(); this.janela();
    }, 100);
  },
};
Teste.liga();
