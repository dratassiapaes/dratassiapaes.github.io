/* ======================= VOZ: conversar com o assistente falando =======================
   Um toque no microfone começa a conversa: ouve, faz (43-assistente.js), responde em voz alta e volta a ouvir sozinho, até a pessoa encerrar.
   Falar: só com vozes instaladas no aparelho, para o texto (nomes, valores) não sair daqui.
   Ouvir: quem transforma a fala em texto é o próprio aparelho/navegador; quando ele não garante que faz isso aqui dentro, a pessoa é avisada antes da primeira vez.
   O app não grava áudio. O microfone fecha quando: a conversa fecha, o app bloqueia, a tela some, troca a pessoa, ninguém fala, a conversa não é com ele, ou passa do tempo (LIMITE, TETO).
   Falar com ele não adia o bloqueio do app: só o toque adia. Telefone, dívida e saúde saem só na tela, a não ser que peçam para ler. */
const Voz = {
  on: false, est: '', ouv: '', n: 0, vazias: 0, estranhas: 0, falhas: 0, pedindo: false, link: '', dito: '', local: false,
  SILENCIO: 1500, ESPERA: 6000, VAZIAS: 3, ESTRANHAS: 3, LIMITE: 120000, TETO: 420000, ultimo: 0, toque0: 0, guarda: '', // depois de 3 falas que não são para ele, fecha o microfone: pode ser conversa com o paciente
  SR: () => window.SpeechRecognition || window.webkitSpeechRecognition,
  tem() { return !!this.SR(); },
  // o que a pessoa escolheu, neste aparelho: a recepção não herda o "sim" da dentista
  ch: k => 'cs_voz_' + k + (Perfil.recepcao() ? '_r' : ''), g: k => localStorage.getItem(Voz.ch(k)) === '1', p(k, v) { v ? localStorage.setItem(this.ch(k), '1') : localStorage.removeItem(this.ch(k)); },
  // alguns navegadores já entendem português sem mandar o áudio para fora: quando dá, usa isso
  veLocal() { return this.vendo = this.olha().then(() => this.g('ok') || this.g('ok_aqui') ? this.baixa() : 0); },
  async olha() { try { const S = this.SR(); this.pode = S?.available ? await S.available({ langs: ['pt-BR'], processLocally: true }) : ''; this.local = this.pode === 'available'; } catch { this.local = false; this.pode = ''; } },
  // o Chrome e o Edge novos baixam o português uma vez; daí em diante ouvem sem internet e sem mandar o áudio para fora
  async baixa() { try { if (this.pode === 'downloadable' && await this.SR().install({ langs: ['pt-BR'], processLocally: true })) await this.olha(); } catch {} },

  /* ---------- começar e parar ---------- */
  comeca() {
    if (this.on || !Ass.m?.isConnected || !this.tem()) return; this.falhas = 0; if (this.SR().available && !this.visto) { this.solta(); const f = () => { if (!this.visto) { this.visto = true; this.comeca(); } }; Promise.resolve(this.vendo).then(f, f); setTimeout(f, 2500); return; } // antes de ouvir, sabe se dá para ser só no aparelho
    if (this.local ? !this.g('ok') && !this.g('ok_aqui') : !this.g('ok')) return this.aviso(); this.liga();
  },
  aviso() {
    const aqui = this.local, sai = 'As respostas saem em voz alta: com alguém na sala, desligue o som. Avise o paciente antes de ligar e pare quando terminar.';
    return Ass.diz((aqui ? 'Neste aparelho, a sua fala vira texto aqui mesmo, sem ir para fora. O microfone ouve tudo o que for dito perto dele. O app não grava o áudio, só guarda o que você mandar anotar. ' : 'Para ouvir você, este aparelho pode mandar o áudio para o serviço de voz dele (Apple, Google ou Microsoft), inclusive fora do Brasil. Vai tudo o que for dito perto dele, também nomes de pacientes e procedimentos. O app não grava o áudio, só guarda o que você mandar anotar. ') + sai + (!aqui && this.pode === 'downloadable' ? ' Vou tentar baixar o português para este navegador ouvir sem mandar para fora: quando der certo, aparece “Ouvindo só neste aparelho”.' : ''), [{ l: 'Começar', c: 'primary', f: () => { this.log1(); this.p(aqui ? 'ok_aqui' : 'ok', 1); this.baixa(); this.liga(); } }, { l: 'Agora não', c: 'ghost', f: () => Ass.diz('Tudo bem. É só escrever.') }]);
  },
  log1() { const l = Ass.log(); if (l.at(-1)?.eu === 'Começar') l.splice(-2); },
  liga() {
    this.on = true; this.toquei(); this.vazias = this.estranhas = 0; this.p('usa', 1); this.n++; document.activeElement?.blur?.(); this.solta(); Ass.pinta();
    if (Ass.esp) return this.retoma(); const u = Ass.log().length > 1 ? 'Pode falar.' : this.falado(`Oi, ${Perfil.curto()}. Pode falar.`); this.diz(u);
  },
  // voltou a ouvir com um pedido esperando: repete a pergunta antes, ou larga o pedido se já passou tempo. Um "tá bom" solto não pode gravar coisa esquecida
  retoma() {
    const e = Ass.esp; if (!e) return this.ouve(); if (Date.now() - Ass.espEm > this.LIMITE) { Ass.esp = null; const t = 'Deixei o pedido anterior sem fazer. Pode falar.'; Ass.diz(t); return this.diz(t); }
    if (!e.sim && !e.um) return this.ouve(); Ass.de_novo(e); Ass.perdido = false; this.responde([Ass.log().at(-1)]);
  },
  // o iPhone e o iPad só deixam o app falar depois de um toque: este som vazio, no toque, libera
  solta() { try { const s = window.speechSynthesis; if (!s) return; s.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; s.speak(u); } catch {} },
  para() { if (!this.on && !this.est) return; this.on = false; this.n++; this.est = ''; this.ouv = ''; this.cala(); this.surdo(); this.pinta(); },
  cala() { try { window.speechSynthesis?.cancel(); } catch {} },
  surdo() { const r = this.rec; this.rec = null; clearTimeout(this.tSil); clearTimeout(this.tIni); if (r) { r.onresult = r.onend = r.onerror = r.onstart = r.onaudiostart = null; try { r.abort(); } catch {} } },
  teclado() { this.p('usa', 0); this.para(); $('.as-f input', Ass.m)?.focus(); },
  toquei() { this.toque0 = this.ultimo = Date.now(); },
  toque() { this.toquei(); if (this.est === 'fala') { this.n++; this.cala(); this.ouve(); } else if (this.est === 'ouve') this.pausa('Toque para falar'); else if (this.est !== 'faz') { this.vazias = this.estranhas = 0; this.falhas = 0; this.solta(); this.retoma(); } },
  pausa(t) { this.n++; this.surdo(); this.cala(); this.est = 'pausa'; this.ouv = t || ''; this.pinta(); },
  vivo(n) { return this.on && n === this.n && Ass.m?.isConnected && !Lock.on; },

  /* ---------- ouvir ---------- */
  ouve() {
    if (!this.on) return; if (Lock.on || document.hidden || !Ass.m?.isConnected) return this.para(); const ag = Date.now(); if (ag - this.ultimo > this.LIMITE || ag - this.toque0 > this.TETO) return this.pausa('Parei de ouvir. Toque para continuar'); if (!this.local && !this.g('ok')) { this.para(); return this.aviso(); } this.surdo(); this.aberto = false; const n = ++this.n; let r, fim = '', meio = '', alts = [], erro = '', abriu = false; this.est = 'ouve'; this.ouv = ''; this.pinta();
    try { r = this.rec = new (this.SR())(); r.lang = 'pt-BR'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 4; if (this.local) r.processLocally = true; } catch { return this.falhou('nao-abre', n); }
    const acaba = () => { if (n !== this.n) return; clearTimeout(this.tSil); clearTimeout(this.tIni); this.rec = null; r.onend = r.onerror = r.onresult = null; const ruim = erro && !['no-speech', 'aborted'].includes(erro), t = (alts.length ? this.melhor(alts) : fim || (ruim ? '' : meio)).trim(); if (t) { /* caiu no meio da frase: não usa o pedaço */ this.vazias = 0; this.falhas = 0; return this.manda(t); } if (ruim) return this.falhou(erro, n); if (++this.vazias >= this.VAZIAS) return this.pausa('Não ouvi nada. Toque para falar'); setTimeout(() => this.vivo(n) && this.ouve(), 200); };
    r.onstart = r.onaudiostart = () => { abriu = this.aberto = true; clearTimeout(this.tIni); this.p('ouviu', 1); };
    r.onresult = e => {
      if (n !== this.n) return; abriu = true; clearTimeout(this.tIni); fim = meio = ''; const l = [...e.results]; l.forEach(x => { x.isFinal ? fim += x[0].transcript + ' ' : meio += x[0].transcript + ' '; }); alts = l.length === 1 && l[0].isFinal ? [...l[0]].map(a => a.transcript) : []; this.ouv = (fim + meio).trim(); this.pinta(1);
      clearTimeout(this.tSil); this.tSil = setTimeout(() => { if (n !== this.n) return; try { r.stop(); } catch {} setTimeout(() => n === this.n && this.rec === r && (r.onend = null, acaba()), 900); }, this.SILENCIO); // há aparelho que não avisa que a frase acabou
    };
    r.onerror = e => { erro = e.error || 'erro'; }; r.onend = acaba;
    this.tIni = setTimeout(() => { if (n === this.n && !abriu) { r.onend = null; try { r.abort(); } catch {} this.falhou('mudo', n); } }, this.g('ouviu') ? this.ESPERA : this.ESPERA * 7); // na primeira vez o aparelho pergunta se pode usar o microfone, e a pessoa lê com calma
    try { r.start(); } catch { this.falhou('nao-abre', n); }
  },
  // entre as versões que o aparelho ouviu, fica com a que tem mais palavras conhecidas (procedimentos, pacientes, comandos)
  melhor(l) {
    // esperando um sim: vale a primeira versão, e só se nenhuma outra disser o contrário ("pode" x "pode esperar")
    const e = Ass.esp; if (e?.sim || e?.um) { const s = t => Ass.sim(Fala.prep(t), e, t), q = t => Fala.toks(Fala.prep(t)).length; return s(l[0]) && l.slice(1).find(t => !s(t) && (q(t) > q(l[0]) || /\b(nao|esper\w*|errad\w*|cancel\w*|esquec\w*|jamais|nunca|depois|calma|para)\b/.test(norm(t)))) || l[0]; }
    const nomes = new Set(DB.all('patients').flatMap(p => Fala.toks(norm(p.nome)))), nota = t => { const k = Fala.toks(Fala.prep(t)); return k.length ? k.filter(x => /^\d/.test(x) || Fala.VOC.has(x) || Fala.LIG.has(x) || nomes.has(x) || Fala.ehProc(x)).length / k.length : 0; };
    return l.reduce((a, b) => nota(b) > nota(a) + .001 ? b : a);
  },
  falhou(e, n) {
    if (n !== this.n) return; this.surdo(); if (['mudo', 'nao-abre'].includes(e) && ++this.falhas < 2) return setTimeout(() => this.vivo(n) && this.ouve(), 400);
    const rede = e === 'network' || !navigator.onLine, t = ['not-allowed', 'service-not-allowed'].includes(e) ? 'O microfone não está liberado. Nos ajustes do aparelho, libere o microfone e o ditado para este app, e toque no microfone de novo.' : e === 'audio-capture' ? 'Não encontrei um microfone neste aparelho.' : rede ? 'Sem internet, este aparelho não consegue me passar a sua voz.' : 'O microfone não respondeu. Feche o app, abra de novo e toque no microfone.';
    this.para(); Ass.diz(`${t} Enquanto isso, escreva ou dite pelo microfone do teclado: eu faço do mesmo jeito.`);
  },

  /* ---------- entender e responder ---------- */
  limpa: t => t.replace(/^\s*((oi|ol[áa]|ei|ô|oh|ah|é|eh|hum+|então|bom(?! dia)|olha|aí|assistente|por favor|por gentileza)[\s,.]+)+(?=\S+\s+\S)/i, '').replace(/[\s,]*(por favor|por gentileza|tá bom|tá|viu|né)[\s.?!]*$/i, '').trim() || t.trim(),
  FIM: /^(tchau|ate logo|ate mais|encerra\w*|pode (parar|encerrar|fechar|desligar)( de (ouvir|escutar))?|para de (ouvir|escutar|falar)|desliga\w*|fecha|fechar|(era )?so isso|e so( isso)?|mais nada|nao preciso de mais nada)( (tchau|obrigad[ao]|por hoje|por enquanto|viu|a conversa|o microfone|a voz|assistente|mesmo|por favor))*$/,
  async manda(t) {
    const n = this.n; this.est = 'faz'; this.ouv = t; this.pinta(); t = this.limpa(t); const k = norm(t).replace(/[.,!?]/g, '').trim();
    if (this.FIM.test(k.replace(/^(nao|obrigad[ao]|valeu|ok|certo)[ ,]+/, '')) || /^(obrigad[ao]|valeu) tchau/.test(k)) { const e = Ass.esp; Ass.log().push({ eu: t }); Ass.esp = null; const f = e?.sim ? 'Tudo bem, não mudei nada. Até já!' : 'Até já!'; Ass.diz(f); return this.diz(f, true); }
    if (/^(repet\w+( isso)?|como (e|foi)|o que( voce (disse|falou))?|nao (ouvi|entendi)( direito)?|fala de novo)( por favor)?$/.test(k) && this.dito) return this.diz(this.dito);
    if (this.guarda && /^((sim|agora|entao) )?((pode |quero que )?(le|ler|leia)( (em voz alta|alto|para mim|pra mim|ai|isso))*|(pode )?(fala|falar|fale) em voz alta)$/.test(k)) { const g = this.guarda; this.ultimo = Date.now(); this.diz(g); this.dito = 'Está na tela. Para eu ler de novo, diga: pode ler.'; return; } this.guarda = '';
    const lg = Ass.log(), m = Ass.m; this.pedindo = true; this.link = ''; try { await Ass.recebe(t); } finally { this.pedindo = false; } if (Ass.perdido) { if (++this.estranhas >= this.ESTRANHAS) { this.pausa('Parei de ouvir. Toque para falar'); return; } } else if (!Ass.neutro) { this.estranhas = 0; this.ultimo = Date.now(); }
    if (this.link) { const l = this.link; this.link = ''; lg.pop(); Ass.diz('A mensagem está pronta. Toque no botão para abrir o WhatsApp.', [{ l: 'Abrir WhatsApp', c: 'wa', f: () => { window.open(l, '_blank'); Ass.diz('Abri o WhatsApp. Falta você tocar em enviar.'); } }]); } // o aparelho só abre outro app com um toque
    if (n !== this.n) return; const i = lg.findLastIndex(x => x.eu), r = lg.slice(i + 1); if (!m.isConnected || !this.on) return; if (Ass.neutro && !/^(oi|ola|bom|boa|muito|obrigad|valeu)/.test(k)) { lg.splice(i); Ass.pinta(); return this.ouve(); } this.responde(r); // "ok", "certo" soltos: nem responde
  },
  responde(r) { const x = this.resposta(r); const sg = Ass.sig; this.guarda = sg ? x : ''; Ass.sig = false; this.diz(!this.guarda ? x : typeof sg === 'string' ? sg : 'Está na tela. Para eu ler em voz alta, diga: pode ler.'); },
  resposta(r) {
    const u = r.at(-1); if (!u) return 'Pronto.'; const e = Ass.esp, x = r.map(y => this.texto(y.h)).join(' '), ops = (u.ops || []).filter(o => !o.ex);
    if (u.ops?.length && u.ops.every(o => o.ex)) return /^Ol/.test(x) ? 'Oi! Pode falar o que você precisa.' : 'Não entendi. Pode falar de outro jeito?'; if (/^Posso fazer isto/.test(x)) return 'Eu mudo preços, marco e remarco consultas, cadastro pacientes, lanço pagamentos e gastos, dou baixa no estoque e anoto tarefas. Os exemplos estão na tela.';
    if (e?.sim) return /\?$/.test(x) || /sim ou não/.test(x) ? x : x + ' Posso confirmar?'; if (e?.um) return x; if (e && ops.length > 1 && !/paciente\?$/.test(x)) { const ops2 = ops.filter(o => o.c !== 'ghost').slice(0, 5); let l = ops2.map(o => this.texto(String(o.l).replace(/<small>.*?<\/small>/g, ''))); if (new Set(l).size < l.length) l = ops2.map(o => this.texto(String(o.l).replace(/^.*?(?=<small>)/, ''))); /* nomes iguais: diz o que diferencia, como dia e hora */ return `${x} ${l.length > 1 ? l.slice(0, -1).join('; ') + '; ou ' + l.at(-1) : l[0] || ''}.`; } return x;
  },
  // o que está escrito vira frase para falar
  puro: h => new DOMParser().parseFromString(String(h).replace(/<br>|<\/li>|<\/span>/g, ' $&'), 'text/html').body.textContent.replace(/\s+/g, ' ').trim(),
  texto(h) {
    const d = new DOMParser().parseFromString(`<div>${h}</div>`, 'text/html').body; d.querySelectorAll('svg,.sg').forEach(x => x.remove()); d.querySelectorAll('small').forEach(x => x.textContent.trim() || x.remove());
    d.querySelectorAll('s').forEach(s => { s.textContent = `de ${s.textContent} para `; }); d.querySelectorAll('ul').forEach(u => { const l = [...u.children]; if (l.length > 6) { l.slice(5).forEach(x => x.remove()); u.insertAdjacentHTML('beforeend', `<li>E mais ${l.length - 5} na tela</li>`); } });
    d.querySelectorAll('li').forEach(x => { const a = x.querySelector('span'), b = x.querySelector('b'); if (a && b) { a.querySelectorAll('small').forEach(s => s.prepend(', ')); a.append(b.textContent.trim() ? ': ' : ''); } x.append('. '); }); d.querySelectorAll('div div').forEach(x => x.before('. ')); d.querySelectorAll('br,p').forEach(x => x.after('. ')); d.querySelectorAll('ul').forEach(x => x.before(' '));
    return this.falado(d.textContent.replace('Orçamentos e horários já marcados não mudam.', ''));
  },
  falado(t) {
    const M = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], dia = d => +d === 1 ? 'primeiro' : +d, S = { dom: 'domingo', seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sáb: 'sábado' };
    return t.replace(/\s+/g, ' ').replace(/(^|\s)(dom|seg|ter|qua|qui|sex|sáb) (?=\d\d\/)/gi, (_, a, b) => `${a}${S[b.toLowerCase()]} `).replace(/(?:(-|−)\s?)?R\$\s?([\d.]+)(?:,(\d\d))?/g, (_, s, r, c) => { const v = +r.replace(/\./g, ''), ct = +c || 0; return `${s ? 'menos ' : ''}${v || !ct ? `${v} ${v === 1 ? 'real' : 'reais'}` : ''}${ct ? `${v ? ' e ' : ''}${ct} centavos` : ''}`; })
      .replace(/\((\d\d)\)\s?(\d{4,5})-(\d{4})/g, (_, a, b, c) => [a, b, c].map(x => [...x].join(' ')).join(', ')).replace(/\b((?:parcela|parc|sess[ãa]o)\.? \d+)\/(\d+)/gi, '$1 de $2').replace(/\b(\d\d)\/(\d\d)(?:\/\d{4})?\b/g, (m, a, b) => +b >= 1 && +b <= 12 && +a <= 31 ? `${dia(a)} de ${M[b - 1]}` : m)
      .replace(/\b(\d\d?):(\d\d)\b/g, (_, a, b) => `${+a} ${+a === 1 ? 'hora' : 'horas'}${+b ? ` e ${+b}` : ''}`).replace(/\b(\d+) min\b/g, '$1 minutos').replace(/\b1 h\b/g, '1 hora').replace(/\b(\d+) h\b/g, '$1 horas').replace(/(\d)\s?%/g, '$1 por cento').replace(/\bDra\.\s/g, 'doutora ').replace(/\bDr\.\s/g, 'doutor ')
      .replace(/[“”"]/g, '').replace(/\s*[·—–]\s*/g, ', ').replace(/\s*\/\s*/g, ' ou ').replace(/\s+([.,:;?!])/g, '$1').replace(/([:,;])\s*\./g, '$1').replace(/([.?!:])(\s*\.)+/g, '$1').replace(/: de (?=[\d])/g, ', de ').replace(/^[\s.]+/, '').replace(/\s+/g, ' ').trim();
  },
  voz() { const l = window.speechSynthesis?.getVoices() || [], pt = l.filter(v => /^pt[-_]br/i.test(v.lang) && v.localService !== false); return { lista: l.length, v: pt.find(v => /luciana|maria|francisca|fernanda|joana/i.test(v.name)) || pt[0] || l.find(v => /^pt/i.test(v.lang) && v.localService !== false) }; },
  // fala e, no fim, volta a ouvir. "acaba" encerra a conversa depois de falar
  diz(t, acaba) {
    if (!this.on) return; this.surdo(); const n = ++this.n, segue = () => { if (feito) return; feito = true; clearTimeout(w); if (!this.vivo(n)) return; acaba ? this.para() : this.ouve(); }; let feito = false, w; this.dito = t; this.est = 'fala'; this.ouv = ''; this.pinta();
    const s = window.speechSynthesis, { v } = this.voz(); if (this.g('mudo') || !s || !v && this.semVoz) { w = setTimeout(segue, 350); return; }
    if (!v) { let x = 0; const ve = () => { if (n !== this.n) return; if (this.voz().v) return this.diz(t, acaba); if (++x > 6) { this.semVoz = true; return segue(); } setTimeout(ve, 200); }; ve(); return; } // a lista de vozes às vezes demora; sem voz instalada, responde só na tela
    s.cancel(); const partes = t.slice(0, 900).replace(/([.?!;])\s+/g, '$1\n').split('\n').filter(x => x.trim()); let i = 0; // em pedaços: há navegador que corta fala comprida
    const vai = () => { if (feito || n !== this.n) return; if (i >= partes.length) return setTimeout(segue, 250); const u = this.u = new SpeechSynthesisUtterance(partes[i++]); u.lang = 'pt-BR'; u.voice = v; u.rate = 1.05; let ok = false; const prox = () => { if (!ok) { ok = true; vai(); } }; u.onend = prox; u.onerror = prox; clearTimeout(w); w = setTimeout(() => { if (!ok) { ok = true; s.cancel(); segue(); } }, 4000 + u.text.length * 110); s.speak(u); }; vai();
  },

  /* ---------- na tela ---------- */
  barra: () => `<div class="as-v" hidden><button type="button" class="as-vb" onclick="Voz.som()" data-som></button><button type="button" class="as-mic" onclick="Voz.toque()"><i></i>${icon('mic', 30)}</button><button type="button" class="as-vb" onclick="Voz.teclado()" aria-label="Encerrar a voz e escrever">${icon('teclado', 22)}</button><p role="status" aria-live="off"></p></div>`,
  som() { const m = !this.g('mudo'); this.p('mudo', m); if (m && this.est === 'fala') { this.n++; this.cala(); this.ouve(); } this.pinta(); },
  pinta(so) {
    const m = Ass.m; if (!m) return; const b = $('.as-v', m), f = $('.as-f', m); if (!b) return; if (!so) { b.hidden = !this.on; f.hidden = this.on; b.dataset.est = this.est; const s = $('[data-som]', b), mudo = this.g('mudo'); s.innerHTML = icon(mudo ? 'mudo' : 'som', 22); s.setAttribute('aria-label', mudo ? 'Ligar as respostas em voz alta' : 'Responder só na tela'); $('.as-mic', b).setAttribute('aria-label', { ouve: 'Parar de ouvir', fala: 'Interromper e falar' }[this.est] || 'Falar'); }
    $('p', b).textContent = this.est === 'ouve' ? this.ouv || (this.local ? 'Ouvindo só neste aparelho…' : 'Ouvindo…') : this.est === 'faz' ? this.ouv : this.est === 'fala' ? 'Respondendo… toque para interromper' : this.ouv || 'Toque para falar';
  },
};
// mensagem pedida por voz: guarda o endereço, e o toque da pessoa abre
{ const f = window.open; window.open = function (u, ...a) { if (Voz.pedindo && /^https:\/\/(wa\.me|api\.whatsapp|web\.whatsapp)/.test(u)) { Voz.link = u; return null; } return f.call(window, u, ...a); }; }
for (const o of [Lock, Gate]) { const f = o.show; o.show = function (...a) { Voz.para(); return f.apply(this, a); }; }
{ const f = UI.modal; UI.modal = function (o) { if (o?.size !== 'ass') Voz.para(); return f.apply(this, arguments); }; }
addEventListener('blur', () => { if (Voz.on && Voz.est === 'ouve' && Voz.aberto) Voz.pausa('Toque para falar'); }); // outro app ao lado, no iPad
addEventListener('hashchange', () => Voz.para());
document.addEventListener('visibilitychange', () => { if (document.hidden && Voz.on) Voz.pausa('Toque para falar'); });
addEventListener('pagehide', () => Voz.para());
