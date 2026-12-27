/* ======================= Quem está usando: dentista ou recepção =======================
   É uma separação dentro do app (cada um entra com a própria senha na tela de bloqueio), não uma conta diferente na nuvem.
   S().equipe.recepcao = { ativo, nome, pin, descontoMax (0 a 100, sem valor = 10), ve: { financeiro, prontuario, relatorios, config } }  (tudo que não está marcado fica escondido)
   Sem recepção ativa, todo mundo é dentista, como antes. */
const PERFIL_AREAS = { prontuario: 'Prontuário e parte clínica', financeiro: 'Financeiro completo', relatorios: 'Relatórios e valores do mês', config: 'Configurações' };
const PERFIL_SO_DONA = ['conta', 'equipe', 'backup', 'ia', 'avancado']; // seções das Configurações que nunca abrem para a recepção
const Perfil = {
  atual: 'dentista', certo: false, _guarda: {}, // certo: a pessoa digitou a senha com a recepção ligada
  rec: () => S()?.equipe?.recepcao || {},
  ativo() { return !!(this.rec().ativo && this.rec().pin && S().pin); },
  // vale o perfil de quem entrou: se a recepção for desligada em outro aparelho, ninguém ganha acesso sem digitar a senha
  recepcao() { return this.atual === 'recepcao'; },
  // area: 'prontuario' | 'financeiro' | 'relatorios' | 'config'
  pode(area) { return !this.recepcao() || !!this.rec().ve?.[area]; },
  // o #/financeiro abre sempre: a tela mostra a visão reduzida quando for o caso
  podeTela(tela, sec) { if (!this.recepcao()) return true; return tela === 'config' ? this.pode('config') && !PERFIL_SO_DONA.includes(sec) : tela === 'relatorios' ? this.pode('relatorios') : true; },
  // nome de quem está usando, para assinar adendos, histórico e atividades
  autor() { const c = S().clinica; return this.recepcao() ? (this.rec().nome || 'Recepção') : [c.titulo, c.profissional].filter(Boolean).join(' ') || 'Profissional'; },
  curto() { const c = S().clinica; return this.recepcao() ? (this.rec().nome || 'Recepção') : [c.titulo, String(c.profissional || '').split(' ')[0]].filter(Boolean).join(' ') || 'Dentista'; },

  /* Troca de pessoa, depois da senha conferida. O que uma deixou aberto sai da tela e volta quando ela entrar de novo. */
  entrar(quem) {
    const antes = this.atual, sabia = this.certo; this.atual = quem; this.certo = this.ativo(); if (antes === quem) return this.pintar();
    Lock.cancelar();
    if (typeof Anam !== 'undefined' && Anam.el && !Anam.st?.paciente) { Anam.gravaJa(); Anam.fechar(); }
    if (sabia) this._guarda[antes] = { h: location.hash, n: [...$('#modals').children, ...$$('body > .orc-show, body > .viewer')] };
    $$('video').forEach(v => v.srcObject?.getTracks?.().forEach(t => t.stop())); // câmera não fica ligada para a próxima pessoa
    const g = this._guarda[quem]; delete this._guarda[quem]; $$('#modals > *, body > .orc-show, body > .viewer').forEach(e => e.remove()); $('#toasts').innerHTML = '';
    if (sabia) { history.replaceState(null, '', g?.h || '#/inicio'); Ativ.add('Troca de pessoa'); }
    Cloud._suja = false; buildShell(); render();
    g?.n.forEach(e => (e.matches('.orc-show,.viewer') ? document.body : $('#modals')).append(e)); document.documentElement.classList.toggle('tem-modal', !!$('#modals .overlay'));
  },
  // chegou configuração nova (outro aparelho ou outra aba): quem está na tela precisa se identificar?
  conferir() {
    if (this.ativo() ? this.certo : !this.recepcao()) return;
    if (S().pin) return Lock.show();
    this.entrar('dentista'); // a dentista tirou a senha do app: volta a ser um acesso só
  },
  async trocar() {
    if (Cloud._suja && !(await UI.confirm('Há algo digitado nesta tela que ainda não foi salvo.', { title: 'Trocar de pessoa', ok: 'Trocar assim mesmo', cancel: 'Voltar e salvar' }))) return;
    Lock.show();
  },
  linha: () => `<span class="i">${icon('user', 18)}</span><span class="t"><b>${esc(Perfil.curto())}</b><small>${Perfil.recepcao() ? 'Recepção' : 'Dentista'}</small></span><button type="button" class="btn sm" onclick="Perfil.trocar()" aria-label="Trocar de pessoa">Trocar</button>`,
  pintar() { const s = $('.sidebar'), e = $('.sh-quem', s || undefined); if (!s) return; s.classList.toggle('com-quem', this.ativo()); if (e) e.innerHTML = this.ativo() ? this.linha() : ''; },
  // recusa ações que são só da dentista
  barra(msg = 'Só a dentista pode fazer isso. Toque em Trocar para ela entrar.') { if (!this.recepcao()) return false; UI.toast(msg, 'err'); return true; },
};
