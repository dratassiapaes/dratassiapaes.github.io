/* ======================= FICHA PELO LINK =======================
   A equipe manda um link; a pessoa responde no celular (página ficha/, src/ficha) e a resposta entra aqui sozinha.
   Na nuvem, dentro da conta: convites/{id} { tipo: 'ficha' | 'novo', ate, txt, pid, dia, n, ult } e respostas/{id} { conv, em, txt }.
     'ficha': de um paciente, vale 15 dias e uma resposta. 'novo': o mesmo link para qualquer pessoa, até ser trocado.
   A resposta é apagada da caixa de entrada só depois que o registro onde ela entrou já está na nuvem.
   Dois aparelhos podem receber a mesma resposta ao mesmo tempo: por isso tudo que é gravado depende só da resposta (códigos e horas fixos).
   patients.fichaEnv = { id, em, ate }; anamnese.ficha = id da resposta; leads.ficha = { id, em, nascimento, cpf, responsavel, quando, anam }; settings.fichaLink = { id, em } */
const Fichas = {
  DIAS: 15, _prox: 0,
  pode: () => NUVEM.tipo === 'firebase' && Cloud.on() && !!Cloud.sess?.uid && Cloud.vinculado(),
  link: id => `${new URL('ficha/?p', location.href.split(/[?#]/)[0]).href}#${Cloud.sess.uid}.${id}`,
  codigo: () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x % 56]).join(''),
  doc: (pasta, id) => `${Cloud.ad.casa(Cloud)}/${pasta}/${id}`,
  grava: writes => Cloud.ad.api(Cloud, Cloud.ad.raiz() + ':commit', { writes }),
  aviso(e) { UI.toast(e?.rede ? 'Sem internet. O link precisa dela para ser criado' : e?.cota || e?.cod === 'RESOURCE_EXHAUSTED' ? 'A nuvem chegou ao limite de hoje. Tente amanhã' : 'Não consegui criar o link agora. Tente de novo', 'err'); },
  semNuvem() { if (this.pode()) return false; UI.toast('Para enviar a ficha, entre com a conta neste aparelho', 'err'); return true; },
  convite(id, tipo, dias, txt, pid) { return { update: { name: this.doc('convites', id), fields: { tipo: { stringValue: tipo }, ate: { timestampValue: new Date(Date.now() + dias * 864e5).toISOString() }, txt: { stringValue: JSON.stringify(txt) }, pid: { stringValue: pid || '' } } }, updateMask: { fieldPaths: ['tipo', 'ate', 'txt', 'pid'] } }; },
  clinica: () => ({ clinica: S().clinica.nome, tel: S().clinica.telefone || '' }),
  nome1: p => (p.apelido || p.nome || '').trim().split(' ')[0],

  /* ---------- envio ---------- */
  async paciente(pid) {
    if (this.semNuvem() || this._indo) return; const p = pac(pid); if (!p) return;
    if (Docs.menor(p) && !Docs.respNome(p).trim()) return UI.toast(Anam.SEM_RESP, 'err');
    this._indo = true;
    try {
      const env = p.fichaEnv, vale = env?.ate > new Date(Date.now() + 2 * 864e5).toISOString() && !this.respondida(p, env.id), id = vale ? env.id : this.codigo();
      await this.grava([this.convite(id, 'ficha', this.DIAS, { ...this.clinica(), nome: this.nome1(p), ...(Anam.visivel(['gestante'], {}, p) ? {} : { semGest: 1 }), ...(Docs.menor(p) ? { menor: 1, resp: this.nome1({ nome: Docs.respNome(p) }) } : {}), ...(Docs.adultoRep(p) ? { ad: 1 } : {}) }, pid)]);
      const q = clone(pac(pid)); q.fichaEnv = { id, em: new Date().toISOString(), ate: new Date(Date.now() + this.DIAS * 864e5).toISOString() }; DB.put('patients', q); refresh(); this.janela(q, id);
    } catch (e) { console.warn('ficha', e.message); this.aviso(e); } finally { this._indo = false; }
  },
  janela(p, id) {
    const men = Docs.menor(p), quem = men ? this.nome1({ nome: Docs.respNome(p) }) : this.nome1(p), url = this.link(id);
    this.abre({ titulo: `Enviar ficha para ${esc(p.nome)}`, url, tel: p.celular, p,
      msg: `Olá, ${quem}! Aqui é do consultório da ${S().clinica.nome}. Para adiantar o atendimento${men ? ' de ' + this.nome1(p) : ''}, responda esta ficha de saúde pelo celular. São perguntas rápidas:\n\n${url}`,
      nota: `Vale por ${this.DIAS} dias e para uma resposta. Quando ${esc(this.nome1(p))} responder, a anamnese aparece na ficha e no Início, para você revisar.` });
  },
  async novos() {
    if (this.semNuvem() || this._indo) return; this._indo = true;
    try {
      let l = S().fichaLink; if (!l?.id) { l = { id: this.codigo(), em: new Date().toISOString() }; }
      await this.grava([this.convite(l.id, 'novo', 3650, { ...this.clinica(), origens: (S().origens || []).slice(0, 12) })]); if (S().fichaLink?.id !== l.id) { S().fichaLink = l; saveS(); }
      const url = this.link(l.id);
      this.abre({ titulo: 'Ficha para quem ainda não é paciente', url, tel: '', msg: `Olá! Aqui é do consultório da ${S().clinica.nome}. Para agilizar, preencha seus dados e conte o que você procura. É rápido:\n\n${url}`,
        nota: 'É sempre o mesmo link: pode mandar para qualquer pessoa, deixar como resposta pronta no WhatsApp ou colocar no perfil do Instagram. Quem preencher aparece no Início e em Interessados.',
        left: [{ label: 'Trocar o link', cls: 'ghost', onClick: async () => { if (await UI.confirm('O link atual para de funcionar em todos os lugares onde você já colocou. Use só se estiver recebendo fichas falsas.', { title: 'Trocar o link', ok: 'Trocar o link', danger: true })) await this.troca(); else return false; } }] });
    } catch (e) { console.warn('ficha', e.message); this.aviso(e); } finally { this._indo = false; }
  },
  async troca() { const l = S().fichaLink; try { if (l?.id) await this.grava([{ delete: this.doc('convites', l.id) }]); S().fichaLink = null; saveS(); UI.toast('O link anterior foi desligado'); setTimeout(() => this.novos()); } catch (e) { this.aviso(e); } },
  abre({ titulo, url, tel, msg, nota, p, left }) {
    const txt = m => $('[name=msg]', m).value;
    UI.modal({ title: titulo, size: 'sm', left, body: `<label class="fld"><span>Mensagem</span><textarea name="msg" rows="8" data-skip>${esc(msg)}</textarea></label><p class="muted small" style="margin-bottom:0">${nota}</p>`,
      actions: [{ label: 'Copiar', icon: 'copy', keep: true, onClick: async m => { try { await navigator.clipboard.writeText(txt(m)); UI.toast('Mensagem copiada, com o link'); } catch { $('[name=msg]', m).select(); UI.toast('Selecionei o texto: agora toque em Copiar'); } return false; } },
        { label: 'Abrir WhatsApp', icon: 'wa', cls: 'wa', onClick: m => { const t = txt(m); if (!t.includes(url)) { UI.toast('O link saiu da mensagem. Feche e abra de novo', 'err'); return false; } if (p?.waOk === 'N') { UI.confirm(`<b>${esc(p.nome)}</b> pediu para não receber mensagens por WhatsApp. Abrir a conversa mesmo assim?`, { ok: 'Abrir mesmo assim', title: 'Não quer receber mensagens' }).then(s => s && this.zap(tel, t)); return; } this.zap(tel, t); } }] });
  },
  zap: (tel, t) => window.open(waLink(tel, t) || `https://wa.me/?text=${encodeURIComponent(t)}`, '_blank'),
  escolher() {
    if (this.semNuvem()) return; const ps = DB.all('patients').filter(p => p.ativo !== false);
    const lista = q => { const n = norm(q).trim(), l = ps.filter(p => !n || norm(p.nome).includes(n)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).slice(0, 8); return l.map(p => `<div class="li" role="button" tabindex="0" data-pid="${esc(p.id)}">${avatarHTML(p)}<div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">${p.anamnese?.data ? 'Ficha de ' + fmtDate(p.anamnese.data) : 'Ainda sem ficha de saúde'}</div></div>${icon('right', 18)}</div>`).join('') || '<p class="muted small">Ninguém com esse nome.</p>'; };
    UI.modal({ title: 'Enviar ficha pelo WhatsApp', size: 'sm', body: `<button type="button" class="btn primary" style="width:100%;min-height:52px" data-novo>${icon('user', 18)} Para quem ainda não é paciente</button><label class="fld mt"><span>Ou escolha um paciente</span><input type="search" data-q data-skip placeholder="Nome" autocomplete="off"></label><div data-l style="margin-top:6px">${lista('')}</div>`,
      onOpen: m => { const vai = f => { UI.close(); setTimeout(f); }; $('[data-novo]', m).onclick = () => vai(() => this.novos()); $('[data-q]', m).oninput = e => { $('[data-l]', m).innerHTML = lista(e.target.value); }; const a = e => { const x = e.target.closest('[data-pid]'); if (x && (e.type === 'click' || e.key === 'Enter')) vai(() => this.paciente(x.dataset.pid)); }; $('[data-l]', m).onclick = a; $('[data-l]', m).onkeydown = a; } });
  },
  respondida: (p, id) => [p.anamnese, ...(p.anamneseHist || [])].some(a => a?.ficha === id),
  // link enviado e ainda sem resposta
  espera(p) { const e = p.fichaEnv; return e?.id && !this.respondida(p, e.id) && !(p.anamnese?.em > e.em) ? e : null; },
  esperaHTML(p) { const e = this.espera(p); if (!e) return ''; const v = e.ate < new Date().toISOString(); return `<div class="alert ${v ? 'warn' : 'info'} mb an-rev" data-fichaenv>${icon('wa')}<div class="grow">${v ? `A ficha enviada em ${fmtDate(Tranca.dia(e.em))} venceu sem resposta.` : `Ficha enviada em ${fmtDate(Tranca.dia(e.em))}. Ainda não chegou resposta.`}</div><button class="btn sm pac-alvo" onclick="Fichas.paciente(${js(p.id)})">Enviar de novo</button></div>`; },

  /* ---------- recebimento ---------- */
  // o texto vem de fora: só passa o que a ficha tem, no formato esperado
  limpa(t) {
    let o; try { o = JSON.parse(t); } catch { return null; } if (!o || typeof o !== 'object') return null;
    const s = (v, n = 300) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '', out = {}, d = o.dados, a = o.anam;
    if (d && typeof d === 'object') { out.dados = { nome: s(d.nome, 120).replace(/\s+/g, ' '), celular: maskPhone(s(d.celular, 30)), nascimento: typeof d.nascimento === 'string' && /^(19|20)\d\d-\d\d-\d\d$/.test(d.nascimento) && iso(parseISO(d.nascimento)) === d.nascimento ? d.nascimento : '', cpf: cpfValido(s(d.cpf, 20)) ? maskCPF(s(d.cpf, 20)) : '', instagram: s(d.instagram, 60), responsavel: s(d.responsavel, 120), interesse: s(d.interesse, 500), quando: s(d.quando), origem: s(d.origem, 60) }; if (!out.dados.nome) delete out.dados; }
    if (a && typeof a === 'object' && a.r && typeof a.r === 'object') {
      const r = {}; Object.values(ANAMNESE).flat().forEach(([k, , tp, ops]) => { const x = a.r[k]; if (!x || typeof x !== 'object') return; const y = { v: tp === 'yn' ? ['S', 'N'].includes(x.v) ? x.v : '' : tp === 'sel' ? ops.includes(x.v) ? x.v : '' : s(x.v, 1000) }; ['d', 'prod', 'regiao', 'quando', 'reacao'].forEach(c => { const z = s(x[c], 1000); if (z) y[c] = z; }); if (y.v || y.d) r[k] = y; });
      const meds = r.medicamentos?.v === 'S' && Array.isArray(a.meds) ? a.meds.slice(0, 40).map(m => ({ nome: s(m?.nome, 120), uso: s(m?.uso, 200) })).filter(m => m.nome) : [];
      if (r.medicamentos && meds.length) r.medicamentos.d = meds.map(m => m.nome + (m.uso ? ` (${m.uso})` : '')).join('; ');
      if (Object.values(r).some(x => x.v)) out.anam = { r, meds, sig: typeof a.sig === 'string' && a.sig.length < 180000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(a.sig) ? a.sig : '' };
    }
    return out.dados || out.anam ? out : null;
  },
  // entra como versão nova. Se a equipe atualizou a ficha depois da resposta, a da equipe continua valendo e esta vai para o histórico. O "sim" que uma tem e a outra não confirma vira alerta a conferir
  async poe(p, anam, id, em) {
    if (this.respondida(p, id)) return false; const quem = Anam.assinante(p), sig = quem ? anam.sig : '', nova = { data: Tranca.dia(em), em, r: anam.r, meds: anam.meds, obs: '', assinatura: sig, assinadoEm: sig ? em : '', origem: 'paciente', ficha: id };
    if (sig) { nova.assinanteNome = quem; const c = await Pront.codigoAnam(nova); if (c) nova.codigo = c; }
    const ant = p.anamnese?.data ? p.anamnese : null, depois = ant && (ant.em || ant.data) > em, [vale, outra] = depois ? [ant, nova] : [nova, ant]; p.alertaAntes = clone(p.alertaAntes || {});
    if (outra) p.anamneseHist = [outra, ...(p.anamneseHist || [])].sort((a, b) => String(b.em || b.data).localeCompare(String(a.em || a.data))); p.anamnese = vale;
    const novos = Anam.somaAntes(p, outra || { r: {} }, vale); if (p.alertaAntes && !Object.keys(p.alertaAntes).length) delete p.alertaAntes;
    if (novos.length) DB.put('tasks', { id: 'fq' + id, criadoEm: em, responsavel: '', repetir: '', titulo: `Conferir a anamnese de ${p.nome}: a resposta enviada pelo link é diferente da ficha anterior`, pacienteId: p.id, prazo: Tranca.dia(em), prioridade: 'alta', origem: 'anamnese' });
    return true;
  },
  dono(pid) { return pid && (pac(pid) || DB.all('patients').find(p => (p.unidos || []).some(u => u.dados?.id === pid))) || null; },
  onde(id) { const p = DB.all('patients').find(p => this.respondida(p, id)); return p ? 'patients|' + p.id : DB.get('leads', 'fq' + id) ? 'leads|fq' + id : ''; },
  feitas: () => { try { return JSON.parse(localStorage.getItem('cs_fichas') || '[]'); } catch { return []; } },
  async receber() {
    if (!this.pode() || Date.now() < this._prox || Cloud.ocupado()) return 0; this._prox = Date.now() + 55000;
    const ad = Cloud.ad, uid0 = Cloud.sess.uid, f = (d, k) => d.fields?.[k] || {}, res = await ad.api(Cloud, ad.casa(Cloud) + ':runQuery', { structuredQuery: { from: [{ collectionId: 'respostas' }], orderBy: [{ field: { fieldPath: 'em' }, direction: 'ASCENDING' }], limit: 10 } });
    const docs = (res || []).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), conv: f(x.document, 'conv').stringValue || '', em: new Date(f(x.document, 'em').timestampValue || x.document.createTime).toISOString(), txt: f(x.document, 'txt').stringValue || '' })); if (!docs.length) return 0;
    const cs = new Map(); for (const x of await ad.api(Cloud, ad.raiz() + ':batchGet', { documents: [...new Set(docs.map(d => this.doc('convites', d.conv)))] })) if (x.found) cs.set(x.found.name.split('/').pop(), x.found);
    let n = 0; const nomes = [];
    for (const d of docs) {
      if (Cloud.sess?.uid !== uid0 || Cloud.ocupado()) break; const c = cs.get(d.conv), novo = c && f(c, 'tipo').stringValue === 'novo', k = this.onde(d.id), o = this.limpa(d.txt);
      if (!k && o && !this.feitas().includes(d.id)) {
        const p = novo || o.dados ? null : this.dono(c && f(c, 'pid').stringValue || DB.all('patients').find(p => p.fichaEnv?.id === d.conv)?.id); let nome;
        if (p) { const q = clone(p); nome = q.nome; if (!o.anam || !(await this.poe(q, o.anam, d.id, d.em))) continue; DB.put('patients', q); }
        else {
          let cv = {}; try { cv = JSON.parse(c && f(c, 'txt').stringValue || '{}'); } catch {} const x = o.dados || { nome: cv.nome || 'Paciente sem cadastro' }, dia = Tranca.dia(d.em); nome = x.nome;
          DB.put('leads', { id: 'fq' + d.id, nome: x.nome, celular: x.celular || '', instagram: x.instagram || '', origem: x.origem || '', interesse: x.interesse || '', etapa: 'novo', criadoEm: dia, proxData: dia, proxAcao: 'Responder', historico: [{ etapa: 'novo', em: dia }], obs: o.dados ? '' : 'Respondeu o link da ficha, mas o cadastro já não existe no app.', ficha: { id: d.id, em: d.em, nascimento: x.nascimento || '', cpf: x.cpf || '', responsavel: x.responsavel || '', quando: x.quando || '', ...(o.anam ? { anam: o.anam } : {}) } });
        }
        n++; nomes.push(nome); await Cloud.gravado(); try { localStorage.setItem('cs_fichas', JSON.stringify([...this.feitas(), d.id].slice(-300))); } catch {} this._prox = 0; continue;
      }
      // já entrou: sai da caixa de entrada quando o registro não tem mais nada para enviar. Sem conteúdo aproveitável, sai também
      const fila = k && (Cloud._falhas.has(k) || await DB.req(DB.db.transaction('outbox').objectStore('outbox').get(k))); if (fila) { this._prox = 0; continue; }
      await this.grava([...(c && !novo ? [{ delete: this.doc('convites', d.conv) }] : []), { delete: this.doc('respostas', d.id) }]); if (docs.length === 10) this._prox = 0;
    }
    if (n) { afterRemoteChange(false); UI.toast(n === 1 ? `${nomes[0]} respondeu a ficha` : `${n} fichas novas chegaram`); Cloud.soon(1500); } return n;
  },

  /* ---------- quem ainda não é paciente ---------- */
  novas: () => DB.all('leads').filter(l => l.ficha && l.etapa === 'novo' && !(l.pacienteId && pac(l.pacienteId))).sort((a, b) => b.ficha.em.localeCompare(a.ficha.em)),
  // o que veio na ficha completa o cadastro; o que já estava preenchido não muda
  async levar(l, p) {
    const f = l.ficha; if (!f) return; const q = clone(pac(p.id)); [['nascimento', f.nascimento], ['cpf', f.cpf], ['responsavel', f.responsavel], ['celular', l.celular], ['instagram', l.instagram]].forEach(([k, v]) => { if (v && !q[k]) q[k] = v; });
    if (f.anam) await this.poe(q, f.anam, f.id, f.em); DB.put('patients', q); const { anam, ...resto } = f; DB.put('leads', { ...clone(DB.get('leads', l.id)), ficha: resto });
  },
  verLead(id) {
    if (!Perfil.pode('prontuario')) return Perfil.barra(); const l = DB.get('leads', id), f = l?.ficha; if (!f?.anam) return; const a = { r: f.anam.r, meds: f.anam.meds, assinatura: f.anam.sig, assinadoEm: f.anam.sig ? f.em : '', assinanteNome: f.responsavel || l.nome };
    UI.modal({ title: `Ficha de saúde de ${esc(l.nome)}`, size: 'lg', body: `<p class="muted" style="margin-top:0">Respondida pelo link em ${Pront.fmtHora(f.em)}. Ao virar paciente, ela vai para a anamnese.</p>${Anam.corpo({ nome: l.nome, nascimento: f.nascimento }, a)}`, actions: [{ label: 'Fechar', cls: 'primary' }] });
  },
};
