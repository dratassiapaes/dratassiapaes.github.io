/* ======================= ANAMNESE =======================
   p.anamnese = { data, em, r: { chave: { v, d } }, meds, obs, assinatura, assinadoEm, origem, revisadaEm }
   p.anamneseHist = versões anteriores (a mais nova primeiro). alergiaAlerta() e pacAlertas() leem p.anamnese.r. */
[['Saúde geral', 'osteoporose', 'Usa ou já usou remédio para osteoporose ou para os ossos? Qual?', 'yn'], ['Saúde geral', 'cancer', 'Faz ou já fez quimioterapia ou radioterapia?', 'yn'], ['Estética', 'interesseEst', 'Já fez ou quer fazer algum procedimento estético?', 'yn']]
  .forEach(([sec, ...q]) => { if (ANAMNESE[sec] && !Object.values(ANAMNESE).flat().some(x => x[0] === q[0])) sec === 'Estética' ? ANAMNESE[sec].unshift(q) : ANAMNESE[sec].push(q); });

const Anam = {
  st: null, el: null,
  PRIMEIRO: ['alergia', 'medicamentos', 'tratamento', 'anestesia', 'coagulacao', 'gestante'],
  EST: ['toxinaPrev', 'preenchPrev', 'bioPrev'], // guardam também produto, região, data e reação
  ATALHOS: {
    alergia: ['Dipirona', 'Penicilina / amoxicilina', 'AAS', 'Anti-inflamatório', 'Anestésico', 'Látex', 'Iodo', 'Metais', 'Alimentos', 'Cosméticos'],
    fumante: ['Cigarro', 'Cigarro eletrônico', 'Narguilé', 'Parei'], escovacao: ['1 vez', '2 vezes', '3 ou mais'], ultimaConsulta: ['Menos de 6 meses', '6 meses a 1 ano', 'Mais de 1 ano', 'Primeira vez'], gestante: ['Gestante', 'Amamentando'], respiratorio: ['Asma', 'Bronquite', 'Rinite', 'Sinusite'], diabetes: ['Tipo 1', 'Tipo 2', 'Controlado', 'Não controlado'], hipertensao: ['Controlada', 'Não controlada'], tireoide: ['Hipotireoidismo', 'Hipertireoidismo'], infecto: ['Hepatite B', 'Hepatite C', 'HIV', 'Outra'], sol: ['Uso protetor todo dia', 'Uso às vezes', 'Não uso'],
  },
  DICA: { alergia: 'A que você tem alergia e o que acontece', tratamento: 'Qual tratamento e com qual médico', anestesia: 'O que aconteceu', coagulacao: 'Qual problema ou qual remédio', gestante: 'De quantas semanas', cardio: 'Qual problema; tem marcapasso?', cirurgias: 'Quais e quando', acidos: 'Qual produto', autoimune: 'Qual doença', osteoporose: 'Nome do remédio e por quanto tempo', cancer: 'Qual tratamento, região e quando', isotretinoina: 'Quando parou' },
  meses: () => S().anamneseMeses ?? 6,
  vencida: p => !!(p.anamnese?.data && Anam.meses() && p.anamnese.data < addMonths(todayISO(), -Anam.meses())),
  meds: a => a?.r?.medicamentos?.v === 'S' ? (a.meds?.length ? a.meds : a.r.medicamentos.d ? [{ nome: a.r.medicamentos.d, uso: '' }] : []) : [],
  pergunta: k => Object.values(ANAMNESE).flat().find(q => q[0] === k),
  visivel: ([k], r, p) => !(k === 'gestante' && p.sexo === 'M') && !(k !== 'interesseEst' && r.interesseEst?.v === 'N' && ANAMNESE['Estética'].some(q => q[0] === k)),
  etapas(p, r) {
    const g = ANAMNESE['Saúde geral'], v = l => l.filter(q => this.visivel(q, r, p));
    const e = [{ t: 'Alergias e remédios', qs: v(this.PRIMEIRO.map(k => g.find(q => q[0] === k)).filter(Boolean)) }, { t: 'Sua saúde', qs: v(g.filter(q => !this.PRIMEIRO.includes(q[0]))) }];
    Object.entries(ANAMNESE).forEach(([s, qs]) => { if (s !== 'Saúde geral') e.push({ t: { 'Odontológica': 'Dentes e gengiva', 'Estética': 'Pele e estética' }[s] || s, qs: v(qs) }); });
    return [...e, { t: 'Conferir e assinar', fim: true, qs: [] }];
  },
  detalhe(k, a) { return [a?.prod, a?.regiao, a?.quando, a?.reacao && 'reação: ' + a.reacao, a?.d].filter(Boolean).join(' · '); },
  resposta(k, a, meds) { const q = this.pergunta(k); if (!a?.v) return '—'; const d = k === 'medicamentos' && meds?.length ? meds.map(m => m.nome + (m.uso ? ` (${m.uso})` : '')).join('; ') : this.detalhe(k, a); return q?.[2] === 'yn' ? (a.v === 'S' ? 'Sim' : 'Não') + (d ? ' — ' + d : '') : a.v; },
  difs(a, b) { return Object.values(ANAMNESE).flat().filter(([k]) => this.resposta(k, a.r?.[k], a.meds) !== this.resposta(k, b.r?.[k], b.meds)).map(q => q[0]); },
  versoes: p => p.anamnese?.data ? [p.anamnese, ...(p.anamneseHist || [])] : [...(p.anamneseHist || [])],

  /* ---------- preenchimento em tela cheia ---------- */
  abrir(pid, paciente = false) {
    const p = pac(pid), base = p.anamneseRasc || p.anamnese || {}; this.fechar();
    this.st = { pid, paciente, i: 0, r: clone(base.r || {}), meds: clone(p.anamneseRasc ? base.meds || [] : this.meds(p.anamnese)), obs: base.obs || '', rasc: p.anamneseRasc?.em || '', sig: '', aviso: '', insistiu: -1, mudou: false };
    this.el = document.createElement('div'); this.el.className = 'an-tela'; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', 'Anamnese'); document.body.appendChild(this.el);
    ['#app', '#modals'].forEach(s => { const e = $(s); if (e) e.inert = true; }); // o que está atrás não recebe toque nem teclado
    this._tecla = e => { if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && !/^[acvxz]$/i.test(e.key))) { e.stopImmediatePropagation(); e.preventDefault(); } };
    window.addEventListener('keydown', this._tecla, true);
    this.el.addEventListener('click', e => this.clique(e)); this.el.addEventListener('input', e => this.digita(e)); this.el.addEventListener('submit', e => { e.preventDefault(); this.tentarSair(); });
    paciente ? this.boasVindas() : this.draw();
  },
  fechar() { clearTimeout(this._rt); if (this.el) { this.el.remove(); this.el = null; } window.removeEventListener('keydown', this._tecla, true); ['#app', '#modals'].forEach(s => { const e = $(s); if (e) e.inert = false; }); },
  entregar(pid) {
    const pin = !!S().pin, p = pac(pid);
    UI.modal({ title: 'Entregar o aparelho ao paciente', size: 'sm', body: `<p style="margin-top:0"><b>${esc(p.nome)}</b> vai ver somente as perguntas da anamnese, em tela cheia. Agenda, fichas e valores ficam escondidos.</p>
      ${pin ? `<div class="alert ok">${icon('lock')}<div>Para sair, será preciso digitar a <b>sua senha do app</b>.</div></div>` : `<div class="alert warn">${icon('alert')}<div>O app está <b>sem senha</b>, então qualquer pessoa consegue sair desta tela. Crie uma em <a href="#/config" onclick="UI.close()">Configurações</a> para ficar protegido.</div></div>`}
      <p class="muted small" style="margin-bottom:0">Para impedir também a troca de aplicativo, ligue o Acesso Guiado do iPad (Ajustes, Acessibilidade).</p>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Começar', cls: 'primary', icon: 'pacTablet', onClick: () => { setTimeout(() => this.abrir(pid, true)); } }] });
  },
  rascunho() { clearTimeout(this._rt); this._rt = setTimeout(() => { const s = this.st; if (!s?.mudou || !this.el) return; const p = pac(s.pid); if (!p) return; p.anamneseRasc = { em: new Date().toISOString(), r: clone(s.r), meds: clone(s.meds), obs: s.obs }; DB.put('patients', p); }, 1200); },
  topo(t, prog) { const c = S().clinica; return `<header class="an-topo">${c.logo ? `<img src="${c.logo}" alt="">` : ''}<div class="grow"><b>${esc(t)}</b>${prog || ''}</div><button class="btn ghost" data-a="sair">${this.st.paciente ? icon('lock', 18) : icon('x', 20)}<span>${this.st.paciente ? 'Equipe' : 'Fechar'}</span></button></header>`; },
  boasVindas() { const p = pac(this.st.pid); this.el.innerHTML = `${this.topo(S().clinica.nome)}<main class="an-corpo an-centro"><h1>Olá, ${esc((p.apelido || p.nome).split(' ')[0])}!</h1><p>Antes do atendimento, precisamos saber um pouco da sua saúde. São perguntas de sim ou não e leva poucos minutos.</p><p class="muted">Se tiver dúvida em alguma, deixe em branco e pergunte à equipe.</p><button class="btn primary an-gr" data-a="comecar">Começar</button></main>`; },
  q([k, rot, tipo, ops]) {
    const a = this.st.r[k] || {}, id = `data-k="${k}"`; let campo = '', det = ''; const at = this.ATALHOS[k] || [];
    const chips = (alvo, l) => l.length ? `<div class="an-chips">${l.map(o => `<button type="button" data-chip="${esc(o)}" data-alvo="${alvo}" class="${String(a[alvo] || '').split(', ').includes(o) ? 'on' : ''}">${esc(o)}</button>`).join('')}</div>` : '';
    if (tipo === 'yn') {
      campo = `<div class="an-sn"><button type="button" data-v="S" class="${a.v === 'S' ? 'on s' : ''}" aria-pressed="${a.v === 'S'}">Sim</button><button type="button" data-v="N" class="${a.v === 'N' ? 'on n' : ''}" aria-pressed="${a.v === 'N'}">Não</button></div>`;
      if (a.v === 'S' && k === 'medicamentos') det = `<div class="an-det">${(this.st.meds.length ? this.st.meds : [{}]).map((m, i) => `<div class="an-med"><input data-med="${i}.nome" value="${esc(m.nome || '')}" placeholder="Nome do remédio" aria-label="Nome do remédio"><input data-med="${i}.uso" value="${esc(m.uso || '')}" placeholder="Dose e quando toma" aria-label="Dose e quando toma"><button type="button" class="btn ghost icon" data-a="medx" data-i="${i}" aria-label="Retirar remédio">${icon('x', 18)}</button></div>`).join('')}<button type="button" class="btn" data-a="medmais">${icon('plus', 18)} Outro remédio</button></div>`;
      else if (a.v === 'S' && this.EST.includes(k)) det = `<div class="an-det an-est">${[['quando', 'Quando foi', 'Ex.: março de 2026'], ['prod', 'Produto ou marca', 'Se souber'], ['regiao', 'Em qual região', 'Ex.: testa, lábios'], ['reacao', 'Teve alguma reação?', 'Deixe vazio se não teve']].map(([c, l, h]) => `<label class="fld"><span>${l}</span><input data-c="${c}" value="${esc(a[c] || '')}" placeholder="${h}"></label>`).join('')}<label class="fld an-tudo"><span>Outros detalhes</span><input data-c="d" value="${esc(a.d || '')}"></label></div>`;
      else if (a.v === 'S' && k !== 'interesseEst') det = `<div class="an-det">${chips('d', at)}<input data-c="d" value="${esc(a.d || '')}" placeholder="${esc(this.DICA[k] || 'Conte mais, se quiser')}" aria-label="Detalhes"></div>`;
      else if (a.v === 'N' && a.d) det = `<div class="an-det"><input data-c="d" value="${esc(a.d)}" aria-label="Observação"></div>`;
    } else if (tipo === 'sel') campo = `<div class="an-ops">${ops.filter(Boolean).map(o => `<button type="button" data-op="${esc(o)}" class="${a.v === o ? 'on' : ''}">${esc(o)}</button>`).join('')}</div>`;
    else campo = `<div class="an-det">${chips('v', at)}<input data-c="v" value="${esc(a.v || '')}" aria-label="${esc(rot)}"></div>`;
    return `<section class="an-q ${tipo}" ${id}><div class="an-l"><h3>${esc(rot)}</h3>${tipo === 'yn' ? campo : ''}</div>${tipo === 'yn' ? '' : campo}${det}</section>`;
  },
  faltam(qs) { return qs.filter(([k, , t]) => t === 'yn' && !this.st.r[k]?.v); },
  draw(rolar = true) {
    const s = this.st, p = pac(s.pid), et = this.etapas(p, s.r); s.i = Math.min(s.i, et.length - 1); const e = et[s.i], y = $('.an-corpo', this.el)?.scrollTop || 0;
    const prog = `<div class="an-prog" aria-label="Etapa ${s.i + 1} de ${et.length}">${et.map((x, i) => `<button data-a="ir" data-i="${i}" class="${i === s.i ? 'on' : i < s.i ? 'ok' : ''}" title="${x.t}" aria-label="${x.t}"><i></i></button>`).join('')}</div>`;
    this.el.innerHTML = `${this.topo(s.paciente ? e.t : `${p.nome} · ${e.t}`, prog)}<main class="an-corpo"><div class="an-col">
      ${s.rasc && s.i === 0 ? `<div class="alert info">${icon('history')}<div>Continuando de onde parou em ${fmtDate(s.rasc)}. ${s.paciente ? '' : '<button class="btn sm pac-alvo" data-a="descartar">Descartar rascunho</button>'}</div></div>` : ''}
      ${e.fim ? this.fim(p, et) : (s.paciente || !this.faltam(e.qs).length ? '' : `<div class="right"><button class="btn sm pac-alvo" data-a="naos">${icon('check', 16)} Responder “Não” nas que faltam</button></div>`) + e.qs.map(q => this.q(q)).join('')}</div></main>
      <footer class="an-pe"><div class="an-aviso" role="status">${s.aviso}</div><button class="btn" data-a="volta" ${s.i ? '' : 'disabled'}>${icon('left', 18)} Voltar</button>${e.fim ? `<button class="btn primary an-gr" data-a="salvar">${icon('check', 18)} ${s.paciente ? 'Concluir' : 'Salvar anamnese'}</button>` : `<button class="btn primary an-gr" data-a="segue">Continuar ${icon('right', 18)}</button>`}</footer>`;
    if (e.fim) this.ligaAssinatura(); if (!rolar) $('.an-corpo', this.el).scrollTop = y;
  },
  fim(p, et) {
    const s = this.st, f = et.flatMap((e, i) => this.faltam(e.qs).map(q => [q, i])), sim = et.flatMap(e => e.qs).filter(([k, , t]) => t === 'yn' && k !== 'interesseEst' && s.r[k]?.v === 'S');
    return `${f.length ? `<div class="alert warn">${icon('alert')}<div>${f.length === 1 ? 'Ficou 1 pergunta sem resposta' : `Ficaram ${f.length} perguntas sem resposta`}:<div class="an-falta">${f.slice(0, 8).map(([q, i]) => `<button data-a="ir" data-i="${i}">${esc(q[1])}</button>`).join('')}${f.length > 8 ? `<span>e mais ${f.length - 8}</span>` : ''}</div></div></div>` : ''}
      <section class="an-q"><h3>Você respondeu “Sim” para</h3>${sim.length ? sim.map(([k, l]) => `<div class="an-res"><b>${esc(l)}</b><span>${esc(this.resposta(k, s.r[k], s.meds.filter(m => m.nome)).replace(/^Sim( — )?/, '') || 'sem detalhes')}</span></div>`).join('') : '<p class="muted" style="margin:6px 0 0">Nenhuma pergunta.</p>'}</section>
      ${s.paciente ? '' : `<section class="an-q"><h3>Observações da profissional</h3><div class="an-det"><textarea data-obs rows="3" placeholder="Só a equipe vê este campo">${esc(s.obs)}</textarea></div></section>`}
      <section class="an-q"><h3>Assinatura ${pacMenor(p) ? 'do responsável' : 'do paciente'}</h3><p class="muted small" style="margin:4px 0 10px">Declaro que as respostas são verdadeiras e que avisarei se algo mudar.</p><canvas class="sigpad"></canvas><button class="btn sm ghost pac-alvo" data-a="limpa">Limpar assinatura</button></section>`;
  },
  ligaAssinatura() {
    const s = this.st, c = $('.sigpad', this.el), dpr = Math.min(2, devicePixelRatio || 1); c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#1a1a2e'; let on = false, l;
    if (s.sig) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0, im.width * c.clientHeight / im.height, c.clientHeight); im.src = s.sig; }
    const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = e => { on = true; l = pos(e); c.setPointerCapture(e.pointerId); e.preventDefault(); };
    c.onpointermove = e => { if (!on) return; const n = pos(e); x.lineWidth = e.pointerType === 'pen' ? 1 + (e.pressure || .5) * 2.6 : 2.4; x.beginPath(); x.moveTo(...l); x.lineTo(...n); x.stroke(); l = n; c._ok = true; e.preventDefault(); };
    c.onpointerup = c.onpointercancel = () => { if (on && c._ok) { const k = Math.min(1, 700 / c.width), o = document.createElement('canvas'); o.width = c.width * k; o.height = c.height * k; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); s.sig = o.toDataURL('image/png'); } on = false; };
  },
  digita(e) {
    const s = this.st, i = e.target, k = i.closest('[data-k]')?.dataset.k; s.mudou = true;
    if (i.dataset.med) { const [n, c] = i.dataset.med.split('.'); (s.meds[n] = s.meds[n] || {})[c] = i.value; }
    else if (i.dataset.c) { (s.r[k] = s.r[k] || {})[i.dataset.c] = i.value; $$('[data-chip]', i.closest('.an-q')).forEach(b => { if (b.dataset.alvo === i.dataset.c) b.classList.toggle('on', i.value.split(', ').includes(b.dataset.chip)); }); }
    else if (i.dataset.obs !== undefined) s.obs = i.value; else return;
    this.rascunho();
  },
  clique(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const s = this.st, cx = b.closest('[data-k]'), k = cx?.dataset.k, a = b.dataset.a;
    const troca = () => { cx.outerHTML = this.q(this.pergunta(k)); s.mudou = true; this.rascunho(); };
    if (b.dataset.v) { const r = s.r[k] = s.r[k] || {}; r.v = r.v === b.dataset.v ? '' : b.dataset.v; if (k === 'interesseEst') { s.mudou = true; this.draw(false); this.rascunho(); } else troca(); return; }
    if (b.dataset.op) { const r = s.r[k] = s.r[k] || {}; r.v = r.v === b.dataset.op ? '' : b.dataset.op; return troca(); }
    if (b.dataset.chip) { const r = s.r[k] = s.r[k] || {}, c = b.dataset.alvo, l = String(r[c] || '').split(', ').filter(Boolean), n = l.indexOf(b.dataset.chip); if (c === 'v') r.v = n >= 0 ? '' : b.dataset.chip; else { n >= 0 ? l.splice(n, 1) : l.push(b.dataset.chip); r[c] = l.join(', '); } return troca(); }
    const et = this.etapas(pac(s.pid), s.r); s.aviso = '';
    if (a === 'medmais') { if (!s.meds.length) s.meds.push({}); s.meds.push({}); troca(); $$('[data-med$=nome]', this.el).pop()?.focus(); }
    if (a === 'medx') { s.meds.splice(+b.dataset.i, 1); troca(); }
    if (a === 'comecar') this.draw();
    if (a === 'volta') { s.i--; this.draw(); }
    if (a === 'ir') { s.i = +b.dataset.i; this.draw(); }
    if (a === 'naos') { this.faltam(et[s.i].qs).forEach(([q]) => s.r[q] = { ...(s.r[q] || {}), v: 'N' }); s.mudou = true; this.draw(false); this.rascunho(); }
    if (a === 'segue') { const f = this.faltam(et[s.i].qs);
      if (s.paciente && f.length && s.insistiu !== s.i) { s.insistiu = s.i; s.aviso = `${f.length === 1 ? 'Falta 1 resposta' : `Faltam ${f.length} respostas`}. Responda ou toque em Continuar de novo.`; this.draw(false); f.forEach(([q]) => $(`[data-k="${q}"]`, this.el)?.classList.add('falta')); $('.an-q.falta', this.el)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      else { s.i++; this.draw(); } }
    if (a === 'limpa') { s.sig = ''; this.draw(false); }
    if (a === 'descartar') { const p = pac(s.pid); delete p.anamneseRasc; DB.put('patients', p); this.abrir(s.pid, s.paciente); }
    if (a === 'salvar') this.salvar();
    if (a === 'sair') { if (s.paciente) this.painelSair(); else { this.gravaJa(); this.fechar(); if (s.mudou) UI.toast('Rascunho guardado'); refresh(); } }
    if (a === 'ficar') { $('.an-sair', this.el)?.remove(); }
  },
  gravaJa() { const s = this.st; if (!s.mudou || s.salvo) return; const p = pac(s.pid); p.anamneseRasc = { em: new Date().toISOString(), r: clone(s.r), meds: clone(s.meds), obs: s.obs }; DB.put('patients', p); },
  salvar() {
    const s = this.st, p = pac(s.pid), ant = p.anamnese, agora = new Date().toISOString(); if (!p) return; const meds = s.r.medicamentos?.v === 'S' ? s.meds.map(m => ({ nome: (m.nome || '').trim(), uso: (m.uso || '').trim() })).filter(m => m.nome) : [];
    if (s.r.medicamentos) s.r.medicamentos.d = meds.map(m => m.nome + (m.uso ? ` (${m.uso})` : '')).join('; ');
    // Correção logo após salvar, sem assinatura, substitui; qualquer outra coisa gera versão nova e guarda a anterior.
    const correcao = ant?.em && !ant.assinatura && !s.paciente && ant.origem !== 'paciente' && Date.now() - new Date(ant.em) < 6e5;
    if (ant?.data && !correcao) p.anamneseHist = [ant, ...(p.anamneseHist || [])];
    p.anamnese = { data: todayISO(), em: agora, r: s.r, meds, obs: s.obs, assinatura: s.sig, assinadoEm: s.sig ? agora : '', origem: s.paciente ? 'paciente' : 'equipe' };
    delete p.anamneseRasc; clearTimeout(this._rt); s.mudou = false; s.salvo = true; DB.put('patients', p);
    if (!s.paciente) { this.fechar(); UI.toast('Anamnese salva'); refresh(); return; }
    this.el.innerHTML = `<main class="an-corpo an-centro">${icon('check', 64, 1.6)}<h1>Tudo certo, obrigada!</h1><p>Suas respostas foram guardadas. Agora é só devolver o aparelho para a equipe.</p><button class="btn an-gr" data-a="sair">${icon('lock', 18)} Sou da equipe</button></main>`;
  },
  erros: 0, ate: 0,
  painelSair() {
    if ($('.an-sair', this.el)) return; const pin = !!S().pin; const d = document.createElement('div'); d.className = 'an-sair';
    d.innerHTML = `<form class="card"><h3>${icon('lock')} Só para a equipe</h3>${pin ? `<label class="fld"><span>Senha do app</span><input type="password" name="pw" autocomplete="off"></label>` : '<p class="muted" style="margin:0 0 12px">Se você é paciente, toque em “Continuar respondendo”.</p>'}<div class="err-t small" data-msg></div><button class="btn primary an-gr" type="submit">Voltar para o app</button><button class="btn an-gr" type="button" data-a="ficar">${this.st.salvo ? 'Cancelar' : 'Continuar respondendo'}</button></form>`;
    this.el.appendChild(d); $('input', d)?.focus();
  },
  async tentarSair() {
    const inp = $('.an-sair [name=pw]', this.el), msg = $('.an-sair [data-msg]', this.el); if (!msg) return;
    if (S().pin) {
      if (Date.now() < this.ate) { msg.textContent = `Muitas tentativas. Espere ${Math.ceil((this.ate - Date.now()) / 1000)} segundos.`; return; }
      if (!(await checkPin(inp?.value || ''))) { if (++this.erros >= 5) { this.erros = 0; this.ate = Date.now() + 30000; } msg.textContent = 'Senha incorreta'; if (inp) inp.value = ''; return; }
    }
    const { pid } = this.st; this.erros = 0; this.gravaJa(); this.fechar(); const h = `#/paciente/${pid}/anamnese`; if (location.hash !== h) location.hash = h; else refresh();
  },

  /* ---------- leitura ---------- */
  corpo(p, a, mud = []) {
    const secs = Object.entries(ANAMNESE).map(([s, qs]) => [s, qs.filter(q => this.visivel(q, a.r || {}, p))]); const m = k => mud.includes(k) ? ' mud' : '';
    const sim = secs.flatMap(x => x[1]).filter(([k, , t]) => t === 'yn' && k !== 'interesseEst' && a.r?.[k]?.v === 'S');
    return `${sim.length ? `<div class="an-sims">${sim.map(([k, l]) => `<div class="${m(k)}"><b>${esc(l)}</b><span>${esc(this.resposta(k, a.r[k], a.meds).replace(/^Sim( — )?/, '') || 'Sim')}</span></div>`).join('')}</div>` : '<p class="muted">Nenhuma resposta “Sim”.</p>'}
      ${secs.map(([s, qs]) => { const resto = qs.filter(([k, , t]) => k !== 'interesseEst' && !(t === 'yn' && a.r?.[k]?.v === 'S')); const l = f => resto.filter(f).map(q => q); const txt = l(([k, , t]) => t !== 'yn' && a.r?.[k]?.v), nao = l(([k, , t]) => t === 'yn' && a.r?.[k]?.v === 'N'), sem = l(([k]) => !a.r?.[k]?.v);
        return txt.length || nao.length || sem.length ? `<div class="an-sec"><h4>${s}</h4>${txt.map(([k, t]) => `<div class="an-res${m(k)}"><b>${esc(t)}</b><span>${esc(a.r[k].v)}</span></div>`).join('')}${nao.length ? `<div class="an-nao"><b>Respondeu “Não”</b>${nao.map(([k, t]) => `<span class="${m(k)}">${esc(t.replace(/\?.*$/, ''))}${a.r[k].d ? ` (${esc(a.r[k].d)})` : ''}</span>`).join('')}</div>` : ''}${sem.length ? `<div class="an-nao sem"><b>Sem resposta</b>${sem.map(([k, t]) => `<span class="${m(k)}">${esc(t.replace(/\?.*$/, ''))}</span>`).join('')}</div>` : ''}</div>` : ''; }).join('')}
      ${a.obs ? `<div class="an-sec"><h4>Observações da profissional</h4><div class="prewrap">${esc(a.obs)}</div></div>` : ''}
      ${a.assinatura ? `<div class="an-sec"><h4>Assinatura${a.assinadoEm ? ' em ' + new Date(a.assinadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : ''}</h4><img class="sig-img" src="${a.assinatura}" alt="Assinatura"></div>` : ''}`;
  },
  ver(pid, i) {
    const p = pac(pid), vs = this.versoes(p), a = vs[i], ant = vs[i + 1], mud = ant ? this.difs(a, ant) : [];
    UI.modal({ title: `Anamnese de ${fmtDate(a.data)}`, size: 'lg', body: `${mud.length ? `<div class="alert info">${icon('history')}<div>${pacPl(mud.length, 'resposta mudou', 'respostas mudaram')} em relação a ${fmtDate(ant.data)}. Elas estão destacadas.</div></div>` : ''}${this.corpo(p, a, mud)}`, actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => App.printAnamnese(pid, i) }, { label: 'Fechar', cls: 'primary' }] });
  },
  revisar(pid) { const p = pac(pid); p.anamnese.revisadaEm = new Date().toISOString(); DB.put('patients', p); UI.toast('Anamnese revisada'); refresh(); },
  async assinar(pid) { const s = await signaturePad(pacMenor(pac(pid)) ? 'Assinatura do responsável' : 'Assinatura do paciente'); if (!s) return; const p = pac(pid); p.anamnese.assinatura = s; p.anamnese.assinadoEm = new Date().toISOString(); DB.put('patients', p); UI.toast('Assinatura guardada'); refresh(); },
};
PT.anamnese = p => {
  const a = p.anamnese, vs = Anam.versoes(p), id = p.id; const entregar = `<button class="btn" onclick="Anam.entregar('${id}')">${icon('pacTablet', 18)} Entregar ao paciente</button>`;
  if (!a?.data) return `<div class="card an-vazia">${icon('clipboard', 44, 1.4)}<h3>${p.anamneseRasc ? 'Anamnese começada, falta terminar' : 'Anamnese ainda não preenchida'}</h3><p class="muted">Preencha você mesma ou entregue o aparelho: o paciente vê só as perguntas e assina no final.</p><div class="btns" style="justify-content:center"><button class="btn primary" onclick="Anam.abrir('${id}')">${icon('edit', 18)} ${p.anamneseRasc ? 'Continuar' : 'Preencher agora'}</button>${entregar}</div></div>`;
  return `<div class="pac-cols"><div class="card">
      <div class="an-cab"><div class="grow"><b>Respondida em ${fmtDate(a.data)}</b><span>${pacHa(a.data)}${a.origem === 'paciente' ? ' · pelo paciente' : ''} · ${a.assinatura ? '<span class="ok-t">assinada</span>' : 'sem assinatura'}</span></div>
        <div class="btns"><button class="btn primary" onclick="Anam.abrir('${id}')">${icon('refresh', 18)} ${p.anamneseRasc ? 'Continuar atualização' : 'Atualizar'}</button>${entregar}<button class="btn icon" onclick="App.printAnamnese('${id}')" aria-label="Imprimir anamnese">${icon('print', 18)}</button></div></div>
      ${Anam.vencida(p) ? `<div class="alert warn">${icon('clock')}<div><b>Esta anamnese tem mais de ${pacPl(Anam.meses(), 'mês', 'meses')}.</b> Confirme com o paciente se algo mudou.</div></div>` : ''}
      ${a.origem === 'paciente' && !a.revisadaEm ? `<div class="alert info">${icon('pen')}<div class="grow">O paciente respondeu sozinho. Leia com ele antes do atendimento.</div><button class="btn sm pac-alvo" onclick="Anam.revisar('${id}')">Marcar como revisada</button></div>` : ''}
      ${Anam.corpo(p, a)}${a.assinatura ? '' : `<button class="btn mt" onclick="Anam.assinar('${id}')">${icon('pen', 18)} Colher assinatura</button>`}</div>
    <div class="grid" style="align-content:start"><div class="card"><h3>${icon('history')} Versões</h3>${vs.map((v, i) => { const n = vs[i + 1] ? Anam.difs(v, vs[i + 1]).length : -1; return `<button class="an-ver" onclick="Anam.ver('${id}',${i})"><span class="grow"><b>${fmtDate(v.data)}${i ? '' : ' (atual)'}</b><small>${n < 0 ? 'primeira anamnese' : n ? pacPl(n, 'resposta mudou', 'respostas mudaram') : 'nada mudou'}${v.assinatura ? ' · assinada' : ''}</small></span>${icon('right', 18)}</button>`; }).join('')}</div>
      <div class="card"><label class="fld"><span>Avisar que a anamnese está antiga depois de</span><select onchange="S().anamneseMeses=+this.value;saveS();refresh()">${[3, 6, 9, 12, 24, 0].map(m => `<option value="${m}" ${Anam.meses() === m ? 'selected' : ''}>${m ? m + ' meses' : 'Não avisar'}</option>`).join('')}</select></label><div class="tiny muted" style="margin-top:6px">Vale para todos os pacientes.</div></div></div></div>`;
};
App.printAnamnese = (id, i = 0) => {
  const p = pac(id), a = Anam.versoes(p)[i] || {}, r = a.r || {};
  const rows = Object.entries(ANAMNESE).map(([sec, qs]) => `<tr><th colspan="2">${sec}</th></tr>` + qs.filter(q => Anam.visivel(q, r, p)).map(([k, l]) => { const v = esc(Anam.resposta(k, r[k], a.meds)); return `<tr><td style="width:55%">${esc(l)}</td><td>${r[k]?.v === 'S' ? `<b>${v}</b>` : v}</td></tr>`; }).join('')).join('');
  const menor = pacMenor(p);
  printDoc('Ficha de Anamnese', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Nascimento:</b> ${fmtDate(p.nascimento) || '—'} &nbsp; <b>CPF:</b> ${esc(p.cpf || '—')}${menor && p.responsavel ? `<br><b>Responsável:</b> ${esc(p.responsavel)}${p.responsavelCpf ? ' — CPF ' + esc(p.responsavelCpf) : ''}` : ''}<br><b>Data:</b> ${fmtDate(a.data || todayISO())}</p><table>${rows}</table>${a.obs ? `<p><b>Observações:</b> ${esc(a.obs)}</p>` : ''}<p style="font-size:10pt">Declaro que as informações acima são verdadeiras.${a.assinadoEm ? ` Assinado em ${new Date(a.assinadoEm).toLocaleString('pt-BR')}.` : ''}</p>`, { sigPaciente: a.assinatura, pacienteNome: menor && p.responsavel ? p.responsavel : p.nome });
};
App.printFicha = id => {
  const p = pac(id); const e = p.endereco || {};
  const recs = DB.all('records').filter(r => r.pacienteId === id).sort((a, b) => a.data.localeCompare(b.data));
  printDoc('Ficha Clínica do Paciente', `<table><tr><th>Nome</th><td colspan="3">${esc(p.nome)}</td></tr><tr><th>Nascimento</th><td>${fmtDate(p.nascimento)} (${idade(p.nascimento) || '—'} anos)</td><th>CPF</th><td>${esc(p.cpf || '—')}</td></tr><tr><th>Celular</th><td>${esc(p.celular || '—')}</td><th>E-mail</th><td>${esc(p.email || '—')}</td></tr><tr><th>Endereço</th><td colspan="3">${esc([e.rua, e.numero, e.bairro, e.cidade, e.uf, e.cep].filter(Boolean).join(', ') || '—')}</td></tr></table>
  <h3 style="margin-top:20px">Odontograma</h3>${Odo.svg(p, false)}${Odo.listaHTML(p)}
  <h3 style="margin-top:20px">Evolução clínica</h3>${recs.length ? `<table><tr><th style="width:90px">Data</th><th>Procedimento / descrição</th></tr>${recs.map(r => `<tr><td>${fmtDate(r.data)}</td><td><b>${esc(procNames(r.procedimentos || [r.procedimentoId]) || r.titulo || '')}</b>${r.regiao ? ' — ' + esc(r.regiao) : ''}<br>${esc(r.descricao)}${(r.produtos || []).length ? `<br><i>Produtos: ${r.produtos.map(x => `${esc(x.nome)} (lote ${esc(x.lote || '—')}, qtd ${numBR(x.qtd)})`).join('; ')}</i>` : ''}</td></tr>`).join('')}</table>` : '<p>Sem registros.</p>'}`, { pacienteNome: null });
};
DEMO_EXTRA.push((ps, t) => {
  const [a, , c] = ps; if (!c) return; const N = {}; Object.values(ANAMNESE).flat().forEach(([k, , tp]) => { if (tp === 'yn') N[k] = { v: 'N', d: '' }; });
  const r = { ...clone(N), interesseEst: { v: 'S', d: '' }, alergia: { v: 'S', d: 'Dipirona' }, medicamentos: { v: 'S', d: 'Anticoncepcional (1 por dia)' }, toxinaPrev: { v: 'S', quando: 'dezembro de 2025', regiao: 'testa e glabela', prod: '', reacao: '', d: '' }, bruxismo: { v: 'S', d: 'Mais à noite' }, fototipo: { v: 'III — queima moderado, bronzeia gradual' }, biotipo: { v: 'Mista' }, queixa: { v: 'Sensibilidade ao gelado' }, queixaEst: { v: 'Suavizar linhas da testa, sem perder a expressão' }, escovacao: { v: '3 ou mais' } };
  a.anamneseHist = [{ data: addDays(t, -420), r: { ...clone(r), medicamentos: { v: 'N', d: '' }, bruxismo: { v: 'N', d: '' } }, meds: [], obs: '', origem: 'equipe' }]; a.anamnese = { data: addDays(t, -60), r, meds: [{ nome: 'Anticoncepcional', uso: '1 por dia' }], obs: '', assinatura: '', origem: 'equipe' }; DB.put('patients', a);
  c.anamnese = { data: addDays(t, -240), r: { ...clone(N), hipertensao: { v: 'S', d: 'Controlada' }, medicamentos: { v: 'S', d: 'Losartana 50 mg (manhã)' } }, meds: [{ nome: 'Losartana 50 mg', uso: 'manhã' }], obs: '', origem: 'paciente' }; DB.put('patients', c);
});
