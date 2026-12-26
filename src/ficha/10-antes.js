/* ======================= PÁGINA DO PACIENTE (ficha/) =======================
   Página separada, aberta pelo link que a equipe manda. Usa as mesmas perguntas e telas da anamnese do app (13-anamnese.js),
   mas não abre o banco do app nem tem conta: só lê o próprio convite e deixa uma resposta. Quem limita isso é firestore.rules.
   Este arquivo faz as vezes das partes do app que a anamnese espera encontrar. */
const PT = {}, App = {}, DEMO_EXTRA = [], refresh = () => {};
const FichaEstado = { p: { id: 'eu', nome: '' }, clinica: { nome: 'Dra. Tássia Paes Leão', logo: '../icon-192.png' }, guarda: () => {} };
Object.assign(DB, { get: c => c === 'patients' ? FichaEstado.p : { clinica: FichaEstado.clinica, pin: '' }, all: () => [], put: (c, o) => { if (c === 'patients') { FichaEstado.p = o; FichaEstado.guarda(); } return o; }, del: () => {} });
Object.assign(Rasc, { ler: () => null, apagar: () => {}, guardar: () => {} });
const Docs = { menor: p => !!p.menor, adultoRep: p => !!p.ad, respNome: p => p.responsavel || '' };
const Perfil = { pode: () => true, ativo: () => false, recepcao: () => false };
const Tranca = { dia: s => s ? iso(new Date(s)) : '' };
