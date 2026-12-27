/* ================= Utilidades ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = s => esc(JSON.stringify(String(s ?? '')));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const FMT_BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }), FMT_NUM = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }); // criar o formato a cada valor deixava listas grandes lentas
const brl = v => FMT_BRL.format(Number(v) || 0);
const numBR = v => FMT_NUM.format(Number(v) || 0);
const num = v => { if (typeof v === 'number') return v; let s = String(v ?? '').trim(); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return parseFloat(s) || 0; };
/* Dinheiro digitado à brasileira: "1.500" e "1500" são mil e quinhentos; "1.500,50", "1500,5" e "1500.50" também valem.
   Devolve '' para vazio e NaN para o que não é número. Use sempre isto (e não num) para ler campo de valor em R$. */
const dinheiro = v => {
  if (typeof v === 'number') return v;
  let t = String(v ?? '').replace(/R\$|\s/g, ''); if (!t) return '';
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(t)) return NaN;
  if (t.includes(',')) { if (!/^-?[\d.]*,\d*$/.test(t)) return NaN; t = t.replace(/\./g, '').replace(',', '.'); }
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  else if (!/^-?\d*\.?\d{0,2}$/.test(t)) return NaN;
  return Math.round(parseFloat(t) * 100) / 100;
};
// valor do jeito que aparece dentro do campo: 1.500,00
const dinTxt = v => { const n = dinheiro(v); return n === '' || Number.isNaN(n) ? '' : n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
/* Rascunho que sobrevive a recarregar ou fechar o app. Fica só neste aparelho e vence em 7 dias. */
const Rasc = {
  _k: (tipo, id) => `cs_rasc|${tipo}|${id || 'novo'}`,
  guardar(tipo, id, dados) { try { localStorage.setItem(this._k(tipo, id), JSON.stringify({ em: Date.now(), dados })); } catch (e) { console.warn('rascunho', e.name); } },
  ler(tipo, id) { try { const r = JSON.parse(localStorage.getItem(this._k(tipo, id))); if (r && Date.now() - r.em < 7 * 864e5) return r.dados; } catch {} this.apagar(tipo, id); return null; },
  apagar(tipo, id) { localStorage.removeItem(this._k(tipo, id)); },
  limpar() { Object.keys(localStorage).filter(k => k.startsWith('cs_rasc|')).forEach(k => localStorage.removeItem(k)); },
};
const sum = (arr, k) => arr.reduce((s, x) => s + (Number(k ? x[k] : x) || 0), 0);
const digits = s => String(s || '').replace(/\D/g, '');
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayISO = () => iso(new Date());
const parseISO = s => { if (typeof s === 'string' && s.length === 10 && s[4] === '-' && s[7] === '-') { const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8); if (y > 99 && m && d) return new Date(y, m - 1, d); } const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fmtDate = s => s ? String(s).slice(0, 10).split('-').reverse().join('/') : '';
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (s, n) => { const d = parseISO(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return iso(d); };
const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MES_C = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_C = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const dataExtenso = s => { const d = parseISO(s); return `${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`; };
const fmtDiaSemana = s => { const d = parseISO(s); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`; };
const fmtDT = s => s ? new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
const idade = nasc => { if (!nasc) return ''; const n = parseISO(nasc), h = new Date(); let a = h.getFullYear() - n.getFullYear(); const m = h.getMonth() - n.getMonth(); if (m < 0 || (m === 0 && h.getDate() < n.getDate())) a--; return a; };
const hm2min = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const min2hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const maskPhone = v => { const d = digits(v).slice(0, 11); if (d.length > 10) return d.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3'); if (d.length > 6) return d.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3'); if (d.length > 2) return d.replace(/^(\d{2})(\d{0,5})/, '($1) $2'); return d; };
const maskCPF = v => { const d = digits(v).slice(0, 11); return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); };
const maskCEP = v => digits(v).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
const initials = n => String(n || '?').trim().split(/\s+/).filter(Boolean).map((p, i, a) => (i === 0 || i === a.length - 1) ? p[0] : '').join('').toUpperCase().slice(0, 2);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const fillTpl = (tpl, vars) => String(tpl || '').replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] ?? '');
const setPath = (o, path, v) => { const ks = path.split('.'); let c = o; ks.slice(0, -1).forEach(k => { c[k] = c[k] || {}; c = c[k]; }); c[ks[ks.length - 1]] = v; };
const clone = o => JSON.parse(JSON.stringify(o));
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const cpfValido = c => { c = digits(c); if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false; let s = 0; for (let i = 0; i < 9; i++) s += +c[i] * (10 - i); let r = (s * 10) % 11 % 10; if (r !== +c[9]) return false; s = 0; for (let i = 0; i < 10; i++) s += +c[i] * (11 - i); r = (s * 10) % 11 % 10; return r === +c[10]; };

function waLink(tel, msg) { let d = digits(tel); if (!d) return null; if (d.length <= 11) d = '55' + d; return `https://wa.me/${d}?text=${encodeURIComponent(msg || '')}`; }
function openWA(tel, msg) { const l = waLink(tel, msg); if (!l) return UI.toast('Paciente sem celular cadastrado', 'err'); window.open(l, '_blank'); }

function readImage(file, max = 1600, q = 0.84) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height; const s = Math.min(1, max / Math.max(w, h)); w = Math.round(w * s); h = Math.round(h * s);
        const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = () => rej(new Error('Imagem inválida'));
      img.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function readPNG(file, max = 900) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); }; img.onerror = rej; img.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
}
function pickFiles(accept = 'image/*', multiple = false) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple; i.style.display = 'none'; document.body.appendChild(i); i.onchange = () => { res([...i.files]); i.remove(); }; i.click(); });
}
function downloadFile(name, content, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const file = new File([blob], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    navigator.share({ files: [file], title: name }).catch(() => {});
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
// texto que o Excel leria como fórmula (=, +, -, @) ganha um apóstrofo; número puro passa como está
const csvSeguro = v => { const s = String(v ?? ''); return typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d.,]+%?$/.test(s) ? "'" + s : s; };
function toCSV(rows) { return '﻿' + rows.map(r => r.map(v => { const s = csvSeguro(v); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\n'); }

/* ================= Ícones ================= */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2 .7 3.5 2.8 3.5 5.7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M9 10h6M9 14h6M9 18h3"/>',
  wallet: '<rect x="2.5" y="6" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M16.5 15h1.5M5.5 6l9-3 2 3"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  enviar: '<path d="M5 12h13M12 5l7 7-7 7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  som: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  mudo: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
  teclado: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
  ia: '<path fill="currentColor" stroke="none" d="M10 4.2c.5 0 .8.3.9.8.8 3.9 2.2 5.3 6.1 6.1.5.1.8.4.8.9s-.3.8-.8.9c-3.9.8-5.3 2.2-6.1 6.1-.1.5-.4.8-.9.8s-.8-.3-.9-.8C8.300 15.100 6.900 13.700 3 12.900c-.5-.1-.8-.4-.8-.9s.3-.8.8-.9c3.900-.8 5.300-2.200 6.100-6.100.1-.5.4-.8.9-.8z"/><path fill="currentColor" stroke="none" d="M18.700 2c.3 0 .5.2.6.5.3 1.300.9 1.900 2.200 2.200.3.1.5.3.5.6s-.2.5-.5.6c-1.300.3-1.900.9-2.200 2.200-.1.3-.3.5-.6.5s-.5-.2-.6-.5c-.3-1.300-.9-1.900-2.200-2.200-.3-.1-.5-.3-.5-.6s.2-.5.5-.6c1.300-.3 1.900-.9 2.200-2.200.1-.3.3-.5.6-.5z"/><circle cx="19" cy="19.300" r="1.500" fill="currentColor" stroke="none"/>',
  assist: '<path d="M4 5.5h16v11H11l-4.5 3.5V16.5H4z"/><path d="M12 8l.9 2.1L15 11l-2.1.9L12 14l-.9-2.1L9 11l2.1-.9z"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.3-9.2C1.4 7.4 3.6 4 7 4c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 15.4 12 20 12 20z"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7.5 16v-4M12 16V8M16.5 16v-6"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  phone: '<path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A17 17 0 0 1 3 5.5a2 2 0 0 1 2-2z"/>',
  wa: '<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3.5 2.8 6.5 6.5 6.5l1-1.6-2-1-1 .9a5 5 0 0 1-2.8-2.8l.9-1-1-2z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  camera: '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H8l1.5-2h5L16 6h2.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
  tooth: '<path d="M7 3c-2.5 0-4 2-4 4.5 0 3 1.5 4.5 2 7 .5 3 1 6.5 2.8 6.5 1.7 0 1.7-5 4.2-5s2.5 5 4.2 5c1.8 0 2.3-3.5 2.8-6.5.5-2.5 2-4 2-7C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>',
  file: '<path d="M6 2.5h8l5 5v14H6z"/><path d="M14 2.5v5h5M9 13h7M9 17h7"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', upload: '<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  gift: '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8C10 4 7 4 7 6s3 2 5 2c2 0 5 0 5-2s-3-2-5 2"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  face: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.5 15c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  pen: '<path d="M3 20c3-1 4-4 6-4s1 3 3 3 3-6 5-6 1 4 4 4"/><path d="m14 3 4 4-7 7H7v-4z"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L3 9M4 13a8 8 0 0 0 14.6 4.5L21 15"/><path d="M3 4v5h5M21 20v-5h-5"/>',
};
const icon = (n, s = 20, sw = 1.8) => `<svg class="ic" data-i="${n}" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;

/* ================= Banco de dados (IndexedDB) ================= */
const COLS = ['patients', 'appointments', 'procedures', 'budgets', 'transactions', 'products', 'stockMoves', 'records', 'documents', 'facemaps', 'photos', 'settings',
  'waitlist', 'tasks', 'plans', 'perio', 'packages', 'labs', 'sterilizations', 'leads', 'surveys', 'suppliers', 'cashClosings', 'logs'];
const LAZY = ['photos'];
const DB = {
  db: null, cache: {},
  open(versao = 5) {
    return new Promise((res, rej) => {
      const r = indexedDB.open('clinica-studio', versao || undefined);
      r.onupgradeneeded = () => {
        const db = r.result;
        COLS.forEach(c => { if (!db.objectStoreNames.contains(c)) { const s = db.createObjectStore(c, { keyPath: 'id' }); if (c === 'photos') s.createIndex('pacienteId', 'pacienteId'); } });
        // apoio da sincronização e da segurança (02-sync.js e 30-config.js)
        ['outbox', 'sombra', 'chegadas', 'conflitos', 'copias', 'atividades'].forEach(n => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: 'id' }); });
      };
      r.onsuccess = () => {
        this.db = r.result; res();
        this.db.onversionchange = () => { this.db.close(); location.reload(); }; // outra aba abriu uma versão mais nova
        this.db.onclose = () => { this.reabre(); }; // o iPad às vezes derruba o banco em segundo plano
      };
      // app antigo em cache com banco mais novo: abre na versão que existir
      r.onerror = () => r.error?.name === 'VersionError' && versao ? this.open(null).then(res, rej) : rej(r.error);
    });
  },
  // a ligação com o banco do aparelho caiu (comum no iPad ao voltar de outro app): abre outra, sem recarregar a tela
  caiu: e => /InvalidStateError|UnknownError/.test(e?.name || '') || /indexed ?database|indexeddb|database connection|connection is clos/i.test(e?.message || ''),
  reabre() { return this._reabre ||= this.open().then(() => true, () => false).finally(() => { this._reabre = null; }); },
  req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  done(tx) { return new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); },
  async loadAll() { for (const c of COLS) this.cache[c] = LAZY.includes(c) ? [] : await this.req(this.db.transaction(c).objectStore(c).getAll()); this.cache.products.forEach(p => Lote.inicia(p)); },
  all(c) { return this.cache[c]; },
  _ix: {},
  // índice código → posição; refeito sozinho quando a lista muda por fora (sincronização, exclusão)
  _pos(c, id) {
    const a = this.cache[c]; let x = this._ix[c];
    if (!x || x.a !== a || x.n > a.length || (x.n && x.m.get(a[x.n - 1].id) !== x.n - 1)) x = this._ix[c] = { a, n: 0, m: new Map() };
    for (; x.n < a.length; x.n++) x.m.set(a[x.n].id, x.n);
    const i = x.m.get(id); if (i === undefined || a[i].id === id) return i ?? -1;
    delete this._ix[c]; return a.findIndex(o => o.id === id);
  },
  get(c, id) { return this.cache[c][this._pos(c, id)]; },
  _cachePut(c, obj) { if (LAZY.includes(c)) return; const arr = this.cache[c]; const i = this._pos(c, obj.id); if (i >= 0) arr[i] = obj; else arr.push(obj); },
  put(c, obj) {
    if (!obj.id) obj.id = uid();
    obj.atualizadoEm = new Date().toISOString();
    if (c === 'products') Lote.antesDeGravar(obj, this.get(c, obj.id));
    this._cachePut(c, obj);
    Cloud.gravar(c, obj.id, obj); // grava o registro e a pendência de envio juntos
    return obj;
  },
  del(c, id) {
    if (!LAZY.includes(c)) this.cache[c] = this.cache[c].filter(x => x.id !== id);
    Cloud.gravar(c, id, null);
    Ativ.exclusao(c);
  },
  /* Fotos de um paciente. O Safari do iPad às vezes recusa ler por índice ou cursor ("Unable to open cursor"): aí procura uma a uma.
     Não usar openCursor nem openKeyCursor em lugar nenhum do app (test/ipad-leitura.js confere). */
  async photosOf(pid) {
    try { return await this.req(this.db.transaction('photos').objectStore('photos').index('pacienteId').getAll(pid)); } catch (e) { console.warn('fotos sem índice', e?.message); }
    const ids = [...await this.donosFotos()].filter(([, d]) => d === pid).map(([id]) => id), s = this.db.transaction('photos').objectStore('photos'); return (await Promise.all(ids.map(id => this.req(s.get(id))))).filter(f => f && f.pacienteId === pid);
  },
  // de quem é cada foto, sem carregar as imagens: usa o resumo da sincronização e só abre as fotos que ainda não têm resumo ou mudaram depois
  async donosFotos() {
    const tx = this.db.transaction(['photos', 'sombra', 'outbox']), r = IDBKeyRange.bound('photos|', 'photos|\uffff'), [ids, sb, fila] = await Promise.all([this.req(tx.objectStore('photos').getAllKeys()), this.req(tx.objectStore('sombra').getAll(r)), this.req(tx.objectStore('outbox').getAllKeys(r))]);
    const sei = new Map(sb.filter(x => x.data?.pacienteId).map(x => [x.id.slice(7), x.data.pacienteId])), muda = new Set(fila.map(k => k.slice(7))), out = new Map();
    for (const id of ids) { if (sei.has(id) && !muda.has(id)) out.set(id, sei.get(id)); else { const f = await this.req(this.db.transaction('photos').objectStore('photos').get(id)); if (f?.pacienteId) out.set(id, f.pacienteId); } } return out;
  },
  allPhotos() { return this.req(this.db.transaction('photos').objectStore('photos').getAll()); },
  async exportAll() { const out = { app: 'Clinica Studio', versao: 1, exportadoEm: new Date().toISOString(), dados: {} }; for (const c of COLS) out.dados[c] = await this.req(this.db.transaction(c).objectStore(c).getAll()); return out; },
  // troca todos os dados de uma vez: ou entra tudo, ou nada muda
  async importAll(data, { silent = false, manterFotos = false } = {}) {
    const cols = COLS.filter(c => !(manterFotos && c === 'photos')); const marca = !silent && Cloud.rastreia();
    const tx = this.db.transaction([...cols, 'outbox'], 'readwrite'), fila = tx.objectStore('outbox'), fim = this.done(tx);
    try {
      for (const c of cols) {
        const s = tx.objectStore(c), antes = marca ? await this.req(s.getAllKeys()) : [];
        antes.forEach(id => fila.put(Cloud.item(c, id, true)));
        s.clear(); (data[c] || []).forEach(o => { s.put(o); if (marca) fila.put(Cloud.item(c, o.id, false)); });
      }
    } catch (e) { fim.catch(() => {}); try { tx.abort(); } catch {} throw e; }
    await fim; await this.loadAll();
    if (marca) Cloud.soon(500);
  },
  async clearAll() { await this.importAll({}); },
};
const S = () => DB.get('settings', 'main');
const saveS = () => DB.put('settings', S());
const pac = id => DB.get('patients', id);
const pacNome = id => (pac(id) || {}).nome || '—';
// procedimento de fábrica que saiu porque a clínica já tinha o dela: quem apontava para ele encontra o da clínica, pelo nome
const proc = id => DB.get('procedures', id) || (String(id).startsWith('pf-') ? DB.all('procedures').find(p => procCod(p.nome) === id) || procDeFab(id) : undefined);

/* ================= UI ================= */
const UI = {
  toast(msg, type = 'ok') {
    // no máximo dois avisos; o que deu certo substitui o erro anterior, e aviso repetido não empilha
    const vs = $$('#toasts .toast'); vs.forEach(x => { if (x.textContent === msg || (type !== 'err' && x.classList.contains('err'))) x.remove(); }); $$('#toasts .toast').slice(0, -1).forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast ' + type; t.setAttribute('role', type === 'err' ? 'alert' : 'status'); t.textContent = msg; $('#toasts').appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, Math.max(type === 'err' ? 4000 : 2600, String(msg).length * 55));
  },
  // guarda: a própria janela já guarda rascunho ao fechar, então não precisa perguntar
  modal({ title, body = '', size = '', actions = [], left = [], onClose, onOpen, guarda = false }) {
    const ov = document.createElement('div'); ov.className = 'overlay'; const tid = 'mt' + uid();
    ov.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="${tid}" tabindex="-1"><div class="modal-h"><h2 id="${tid}">${title}</h2><button type="button" class="btn ghost icon" data-x aria-label="Fechar">${icon('x')}</button></div><div class="modal-b">${body}</div>${(actions.length || left.length) ? '<div class="modal-f"></div>' : ''}</div>`;
    const m = ov.firstElementChild; m._onClose = onClose; m._volta = document.activeElement;
    const foot = $('.modal-f', m);
    const mk = a => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.cls || ''); b.innerHTML = (a.icon ? icon(a.icon, 18) : '') + (a.label ? `<span>${a.label}</span>` : '');
      if (!a.label && a.icon) b.setAttribute('aria-label', a.title || UI.ROTULOS[a.icon] || 'Ação');
      // trava o botão enquanto a ação roda, para um toque duplo não gravar duas vezes
      b.onclick = async () => { if (b._ocupado) return; if (!/ghost|danger/.test(a.cls || '') && $('input.din-ruim', m)) { UI.toast('Confira o valor em reais: não entendi o que foi digitado', 'err'); $('input.din-ruim', m).focus(); return; } b._ocupado = true; try { const r = await a.onClick?.(m); if (r !== false && !a.keep) UI.close(m); } finally { b._ocupado = false; } };
      return b;
    };
    if (foot) {
      if (left.length) { const l = document.createElement('div'); l.className = 'btns left'; left.forEach(a => l.appendChild(mk(a))); foot.appendChild(l); }
      actions.forEach(a => foot.appendChild(mk(a)));
    }
    m._guarda = guarda; $('[data-x]', m).onclick = () => UI.tryClose(m);
    ov.addEventListener('mousedown', e => { ov._down = e.target === ov; });
    ov.addEventListener('click', e => { if (e.target === ov && ov._down) UI.tryClose(m); ov._down = false; });
    // marca o formulário como alterado (campo de busca não conta)
    const suja = e => { if (foot && actions.length && e.target.type !== 'search') m._alterado = true; };
    setTimeout(() => { m.addEventListener('input', suja); m.addEventListener('change', suja); m.addEventListener('pointerdown', e => { if (e.target.tagName === 'CANVAS') suja(e); }); }, 0);
    ov.addEventListener('keydown', e => UI.prendeFoco(e, m));
    $('#modals').appendChild(ov); document.documentElement.classList.add('tem-modal');
    const first = $('input:not([type=checkbox]):not([type=radio]):not([readonly]),textarea', m);
    if (first && !('ontouchend' in document)) setTimeout(() => first.focus(), 60); else m.focus({ preventScroll: true });
    onOpen?.(m);
    return m;
  },
  prendeFoco(e, m) {
    if (e.key !== 'Tab') return;
    const fs = $$('a[href],button,input,select,textarea,[tabindex="0"]', m).filter(x => !x.disabled && x.offsetParent !== null);
    if (!fs.length) return e.preventDefault();
    const a = document.activeElement, i = fs.indexOf(a);
    if (e.shiftKey && i <= 0) { e.preventDefault(); fs[fs.length - 1].focus(); } else if (!e.shiftKey && (i === fs.length - 1 || !m.contains(a))) { e.preventDefault(); fs[0].focus(); }
  },
  close(m) {
    const ov = m ? m.closest('.overlay') : $('#modals .overlay:last-child');
    if (!ov) return; const md = ov.firstElementChild; ov.remove(); UI._fechou = { t: performance.now(), p: UI._toque };
    if (!$('#modals .overlay')) document.documentElement.classList.remove('tem-modal');
    if (md._volta?.isConnected) md._volta.focus({ preventScroll: true });
    md._onClose?.();
  },
  // fechamento "sem querer" (X, toque fora ou Esc): pergunta antes se há algo digitado
  async tryClose(m) {
    m = m || $('#modals .overlay:last-child')?.firstElementChild; if (!m) return;
    if (m._alterado && !m._guarda && !(await UI.confirm('O que você preencheu nesta janela ainda não foi salvo.', { title: 'Sair sem salvar?', ok: 'Sair sem salvar', cancel: 'Continuar editando', danger: true }))) return;
    UI.close(m);
  },
  confirm(msg, { ok = 'Confirmar', danger = false, title = 'Confirmar', cancel = 'Cancelar' } = {}) {
    return new Promise(res => {
      UI.modal({ title, size: 'sm', body: `<p style="margin:0">${msg}</p>`, onClose: () => res(false), actions: [
        { label: cancel, cls: 'ghost' },
        { label: ok, cls: danger ? 'danger' : 'primary', onClick: m => { m._onClose = null; res(true); } },
      ] });
    });
  },
  sheet(title, html) { return UI.modal({ title, body: html, size: 'sm' }); },
  // nomes falados pelo leitor de tela em botões que só têm ícone
  ROTULOS: { x: 'Fechar', trash: 'Excluir', edit: 'Editar', plus: 'Adicionar', wa: 'Enviar WhatsApp', print: 'Imprimir', left: 'Anterior', right: 'Próximo', camera: 'Foto', search: 'Buscar', check: 'Concluir', phone: 'Ligar', download: 'Baixar arquivo', upload: 'Enviar arquivo', copy: 'Copiar', more: 'Mais opções', menu: 'Menu', refresh: 'Atualizar', settings: 'Configurações', calendar: 'Agendar', file: 'Abrir documento', star: 'Favorito', pen: 'Assinar', history: 'Histórico', up: 'Entrada', down: 'Saída', money: 'Receber' },
  // completa a acessibilidade do que cada tela desenha: rótulos e itens clicáveis alcançáveis pelo teclado
  acessibilidade(root = document) {
    $$('button:not([aria-label]),a.btn:not([aria-label])', root).forEach(b => { if (b.textContent.trim() || b.title) return; const i = $('[data-i]', b)?.dataset.i; if (i) b.setAttribute('aria-label', UI.ROTULOS[i] || 'Abrir'); });
    $$('div[onclick]:not([tabindex]),tr[onclick]:not([tabindex]),span[onclick]:not([tabindex])', root).forEach(d => { d.tabIndex = 0; if (d.tagName !== 'TR' && !d.hasAttribute('role') && !$('button,a,input,select,textarea,[role=button],[onclick],[tabindex]', d)) d.setAttribute('role', 'button'); });
  },
};
// o segundo toque de um toque duplo não atravessa a janela que acabou de fechar
UI.toqueDuplo = 350; // milissegundos
document.addEventListener('click', e => {
  if (!e.isTrusted || !e.detail) return; const f = UI._fechou, p = { x: e.clientX, y: e.clientY };
  if (f?.p && performance.now() - f.t < UI.toqueDuplo && Math.hypot(p.x - f.p.x, p.y - f.p.y) < 30) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  UI._toque = p;
}, true);
// dinheiro: mostra ao lado do nome como o app entendeu e arruma o campo ao sair dele
document.addEventListener('input', e => { const i = e.target; if (!i.matches?.('[data-din]')) return; const v = $('.din-v', i.closest('.fld') || i.parentElement), n = dinheiro(i.value); i.classList.toggle('din-ruim', Number.isNaN(n)); if (v) { v.textContent = Number.isNaN(n) ? 'valor inválido' : n === '' ? '' : brl(n); v.classList.toggle('err-t', Number.isNaN(n)); } }, true);
document.addEventListener('focusout', e => { const i = e.target; if (!i.matches?.('[data-din]') || i.readOnly) return; const n = dinheiro(i.value); if (n !== '' && !Number.isNaN(n)) i.value = dinTxt(n); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('.viewer') && !$('.lock') && $('#modals .overlay')) { e.preventDefault(); e.stopImmediatePropagation(); UI.tryClose(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('div[onclick],tr[onclick],span[onclick]')) { e.preventDefault(); e.target.click(); }
}, true);
new MutationObserver(debounce(() => UI.acessibilidade(), 150)).observe(document.body, { childList: true, subtree: true });

/* ================= Formulários ================= */
const F = {
  wrap: (label, inner, col = '') => `<label class="fld ${col}"><span>${label}</span>${inner}</label>`,
  input(label, name, val = '', o = {}) {
    return this.wrap(label, `<input name="${name}" type="${o.type || 'text'}" value="${esc(val ?? '')}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.attrs || ''}>`, o.col);
  },
  // atributos de campo de dinheiro, para os que são montados à mão: <input ${F.din}> lido com dinheiro(i.value)
  din: 'type="text" inputmode="decimal" autocomplete="off" data-din',
  money(label, name, val = '', o = {}) { return this.wrap(`${label} <em class="din-v" aria-live="polite"></em>`, `<input name="${name}" ${this.din} value="${esc(dinTxt(val))}" placeholder="${esc(o.ph || '0,00')}" ${o.attrs || ''}>`, o.col); },
  phone(label, name, val = '', o = {}) { return this.input(label, name, val, { ...o, type: 'tel', attrs: `inputmode="tel" oninput="this.value=maskPhone(this.value)" ${o.attrs || ''}` }); },
  textarea(label, name, val = '', o = {}) { return this.wrap(label, `<textarea name="${name}" rows="${o.rows || 3}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.attrs || ''}>${esc(val ?? '')}</textarea>`, o.col); },
  select(label, name, opts, val = '', o = {}) {
    const html = opts.map(op => { const [v, l] = Array.isArray(op) ? op : [op, op]; return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
    return this.wrap(label, `<select name="${name}" ${o.attrs || ''}>${o.empty !== undefined ? `<option value="">${esc(o.empty)}</option>` : ''}${html}</select>`, o.col);
  },
  check(label, name, checked, o = {}) { return `<label class="chk ${o.col || ''}"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${o.attrs || ''}><span>${label}</span></label>`; },
  chips(name, opts, selected = []) { return `<div class="chips">${opts.map(op => { const [v, l] = Array.isArray(op) ? op : [op, op]; return `<label class="chip"><input type="checkbox" name="${name}[]" value="${esc(v)}" ${selected.includes(v) ? 'checked' : ''}>${esc(l)}</label>`; }).join('')}</div>`; },
  read(el) {
    const o = {};
    $$('[name]', el).forEach(i => {
      if (i.closest('[data-skip]')) return;
      const n = i.name;
      if (n.endsWith('[]')) { const k = n.slice(0, -2); const cur = k.split('.').reduce((a, p) => a?.[p], o) || []; if (i.checked) cur.push(i.value); setPath(o, k, cur); return; }
      let v;
      if (i.type === 'checkbox') v = i.checked;
      else if (i.type === 'radio') { if (!i.checked) { if (!(n.split('.').reduce((a, p) => a?.[p], o))) setPath(o, n, ''); return; } v = i.value; }
      else if ('din' in i.dataset) { v = dinheiro(i.value); if (Number.isNaN(v)) v = ''; }
      else if (i.type === 'number') v = i.value === '' ? '' : num(i.value);
      else v = i.value.trim();
      setPath(o, n, v);
    });
    return o;
  },
};
// Escolha de paciente: um campo só. A lista nativa continua por baixo (é ela que guarda o valor e avisa a mudança).
function patientSelect(name, selected = '', col = '') {
  const ps = DB.all('patients').filter(p => p.ativo !== false || p.id === selected).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const opts = ps.map(p => `<option value="${p.id}" ${p.id === selected ? 'selected' : ''}>${esc(p.nome)}${p.celular ? ' · ' + esc(p.celular) : ''}</option>`).join('');
  return `<div class="fld psel ${col} ${selected && DB.get('patients', selected) ? 'tem' : ''}"><span>Paciente</span><div class="psel-c">${pselCartao(selected)}</div><div class="psel-b"><input type="search" placeholder="Digite nome ou celular" aria-label="Buscar paciente" autocomplete="off" data-skip onfocus="filterPatientSelect(this)" oninput="filterPatientSelect(this)" onkeydown="if(event.key==='Enter'){event.preventDefault();if(this.value.trim())$('.psel-l button',this.closest('.fld'))?.click()}"><button type="button" class="btn" title="Cadastrar novo paciente" onclick="App.quickPatient(this)">${icon('plus', 18)} Cadastrar</button></div><div class="psel-l hide"></div><select name="${name}" class="psel-v" tabindex="-1" aria-hidden="true" onchange="pselMostra(this)"><option value="">Nenhum paciente escolhido</option>${opts}</select></div>`;
}
function pselCartao(id) {
  const p = id && DB.get('patients', id); if (!p) return ''; const r = anamRisco(p).alergia, al = r?.v === 'S' && Perfil.pode('prontuario') ? r.d || 'sim (ver anamnese)' : '';
  return `${avatarHTML(p)}<div class="grow"><b>${esc(p.nome)}</b><small>${[p.nascimento && idade(p.nascimento) + ' anos', p.celular].filter(Boolean).map(esc).join(' · ') || 'Sem celular cadastrado'}</small>${al ? `<small class="psel-al">${icon('alert', 14)} Alergia: ${esc(al)}</small>` : ''}</div><button type="button" class="btn sm" onclick="pselTroca(this)">Trocar</button>`;
}
function pselMostra(sel) { const f = sel.closest('.psel'), h = pselCartao(sel.value); f.classList.toggle('tem', !!h); $('.psel-c', f).innerHTML = h; }
// Trocar: a escolha sai de verdade, e quem estava escolhido volta como primeira opção
function pselTroca(b) {
  const f = b.closest('.psel'), sel = $('select', f), i = $('input[type=search]', f); f.dataset.ant = sel.value; sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true })); i.value = ''; i.focus(); filterPatientSelect(i);
}
// mostra as opções enquanto digita; o paciente só muda quando a pessoa toca no nome. Sem nada digitado: quem está na agenda de hoje
function filterPatientSelect(inp) {
  const f = inp.closest('.fld'), sel = $('select', f), l = $('.psel-l', f), q = norm(inp.value).trim(), d = digits(inp.value), op = [...sel.options].filter(o => o.value); let r, tit = '';
  if (q) r = op.filter(o => q.split(/\s+/).every(w => norm(o.textContent).includes(w)) || (d.length > 2 && digits(o.textContent).includes(d))).slice(0, 6);
  else {
    const h = todayISO(), ids = [...new Set([f.dataset.ant, ...DB.all('appointments').filter(a => a.data === h && a.pacienteId && !/Cancelado|Faltou/.test(a.status)).sort((a, b) => a.hora.localeCompare(b.hora)).map(a => a.pacienteId)])];
    r = ids.map(i => op.find(o => o.value === i)).filter(Boolean).slice(0, 5); tit = f.dataset.ant ? '' : 'Na agenda de hoje';
  }
  l.classList.toggle('hide', !q && !r.length); if (!q && !r.length) return;
  l.innerHTML = (tit ? `<div class="psel-t">${tit}</div>` : '') + (r.length ? r.map(o => { const p = DB.get('patients', o.value); return `<button type="button" data-v="${esc(o.value)}">${avatarHTML(p)}<span><b>${esc(p?.nome || o.textContent)}</b><small>${[p?.nascimento && idade(p.nascimento) + ' anos', p?.celular].filter(Boolean).map(esc).join(' · ')}</small></span></button>`; }).join('') : '<div class="muted small">Nenhum paciente com esse nome. Toque em Cadastrar.</div>');
  $$('button', l).forEach(b => b.onclick = () => { sel.value = b.dataset.v; inp.value = ''; f.dataset.ant = ''; l.classList.add('hide'); sel.dispatchEvent(new Event('change', { bubbles: true })); });
}
function procCheckList(name, selected = []) {
  const groups = {};
  DB.all('procedures').filter(p => p.ativo !== false).forEach(p => (groups[p.categoria] = groups[p.categoria] || []).push(p));
  return `<div class="checklist">${Object.keys(groups).sort().map(g => `<div class="grp">${esc(g)}</div>` + groups[g].sort((a, b) => a.nome.localeCompare(b.nome)).map(p => `<label class="chk"><input type="checkbox" name="${name}[]" value="${p.id}" data-preco="${p.preco || 0}" data-dur="${p.duracao || 0}" ${selected.includes(p.id) ? 'checked' : ''}><span style="flex:1">${esc(p.nome)}</span><span class="muted small">${brl(p.preco)}</span></label>`).join('')).join('') || '<div class="muted small" style="padding:10px 0">Cadastre procedimentos em Procedimentos.</div>'}</div>`;
}
const procOptions = () => DB.all('procedures').filter(p => p.ativo !== false).sort((a, b) => (a.categoria + a.nome).localeCompare(b.categoria + b.nome)).map(p => [p.id, `${p.nome} (${p.categoria})`]);
const prodOptions = (atual = '') => DB.all('products').filter(p => p.ativo !== false || p.id === atual).sort((a, b) => a.nome.localeCompare(b.nome)).map(p => [p.id, p.nome]);

/* ================= Assinatura ================= */
function signaturePad(title = 'Assinatura') {
  return new Promise(res => {
    let has = false, done = false;
    const m = UI.modal({
      title, size: 'lg', body: `<p class="muted small" style="margin-top:0">Assine com o dedo ou com o Apple Pencil dentro da área tracejada.</p><canvas class="sigpad"></canvas>`,
      onClose: () => { if (!done) res(null); },
      actions: [
        { label: 'Limpar', cls: 'ghost', keep: true, onClick: () => { ctx.clearRect(0, 0, c.width, c.height); has = false; } },
        { label: 'Cancelar', cls: 'ghost' },
        { label: 'Confirmar assinatura', cls: 'primary', icon: 'check', onClick: () => { if (!has) { UI.toast('Faça a assinatura primeiro', 'err'); return false; } done = true; res(c.toDataURL('image/png')); } },
      ],
    });
    const c = $('canvas', m); const dpr = window.devicePixelRatio || 1;
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1a2e';
    let drawing = false, lx = 0, ly = 0;
    const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / dpr / r.width, (e.clientY - r.top) * c.height / dpr / r.height]; }; // vale mesmo se girar o aparelho no meio
    c.onpointerdown = e => { drawing = true; c.setPointerCapture(e.pointerId); [lx, ly] = pos(e); e.preventDefault(); };
    c.onpointermove = e => {
      if (!drawing) return; const [x, y] = pos(e);
      ctx.lineWidth = e.pointerType === 'pen' ? 1 + (e.pressure || .5) * 2.6 : 2.4;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke(); lx = x; ly = y; has = true; e.preventDefault();
    };
    c.onpointerup = c.onpointercancel = () => { drawing = false; };
  });
}

/* ================= Impressão / PDF ================= */
// c: dados da clínica guardados no documento quando ele foi assinado; sem isso, os atuais
function docHeader(c = S().clinica) {
  if (c.logoCompleto) return `<div class="phd brandhd"><img src="${esc(c.logoCompleto)}"><div>${c.cro ? esc(c.cro) + ' · ' : ''}${esc([c.endereco, c.cidade].filter(Boolean).join(' · '))}${c.telefone ? ' · ' + esc(c.telefone) : ''}${c.instagram ? ' · ' + esc(c.instagram) : ''}</div></div>`;
  return `<div class="phd">${c.logo ? `<img src="${esc(c.logo)}">` : ''}<div><h2>${esc(c.nome)}</h2><div>${esc([c.titulo, c.profissional].filter(Boolean).join(' '))}${c.cro ? ' — ' + esc(c.cro) : ''}${c.especialidade ? ' · ' + esc(c.especialidade) : ''}</div><div>${esc([c.endereco, c.cidade].filter(Boolean).join(' · '))}${c.telefone ? ' · ' + esc(c.telefone) : ''}${c.instagram ? ' · ' + esc(c.instagram) : ''}</div></div></div>`;
}
function docFooter(c = S().clinica) { return `<div class="foot">${esc(c.nome)}${c.documento ? ' · ' + esc(c.documento) : ''}${c.email ? ' · ' + esc(c.email) : ''}</div>`; }
/* Assinatura da profissional no papel. ato {img, em, autor}: ela assinou este documento, com data.
   Sem ato: a cadastrada, dita como tal, só quando é a dentista quem emite. ato === false: linha para assinar à mão. */
function profSig(ato, antiga) {
  const c = S().clinica, cad = !ato && ato !== false && !antiga && !Perfil.recepcao() ? c.assinatura : '', img = ato ? ato.img : antiga || cad;
  const leg = ato && ato.em ? `Assinado em ${fmtDT(ato.em)}` : cad ? `assinatura cadastrada, impressa em ${fmtDate(todayISO())}` : '';
  return `<div>${img ? `<img src="${esc(img)}">` : ''}${esc((ato && ato.autor) || (c.profissional ? [c.titulo, c.profissional].filter(Boolean).join(' ') : 'Profissional'))}<br>${esc((ato && ato.cro) || c.cro)}${leg ? `<br><small>${leg}</small>` : ''}</div>`;
}
// o que foi impresso não fica pronto para sair de novo: some ao mudar de tela, bloquear, entregar o aparelho ao paciente ou sair da conta
function limpaPapel() { const a = $('#print-area'); if (a) a.innerHTML = ''; }
addEventListener('hashchange', limpaPapel);
// numeração e identificação na margem de cada folha (onde o navegador permite)
const folhaCSS = (id = '', nome = '') => `<style>@media print{@page ${nome}{@bottom-left{content:"${String(id).replace(/["\\\n<>]/g, ' ').slice(0, 160)}";font:8.5pt Palatino,Palatino Linotype,Book Antiqua,serif;color:#666}@bottom-right{content:"Página " counter(page) " de " counter(pages);font:8.5pt Palatino,Palatino Linotype,Book Antiqua,serif;color:#666}}}</style>`;
// rodape: identificação que sai em toda folha (paciente, data, código) e de novo junto das assinaturas
function printDoc(title, inner, { sigPaciente = null, pacienteNome = '', semAssinatura = false, assinaturaProf = null, assProf, rodape = '', declara = '' } = {}) {
  const sig = semAssinatura ? '' : `<div class="sig">${pacienteNome !== null ? `<div>${sigPaciente ? `<img src="${esc(sigPaciente)}">` : ''}${esc(pacienteNome || 'Paciente')}</div>` : ''}${profSig(assProf, assinaturaProf)}</div>`;
  const id = rodape || [pacienteNome, title].filter(Boolean).join(' · ');
  $('#print-area').innerHTML = `${folhaCSS(id)}<div class="pdoc">${docHeader()}${title ? `<h1>${esc(title)}</h1>` : ''}${inner}<div style="break-inside:avoid">${declara}${sig}${sig && id ? `<div class="pident">${esc(id)}</div>` : ''}${docFooter()}</div></div>`;
  setTimeout(() => window.print(), 120);
}

/* ================= Estoque (lógica) ================= */
const Stock = {
  saldo: p => sum(p.lotes || [], 'qtd'),
  proxValidade: p => (p.lotes || []).filter(l => l.qtd > 0 && l.validade).map(l => l.validade).sort()[0] || '',
  entrada(prodId, { qtd, lote = '', validade = '', custo = 0, data = todayISO(), obs = '', fornecedor = '', estorno = false }) {
    // estorno: volta de algo que tinha saído; não é compra, não conta em "entrou" nem cobre saldo negativo
    const p = DB.get('products', prodId); if (!p) return;
    p.lotes = p.lotes || [];
    let l = p.lotes.find(x => (x.lote || '') === (lote || '') && (x.validade || '') === (validade || ''));
    if (l) l.qtd = +(l.qtd + qtd).toFixed(3); else p.lotes.push(l = { lote, validade, qtd });
    // o que tinha saído sem saldo é coberto por esta entrada: sai do lote novo e zera o negativo "sem lote"
    const neg = estorno ? null : p.lotes.find(x => x !== l && !x.lote && !x.validade && x.qtd < 0), cobre = neg ? Math.min(qtd, -neg.qtd) : 0;
    if (cobre) { l.qtd = +(l.qtd - cobre).toFixed(3); neg.qtd = +(neg.qtd + cobre).toFixed(3); p.lotes = p.lotes.filter(x => x.qtd !== 0 || (x === l && x.lote)); }
    if (custo) p.custo = custo;
    DB.put('products', p);
    DB.put('stockMoves', { tipo: 'entrada', produtoId: prodId, qtd, lote, validade, custo, data, obs, fornecedor, ...(estorno ? { estorno: true } : {}), ...(cobre ? { cobriu: cobre } : {}) });
  },
  // como a saída será dividida entre os lotes, sem gravar nada
  plano(p, qtd, lote, data) {
    // lote informado: baixa só dele. Sem lote: vence primeiro, sai primeiro, e o vencido nunca sai sozinho.
    const nl = v => String(v || '').trim().toLowerCase(), vencido = l => !!l.validade && l.validade < data, val = (a, b) => (a.validade || '9999').localeCompare(b.validade || '9999'), ls = p.lotes || [];
    const ordem = lote ? ls.filter(l => nl(l.lote) === nl(lote)).sort((a, b) => vencido(a) - vencido(b) || val(a, b)) : ls.filter(l => !vencido(l)).sort(val);
    let rest = +qtd || 0; const partes = [];
    for (const l of ordem) { if (rest <= 0) break; if (l.qtd <= 0) continue; const t = Math.min(l.qtd, rest); rest = +(rest - t).toFixed(3); partes.push({ l, qtd: t, vencido: vencido(l) }); }
    return { partes, falta: rest, existe: ordem.length > 0 };
  },
  // o que precisa ser conferido antes de dar baixa: vencido, lote que não existe, quantidade maior que o saldo
  conferir(itens, data = todayISO()) {
    const av = [], soma = {}; (itens || []).forEach(x => { if (!x.produtoId || !(x.qtd > 0)) return; const lt = String(x.lote || '').trim(), k = x.produtoId + '|' + lt.toLowerCase(); (soma[k] = soma[k] || { id: x.produtoId, lote: lt, qtd: 0 }).qtd += +x.qtd; });
    const l = Object.values(soma), tot = {};
    l.forEach(({ id, lote, qtd }) => {
      const p = DB.get('products', id); if (!p) return; const n = `<b>${esc(p.nome)}</b>`, pl = this.plano(p, qtd, lote, data); tot[id] = +((tot[id] || 0) + qtd).toFixed(3);
      if (lote && !pl.existe) return av.push(`${n}: o lote <b>${esc(lote)}</b> não está no estoque. Confira se foi digitado certo.`);
      pl.partes.filter(x => x.vencido).forEach(x => av.push(`${n}: o lote <b>${esc(x.l.lote || 'sem número')}</b> venceu em <b>${fmtDate(x.l.validade)}</b>.`));
      if (pl.falta > 0) av.push(`${n}: ${lote ? `o lote ${esc(lote)} tem` : 'há'} só ${esc(Op.qt(+(qtd - pl.falta).toFixed(3), p.unidade || ''))} para usar, e você informou ${numBR(qtd)}. O que falta ficará negativo no estoque.`);
    });
    l.filter(x => !x.lote && l.some(y => y.id === x.id && y.lote)).forEach(x => { const p = DB.get('products', x.id), u = p && this.plano(p, 1e9, '', data).partes.reduce((s, y) => s + y.qtd, 0); if (p && tot[x.id] > u && !av.some(t => t.includes(esc(p.nome)))) av.push(`<b>${esc(p.nome)}</b>: a soma informada (${numBR(tot[x.id])}) passa do que há para usar (${numBR(u)}).`); });
    return av;
  },
  async confirmar(itens, data) {
    const av = this.conferir(itens, data); if (!av.length) return true;
    return UI.confirm(`${av.join('<br><br>')}<br><br>Registrar assim mesmo?`, { title: 'Confira o produto usado', ok: 'Registrar assim mesmo', cancel: 'Voltar e corrigir', danger: true });
  },
  // cada lote usado vira um movimento próprio, para o rastreio saber quanto saiu de cada um
  saida(prodId, { qtd, lote = '', data = todayISO(), motivo = 'Uso em procedimento', pacienteId = '', ref = '' }) {
    const p = DB.get('products', prodId); if (!p || !qtd) return; p.lotes = p.lotes || []; lote = String(lote || '').trim();
    const { partes, falta } = this.plano(p, qtd, lote, data), base = { tipo: 'saida', produtoId: prodId, data, motivo, pacienteId, ref }, mov = [];
    partes.forEach(x => { x.l.qtd = +(x.l.qtd - x.qtd).toFixed(3); mov.push({ ...base, qtd: x.qtd, lote: x.l.lote || '', validade: x.l.validade || '', ...(x.vencido ? { vencido: true } : {}) }); });
    if (falta > 0) { const l = p.lotes.find(x => !x.lote && !x.validade) || (p.lotes.push({ lote: '', validade: '', qtd: 0 }), p.lotes[p.lotes.length - 1]); l.qtd = +(l.qtd - falta).toFixed(3); mov.push({ ...base, qtd: falta, lote, semSaldo: true }); }
    p.lotes = p.lotes.filter(l => l.qtd !== 0 || !l.lote);
    DB.put('products', p); mov.forEach(x => DB.put('stockMoves', x));
  },
  // o que saiu do estoque por um registro (evolução) e a devolução disso
  usadoEm: ref => ref ? DB.all('stockMoves').filter(x => x.ref === ref && x.tipo === 'saida' && !x.devolvido && DB.get('products', x.produtoId)) : [],
  // saída feita sem saldo: em que lotes ela foi coberta depois. Se ainda há negativo, volta primeiro para ele
  cobertura(x) {
    const p = DB.get('products', x.produtoId), neg = -sum((p.lotes || []).filter(z => !z.lote && !z.validade && z.qtd < 0), 'qtd'); let rest = +(x.qtd - Math.min(neg, x.qtd)).toFixed(3); if (rest <= 0) return null;
    const out = rest < x.qtd ? [{ qtd: +(x.qtd - rest).toFixed(3), lote: '', validade: '' }] : [];
    for (const e of DB.all('stockMoves').filter(m => m.tipo === 'entrada' && m.produtoId === x.produtoId && m.cobriu > 0 && m.data >= x.data).sort((a, b) => b.data.localeCompare(a.data))) { if (rest <= 0) break; const q = Math.min(rest, e.cobriu); out.push({ qtd: q, lote: e.lote || '', validade: e.validade || '' }); rest = +(rest - q).toFixed(3); }
    if (rest > 0) out.push({ qtd: rest, lote: '', validade: '' }); return out;
  },
  // saídas de um produto escrito num registro: a de mesma quantidade ou as que, somadas, dão a quantidade
  saidasDe(refs, x) {
    const nl = v => String(v || '').trim().toLowerCase(), ms = [...new Set(refs)].flatMap(r => this.usadoEm(r)).filter(m => m.produtoId === x.produtoId && (!x.lote || nl(m.lote) === nl(x.lote))), um = ms.find(m => +m.qtd === +x.qtd); if (um) return [um];
    const l = []; for (const m of ms) { if (sum(l, 'qtd') >= +x.qtd) break; l.push(m); } return +sum(l, 'qtd').toFixed(3) === +x.qtd ? l : [];
  },
  devolver(ref, obs, so = null) {
    (so || this.usadoEm(ref)).forEach(x => {
      const p = DB.get('products', x.produtoId), cob = x.semSaldo ? this.cobertura(x) : null; if (cob) { cob.forEach(c => this.entrada(x.produtoId, { qtd: c.qtd, lote: c.lote, validade: c.validade, obs, estorno: true })); DB.put('stockMoves', { ...x, devolvido: true }); return; }
      const l = x.semSaldo ? null : (p.lotes || []).find(z => (z.lote || '') === (x.lote || '') && (!x.validade || (z.validade || '') === x.validade));
      this.entrada(x.produtoId, { qtd: x.qtd, lote: x.semSaldo ? '' : x.lote || '', validade: x.semSaldo ? '' : x.validade || l?.validade || '', obs, estorno: true }); DB.put('stockMoves', { ...x, devolvido: true });
    });
  },
};
