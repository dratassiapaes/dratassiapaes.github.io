/* ======================= FALA: entende português dentro do aparelho =======================
   Usado pelo assistente (43-assistente.js). Só regras escritas aqui: não usa internet nem serviço de fora.
   Tudo trabalha com o texto já "preparado" por Fala.prep: minúsculo, sem acento e com números em algarismos. */
const Fala = {
  UN: { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19 },
  DZ: { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 },
  CT: { cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400, quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700, oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900 },
  // "mil e quatrocentos" vira 1400; "um" e "uma" sozinhos ficam como estão, porque quase sempre são artigo
  numeros(t) {
    t = t.replace(/\b(um|dois|tres|quatro|cinco|seis|sete|oito|nove) e (?=(?:cem|cento|duzentos|trezentos|quatrocentos|quinhentos|seiscentos|setecentos|oitocentos|novecentos)\b)/g, '$1 mil e '); // "um e quinhentos" é 1.500
    const w = t.split(' '), out = [], val = x => this.CT[x] || this.DZ[x] || this.UN[x] || 0;
    for (let i = 0; i < w.length;) {
      let k = i, tot = 0, cur = 0, lim = 1000, mil = false, viu = false; const pos = x => { const v = val(x); return v && v < lim ? v : mil && /^\d{1,3}$/.test(x || '') && +x < lim ? +x : 0; };
      if (/^\d{1,3}(,\d{1,2})?$/.test(w[k]) && w[k + 1] === 'mil') { cur = parseFloat(w[k].replace(',', '.')); lim = 1; viu = true; k++; }
      for (;;) {
        const j = viu && w[k] === 'e' ? k + 1 : k, x = w[j];
        if (x === 'mil' && !mil && j === k) { tot = Math.round((cur || 1) * 1000); cur = 0; lim = 1000; mil = viu = true; k = j + 1; continue; }
        const v = pos(x); if (!v || (viu && j === k && !(mil && !cur))) break;
        cur += v; lim = v >= 100 ? 100 : v >= 20 ? 10 : 1; viu = true; k = j + 1;
      }
      if (viu && !(k === i + 1 && /^uma?$/.test(w[i]))) { out.push(String(tot + cur)); i = k; } else out.push(w[i++]);
    }
    return out.join(' ');
  },
  prep(txt) {
    let t = norm(txt).replace(/[“”"'`´?!;:]+(?=\s|$)|[“”"`´?!;]/g, ' ').replace(/r\$\s*/g, ' r$ ').replace(/([^\d]),|,([^\d]|$)/g, '$1 , $2').replace(/\.(?=\s|$)/g, ' ').replace(/(\d)\s*(%|por\s*cento\b)/g, '$1%').replace(/[ºª°]/g, '').replace(/\s+/g, ' ').trim();
    return this.numeros(t).replace(/(\d) por cento\b/g, '$1%').replace(/\s+/g, ' ').trim();
  },
  // o mesmo som escrito de outro jeito: Thaís e Taís, Michelle e Michele, Walter e Valter
  som: s => s.replace(/ph/g, 'f').replace(/th/g, 't').replace(/y/g, 'i').replace(/w/g, 'v').replace(/ck|k|qu(?=[ei])|q/g, 'c').replace(/ch|sh/g, 'x').replace(/h/g, '').replace(/z/g, 's').replace(/ç/g, 'c').replace(/(.)\1+/g, '$1').replace(/n$/, 'm'),
  lev(a, b, max = 2) {
    if (Math.abs(a.length - b.length) > max) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length];
  },
  perto(a, b) { const n = Math.min(a.length, b.length); return n >= 5 && a[0] === b[0] && this.lev(a, b) <= (n >= 9 ? 2 : 1); },
  toks: t => String(t).split(/[^a-z0-9]+/).filter(Boolean),
  tira: (n, r) => n.replace(r, ' ').replace(/\s+/g, ' ').trim(),

  /* ---------- palavras que nunca são nome de gente nem de procedimento ---------- */
  VOC: new Set(('a o as os e ou de do da dos das em no na nos nas um uma uns umas ao aos pra pro pras pros para por pelo pela com sem que se me te lhe eu voce ela ele elas eles dela dele meu minha meus minhas seu sua isso isto esse essa este esta aquele aquela la ai aqui daqui dentro ate desde entre sobre mais menos muito ja nao sim agora favor quero queria preciso pode poderia consegue gostaria vou vai vamos ' +
    'hoje amanha ontem anteontem depois dia dias semana semanas mes meses ano anos manha tarde noite hora horas h hs min minuto minutos segunda terca quarta quinta sexta sabado domingo feira proximo proxima passado passada vem janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro meio meia inteiro toda todo todos todas ' +
    'muda mude mudar altera altere alterar troca troque trocar coloca coloque colocar bota bote botar poe ponha por deixa deixe deixar atualiza atualize atualizar passa passe passar passou ajusta ajuste ajustar corrige corrija corrigir aumenta aumente aumentar sobe suba subir reajusta reajuste reajustar diminui diminua diminuir abaixa abaixe abaixar baixa baixe baixar reduz reduza reduzir desconto define defina ' +
    'marca marque marcar agenda agende agendar encaixa encaixe encaixar remarca remarque remarcar desmarca desmarque desmarcar cancela cancele cancelar confirma confirme confirmar chegou chegada faltou falta veio atendeu atendido atendida atender atendimento atendimentos finaliza finalizar comeca comecar inicia iniciar adia adiar antecipa antecipar bloqueia bloqueie bloquear libera livre livres vago vaga vagas horario horarios consulta consultas compromisso ' +
    'abre abra abrir mostra mostre mostrar ver veja ve vejo olha lista liste listar busca busque buscar procura procurar acha encontra qual quais quanto quantos quantas quanta quem quando onde como tem tenho temos ha existe esta ta to tao estou cobrando estao foi fica ficou fique ficam fala fale diz diga conta contas custa custam custo vale cobra cobro ' +
    'preco precos valor valores tabela procedimento procedimentos servico servicos tratamento paciente pacientes cliente clientes ficha fichas cadastro cadastra cadastre cadastrar cadastrada cadastrado telefone celular numero whatsapp whats zap mensagem mensagens manda mande mandar envia envie enviar lembrete lembra lembre lembrar tarefa tarefas anota anote anotar ' +
    'reais real r pix dinheiro cartao credito debito boleto transferencia pagou pago paga pague pagar paguei pagamento recebi receber recebeu recebimento recebido lanca lance lancar despesa despesas gasto gastei gastos deve devem devendo divida saldo aberto vencimento vence vencida vencido vencidas estoque produto produtos material materiais acabando entrada saida chegaram comprei usei ' +
    'nova novo novas novos cria crie criar adiciona adicione adicionar inclui inclua incluir faz faca fazer feito feita exclui exclua excluir apaga apague apagar remove remover retira retirar tira tire tirar soma some somar desativa desative desativar ativa ative ativar arquiva arquivar espera fecha feche fechar veio vieram faltaram cancelou recibo atestado receita documento graca gratis zera zere zerar orcamento orcamentos nascimento nascida nascido nasceu idade aniversario ultima ultimo vez visita alergia alergica alergico assistente doutora dra oi ola bom boa obrigada obrigado sr sra senhor senhora dona seu').split(' ')),
  LIG: new Set('de da do dos das e'.split(' ')),

  /* ---------- datas, horas, valores ---------- */
  data(n, { passado = false } = {}) {
    const t = todayISO(), ok = (r, d) => ({ data: d, n: this.tira(n, r) }), mk = (y, m, d) => { const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return iso(parseISO(s)) === s ? s : null; }; let m, r;
    if (m = n.match(r = /\bdepois de amanha\b/)) return ok(r, addDays(t, 2));
    if (m = n.match(r = /\b(?:de |para |pra )?amanha\b/)) return ok(r, addDays(t, 1));
    if (m = n.match(r = /\b(?:de |para |pra )?hoje\b/)) return ok(r, t);
    if (m = n.match(r = /\banteontem\b/)) return ok(r, addDays(t, -2));
    if (m = n.match(r = /\b(?:de )?ontem\b/)) return ok(r, addDays(t, -1));
    const ano = (dd, mm, y) => { if (y) return mk(+y < 100 ? 2000 + +y : +y, mm, dd); let d = mk(+t.slice(0, 4), mm, dd); if (d && !passado && d < t && diffDays(d, t) > 30) d = mk(+t.slice(0, 4) + 1, mm, dd); if (d && passado && d > t) d = mk(+t.slice(0, 4) - 1, mm, dd); return d; };
    if (m = n.match(r = /\b(?:no |para |pra )?(?:o )?(?:dia )?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\b/)) return ok(r, ano(+m[1], +m[2], m[3]) || 'ruim');
    const MS = MESES.map(norm); if (m = n.match(r = new RegExp(`\\b(?:no |para |pra )?(?:dia )?(\\d{1,2}|primeiro) de (${MS.join('|')})(?: de (\\d{4}))?\\b`))) return ok(r, ano(m[1] === 'primeiro' ? 1 : +m[1], MS.indexOf(m[2]) + 1, m[3]) || 'ruim');
    if (m = n.match(r = /\b(?:no |para o |pra o |pro |para |pra |do )?dia (\d{1,2}|primeiro)\b/)) { const dd = m[1] === 'primeiro' ? 1 : +m[1]; for (let i = 0; i < 3; i++) { const b = addMonths(t.slice(0, 8) + '01', passado ? -i : i), d = mk(+b.slice(0, 4), +b.slice(5, 7), dd); if (d && (passado ? d <= t : d >= t)) return ok(r, d); } return ok(r, 'ruim'); }
    if (m = n.match(r = /\b(?:daqui a|daqui|dentro de|em) (\d{1,3}|uma?) (dias?|semanas?|mes(?:es)?)\b/)) { const q = /^\d/.test(m[1]) ? +m[1] : 1; return ok(r, m[2][0] === 'd' ? addDays(t, q) : m[2][0] === 's' ? addDays(t, q * 7) : addMonths(t, q)); }
    if (m = n.match(r = /\b(?:(?:na|no|para a|pra a|para o|para|pra|da|do|de|nessa|nesta|nesse|neste|essa|esta|proxima|proximo|toda) )*(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:[- ]feira)?( (?:que vem|da semana que vem|da proxima semana|da outra semana|passada?))?\b/)) {
      const dw = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].indexOf(m[1]), h = new Date().getDay(); if (passado || /passad/.test(m[2] || '')) return ok(r, addDays(t, -((h - dw + 7) % 7 || 7)));
      if (/semana/.test(m[2] || '')) return ok(r, addDays(t, 7 - (h + 6) % 7 + (dw + 6) % 7)); return ok(r, addDays(t, (dw - h + 7) % 7 || 7));
    }
    return { data: '', n };
  },
  hora(n) {
    let m, r; const pr = '(?:\\b(?:a partir das?|para as|pra as|pras|para|pra|as|das|da|pelas|ate as|ate|a) )?', per = '(?: (?:da|de|na) (manha|tarde|noite))?', ok = (h, mi, p) => {
      h = +h; mi = +mi || 0; if (h > 23 || mi > 59) return null; if (/tarde|noite/.test(p || '') && h < 12) h += 12; else if (!p && h < 12) { const a = S().agenda, x = h * 60 + mi; if (h && (h < 7 || (x < hm2min(a.inicio) && x + 720 < hm2min(a.fim)))) h += 12; } return { hora: min2hm(h * 60 + mi), n: this.tira(n, r) };
    };
    if (m = n.match(r = new RegExp(pr + '\\b(?:ao )?meio[- ]dia( e meia)?\\b'))) return { hora: m[1] ? '12:30' : '12:00', n: this.tira(n, r) };
    if (m = n.match(r = new RegExp(pr + '\\b(\\d{1,2})(?::|h| horas? e )(\\d{2})(?: ?(?:h|min|minutos))?\\b' + per))) return ok(m[1], m[2], m[3]) || { hora: '', n };
    if (m = n.match(r = new RegExp(pr + '\\b(\\d{1,2}) ?(?:hs|horas|hora|h)\\b( e meia)?' + per))) return ok(m[1], m[2] ? 30 : 0, m[3]) || { hora: '', n };
    if (m = n.match(r = new RegExp('\\b(?:a partir das?|para as|pra as|pras|as|das|da|pelas|ate as|a) (\\d{1,2}|uma)(?: e (meia|\\d{2}))?' + per + '(?=$| )(?! ?(?:%|reais|dias?|min|semanas?|/|,\\d))'))) { if (m[1] === 'uma' && !(m[3] || /\bas uma\b|\ba uma$/.test(m[0]))) return { hora: '', n }; return ok(m[1] === 'uma' ? 1 : m[1], m[2] === 'meia' ? 30 : m[2], m[3]) || { hora: '', n }; }
    if (m = n.match(r = /\b(\d{1,2})(?: e (meia|\d{2}))? (?:da|de|na) (manha|tarde|noite)\b/)) return ok(m[1], m[2] === 'meia' ? 30 : m[2], m[3]) || { hora: '', n };
    return { hora: '', n };
  },
  periodo(n) { const m = n.match(/\b(?:(?:de|da|na|pela|a|no periodo da) )?(manha|tarde|noite)\b/); return m ? { per: m[1], n: this.tira(n, m[0]) } : { per: '', n }; },
  duracao(n) { let m, r; if (m = n.match(r = /\b(?:(?:de|por|com|em|para|pra|dura|duracao) )*(\d{1,3}) ?(?:min|minutos?)\b/)) return { min: +m[1], n: this.tira(n, r) }; if (m = n.match(r = /\b(?:(?:de|por|com|dura|duracao) )+(\d|uma?) horas?( e meia)?\b/)) return { min: (/\d/.test(m[1]) ? +m[1] : 1) * 60 + (m[2] ? 30 : 0), n: this.tira(n, r) }; return { min: 0, n }; },
  fone(n) { const m = n.match(/(?:\+?55 ?)?\(?\b\d{2}\)? ?9? ?\d{4}[- ]?\d{4}\b|\b9\d{4}[- ]?\d{4}\b/); return m ? { fone: digits(m[0]).replace(/^55(?=\d{10,11}$)/, ''), n: this.tira(n, m[0]) } : { fone: '', n }; },
  pct(n) { const m = n.match(/(\d{1,3}(?:[.,]\d{1,2})?)%/); return m ? { pct: parseFloat(m[1].replace(',', '.')), n: this.tira(n, new RegExp('\\b(?:em |de |para |pra )?' + m[0].replace('.', '\\.'))) } : { pct: null, n }; },
  RV: /(?:\br\$ ?)?\b(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\b(?! ?(?:%|x\b|vezes\b|min|dias?\b))(?: (?:reais|real|contos?|pilas?)\b)?(?: e (\d{1,2}) centavos\b)?/,
  // todos os valores em dinheiro, na ordem em que aparecem
  valores(n) { const out = [], r = new RegExp(this.RV.source, 'g'); let m; while (m = r.exec(n)) { const v = dinheiro(m[1]); if (!Number.isNaN(v) && v !== '') out.push({ v: +(v + (+m[2] || 0) / 100).toFixed(2), i: m.index, f: m.index + m[0].length }); } return out; },
  // de quando a quando: hoje, ontem, esta semana, mês passado, março, este ano
  intervalo(n) {
    const t = todayISO(), sem = d => addDays(d, -((parseISO(d).getDay() + 6) % 7)), mes = (b, rot) => ({ de: b, ate: addDays(addMonths(b, 1), -1), rot }), i0 = t.slice(0, 8) + '01';
    if (/\bhoje\b/.test(n)) return { de: t, ate: t, rot: 'hoje' }; if (/\bontem\b/.test(n)) return { de: addDays(t, -1), ate: addDays(t, -1), rot: 'ontem' };
    if (/\bsemana passada\b/.test(n)) { const a = addDays(sem(t), -7); return { de: a, ate: addDays(a, 6), rot: 'na semana passada' }; } if (/\bsemana\b/.test(n)) return { de: sem(t), ate: t, rot: 'nesta semana, até hoje' };
    if (/\bmes passado\b/.test(n)) return mes(addMonths(i0, -1), 'em ' + finMesNome(addMonths(i0, -1)).toLowerCase()); const k = MESES.map(norm).findIndex(m => new RegExp(`\\b${m}\\b`).test(n));
    if (k >= 0) { const y = n.match(/\b(20\d{2})\b/)?.[1] || (k + 1 > +t.slice(5, 7) ? +t.slice(0, 4) - 1 : t.slice(0, 4)), b = `${y}-${String(k + 1).padStart(2, '0')}-01`; return mes(b, 'em ' + finMesNome(b).toLowerCase()); }
    if (/\bano passado\b/.test(n)) { const y = +t.slice(0, 4) - 1; return { de: y + '-01-01', ate: y + '-12-31', rot: 'em ' + y }; } if (/\b(ano|anual)\b/.test(n)) return { de: t.slice(0, 5) + '01-01', ate: t, rot: 'neste ano, até hoje' };
    return { de: i0, ate: t, rot: 'neste mês, até hoje' };
  },

  /* ---------- pessoas ---------- */
  // certo: nome igual (ou com o mesmo som). extra: sobrenome dito que não bate com ninguém ("Maria Silva" quando só há "Maria Souza")
  pessoa(n, { arquivados = false } = {}) {
    const tk = this.toks(n), sm = tk.map(this.som), livre = i => !this.VOC.has(tk[i]) && !/^\d/.test(tk[i]), ps = DB.all('patients').filter(p => arquivados || p.ativo !== false), out = [];
    for (const p of ps) {
      const nt = this.toks(norm(p.nome)).filter(x => x.length > 1 && !this.LIG.has(x)), ap = this.toks(norm(p.apelido || '')).filter(x => x.length > 1 && !this.LIG.has(x)); if (!nt.length) continue;
      const acha = x => tk.findIndex((y, i) => livre(i) && y === x), achaSom = x => { const s = this.som(x); return s.length < 3 ? -1 : sm.findIndex((y, i) => livre(i) && y === s); }, um = x => { const a = acha(x); return a >= 0 ? a : achaSom(x); };
      const i0 = um(nt[0]), ia = ap.length ? um(ap[0]) : -1, resto = new Set(nt.slice(1)), nr = [...resto].filter(x => um(x) >= 0).length; let pt = (i0 >= 0 ? 10 : ia >= 0 ? 9 : 0) + nr * 3, ini = i0 >= 0 ? i0 : ia; if (!pt) continue;
      if (ini < 0) ini = um([...resto].find(x => um(x) >= 0)); out.push({ p, pt, ini, nt: [...nt, ...ap], pre: i0 >= 0 || ia >= 0 });
    }
    let certo = true;
    if (!out.length) { certo = false; for (const p of ps) { const nt = this.toks(norm(p.nome)).filter(x => x.length > 1 && !this.LIG.has(x)); const i = tk.findIndex((y, i) => livre(i) && nt[0] && this.perto(nt[0], y)); if (i >= 0) out.push({ p, pt: 8 + nt.slice(1).filter(x => tk.includes(x)).length * 3, ini: i, nt, pre: true }); } }
    const mx = Math.max(0, ...out.map(x => x.pt)), l = out.filter(x => x.pt === mx); let extra = '';
    if (l.length && l[0].pre) { const x = l[0], s = new Set(l.flatMap(y => y.nt).map(this.som)), fora = []; for (let i = x.ini + 1; i < tk.length; i++) { if (this.LIG.has(tk[i]) && tk[i] !== 'e') continue; if (!livre(i) || this.ehProc(tk[i])) break; if (!s.has(sm[i])) fora.push(tk[i]); } extra = fora.join(' '); }
    return { l: l.map(x => x.p), certo: certo && !extra, extra, tks: new Set(l.flatMap(x => x.nt).flatMap(x => [x, ...tk.filter((y, i) => sm[i] === this.som(x) || (!certo && this.perto(x, y)))])) };
  },

  /* ---------- procedimentos e produtos ---------- */
  _t: (nome, alias = '') => ({ nome: Fala.toks(norm(nome)), alias: Fala.toks(norm(alias)) }),
  bate(d, t) { const s = x => x.length > 3 ? x.replace(/(oes|aes)$/, 'ao').replace(/s$/, '') : x; return d.some(x => x === t || s(x) === s(t) || (t.length >= 4 && x.startsWith(s(t))) || (x.length >= 5 && s(t).startsWith(s(x)))); },
  APEL: [[/toxina|botulin/, 'botox botoques toxina'], [/masseter/, 'mandibula apertamento'], [/hialuronic/, 'acido'], [/labial|labio/, 'labio boca'], [/siso/, 'ciso juizo'], [/implante/, 'pino'], [/protese total/, 'dentadura chapa'], [/clareamento/, 'clarear branqueamento'], [/miorrelaxante/, 'plaquinha'], [/urgencia/, 'emergencia'], [/bioestimulador/, 'sculptra radiesse colageno'], [/papada/, 'papada'], [/restaura/, 'obturacao carie'], [/canal/, 'endodontia'], [/lente/, 'lentes porcelana']],
  aliasP: p => [...AgProc.APELIDOS, ...Fala.APEL].filter(([re]) => re.test(norm(p.nome))).map(x => x[1]).join(' '),
  ehProc(t) { return t.length > 3 && !this.VOC.has(t) && DB.all('procedures').some(p => { const d = this._t(p.nome, this.aliasP(p)); return this.bate(d.nome, t) || this.bate(d.alias, t); }); },
  // procura pelo nome; todas as palavras precisam bater. certo = false: achou só parecido, e quem pediu precisa confirmar
  acha(l, n, alias = () => '', extra = new Set()) {
    const ts = this.toks(n).filter(t => !extra.has(t) && !/^\d+$/.test(t) && (!this.VOC.has(t) || t === 'consulta')), docs = l.map(x => ({ x, d: this._t(x.nome, alias(x)) })); if (!ts.length) return { l: [], certo: true, ts };
    const c1 = docs.filter(o => ts.every(t => this.bate(o.d.nome, t))); if (c1.length) { const ig = c1.filter(o => o.d.nome.filter(t => !this.LIG.has(t)).length === ts.length); return { l: (ig.length === 1 ? ig : c1).map(o => o.x), certo: true, ts }; }
    const c2 = docs.filter(o => ts.every(t => this.bate([...o.d.nome, ...o.d.alias], t))); if (c2.length) return { l: c2.map(o => o.x), certo: true, ts };
    const pt = o => ts.filter(t => this.bate([...o.d.nome, ...o.d.alias], t) || [...o.d.nome, ...o.d.alias].some(x => this.perto(x, t))).length, c3 = docs.map(o => ({ x: o.x, k: pt(o) })), mx = Math.max(...c3.map(o => o.k), 0);
    return { l: mx ? c3.filter(o => o.k === mx).map(o => o.x) : [], certo: false, todas: mx === ts.length, ts };
  },
  procs(n, extra, { todos = false } = {}) { const l = DB.all('procedures').filter(p => todos || p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); return this.acha(l, n, this.aliasP, extra); },
  prods(n, extra) { return this.acha(Est.ativos().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), n, () => '', extra); },
  // grupo inteiro: "todos", "tudo", "a odontologia". Devolve null quando não é grupo
  grupo(n) {
    const c = /\bodonto\w*/.test(n) ? ['Odontologia'] : /\bharmoniza\w+/.test(n) ? ['Harmonização Orofacial'] : /\bestetica corporal|\bcorpora(l|is)\b/.test(n) ? ['Estética Corporal'] : /\bestetica facial|\bfacia(l|is)\b/.test(n) ? ['Estética Facial'] : /\bestetic\w+/.test(n) ? ['Estética Facial', 'Estética Corporal'] : null;
    if (!c && !/\b(tudo|todos|todas|tabela|tabela inteira|geral)\b/.test(n)) return null; const resto = this.toks(n).filter(t => !this.VOC.has(t) && !/^\d/.test(t) && !/^(tudo|geral|odonto\w*|harmoniza\w+|orofacial|estetic\w+|facia\w+|corpora\w+|categoria|area|parte)$/.test(t));
    if (resto.length) return null; return { cats: c, rot: c ? c.join(' e ') : 'todos os procedimentos', l: DB.all('procedures').filter(p => p.ativo !== false && (!c || c.includes(p.categoria))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) };
  },
  // letra trocada, faltando ou sobrando em palavra do dia a dia ("agneda", "camcela"). Nome de paciente e de procedimento não muda
  COMANDOS: 'agenda agende agendar marca marcar cancela cancele cancelar desmarca desmarcar remarca remarcar bloqueia bloquear confirma confirmar cadastra cadastre cadastrar aumenta aumente aumentar diminui diminuir lembra mostra mostrar altera altere alterar coloca coloque colocar recebi gastei paguei quanto quantos'.split(' '),
  corrige(n, so) {
    const nomes = new Set(DB.all('patients').flatMap(p => this.toks(norm(p.nome)))), troca = (a, b) => { if (a.length !== b.length) return false; const d = [...a].map((c, i) => c === b[i] ? -1 : i).filter(i => i >= 0); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; };
    so = so || [...this.VOC].filter(w => w.length > 4); return n.split(' ').map(t => t.length < 5 || !/^[a-z]+$/.test(t) || this.VOC.has(t) || nomes.has(t) || this.ehProc(t) ? t : so.find(w => troca(w, t)) || so.find(w => w[0] === t[0] && this.lev(w, t, 1) <= 1) || t).join(' ');
  },
  // o texto como a pessoa escreveu (com acento e maiúscula), sem as palavras cujo formato preparado está em "fora"
  sobra(txt, fora) { return String(txt).replace(/r\$/gi, ' ').split(/\s+/).filter(w => { const t = norm(w).replace(/^[^a-z0-9]+|[^a-z0-9%]+$/g, ''); return t && !fora(t); }).join(' ').replace(/^[,.\s]+|[,.\s?!]+$/g, '').trim(); },
  maiuscula: s => s ? s[0].toUpperCase() + s.slice(1) : s,
  nomeProprio: s => s.split(/\s+/).filter(Boolean).map(w => /^(de|da|do|dos|das|e)$/i.test(w) ? w.toLowerCase() : /[A-ZÀ-Ú]/.test(w.slice(1)) && w !== w.toUpperCase() ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' '),
};
