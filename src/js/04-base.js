const Pages = {};
const App = {};
const state = { agDate: todayISO(), agView: null, odoTool: 'carie', odoDec: false, finMes: todayISO().slice(0, 7), finFiltro: 'todos', pacFiltro: 'todos', pacBusca: '', crmTab: 'confirmar', estFiltro: 'todos', orcFiltro: 'todos', relDe: todayISO().slice(0, 8) + '01', relAte: todayISO() };

/* ---------- helpers comuns ---------- */
const avatarHTML = (p, cls = '') => `<div class="avatar ${cls}">${p && p.foto ? `<img src="${p.foto}">` : esc(initials(p ? p.nome : '?'))}</div>`;
const statusPill = s => `<span class="pill ${{ Agendado: 'info', Confirmado: 'ac', 'Em atendimento': 'warn', Atendido: 'ok', Faltou: 'err', Cancelado: '' }[s] || ''}">${esc(s)}</span>`;
const procNames = ids => (ids || []).map(id => (proc(id) || {}).nome).filter(Boolean).join(', ');
const empty = (msg, ic = 'sparkles') => `<div class="empty">${icon(ic, 40, 1.4)}<div>${msg}</div></div>`;
const saldoDevedor = pid => sum(DB.all('transactions').filter(x => x.pacienteId === pid && x.tipo === 'receita' && !x.pagoEm), 'valor');
const ultimaVisita = pid => DB.all('appointments').filter(a => a.pacienteId === pid && a.status === 'Atendido').map(a => a.data).sort().pop() || '';
const msgVars = (p, extra = {}) => ({ nome: (p?.nome || '').split(' ')[0], nome_completo: p?.nome || '', clinica: S().clinica.nome, profissional: [S().clinica.titulo, S().clinica.profissional].join(' ').trim(), telefone: S().clinica.telefone, ...extra });
function alergiaAlerta(p) {
  const r = p?.anamnese?.r || {}; const a = [];
  if (r.alergia?.v === 'S') a.push(`<b>Alergia:</b> ${esc(r.alergia.d || 'sim (ver anamnese)')}`);
  if (r.gestante?.v === 'S') a.push('<b>Gestante / amamentando</b>');
  if (r.coagulacao?.v === 'S') a.push(`<b>Coagulação:</b> ${esc(r.coagulacao.d || 'atenção')}`);
  if (r.cardio?.v === 'S') a.push(`<b>Cardiopatia:</b> ${esc(r.cardio.d || 'atenção')}`);
  if (r.diabetes?.v === 'S') a.push('<b>Diabetes</b>');
  if (r.hipertensao?.v === 'S') a.push('<b>Hipertensão</b>');
  if (r.anestesia?.v === 'S') a.push(`<b>Reação à anestesia:</b> ${esc(r.anestesia.d || '')}`);
  if (r.osteoporose?.v === 'S') a.push(`<b>Remédio para osteoporose/ossos:</b> ${esc(r.osteoporose.d || 'sim (ver anamnese)')}`);
  if (r.cancer?.v === 'S') a.push(`<b>Quimioterapia/radioterapia:</b> ${esc(r.cancer.d || 'sim (ver anamnese)')}`);
  return a.length ? `<div class="alert err">${icon('alert')}<div>${a.join(' · ')}</div></div>` : '';
}
/* Exemplos extras: cada módulo acrescenta os seus; loadDemo() executa todos. */
const DEMO_EXTRA = [];
