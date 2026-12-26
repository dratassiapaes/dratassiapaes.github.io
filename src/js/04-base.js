const Pages = {};
const App = {};
const state = { agDate: todayISO(), agView: null, odoTool: 'carie', odoDec: false, finMes: todayISO().slice(0, 7), finFiltro: 'todos', pacFiltro: 'todos', pacBusca: '', crmTab: 'confirmar', estFiltro: 'todos', orcFiltro: 'todos', relDe: todayISO().slice(0, 8) + '01', relAte: todayISO() };

/* ---------- helpers comuns ---------- */
const avatarHTML = (p, cls = '') => `<div class="avatar ${cls}">${p && p.foto ? `<img src="${esc(p.foto)}" alt="">` : esc(initials(p ? p.nome : '?'))}</div>`;
const statusPill = s => `<span class="pill ${{ Agendado: 'info', Confirmado: 'ac', 'Em atendimento': 'warn', Atendido: 'ok', Faltou: 'err', Cancelado: '' }[s] || ''}">${esc(s)}</span>`;
const procNames = ids => (ids || []).map(id => (proc(id) || {}).nome).filter(Boolean).join(', ');
const empty = (msg, ic = 'sparkles') => `<div class="empty">${icon(ic, 40, 1.4)}<div>${msg}</div></div>`;
const saldoDevedor = pid => sum(DB.all('transactions').filter(x => x.pacienteId === pid && x.tipo === 'receita' && !x.pagoEm), 'valor');
const ultimaVisita = pid => DB.all('appointments').filter(a => a.pacienteId === pid && a.status === 'Atendido').map(a => a.data).sort().pop() || '';
const msgVars = (p, extra = {}) => ({ nome: (p?.nome || '').split(' ')[0], nome_completo: p?.nome || '', clinica: S().clinica.nome, profissional: [S().clinica.titulo, S().clinica.profissional].join(' ').trim(), telefone: S().clinica.telefone, ...extra });
/* patients.alertaAntes = { [pergunta da anamnese]: { d, em, de: 'anterior' | 'uniao' } }: "sim" de outra anamnese que a atual nega ou não responde.
   Continua valendo como alerta até a dentista conferir: "não vale mais" apaga a chave; "continua valendo" grava `ok`. Quem precisa saber o risco lê anamRisco(p), nunca p.anamnese.r direto. */
function anamRisco(p) {
  const r = { ...(p?.anamnese?.r || {}) }, soma = (k, d, conferir) => {
    const at = r[k]?.v === 'S' ? String(r[k].d || '').trim() : '', an = String(d || '').trim();
    r[k] = { v: 'S', d: !an || norm(at).includes(norm(an)) ? at || an : [at, an].filter(Boolean).join('; '), conferir: !!(conferir || r[k]?.conferir) };
  };
  Object.entries(p?.alertaAntes || {}).forEach(([k, x]) => { if (x) soma(k, x.d, !x.ok); });
  // o que o paciente marcou "sim" e não terminou de responder também vale, a conferir (só o rascunho dele, nunca o da equipe)
  const rp = p && Anam.rascPac(p); [rp, rp?.ant].forEach(a => Object.keys(a?.r || {}).forEach(k => {
    if (a.r[k]?.v !== 'S' || Anam.SEM_RISCO.includes(k) || Anam.pergunta(k)?.[2] !== 'yn') return; const d = Anam.itens(k, a).join('; ');
    if (r[k]?.v !== 'S' || d && !norm(r[k].d || '').includes(norm(d))) soma(k, d, true);
  }));
  return r;
}
function alergiaAlerta(p) {
  const r = anamRisco(p); const a = [];
  if (r.alergia?.v === 'S') a.push(`<b>Alergia:</b> ${esc(r.alergia.d || 'sim (ver anamnese)')}`);
  if (r.neuromuscular?.v === 'S') a.push(`<b>Doença neuromuscular:</b> ${esc(r.neuromuscular.d || 'sim (ver anamnese)')}`);
  pacSangra(p).forEach(x => a.push(`<b>${x.rot}:</b> ${esc(x.det.replace(' · conferir', ''))}`));
  if (r.gestante?.v === 'S') a.push('<b>Gestante / amamentando</b>');
  if (r.coagulacao?.v === 'S') a.push(`<b>Coagulação:</b> ${esc(r.coagulacao.d || 'atenção')}`);
  if (r.cardio?.v === 'S') a.push(`<b>Cardiopatia:</b> ${esc(r.cardio.d || 'atenção')}`);
  if (r.diabetes?.v === 'S') a.push('<b>Diabetes</b>');
  if (r.hipertensao?.v === 'S') a.push('<b>Hipertensão</b>');
  if (r.anestesia?.v === 'S') a.push(`<b>Reação à anestesia:</b> ${esc(r.anestesia.d || '')}`);
  if (r.osteoporose?.v === 'S') a.push(`<b>Remédio para osteoporose/ossos:</b> ${esc(r.osteoporose.d || 'sim (ver anamnese)')}`);
  if (r.cancer?.v === 'S') a.push(`<b>Quimioterapia/radioterapia:</b> ${esc(r.cancer.d || 'sim (ver anamnese)')}`);
  // o resto do que a ficha mostra como alerta, sem detalhe: esta faixa aparece em telas que outras pessoas podem ver
  const mais = PAC_RISCO.filter(([k]) => ['convulsao', 'respiratorio', 'renal', 'infecto', 'autoimune', 'isotretinoina', 'queloide', 'herpes'].includes(k) && r[k]?.v === 'S').map(x => x[1]); if (mais.length) a.push(`<b>Na ficha:</b> ${mais.join(', ')}`);
  const conf = Object.values(r).some(x => x?.conferir) ? '<br><small>Parte ainda não foi conferida com o paciente.</small>' : '';
  return a.length ? `<div class="alert err">${icon('alert')}<div>${a.join(' · ')}${conf}</div></div>` : '';
}
/* Exemplos extras: cada módulo acrescenta os seus; loadDemo() executa todos. */
const DEMO_EXTRA = [];
