/* ======================= ANAMNESE =======================
   p.anamnese = { data, em, r: { chave: { v, d } }, meds, obs, assinatura, assinadoEm, origem, revisadaEm }
   p.anamneseHist = versões anteriores (a mais nova primeiro). Quem precisa saber o risco lê anamRisco(p) (04-base).
   p.anamneseRasc = rascunho da equipe; p.anamneseRascPac = o que o paciente respondeu no aparelho e não concluiu
     { em, r, meds, obs, base (anamnese de quando começou), toc (perguntas mexidas agora; 'N' = tocou em "Não"), priv (entregue em branco), ant }.
   p.alertaAntes[k] = { d, em, de, ok: { em, autor } }: "sim" de antes que a resposta nova não confirma. "ok" = a dentista disse que continua valendo.
   p.alertaConf = [{ id, k, d, em, de, vale, conf, autor }]: cada decisão da dentista. */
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
  // quem não quer estética pula o resto da etapa, menos o que já respondeu: o que foi marcado nunca se esconde
  // gestação não se pergunta a homem nem a partir dos 60 anos; um "sim" já gravado nunca se esconde
  visivel: ([k], r, p) => !(k === 'gestante' && r.gestante?.v !== 'S' && (p.sexo === 'M' || p.nascimento && idade(p.nascimento) >= 60)) && !(k !== 'interesseEst' && r.interesseEst?.v === 'N' && !(r[k]?.v && r[k].v !== 'N') && ANAMNESE['Estética'].some(q => q[0] === k)),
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

  /* ---------- rascunhos: o da equipe e o do paciente não se misturam ---------- */
  // versão antiga guardava os dois no mesmo campo: com "priv" é o do paciente, começado em branco
  rascPac: p => p.anamneseRascPac || (p.anamneseRasc?.priv ? p.anamneseRasc : null),
  rascEq: p => p.anamneseRasc && !p.anamneseRasc.priv ? p.anamneseRasc : null,
  poeRasc(p, s) {
    const d = { em: new Date().toISOString(), r: clone(s.r), meds: clone(s.meds), obs: s.obs, base: s.base, toc: { ...s.toc }, ...(s.priv ? { priv: true } : {}), ...(s.ant ? { ant: s.ant } : {}) };
    if (s.doPac) { p.anamneseRascPac = d; if (p.anamneseRasc?.priv) delete p.anamneseRasc; } else p.anamneseRasc = d; return d;
  },
  soltaRasc(p, doPac) { if (doPac) { delete p.anamneseRascPac; if (p.anamneseRasc?.priv) delete p.anamneseRasc; } else if (this.rascEq(p)) delete p.anamneseRasc; Rasc.apagar(doPac ? 'anamnesePac' : 'anamnese', p.id); },
  async largar(pid) {
    const r = this.rascPac(pac(pid)); if (!r) return; const sim = Object.keys(r.r || {}).filter(k => r.r[k]?.v === 'S' && !this.SEM_RISCO.includes(k)).map(k => this.curto(k, this.detalhe(k, r.r[k])));
    if (!(await UI.confirm(`Apagar o que o paciente respondeu neste aparelho?${sim.length ? `<br><br>Marcou “sim” em: <b>${esc(sim.join('; '))}</b>.` : ''}`, { danger: true, ok: 'Apagar respostas' }))) return;
    const p = clone(pac(pid)), q = this.rascPac(p); if (!q) return refresh(); [q, q.ant].forEach(a => Object.keys(a?.r || {}).forEach(k => { if (a.r[k]?.v !== 'S' || this.SEM_RISCO.includes(k) || this.pergunta(k)?.[2] !== 'yn') return; const l = this.itens(k, a), fora = p.anamnese?.r?.[k]?.v === 'S' ? this.resta(k, l, this.itens(k, p.anamnese)) : l; if (fora.length || p.anamnese?.r?.[k]?.v !== 'S') this.anota(p, k, fora.join('; '), Tranca.dia(q.em), 'paciente', false); }));
    this.soltaRasc(p, true); DB.put('patients', p); refresh();
  },

  /* ---------- "sim" de antes que a resposta nova não confirma: continua como alerta até a dentista decidir ---------- */
  LISTAS: ['alergia', 'medicamentos', 'anestesia', 'coagulacao', 'cardio', 'infecto'], // nestas, o detalhe também é comparado
  SEM_RISCO: ['interesseEst', 'fio'],
  curto(k, d) { const n = { alergia: 'Alergia', medicamentos: 'Remédio em uso' }[k] || (this.pergunta(k)?.[1] || k).replace(/\?.*$/, ''); return n + (d ? ': ' + d : ''); },
  separa: (k, t) => String(t || '').split(k === 'medicamentos' ? /\s*;\s*/ : k === 'alergia' ? /\s*[,;]\s*|\s+e\s+/ : /\s*;\s*/).map(x => x.trim()).filter(Boolean),
  itens(k, a) { const m = k === 'medicamentos' ? this.meds(a) : []; return m.length ? m.map(x => x.nome + (x.uso ? ` (${x.uso})` : '')) : this.separa(k, this.detalhe(k, a?.r?.[k])); },
  // o que havia antes e não aparece agora
  resta(k, antes, agora) { const c = x => norm(x).replace(/\s*\(.*$/, '').trim(), n = agora.map(c); return antes.filter(v => !n.some(x => x.includes(c(v)) || this.perto(x, c(v)) || k === 'medicamentos' && x.length > 3 && c(v).includes(x))); },
  // a mesma palavra com erro de digitação: 1 letra a partir de 7, 2 a partir de 10 (letra trocada, a mais, a menos ou fora de ordem)
  perto(a, b) {
    const m = Math.min(a.length, b.length), lim = m >= 10 ? 2 : m >= 7 ? 1 : 0; if (a === b) return true; if (!lim || a[0] !== b[0] || Math.abs(a.length - b.length) > lim) return false;
    let x = [], y = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const z = [i]; for (let j = 1; j <= b.length; j++) { z[j] = Math.min(y[j] + 1, z[j - 1] + 1, y[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) z[j] = Math.min(z[j], x[j - 2] + 1); } x = y; y = z; } return y[b.length] <= lim;
  },
  // acumula em p.alertaAntes o que "ant" dizia e "nova" não confirma. Volta [[pergunta, respondeu sim?]]
  somaAntes(p, ant, nova) {
    const out = clone(p.alertaAntes || {}), novos = [], junta = l => [...new Map(l.map(x => [norm(x), x])).values()].join('; ');
    Object.keys({ ...(ant?.r || {}), ...out }).forEach(k => {
      if (this.SEM_RISCO.includes(k) || this.pergunta(k)?.[2] !== 'yn') return;
      const x = out[k], sim = nova.r?.[k]?.v === 'S', lista = this.LISTAS.includes(k), ja = this.itens(k, nova); let f = null;
      if (ant?.r?.[k]?.v === 'S') { const a = this.itens(k, ant), r = sim ? lista ? this.resta(k, a, ja) : [] : a; if (!sim || r.length) f = r; }
      const xi = !x ? [] : sim && lista ? this.resta(k, this.separa(k, x.d), ja) : this.separa(k, x.d);
      if (f) { out[k] = { d: junta([...xi, ...f]), em: ant.data || '', de: 'anterior' }; novos.push([k, sim]); }
      else if (x && sim && (!lista || !xi.length)) delete out[k];
      else if (x && xi.length) x.d = junta(xi);
    });
    if (Object.keys(out).length) p.alertaAntes = out; else delete p.alertaAntes; return novos;
  },
  // a dentista decide. Fica anotado quem decidiu e quando
  decide(p, k, vale, some) { const x = p.alertaAntes?.[k]; if (!x) return; const em = new Date().toISOString(), autor = Pront.autor(); p.alertaConf = [...(p.alertaConf || []), { id: uid(), k, d: x.d || '', em: x.em || '', de: x.de || '', vale, conf: em, autor }]; if (vale && !some) x.ok = { em, autor }; else delete p.alertaAntes[k]; if (!Object.keys(p.alertaAntes).length) delete p.alertaAntes; },
  // decisão sobre um "sim" que não chegou a virar alerta pendente
  anota(p, k, d, em, de, vale) { p.alertaConf = [...(p.alertaConf || []), { id: uid(), k, d: d || '', em: em || '', de, vale, conf: new Date().toISOString(), autor: Pront.autor() }]; },
  aConferir: p => Object.entries(p.alertaAntes || {}).filter(([, x]) => x && !x.ok),
  confere(pid, k, vale) {
    if (!Perfil.pode('prontuario')) return Perfil.barra(); const p = clone(pac(pid)); if (!p.alertaAntes?.[k]) return refresh(); p.alertaAntes = clone(p.alertaAntes); this.decide(p, k, vale); DB.put('patients', p);
    if (!this.aConferir(p).length) DB.all('tasks').filter(t => t.origem === 'anamnese' && t.pacienteId === pid && !t.feitaEm).forEach(t => DB.put('tasks', { ...t, feitaEm: new Date().toISOString() }));
    UI.toast(vale ? 'Continua valendo como alerta' : 'Não vale mais. A decisão ficou anotada'); refresh();
  },
  deOnde: x => x.de === 'paciente' ? 'do paciente, que não terminou de responder' + (x.em ? ', em ' + fmtDate(x.em) : '') : x.de === 'uniao' ? 'do outro cadastro, na união' : x.em ? 'da anamnese de ' + fmtDate(x.em) : 'de uma anamnese anterior',
  conferirHTML(p) {
    const l = this.aConferir(p), oks = Object.entries(p.alertaAntes || {}).filter(([, x]) => x?.ok), fora = (p.alertaConf || []).filter(x => !x.vale), id = js(p.id), li = (k, x, pe) => `<div class="an-pend" data-pend="${k}"><div class="grow"><b>${esc(this.curto(k))}</b>${x.d ? `<span>${esc(x.d)}</span>` : ''}<small>${pe}</small></div><div class="btns">${x.ok ? '' : `<button class="btn sm pac-alvo" onclick="Anam.confere(${id},'${k}',true)">Continua valendo</button>`}<button class="btn sm pac-alvo" onclick="Anam.confere(${id},'${k}',false)">Não vale mais</button></div></div>`;
    if (!l.length && !oks.length && !fora.length) return '';
    return `<div class="card mb an-conf">${l.length ? `<h3>${icon('alert')} Era “sim” antes: confira com o paciente</h3><p class="muted small mt0">A resposta nova veio “não”, em branco ou sem este detalhe. Cada item continua como alerta até você decidir.</p>${l.map(([k, x]) => li(k, x, 'Resposta ' + this.deOnde(x))).join('')}` : ''}${oks.length ? `<h3>${icon('check')} Alertas que você manteve</h3>${oks.map(([k, x]) => li(k, x, `Resposta ${this.deOnde(x)}. Mantido em ${Pront.fmtHora(x.ok.em)} por ${esc(x.ok.autor)}`)).join('')}` : ''}${fora.length ? `<details class="mr-hist"><summary>${icon('history', 16)} O que não vale mais</summary>${fora.slice().reverse().map(x => `<div class="small mt"><b>${esc(this.curto(x.k, x.d))}</b>, ${this.deOnde(x)}. Retirado em ${Pront.fmtHora(x.conf)} por ${esc(x.autor)}</div>`).join('')}</details>` : ''}</div>`;
  },
  // para o papel: o que ainda vale e não está na ficha assinada
  // cópia integral: alertas que a equipe retirou, com quem e quando
  confPapel(p) { const l = (p.alertaConf || []).filter(x => !x.vale); return l.length ? `<div class="mr-pfim" data-conf-papel><p><b>Alertas retirados pela equipe</b></p>${l.map(x => `<p>${esc(this.curto(x.k, x.d))}, ${esc(this.deOnde(x))}. Não vale mais: retirado em ${Pront.fmtHora(x.conf)} por ${esc(x.autor || 'autor não registrado')}.</p>`).join('')}</div>` : ''; },
  antesPapel(p) { const l = Object.entries(p.alertaAntes || {}).filter(x => x[1]); return l.length ? `<div style="border:1.5px solid #a33;padding:6px 10px;margin:8px 0;break-inside:avoid" data-antes-papel><b>Atenção. Era “sim” antes e a ficha abaixo não confirma:</b><br>${l.map(([k, x]) => `<b>${esc(this.curto(k, x.d))}</b> (resposta ${this.deOnde(x)}${x.ok ? `; mantida pela profissional em ${Pront.fmtHora(x.ok.em)}` : '; ainda não conferida'})`).join('<br>')}<br><small>Nota da equipe. Não faz parte das respostas assinadas.</small></div>` : ''; },

  /* ---------- preenchimento em tela cheia ---------- */
  // doPac: a dentista continua o que o paciente começou. A origem das respostas é o paciente, não quem salva
  abrir(pid, paciente = false, { doPac = paciente } = {}) {
    if (!paciente && !Perfil.pode('prontuario')) return UI.toast('As respostas da anamnese são só da dentista', 'err');
    const p = pac(pid); // digitado no último instante, antes de o app fechar
    ['anamnese', 'anamnesePac'].forEach(t => { const rs = Rasc.ler(t, pid), k = t === 'anamnesePac' || rs?.priv ? 'anamneseRascPac' : 'anamneseRasc'; if (rs && rs.em > (p[k]?.em || '') && rs.em > (p.anamnese?.em || '')) p[k] = rs; });
    // entregue pela recepção sem a área Prontuário: começa em branco, para ela não ler o que o paciente respondeu antes
    const branco = paciente && !Perfil.pode('prontuario'), rp = this.rascPac(p), ras = !doPac ? this.rascEq(p) : branco && !rp?.priv ? null : rp || (paciente ? null : this.rascEq(p)), base = ras || (branco ? null : p.anamnese) || {}, priv = branco || !!(doPac && ras?.priv), agora = p.anamnese?.em || p.anamnese?.data || ''; this.fechar();
    this.st = { pid, paciente, doPac, priv, i: 0, r: clone(base.r || {}), meds: clone(ras ? base.meds || [] : priv ? [] : this.meds(p.anamnese)), obs: base.obs || '', rasc: ras?.em || '', sig: '', aviso: '', insistiu: -1, mudou: false,
      base: ras ? ras.base ?? (ras.em < agora ? '?' : agora) : agora, toc: { ...(ras?.toc || {}) }, ant: ras?.ant || (branco && rp && !rp.priv ? { data: Tranca.dia(rp.em), r: rp.r, meds: rp.meds } : null), ini: doPac && ras && ras === rp ? { data: Tranca.dia(rp.em), r: clone(rp.r || {}), meds: clone(rp.meds || []) } : null };
    this.el = document.createElement('div'); this.el.className = 'an-tela'; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', 'Anamnese'); document.body.appendChild(this.el);
    limpaPapel(); ['#app', '#modals', '#cfg-avisos', '#cfg-nova'].forEach(s => { const e = $(s); if (e) e.inert = true; }); // o que está atrás não recebe toque nem teclado
    this._tecla = e => { if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && !/^[acvxz]$/i.test(e.key))) { e.stopImmediatePropagation(); e.preventDefault(); } };
    window.addEventListener('keydown', this._tecla, true);
    this.el.addEventListener('click', e => this.clique(e)); this.el.addEventListener('input', e => this.digita(e)); this.el.addEventListener('submit', e => { e.preventDefault(); this.tentarSair(); });
    paciente ? this.boasVindas() : this.draw();
  },
  fechar() { clearTimeout(this._rt); clearInterval(this._esp); if (this.el) { this.el.remove(); this.el = null; } window.removeEventListener('keydown', this._tecla, true); ['#app', '#modals', '#cfg-avisos', '#cfg-nova'].forEach(s => { const e = $(s); if (e) e.inert = false; }); },
  entregar(pid) {
    const pin = !!S().pin, p = pac(pid);
    UI.modal({ title: 'Entregar o aparelho ao paciente', size: 'sm', body: `<p style="margin-top:0"><b>${esc(p.nome)}</b> vai ver somente as perguntas da anamnese, em tela cheia. Agenda, fichas e valores ficam escondidos.</p>
      ${pin ? `<div class="alert ok">${icon('lock')}<div>Para sair, será preciso digitar ${Perfil.ativo() ? 'a <b>senha da dentista ou a da recepção</b>' : 'a <b>sua senha do app</b>'}.</div></div>` : `<div class="alert warn">${icon('alert')}<div>O app está <b>sem senha</b>, então qualquer pessoa consegue sair desta tela. Crie uma em <a href="#/config" onclick="UI.close()">Configurações</a> para ficar protegido.</div></div>`}
      <p class="muted small" style="margin-bottom:0">Para impedir também a troca de aplicativo, ligue o Acesso Guiado do iPad (Ajustes, Acessibilidade).</p>`,
      actions: [{ label: 'Cancelar', cls: 'ghost' }, { label: 'Começar', cls: 'primary', icon: 'pacTablet', onClick: () => { setTimeout(() => this.abrir(pid, true)); } }] });
  },
  rascunho() { clearTimeout(this._rt); this._rt = setTimeout(() => { const s = this.st; if (!s?.mudou || !this.el) return; const p = pac(s.pid); if (!p) return; this.poeRasc(p, s); DB.put('patients', p); }, 1200); },
  topo(t, prog, sub) { const c = S().clinica; return `<header class="an-topo">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : ''}<div class="grow"><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${prog || ''}</div>${this.remota ? '' : `<button class="btn ghost" data-a="sair">${this.st.paciente ? icon('lock', 18) : icon('x', 20)}<span>${this.st.paciente ? 'Equipe' : 'Fechar'}</span></button>`}</header>`; },
  boasVindas() { const p = pac(this.st.pid); this.el.innerHTML = `${this.topo(S().clinica.nome)}<main class="an-corpo an-centro"><h1>Olá, ${esc((p.apelido || p.nome).split(' ')[0])}!</h1><p>Antes do atendimento, precisamos saber um pouco da sua saúde. São perguntas de sim ou não, e levam poucos minutos.</p><p class="muted">Se tiver dúvida em alguma, deixe em branco e pergunte à equipe.</p><button class="btn primary an-gr" data-a="comecar">Começar</button></main>`; },
  q([k, rot, tipo, ops]) {
    const a = this.st.r[k] || {}, id = `data-k="${k}"`; let campo = '', det = ''; const at = this.ATALHOS[k] || [], era = this.era(k);
    const chips = (alvo, l) => l.length ? `<div class="an-chips">${l.map(o => `<button type="button" data-chip="${esc(o)}" data-alvo="${alvo}" class="${String(a[alvo] || '').split(', ').includes(o) ? 'on' : ''}">${esc(o)}</button>`).join('')}</div>` : '';
    if (tipo === 'yn') {
      campo = `<div class="an-sn"><button type="button" data-v="S" class="${a.v === 'S' ? 'on s' : ''}" aria-pressed="${a.v === 'S'}">Sim</button><button type="button" data-v="N" class="${a.v === 'N' ? 'on n' : ''}" aria-pressed="${a.v === 'N'}">Não</button></div>`;
      if (a.v === 'S' && k === 'medicamentos') det = `<div class="an-det">${(this.st.meds.length ? this.st.meds : [{}]).map((m, i) => `<div class="an-med"><input data-med="${i}.nome" value="${esc(m.nome || '')}" placeholder="Nome do remédio" aria-label="Nome do remédio"><input data-med="${i}.uso" value="${esc(m.uso || '')}" placeholder="Dose e quando toma" aria-label="Dose e quando toma"><button type="button" class="btn ghost icon" data-a="medx" data-i="${i}" aria-label="Retirar remédio">${icon('x', 18)}</button></div>`).join('')}<button type="button" class="btn" data-a="medmais">${icon('plus', 18)} Outro remédio</button></div>`;
      else if (a.v === 'S' && this.EST.includes(k)) det = `<div class="an-det an-est">${[['quando', 'Quando foi', 'Ex.: março de 2026'], ['prod', 'Produto ou marca', 'Se souber'], ['regiao', 'Em qual região', 'Ex.: testa, lábios'], ['reacao', 'Teve alguma reação?', 'Deixe vazio se não teve']].map(([c, l, h]) => `<label class="fld"><span>${l}</span><input data-c="${c}" value="${esc(a[c] || '')}" placeholder="${h}"></label>`).join('')}<label class="fld an-tudo"><span>Outros detalhes</span><input data-c="d" value="${esc(a.d || '')}"></label></div>`;
      else if (a.v === 'S' && k !== 'interesseEst') det = `<div class="an-det">${chips('d', at)}<input data-c="d" value="${esc(a.d || '')}" placeholder="${esc(this.DICA[k] || 'Conte mais, se quiser')}" aria-label="Detalhes"></div>`;
      else if (a.v === 'N' && a.d) det = `<div class="an-det"><input data-c="d" value="${esc(a.d)}" aria-label="Observação"></div>`;
    } else if (tipo === 'sel') campo = `<div class="an-ops">${ops.filter(Boolean).map(o => `<button type="button" data-op="${esc(o)}" class="${a.v === o ? 'on' : ''}">${esc(o)}</button>`).join('')}</div>`;
    else campo = `<div class="an-det">${chips('v', at)}<input data-c="v" value="${esc(a.v || '')}" placeholder="${at.length ? 'Se quiser, escreva aqui' : ''}" aria-label="${esc(rot)}"></div>`;
    return `<section class="an-q ${tipo}" ${id}><div class="an-l"><h3>${esc(rot)}</h3>${tipo === 'yn' ? campo : ''}</div>${era ? `<div class="small warn-t an-era">${icon('history', 15)} Era “sim” antes${era === true ? '' : ': <b>' + esc(era) + '</b>'}. ${this.eraTxt(k)}</div>` : ''}${tipo === 'yn' ? '' : campo}${det}</section>`;
  },
  // só para a equipe: o "sim" de antes que a resposta de agora não confirma
  era(k) {
    const s = this.st, p = pac(s.pid); if (s.paciente || !p || this.SEM_RISCO.includes(k)) return ''; const t = { alertaAntes: p.alertaAntes?.[k] && !p.alertaAntes[k].ok ? { [k]: p.alertaAntes[k] } : undefined }, so = a => a?.r?.[k] ? { ...a, r: { [k]: a.r[k] } } : null, nova = { r: { [k]: s.r[k] }, meds: s.meds.filter(m => (m.nome || '').trim()) };
    [...(s.doPac ? [s.ini, s.ant] : []), p.anamnese].forEach(a => so(a) && this.somaAntes(t, so(a), nova)); if (!so(p.anamnese) && t.alertaAntes) this.somaAntes(t, null, nova); const x = t.alertaAntes?.[k]; return x ? x.d || true : '';
  },
  // a dentista respondendo sobre a anamnese que ela está vendo: tocar em "Não" já é a decisão dela
  decidiu(k, p) { const s = this.st; return !s.doPac && s.base === (p.anamnese?.em || p.anamnese?.data || '') && s.r[k]?.v === 'N' && s.toc[k] === 'N'; },
  eraTxt(k) { const s = this.st, p = pac(s.pid); return this.decidiu(k, p) ? 'Ao salvar, fica anotado que você retirou este alerta.' : !s.doPac && k === 'medicamentos' && s.r[k]?.v === 'S' && s.toc[k] ? 'Sai da lista de remédios em uso.' : 'Confira com o paciente. ' + (s.r[k]?.v ? 'Continua como alerta até você conferir.' : 'Em branco, continua como alerta.'); },
  // menor não assina por si: vale o responsável do cadastro. Vazio = não dá para colher a assinatura
  // vale também para o adulto representado (p.repLegal)
  assinante: p => (Docs.menor(p) ? Docs.respNome(p) : p.nome || '').trim(),
  SEM_RESP: 'Cadastre o responsável na ficha do paciente',
  faltam(qs) { return qs.filter(([k, , t]) => t === 'yn' && !this.st.r[k]?.v); },
  // perguntas de sim ou não que ficaram em branco na ficha já preenchida
  semResp(p) { const r = p.anamnese?.r; return !r ? 0 : this.etapas(p, r).flatMap(e => e.qs).filter(([k, , t]) => t === 'yn' && k !== 'interesseEst' && !r[k]?.v).length; },
  draw(rolar = true) {
    const s = this.st, p = pac(s.pid), et = this.etapas(p, s.r); s.i = Math.min(s.i, et.length - 1); const e = et[s.i], y = $('.an-corpo', this.el)?.scrollTop || 0;
    const prog = `<div class="an-prog" aria-label="Etapa ${s.i + 1} de ${et.length}">${et.map((x, i) => `<button data-a="ir" data-i="${i}" class="${i === s.i ? 'on' : i < s.i ? 'ok' : ''}" title="${x.t}" aria-label="${x.t}"><i></i></button>`).join('')}</div>`;
    this.el.innerHTML = `${this.topo(s.paciente ? e.t : p.nome, prog, s.paciente ? '' : e.t)}<main class="an-corpo"><div class="an-col">
      ${s.doPac && !s.paciente ? `<div class="alert warn" data-dopac>${icon('pacTablet')}<div><b>Respostas do paciente${s.priv ? ', em branco' : ''}.</b> ${s.priv ? 'Respondeu sem ver a ficha anterior e não terminou.' : 'Não terminou de responder.'} O que era “sim” antes aparece em cada pergunta e continua como alerta até você conferir.</div></div>` : s.rasc && s.base !== (p.anamnese?.em || p.anamnese?.data || '') && !s.paciente && s.i === 0 ? `<div class="alert warn">${icon('alert')}<div><b>A anamnese mudou depois que este rascunho começou.</b> Confira tudo antes de salvar.</div></div>` : ''}${s.rasc && s.i === 0 && !(s.doPac && !s.paciente) ? `<div class="alert info">${icon('history')}<div>Continuando de onde parou em ${fmtDate(s.rasc)}. ${s.paciente ? '' : '<button class="btn sm pac-alvo" data-a="descartar">Descartar rascunho</button>'}</div></div>` : ''}
      ${e.fim ? this.fim(p, et) : (s.paciente || !this.faltam(e.qs).length ? '' : `<div class="right"><button class="btn sm pac-alvo" data-a="naos">${icon('check', 16)} Responder “Não” nas que faltam</button></div>`) + e.qs.map(q => this.q(q)).join('')}</div></main>
      <footer class="an-pe"><div class="an-aviso" role="status">${s.aviso}</div><button class="btn" data-a="volta" ${s.i ? '' : 'disabled'}>${icon('left', 18)} Voltar</button>${e.fim ? `<button class="btn primary an-gr" data-a="salvar">${icon('check', 18)} ${s.paciente ? this.fimTxt || 'Concluir' : 'Salvar anamnese'}</button>` : `<button class="btn primary an-gr" data-a="segue">Continuar ${icon('right', 18)}</button>`}</footer>`;
    if (e.fim) this.ligaAssinatura(); if (!rolar) $('.an-corpo', this.el).scrollTop = y;
  },
  fim(p, et) {
    const s = this.st, f = et.flatMap((e, i) => this.faltam(e.qs).map(q => [q, i])), sim = et.flatMap(e => e.qs).filter(([k, , t]) => t === 'yn' && k !== 'interesseEst' && s.r[k]?.v === 'S');
    return `${f.length ? `<div class="alert warn">${icon('alert')}<div>${f.length === 1 ? 'Ficou 1 pergunta sem resposta' : `Ficaram ${f.length} perguntas sem resposta`}:<div class="an-falta">${f.slice(0, 8).map(([q, i]) => `<button data-a="ir" data-i="${i}">${esc(q[1])}</button>`).join('')}${f.length > 8 ? `<span>e mais ${f.length - 8}</span>` : ''}</div></div></div>` : ''}
      <section class="an-q"><h3>Você respondeu “Sim” para</h3>${sim.length ? sim.map(([k, l]) => `<div class="an-res"><b>${esc(l)}</b><span>${esc(this.resposta(k, s.r[k], s.meds.filter(m => m.nome)).replace(/^Sim( — )?/, '') || 'sem detalhes')}</span></div>`).join('') : '<p class="muted" style="margin:6px 0 0">Nenhuma pergunta.</p>'}</section>
      ${s.paciente ? '' : `<section class="an-q"><h3>Observações da profissional</h3><div class="an-det"><textarea data-obs rows="3" placeholder="Só a equipe vê este campo">${esc(s.obs)}</textarea></div></section>`}
      <section class="an-q"><h3>Assinatura ${Docs.adultoRep(p) ? 'do representante legal' : Docs.menor(p) ? 'do responsável' : 'do paciente'}</h3>${this.assinante(p) ? `<p class="muted small" style="margin:4px 0 10px">${Docs.menor(p) ? `${esc(this.assinante(p))}, ${Docs.adultoRep(p) ? 'representante legal de' : 'responsável por'} ${esc(p.nome)}. ` : ''}Declaro que as respostas são verdadeiras e que avisarei se algo mudar.</p><canvas class="sigpad"></canvas><button class="btn sm ghost pac-alvo" data-a="limpa">Limpar assinatura</button>` : `<div class="alert warn" style="margin:8px 0 0" data-semresp>${icon('alert')}<div>${s.paciente ? 'Quem assina é o responsável, que ainda não está no cadastro. Conclua assim mesmo e avise a equipe.' : this.SEM_RESP + (Docs.adultoRep(p) ? '. O cadastro diz que este paciente é representado por outra pessoa, e é ela quem assina.' : '. Por ser menor de idade, quem assina é o responsável.') + ' Dá para salvar agora e colher a assinatura depois.'}</div></div>`}</section>`;
  },
  ligaAssinatura() {
    const s = this.st, c = $('.sigpad', this.el); if (!c) return; const dpr = Math.min(2, devicePixelRatio || 1); c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#1a1a2e'; let on = false, l;
    if (s.sig) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0, im.width * c.clientHeight / im.height, c.clientHeight); im.src = s.sig; }
    const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = e => { on = true; l = pos(e); c.setPointerCapture(e.pointerId); e.preventDefault(); };
    c.onpointermove = e => { if (!on) return; const n = pos(e); x.lineWidth = e.pointerType === 'pen' ? 1 + (e.pressure || .5) * 2.6 : 2.4; x.beginPath(); x.moveTo(...l); x.lineTo(...n); x.stroke(); l = n; c._ok = true; e.preventDefault(); };
    c.onpointerup = c.onpointercancel = () => { if (on && c._ok) { const k = Math.min(1, 700 / c.width), o = document.createElement('canvas'); o.width = c.width * k; o.height = c.height * k; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); s.sig = o.toDataURL('image/png'); } on = false; };
  },
  digita(e) {
    const s = this.st, i = e.target, k = i.closest('[data-k]')?.dataset.k; s.mudou = true; if (k) s.toc[k] = s.toc[k] || 1;
    if (i.dataset.med) { const [n, c] = i.dataset.med.split('.'); (s.meds[n] = s.meds[n] || {})[c] = i.value; }
    else if (i.dataset.c) { (s.r[k] = s.r[k] || {})[i.dataset.c] = i.value; $$('[data-chip]', i.closest('.an-q')).forEach(b => { if (b.dataset.alvo === i.dataset.c) b.classList.toggle('on', i.value.split(', ').includes(b.dataset.chip)); }); }
    else if (i.dataset.obs !== undefined) s.obs = i.value; else return;
    this.rascunho();
  },
  clique(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const s = this.st, cx = b.closest('[data-k]'), k = cx?.dataset.k, a = b.dataset.a; if (s.salvando) return; if (k) s.toc[k] = s.toc[k] || 1;
    const troca = () => { cx.outerHTML = this.q(this.pergunta(k)); s.mudou = true; this.rascunho(); };
    if (b.dataset.v) { const r = s.r[k] = s.r[k] || {}; r.v = r.v === b.dataset.v ? '' : b.dataset.v; s.toc[k] = r.v === 'N' ? 'N' : 1; if (k === 'interesseEst') { s.mudou = true; this.draw(false); this.rascunho(); } else troca(); return; }
    if (b.dataset.op) { const r = s.r[k] = s.r[k] || {}; r.v = r.v === b.dataset.op ? '' : b.dataset.op; return troca(); }
    if (b.dataset.chip) { const r = s.r[k] = s.r[k] || {}, c = b.dataset.alvo, l = String(r[c] || '').split(', ').filter(Boolean), n = l.indexOf(b.dataset.chip); if (c === 'v') r.v = n >= 0 ? '' : b.dataset.chip; else { n >= 0 ? l.splice(n, 1) : l.push(b.dataset.chip); r[c] = l.join(', '); } return troca(); }
    const et = this.etapas(pac(s.pid), s.r); s.aviso = '';
    if (a === 'medmais') { if (!s.meds.length) s.meds.push({}); s.meds.push({}); troca(); $$('[data-med$=nome]', this.el).pop()?.focus(); }
    if (a === 'medx') { s.meds.splice(+b.dataset.i, 1); troca(); }
    if (a === 'comecar') this.draw();
    if (a === 'volta') { s.i--; this.draw(); }
    if (a === 'ir') { s.i = +b.dataset.i; this.draw(); }
    // "Não" em bloco não vale para o que era "sim": essas ficam para responder uma a uma. Nem para "quer estética?", que esconderia as outras
    if (a === 'naos') { const f = this.faltam(et[s.i].qs), est = f.find(([q]) => q === 'interesseEst'), eram = f.filter(([q]) => q !== 'interesseEst' && this.era(q)); f.filter(q => q !== est && !eram.includes(q)).forEach(([q]) => s.r[q] = { ...(s.r[q] || {}), v: 'N' }); if (eram.length) s.aviso = `${eram.length === 1 ? '1 pergunta era “sim” antes e ficou' : eram.length + ' perguntas eram “sim” antes e ficaram'} para você responder.`; if (est) s.aviso = [s.aviso, `Responda você: “${est[1]}”`].filter(Boolean).join(' '); s.mudou = true; this.draw(false); this.rascunho(); }
    if (a === 'segue') { const f = this.faltam(et[s.i].qs);
      if (s.paciente && f.length && s.insistiu !== s.i) { s.insistiu = s.i; s.aviso = `${f.length === 1 ? 'Falta 1 resposta' : `Faltam ${f.length} respostas`}. Responda ou toque em Continuar de novo.`; this.draw(false); f.forEach(([q]) => $(`[data-k="${q}"]`, this.el)?.classList.add('falta')); $('.an-q.falta', this.el)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      else { s.i++; this.draw(); } }
    if (a === 'limpa') { s.sig = ''; this.draw(false); }
    if (a === 'descartar') { const p = pac(s.pid); this.soltaRasc(p, s.doPac); DB.put('patients', p); this.abrir(s.pid, s.paciente); }
    if (a === 'salvar') { if (s.paciente && !s.sig && this.assinante(pac(s.pid))) this.pedeAssinatura(); else this.salvar(); }
    if (a === 'assinar') { $('.an-sair', this.el)?.remove(); const c = $('.sigpad', this.el); c?.scrollIntoView({ block: 'center', behavior: 'smooth' }); c?.closest('.an-q').classList.add('falta'); }
    if (a === 'semass') { $('.an-sair', this.el)?.remove(); this.salvar(); }
    if (a === 'sair') { if (s.paciente) this.painelSair(); else { this.gravaJa(); this.fechar(); if (s.mudou) UI.toast('Rascunho guardado'); refresh(); } }
    if (a === 'ficar') { $('.an-sair', this.el)?.remove(); }
  },
  // aoSair: o app pode ser encerrado antes de a gravação normal terminar, então guarda também no rascunho do aparelho
  gravaJa(aoSair) { const s = this.st; if (!s?.mudou || s.salvo) return; const p = pac(s.pid); if (!p) return; const d = this.poeRasc(p, s), t = s.doPac ? 'anamnesePac' : 'anamnese'; if (aoSair) Rasc.guardar(t, s.pid, d); else Rasc.apagar(t, s.pid); DB.put('patients', p); },
  pedeAssinatura() {
    if ($('.an-sair', this.el)) return; const d = document.createElement('div'); d.className = 'an-sair';
    d.innerHTML = `<div class="card" role="alertdialog" aria-label="Falta a assinatura"><h3>${icon('pen')} Falta a sua assinatura</h3><p style="margin:0 0 14px">Ela confirma que as respostas são suas. Você pode assinar agora, com o dedo, ou concluir sem assinar.</p><button class="btn primary an-gr" type="button" data-a="assinar">Assinar agora</button><button class="btn an-gr" type="button" data-a="semass">Concluir sem assinatura</button></div>`;
    this.el.appendChild(d); $('[data-a=assinar]', d).focus();
  },
  async salvar() {
    const s = this.st, agora = new Date().toISOString(); if (s.salvando || s.salvo || !pac(s.pid)) return; const meds = s.r.medicamentos?.v === 'S' ? s.meds.map(m => ({ nome: (m.nome || '').trim(), uso: (m.uso || '').trim() })).filter(m => m.nome) : [];
    if (s.r.medicamentos) s.r.medicamentos.d = meds.map(m => m.nome + (m.uso ? ` (${m.uso})` : '')).join('; ');
    const quem = this.assinante(pac(s.pid)), sig = quem ? s.sig : '', nova = { data: todayISO(), em: agora, r: s.r, meds, obs: s.obs, assinatura: sig, assinadoEm: sig ? agora : '', origem: s.doPac ? 'paciente' : 'equipe' };
    if (sig) { s.salvando = true; nova.r = clone(s.r); nova.assinanteNome = quem; try { const c = await Pront.codigoAnam(nova); if (c) nova.codigo = c; } finally { s.salvando = false; } }
    const p = clone(pac(s.pid)), ant = p?.anamnese; if (!p) return; // lido depois do código: outro aparelho pode ter mudado a ficha
    // Correção logo após salvar, sem assinatura, substitui; qualquer outra coisa gera versão nova e guarda a anterior.
    const correcao = ant?.em && !ant.assinatura && !s.doPac && ant.origem !== 'paciente' && Date.now() - new Date(ant.em) < 6e5;
    if (ant?.data && !correcao) p.anamneseHist = [ant, ...(p.anamneseHist || [])];
    p.anamnese = nova;
    // resposta do paciente, ou rascunho mais velho que a anamnese atual: o "sim" de antes que não veio agora fica como alerta e vira tarefa. Resposta dada pela dentista vale
    // Resposta dada pela dentista: o "Não" que ela tocou é decisão, e fica anotado. Em branco, ou "sim" sem o detalhe de antes, continua como alerta
    const some = {}, soma = l => l.forEach(a => a && this.somaAntes(p, a, nova).forEach(([k, sim]) => some[k] = sim)); p.alertaAntes = clone(p.alertaAntes || {});
    if (s.doPac || s.base !== (ant?.em || ant?.data || '')) soma([s.ini, s.ant, ant]);
    else {
      const a = ant ? { ...ant, r: { ...ant.r } } : null, risco = k => !this.SEM_RISCO.includes(k) && this.pergunta(k)?.[2] === 'yn';
      Object.keys({ ...a?.r, ...p.alertaAntes }).filter(risco).forEach(k => {
        const x = p.alertaAntes?.[k], era = a?.r?.[k]?.v === 'S';
        if (nova.r[k]?.v === 'N' && s.toc[k] === 'N') { if (era) this.anota(p, k, this.itens(k, a).join('; '), a.data, 'anterior', false); if (x) this.decide(p, k, false); if (era) delete a.r[k]; }
        else if (nova.r[k]?.v === 'S' && s.toc[k]) {
          if (x && !this.resta(k, this.separa(k, x.d), this.itens(k, nova)).length) this.decide(p, k, true, true);
          if (k === 'medicamentos' && era) { const f = this.resta(k, this.itens(k, a), this.itens(k, nova)); if (f.length && meds.length) { this.anota(p, k, f.join('; '), a.data, 'anterior', false); delete a.r[k]; } } // remédio tirado da lista: parou de usar
        }
      });
      soma([a || { r: {} }]);
    }
    if (p.alertaAntes && !Object.keys(p.alertaAntes).length) delete p.alertaAntes;
    const n = Object.values(some), neg = n.filter(x => !x).length, velha = n.length && DB.all('tasks').find(t => t.origem === 'anamnese' && t.pacienteId === p.id && !t.feitaEm);
    if (n.length) DB.put('tasks', { ...(velha ? clone(velha) : { criadoEm: agora, responsavel: '', repetir: '' }), titulo: `Conferir a anamnese de ${p.nome}: ${neg > 1 ? neg + ' respostas eram “sim” antes e agora não' : neg ? 'uma resposta era “sim” antes e agora não' : 'uma alergia ou remédio de antes não apareceu agora'}`, pacienteId: p.id, prazo: todayISO(), prioridade: 'alta', origem: 'anamnese' });
    this.soltaRasc(p, s.doPac); clearTimeout(this._rt); s.mudou = false; s.salvo = true; DB.put('patients', p);
    if (!s.paciente) { this.fechar(); UI.toast(sig ? 'Anamnese salva' : 'Anamnese salva, sem assinatura'); refresh(); return; }
    this.el.innerHTML = `<main class="an-corpo an-centro">${icon('check', 64, 1.6)}<h1>${sig ? 'Tudo certo, obrigada!' : 'Respostas guardadas'}</h1><p>${sig ? 'Suas respostas foram guardadas.' : quem ? 'Ficou sem a sua assinatura. A equipe pode pedir depois.' : 'Falta a assinatura do responsável. A equipe vai pedir depois.'} Agora é só devolver o aparelho para a equipe.</p><button class="btn an-gr" data-a="sair">${icon('lock', 18)} Sou da equipe</button></main>`;
  },
  painelSair() {
    if ($('.an-sair', this.el)) return; const pin = !!S().pin; const d = document.createElement('div'); d.className = 'an-sair';
    d.innerHTML = `<form class="card"><h3>${icon('lock')} Só para a equipe</h3>${pin ? `<label class="fld"><span>${Perfil.ativo() ? 'Senha da dentista ou da recepção' : 'Senha do app'}</span><input type="password" name="pw" autocomplete="off" ${Lock.tipo?.() !== "t" ? 'inputmode="numeric"' : ""}></label>` : '<p class="muted" style="margin:0 0 12px">Se você é paciente, toque em “' + (this.st.salvo ? 'Cancelar' : 'Continuar respondendo') + '”.</p>'}<div class="err-t small" data-msg></div><button class="btn primary an-gr" type="submit">Voltar para o app</button><button class="btn an-gr" type="button" data-a="ficar">${this.st.salvo ? 'Cancelar' : 'Continuar respondendo'}</button></form>`;
    this.el.appendChild(d); $('input', d)?.focus(); this.espera();
  },
  // a contagem de erros é a mesma da tela de bloqueio: continua valendo se o app for recarregado
  espera() {
    clearInterval(this._esp); const m = () => { const d = $('.an-sair', this.el || document.createElement('i')), s = S().pin ? Lock.falta() : 0; if (!d) return clearInterval(this._esp); const g = $('[data-msg]', d); $('[type=submit]', d).disabled = s > 0;
      if (s) g.textContent = `Muitas tentativas. Espere ${Lock.espera(s)}.`; else { clearInterval(this._esp); if (/^Muitas/.test(g.textContent)) g.textContent = ''; } };
    if (S().pin && Lock.falta()) this._esp = setInterval(m, 1000); m();
  },
  async tentarSair() {
    const inp = $('.an-sair [name=pw]', this.el), msg = $('.an-sair [data-msg]', this.el); if (!msg) return;
    if (S().pin) {
      if (this._vendo || !inp?.value) return; if (Lock.falta()) return this.espera();
      this._vendo = true; let quem, vaz; try { quem = await pinDeQuem(inp.value); vaz = quem === 'recepcao' && await Senha.vazada(inp.value); } finally { this._vendo = false; }
      if (!this.el) return; if (vaz) { msg.textContent = 'Esta senha ficou exposta. Peça à dentista para criar outra.'; return; }
      if (!quem) { const n = Lock.errou(); msg.textContent = n >= 3 && n < 5 ? `Senha incorreta. Mais ${5 - n} ${5 - n > 1 ? 'erros' : 'erro'} e será preciso esperar.` : 'Senha incorreta'; inp.value = ''; return this.espera(); }
      Lock.acertou(quem); if (Perfil.ativo() || Perfil.recepcao()) Perfil.entrar(quem);
    }
    const { pid } = this.st; this.gravaJa(); this.fechar(); const h = `#/paciente/${pid}/${Perfil.pode('prontuario') ? 'anamnese' : 'resumo'}`; if (location.hash !== h) location.hash = h; else refresh();
  },

  /* ---------- leitura ---------- */
  corpo(p, a, mud = []) {
    const antes = a === p.anamnese ? p.alertaAntes || {} : {}, era = k => antes[k] ? ` <b class="warn-t">(antes era “sim”${antes[k].d ? ': ' + esc(antes[k].d) : ''}${antes[k].ok ? '' : ', a conferir'})</b>` : '';
    const secs = Object.entries(ANAMNESE).map(([s, qs]) => [s, qs.filter(q => this.visivel(q, a.r || {}, p))]); const m = k => mud.includes(k) ? ' mud' : '';
    const sim = secs.flatMap(x => x[1]).filter(([k, , t]) => t === 'yn' && k !== 'interesseEst' && a.r?.[k]?.v === 'S');
    return `${sim.length ? `<div class="an-sims">${sim.map(([k, l]) => `<div class="${m(k)}${k === 'alergia' ? ' alergia' : ''}"><b>${esc(l)}</b><span>${esc(this.resposta(k, a.r[k], a.meds).replace(/^Sim( — )?/, '') || 'Sim')}${era(k)}</span></div>`).join('')}</div>` : '<p class="muted">Nenhuma resposta “Sim”.</p>'}
      ${secs.map(([s, qs]) => { const resto = qs.filter(([k, , t]) => k !== 'interesseEst' && !(t === 'yn' && a.r?.[k]?.v === 'S')); const l = f => resto.filter(f).map(q => q); const txt = l(([k, , t]) => t !== 'yn' && a.r?.[k]?.v), nao = l(([k, , t]) => t === 'yn' && a.r?.[k]?.v === 'N'), sem = l(([k]) => !a.r?.[k]?.v);
        return txt.length || nao.length || sem.length ? `<div class="an-sec"><h4>${s}</h4>${txt.map(([k, t]) => `<div class="an-res${m(k)}"><b>${esc(t)}</b><span>${esc(a.r[k].v)}</span></div>`).join('')}${nao.length ? `<div class="an-nao"><b>Respondeu “Não”</b>${nao.map(([k, t]) => `<span class="${m(k)}">${esc(t.replace(/\?.*$/, ''))}${a.r[k].d ? ` (${esc(a.r[k].d)})` : ''}${era(k)}</span>`).join('')}</div>` : ''}${sem.length ? `<div class="an-nao sem"><b>Sem resposta</b>${sem.map(([k, t]) => `<span class="${m(k)}">${esc(t.replace(/\?.*$/, ''))}${era(k)}</span>`).join('')}</div>` : ''}</div>` : ''; }).join('')}
      ${a.obs ? `<div class="an-sec"><h4>Observações da profissional</h4><div class="prewrap">${esc(a.obs)}</div></div>` : ''}
      ${a.assinatura ? `<div class="an-sec"><h4>Assinatura${a.assinanteNome ? ' de ' + esc(a.assinanteNome) : ''}${a.assinadoEm ? ' em ' + new Date(a.assinadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : ''}</h4><img class="sig-img" src="${esc(a.assinatura)}" alt="Assinatura">${a.codigo ? `<div class="tiny muted">Código de conferência: ${esc(a.codigo)}</div>` : ''}</div>` : ''}`;
  },
  ver(pid, i) {
    if (!Perfil.pode('prontuario')) return;
    const p = pac(pid), vs = this.versoes(p), a = vs[i], ant = vs[i + 1], mud = ant ? this.difs(a, ant) : [];
    UI.modal({ title: `Anamnese de ${fmtDate(a.data)}`, size: 'lg', body: `${mud.length ? `<div class="alert info">${icon('history')}<div>${pacPl(mud.length, 'resposta mudou', 'respostas mudaram')} em relação a ${fmtDate(ant.data)}. Elas estão destacadas.</div></div>` : ''}${this.corpo(p, a, mud)}`, actions: [{ label: 'Imprimir', icon: 'print', keep: true, onClick: () => App.printAnamnese(pid, i) }, { label: 'Fechar', cls: 'primary' }] });
  },
  revisar(pid) { const p = pac(pid); p.anamnese.revisadaEm = new Date().toISOString(); DB.put('patients', p); UI.toast('Anamnese revisada'); refresh(); },
  async assinar(pid) {
    const p0 = pac(pid), quem = this.assinante(p0), cont = () => JSON.stringify(Pront.conteudoAnam(pac(pid)?.anamnese || {})), antes = cont(); if (!quem) return UI.toast(this.SEM_RESP, 'err');
    const s = await signaturePad(Docs.adultoRep(p0) ? 'Assinatura do representante legal' : Docs.menor(p0) ? 'Assinatura do responsável' : 'Assinatura do paciente'); if (!s) return; const codigo = await Pront.codigoAnam(pac(pid)?.anamnese || {});
    const p = pac(pid); if (!p?.anamnese || p.anamnese.assinatura || cont() !== antes) { refresh(); return UI.toast('A anamnese mudou em outro aparelho. Confira e colha a assinatura de novo.', 'err'); }
    Object.assign(p.anamnese, { assinatura: s, assinadoEm: new Date().toISOString(), assinanteNome: quem }, codigo ? { codigo } : {}); DB.put('patients', p); UI.toast('Assinatura guardada'); refresh(); },
};
// texto do último segundo não se perde se o app for fechado ou recarregado
['pagehide', 'visibilitychange'].forEach(ev => (ev === 'pagehide' ? window : document).addEventListener(ev, () => { if (Anam.el && (ev === 'pagehide' || document.hidden)) Anam.gravaJa(true); }));
PT.anamnese = p => {
  const a = p.anamnese, vs = Anam.versoes(p), id = p.id; const entregar = `<button class="btn" onclick="Anam.entregar('${id}')">${icon('pacTablet', 18)} Entregar ao paciente</button><button class="btn" onclick="Fichas.paciente('${id}')">${icon('wa', 18)} Enviar pelo WhatsApp</button>`;
  const rp = Anam.rascPac(p), re = Anam.rascEq(p), eram = rp ? (t => { [rp.ant, a].forEach(x => x && Anam.somaAntes(t, x, rp)); return Object.entries(t.alertaAntes || {}).map(([k, x]) => Anam.curto(k, x.d)); })({}) : [];
  const alto = (rp ? `<div class="alert warn mb an-rev" data-rascpac>${icon('pacTablet')}<div class="grow"><b>Respostas do paciente${rp.priv ? ', em branco' : ''}: ficaram pela metade.</b> Começou em ${Pront.fmtHora(rp.em)} e devolveu o aparelho antes de concluir.${eram.length ? ` Era “sim” antes e agora não foi confirmado: <b>${esc(eram.join('; '))}</b>.` : ''}</div><div class="btns"><button class="btn sm pac-alvo" onclick="Anam.abrir(${js(id)},false,{doPac:true})">Ver e concluir</button><button class="btn sm ghost pac-alvo" onclick="Anam.largar(${js(id)})">Apagar</button></div></div>` : '') + Fichas.esperaHTML(p) + Anam.conferirHTML(p);
  if (!a?.data) return `${alto}<div class="card an-vazia">${icon('clipboard', 44, 1.4)}<h3>${re ? 'Anamnese começada, falta terminar' : 'Anamnese ainda não preenchida'}</h3><p class="muted">Preencha você mesma, entregue o aparelho ou envie pelo WhatsApp: o paciente vê só as perguntas e assina no final.</p><div class="btns" style="justify-content:center"><button class="btn primary" onclick="Anam.abrir('${id}')">${icon('edit', 18)} ${re ? 'Continuar' : 'Preencher agora'}</button>${entregar}</div></div>`;
  return `${alto}<div class="pac-cols"><div class="card">
      <div class="an-cab"><div class="grow"><b>Respondida em ${fmtDate(a.data)}</b><span>${pacHa(a.data)}${a.origem === 'paciente' ? a.assinatura && a.assinanteNome && norm(a.assinanteNome) !== norm(p.nome) ? Docs.adultoRep(p) ? ' · pelo representante legal' : ' · pelo responsável' : ' · pelo paciente' : ''} · ${a.assinatura ? '<span class="ok-t">assinada</span>' : '<b class="warn-t">sem assinatura</b>'}</span></div>
        <div class="btns"><button class="btn primary" onclick="Anam.abrir('${id}')">${icon('refresh', 18)} ${re ? 'Continuar atualização' : 'Atualizar'}</button>${entregar}<button class="btn icon" onclick="App.printAnamnese('${id}')" aria-label="Imprimir anamnese">${icon('print', 18)}</button></div></div>
      ${Anam.vencida(p) ? `<div class="alert warn">${icon('clock')}<div><b>Esta anamnese tem mais de ${pacPl(Anam.meses(), 'mês', 'meses')}.</b> Confirme com o paciente se algo mudou.</div></div>` : ''}
      ${a.origem === 'paciente' && !a.revisadaEm ? `<div class="alert info an-rev">${icon('pen')}<div class="grow">${a.ficha ? 'O paciente respondeu pelo link.' : 'O paciente respondeu sozinho.'} Leia com ele antes do atendimento.</div><button class="btn sm pac-alvo" onclick="Anam.revisar('${id}')">Marcar como revisada</button></div>` : ''}
      ${Anam.corpo(p, a)}${a.assinatura ? '' : `<button class="btn mt" onclick="Anam.assinar('${id}')">${icon('pen', 18)} Colher assinatura</button>`}</div>
    <div class="grid" style="align-content:start"><div class="card"><h3>${icon('history')} Versões</h3>${vs.map((v, i) => { const n = vs[i + 1] ? Anam.difs(v, vs[i + 1]).length : -1; return `<button class="an-ver" onclick="Anam.ver('${id}',${i})"><span class="grow"><b>${fmtDate(v.data)}${i ? '' : ' (atual)'}</b><small>${n < 0 ? 'primeira anamnese' : n ? pacPl(n, 'resposta mudou', 'respostas mudaram') : 'nada mudou'}${v.assinatura ? ' · assinada' : ' · sem assinatura'}</small></span>${icon('right', 18)}</button>`; }).join('')}</div>
      <div class="card"><label class="fld"><span>Avisar que a anamnese está antiga depois de</span><select onchange="S().anamneseMeses=+this.value;saveS();refresh()">${[3, 6, 9, 12, 24, 0].map(m => `<option value="${m}" ${Anam.meses() === m ? 'selected' : ''}>${m ? m + ' meses' : 'Não avisar'}</option>`).join('')}</select></label><div class="tiny muted" style="margin-top:6px">Vale para todos os pacientes.</div></div></div></div>`;
};
App.printAnamnese = (id, i = 0) => {
  if (!Perfil.pode('prontuario')) return void Perfil.barra();
  const p = pac(id), a = Anam.versoes(p)[i] || {}, r = a.r || {};
  const antes = a === p.anamnese ? p.alertaAntes || {} : {};
  const rows = Object.entries(ANAMNESE).map(([sec, qs]) => `<tr><th colspan="2">${sec}</th></tr>` + qs.filter(q => Anam.visivel(q, r, p)).map(([k, l]) => { const v = esc(Anam.resposta(k, r[k], a.meds)); return `<tr><td style="width:55%">${esc(l)}</td><td>${r[k]?.v === 'S' ? `<b>${v}</b>` : v}${antes[k] ? ' <b>(antes era “sim”: veja o aviso no alto)</b>' : ''}</td></tr>`; }).join('')).join('');
  const menor = Docs.menor(p), adulto = Docs.adultoRep(p);
  printDoc('Ficha de Anamnese', `<p><b>Paciente:</b> ${esc(p.nome)} &nbsp; <b>Nascimento:</b> ${fmtDate(p.nascimento) || '—'} &nbsp; <b>CPF:</b> ${esc(p.cpf || '—')}${menor && p.responsavel ? `<br><b>${adulto ? 'Representante legal' : 'Responsável'}:</b> ${esc(p.responsavel)}${p.responsavelCpf ? ' — CPF ' + esc(p.responsavelCpf) : ''}` : ''}<br><b>Data:</b> ${fmtDate(a.data || todayISO())}</p>${a === p.anamnese ? Anam.antesPapel(p) : ''}<table>${rows}</table>${a.obs ? `<p><b>Observações:</b> ${esc(a.obs)}</p>` : ''}<p style="font-size:10pt">Declaro que as informações acima são verdadeiras.${a.assinadoEm ? ` Assinado em ${new Date(a.assinadoEm).toLocaleString('pt-BR')}.` : ''}${a.codigo ? `<br>Código de conferência: ${esc(a.codigo)}` : ''}</p>`, { assProf: false, sigPaciente: a.assinatura, pacienteNome: Docs.assinaPor(p, a.assinatura && a.assinanteNome || (menor ? Anam.assinante(p) || 'Responsável' : p.nome)), rodape: [p.nome, a.codigo && 'Código ' + a.codigo, 'Ficha de anamnese de ' + fmtDate(a.data || todayISO())].filter(Boolean).join(' · ') });
};
DEMO_EXTRA.push((ps, t) => {
  const [a, , c] = ps; if (!c) return; const N = {}; Object.values(ANAMNESE).flat().forEach(([k, , tp]) => { if (tp === 'yn') N[k] = { v: 'N', d: '' }; });
  const r = { ...clone(N), interesseEst: { v: 'S', d: '' }, alergia: { v: 'S', d: 'Dipirona' }, medicamentos: { v: 'S', d: 'Anticoncepcional (1 por dia)' }, toxinaPrev: { v: 'S', quando: 'dezembro de 2025', regiao: 'testa e glabela', prod: '', reacao: '', d: '' }, bruxismo: { v: 'S', d: 'Mais à noite' }, fototipo: { v: 'III — queima moderado, bronzeia gradual' }, biotipo: { v: 'Mista' }, queixa: { v: 'Sensibilidade ao gelado' }, queixaEst: { v: 'Suavizar linhas da testa, sem perder a expressão' }, escovacao: { v: '3 ou mais' } };
  a.anamneseHist = [{ data: addDays(t, -420), r: { ...clone(r), medicamentos: { v: 'N', d: '' }, bruxismo: { v: 'N', d: '' } }, meds: [], obs: '', origem: 'equipe' }]; a.anamnese = { data: addDays(t, -60), r, meds: [{ nome: 'Anticoncepcional', uso: '1 por dia' }], obs: '', assinatura: '', origem: 'equipe' }; DB.put('patients', a);
  c.anamnese = { data: addDays(t, -240), r: { ...clone(N), hipertensao: { v: 'S', d: 'Controlada' }, medicamentos: { v: 'S', d: 'Losartana 50 mg (manhã)' } }, meds: [{ nome: 'Losartana 50 mg', uso: 'manhã' }], obs: '', origem: 'paciente' }; DB.put('patients', c);
});
