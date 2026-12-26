/* ================= Dados padrão ================= */
const STATUS_AG = ['Agendado', 'Confirmado', 'Em atendimento', 'Atendido', 'Faltou', 'Cancelado'];
const stCls = s => 'st-' + String(s || 'Agendado').split(' ')[0];
const CAT_PROC = ['Odontologia', 'Harmonização Orofacial', 'Estética Facial', 'Estética Corporal', 'Outros'];
const CAT_PROD = ['Toxina botulínica', 'Ácido hialurônico', 'Bioestimulador', 'Fios de PDO', 'Enzimas / Intradermoterapia', 'Anestésicos', 'Materiais restauradores', 'Materiais de moldagem / prótese', 'Clareamento', 'Descartáveis / EPI', 'Dermocosméticos', 'Medicamentos', 'Instrumentais', 'Outros'];
const UNIDADES = ['unidade', 'frasco', 'seringa', 'ampola', 'caixa', 'tubete', 'ml', 'g', 'U (unidades de toxina)', 'pacote', 'kit'];

/* Textos de WhatsApp que já vieram de fábrica (assinatura do texto). Se o que está gravado for um deles, ninguém mexeu:
   troca pelo atual. Mensagem escrita ou ajustada pela doutora não bate com a assinatura e fica como está. */
const MSG_ANTIGAS = { confirmacao: ['1u0rsu4'], lembrete: ['1vv33re'], aniversario: ['byh9ys'], retorno: ['11y4b68'], inativo: ['bom17a'], orcamento: ['1hlusyw'], cobranca: ['1whdcyt'], encaixe: ['cg2h0v'], remarcacao: ['18de9cc'],
  pos1: ['1vyaeec'], pos7: ['v71v1d'], faltou: ['1ltpuu5'], orcamentoParado: ['lvi9j2'], avaliacao: ['k3jyvp'], lead: ['1glu19c'], cuidar: ['z9gpkt'], indicacao: ['lvq7c5'] };
// apagar basta: sem texto próprio, o app usa o de fábrica
const msgsAtualizar = s => { if (s?.msgs) Object.entries(MSG_ANTIGAS).forEach(([k, l]) => { if (typeof s.msgs[k] === 'string' && l.includes(docFnv(s.msgs[k]))) delete s.msgs[k]; }); };

function defaultSettings() {
  const gravado = DB.get('settings', 'main'); docMesclarModelos(gravado); msgsAtualizar(gravado); // chamada por ensureSettings(): atualiza os textos de fábrica de quem já usa o app
  return {
    id: 'main', onboarding: false,
    clinica: { nome: 'Dra. Tássia Paes Leão', titulo: 'Dra.', profissional: 'Tássia Paes Leão', cro: 'CRO-PA 13958', especialidade: 'Cirurgiã-Dentista · Harmonização Orofacial · Estética & Clínico Geral', documento: '', telefone: '(91) 98945-8076', endereco: '', cidade: 'Belém/PA', email: '', instagram: '@dra.tassiapaes', logo: BRAND.simbolo, logoCompleto: BRAND.completo, assinatura: '' },
    agenda: { inicio: '08:00', fim: '19:00', slot: 30, duracao: 60, dias: [1, 2, 3, 4, 5, 6], semanaInicio: 1 },
    msgs: { ...AG_MSG,
      // sem nome de procedimento: a mensagem pode ser lida por outra pessoa na tela do celular
      encaixe: 'Olá, {{nome}}! Aqui é da equipe {{clinica}}. Abriu um horário: {{data}}, às {{hora}}. Quer aproveitar? É só responder por aqui que eu reservo para você.',
      remarcacao: 'Olá, {{nome}}! Aqui é da equipe {{clinica}}. Seu horário mudou para: {{data}}, às {{hora}}. Podemos confirmar?',
      confirmacao: 'Olá, {{nome}}! 😊 Aqui é da equipe {{clinica}}. Posso confirmar o seu horário? {{data}}, às {{hora}}. Responda SIM para confirmar ou me avise se precisar mudar.',
      lembrete: 'Oi, {{nome}}! Aqui é da equipe {{clinica}}. Passando para lembrar do seu horário: {{data}}, às {{hora}}. Se precisar remarcar, é só responder por aqui.',
      aniversario: 'Feliz aniversário, {{nome}}! 🎉 Que o seu novo ano tenha saúde, alegria e muitos motivos para sorrir. Um abraço da equipe {{clinica}}.',
      retorno: 'Oi, {{nome}}! Aqui é da equipe {{clinica}}. Está na época do seu retorno: a última vez foi em {{ultima}}. Quer que eu veja um horário para você?',
      inativo: 'Oi, {{nome}}! Aqui é da equipe {{clinica}}. Faz um tempo que você não vem ao consultório. Se quiser marcar uma avaliação, é só responder por aqui que eu vejo um horário para você.',
      orcamento: 'Olá, {{nome}}! Aqui é da equipe {{clinica}}. Este é o resumo do seu plano de tratamento:\n\n{{itens}}\n\n*Total: {{total}}*\n{{condicoes}}\nValidade: {{validade}}.\nSe ficar alguma dúvida, é só perguntar por aqui.',
      cobranca: 'Olá, {{nome}}! Aqui é da equipe {{clinica}}. Passando para lembrar do pagamento de {{valor}}, com vencimento em {{vencimento}}. Se já pagou, desconsidere esta mensagem. Obrigada!',
    },
    formas: [{ nome: 'Pix', taxa: 0 }, { nome: 'Dinheiro', taxa: 0 }, { nome: 'Cartão de débito', taxa: 1.5 }, { nome: 'Cartão de crédito', taxa: 3.5 }, { nome: 'Crédito parcelado', taxa: 6 }, { nome: 'Transferência', taxa: 0 }, { nome: 'Boleto', taxa: 0 }],
    catReceita: ['Procedimentos', 'Venda de produtos', 'Pacotes / Sessões', 'Outros'],
    catDespesa: ['Aluguel / Condomínio', 'Materiais e insumos', 'Laboratório de prótese', 'Funcionários / Comissões', 'Impostos e taxas', 'Marketing / Redes sociais', 'Água, luz, internet, telefone', 'Equipamentos', 'Manutenção', 'Contador', 'Cursos e congressos', 'Pró-labore', 'Outros'],
    tags: ['VIP', 'Harmonização', 'Implante', 'Ortodontia', 'Pacote estética', 'Paciente sensível', 'Indicação'],
    origens: ['Instagram', 'Indicação de paciente', 'Google', 'WhatsApp', 'Facebook', 'TikTok', 'Passou em frente', 'Convênio', 'Outro'],
    docs: clone(DOC_TEMPLATES), docsVersao: DOC_VERSAO,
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
  ['Odontologia', 'Atendimento de urgência', 250, 20, 45, 7],
  ['Odontologia', 'Aparelho ortodôntico — instalação', 900, 300, 90, 30],
  ['Odontologia', 'Aparelho ortodôntico — manutenção', 180, 20, 30, 30],
  ['Odontologia', 'Prótese total (dentadura)', 1800, 500, 60, 180],
  ['Odontologia', 'Prótese parcial removível', 1600, 500, 60, 180],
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
    ['neuromuscular', 'Tem doença dos nervos ou dos músculos (miastenia gravis, síndrome de Lambert-Eaton, esclerose lateral amiotrófica)?', 'yn'],
    ['herpes', 'Herpes labial recorrente?', 'yn'], ['queloide', 'Tendência a queloide / cicatrização difícil?', 'yn'],
    ['isotretinoina', 'Usou isotretinoína (Roacutan) nos últimos 6 meses?', 'yn'], ['acidos', 'Usa ácidos ou retinoides na pele?', 'yn'],
    ['sol', 'Exposição solar frequente? Usa protetor solar?', 'yn'], ['skincare', 'Rotina de cuidados com a pele (skincare)', 'text'],
  ],
};

/* ---------- Modelos de documentos ----------
   {{variavel}} é preenchida pelo app; [[Campo]] a doutora preenche; [[*Campo]] é opcional;
   [[Campo: A | B]] é escolha; [[?Campo: A | B]] sai no papel como ( ) A  ( ) B, com X na opção escolhida.
   Ids são fixos: a mesma mescla feita em dois aparelhos dá o mesmo resultado. */
const DOC_GRUPOS = ['Receitas, atestados e pedidos', 'Consentimento · Estética', 'Consentimento · Odontologia', 'Contratos', 'Autorizações e privacidade', 'Orientações ao paciente', 'Acompanhamento do tratamento', 'Meus modelos'];
const DOC_FIM = '\n\n{{cidade}}, {{data_extenso}}.';
// o termo é assinado antes: o que só se sabe na hora da aplicação fica no prontuário, não aqui
const DOC_REG = 'O produto, a marca, o lote, a validade e a quantidade usados são anotados no meu prontuário no dia da aplicação, porque só então são conhecidos. Posso pedir essas informações quando quiser.';
const docTermo = o => {
  const li = a => a.map(x => '• ' + x + ';').join('\n').replace(/;$/, '.');
  const blocos = [
    ['O QUE É O PROCEDIMENTO', o.oque],
    ['O QUE ESPERAR DO RESULTADO', o.esperar + '\n\nCada organismo responde de um jeito. Não recebi promessa nem garantia de um resultado específico.'],
    ['OUTRAS OPÇÕES', o.opcoes],
    ['RISCOS E DESCONFORTOS', 'Mais comuns e, em geral, passageiros:\n' + li(o.comuns) + '\n\nMenos comuns:\n' + li(o.incomuns) + '\n\nRaros, mas importantes:\n' + li(o.raros) + '\n\nSe houver uma complicação, podem ser necessários medicamentos, retornos, outros procedimentos ou encaminhamento a outro serviço.'],
    ['O QUE PRECISO INFORMAR ANTES', o.informar + ' Confirmo que contei à profissional o que sei sobre minha saúde e que vou avisar se algo mudar.'],
    ['CUIDADOS QUE DEPENDEM DE MIM', li(o.cuidados)],
    ['QUANDO PROCURAR ATENDIMENTO SEM DEMORA', o.alerta + ' Contato do consultório: {{telefone}}. Se eu não conseguir falar com o consultório e o sintoma for intenso, devo procurar um serviço de urgência.'],
    ...(o.registro ? [['DADOS DESTE PROCEDIMENTO', o.registro]] : []),
    ['MEUS DIREITOS', li(['Posso fazer perguntas antes, durante e depois do tratamento', 'Posso desistir ou retirar este consentimento a qualquer momento, sem precisar me justificar e sem prejuízo do meu atendimento. Se o procedimento já tiver começado, a interrupção será feita da forma mais segura possível', 'A retirada do consentimento não desfaz o que já foi realizado', 'Posso receber uma cópia deste termo e pedir acesso ao meu prontuário', 'Este termo não autoriza a divulgação da minha imagem e não retira nenhum direito que a lei me garante'])],
    ['DÚVIDAS', 'Dúvidas que apresentei e respostas que recebi:\n[[*Dúvidas e respostas]]'],
    ['MINHA DECISÃO', 'Li este termo, ou ele foi lido para mim, tive tempo para pensar e pude perguntar o que quis. De forma livre, autorizo {{profissional_art}} a realizar o procedimento descrito acima.'],
  ];
  return '{{identificacao}} declaro que conversei com {{profissional_art}} ({{cro}}) sobre o procedimento abaixo e que recebi estas informações em linguagem que compreendi.\n\n' + blocos.map(([t, x], i) => `${i + 1}. ${t}\n${x}`).join('\n\n') + DOC_FIM;
};
const DOC_TEMPLATES = [
  /* ===== Receitas, atestados e pedidos ===== */
  { id: 'receita', grupo: 0, tipo: 'Receituário', titulo: 'Receituário', texto: 'Paciente: {{paciente}}\n{{endereco_linha}}\n\n{{itens}}\n\n[[*Orientações ao paciente]]' + DOC_FIM },
  { id: 'atestado', grupo: 0, tipo: 'Atestado', titulo: 'Atestado', texto: 'Atesto, para os devidos fins, que {{paciente_cpf}} esteve sob meus cuidados profissionais no dia {{data}}, das [[Hora de início]] às [[Hora de término]], para atendimento odontológico.\n\nEm razão do atendimento, necessita de afastamento de suas atividades por [[Dias de afastamento]] dia(s), a contar desta data.\n{{cid_linha}}\n[[*Observações]]' + DOC_FIM },
  { id: 'comparecimento', grupo: 0, tipo: 'Declaração', titulo: 'Declaração de Comparecimento', texto: 'Declaro, para os devidos fins, que {{paciente_cpf}} compareceu a este consultório no dia {{data}}, das [[Hora de chegada]] às [[Hora de saída]], para atendimento.\n\nEsta declaração informa apenas o comparecimento e não representa atestado de afastamento.' + DOC_FIM },
  { id: 'acompanhante', grupo: 0, tipo: 'Declaração', titulo: 'Declaração de Acompanhante', texto: 'Declaro, para os devidos fins, que [[Nome do acompanhante]], CPF [[CPF do acompanhante]], esteve neste consultório no dia {{data}}, das [[Hora de chegada]] às [[Hora de saída]], acompanhando {{paciente}} durante o atendimento.' + DOC_FIM },
  { id: 'exames', grupo: 0, tipo: 'Outro', titulo: 'Solicitação de Exames', texto: 'Paciente: {{paciente}}{{nascimento_linha}}\n\nSolicito a realização dos exames abaixo:\n\n[[Exames solicitados]]\n\nRegião ou dentes de interesse: [[*Região ou dentes]]\n\nObjetivo do exame: [[*Objetivo do exame]]\n\nPeço que as imagens e o laudo sejam entregues ao paciente ou enviados a este consultório.' + DOC_FIM },
  { id: 'encaminhamento', grupo: 0, tipo: 'Outro', titulo: 'Encaminhamento', texto: 'Ao(À) colega [[Profissional ou especialidade]]\n\nEncaminho {{paciente_nasc}} para avaliação e conduta.\n\nMOTIVO DO ENCAMINHAMENTO\n[[Motivo do encaminhamento]]\n\nTRATAMENTO REALIZADO ATÉ AQUI\n[[*Tratamento realizado]]\n\nINFORMAÇÕES DE SAÚDE RELEVANTES\n[[*Informações de saúde relevantes]]\n\nAgradeço a atenção e fico à disposição pelo telefone {{telefone}}. Peço, se possível, um breve retorno sobre a conduta adotada.' + DOC_FIM },

  /* ===== Consentimento · Estética ===== */
  { id: 'tcle_toxina', grupo: 1, assina: 1, chaves: ['toxina', 'botox'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Toxina Botulínica', texto: docTermo({
    oque: 'Aplicação de toxina botulínica, por meio de injeções com agulha fina, em músculos escolhidos na avaliação. A substância reduz por um tempo a força de contração desses músculos. Pode ser usada para suavizar linhas de expressão, no sorriso gengival ou no músculo masseter, conforme o caso.',
    esperar: 'O efeito aparece aos poucos, em geral entre 3 e 15 dias, e é temporário: dura em média de 3 a 6 meses. Linhas que já existem com o rosto em repouso podem não desaparecer. Pode ser necessário um retorno para reavaliação.',
    opcoes: 'Não realizar o procedimento; cuidados com a pele; outros procedimentos estéticos, como preenchimento ou tratamentos de superfície da pele; no caso de apertamento dos dentes, placa oclusal e acompanhamento. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor leve, vermelhidão e inchaço nos pontos de aplicação', 'Pequenos hematomas', 'Dor de cabeça e sensação de peso na região'],
    incomuns: ['Assimetria, efeito menor ou maior do que o esperado', 'Queda temporária da pálpebra ou da sobrancelha', 'Olho seco, lacrimejamento ou visão dupla', 'Alteração temporária do sorriso, da fala ou da força para mastigar, conforme a região tratada', 'Ausência de resposta ao produto'],
    raros: ['Reação alérgica', 'Infecção', 'Efeito à distância do ponto de aplicação, com fraqueza muscular ou dificuldade para engolir, falar ou respirar, situação que exige atendimento de urgência'],
    informar: 'Gravidez, suspeita de gravidez ou amamentação; doenças neuromusculares, como miastenia; alergias; infecção ou ferida na região; uso de antibióticos, anticoagulantes ou relaxantes musculares; aplicações anteriores de toxina e a data da última.',
    cuidados: ['Não deitar nas primeiras 4 horas', 'Não massagear nem pressionar a região no período indicado pela profissional', 'Evitar exercício intenso, calor excessivo e bebida alcoólica nas primeiras 24 horas', 'Comparecer ao retorno combinado'],
    alerta: 'Dificuldade para engolir, falar ou respirar, fraqueza muscular, alteração da visão ou sinais de alergia (inchaço, coceira pelo corpo, falta de ar).',
    registro: 'Regiões combinadas: [[Regiões combinadas]]\nProduto previsto: [[*Produto previsto]]\n\n' + DOC_REG }) },
  { id: 'tcle_preench', grupo: 1, assina: 1, chaves: ['preenchimento', 'rinomodela', 'hialuronico', 'skinbooster', 'olheira'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Preenchimento com Ácido Hialurônico', texto: docTermo({
    oque: 'Injeção de gel de ácido hialurônico, com agulha ou cânula, para repor volume, hidratar ou dar contorno à região combinada na avaliação. Pode ser usado anestésico local.',
    esperar: 'O resultado inicial é visível logo após a aplicação, mas o inchaço dos primeiros dias altera a aparência. O produto é absorvido com o tempo; a duração média é de 6 a 18 meses e varia conforme o produto, a região e o organismo. Pode ser necessária mais de uma sessão ou um ajuste.',
    opcoes: 'Não realizar o procedimento; bioestimuladores de colágeno; fios; cirurgia plástica; cuidados com a pele. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor, vermelhidão, inchaço e sensibilidade no local', 'Hematomas', 'Pequenas irregularidades ao toque nos primeiros dias'],
    incomuns: ['Assimetria, excesso ou falta de volume', 'Nódulos, ondulações ou coloração azulada sob a pele', 'Deslocamento do produto', 'Reativação de herpes labial', 'Inchaço ou inflamação tardios, que podem surgir semanas ou meses depois'],
    raros: ['Infecção e granuloma', 'Reação alérgica', 'Obstrução de um vaso sanguíneo pelo produto, que pode causar ferida, perda de tecido e cicatriz', 'Alteração ou perda da visão e, muito raramente, acidente vascular cerebral, que podem ser permanentes'],
    informar: 'Gravidez ou amamentação; doenças autoimunes; alergias; herpes labial; tendência a queloide; infecção na região; uso de anticoagulantes; vacinas ou tratamento dentário recentes; preenchimentos anteriores, inclusive PMMA ou produto que não sei identificar.',
    cuidados: ['Não massagear nem pressionar a área, salvo orientação da profissional', 'Evitar maquiagem no local, exercício intenso, calor excessivo e bebida alcoólica nas primeiras 24 a 48 horas', 'Comparecer ao retorno combinado', 'Avisar sobre o preenchimento antes de outros procedimentos na mesma região'],
    alerta: 'Dor forte ou que aumenta, pele muito pálida, arroxeada ou com aspecto de rede, bolhas, qualquer alteração da visão, fraqueza em um lado do corpo, febre ou pus. Nesses casos o tempo é decisivo. Se necessário, o ácido hialurônico pode ser dissolvido com a enzima hialuronidase, que também tem riscos, entre eles alergia.',
    registro: 'Regiões combinadas: [[Regiões combinadas]]\nProduto previsto: [[*Produto previsto]]\n\n' + DOC_REG }) },
  { id: 'tcle_bio', grupo: 1, assina: 1, chaves: ['bioestimulador', 'colageno'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Bioestimulador de Colágeno', texto: docTermo({
    oque: 'Injeção de uma substância que estimula o próprio organismo a produzir colágeno, com o objetivo de melhorar a firmeza e a qualidade da pele. A aplicação é feita com agulha ou cânula e pode usar anestésico local.',
    esperar: 'O efeito é gradual e costuma ser percebido ao longo de semanas a meses. O volume visto logo após a aplicação vem, em parte, do líquido usado e desaparece em poucos dias. Podem ser necessárias mais sessões. A duração varia conforme o produto e o organismo.',
    opcoes: 'Não realizar o procedimento; ácido hialurônico; fios; tecnologias para flacidez; cirurgia; cuidados com a pele. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor, vermelhidão, inchaço e hematomas', 'Sensibilidade na região por alguns dias'],
    incomuns: ['Assimetria ou resposta menor do que a esperada', 'Nódulos ou caroços, visíveis ou só percebidos ao toque', 'Inflamação tardia'],
    raros: ['Infecção e granuloma', 'Reação alérgica', 'Obstrução de um vaso sanguíneo, com ferida, perda de tecido, cicatriz ou perda da visão, que podem ser permanentes'],
    informar: 'Gravidez ou amamentação; doenças autoimunes ou inflamatórias; tendência a queloide; alergias; infecção na região; uso de anticoagulantes, corticoides ou imunossupressores; preenchimentos anteriores, inclusive PMMA ou produto que não sei identificar.',
    cuidados: ['Fazer massagem somente se a profissional orientar, do modo e pelo tempo indicados', 'Evitar exercício intenso, calor excessivo e exposição ao sol no período orientado', 'Comparecer às sessões e aos retornos combinados'],
    alerta: 'Dor forte ou que aumenta, pele muito pálida ou arroxeada, bolhas, alteração da visão, febre, pus ou caroço que cresce. Fui informado(a) de que os bioestimuladores não são dissolvidos pela hialuronidase como o ácido hialurônico e de que a reversão de um efeito indesejado pode ser limitada.',
    registro: 'Regiões combinadas: [[Regiões combinadas]]\nProduto previsto: [[*Produto previsto]]\n\n' + DOC_REG }) },
  { id: 'tcle_fios', grupo: 1, assina: 1, chaves: ['fios', 'pdo'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Fios de Sustentação ou Estímulo', texto: docTermo({
    oque: 'Colocação de fios absorvíveis sob a pele, com agulha ou cânula e anestesia local, para estimular colágeno ou reposicionar levemente os tecidos, conforme o tipo de fio escolhido.',
    esperar: 'A melhora costuma ser discreta e temporária. O procedimento não substitui uma cirurgia. Parte do efeito aparece ao longo das semanas. Repuxamento e pequenas ondulações podem existir nos primeiros dias.',
    opcoes: 'Não realizar o procedimento; bioestimuladores; ácido hialurônico; tecnologias para flacidez; cirurgia plástica. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor, inchaço, vermelhidão e hematomas', 'Sensação de repuxamento, principalmente ao abrir a boca ou mastigar', 'Pequenas ondulações na pele'],
    incomuns: ['Assimetria', 'Fio visível, palpável ou que se desloca', 'Saída da ponta do fio pela pele', 'Marcas nos pontos de entrada'],
    raros: ['Infecção, com necessidade de retirar o fio', 'Lesão de nervo, vaso sanguíneo ou glândula, com alteração temporária ou permanente de sensibilidade ou de movimento', 'Reação alérgica ou granuloma', 'Cicatriz ou depressão persistente'],
    informar: 'Gravidez ou amamentação; doenças autoimunes; problemas de coagulação ou uso de anticoagulante; tendência a queloide; infecção na região; alergia a anestésicos; preenchimentos ou fios anteriores.',
    cuidados: ['Evitar abrir demais a boca, mastigar alimentos duros e massagear o rosto no período orientado', 'Dormir com a cabeça elevada, conforme orientação', 'Evitar exercício intenso e calor excessivo no período orientado', 'Não puxar nem cortar um fio que apareça: entrar em contato com o consultório'],
    alerta: 'Dor que aumenta, febre, pus, vermelhidão que se espalha, inchaço intenso, sangramento que não para ou dificuldade para movimentar o rosto.',
    registro: 'Regiões combinadas: [[Regiões combinadas]]\nTipo de fio previsto: [[*Tipo de fio previsto]]\n\n' + DOC_REG }) },
  { id: 'tcle_enzimas', grupo: 1, assina: 1, chaves: ['enzima', 'papada', 'lipo'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Aplicação de Enzimas (gordura localizada)', texto: docTermo({
    oque: 'Injeção de substâncias na camada de gordura da região combinada, com o objetivo de reduzir gordura localizada. O tratamento costuma ser dividido em sessões.',
    esperar: 'A redução é gradual e varia de pessoa para pessoa. O procedimento não trata obesidade nem substitui alimentação adequada, atividade física ou cirurgia. A flacidez pode continuar ou ficar mais visível.',
    opcoes: 'Não realizar o procedimento; mudança de hábitos; tecnologias para gordura localizada; cirurgia. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor, ardor, vermelhidão e inchaço, que pode ser intenso nos primeiros dias', 'Hematomas', 'Dormência ou endurecimento temporário da região'],
    incomuns: ['Assimetria ou irregularidades', 'Nódulos', 'Manchas na pele', 'Pouca ou nenhuma resposta'],
    raros: ['Reação alérgica', 'Infecção', 'Ferida ou perda de tecido, com cicatriz', 'Lesão de nervo, com alteração do sorriso ou da sensibilidade; na papada, dificuldade temporária para engolir'],
    informar: 'Gravidez ou amamentação; alergias; diabetes; doenças do fígado, dos rins, do coração ou da tireoide; problemas de coagulação ou uso de anticoagulante; infecção na região; cirurgias ou procedimentos anteriores no local.',
    cuidados: ['Seguir as orientações sobre compressas, massagem e uso de faixa, se indicados', 'Evitar exercício intenso, calor e sol na região no período orientado', 'Respeitar o intervalo entre as sessões'],
    alerta: 'Dor muito forte, ferida, pele escura ou esbranquiçada, febre, pus, falta de ar, dificuldade para engolir ou inchaço nos lábios e nos olhos.',
    registro: 'Região combinada: [[Região combinada]]\nProduto previsto: [[*Produto previsto]]\nSessões previstas: [[*Número de sessões previstas]]\n\n' + DOC_REG }) },
  { id: 'tcle_pele', grupo: 1, assina: 1, chaves: ['peeling', 'microagulhamento'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Peeling Químico ou Microagulhamento', texto: docTermo({
    oque: 'Tratamento da superfície da pele. No peeling, uma substância provoca renovação controlada da pele. No microagulhamento, agulhas muito finas fazem microperfurações que estimulam a renovação e o colágeno. Procedimento escolhido: [[Procedimento: peeling químico | microagulhamento | peeling e microagulhamento]].',
    esperar: 'A melhora da textura, das manchas ou das cicatrizes é gradual e costuma pedir mais de uma sessão. Manchas podem voltar ou piorar, principalmente com exposição ao sol.',
    opcoes: 'Não realizar o procedimento; cuidados diários e protetor solar; outros tratamentos de pele; avaliação com dermatologista. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Ardor, vermelhidão e inchaço', 'Ressecamento e descamação', 'Pele sensível por alguns dias'],
    incomuns: ['Manchas mais claras ou mais escuras', 'Reativação de herpes', 'Acne ou irritação prolongada'],
    raros: ['Infecção', 'Queimadura, ferida e cicatriz', 'Reação alérgica'],
    informar: 'Gravidez ou amamentação; uso atual ou recente de isotretinoína; uso de ácidos na pele; herpes; tendência a queloide; doenças de pele; exposição recente ao sol ou bronzeamento; alergias.',
    cuidados: ['Usar protetor solar e evitar sol no período orientado', 'Não puxar a pele que descama', 'Usar somente os produtos orientados', 'Evitar calor, piscina, mar e exercício intenso no período orientado'],
    alerta: 'Dor forte, bolhas, feridas, pus, febre, mancha que surge de repente ou inchaço no rosto com falta de ar.',
    registro: 'Regiões combinadas: [[Regiões combinadas]]\nProduto ou técnica prevista: [[*Produto ou técnica prevista]]\n\nO produto, o lote e a concentração ou profundidade usados são anotados no meu prontuário no dia do procedimento. Posso pedir essas informações quando quiser.' }) },

  /* ===== Consentimento · Odontologia ===== */
  { id: 'tcle_geral', grupo: 2, assina: 1, tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento Livre e Esclarecido', texto: '{{identificacao}} declaro que conversei com {{profissional_art}} ({{cro}}) sobre este procedimento: {{procedimento}}. Recebi as informações abaixo em linguagem que compreendi.\n\n1. O QUE É O PROCEDIMENTO\n[[Descrição do procedimento]]\n\n2. O QUE ESPERAR DO RESULTADO\n[[Benefícios esperados e limites]]\nCada organismo responde de um jeito. Não recebi promessa nem garantia de um resultado específico.\n\n3. OUTRAS OPÇÕES\n[[Alternativas, inclusive não tratar]]\n\n4. RISCOS E DESCONFORTOS\n[[Riscos comuns, incomuns e raros]]\nSe houver uma complicação, podem ser necessários medicamentos, retornos, outros procedimentos ou encaminhamento a outro serviço.\n\n5. CUIDADOS QUE DEPENDEM DE MIM\n[[Cuidados antes e depois]]\nConfirmo que contei à profissional o que sei sobre minha saúde e que vou avisar se algo mudar. Em caso de sintoma fora do esperado, devo ligar para {{telefone}} ou, se for intenso, procurar um serviço de urgência.\n\n6. MEUS DIREITOS\n• Posso fazer perguntas antes, durante e depois do tratamento;\n• Posso desistir ou retirar este consentimento a qualquer momento, sem precisar me justificar e sem prejuízo do meu atendimento. Se o procedimento já tiver começado, a interrupção será feita da forma mais segura possível;\n• A retirada do consentimento não desfaz o que já foi realizado;\n• Posso receber uma cópia deste termo e pedir acesso ao meu prontuário;\n• Este termo não autoriza a divulgação da minha imagem e não retira nenhum direito que a lei me garante.\n\n7. DÚVIDAS\nDúvidas que apresentei e respostas que recebi:\n[[*Dúvidas e respostas]]\n\n8. MINHA DECISÃO\nLi este termo, ou ele foi lido para mim, tive tempo para pensar e pude perguntar o que quis. De forma livre, autorizo a realização do procedimento.' + DOC_FIM },
  { id: 'tcle_exodontia', grupo: 2, assina: 1, chaves: ['extracao', 'exodontia', 'siso'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Extração Dentária', texto: docTermo({
    oque: 'Retirada do(s) dente(s) [[Dente(s)]], com anestesia local. Pode ser preciso cortar a gengiva, remover um pouco de osso, dividir o dente e dar pontos. O motivo da indicação foi: [[Motivo da indicação]].',
    esperar: 'O objetivo é remover o dente que não pode ou não deve ser mantido. A extração é definitiva. A falta do dente pode exigir reposição por implante ou prótese, que não está incluída neste termo.',
    opcoes: 'Não extrair e acompanhar; tratamento de canal, restauração, coroa ou tratamento da gengiva, quando possíveis no meu caso. Os riscos de não tratar, como dor, infecção e perda de osso, também foram explicados.',
    comuns: ['Dor, inchaço e hematoma', 'Dificuldade para abrir a boca por alguns dias', 'Pequeno sangramento nas primeiras horas'],
    incomuns: ['Sangramento prolongado ou infecção', 'Alveolite, que é uma inflamação dolorosa no local da extração', 'Permanência de um fragmento de raiz, quando retirá-lo traz mais risco do que mantê-lo', 'Dano a dente vizinho, restauração ou prótese', 'Comunicação entre a boca e o seio maxilar, em dentes superiores'],
    raros: ['Dormência ou alteração de sensibilidade no lábio, no queixo ou na língua, temporária ou permanente', 'Fratura do osso', 'Reação ao anestésico', 'Dificuldade de cicatrização do osso, em especial em quem usa ou já usou certos medicamentos para osteoporose ou câncer, ou fez radioterapia na região'],
    informar: 'Uso de anticoagulantes; medicamentos para osteoporose ou câncer, mesmo no passado; radioterapia; doenças do coração, diabetes ou problemas de coagulação; alergias; gravidez ou suspeita. Não devo suspender nenhum medicamento por conta própria.',
    cuidados: ['Morder a gaze pelo tempo orientado', 'Não fumar, não cuspir com força, não fazer bochecho vigoroso e não usar canudo nas primeiras 24 horas, ou pelo tempo orientado', 'Alimentar-me com comida fria ou morna e macia nos primeiros dias', 'Repousar, tomar a medicação como prescrita e voltar para retirar os pontos, se houver'],
    alerta: 'Sangramento que não para com compressão, febre, inchaço que aumenta depois do terceiro dia, dor forte que piora, dificuldade para engolir ou respirar, ou dormência que persiste.' }) },
  { id: 'tcle_implante', grupo: 2, assina: 1, chaves: ['implante'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Implante Dentário', texto: docTermo({
    oque: 'Colocação cirúrgica de implante(s), que são pinos fixados no osso, na região [[Região ou dentes]], com anestesia local. Depois da cicatrização, o implante recebe uma prótese. Em alguns casos é necessário enxerto de osso ou de gengiva. Neste planejamento: [[Enxerto: sem previsão de enxerto | com previsão de enxerto | a definir durante a cirurgia]].',
    esperar: 'O objetivo é repor o dente perdido. O tempo entre a cirurgia e a prótese costuma ser de meses e pode mudar conforme a cicatrização. O implante pode não se unir ao osso. O planejamento pode mudar se, durante a cirurgia, o osso não tiver as condições esperadas.',
    opcoes: 'Não repor o dente; prótese removível; prótese fixa apoiada nos dentes vizinhos. As vantagens, limites e custos de cada opção para o meu caso foram explicados.',
    comuns: ['Dor, inchaço e hematoma', 'Pequeno sangramento nas primeiras horas', 'Desconforto para mastigar nos primeiros dias'],
    incomuns: ['Infecção ou abertura dos pontos', 'Falta de união do implante ao osso, com necessidade de remoção', 'Retração da gengiva ou exposição de parte do implante', 'Comunicação com o seio maxilar', 'Afrouxamento ou fratura de parafuso ou da prótese'],
    raros: ['Dormência ou alteração de sensibilidade no lábio, no queixo ou na língua, temporária ou permanente', 'Dano a dente vizinho', 'Fratura do osso ou do implante', 'Reação ao anestésico'],
    informar: 'Cigarro; diabetes; medicamentos para osteoporose ou câncer, mesmo no passado; radioterapia; anticoagulantes; doenças da gengiva; apertamento dos dentes; alergias; gravidez ou suspeita.',
    cuidados: ['Não fumar no período orientado: o cigarro aumenta o risco de perda do implante', 'Seguir a dieta, a higiene e a medicação orientadas', 'Não usar prótese sobre a região sem autorização da profissional', 'Fazer higiene diária e manutenção periódica por toda a vida do implante'],
    alerta: 'Sangramento que não para, febre, pus, dor que piora depois de alguns dias, implante com mobilidade ou dormência que persiste depois do efeito da anestesia.',
    registro: 'Implante previsto (marca e modelo): [[*Marca e modelo do implante]]\n\nA marca, o modelo e o lote do implante usado são anotados no meu prontuário no dia da cirurgia. Posso pedir essas informações quando quiser.' }) },
  { id: 'tcle_endo', grupo: 2, assina: 1, chaves: ['canal', 'endodontia'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Tratamento de Canal', texto: docTermo({
    oque: 'Tratamento de canal do dente [[Dente]]. Com anestesia local, a parte interna do dente é limpa, desinfetada e preenchida. Pode exigir uma ou mais sessões e novas radiografias.',
    esperar: 'O objetivo é controlar a infecção ou a inflamação e manter o dente na boca. O dente ainda precisará de restauração definitiva ou coroa, que é um tratamento separado. Mesmo com técnica adequada, a infecção pode persistir ou voltar.',
    opcoes: 'Não tratar, com risco de dor, infecção e perda do dente; extrair o dente, com ou sem reposição. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor ou sensibilidade ao morder por alguns dias', 'Desconforto por ficar com a boca aberta', 'Soltura do curativo entre as sessões'],
    incomuns: ['Dor forte ou inchaço entre as sessões', 'Fratura de instrumento dentro do canal', 'Canal calcificado, curvo ou de difícil acesso, que não pode ser tratado por completo', 'Escurecimento do dente', 'Necessidade de retratamento ou cirurgia'],
    raros: ['Perfuração ou fratura da raiz, com possível perda do dente', 'Alteração de sensibilidade na região', 'Reação ao anestésico ou aos produtos usados'],
    informar: 'Alergias, inclusive a látex; doenças do coração; problemas de coagulação; medicamentos em uso; gravidez ou suspeita.',
    cuidados: ['Não mastigar alimentos duros com o dente até a restauração definitiva', 'Não faltar às sessões: interromper o tratamento pode causar infecção e perda do dente', 'Fazer a restauração definitiva no prazo orientado', 'Voltar para os controles com radiografia'],
    alerta: 'Dor forte que não melhora com a medicação orientada, inchaço no rosto, febre, dificuldade para abrir a boca, engolir ou respirar, ou perda do curativo.' }) },
  { id: 'tcle_clareamento', grupo: 2, assina: 1, chaves: ['clareamento'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Clareamento Dental', texto: docTermo({
    oque: 'Aplicação de gel clareador nos dentes. Técnica escolhida: [[Técnica: no consultório | caseira, com moldeira | combinada]].',
    esperar: 'O grau de clareamento varia conforme o dente, a idade e a causa do escurecimento, e não é possível prever uma cor exata. O efeito diminui com o tempo e pode exigir manutenção. Restaurações, facetas, coroas e próteses não mudam de cor e talvez precisem ser trocadas, com custo separado.',
    opcoes: 'Não realizar o procedimento; limpeza profissional; restaurações, facetas ou coroas, quando indicadas. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Sensibilidade nos dentes durante o tratamento e nos dias seguintes', 'Irritação leve da gengiva', 'Diferença temporária de cor entre áreas do dente'],
    incomuns: ['Sensibilidade forte, com necessidade de interromper o tratamento', 'Queimadura superficial da gengiva', 'Resultado desigual ou menor do que o esperado', 'Manchas brancas mais aparentes'],
    raros: ['Inflamação do nervo do dente, com possível necessidade de tratamento de canal', 'Reação alérgica'],
    informar: 'Gravidez ou amamentação; dentes sensíveis; cáries, trincas ou restaurações; doenças da gengiva; alergias; clareamentos anteriores.',
    cuidados: ['Usar o gel somente na quantidade e pelo tempo orientados, sem emprestar o produto', 'Evitar alimentos e bebidas com corante forte, como café, vinho tinto, açaí e refrigerante escuro, no período orientado', 'Não fumar durante o tratamento', 'Suspender o uso e avisar se houver dor ou ferida na gengiva'],
    alerta: 'Dor de dente intensa ou contínua, ferida ou inchaço na gengiva, ou sinais de alergia.',
    registro: 'Produto previsto: [[*Produto previsto]]\nCor inicial: [[*Cor inicial]]\n\nO produto, a concentração, o lote e a cor final são anotados no meu prontuário durante o tratamento. Posso pedir essas informações quando quiser.' }) },
  { id: 'tcle_orto', grupo: 2, assina: 1, chaves: ['ortod', 'aparelho', 'alinhador'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Tratamento Ortodôntico', texto: docTermo({
    oque: 'Uso de aparelho para corrigir a posição dos dentes e a mordida. Tipo de aparelho: [[Tipo de aparelho: fixo metálico | fixo estético | alinhadores | removível]]. Tempo estimado: [[Tempo estimado]].',
    esperar: 'O tempo é uma estimativa e depende da resposta do organismo, das faltas e do uso correto do aparelho. Os dentes tendem a se mover ao longo da vida; por isso, a contenção faz parte do tratamento e, sem ela, os dentes podem voltar a desalinhar.',
    opcoes: 'Não tratar; outro tipo de aparelho; restaurações ou próteses para mudar a forma dos dentes; em alguns casos, tratamento combinado com cirurgia. As vantagens e limites de cada opção para o meu caso foram explicados.',
    comuns: ['Dor ou pressão nos dentes após os ajustes', 'Aftas e feridas na bochecha ou na língua', 'Dificuldade para falar ou mastigar no início', 'Quebra ou soltura de peças'],
    incomuns: ['Manchas brancas, cáries e inflamação da gengiva, principalmente com higiene insuficiente', 'Encurtamento das raízes', 'Retração da gengiva', 'Dor na articulação da mandíbula', 'Necessidade de mudar o plano ou prolongar o tempo'],
    raros: ['Perda da vitalidade de um dente', 'Dente que não se movimenta por estar unido ao osso', 'Engolir ou aspirar uma peça', 'Reação alérgica a componentes, como níquel ou látex'],
    informar: 'Doenças da gengiva; pancadas nos dentes; dor na articulação; alergias; medicamentos de uso contínuo, em especial para os ossos; gravidez; tratamentos ortodônticos anteriores.',
    cuidados: ['Escovar os dentes e usar fio dental todos os dias, conforme orientado', 'Evitar alimentos duros e grudentos', 'Comparecer às manutenções e avisar se uma peça soltar', 'Usar alinhadores, elásticos e contenção pelo tempo indicado', 'Manter consultas de prevenção durante o tratamento'],
    alerta: 'Peça solta que machuca, dor intensa, inchaço, dente com mobilidade acentuada ou dificuldade para respirar depois de engolir uma peça.' }) },
  { id: 'tcle_protese', grupo: 2, assina: 1, chaves: ['faceta', 'lente de contato', 'coroa', 'protese', 'onlay', 'inlay', 'pontico'], tipo: 'Termo de consentimento', titulo: 'Termo de Consentimento — Facetas, Coroas e Próteses', texto: docTermo({
    oque: 'Confecção de [[Tipo de trabalho: faceta em resina | faceta ou lente em cerâmica | coroa | prótese fixa | prótese removível | prótese total]] nos dentes ou na região [[Dentes ou região]]. Conforme o caso, é preciso desgastar parte do dente, fazer moldagem ou escaneamento e usar uma peça provisória.',
    esperar: 'O objetivo é melhorar a forma, a cor ou a função. A cor e o formato são escolhidos em conjunto e devem ser aprovados por mim antes da fixação definitiva. Nenhum trabalho dura para sempre: pode ser preciso reparar ou trocar a peça. O desgaste do dente não volta ao que era.',
    opcoes: 'Não tratar; clareamento; restauração mais simples; aparelho; outro tipo de prótese ou implante, quando indicados. As vantagens, limites e custos de cada opção para o meu caso foram explicados.',
    comuns: ['Sensibilidade ao frio, ao calor ou ao morder', 'Irritação da gengiva', 'Período de adaptação da fala e da mastigação', 'Soltura da peça provisória'],
    incomuns: ['Descolamento, trinca ou fratura da peça', 'Mudança de cor nas bordas ou na resina', 'Cárie ou inflamação da gengiva junto à peça', 'Diferença de cor em relação aos dentes naturais'],
    raros: ['Inflamação do nervo, com necessidade de tratamento de canal', 'Fratura do dente, com possível perda', 'Reação alérgica a materiais'],
    informar: 'Apertamento ou ranger dos dentes; hábito de roer unhas ou morder objetos; alergia a metais, resina ou látex; doenças da gengiva; gravidez ou suspeita.',
    cuidados: ['Não morder objetos nem alimentos muito duros', 'Usar placa de proteção, se indicada', 'Fazer a higiene orientada em volta da peça', 'Voltar para os ajustes e para as manutenções periódicas'],
    alerta: 'Dor contínua, inchaço, peça solta ou quebrada. Se a peça soltar, devo guardá-la e não tentar colar por conta própria.',
    registro: 'Cor escolhida: [[*Cor escolhida]]\nMaterial: [[*Material]]' }) },

  /* ===== Contratos ===== */
  { id: 'contrato', grupo: 3, assina: 1, testemunhas: 1, vias: 2, tipo: 'Contrato', titulo: 'Contrato de Prestação de Serviços Odontológicos', texto: docContrato('odontológicos', 'O planejamento pode precisar de mudanças por razões clínicas que só aparecem durante o tratamento. Toda mudança que altere o valor, o prazo ou o tipo de procedimento será explicada antes e só será feita com a concordância do(a) CONTRATANTE, salvo urgência.\n\nPróteses, aparelhos e outras peças feitas por laboratório seguem o prazo do laboratório, informado ao(à) CONTRATANTE.') },
  { id: 'contrato_estetico', grupo: 3, assina: 1, testemunhas: 1, vias: 2, tipo: 'Contrato', titulo: 'Contrato de Prestação de Serviços Estéticos', texto: docContrato('estéticos', 'O número de sessões, os produtos e as regiões tratadas são os do plano aceito. Sessões ou produtos adicionais dependem de nova concordância do(a) CONTRATANTE, com informação prévia do valor.\n\nO efeito de alguns procedimentos é temporário, e a manutenção futura não está incluída no preço, salvo se constar do plano.') },

  /* ===== Autorizações e privacidade ===== */
  { id: 'imagem', grupo: 4, assina: 1, tipo: 'Autorização', titulo: 'Autorização de Uso de Imagem', texto: '{{identificacao}} fui informado(a) sobre o uso de fotografias e vídeos do meu tratamento {{clinica_por}}, e faço abaixo as minhas escolhas. Cada escolha é independente.\n\n1. ENSINO E EVENTOS CIENTÍFICOS\nUso de imagens em aulas, congressos e publicações científicas, sem o meu nome:\n[[?Uso em ensino e ciência: AUTORIZO | NÃO AUTORIZO]]\n\n2. DIVULGAÇÃO AO PÚBLICO\nUso de imagens do diagnóstico e do resultado do tratamento em redes sociais, site e materiais do consultório:\n[[?Divulgação em redes sociais e site: AUTORIZO | NÃO AUTORIZO]]\n\n3. IDENTIFICAÇÃO\nSe autorizei a divulgação, meu rosto pode aparecer de forma que eu seja reconhecido(a):\n[[?Rosto identificável: SIM | NÃO | NÃO SE APLICA]]\n\nLimites combinados (regiões, canais ou prazo): [[*Limites combinados]]\n\n4. O QUE FUI INFORMADO(A)\n• A autorização é gratuita e voluntária. Se eu disser não, meu atendimento, o preço e a qualidade do serviço não mudam;\n• Posso retirar a autorização a qualquer momento, sem custo, pelo telefone {{telefone}} ou por escrito. A partir daí, as imagens não serão usadas em novas publicações e serão retiradas dos canais administrados pelo consultório;\n• Cópias feitas por outras pessoas na internet, antes da retirada, podem não estar sob o controle do consultório;\n• As imagens não serão vendidas nem usadas para prometer resultado, e a divulgação deve respeitar as regras da profissão, entre elas a Resolução CFO nº 196/2019;\n• As fotografias que fazem parte do prontuário são documentação clínica e seguem as regras de guarda do prontuário, qualquer que seja a minha escolha acima.\n\n5. DÚVIDAS\n[[*Dúvidas e respostas]]' + DOC_FIM },
  { id: 'lgpd', grupo: 4, assina: 1, tipo: 'Autorização', titulo: 'Privacidade e Proteção de Dados (LGPD)', texto: '{{identificacao}} fui informado(a) sobre como {{clinica_ident}} cuida dos meus dados pessoais, conforme a Lei nº 13.709/2018, a Lei Geral de Proteção de Dados Pessoais (LGPD).\n\nQuem decide como meus dados são usados e responde por eles (a controladora, como diz a lei) é {{controladora}}.\n\n1. QUAIS DADOS SÃO USADOS\nDados de identificação e contato; informações de saúde, exames, fotografias clínicas e registros do atendimento; informações de agendamento e pagamento.\n\n2. PARA QUE SÃO USADOS\n• Avaliar, tratar e acompanhar minha saúde e manter o prontuário;\n• Marcar e confirmar consultas e falar comigo sobre o tratamento;\n• Emitir documentos, cobrar e cumprir obrigações legais;\n• Exercer direitos em processo judicial, administrativo ou arbitral, se necessário.\nEssas finalidades têm base na própria lei (artigos 7º e 11 da LGPD) e não dependem de autorização separada. Guardar o prontuário é uma obrigação legal: também não depende da minha autorização.\n\n3. COM QUEM PODEM SER COMPARTILHADOS\nSomente o necessário, com laboratórios, clínicas de exame, profissionais que participem do tratamento, convênio, contador, serviços de tecnologia que guardam os dados e autoridades, quando houver obrigação legal. Meus dados não são vendidos.\n\n4. POR QUANTO TEMPO\nO prontuário é guardado por, no mínimo, 20 anos a partir do último registro, conforme o artigo 6º da Lei nº 13.787/2018. Os demais dados ficam pelo tempo necessário às finalidades acima ou exigido por lei.\n\n5. MEUS DIREITOS\nPosso pedir confirmação de uso, acesso, correção, informação sobre compartilhamento e os demais direitos do artigo 18 da LGPD. Também posso retirar as autorizações dadas abaixo a qualquer momento, sem custo. Pedidos: {{telefone}}{{email_linha}}. Alguns dados não podem ser apagados enquanto houver dever legal de guarda.\n\n6. ESCOLHAS QUE DEPENDEM DE MIM\nCada escolha é independente, e dizer não a qualquer uma delas não muda o meu atendimento.\n\nFalar comigo por WhatsApp sobre consultas e tratamento, ciente de que é um aplicativo de terceiros. Se eu não autorizar, o contato será por telefone:\n[[?Conversar sobre o tratamento por WhatsApp: AUTORIZO | NÃO AUTORIZO]]\n\nReceber lembretes de retorno e de manutenção do meu tratamento:\n[[?Lembretes de retorno e manutenção: AUTORIZO | NÃO AUTORIZO]]\n\nReceber novidades, campanhas e mensagem de aniversário:\n[[?Mensagens de novidades e campanhas: AUTORIZO | NÃO AUTORIZO]]\n\nPessoa com quem o consultório pode falar sobre o meu tratamento, além de mim: [[*Pessoa autorizada e telefone]]\n\nO uso da minha imagem para divulgação depende de autorização em documento próprio.' + DOC_FIM },
  { id: 'revogacao', grupo: 4, assina: 1, tipo: 'Autorização', titulo: 'Retirada de Consentimento ou Autorização', texto: '{{identificacao}} comunico que retiro, a partir desta data, o consentimento ou a autorização que dei no documento [[Documento e data]].\n\nO que estou retirando: [[O que está sendo retirado]]\n\n[[*Observações]]\n\nFui informado(a) de que:\n• A retirada é gratuita e vale daqui para a frente. O que foi feito antes, com base na autorização, não é desfeito;\n• Se a retirada for do consentimento para um tratamento, as consequências de interrompê-lo e as alternativas foram explicadas: [[*Orientações dadas]];\n• O prontuário continua guardado pelo prazo exigido por lei.' + DOC_FIM },
  { id: 'copia_prontuario', grupo: 4, assina: 1, tipo: 'Declaração', titulo: 'Recibo de Entrega de Cópia do Prontuário', texto: '{{identificacao}} declaro que recebi {{clinica_de}}, nesta data, cópia dos seguintes documentos do prontuário:\n\n[[Documentos entregues]]\n\nForma de entrega: [[Forma de entrega: Impressa | Arquivo digital | Impressa e digital]]\n\nEstou ciente de que esses documentos contêm informações de saúde e de que, depois da entrega, sou responsável pela guarda da minha cópia. O original permanece com o consultório.' + DOC_FIM },

  /* ===== Orientações ===== */
  ...[
    ['pre_estetica', 'Orientações Antes do Procedimento Estético', ['Avise se estiver grávida, com suspeita de gravidez ou amamentando', 'Avise sobre alergias, doenças, vacinas recentes e todos os medicamentos que usa', 'Não suspenda nenhum medicamento por conta própria: fale antes com a profissional e com quem o receitou', 'Venha sem maquiagem na região, se possível', 'Evite bebida alcoólica na véspera', 'Se estiver com febre, infecção, ferida ou herpes ativo, avise antes: pode ser melhor remarcar', 'Se já fez preenchimento, fios ou outro procedimento na região, informe o produto e a data', 'Evite marcar logo antes de festas ou viagens: podem ocorrer inchaço e hematomas'], '', ['toxina', 'preenchimento', 'bioestimulador', 'fios', 'skinbooster', 'rinomodela', 'enzima', 'peeling', 'microagulhamento']],
    ['pre_cirurgia', 'Orientações Antes da Cirurgia Odontológica', ['Alimente-se normalmente antes, com refeição leve, salvo orientação diferente', 'Tome seus medicamentos de uso contínuo no horário habitual e não suspenda nenhum sem orientação', 'Informe uso de anticoagulante, medicamento para osteoporose, alergias e doenças', 'Traga seus exames e radiografias', 'Escove bem os dentes antes de vir', 'Não fume e não consuma bebida alcoólica no dia', 'Venha com roupa confortável e, se possível, com acompanhante', 'Reserve o restante do dia para repouso', 'Se tiver febre, tosse forte ou qualquer mal-estar, avise antes'], '', ['extracao', 'siso', 'implante', 'gengivoplastia']],
    ['pos_toxina', 'Orientações Pós-Procedimento — Toxina Botulínica', ['Não deite nas próximas 4 horas', 'Não massageie nem pressione a região tratada por 24 horas', 'Evite exercício intenso, sauna e bebida alcoólica por 24 horas', 'Pode lavar o rosto com delicadeza; maquiagem, somente após 4 horas', 'O efeito começa entre 3 e 15 dias', 'Compareça ao retorno: [[Data do retorno]]'], 'dificuldade para engolir, falar ou respirar, fraqueza, alteração da visão, inchaço ou coceira pelo corpo', ['toxina']],
    ['pos_preench', 'Orientações Pós-Procedimento — Preenchimento', ['Se orientado, faça compressas frias, protegidas com um pano limpo, nas primeiras 24 horas', 'Evite calor intenso, sol, sauna, bebida alcoólica e atividade física por 48 horas', 'Não manipule nem massageie a região, salvo orientação', 'Não use maquiagem sobre os pontos de aplicação nas primeiras 24 horas', 'Inchaço e pequenos hematomas são esperados e melhoram em alguns dias', 'Compareça ao retorno: [[Data do retorno]]'], 'dor forte ou que aumenta, pele pálida, arroxeada ou com manchas em rede, bolhas, qualquer alteração da visão, febre ou pus. Não espere o dia seguinte', ['preenchimento', 'rinomodela', 'skinbooster']],
    ['pos_bio', 'Orientações Pós-Procedimento — Bioestimulador', ['Faça a massagem somente se orientado, deste modo: [[*Como fazer a massagem]]', 'Evite calor intenso, sol, sauna e atividade física no período orientado', 'Inchaço, hematomas e sensibilidade são esperados nos primeiros dias', 'O volume inicial diminui em poucos dias; o efeito do colágeno é gradual', 'Compareça ao retorno: [[Data do retorno]]'], 'dor forte ou que aumenta, pele pálida ou arroxeada, alteração da visão, febre, pus ou caroço que cresce', ['bioestimulador']],
    ['pos_fios', 'Orientações Pós-Procedimento — Fios', ['Evite abrir demais a boca, mastigar alimentos duros e massagear o rosto pelo período orientado', 'Durma de barriga para cima, com a cabeça elevada, nas primeiras noites', 'Evite exercício intenso, calor e sol no período orientado', 'Mantenha os pontos de entrada limpos e secos', 'Leve repuxamento e pequenas ondulações podem ocorrer no início', 'Se um fio aparecer, não puxe nem corte', 'Compareça ao retorno: [[Data do retorno]]'], 'dor que aumenta, febre, pus, vermelhidão que se espalha, ou dificuldade para movimentar o rosto', ['fios']],
    ['pos_pele', 'Orientações Pós-Procedimento — Peeling e Microagulhamento', ['Use somente os produtos orientados: [[*Produtos orientados]]', 'Use protetor solar e evite sol direto', 'Não puxe a pele que estiver descamando', 'Evite ácidos, esfoliantes, piscina, mar, sauna e exercício intenso no período orientado', 'Vermelhidão, ardor e descamação são esperados nos primeiros dias'], 'bolhas, feridas, pus, febre, dor forte ou manchas que surgem de repente', ['peeling', 'microagulhamento']],
    ['pos_exodontia', 'Orientações Pós-Operatórias — Extração', ['Morda a gaze por 30 a 40 minutos', 'Faça compressa de gelo, protegida com pano, por 20 minutos, com intervalos, nas primeiras 24 horas', 'Prefira alimentos líquidos ou macios, frios ou mornos, nas primeiras 24 a 48 horas', 'Não faça bochecho vigoroso, não cuspa com força e não use canudo nas primeiras 24 horas', 'Não fume e evite esforço físico por, no mínimo, 3 dias', 'Durma com a cabeça um pouco elevada na primeira noite', 'Escove os dentes normalmente, com cuidado na região operada', 'Tome a medicação somente como prescrita', 'Retorno para avaliação ou retirada dos pontos: [[Data do retorno]]'], 'sangramento que não para com a gaze, febre, inchaço que aumenta depois do terceiro dia, dor forte ou dificuldade para engolir ou respirar', ['extracao', 'siso']],
    ['pos_implante', 'Orientações Pós-Operatórias — Implante', ['Faça compressa de gelo, protegida com pano, por 20 minutos, com intervalos, nas primeiras 24 horas', 'Prefira alimentos macios, frios ou mornos, e mastigue do outro lado', 'Não faça bochecho vigoroso e não use canudo nas primeiras 24 horas', 'Não fume: o cigarro aumenta o risco de perda do implante', 'Evite esforço físico pelo período orientado', 'Não use prótese sobre a região sem autorização', 'Faça a higiene da região como orientado', 'Tome a medicação somente como prescrita', 'Retorno: [[Data do retorno]]'], 'sangramento que não para, febre, pus, dor que piora depois de alguns dias ou dormência que persiste', ['implante']],
    ['pos_endo', 'Orientações Após a Sessão de Canal', ['Espere o efeito da anestesia passar antes de comer', 'Evite mastigar com o dente até a restauração definitiva', 'Sensibilidade ao morder por alguns dias é comum', 'Escove e use fio dental normalmente, com cuidado para não soltar o curativo', 'Tome a medicação somente como prescrita', 'Não falte às sessões: interromper o tratamento pode causar infecção', 'Próxima sessão: [[Data da próxima sessão]]'], 'inchaço no rosto, febre, dor forte que não melhora ou perda do curativo', ['canal', 'endodontia']],
    ['pos_clareamento', 'Orientações Durante e Após o Clareamento', ['Evite café, vinho tinto, açaí, refrigerante escuro, molhos e outros alimentos com corante forte por [[Período sem corantes]]', 'Não fume', 'Sensibilidade ao frio pode ocorrer; evite alimentos muito gelados ou ácidos', 'Se usa moldeira, coloque somente a quantidade de gel orientada e respeite o tempo de uso', 'Lave a moldeira com água fria e guarde o gel longe do calor e de crianças', 'Interrompa e avise se houver dor forte ou ferida na gengiva'], 'dor de dente intensa ou contínua, ou inchaço', ['clareamento']],
    ['pos_protese', 'Orientações — Facetas, Coroas e Próteses', ['Espere o efeito da anestesia passar antes de comer', 'Sensibilidade leve pode ocorrer nos primeiros dias', 'Não morda objetos, gelo ou alimentos muito duros', 'Escove e use fio dental em volta da peça todos os dias', 'Use a placa de proteção, se indicada', 'Se a peça soltar, guarde-a e entre em contato; não use cola', 'Faça as revisões periódicas'], 'dor contínua, inchaço, mordida que parece alta ou peça quebrada', ['faceta', 'lente de contato', 'coroa', 'protese']],
  ].map(([id, titulo, li, alerta, chaves]) => ({ id, grupo: 5, tipo: 'Orientações', titulo, chaves, texto: `Paciente: {{paciente}}\nData: {{data}}\n\n${li.map(x => '• ' + x + ';').join('\n').replace(/;$/, '.')}\n\n${alerta ? `PROCURE ATENDIMENTO SEM DEMORA SE TIVER\n${alerta[0].toUpperCase() + alerta.slice(1)}.\n\n` : ''}Dúvidas? Fale com o consultório: {{telefone}}.${alerta ? ' Se não conseguir contato e o sintoma for intenso, procure um serviço de urgência.' : ''}\n\n[[*Orientações adicionais]]` })),

  /* ===== Acompanhamento ===== */
  { id: 'recusa', grupo: 6, assina: 1, testemunhas: 1, tipo: 'Outro', titulo: 'Termo de Recusa de Tratamento', texto: '{{identificacao}} declaro que {{profissional_art}} ({{cro}}) me explicou o meu diagnóstico e indicou o seguinte tratamento, exame ou encaminhamento:\n\n[[O que foi indicado]]\n\nDepois de ouvir as explicações, decidi não realizar o que foi indicado.\n\nMotivo, se eu quiser informar: [[*Motivo da recusa]]\n\nFUI INFORMADO(A) DE QUE\n• Os riscos de não tratar são: [[Riscos de não tratar]];\n• As alternativas oferecidas foram: [[Alternativas oferecidas]];\n• Posso mudar de ideia e voltar a procurar atendimento a qualquer momento. As condições clínicas podem, porém, ter mudado, e o tratamento poderá ser diferente.\n\nEsta recusa foi livre. Ela não encerra meu direito a outros atendimentos nem retira direitos que a lei me garante.' + DOC_FIM },
  { id: 'alta', grupo: 6, assina: 1, tipo: 'Declaração', titulo: 'Declaração de Conclusão de Tratamento (alta)', texto: '{{identificacao}} e {{profissional_art}} ({{cro}}) registramos que, nesta data, foi concluído o seguinte tratamento:\n\n[[Tratamento concluído]]\n\nORIENTAÇÕES RECEBIDAS\n[[Orientações de manutenção]]\n\nPróximo controle recomendado: [[Próximo controle]]\n\nMateriais, exames ou documentos entregues: [[*Itens entregues]]\n\nFui informado(a) de que a durabilidade do resultado depende também dos cuidados diários e das revisões. Esta declaração confirma a conclusão das etapas combinadas; não dispensa acompanhamento e não representa renúncia a direitos.' + DOC_FIM },
  { id: 'abandono', grupo: 6, tipo: 'Outro', titulo: 'Comunicado de Interrupção de Tratamento', texto: 'Para: {{paciente}}\n{{endereco_linha}}\n\nSeu tratamento de [[Tratamento em andamento]] está interrompido neste consultório desde [[Data do último atendimento]].\n\nTentamos contato nas seguintes datas e formas: [[Datas e formas de contato]].\n\nInterromper o tratamento nesta fase pode trazer as seguintes consequências: [[Consequências da interrupção]].\n\nPedimos que entre em contato pelo telefone {{telefone}} até [[Prazo para contato]], para marcar uma avaliação ou nos informar a sua decisão. Se preferir continuar com outro profissional, podemos fornecer cópia do prontuário e as informações necessárias à continuidade do cuidado.\n\nSem retorno até essa data, registraremos no prontuário a interrupção por iniciativa do(a) paciente. Você poderá nos procurar de novo quando quiser, para nova avaliação.\n\nAtenciosamente,' + DOC_FIM },
];
function docContrato(tipo, especifico) {
  return `{{contratante_rotulo}}: {{contratante}}, {{contratante_doc}}{{endereco_sufixo}}.{{paciente_linha}}\nCONTRATADA: {{contratada}}{{clinica_endereco}}.\n\nCLÁUSULA 1ª — OBJETO. Prestação de serviços ${tipo}: [[Serviços contratados]], conforme o plano de tratamento e o orçamento apresentados e aceitos, que fazem parte deste contrato.\n\nCLÁUSULA 2ª — PLANO E MUDANÇAS. Início previsto: [[Início previsto]]. Duração estimada: [[Duração estimada]]. ${especifico}\n\nCLÁUSULA 3ª — PREÇO E PAGAMENTO. O valor total é de R$ [[Valor total]], a ser pago desta forma: [[Forma de pagamento]]. O preço é fixo para os serviços descritos. Em caso de atraso, haverá multa de 2% sobre a parcela vencida e juros de 1% ao mês, proporcionais aos dias de atraso.\n\nCLÁUSULA 4ª — COMPROMISSOS DA CONTRATADA. A CONTRATADA se compromete a:\n• Atuar com zelo e técnica adequada, usando produtos regularizados e materiais próprios para o procedimento;\n• Explicar diagnóstico, opções, riscos, custos e cuidados em linguagem clara;\n• Manter o prontuário, guardar sigilo e fornecer cópia quando solicitada;\n• Prestar assistência em intercorrências ligadas aos serviços realizados.\n\nCLÁUSULA 5ª — COMPROMISSOS DO(A) CONTRATANTE. O(A) CONTRATANTE se compromete a:\n• Informar com verdade o histórico de saúde e avisar sobre mudanças;\n• Seguir as orientações, comparecer às consultas e comunicar qualquer sintoma fora do esperado;\n• Pagar os valores nas datas combinadas.\n\nCLÁUSULA 6ª — RESULTADO. O resultado depende também de fatores individuais, como a resposta do organismo e os cuidados posteriores. Por isso, a CONTRATADA não promete resultado específico. Isso não afasta a responsabilidade por falha na prestação do serviço, nos termos da lei.\n\nCLÁUSULA 7ª — CONSENTIMENTO. A assinatura deste contrato não substitui o termo de consentimento de cada procedimento, que será apresentado em separado.\n\nCLÁUSULA 8ª — FALTAS E REMARCAÇÕES. Pedidos de remarcação devem ser feitos com pelo menos 24 horas de antecedência, sempre que possível. Se a CONTRATADA precisar remarcar, avisará o quanto antes e oferecerá novo horário.\n\nCLÁUSULA 9ª — DESISTÊNCIA E ENCERRAMENTO. O(A) CONTRATANTE pode encerrar este contrato a qualquer momento, mediante aviso. Serão devidos apenas os serviços já realizados e as peças ou materiais encomendados exclusivamente para o seu tratamento, com demonstração dos valores. O que tiver sido pago a mais será devolvido em até [[Prazo de devolução em dias]] dias. A CONTRATADA pode encerrar o contrato por motivo justificável, com aviso prévio, sem deixar o(a) paciente em situação de urgência sem assistência e fornecendo as informações para a continuidade do tratamento.\n\nCLÁUSULA 10ª — CONTRATAÇÃO A DISTÂNCIA. Se este contrato for firmado fora do consultório, inclusive por telefone ou internet, o(a) CONTRATANTE pode desistir em até 7 dias, nos termos do artigo 49 do Código de Defesa do Consumidor (Lei nº 8.078/1990).\n\nCLÁUSULA 11ª — DADOS E IMAGEM. Os dados pessoais serão tratados conforme a Lei nº 13.709/2018 (LGPD). O uso de imagem para divulgação depende de autorização em documento próprio, e a recusa não altera este contrato.\n\nCLÁUSULA 12ª — ASSINATURA. As partes aceitam como válida a assinatura feita na tela do aparelho do consultório, com registro de data e hora, ou a assinatura em papel. O(A) CONTRATANTE receberá uma via.\n\nCLÁUSULA 13ª — FORO. Eventuais questões serão tratadas, de preferência, em conversa entre as partes. Se necessário, fica escolhido o foro do domicílio do(a) CONTRATANTE. Nada neste contrato afasta direitos previstos no Código de Defesa do Consumidor.` + DOC_FIM;
}
/* Leva modelos novos a quem já usa o app: roda uma vez por versão, não toca em modelo alterado pela doutora nem
   traz de volta modelo que ela apagou. ANTIGOS = assinaturas dos textos padrão anteriores (se bater, ninguém mexeu);
   a primeira é a da versão 1. */
const DOC_VERSAO = 3;
const DOC_V1 = { receita: 'ucjs4u', atestado: 'wolvjy', comparecimento: 'rii7e8', tcle_geral: '1s123ra', tcle_toxina: '153u466', tcle_preench: 'sdg1hc', tcle_clareamento: 'nd7d1y', imagem: '15js2cv', pos_toxina: 'byzb11', pos_preench: 'vaph73', pos_exodontia: 'fn9b08', contrato: '1gllgjv' };
const DOC_V2 = { atestado: '1kmuytc', comparecimento: 's76i1a', exames: '1ump853', encaminhamento: 'hsfrzw', tcle_toxina: '1p8yo1w', tcle_preench: 'te28zw', tcle_bio: 'zof7dt', tcle_fios: 'g1kr17', tcle_enzimas: 's4fnxf', tcle_pele: '1hnku8i', tcle_geral: 'cflehu', tcle_exodontia: '1p0s2ce', tcle_implante: 'rta26d', tcle_endo: '12lpz6', tcle_clareamento: 'awjaae', tcle_orto: 'ht2hpa', tcle_protese: '15wcaqc', contrato: '14km4tc', contrato_estetico: '880mja', imagem: '13lt7xs', lgpd: '1ipk7ua', copia_prontuario: 'mf3dqx', recusa: 'mlxutb', alta: 'ky0b86', abandono: '1ezen7a' };
const docFnv = p => { let h = 2166136261; for (let i = 0; i < p.length; i++) { h ^= p.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
function docMesclarModelos(s) {
  if (!s || !Array.isArray(s.docs) || (s.docsVersao || 1) >= DOC_VERSAO) return false;
  const porId = Object.fromEntries(s.docs.map(d => [d.id, d]));
  const usados = new Set(), v1 = (s.docsVersao || 1) < 2;
  const novos = [];
  DOC_TEMPLATES.forEach(t => {
    const a = porId[t.id];
    if (a) { usados.add(t.id); const h = docFnv(String(a.texto || '')); novos.push(v1 && h === DOC_V1[t.id] ? clone(t) : { ...clone(t), ...a, ...(h === DOC_V1[t.id] || h === DOC_V2[t.id] ? { texto: t.texto } : {}) }); }
    else if (v1 && !DOC_V1[t.id]) novos.push(clone(t));
  });
  s.docs = [...novos, ...s.docs.filter(d => !usados.has(d.id))];
  s.docsVersao = DOC_VERSAO;
  return true;
}

// só existe depois da aplicação: não se cobra num termo assinado antes (vale para rascunho com o texto antigo)
const DOC_DEPOIS = /^(Lote|Validade|Produto e marca|Produto e parâmetros|Produto e concentração|Tipo e marca do fio|Total aplicado|Volume total|Quantidade|Quantidade aplicada|Número da sessão)$/;
const docEm = end => (/^(rua|r\.|avenida|av\.?|travessa|trav\.?|tv\.?|alameda|al\.|praça|praca|pç\.?|rodovia|rod\.?|estrada|passagem|pass\.?)\s/i.test(end) ? 'na ' : 'em ') + end;
/* Últimos ajustes do texto já preenchido: plural de dias e "(a)" quando se sabe de quem se fala. No termo de menor quem
   assina é o responsável, de sexo não informado: ali o "(a)" continua. */
function docAcabamento(tx, p, c = {}) {
  const f = p?.sexo === 'F', m = p?.sexo === 'M'; let t = String(tx ?? '').replace(/\b(\d+)((?: \([^)\n]*\))?) dia\(s\)/g, (_, n, x) => n + x + (+n === 1 ? ' dia' : ' dias'));
  if (f || m) { t = t.replace(/o\(a\) paciente/g, (f ? 'a' : 'o') + ' paciente'); if (!Docs.deMenor(p)) t = t.replace(/ao\(à\)/g, f ? 'à' : 'ao').replace(/o\(a\)/g, f ? 'a' : 'o').replace(/O\(A\)/g, f ? 'A' : 'O'); }
  if (/^dr\.?$/i.test(String(c.titulo || '').trim())) t = t.replace(/à profissional\b/g, 'ao profissional').replace(/(^|[\s(])(d|n|pel)?a profissional\b/gm, (_, x, y) => x + (y || '') + 'o profissional').replace(/\ba controladora\b/g, 'o controlador');
  return t;
}
/* Dados da clínica nos documentos, sem repetir o nome quando clínica e profissional são a mesma pessoa e sem deixar
   lacuna no meio da frase quando falta CNPJ, cidade ou telefone. */
function docClinicaVars(c) {
  const n = x => norm(x).replace(/\b(dra?|doutora?)\b\.?/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), prof = [c.titulo, c.profissional].filter(Boolean).join(' ').trim(), nome = String(c.nome || '').trim() || prof || '____________________';
  const so = !prof || !c.profissional || n(nome) === n(c.profissional), cro = c.cro ? ` (${c.cro})` : '', resp = (so ? nome : prof) + cro, doc = String(c.documento || '').trim(), cid = String(c.cidade || '').trim(), end = String(c.endereco || '').trim();
  const num = doc ? 'CPF/CNPJ ' + doc : 'CPF/CNPJ [[CPF ou CNPJ da contratada]]'; // sem o número, vira um campo para preencher antes de assinar
  // artigo pelo título (Dra./Dr.); sem título, a frase fica sem artigo
  const art = (x, a, o, n) => /^(dra|doutora)\b/i.test(x) ? a + x : /^(dr|doutor)\b/i.test(x) ? o + x : n + x;
  return { profissional_art: art(c.profissional ? prof : '____________________', 'a ', 'o ', ''), clinica_de: art(nome, 'da ', 'do ', 'de '), controladora: `${so ? art(nome, 'a ', 'o ', '') : nome} (${[so ? c.cro || '[[CRO da profissional]]' : '', doc && 'CPF/CNPJ ' + doc].filter(Boolean).join(', ') || 'responsável técnica'})`.replace(' (responsável técnica)', '') + (so ? '' : `, sob a responsabilidade ${art(prof, 'da ', 'do ', 'de ')} (${c.cro || '[[CRO da profissional]]'})`),
    clinica: nome, contratada: so ? `${resp}, ${num}` : `${nome}, ${num}, ${art(resp, 'representada pela ', 'representada pelo ', 'representada por ')}`, clinica_por: so ? (/^dra\b/i.test(resp) ? 'pela ' : /^dr\b/i.test(resp) ? 'pelo ' : 'por ') + resp : `por ${nome} (responsável: ${prof}${c.cro ? ', ' + c.cro : ''})`, clinica_ident: (so && /^dra\b/i.test(nome) ? 'a ' : so && /^dr\b/i.test(nome) ? 'o ' : '') + nome + (doc ? ` (CPF/CNPJ ${doc})` : ''),
    clinica_endereco: end ? `, com endereço ${docEm(cid && !norm(end).includes(norm(cid.split('/')[0])) ? end + ', ' + cid : end)}` : '', ...(cid ? {} : { cidade: '____________________' }), ...(String(c.telefone || '').trim() ? {} : { telefone: '____________________' }) };
}
/* Paciente: sem CPF ou sem nascimento a frase continua inteira; no termo de menor, fica dito que quem assina fala por ele.
   Adulto representado (p.repLegal) fala em nome próprio, "neste ato representado por": o texto vem de Docs._vars. */
function docPacienteVars(p, v) {
  const menor = Docs.deMenor(p), nasc = p.nascimento ? `${p.sexo === 'F' ? 'nascida' : p.sexo === 'M' ? 'nascido' : 'nascido(a)'} em ${fmtDate(p.nascimento)}` : '';
  return { paciente_cpf: p.cpf ? `${p.nome}, CPF ${p.cpf},` : p.nome, paciente_nasc: nasc ? `${p.nome}, ${nasc},` : p.nome, nascimento_linha: p.nascimento ? '\nNascimento: ' + fmtDate(p.nascimento) : '',
    endereco_sufixo: v.endereco ? ', residente ' + docEm(v.endereco) : '', contratante_rotulo: menor ? 'CONTRATANTE (responsável legal)' : 'CONTRATANTE E PACIENTE', paciente_linha: menor ? `\nPACIENTE: ${p.nome}${nasc ? ', ' + nasc : ''}, menor de idade. O(A) CONTRATANTE assina este contrato na condição de responsável legal.` : '', ...(menor ? { identificacao: `Eu, ${v.contratante}, ${v.contratante_doc}, responsável legal por ${p.nome}, ${nasc}, em nome de quem assino,` } : {}) };
}

function seedProcedures() {
  const cores = { 'Odontologia': '#4a7bc8', 'Harmonização Orofacial': '#b48b58', 'Estética Facial': '#5f8d80', 'Estética Corporal': '#9b6bb3', 'Outros': '#8c7d77' };
  // código fixo: dois aparelhos que começam separados têm a mesma lista, e não duas
  PROC_SEED.forEach(([categoria, nome, preco, custo, duracao, retornoDias]) => DB.put('procedures', { id: procCod(nome), fab: true, categoria, nome, preco, custo, duracao, retornoDias, cor: cores[categoria], ativo: true, descricao: '', ...(preco ? { precoExemplo: true } : {}) }));
}
const procCod = nome => 'pf-' + norm(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const procDeFab = id => { const x = PROC_SEED.find(y => procCod(y[1]) === id); return x && { id, categoria: x[0], nome: x[1], preco: x[2], custo: x[3], duracao: x[4], retornoDias: x[5], ativo: false, precoExemplo: true }; };
// procedimento ainda como veio de fábrica, em que ninguém mexeu
const procFab = p => !!p?.fab && p.precoExemplo !== false && !p.materiais && !p.precos && !p.descricao && p.ativo !== false && PROC_SEED.some(([c, n, preco, custo, dur, ret]) => n === p.nome && c === p.categoria && preco === p.preco && custo === p.custo && dur === p.duracao && ret === p.retornoDias);
/* Os preços de fábrica são só exemplos: valem como "preço de exemplo" até a doutora confirmar ou editar.
   Registro antigo, sem o campo: só é exemplo se estiver idêntico ao de fábrica e nunca tiver sido gravado de novo
   (a tela sempre grava "materiais", e a data de gravação muda). Aceita o id ou o próprio procedimento. */
function procPrecoExemplo(id) {
  const p = id && typeof id === 'object' ? id : proc(id); if (!p || !(+p.preco > 0)) return false;
  if (p.precoExemplo !== undefined) return p.precoExemplo === true;
  if (p.materiais || p.precos || p.custoOutros !== undefined || p.descricao || p.ativo === false || !p.atualizadoEm) return false;
  if (!PROC_SEED.some(([c, n, preco, custo, dur, ret]) => n === p.nome && c === p.categoria && preco === p.preco && custo === p.custo && dur === p.duracao && ret === p.retornoDias)) return false;
  const nomes = new Set(PROC_SEED.map(x => x[1])), t = x => Date.parse(x.atualizadoEm) || Infinity, ini = Math.min(...DB.all('procedures').filter(x => nomes.has(x.nome)).map(t));
  return t(p) - ini < 20000; // os de fábrica são gravados todos juntos, na primeira abertura
}

/* ================= Dados de demonstração ================= */
/* Assinatura desenhada só para os exemplos */
const demoAssin = n => { let h = 7; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 9973; let d = 'M14 58', x = 14; for (let i = 0; i < 9; i++) { h = (h * 137 + 71) % 9973; const a = 14 + h % 26, b = 62 + h % 20; d += ` C${x + 6} ${a} ${x + 16} ${a - 4} ${x + 14} ${b - 8} S${x + 26} ${a + 16} ${x + 29} ${52 + h % 12}`; x += 27; } return 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="96" viewBox="0 0 300 96"><path d="${d} Q${x + 8} 40 ${x + 24} 60 M22 82 Q140 70 268 78" fill="none" stroke="#1a1a2e" stroke-width="2.4" stroke-linecap="round"/></svg>`); };
/* Textos de exemplo por procedimento: [início do nome, região, descrição, anestesia, orientações, [produto, qtd]] */
const DEMO_EVOL = [
  ['Toxina botulínica — terço superior', 'Glabela, frontal e periorbicular', 'Avaliação em repouso e em movimento, com fotografias. Assepsia da pele e marcação dos pontos conforme o mapa facial. Aplicação em glabela, frontal e região periorbicular. Procedimento bem tolerado.', '', 'Não deitar nas primeiras 4 horas, não massagear a região e evitar exercício intenso por 24 horas. Entregues orientações por escrito.', ['Toxina', 0.5]],
  ['Profilaxia', 'Arcadas superior e inferior', 'Remoção de placa e de cálculo supragengival com ultrassom. Polimento com escova e pasta profilática. Gengiva com leve sangramento à sondagem nos inferiores anteriores.', '', 'Reforçada a técnica de escovação e o uso diário do fio dental.'],
  ['Preenchimento labial', 'Lábios superior e inferior', 'Fotografias iniciais. Assepsia e aplicação de ácido hialurônico em contorno e volume, com avaliação da perfusão durante todo o procedimento. Simetria conferida com a paciente ao final.', 'Anestésico tópico. Registrar aqui o produto usado.', 'Evitar calor, exercício intenso e maquiagem no local por 24 a 48 horas. Orientada sobre sinais de alerta e contato imediato se surgirem.', ['Ácido hialurônico', 1]],
  ['Restauração em resina', '26', 'Remoção de tecido cariado, isolamento relativo, condicionamento ácido, sistema adesivo e resina composta cor A2 em incrementos. Ajuste oclusal, acabamento e polimento.', 'Infiltrativa, lidocaína 2% com epinefrina, 1 tubete.', 'Evitar mastigar até passar o efeito da anestesia. Avisar se a mordida ficar alta.', ['Anestésico', 1]],
  ['Limpeza de pele', 'Face', 'Higienização, esfoliação suave, emoliência, extração de comedões em zona T e máscara calmante. Pele com oleosidade em zona T.', '', 'Usar protetor solar e evitar sol e ácidos por 48 horas.'],
  ['Clareamento em consultório', 'Dentes anteriores e pré-molares, superiores e inferiores', 'Registro da cor inicial em A3. Proteção da gengiva com barreira e aplicação do gel clareador conforme o fabricante. Cor ao final da sessão: A2. Sensibilidade leve relatada.', '', 'Evitar alimentos com corante forte por 48 horas. Avisar em caso de sensibilidade intensa.', ['Gel clareador', 1]],
  ['Consulta', 'Avaliação geral', 'Anamnese revisada, exame clínico e registro no odontograma. Apresentadas opções de tratamento com benefícios, limites, riscos e valores.', '', 'Paciente vai avaliar o plano e retornar com a decisão.'],
  ['Skinbooster', 'Face', 'Aplicação de ácido hialurônico de baixa densidade em terço médio e inferior, em pontos distribuídos. Pápulas discretas, esperadas para a técnica.', 'Anestésico tópico.', 'Não massagear a região e evitar maquiagem no dia.'],
  ['Bioestimulador', 'Região malar e contorno mandibular', 'Marcação dos vetores, assepsia e aplicação com cânula em plano subcutâneo. Distribuição homogênea, sem nódulos à palpação ao final.', 'Botão anestésico nos pontos de entrada da cânula.', 'Massagem conforme demonstrada em consultório. Retorno agendado para reavaliação.', ['Bioestimulador', 1]],
];
function loadDemo() {
  const t = todayISO(), prof = [S().clinica.titulo, S().clinica.profissional].filter(Boolean).join(' ');
  const agora = new Date().toISOString(), as = (dia, hm) => { const x = new Date(dia + 'T' + hm + ':00').toISOString(); return x > agora ? agora : x; }; // nada de registro "criado" no futuro
  const cpfDemo = i => { let d = String(i + 1).padStart(9, '0'); for (let k = 0; k < 2; k++) { let s = 0; for (let j = 0; j < d.length; j++) s += +d[j] * (d.length + 1 - j); d += (s * 10) % 11 % 10; } return maskCPF(d); };
  const nomes = [['Mariana Costa Lima', 'F', '1992-' + t.slice(5, 7) + '-14', 'Instagram', 'Arquiteta'], ['Juliana Ferreira Alves', 'F', '1988-03-22', 'Indicação de paciente', 'Professora'], ['Carlos Eduardo Souza', 'M', '1979-11-05', 'Google', 'Engenheiro civil'], ['Beatriz Nogueira', 'F', '1996-07-30', 'Instagram', 'Publicitária'], ['Ana Paula Monteiro', 'F', '1985-' + t.slice(5, 7) + '-' + String(Math.min(28, +t.slice(8) + 3)).padStart(2, '0'), 'Indicação de paciente', 'Enfermeira'], ['Rafael Teixeira', 'M', '1990-01-18', 'Instagram', 'Analista de sistemas'], ['Fernanda Ribeiro', 'F', '1983-09-09', 'WhatsApp', 'Empresária'], ['Larissa Pinheiro', 'F', addMonths(t, -16 * 12 - 4), 'TikTok', 'Estudante'], ['Patrícia Gomes', 'F', '1975-12-12', 'Passou em frente', 'Contadora'], ['Gabriela Martins', 'F', '1994-04-02', 'Instagram', 'Fisioterapeuta'], ['Lucas Andrade', 'M', '1987-08-16', 'Google', 'Motorista'], ['Camila Barbosa', 'F', '1991-06-28', 'Indicação de paciente', 'Nutricionista']];
  const ruas = ['Tv. Exemplo', 'Av. Modelo', 'Rua das Mangueiras', 'Pass. Demonstração'];
  const anam = {
    0: { alergia: { v: 'S', d: 'Dipirona' }, medicamentos: { v: 'S', d: 'Anticoncepcional' }, tratamento: { v: 'N' }, hipertensao: { v: 'N' }, diabetes: { v: 'N' }, cardio: { v: 'N' }, coagulacao: { v: 'N' }, gestante: { v: 'N' }, fumante: { v: 'N' }, anestesia: { v: 'N' }, queixa: { v: 'Dor ao mastigar do lado direito' }, bruxismo: { v: 'S', d: 'Acorda com o rosto cansado' }, fio: { v: 'N' }, queixaEst: { v: 'Linhas na testa e entre as sobrancelhas' }, toxinaPrev: { v: 'S', d: 'Há 1 ano' }, preenchPrev: { v: 'N' }, fototipo: { v: 'III — queima moderado, bronzeia gradual' }, biotipo: { v: 'Mista' } },
    2: { alergia: { v: 'N' }, hipertensao: { v: 'S', d: 'Controlada com medicação' }, medicamentos: { v: 'S', d: 'Losartana' }, diabetes: { v: 'N' }, coagulacao: { v: 'N' }, fumante: { v: 'N' }, anestesia: { v: 'N' }, queixa: { v: 'Quer repor o dente perdido embaixo, do lado direito' }, bruxismo: { v: 'N' } },
    8: { alergia: { v: 'N' }, diabetes: { v: 'S', d: 'Tipo 2, em acompanhamento' }, hipertensao: { v: 'N' }, medicamentos: { v: 'S', d: 'Metformina' }, coagulacao: { v: 'N' }, queixa: { v: 'Sangramento na gengiva' }, sangramento: { v: 'S' } },
  };
  const ps = nomes.map(([nome, sexo, nascimento, origem, profissao], i) => DB.put('patients', {
    nome, sexo, nascimento, origem, profissao, celular: maskPhone('9198' + String(1000000 + i * 73519).slice(0, 7)), email: norm(nome.split(' ')[0]) + '@exemplo.com', cpf: i === 9 ? '' : cpfDemo(i), ativo: true,
    ...(i === 7 ? { responsavel: 'Sandra Pinheiro (mãe)', responsavelCpf: cpfDemo(40) } : {}),
    endereco: { rua: ruas[i % 4], numero: String(100 + i * 37), cidade: 'Belém', uf: 'PA', bairro: ['Umarizal', 'Nazaré', 'Batista Campos', 'Marco', 'Reduto'][i % 5] }, tags: i % 4 === 0 ? ['VIP', 'Harmonização'] : i % 3 === 0 ? ['Implante'] : [],
    criadoEm: addDays(t, -(200 - i * 14)), lgpd: i !== 9, usoImagem: i === 0,
    odontograma: i === 0 ? { 16: { faces: { O: 'carie' } }, 26: { faces: { O: 'restauracao', M: 'restauracao' } }, 36: { status: 'canal', faces: {} }, 46: { status: 'ausente', faces: {} }, 18: { status: 'extrair', faces: {} } } : i === 2 ? { 46: { status: 'ausente', faces: {} }, 37: { faces: { O: 'restauracao' } } } : {},
    anamnese: anam[i] ? { data: addDays(t, -60), r: anam[i], assinatura: demoAssin(nome) } : null,
  }));
  const procs = DB.all('procedures'); const P = n => procs.find(p => p.nome.startsWith(n)) || procs[0];
  const pick = DEMO_EVOL.map(e => e[0]);
  const lotes = { Toxina: ['Toxina botulínica 100U', 'TX2309A'], 'Ácido hialurônico': ['Ácido hialurônico 1ml (lábios)', 'AH8812'], Bioestimulador: ['Bioestimulador (frasco)', 'BIO551'], Anestésico: ['Anestésico lidocaína 2% c/ epinefrina', 'AN3321'], 'Gel clareador': ['Gel clareador 35%', 'CL202'] };
  const prods = [['Toxina botulínica 100U', 'Toxina botulínica', 'frasco', 2, 890, [['TX2309A', addMonths(t, 8), 3], ['TX2311B', addMonths(t, 1).slice(0, 8) + '20', 1]]], ['Ácido hialurônico 1ml (lábios)', 'Ácido hialurônico', 'seringa', 3, 420, [['AH8812', addMonths(t, 14), 2]]], ['Bioestimulador (frasco)', 'Bioestimulador', 'frasco', 2, 780, [['BIO551', addMonths(t, 10), 4]]], ['Anestésico lidocaína 2% c/ epinefrina', 'Anestésicos', 'tubete', 50, 2.8, [['AN3321', addMonths(t, 11), 120]]], ['Resina composta A2', 'Materiais restauradores', 'seringa', 3, 95, [['RS7781', addMonths(t, 20), 5]]], ['Luvas de procedimento M', 'Descartáveis / EPI', 'caixa', 5, 38, [['', '', 3]]], ['Gel clareador 35%', 'Clareamento', 'kit', 2, 160, [['CL202', addDays(t, 25), 2]]], ['Protetor solar FPS 50', 'Dermocosméticos', 'unidade', 4, 45, [['', addMonths(t, 9), 6]]]];
  const prodId = {};
  prods.forEach(([nome, categoria, unidade, minimo, custo, ls]) => { const p = DB.put('products', { nome, categoria, unidade, minimo, custo, fornecedor: 'Distribuidora', lotes: [] }); prodId[nome] = p.id; ls.forEach(([lote, validade, qtd]) => Stock.entrada(p.id, { qtd, lote, validade, custo, data: addDays(t, -30), obs: 'Estoque inicial' })); });
  // evolução de exemplo; as antigas já aparecem assinadas e trancadas, as dos últimos dias esperam assinatura
  const evol = (p, dia, hora, pr, extra = {}, assinar = true) => {
    const e = DEMO_EVOL.find(x => pr.nome.startsWith(x[0])) || DEMO_EVOL[6]; const l = e[5] && lotes[e[5][0]];
    const r = { pacienteId: p.id, data: dia, procedimentoId: pr.id, procedimentos: [pr.id], procNomes: pr.nome, regiao: e[1], descricao: p.sexo === 'M' ? e[2].replace('com a paciente', 'com o paciente') : e[2], anestesia: e[3].replace(' Registrar aqui o produto usado.', ''), intercorrencias: 'Sem intercorrências.', orientacoes: p.sexo === 'M' ? e[4].replace('Orientada', 'Orientado') : e[4], produtos: l ? [{ produtoId: prodId[l[0]], nome: l[0], lote: l[1], qtd: e[5][1] }] : [], profissional: prof, criadoEm: as(dia, hora), ...extra };
    if (assinar) Object.assign(r, { assinatura: demoAssin(p.nome), assinaturaProf: demoAssin(prof), trancado: true, trancadoEm: as(dia, hora), assinadoEm: as(dia, hora) });
    return DB.put('records', r);
  };
  const horas = ['08:30', '09:30', '10:30', '11:30', '14:00', '15:00', '16:00', '17:00'];
  for (let d = -45; d <= 14; d++) {
    const dia = addDays(t, d); const dw = parseISO(dia).getDay(); if (dw === 0) continue;
    const n = d === 0 ? 5 : (Math.abs(d * 7) % 3) + 1; const ocup = new Set();
    for (let k = 0; k < n; k++) {
      const p = ps[(Math.abs(d) * 3 + k * 5) % ps.length]; let pr = P(pick[(Math.abs(d) + k) % pick.length]);
      if (p === ps[7] && pr.categoria !== 'Odontologia') pr = P('Profilaxia'); // paciente menor de idade: só odontologia
      const st = d < 0 ? (k % 7 === 3 || (d % 9 === 0 && k === 1) ? 'Faltou' : 'Atendido') : d === 0 ? (k < 2 ? 'Atendido' : 'Confirmado') : (k % 2 ? 'Confirmado' : 'Agendado');
      let h = (k * 2 + Math.abs(d)) % horas.length; if (d === 0) h = k; while (ocup.has(h)) h = (h + 1) % horas.length; ocup.add(h);
      const a = DB.put('appointments', { pacienteId: p.id, data: dia, hora: horas[h], duracao: pr.duracao, procedimentos: [pr.id], status: st, valor: pr.preco, obs: '' });
      if (st === 'Atendido') {
        evol(p, dia, horas[h], pr, { agendamentoId: a.id }, d < -2);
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
  DB.put('budgets', { pacienteId: ps[2].id, data: addDays(t, -3), validade: addDays(t, 27), status: 'Em aberto', itens: [{ procId: P('Implante').id, nome: P('Implante').nome, dente: '46', qtd: 1, valor: P('Implante').preco }, { procId: P('Coroa').id, nome: P('Coroa').nome, dente: '46', qtd: 1, valor: P('Coroa').preco }], desconto: 300, condicoes: 'Entrada + 6x sem juros no cartão', obs: '' });
  [0, 1, 2].forEach(i => DB.put('transactions', { tipo: 'receita', descricao: 'Plano de tratamento — parcela ' + (i + 1) + '/3', categoria: 'Procedimentos', valor: 800, vencimento: addMonths(t, i - 1), pagoEm: i === 0 ? addMonths(t, -1) : null, forma: 'Boleto', pacienteId: ps[1].id, pacienteNome: ps[1].nome, parcela: `${i + 1}/3` }));
  const tox = P('Toxina botulínica — terço superior');
  [[ps[3], -112], [ps[6], -125], [ps[9], -98]].forEach(([p, d]) => { DB.put('appointments', { pacienteId: p.id, data: addDays(t, d), hora: '10:00', duracao: 45, procedimentos: [tox.id], status: 'Atendido', valor: tox.preco, obs: '' }); evol(p, addDays(t, d), '10:00', tox); });
  const d60 = addDays(t, -60), d46 = addDays(t, -46);
  DB.put('facemaps', { pacienteId: ps[0].id, data: d60, produto: 'Toxina botulínica 100U', lote: 'TX2309A', regiao: 'Terço superior', obs: '', pontos: [[150, 98, 4], [125, 104, 2], [175, 104, 2], [104, 112, 2], [196, 112, 2], [150, 130, 4], [132, 132, 4], [168, 132, 4], [84, 166, 4], [216, 166, 4]].map(([x, y, u]) => ({ x, y, u })) });
  // Mariana: história completa (toxina, revisão, adendo e documentos)
  const m0 = ps[0], nome0 = 'Mariana Costa Lima';
  evol(m0, d60, '10:30', tox, { descricao: 'Avaliação em repouso e em movimento, com fotografias. Assepsia da pele e marcação dos pontos. Aplicação de 32 U em glabela, frontal e região periorbicular, conforme o mapa facial desta data.', adendos: [{ id: 'ad' + uid(), em: as(addDays(d60, 1), '09:10'), autor: prof, texto: 'Paciente relatou por telefone um pequeno hematoma na região periorbicular direita, sem dor. Orientada compressa fria e acompanhamento.' }] });
  evol(m0, d46, '11:00', P('Retorno'), { regiao: 'Terço superior', descricao: 'Retorno de toxina botulínica. Resposta simétrica em glabela e frontal, sem queda de pálpebra. Hematoma resolvido. Paciente satisfeita. Sem necessidade de complemento.', orientacoes: 'Próxima avaliação em cerca de 4 meses.' });
  const doc = (p, tplId, dia, campos, extra = {}, assinar = true) => {
    const tpl = S().docs.find(x => x.id === tplId); if (!tpl) return;
    const d = { pacienteId: p.id, tplId, data: dia, tipo: tpl.tipo, titulo: tpl.titulo, base: tpl.texto, campos, assina: !!tpl.assina, ...extra };
    d.texto = Docs.compor(d);
    if (assinar) { const em = as(dia, '10:15'), menor = Docs.menor(p), quem = menor ? 'responsavel' : 'paciente', n = menor ? p.responsavel.replace(/ \(.*/, '') : p.nome; Object.assign(d, { congeladoEm: em, assinadoEm: em, assinatura: demoAssin(n), prof: Docs.profAtual(), assinaturas: { [quem]: { nome: n, doc: menor ? p.responsavelCpf : p.cpf, img: demoAssin(n), em }, profissional: { nome: prof, doc: S().clinica.cro, img: demoAssin(prof), em } } }); }
    return DB.put('documents', d);
  };
  doc(m0, 'lgpd', d60, { 'Mensagens de novidades e campanhas': 'AUTORIZO', 'Conversar sobre o tratamento por WhatsApp': 'AUTORIZO' });
  doc(m0, 'tcle_toxina', d60, { 'Regiões tratadas': 'Glabela, frontal e periorbicular', 'Produto e marca': 'Toxina botulínica 100U (exemplo)', Lote: 'TX2309A', Validade: fmtDate(addMonths(t, 8)), 'Total aplicado': '32 U', 'Dúvidas e respostas': 'Perguntou se pode viajar de avião no dia seguinte. Orientada a aguardar 24 horas.' });
  doc(m0, 'pos_toxina', d60, { 'Data do retorno': d46 }, {}, false);
  doc(m0, 'imagem', d46, { 'Uso em ensino e ciência': 'NÃO AUTORIZO', 'Divulgação em redes sociais e site': 'AUTORIZO', 'Rosto identificável': 'NÃO', 'Limites combinados': 'Somente a região da testa.' });
  doc(m0, 'tcle_exodontia', addDays(t, -1), { 'Dente(s)': '18', 'Motivo da indicação': 'dente sem espaço, com inflamação de repetição na gengiva' }, {}, false);
  doc(ps[2], 'contrato', addDays(t, -2), { 'Serviços contratados': 'implante e coroa na região do dente 46', 'Início previsto': 'próxima consulta', 'Duração estimada': '6 a 8 meses', 'Valor total': '5.400,00', 'Forma de pagamento': 'entrada e 6 parcelas no cartão', 'Prazo de devolução em dias': '10' }, { duasVias: true, testemunhas: true }, false);
  doc(ps[2], 'exames', addDays(t, -3), { 'Exames solicitados': 'Tomografia computadorizada de feixe cônico', 'Região ou dentes': 'região do 46', 'Objetivo do exame': 'planejamento de implante' }, {}, false);
  doc(ps[7], 'lgpd', addDays(t, -20), { 'Mensagens de novidades e campanhas': 'NÃO AUTORIZO', 'Conversar sobre o tratamento por WhatsApp': 'AUTORIZO' });
  DEMO_EXTRA.forEach(f => { try { f(ps, t); } catch (e) { console.error('demo', e); } });
}
