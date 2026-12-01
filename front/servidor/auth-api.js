// auth-api.js - API mock de autenticacao da clinica (Aula 4)
//
// Servidor HTTP escrito so com o modulo 'http' do Node: nao precisa instalar
// nada. Ele existe porque o json-server sozinho nao sabe autenticar - ele
// entrega qualquer recurso para qualquer um que peca.
//
// Rode com:   node auth-api.js
// Ele sobe em http://0.0.0.0:3001 (porta 3001 para nao brigar com o
// json-server da Aula 3, que usa a 3000).
//
// Endpoints:
//   POST /login      { email, senha }  -> 200 { token, usuario } | 401
//   GET  /medicos    (Authorization: Bearer <token>) -> 200 [...] | 401
//   GET  /perfil     (Authorization: Bearer <token>) -> 200 {...} | 401
//   POST /sinais-vitais (Authorization: Bearer <token>)
//        { consultaId, frequenciaMedia, quantidadeLeituras, origem } -> 201 | 400 | 401
//
// ATENCAO - este servidor e didatico, NAO e um modelo de producao:
//   - as senhas estao em texto puro no codigo (o certo e guardar um hash,
//     com bcrypt/argon2);
//   - o "token" e um texto aleatorio guardado em memoria, nao um JWT assinado;
//   - o servidor fala HTTP, nao HTTPS.
// Cada um desses tres pontos e discutido no Momento 1.

const http = require('http');
const crypto = require('crypto');
const { gerarAgendaClinica } = require('./gerar-agenda-clinica');

const PORTA = Number(process.env.PORT) || 3001;

// "Banco" de usuarios da clinica. Em producao: hash da senha, nunca o texto.
const USUARIOS = [
  { id: 1, email: 'recepcao@clinica.com', senha: 'clinica123', nome: 'Recepção', perfil: 'recepcao' },
  { id: 2, email: 'joao@clinica.com',     senha: 'medico123',  nome: 'Dr. João de Oliveira', perfil: 'medico' },
];

const MEDICOS = [
  { id: 1, nome: 'Dra Camila Rocha', especialidade: 'Cardiologia', crm: '513115-SP' },
  { id: 2, nome: 'Dr Roberto Mendes', especialidade: 'Cardiologia', crm: '402887-SP' },
  { id: 3, nome: 'Dra Ana Lima', especialidade: 'Cardiologia', crm: '377210-SP' },
  { id: 4, nome: 'Dra Beatriz Souza', especialidade: 'Ginecologia', crm: '298114-SP' },
  { id: 5, nome: 'Dr Carlos Santos', especialidade: 'Pneumologia', crm: '310552-SP' },
  { id: 6, nome: 'Dr João de Oliveira', especialidade: 'Clínico Geral', crm: '120934-SP' },
  { id: 7, nome: 'Dr Paulo Ferraz', especialidade: 'Urologia', crm: '445871-SP' },
  { id: 8, nome: 'Dra Helena Duarte', especialidade: 'Dermatologia', crm: '267300-SP' },
];

// Tokens validos, em memoria: token -> id do usuario.
// Reiniciar o servidor invalida todas as sessoes (isso e proposital: os
// alunos veem o app cair para a tela de login quando o token deixa de valer).
const SESSOES = new Map();

function json(res, status, corpo) {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(texto);
}

const LIMITE_CORPO_BYTES = 64 * 1024;

function lerCorpo(req, logar = true) {
  return new Promise((resolve) => {
    let dados = '';
    let excedido = false;
    req.on('data', (pedaco) => {
      if (excedido) return;
      dados += pedaco;
      if (Buffer.byteLength(dados, 'utf8') > LIMITE_CORPO_BYTES) {
        excedido = true;
        resolve(null);
        req.destroy();
      }
    });
    req.on('end', () => {
      if (excedido) return;
      if (logar) console.log('  corpo recebido (texto puro):', dados);
      try { resolve(JSON.parse(dados || '{}')); } catch (e) { resolve(null); }
    });
  });
}

// "Prontuário" em memória: registros de sinais vitais (Aula 7).
const PRONTUARIO = [];

// Base de consultas em memória (Aula 8).
const CONSULTAS = [
  {
    id: 'c1',
    medico: 'Dra Camila Rocha',
    especialidade: 'Cardiologia',
    data: new Date(2026, 7, 8).toISOString(),
    hora: '14:30',
    unidade: 'Clínica Centro',
    status: 'proxima',
    pacienteId: 1,
  },
  {
    id: 'c2',
    medico: 'Dr Roberto Mendes',
    especialidade: 'Cardiologia',
    data: new Date(2026, 7, 15).toISOString(),
    hora: '09:00',
    unidade: 'Clínica Centro',
    status: 'proxima',
    pacienteId: 1,
  },
  {
    id: 'c3',
    medico: 'Dra Ana Lima',
    especialidade: 'Dermatologia',
    data: new Date(2026, 7, 22).toISOString(),
    hora: '16:00',
    unidade: 'Clínica Norte',
    status: 'proxima',
    pacienteId: 1,
  },
];

// Dispositivos registrados para Push Notifications (Aula 9).
// Mapeamento: token -> { token, usuarioId, usuarioNome, plataforma, registradoEm }
const DISPOSITIVOS = new Map();

// Base volumosa da agenda da clínica para conferência de conflitos pela recepção (Aula 10).
const AGENDA_CLINICA = gerarAgendaClinica({ total: 4000 });

function usuarioDoToken(req) {
  const cabecalho = req.headers['authorization'] || '';
  const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null;
  if (!token) return null;
  const id = SESSOES.get(token);
  if (!id) return null;
  return USUARIOS.find((u) => u.id === id) || null;
}

const servidor = http.createServer(async (req, res) => {
  console.log(`${req.method} ${req.url}`);

  if (req.method === 'OPTIONS') return json(res, 204, {});

  // ---------------------------------------------------------------- LOGIN
  if (req.method === 'POST' && req.url === '/login') {
    const corpo = await lerCorpo(req, false);
    if (!corpo || !corpo.email || !corpo.senha) {
      return json(res, 400, { erro: 'Informe e-mail e senha.' });
    }
    const usuario = USUARIOS.find(
      (u) => u.email === corpo.email && u.senha === corpo.senha
    );
    if (!usuario) {
      // 401: "eu nao sei quem voce e". Repare que a mensagem NAO diz se o
      // que errou foi o e-mail ou a senha - dizer isso entrega ao atacante
      // quais e-mails existem no sistema.
      return json(res, 401, { erro: 'E-mail ou senha inválidos.' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    SESSOES.set(token, usuario.id);
    return json(res, 200, {
      token,
      usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
    });
  }

  // ------------------------------------------------------- ROTAS PROTEGIDAS
  if (req.method === 'GET' && (req.url === '/medicos' || req.url === '/perfil')) {
    const usuario = usuarioDoToken(req);
    if (!usuario) {
      return json(res, 401, { erro: 'Token ausente ou inválido.' });
    }
    if (req.url === '/perfil') {
      return json(res, 200, { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil });
    }
    return json(res, 200, MEDICOS);
  }

  if (req.method === 'POST' && req.url === '/medicos') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    const corpo = await lerCorpo(req);
    if (!corpo?.nome || !corpo?.especialidade || !corpo?.crm) {
      return json(res, 400, { erro: 'Informe nome, especialidade e CRM.' });
    }
    const novo = {
      id: Date.now(),
      nome: String(corpo.nome).trim(),
      especialidade: String(corpo.especialidade).trim(),
      crm: String(corpo.crm).trim(),
      ...(corpo.email ? { email: String(corpo.email).trim() } : {}),
      ...(corpo.telefone ? { telefone: String(corpo.telefone).trim() } : {}),
      ...(corpo.fotoUri ? { fotoUri: corpo.fotoUri } : {}),
    };
    MEDICOS.unshift(novo);
    return json(res, 201, novo);
  }

  if (req.url.startsWith('/medicos/') && req.method === 'PUT') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    const id = req.url.split('/')[2];
    const index = MEDICOS.findIndex((m) => String(m.id) === String(id));
    if (index === -1) return json(res, 404, { erro: 'Médico não encontrado.' });
    const corpo = await lerCorpo(req);
    if (!corpo) return json(res, 400, { erro: 'Corpo da requisição inválido.' });
    MEDICOS[index] = {
      ...MEDICOS[index],
      ...(corpo.nome ? { nome: String(corpo.nome).trim() } : {}),
      ...(corpo.especialidade ? { especialidade: String(corpo.especialidade).trim() } : {}),
      ...(corpo.crm ? { crm: String(corpo.crm).trim() } : {}),
      email: corpo.email ?? MEDICOS[index].email,
      telefone: corpo.telefone ?? MEDICOS[index].telefone,
      fotoUri: corpo.fotoUri !== undefined ? corpo.fotoUri : MEDICOS[index].fotoUri,
    };
    return json(res, 200, MEDICOS[index]);
  }

  // ------------------------------------------------- SINAIS VITAIS (Aula 7)
  // Recebe a média de frequência cardíaca importada via Bluetooth (ou
  // digitada manualmente) e grava no "prontuário" em memória.
  if (req.method === 'POST' && req.url === '/sinais-vitais') {
    const usuario = usuarioDoToken(req);
    if (!usuario) {
      return json(res, 401, { erro: 'Token ausente ou inválido.' });
    }
    // Lido sem log: sinal vital é dado de saúde e não vai para o console.
    const corpo = await lerCorpo(req, false);
    const bpm = Number(corpo?.frequenciaMedia);
    if (!corpo || !corpo.consultaId || !Number.isFinite(bpm) || bpm < 20 || bpm > 250) {
      return json(res, 400, { erro: 'Informe a consulta e uma frequência cardíaca entre 20 e 250 bpm.' });
    }
    const registro = {
      id: PRONTUARIO.length + 1,
      consultaId: corpo.consultaId,
      frequenciaMedia: Math.round(bpm),
      quantidadeLeituras: Number(corpo.quantidadeLeituras) || 1,
      origem: corpo.origem === 'manual' ? 'manual' : 'bluetooth',
      registradoPor: usuario.id,
      registradoEm: new Date().toISOString(),
    };
    PRONTUARIO.push(registro);
    console.log(`  sinal vital #${registro.id} gravado (consulta ${registro.consultaId}, origem ${registro.origem})`);
    return json(res, 201, registro);
  }

  // ----------------------------------------------------- CONSULTAS (Aula 8)
  if (req.url === '/consultas' && req.method === 'GET') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    return json(res, 200, CONSULTAS);
  }

  if (req.url === '/consultas' && req.method === 'POST') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    const corpo = await lerCorpo(req);
    if (!corpo || !corpo.medico || !corpo.hora) {
      return json(res, 400, { erro: 'Dados de agendamento incompletos.' });
    }
    const novaConsulta = {
      id: corpo.id || `c${Date.now()}`,
      medico: corpo.medico,
      especialidade: corpo.especialidade || '',
      data: corpo.data || new Date().toISOString(),
      hora: corpo.hora,
      unidade: corpo.unidade || 'Clínica Centro',
      status: 'proxima',
      pacienteId: usuario.id,
      criadoEm: new Date().toISOString(),
    };
    CONSULTAS.push(novaConsulta);
    console.log(`  consulta agendada no servidor: ${novaConsulta.id} (${novaConsulta.medico} às ${novaConsulta.hora})`);
    return json(res, 201, novaConsulta);
  }

  if (req.url.startsWith('/consultas/') && req.method === 'PUT') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    const id = req.url.split('/')[2];
    const corpo = await lerCorpo(req);
    if (!corpo) return json(res, 400, { erro: 'Corpo da requisição inválido.' });
    const index = CONSULTAS.findIndex((c) => c.id === id);
    if (index === -1) return json(res, 404, { erro: 'Consulta não encontrada.' });
    CONSULTAS[index] = {
      ...CONSULTAS[index],
      ...(corpo.data ? { data: corpo.data } : {}),
      ...(corpo.hora ? { hora: corpo.hora } : {}),
      atualizadoEm: new Date().toISOString(),
    };
    console.log(`  consulta remarcada/atualizada no servidor: ${id}`);
    return json(res, 200, CONSULTAS[index]);
  }

  if (req.url.startsWith('/consultas/') && req.method === 'DELETE') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    const id = req.url.split('/')[2];
    const index = CONSULTAS.findIndex((c) => c.id === id);
    if (index === -1) return json(res, 404, { erro: 'Consulta não encontrada.' });
    CONSULTAS[index].status = 'cancelada';
    CONSULTAS[index].canceladoEm = new Date().toISOString();
    console.log(`  consulta cancelada no servidor via DELETE: ${id}`);
    return json(res, 200, { sucesso: true, id, status: 'cancelada' });
  }

  // ------------------------------------------------------- AGENDA DA CLÍNICA (Aula 10)
  if (req.url === '/agenda/consultas' && req.method === 'GET') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });
    if (usuario.perfil !== 'recepcao') {
      return json(res, 403, { erro: 'Acesso restrito à recepção.' });
    }
    return json(res, 200, AGENDA_CLINICA);
  }

  // -------------------------------------------------- DISPOSITIVOS PUSH (Aula 9)
  if (req.url === '/dispositivos' && req.method === 'POST') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token de autenticação ausente ou inválido.' });

    const corpo = await lerCorpo(req);
    if (!corpo || !corpo.token) {
      return json(res, 400, { erro: 'Informe o token do dispositivo.' });
    }

    const registro = {
      token: corpo.token,
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      plataforma: corpo.plataforma || 'desconhecida',
      registradoEm: new Date().toISOString(),
    };

    DISPOSITIVOS.set(corpo.token, registro);
    console.log(`  dispositivo push registrado na API: ${usuario.nome} (#${usuario.id}) -> ${corpo.token}`);
    return json(res, 201, { sucesso: true, dispositivo: registro });
  }

  if (req.url === '/dispositivos' && req.method === 'GET') {
    const usuario = usuarioDoToken(req);
    if (!usuario) return json(res, 401, { erro: 'Token de autenticação ausente ou inválido.' });

    const lista = Array.from(DISPOSITIVOS.values()).filter((d) => d.usuarioId === usuario.id);
    return json(res, 200, lista);
  }

  json(res, 404, { erro: 'Rota não encontrada.' });
});

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log(`API de autenticação da clínica em http://localhost:${PORTA}`);
  console.log('Usuários de teste:');
  USUARIOS.forEach((u) => console.log(`  ${u.email} / ${u.senha}`));
});
