/* Link: .../ficha/?p#<conta>.<convite>. A parte depois do # não é enviada ao servidor da página.
   Rascunho: localStorage 'ficha:<convite>', só no celular da pessoa; sai quando a resposta chega à nuvem ou depois de 15 dias. */
const Ficha = {
  uid: '', id: '', conv: null, st: {}, tela: null,
  URL: 'https://firestore.googleapis.com/v1/',
  raiz: () => `projects/${NUVEM.firebase.projectId}/databases/(default)/documents`,
  casa() { return `${this.raiz()}/clinicas/${this.uid}`; },
  async pede(acao, corpo) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 40000); let r, j;
    try { r = await fetch(this.URL + this.raiz() + ':' + acao, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: c.signal }); j = await r.json(); } catch { throw Object.assign(new Error('rede'), { rede: true }); } finally { clearTimeout(t); }
    const e = (Array.isArray(j) ? j[0] : j)?.error; if (r.ok && !e) return j;
    const cod = e?.status || ''; throw Object.assign(new Error(cod), { cod, rede: r.status >= 500 || r.status === 429 });
  },
  async leConvite() {
    const j = await this.pede('batchGet', { documents: [`${this.casa()}/convites/${this.id}`] }), x = j.find(x => x.found), f = x?.found.fields; if (!f) throw Object.assign(new Error('NOT_FOUND'), { cod: 'NOT_FOUND' });
    let d = {}; try { d = JSON.parse(f.txt?.stringValue || '{}'); } catch {}
    return { ...d, tipo: f.tipo?.stringValue, dia: +(f.dia?.integerValue || 0), n: +(f.n?.integerValue || 0), hora: Date.parse(x.readTime) || Date.now() };
  },

  /* ---------- rascunho no celular ---------- */
  chave() { return 'ficha:' + this.id; },
  carrega() {
    try { Object.keys(localStorage).filter(k => k.startsWith('ficha:')).forEach(k => { const x = JSON.parse(localStorage.getItem(k) || '{}'); if (!(Date.now() - x.em < 15 * 864e5)) localStorage.removeItem(k); }); this.st = JSON.parse(localStorage.getItem(this.chave()) || '{}') || {}; } catch { this.st = {}; }
  },
  guarda() { this.st.em = Date.now(); try { localStorage.setItem(this.chave(), JSON.stringify(this.st)); } catch {} },

  /* ---------- telas ---------- */
  mostra(h, classe = 'an-centro') { this.tela.hidden = false; this.tela.innerHTML = `<header class="an-topo"><img src="${esc(FichaEstado.clinica.logo)}" alt=""><div class="grow"><b>${esc(FichaEstado.clinica.nome)}</b></div></header><main class="an-corpo ${classe}">${h}</main>`; $('main', this.tela).scrollTop = 0; },
  contato() { const t = FichaEstado.clinica.telefone, l = t && waLink(t, 'Olá! Recebi o link da ficha e preciso de ajuda.'); return l ? `<a class="btn an-gr fi-wa" href="${esc(l)}">${icon('wa', 20)} Falar com o consultório</a>` : ''; },
  privacidade() { return `<p class="muted small fi-priv">${icon('lock', 15)} Suas respostas vão direto para o consultório da ${esc(FichaEstado.clinica.nome)}. São usadas só para o seu atendimento, e quem as lê é a equipe do consultório.</p>`; },
  async inicia() {
    this.tela = document.createElement('div'); this.tela.className = 'an-tela'; document.body.appendChild(this.tela);
    this.tela.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b && !b.disabled) this[b.dataset.f](b); });
    this.tela.addEventListener('submit', e => { e.preventDefault(); this.lerDados(); });
    this.tela.addEventListener('input', e => this.digita(e));
    const m = /^#([A-Za-z0-9]{6,128})\.([A-Za-z0-9]{24})$/.exec(location.hash); if (!m) return this.invalido();
    [, this.uid, this.id] = m; this.carrega(); FichaEstado.guarda = () => { this.st.anam = FichaEstado.p.anamneseRascPac || null; this.guarda(); };
    this.abre();
  },
  async abre() {
    this.mostra('<p class="muted">Abrindo a ficha…</p>');
    try { this.conv = await this.leConvite(); }
    catch (e) { if (e.rede) return this.mostra(`<h1>Sem internet</h1><p>Não consegui abrir a ficha. Confira a internet e tente de novo.</p><button class="btn primary an-gr" data-f="abre">Tentar de novo</button>`); return this.st.enviada || this.st.tentou ? this.pronto() : this.invalido(); }
    if (this.conv.clinica) Object.assign(FichaEstado.clinica, { nome: this.conv.clinica, telefone: this.conv.tel || '' });
    if (this.st.enviada) return this.pronto();
    this.conv.tipo === 'novo' ? this.dados() : this.paciente();
  },
  invalido() { this.mostra(`<h1>Este link não está mais valendo</h1><p>Ele já foi respondido, venceu ou veio incompleto. Peça um link novo ao consultório.</p>${this.contato()}`); },

  // já é paciente: o convite traz só o primeiro nome e o que muda as perguntas
  paciente() {
    const c = this.conv; FichaEstado.p = { id: 'eu', nome: c.nome || 'paciente', sexo: c.semGest ? 'M' : '', menor: !!c.menor, ad: !!c.ad, responsavel: c.resp || '', ...(this.st.anam ? { anamneseRascPac: this.st.anam } : {}) };
    this.mostra(`<h1>Olá${c.nome ? ', ' + esc(c.nome) : ''}!</h1><p>${c.menor ? 'Antes do atendimento, precisamos saber um pouco da saúde do paciente. Quem responde e assina é o responsável.' : 'Antes do atendimento, precisamos saber um pouco da sua saúde.'} A maioria das perguntas é de sim ou não.</p><p class="muted">Se tiver dúvida em alguma, deixe em branco e pergunte no dia.</p><button class="btn primary an-gr" data-f="saude">${this.st.anam ? 'Continuar de onde parei' : 'Começar'}</button>${this.privacidade()}`);
  },

  // pessoa nova: cadastro curto; a parte de saúde é opcional nesta hora
  BUSCA: ['Avaliação geral', 'Dor ou urgência', 'Limpeza', 'Clareamento', 'Restauração', 'Toxina botulínica', 'Preenchimento', 'Cuidados com a pele'],
  dados() {
    const d = this.st.dados ||= {}, inp = (k, l, x = '', extra = '') => `<label class="fld ${extra}" data-c="${k}"><span>${l}</span><input name="${k}" value="${esc(d[k] || '')}" ${x}><em class="err-t small" data-e></em></label>`;
    const chips = (k, l) => `<div class="an-chips">${l.map(o => `<button type="button" data-f="chip" data-k="${k}" data-v="${esc(o)}" class="${(d[k] || []).includes(o) ? 'on' : ''}" aria-pressed="${(d[k] || []).includes(o)}">${esc(o)}</button>`).join('')}</div>`;
    this.mostra(`<form class="an-col" novalidate><div class="fi-ola"><h1>Olá! Que bom ter você aqui</h1><p>Conte quem você é e o que procura. O consultório recebe na hora e chama você no WhatsApp.</p></div>
      <section class="an-q"><h3>Seus dados</h3><div class="an-det fi-campos">${inp('nome', 'Nome completo', 'autocomplete="name" autocapitalize="words" maxlength="120"', 'fi-t')}${inp('celular', 'Celular com WhatsApp', 'type="tel" inputmode="tel" autocomplete="tel-national" maxlength="24" placeholder="(91) 90000-0000"')}${inp('nascimento', 'Data de nascimento', 'inputmode="numeric" autocomplete="bday" maxlength="10" placeholder="dia/mês/ano"')}${inp('cpf', 'CPF (se quiser)', 'inputmode="numeric" maxlength="14"')}${inp('instagram', 'Instagram (se quiser)', 'autocapitalize="off" maxlength="60" placeholder="@"')}${inp('responsavel', 'Nome do responsável', 'autocapitalize="words" maxlength="120"', 'fi-t fi-resp')}</div></section>
      <section class="an-q"><h3>O que você procura?</h3><div class="an-det">${chips('busca', this.BUSCA)}<input name="outro" value="${esc(d.outro || '')}" maxlength="300" placeholder="Conte com suas palavras, se quiser" aria-label="O que você procura"></div></section>
      <section class="an-q"><h3>Quando fica melhor para você?</h3><div class="an-det">${chips('turno', ['Manhã', 'Tarde', 'Noite', 'Sábado'])}<input name="quando" value="${esc(d.quando || '')}" maxlength="200" placeholder="Algum dia ou horário em especial?" aria-label="Melhor dia ou horário"></div></section>
      ${this.conv.origens?.length ? `<section class="an-q"><h3>Como conheceu o consultório?</h3><div class="an-det">${chips('origem', this.conv.origens)}</div></section>` : ''}
      <button class="btn primary an-gr" type="submit">Continuar ${icon('right', 18)}</button>${this.privacidade()}</form>`, '');
    this.menor();
  },
  chip(b) {
    const d = this.st.dados, k = b.dataset.k, v = b.dataset.v, l = d[k] || [], tem = l.includes(v); d[k] = tem ? l.filter(x => x !== v) : k === 'origem' ? [v] : [...l, v];
    $$(`[data-k="${k}"]`, this.tela).forEach(x => { const on = d[k].includes(x.dataset.v); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); this.guarda();
  },
  digita(e) {
    const i = e.target; if (!i.name || !this.st.dados) return;
    if (i.name === 'celular') i.value = maskPhone(i.value.replace(/^\+?55(?=\d{10})/, '')); if (i.name === 'cpf') i.value = maskCPF(i.value);
    if (i.name === 'nascimento' && e.inputType !== 'deleteContentBackward') i.value = digits(i.value).slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
    this.st.dados[i.name] = i.value; const er = $('[data-e]', i.closest('.fld') || document.createElement('i')); if (er) er.textContent = ''; if (i.name === 'nascimento') this.menor(); clearTimeout(this._g); this._g = setTimeout(() => this.guarda(), 500);
  },
  nasc() { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(this.st.dados?.nascimento || ''); if (!m) return ''; const s = `${m[3]}-${m[2]}-${m[1]}`, d = parseISO(s); return iso(d) === s && s <= todayISO() && +m[3] > 1900 ? s : ''; },
  eMenor() { const n = this.nasc(); return !!n && idade(n) < 18; },
  menor() { const r = $('.fi-resp', this.tela); if (r) r.hidden = !this.eMenor(); },
  lerDados() {
    const d = this.st.dados, erros = {}, n = (d.nome || '').trim().replace(/\s+/g, ' ');
    if (!n.includes(' ')) erros.nome = 'Escreva o nome e o sobrenome'; if (![10, 11].includes(digits(d.celular).length)) erros.celular = 'Confira o número, com o DDD';
    if (!this.nasc()) erros.nascimento = d.nascimento ? 'Confira a data: dia, mês e ano' : 'Precisamos da data de nascimento'; if (d.cpf && !cpfValido(d.cpf)) erros.cpf = 'Confira o CPF, ou deixe em branco';
    if (this.eMenor() && !(d.responsavel || '').trim().includes(' ')) erros.responsavel = 'Escreva o nome completo do responsável';
    $$('.fld', this.tela).forEach(f => { $('[data-e]', f).textContent = erros[f.dataset.c] || ''; }); const p = $$('.fld', this.tela).find(f => erros[f.dataset.c]);
    if (p) { p.scrollIntoView({ block: 'center' }); $('input', p).focus(); return; }
    d.nome = n; this.guarda(); this.escolhe();
  },
  escolhe() {
    this.mostra(`<h1>Quer adiantar a ficha de saúde?</h1><p>São perguntas rápidas, a maioria de sim ou não. Respondendo agora, você não precisa preencher no dia.</p><button class="btn primary an-gr" data-f="saude">${this.st.anam ? 'Continuar a ficha de saúde' : 'Responder agora'}</button><button class="btn an-gr" data-f="semSaude">Enviar só meus dados</button><button class="btn ghost" data-f="dados">${icon('left', 16)} Voltar</button>`);
  },
  semSaude() { this.st.pronta = null; this.envia(); },
  saude() {
    if (this.conv.tipo === 'novo') { const d = this.st.dados; FichaEstado.p = { id: 'eu', nome: d.nome, nascimento: this.nasc(), menor: this.eMenor(), responsavel: this.eMenor() ? d.responsavel.trim() : '', ...(this.st.anam ? { anamneseRascPac: this.st.anam } : {}) }; }
    this.tela.hidden = true; Anam.abrir('eu', true); window.removeEventListener('keydown', Anam._tecla, true); Anam.draw();
  },

  /* ---------- envio ---------- */
  corpo() {
    const st = this.st, d = st.dados, o = { v: 1 };
    if (this.conv.tipo === 'novo') o.dados = { nome: d.nome, celular: d.celular, nascimento: this.nasc(), cpf: d.cpf || '', instagram: (d.instagram || '').trim(), responsavel: this.eMenor() ? d.responsavel.trim() : '', interesse: [...(d.busca || []), (d.outro || '').trim()].filter(Boolean).join(', '), quando: [...(d.turno || []), (d.quando || '').trim()].filter(Boolean).join(', '), origem: d.origem?.[0] || '' };
    if (st.pronta) o.anam = st.pronta; return JSON.stringify(o);
  },
  async envia() {
    if (this._indo) return; this._indo = true; this.mostra('<p class="muted">Enviando suas respostas…</p>');
    const st = this.st, novo = this.conv.tipo === 'novo'; st.rid ||= novo ? Ficha.sorteia() : this.id; const antes = st.tentou; st.tentou = true; this.guarda();
    const nome = `${this.casa()}/respostas/${st.rid}`;
    try {
      for (let v = 0; ; v++) {
        const w = [{ update: { name: nome, fields: { conv: { stringValue: this.id }, txt: { stringValue: this.corpo() } } }, updateTransforms: [{ fieldPath: 'em', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }];
        if (novo) { // o link aberto a todos tem limite por dia, contado no próprio convite
          const c = v ? await this.leConvite() : this.conv = { ...this.conv, ...await this.leConvite() }, dia = Math.floor(c.hora / 864e5), n = c.dia === dia ? c.n + 1 : 1; if (n > 60) throw Object.assign(new Error('cheio'), { cheio: true });
          w.push({ update: { name: `${this.casa()}/convites/${this.id}`, fields: { dia: { integerValue: String(dia) }, n: { integerValue: String(n) }, ult: { stringValue: st.rid } } }, updateMask: { fieldPaths: ['dia', 'n', 'ult'] }, currentDocument: { exists: true } });
        }
        try { await this.pede('commit', { writes: w }); break; }
        catch (e) {
          if (e.cod === 'ALREADY_EXISTS') break; // a tentativa anterior chegou e só a confirmação se perdeu
          if (novo && v < 4 && ['PERMISSION_DENIED', 'ABORTED', 'FAILED_PRECONDITION'].includes(e.cod)) { await new Promise(s => setTimeout(s, 300 + Math.random() * 900 * (v + 1))); continue; } // duas pessoas ao mesmo tempo
          throw e;
        }
      }
      this.st = { enviada: true }; this.guarda(); this.pronto();
    } catch (e) {
      if (!e.rede && !e.cheio && antes && e.cod === 'PERMISSION_DENIED') { this.st = { enviada: true }; this.guarda(); return this.pronto(); } // já tinha chegado
      if (!e.rede && !e.cheio && !novo) { st.tentou = antes; this.guarda(); const ok = await this.leConvite().then(() => true, x => x.rede); if (!ok) return this.invalido(); }
      this.mostra(`<h1>Ainda não foi enviado</h1><p>${e.rede ? 'A internet falhou no meio do caminho.' : e.cheio ? 'Hoje já recebemos muitas fichas por este link. Tente amanhã ou fale com o consultório.' : 'O consultório não conseguiu receber agora.'} <b>Suas respostas continuam guardadas neste celular.</b></p><button class="btn primary an-gr" data-f="envia">Tentar de novo</button>${this.contato()}`);
    } finally { this._indo = false; }
  },
  sorteia: () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x % 56]).join(''),
  pronto() {
    const novo = this.conv?.tipo === 'novo';
    this.mostra(`${icon('check', 64, 1.6)}<h1>Tudo certo, obrigada!</h1><p>${novo ? 'O consultório recebeu seus dados e vai chamar você no WhatsApp.' : 'O consultório recebeu suas respostas. Até o dia do atendimento!'}</p><p class="muted">Se algo mudar ou precisar corrigir, avise a equipe. Já pode fechar esta página.</p>${this.contato()}${novo ? '<button class="btn ghost" data-f="outra">Preencher para outra pessoa</button>' : ''}`);
  },
  outra() { this.st = {}; this.guarda(); this.dados(); },
};
// a anamnese do app, sem o que é da equipe
Object.assign(Anam, {
  remota: true, fimTxt: 'Enviar',
  salvar() {
    const s = this.st; if (s.salvo) return; const meds = s.r.medicamentos?.v === 'S' ? s.meds.map(m => ({ nome: (m.nome || '').trim(), uso: (m.uso || '').trim() })).filter(m => m.nome) : [];
    this.gravaJa(); Ficha.st.pronta = { r: clone(s.r), meds, sig: this.assinante(FichaEstado.p) ? s.sig : '' }; Ficha.guarda(); this.fechar(); Ficha.envia();
  },
});
Ficha.inicia();
