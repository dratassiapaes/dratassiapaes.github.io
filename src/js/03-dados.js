/* ================= Dados padrão ================= */
const STATUS_AG = ['Agendado', 'Confirmado', 'Em atendimento', 'Atendido', 'Faltou', 'Cancelado'];
const stCls = s => 'st-' + String(s || 'Agendado').split(' ')[0];
const CAT_PROC = ['Odontologia', 'Harmonização Orofacial', 'Estética Facial', 'Estética Corporal', 'Outros'];
const CAT_PROD = ['Toxina botulínica', 'Ácido hialurônico', 'Bioestimulador', 'Fios de PDO', 'Enzimas / Intradermoterapia', 'Anestésicos', 'Materiais restauradores', 'Materiais de moldagem / prótese', 'Clareamento', 'Descartáveis / EPI', 'Dermocosméticos', 'Medicamentos', 'Instrumentais', 'Outros'];
const UNIDADES = ['unidade', 'frasco', 'seringa', 'ampola', 'caixa', 'tubete', 'ml', 'g', 'U (unidades de toxina)', 'pacote', 'kit'];

function defaultSettings() {
  return {
    id: 'main', onboarding: false,
    clinica: { nome: 'Dra. Tássia Paes Leão', titulo: 'Dra.', profissional: 'Tássia Paes Leão', cro: 'CRO-PA 13958', especialidade: 'Cirurgiã-Dentista · Harmonização Orofacial · Estética & Clínico Geral', documento: '', telefone: '(91) 98945-8076', endereco: '', cidade: 'Belém/PA', email: '', instagram: '@dra.tassiapaes', logo: BRAND.simbolo, logoCompleto: BRAND.completo, assinatura: '' },
    agenda: { inicio: '08:00', fim: '19:00', slot: 30, duracao: 60, dias: [1, 2, 3, 4, 5, 6], semanaInicio: 1 },
    msgs: {
      confirmacao: 'Olá, {{nome}}! 😊 Aqui é da {{clinica}}. Passando para confirmar seu horário: {{data}} às {{hora}} ({{procedimento}}). Podemos confirmar? Responda SIM para confirmar.',
      lembrete: 'Oi, {{nome}}! Lembrando do seu horário amanhã, {{data}} às {{hora}}, na {{clinica}}. Te esperamos! 💖',
      aniversario: 'Feliz aniversário, {{nome}}! 🎉🎂 Toda a equipe da {{clinica}} deseja um novo ano cheio de saúde, alegria e muitos sorrisos. Você tem um presente especial esperando por aqui! 🎁',
      retorno: 'Olá, {{nome}}! Tudo bem? Já está chegando a hora do seu retorno de {{procedimento}} (último em {{ultima}}). Que tal agendarmos? Tenho horários disponíveis esta semana. 😊',
      inativo: 'Olá, {{nome}}! Sentimos sua falta aqui na {{clinica}}. 💕 Que tal agendar uma avaliação para cuidarmos do seu sorriso e da sua pele? Responda esta mensagem e encontramos o melhor horário.',
      orcamento: 'Olá, {{nome}}! Segue o resumo do seu plano de tratamento na {{clinica}}:\n\n{{itens}}\n\n*Total: {{total}}*\n{{condicoes}}\nValidade: {{validade}}.\nQualquer dúvida estou à disposição! 😊',
      cobranca: 'Olá, {{nome}}! Tudo bem? Passando para lembrar da parcela de {{valor}} com vencimento em {{vencimento}} referente a {{descricao}}. Se já realizou o pagamento, por favor desconsidere. Obrigada! 🙏',
    },
    formas: [{ nome: 'Pix', taxa: 0 }, { nome: 'Dinheiro', taxa: 0 }, { nome: 'Cartão de débito', taxa: 1.5 }, { nome: 'Cartão de crédito', taxa: 3.5 }, { nome: 'Crédito parcelado', taxa: 6 }, { nome: 'Transferência', taxa: 0 }, { nome: 'Boleto', taxa: 0 }],
    catReceita: ['Procedimentos', 'Venda de produtos', 'Pacotes / Sessões', 'Outros'],
    catDespesa: ['Aluguel / Condomínio', 'Materiais e insumos', 'Laboratório de prótese', 'Funcionários / Comissões', 'Impostos e taxas', 'Marketing / Redes sociais', 'Água, luz, internet, telefone', 'Equipamentos', 'Manutenção', 'Contador', 'Cursos e congressos', 'Pró-labore', 'Outros'],
    tags: ['VIP', 'Harmonização', 'Implante', 'Ortodontia', 'Pacote estética', 'Paciente sensível', 'Indicação'],
    origens: ['Instagram', 'Indicação de paciente', 'Google', 'WhatsApp', 'Facebook', 'TikTok', 'Passou em frente', 'Convênio', 'Outro'],
    docs: clone(DOC_TEMPLATES),
    pin: '', autoLock: 0, tema: 'auto', ultimoBackup: '', inativoDias: 180,
  };
}

const PROC_SEED = [
  ['Odontologia', 'Consulta / Avaliação', 150, 0, 30, 180],
  ['Odontologia', 'Profilaxia (limpeza) e polimento', 220, 15, 45, 180],
  ['Odontologia', 'Raspagem periodontal (por sextante)', 250, 10, 45, 0],
  ['Odontologia', 'Aplicação tópica de flúor', 90, 8, 15, 0],
  ['Odontologia', 'Restauração em resina', 280, 30, 60, 0],
  ['Odontologia', 'Tratamento de canal (endodontia)', 950, 80, 90, 0],
  ['Odontologia', 'Extração simples', 280, 20, 45, 0],
  ['Odontologia', 'Extração de siso', 650, 40, 60, 7],
  ['Odontologia', 'Clareamento em consultório', 950, 180, 90, 0],
  ['Odontologia', 'Clareamento caseiro (moldeiras + gel)', 750, 150, 40, 0],
  ['Odontologia', 'Faceta em resina (por dente)', 550, 50, 90, 0],
  ['Odontologia', 'Lente de contato dental (por dente)', 1800, 450, 90, 180],
  ['Odontologia', 'Coroa em porcelana', 1900, 600, 60, 0],
  ['Odontologia', 'Implante dentário (unitário)', 3800, 1100, 120, 180],
  ['Odontologia', 'Placa miorrelaxante (bruxismo)', 650, 180, 30, 180],
  ['Odontologia', 'Gengivoplastia', 900, 60, 60, 15],
  ['Odontologia', 'Atendimento odontológico a paciente oncológico', 250, 20, 60, 30],
  ['Harmonização Orofacial', 'Toxina botulínica — terço superior', 1300, 380, 45, 120],
  ['Harmonização Orofacial', 'Toxina botulínica — masseter (bruxismo)', 1300, 380, 30, 150],
  ['Harmonização Orofacial', 'Toxina botulínica — sorriso gengival', 700, 120, 30, 120],
  ['Harmonização Orofacial', 'Preenchimento labial (ácido hialurônico)', 1500, 550, 60, 365],
  ['Harmonização Orofacial', 'Preenchimento de olheiras', 1600, 550, 60, 365],
  ['Harmonização Orofacial', 'Rinomodelação', 1600, 550, 60, 365],
  ['Harmonização Orofacial', 'Preenchimento de mandíbula / mento', 2400, 1100, 75, 365],
  ['Harmonização Orofacial', 'Bioestimulador de colágeno', 2200, 900, 60, 90],
  ['Harmonização Orofacial', 'Fios de PDO', 1800, 600, 60, 180],
  ['Harmonização Orofacial', 'Enzimas — lipo de papada (sessão)', 600, 150, 30, 21],
  ['Estética Facial', 'Skinbooster', 1100, 380, 45, 30],
  ['Estética Facial', 'Limpeza de pele profunda', 200, 30, 75, 30],
  ['Estética Facial', 'Peeling químico', 350, 50, 45, 30],
  ['Estética Facial', 'Microagulhamento', 450, 70, 60, 30],
  ['Estética Facial', 'Revitalização facial / hidratação', 250, 40, 60, 30],
  ['Estética Corporal', 'Drenagem linfática', 160, 10, 60, 7],
  ['Estética Corporal', 'Massagem modeladora', 160, 10, 60, 7],
  ['Estética Corporal', 'Enzimas corporais (sessão)', 450, 120, 40, 15],
  ['Outros', 'Retorno / revisão', 0, 0, 30, 0],
];

const ANAMNESE = {
  'Saúde geral': [
    ['tratamento', 'Está em tratamento médico atualmente?', 'yn'], ['medicamentos', 'Faz uso de medicamentos? Quais?', 'yn'],
    ['alergia', 'Possui alergias (medicamentos, anestésicos, látex, alimentos, cosméticos)?', 'yn'],
    ['hipertensao', 'Hipertensão (pressão alta)?', 'yn'], ['diabetes', 'Diabetes?', 'yn'], ['cardio', 'Problemas cardíacos / marcapasso?', 'yn'],
    ['coagulacao', 'Problemas de coagulação / sangramento prolongado / uso de anticoagulante?', 'yn'],
    ['infecto', 'Hepatite, HIV ou outra doença infectocontagiosa?', 'yn'], ['respiratorio', 'Asma / problemas respiratórios?', 'yn'],
    ['convulsao', 'Epilepsia / convulsões?', 'yn'], ['renal', 'Problemas renais ou hepáticos?', 'yn'], ['tireoide', 'Problemas de tireoide?', 'yn'],
    ['gestante', 'Está gestante ou amamentando?', 'yn'], ['fumante', 'Fumante?', 'yn'], ['alcool', 'Consome bebida alcoólica com frequência?', 'yn'],
    ['cirurgias', 'Já fez cirurgias? Quais?', 'yn'], ['anestesia', 'Já teve reação a anestesia?', 'yn'],
  ],
  'Odontológica': [
    ['queixa', 'Queixa principal', 'text'], ['ultimaConsulta', 'Última consulta ao dentista', 'text'],
    ['sensibilidade', 'Sente sensibilidade nos dentes?', 'yn'], ['sangramento', 'Gengiva sangra ao escovar?', 'yn'],
    ['bruxismo', 'Range ou aperta os dentes (bruxismo)?', 'yn'], ['atm', 'Dor ou estalos na articulação (ATM)?', 'yn'],
    ['escovacao', 'Quantas vezes escova os dentes por dia?', 'text'], ['fio', 'Usa fio dental?', 'yn'],
    ['ortodontia', 'Já usou aparelho ortodôntico?', 'yn'],
  ],
  'Estética': [
    ['queixaEst', 'Queixa / expectativa estética', 'text'],
    ['fototipo', 'Fototipo (Fitzpatrick)', 'sel', ['', 'I — sempre queima, nunca bronzeia', 'II — queima fácil, bronzeia pouco', 'III — queima moderado, bronzeia gradual', 'IV — queima pouco, bronzeia fácil', 'V — raramente queima', 'VI — nunca queima']],
    ['biotipo', 'Biotipo cutâneo', 'sel', ['', 'Normal', 'Seca', 'Oleosa', 'Mista', 'Sensível', 'Acneica']],
    ['toxinaPrev', 'Já aplicou toxina botulínica? Quando?', 'yn'], ['preenchPrev', 'Já fez preenchimentos? Produto e quando?', 'yn'],
    ['bioPrev', 'Já fez bioestimuladores, fios ou PMMA?', 'yn'], ['autoimune', 'Possui doença autoimune?', 'yn'],
    ['herpes', 'Herpes labial recorrente?', 'yn'], ['queloide', 'Tendência a queloide / cicatrização difícil?', 'yn'],
    ['isotretinoina', 'Usou isotretinoína (Roacutan) nos últimos 6 meses?', 'yn'], ['acidos', 'Usa ácidos ou retinoides na pele?', 'yn'],
    ['sol', 'Exposição solar frequente? Usa protetor solar?', 'yn'], ['skincare', 'Rotina de cuidados com a pele (skincare)', 'text'],
  ],
};

const DOC_TEMPLATES = [
  { id: 'receita', tipo: 'Receituário', titulo: 'Receituário', texto: 'Paciente: {{paciente}}\n\nUso:\n\n1. \n\n2. \n\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'atestado', tipo: 'Atestado', titulo: 'Atestado', texto: 'Atesto, para os devidos fins, que o(a) Sr.(a) {{paciente}}, portador(a) do CPF {{cpf}}, esteve sob meus cuidados profissionais no dia {{data}}, das ____ às ____ horas, devendo permanecer afastado(a) de suas atividades por ____ dia(s).\n\nCID: ______\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'comparecimento', tipo: 'Declaração', titulo: 'Declaração de Comparecimento', texto: 'Declaro, para os devidos fins, que {{paciente}}, CPF {{cpf}}, compareceu a esta clínica no dia {{data}}, no período de ____ às ____ horas, para atendimento.\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'tcle_geral', tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento Livre e Esclarecido', texto: 'Eu, {{paciente}}, CPF {{cpf}}, declaro que fui devidamente informado(a) pelo(a) profissional {{profissional}} ({{cro}}) sobre o procedimento: {{procedimento}}.\n\nFui esclarecido(a) quanto aos objetivos, benefícios esperados, alternativas de tratamento, possíveis riscos, desconfortos e complicações, bem como sobre os cuidados necessários antes e após o procedimento. Tive a oportunidade de fazer perguntas, que foram respondidas de forma clara.\n\nEstou ciente de que os resultados podem variar de pessoa para pessoa e de que a Odontologia e a Estética não são ciências exatas, não havendo garantia de resultado específico.\n\nDeclaro que as informações prestadas na minha anamnese são verdadeiras e que não omiti dados sobre minha saúde.\n\nAssim, autorizo de forma livre e consciente a realização do procedimento.\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'tcle_toxina', tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Toxina Botulínica', texto: 'Eu, {{paciente}}, CPF {{cpf}}, autorizo o(a) profissional {{profissional}} ({{cro}}) a realizar aplicação de toxina botulínica.\n\nFui informado(a) que:\n• O efeito começa a aparecer entre 3 e 15 dias e tem duração média de 3 a 6 meses, variando conforme o organismo;\n• Podem ocorrer, de forma temporária: vermelhidão, pequenos hematomas, inchaço, dor de cabeça leve, sensação de peso e, mais raramente, queda de pálpebra ou assimetria;\n• Não devo deitar nas primeiras 4 horas, nem massagear a região, praticar atividade física intensa ou consumir bebida alcoólica nas primeiras 24 horas;\n• Não posso estar gestante ou amamentando, e informei todas as minhas condições de saúde e medicamentos em uso;\n• O retorno para avaliação é recomendado em aproximadamente 15 dias.\n\nProduto: ______________  Lote: ______________  Unidades: ______\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'tcle_preench', tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Preenchimento com Ácido Hialurônico', texto: 'Eu, {{paciente}}, CPF {{cpf}}, autorizo o(a) profissional {{profissional}} ({{cro}}) a realizar procedimento de preenchimento com ácido hialurônico na(s) região(ões): ______________________.\n\nFui informado(a) que:\n• É esperado inchaço, vermelhidão, sensibilidade e possíveis hematomas nos primeiros dias;\n• Complicações raras incluem nódulos, assimetria, infecção, reação inflamatória tardia e comprometimento vascular, que exigem contato imediato com a profissional;\n• A duração média do resultado é de 6 a 18 meses, conforme produto, região e organismo;\n• O ácido hialurônico pode ser dissolvido com enzima (hialuronidase), se necessário;\n• Devo evitar calor excessivo, atividade física intensa, maquiagem e manipulação da área nas primeiras 24 a 48 horas.\n\nProduto: ______________  Lote: ______________  Volume: ______ ml\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'tcle_clareamento', tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Clareamento Dental', texto: 'Eu, {{paciente}}, CPF {{cpf}}, autorizo a realização de clareamento dental pelo(a) profissional {{profissional}} ({{cro}}).\n\nFui informado(a) que pode ocorrer sensibilidade dental temporária e irritação gengival; que restaurações, coroas e facetas não mudam de cor; que o resultado varia conforme cada dente; e que devo evitar alimentos e bebidas com corantes (café, vinho tinto, açaí, refrigerantes escuros) e tabaco durante o tratamento.\n\nCor inicial: ______  Cor final: ______\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'imagem', tipo: 'Autorização', titulo: 'Autorização de Uso de Imagem e Tratamento de Dados (LGPD)', texto: 'Eu, {{paciente}}, CPF {{cpf}}, autorizo a {{clinica}} a coletar e armazenar meus dados pessoais e dados de saúde exclusivamente para fins de atendimento, prontuário, contato e acompanhamento clínico, nos termos da Lei nº 13.709/2018 (Lei Geral de Proteção de Dados).\n\n( ) AUTORIZO  ( ) NÃO AUTORIZO o registro fotográfico para documentação clínica do tratamento.\n( ) AUTORIZO  ( ) NÃO AUTORIZO o uso de fotografias de antes e depois em redes sociais e materiais de divulgação, sem identificação do meu nome, podendo revogar esta autorização a qualquer momento.\n\n{{cidade}}, {{data_extenso}}.' },
  { id: 'pos_toxina', tipo: 'Orientações', titulo: 'Orientações Pós-Procedimento — Toxina Botulínica', texto: 'Paciente: {{paciente}}   Data: {{data}}\n\n• Não deite nas próximas 4 horas;\n• Não massageie nem pressione a região tratada por 24 horas;\n• Evite atividade física intensa, sauna e bebida alcoólica por 24 horas;\n• Pode lavar o rosto normalmente e aplicar maquiagem após 4 horas;\n• O efeito inicia entre 3 e 15 dias;\n• Retorno para avaliação em 15 dias.\n\nEm caso de dúvidas, fale conosco: {{telefone}}.' },
  { id: 'pos_preench', tipo: 'Orientações', titulo: 'Orientações Pós-Procedimento — Preenchimento', texto: 'Paciente: {{paciente}}   Data: {{data}}\n\n• Faça compressas frias (protegidas com pano) nas primeiras 24 horas;\n• Evite calor intenso, sol, sauna e atividade física por 48 horas;\n• Não manipule nem massageie a região, salvo orientação;\n• Inchaço e pequenos hematomas são esperados e regridem em alguns dias;\n• SINAIS DE ALERTA: dor intensa, pele pálida ou arroxeada, manchas ou bolhas — entre em contato imediatamente: {{telefone}}.' },
  { id: 'pos_exodontia', tipo: 'Orientações', titulo: 'Orientações Pós-Operatórias — Extração', texto: 'Paciente: {{paciente}}   Data: {{data}}\n\n• Morda a gaze por 30 a 40 minutos;\n• Faça compressa de gelo por 20 minutos, com intervalos, nas primeiras 24 horas;\n• Alimentação líquida/pastosa e fria ou morna nas primeiras 24 a 48 horas;\n• Não faça bochechos vigorosos, não cuspa e não use canudo nas primeiras 24 horas;\n• Não fume e evite esforço físico por 3 dias;\n• Escove os dentes normalmente, com cuidado na região operada;\n• Tome a medicação conforme prescrito.\n\nEm caso de sangramento persistente, febre ou dor intensa: {{telefone}}.' },
  { id: 'contrato', tipo: 'Contrato', titulo: 'Contrato de Prestação de Serviços', texto: 'CONTRATANTE: {{paciente}}, CPF {{cpf}}.\nCONTRATADA: {{clinica}}, representada por {{profissional}} ({{cro}}).\n\nCLÁUSULA 1ª — OBJETO: prestação dos serviços de {{procedimento}}, conforme plano de tratamento apresentado e aceito pelo(a) CONTRATANTE.\n\nCLÁUSULA 2ª — VALOR E PAGAMENTO: R$ __________, a ser pago da seguinte forma: ______________________.\n\nCLÁUSULA 3ª — OBRIGAÇÕES DA CONTRATADA: executar os serviços com zelo, técnica adequada e materiais de qualidade, prestando as informações necessárias ao(à) CONTRATANTE.\n\nCLÁUSULA 4ª — OBRIGAÇÕES DO(A) CONTRATANTE: comparecer às consultas agendadas, seguir as orientações profissionais, informar alterações em sua saúde e efetuar os pagamentos nas datas acordadas.\n\nCLÁUSULA 5ª — FALTAS E REMARCAÇÕES: desmarcações devem ser comunicadas com no mínimo 24 horas de antecedência.\n\nCLÁUSULA 6ª — RESCISÃO: em caso de desistência, serão cobrados os procedimentos já realizados e materiais já adquiridos especificamente para o tratamento.\n\nCLÁUSULA 7ª — FORO: fica eleito o foro da comarca de {{cidade}} para dirimir eventuais controvérsias.\n\n{{cidade}}, {{data_extenso}}.' },
];

function seedProcedures() {
  const cores = { 'Odontologia': '#4a7bc8', 'Harmonização Orofacial': '#b48b58', 'Estética Facial': '#5f8d80', 'Estética Corporal': '#9b6bb3', 'Outros': '#8c7d77' };
  PROC_SEED.forEach(([categoria, nome, preco, custo, duracao, retornoDias]) => DB.put('procedures', { categoria, nome, preco, custo, duracao, retornoDias, cor: cores[categoria], ativo: true, descricao: '' }));
}

/* ================= Dados de demonstração ================= */
function loadDemo() {
  const t = todayISO();
  const nomes = [['Mariana Costa Lima', 'F', '1992-' + t.slice(5, 7) + '-14', 'Instagram'], ['Juliana Ferreira Alves', 'F', '1988-03-22', 'Indicação de paciente'], ['Carlos Eduardo Souza', 'M', '1979-11-05', 'Google'], ['Beatriz Nogueira', 'F', '1996-07-30', 'Instagram'], ['Ana Paula Monteiro', 'F', '1985-' + t.slice(5, 7) + '-' + String(Math.min(28, +t.slice(8) + 3)).padStart(2, '0'), 'Indicação de paciente'], ['Rafael Teixeira', 'M', '1990-01-18', 'Instagram'], ['Fernanda Ribeiro', 'F', '1983-09-09', 'WhatsApp'], ['Larissa Pinheiro', 'F', '1999-05-25', 'TikTok'], ['Patrícia Gomes', 'F', '1975-12-12', 'Passou em frente'], ['Gabriela Martins', 'F', '1994-04-02', 'Instagram'], ['Lucas Andrade', 'M', '1987-08-16', 'Google'], ['Camila Barbosa', 'F', '1991-06-28', 'Indicação de paciente']];
  const ps = nomes.map(([nome, sexo, nascimento, origem], i) => DB.put('patients', {
    nome, sexo, nascimento, origem, celular: maskPhone('9198' + String(1000000 + i * 73519).slice(0, 7)), email: norm(nome.split(' ')[0]) + '@email.com', cpf: '', ativo: true,
    endereco: { cidade: 'Belém', uf: 'PA', bairro: ['Umarizal', 'Nazaré', 'Batista Campos', 'Marco', 'Reduto'][i % 5] }, tags: i % 4 === 0 ? ['VIP', 'Harmonização'] : i % 3 === 0 ? ['Implante'] : [],
    criadoEm: addDays(t, -(200 - i * 14)), lgpd: true, usoImagem: i % 2 === 0, odontograma: i === 0 ? { 16: { faces: { O: 'carie' } }, 26: { faces: { O: 'restauracao', M: 'restauracao' } }, 36: { status: 'canal', faces: {} }, 46: { status: 'ausente', faces: {} }, 18: { status: 'extrair', faces: {} } } : {},
    anamnese: i === 0 ? { data: addDays(t, -60), r: { alergia: { v: 'S', d: 'Dipirona' }, medicamentos: { v: 'S', d: 'Anticoncepcional' }, toxinaPrev: { v: 'S', d: 'Há 1 ano' }, fototipo: { v: 'III — queima moderado, bronzeia gradual' } } } : null,
  }));
  const procs = DB.all('procedures'); const P = n => procs.find(p => p.nome.startsWith(n));
  const pick = ['Toxina botulínica — terço superior', 'Profilaxia', 'Preenchimento labial', 'Restauração em resina', 'Limpeza de pele', 'Clareamento em consultório', 'Consulta', 'Skinbooster', 'Bioestimulador'];
  const horas = ['08:30', '09:30', '10:30', '11:30', '14:00', '15:00', '16:00', '17:00'];
  for (let d = -45; d <= 14; d++) {
    const dia = addDays(t, d); const dw = parseISO(dia).getDay(); if (dw === 0) continue;
    const n = d === 0 ? 5 : (Math.abs(d * 7) % 3) + 1;
    for (let k = 0; k < n; k++) {
      const p = ps[(Math.abs(d) * 3 + k * 5) % ps.length]; const pr = P(pick[(Math.abs(d) + k) % pick.length]);
      const st = d < 0 ? (k % 7 === 3 ? 'Faltou' : 'Atendido') : d === 0 ? (k < 2 ? 'Atendido' : 'Confirmado') : (k % 2 ? 'Confirmado' : 'Agendado');
      const a = DB.put('appointments', { pacienteId: p.id, data: dia, hora: horas[(k * 2 + Math.abs(d)) % horas.length], duracao: pr.duracao, procedimentos: [pr.id], status: st, valor: pr.preco, obs: '' });
      if (st === 'Atendido') {
        DB.put('records', { pacienteId: p.id, data: dia, procedimentoId: pr.id, regiao: pr.categoria === 'Odontologia' ? 'Arcada completa' : 'Face', descricao: `${pr.nome} realizado sem intercorrências. Paciente orientado(a) quanto aos cuidados pós-procedimento.`, produtos: [], profissional: S().clinica.profissional, agendamentoId: a.id });
        DB.put('transactions', { tipo: 'receita', descricao: pr.nome, categoria: 'Procedimentos', valor: pr.preco, vencimento: dia, pagoEm: dia, forma: ['Pix', 'Cartão de crédito', 'Dinheiro', 'Cartão de débito'][k % 4], pacienteId: p.id, pacienteNome: p.nome });
      }
    }
  }
  for (let m = -5; m <= 0; m++) {
    const base = addMonths(t.slice(0, 8) + '05', m);
    [['Aluguel do consultório', 'Aluguel / Condomínio', 2800], ['Energia, internet e telefone', 'Água, luz, internet, telefone', 640], ['Materiais e insumos', 'Materiais e insumos', 1450 + Math.abs(m) * 120], ['Contador', 'Contador', 450], ['Impulsionamento Instagram', 'Marketing / Redes sociais', 400]].forEach(([descricao, categoria, valor], j) => {
      const venc = addDays(base, j * 3); const pago = venc <= t ? venc : null;
      DB.put('transactions', { tipo: 'despesa', descricao, categoria, valor, vencimento: venc, pagoEm: pago, forma: 'Pix' });
    });
    if (m < 0) DB.put('transactions', { tipo: 'receita', descricao: 'Procedimentos (mês)', categoria: 'Procedimentos', valor: 9000 + (m + 6) * 900, vencimento: addDays(base, 20), pagoEm: addDays(base, 20), forma: 'Pix' });
  }
  const b = DB.put('budgets', { pacienteId: ps[2].id, data: addDays(t, -3), validade: addDays(t, 27), status: 'Em aberto', itens: [{ procId: P('Implante').id, nome: P('Implante').nome, dente: '46', qtd: 1, valor: P('Implante').preco }, { procId: P('Coroa').id, nome: P('Coroa').nome, dente: '46', qtd: 1, valor: P('Coroa').preco }], desconto: 300, condicoes: 'Entrada + 6x sem juros no cartão', obs: '' });
  [0, 1, 2].forEach(i => DB.put('transactions', { tipo: 'receita', descricao: 'Plano de tratamento — parcela ' + (i + 1) + '/3', categoria: 'Procedimentos', valor: 800, vencimento: addMonths(t, i - 1), pagoEm: i === 0 ? addMonths(t, -1) : null, forma: 'Boleto', pacienteId: ps[1].id, pacienteNome: ps[1].nome, parcela: `${i + 1}/3` }));
  const prods = [['Toxina botulínica 100U', 'Toxina botulínica', 'frasco', 2, 890, [['TX2309A', addMonths(t, 8), 3], ['TX2311B', addMonths(t, 1).slice(0, 8) + '20', 1]]], ['Ácido hialurônico 1ml (lábios)', 'Ácido hialurônico', 'seringa', 3, 420, [['AH8812', addMonths(t, 14), 2]]], ['Bioestimulador (frasco)', 'Bioestimulador', 'frasco', 2, 780, [['BIO551', addMonths(t, 10), 4]]], ['Anestésico lidocaína 2% c/ epinefrina', 'Anestésicos', 'tubete', 50, 2.8, [['AN3321', addMonths(t, 11), 120]]], ['Resina composta A2', 'Materiais restauradores', 'seringa', 3, 95, [['RS7781', addMonths(t, 20), 5]]], ['Luvas de procedimento M', 'Descartáveis / EPI', 'caixa', 5, 38, [['', '', 3]]], ['Gel clareador 35%', 'Clareamento', 'kit', 2, 160, [['CL202', addDays(t, 25), 2]]], ['Protetor solar FPS 50', 'Dermocosméticos', 'unidade', 4, 45, [['', addMonths(t, 9), 6]]]];
  prods.forEach(([nome, categoria, unidade, minimo, custo, lotes]) => { const p = DB.put('products', { nome, categoria, unidade, minimo, custo, fornecedor: 'Distribuidora', lotes: [] }); lotes.forEach(([lote, validade, qtd]) => Stock.entrada(p.id, { qtd, lote, validade, custo, data: addDays(t, -30), obs: 'Estoque inicial' })); });
  const tox = P('Toxina botulínica — terço superior');
  [[ps[3], -112], [ps[6], -125], [ps[9], -98]].forEach(([p, d]) => { DB.put('appointments', { pacienteId: p.id, data: addDays(t, d), hora: '10:00', duracao: 45, procedimentos: [tox.id], status: 'Atendido', valor: tox.preco, obs: '' }); DB.put('records', { pacienteId: p.id, data: addDays(t, d), procedimentoId: tox.id, procedimentos: [tox.id], regiao: 'Terço superior', descricao: 'Aplicação de toxina botulínica em glabela, frontal e periorbicular. Sem intercorrências.', produtos: [] }); });
  DB.put('facemaps', { pacienteId: ps[0].id, data: addDays(t, -60), produto: 'Toxina botulínica 100U', lote: 'TX2309A', obs: 'Terço superior', pontos: [[150, 98, 4], [125, 104, 2], [175, 104, 2], [104, 112, 2], [196, 112, 2], [150, 130, 4], [132, 132, 4], [168, 132, 4], [84, 166, 4], [216, 166, 4]].map(([x, y, u]) => ({ x, y, u })) });
  DEMO_EXTRA.forEach(f => { try { f(ps, t); } catch (e) { console.error('demo', e); } });
}
