// App.test.js
// Testes de INTEGRAÇÃO dos fluxos críticos (login, agendamento, cancelamento, remarcação
// e permissões por perfil) com o App inteiro renderizado em memória.
//
// O que é falso aqui:
// - `fetch` global: responde no contrato da API Spring Boot (`back/`);
// - service de lembretes e de push: espiões;
// - biometria: aparelho sem sensor (login por senha).
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import App from './App';
import { agendarLembrete, cancelarLembrete } from './src/services/lembretes';
import { definirTokenAtivo } from './src/services/api';
import { configuracaoApi, TEMPO_LIMITE_MS } from './src/services/api';

jest.mock('./src/services/lembretes', () => ({
  configurarHandler: jest.fn(),
  prepararCanal: jest.fn(),
  Notifications: {
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
    getLastNotificationResponseAsync: jest.fn(async () => null),
  },
  agendarLembrete: jest.fn(),
  cancelarLembrete: jest.fn(),
  sincronizarLembretes: jest.fn(async () => true),
}));

jest.mock('./src/services/push', () => ({
  manterRegistroAtualizado: jest.fn(async () => ({ registrado: false })),
}));

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(async () => false),
  isEnrolledAsync: jest.fn(async () => false),
  authenticateAsync: jest.fn(),
}));

const TETO = { timeout: 5000 };
const fetchOriginal = global.fetch;

const resposta = (status, corpo) => ({ ok: status < 300, status, json: async () => corpo });

const MEDICOS_TESTE = [
  { id: 1, nome: 'Dra Camila Rocha', especialidade: 'CARDIOLOGIA', crm: '513115', email: 'camila@clinichub.com' },
  { id: 2, nome: 'Dr Roberto Mendes', especialidade: 'ORTOPEDIA', crm: '612345', email: 'roberto@clinichub.com' },
];

const CONSULTAS_TESTE = [
  {
    id: 101,
    idMedico: 1,
    medicoNome: 'Dra Camila Rocha',
    especialidade: 'CARDIOLOGIA',
    idPaciente: 10,
    pacienteNome: 'Paciente Teste',
    data: '2027-06-20T14:00:00',
    status: 'proxima',
  },
];

let consultasEmMemoria = [];

// "Servidor" falso compatível com os endpoints do backend Spring Boot.
function apiFalsa(url, opcoes = {}) {
  const metodo = opcoes.method || 'GET';
  const caminho = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];

  if (caminho === '/login' && metodo === 'POST') {
    const { login, senha } = JSON.parse(opcoes.body);
    if (login === 'paciente@clinichub.com' && senha === '123456') {
      return Promise.resolve(
        resposta(200, {
          token: 'token-paciente',
          usuario: { id: 3, nome: 'Paciente Teste', email: login, perfil: 'paciente', pacienteId: 10, precisaTrocarSenha: false },
        })
      );
    }
    if (login === 'camila@clinichub.com' && senha === '123456') {
      return Promise.resolve(
        resposta(200, {
          token: 'token-medico',
          usuario: { id: 2, nome: 'Dra Camila Rocha', email: login, perfil: 'medico', medicoId: 1, precisaTrocarSenha: false },
        })
      );
    }
    if (login === 'novo.medico@clinichub.com' && senha === 'temp123') {
      return Promise.resolve(
        resposta(200, {
          token: 'token-medico-novo',
          usuario: { id: 4, nome: 'Dr Novo Medico', email: login, perfil: 'medico', medicoId: 2, precisaTrocarSenha: true },
        })
      );
    }
    if (login === 'admin@clinichub.com' && senha === '123456') {
      return Promise.resolve(
        resposta(200, {
          token: 'token-recepcao',
          usuario: { id: 1, nome: 'Recepção Admin', email: login, perfil: 'recepcao', precisaTrocarSenha: false },
        })
      );
    }
    return Promise.resolve(resposta(401, { mensagem: 'E-mail ou senha inválidos.' }));
  }

  if (caminho === '/cadastro' && metodo === 'POST') {
    const body = JSON.parse(opcoes.body);
    return Promise.resolve(
      resposta(201, {
        token: 'token-novo-paciente',
        usuario: { id: 9, nome: body.nome, email: body.email, perfil: 'paciente', pacienteId: 99, precisaTrocarSenha: false },
      })
    );
  }

  if (caminho === '/perfil/senha' && metodo === 'PUT') {
    return Promise.resolve(
      resposta(200, {
        id: 4,
        nome: 'Dr Novo Medico',
        email: 'novo.medico@clinichub.com',
        perfil: 'medico',
        medicoId: 2,
        precisaTrocarSenha: false,
      })
    );
  }

  if (caminho === '/perfil/dados' && metodo === 'GET') {
    return Promise.resolve(
      resposta(200, {
        id: 3,
        nome: 'Paciente Teste',
        email: 'paciente@clinichub.com',
        perfil: 'paciente',
        cpf: '529.982.247-25',
        telefone: '(11) 99999-8888',
        endereco: {
          cep: '01310100',
          logradouro: 'Av. Paulista',
          numero: '1200',
          bairro: 'Bela Vista',
          cidade: 'São Paulo',
          uf: 'SP',
        },
      })
    );
  }

  if (caminho === '/medicos' && metodo === 'GET') {
    return Promise.resolve(resposta(200, { content: MEDICOS_TESTE }));
  }

  if (/^\/medicos\/\d+\/horarios$/.test(caminho) && metodo === 'GET') {
    return Promise.resolve(
      resposta(200, { medicoId: 1, data: '2026-12-15', disponiveis: ['09:00', '12:00', '15:30'], ocupados: [] })
    );
  }

  if (caminho === '/consultas' && metodo === 'GET') {
    return Promise.resolve(resposta(200, { content: consultasEmMemoria }));
  }

  if (/^\/consultas\/\d+$/.test(caminho) && metodo === 'GET') {
    const id = Number(caminho.split('/').pop());
    const encontrada = consultasEmMemoria.find((c) => c.id === id);
    return Promise.resolve(resposta(encontrada ? 200 : 404, encontrada || {}));
  }

  if (caminho === '/consultas' && metodo === 'POST') {
    const body = JSON.parse(opcoes.body);
    const med = MEDICOS_TESTE.find((m) => m.id === Number(body.idMedico)) || MEDICOS_TESTE[0];
    const criada = {
      id: 202,
      idMedico: med.id,
      medicoNome: med.nome,
      especialidade: med.especialidade,
      idPaciente: body.idPaciente || 10,
      pacienteNome: 'Paciente Teste',
      data: body.data,
      status: 'proxima',
    };
    consultasEmMemoria = [...consultasEmMemoria, criada];
    return Promise.resolve(resposta(201, criada));
  }

  if (/^\/consultas\/\d+\/concluir$/.test(caminho) && metodo === 'PUT') {
    const id = Number(caminho.split('/')[2]);
    consultasEmMemoria = consultasEmMemoria.map((c) =>
      c.id === id ? { ...c, status: 'concluida' } : c
    );
    const atual = consultasEmMemoria.find((c) => c.id === id);
    return Promise.resolve(resposta(200, atual || {}));
  }

  if (/^\/consultas\/\d+$/.test(caminho) && metodo === 'PUT') {
    const id = Number(caminho.split('/').pop());
    const body = JSON.parse(opcoes.body);
    consultasEmMemoria = consultasEmMemoria.map((c) =>
      c.id === id ? { ...c, data: body.data } : c
    );
    const atual = consultasEmMemoria.find((c) => c.id === id) || { ...CONSULTAS_TESTE[0], data: body.data };
    return Promise.resolve(resposta(200, atual));
  }

  if (caminho === '/consultas' && metodo === 'DELETE') {
    const body = JSON.parse(opcoes.body);
    consultasEmMemoria = consultasEmMemoria.map((c) =>
      c.id === Number(body.idConsulta)
        ? { ...c, status: 'cancelada', motivoCancelamento: body.motivo }
        : c
    );
    return Promise.resolve(resposta(204, {}));
  }

  return Promise.resolve(resposta(200, {}));
}

beforeEach(() => {
  jest.clearAllMocks();
  SecureStore.__limpar();
  definirTokenAtivo(null);
  consultasEmMemoria = CONSULTAS_TESTE.map((c) => ({ ...c }));
  global.fetch = jest.fn(apiFalsa);
  agendarLembrete.mockResolvedValue({ agendado: true, identificador: 'n1' });
  cancelarLembrete.mockResolvedValue(true);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = fetchOriginal;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

// ---------------------------------------------------------------- helpers
async function abrirApp() {
  await render(<App />);
  return screen.findByTestId('tela-login', {}, TETO);
}

async function preencherLogin(email, senha) {
  await fireEvent.changeText(screen.getByTestId('campo-email'), email);
  await fireEvent.changeText(screen.getByTestId('campo-senha'), senha);
  await fireEvent.press(screen.getByTestId('botao-entrar'));
}

async function entrar(email = 'paciente@clinichub.com', senha = '123456') {
  await abrirApp();
  await preencherLogin(email, senha);
  return screen.findByTestId('tela-inicio', {}, TETO);
}

async function escolherMedico(id = 1) {
  await fireEvent.press(screen.getByTestId('atalho-agendar'));
  await screen.findByTestId('tela-agendar', {}, TETO);
  await fireEvent.press(await screen.findByTestId(`medico-${id}`, {}, TETO));
  await fireEvent.press(screen.getByTestId('botao-agendar'));
  return screen.findByTestId('tela-confirmar', {}, TETO);
}

// ---------------------------------------------------------------- login
describe('fluxo de login', () => {
  it('credencial inválida mostra erro e não entra', async () => {
    await abrirApp();
    await preencherLogin('paciente@clinichub.com', 'senhaerrada');

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent('E-mail ou senha inválidos.');
    expect(screen.queryByTestId('tela-inicio')).toBeNull();
  });

  it('e-mail em formato inválido é barrado antes de chamar a API', async () => {
    await abrirApp();
    await preencherLogin('paciente.clinichub.com', '123456');

    expect(screen.getByTestId('mensagem-erro')).toHaveTextContent(/e-mail válido/);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('API fora do ar: mostra erro compreensível e libera o botão para tentar de novo', async () => {
    global.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
    await abrirApp();
    await preencherLogin('paciente@clinichub.com', '123456');

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent(/Não foi possível conectar ao servidor/);
    expect(screen.getByTestId('botao-entrar')).toHaveTextContent('Entrar');
    expect(screen.getByTestId('botao-entrar')).toBeEnabled();
  });

  it('API lenta (não responde): não fica preso em "Entrando..."', async () => {
    configuracaoApi.tempoLimiteMs = 300;
    global.fetch = jest.fn(() => new Promise(() => {}));
    try {
      await abrirApp();
      await preencherLogin('paciente@clinichub.com', '123456');
      expect(screen.getByTestId('botao-entrar')).toHaveTextContent('Entrando...');

      expect(await screen.findByTestId('mensagem-erro', {}, TETO)).toHaveTextContent(/demorou demais/);
      expect(screen.getByTestId('botao-entrar')).toHaveTextContent('Entrar');
    } finally {
      configuracaoApi.tempoLimiteMs = TEMPO_LIMITE_MS;
    }
  });

  it('credencial válida entra no app e cumprimenta o usuário', async () => {
    await entrar();
    expect(screen.getByTestId('saudacao')).toHaveTextContent(/Paciente/);
    expect(screen.queryByTestId('tela-login')).toBeNull();
  });
});

// ---------------------------------------------------------------- perfis
describe('permissões por perfil', () => {
  it('médico vê Minha Agenda e não vê opção de agendar nem remarcar', async () => {
    await entrar('camila@clinichub.com', '123456');
    expect(screen.queryByTestId('atalho-agendar')).toBeNull();
    expect(screen.getByTestId('atalho-consultas')).toHaveTextContent('Minha Agenda');

    await fireEvent.press(await screen.findByTestId('consulta-101', {}, TETO));
    await screen.findByTestId('tela-confirmada', {}, TETO);
    expect(screen.queryByTestId('botao-remarcar')).toBeNull();
  });

  it('recepção vê Atendimentos e Médicos, mas não vê opção de agendar', async () => {
    await entrar('admin@clinichub.com', '123456');
    expect(screen.queryByTestId('atalho-agendar')).toBeNull();
    expect(screen.getByTestId('atalho-medicos')).toBeOnTheScreen();
    expect(screen.getByTestId('atalho-consultas')).toHaveTextContent('Atendimentos');
  });
});

// ---------------------------------------------------------------- agendamento
describe('fluxo de agendamento', () => {
  it('sem médico escolhido o botão Agendar fica bloqueado', async () => {
    await entrar();
    await fireEvent.press(screen.getByTestId('atalho-agendar'));
    await screen.findByTestId('tela-agendar', {}, TETO);

    expect(screen.getByTestId('botao-agendar')).toBeDisabled();
  });

  it('horário de hoje que já passou é barrado com mensagem', async () => {
    jest.useFakeTimers({
      now: new Date(2026, 10, 26, 18, 0),
      doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate',
        'clearImmediate', 'nextTick', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
        'requestIdleCallback', 'cancelIdleCallback', 'hrtime', 'performance'],
    });
    await entrar();
    await escolherMedico(1);

    await fireEvent.press(screen.getByTestId('dia-26'));
    await fireEvent.press(await screen.findByTestId('horario-12:00', {}, TETO));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(screen.getByTestId('mensagem-erro')).toHaveTextContent(/já passou/);
    expect(screen.queryByTestId('tela-confirmada')).toBeNull();
    expect(agendarLembrete).not.toHaveBeenCalled();
  });

  it('formulário completo confirma, agenda o lembrete e mostra o resumo', async () => {
    await entrar();
    await escolherMedico(1);

    await fireEvent.press(screen.getByTestId('botao-proximo-mes'));
    await fireEvent.press(screen.getByTestId('dia-15'));
    await fireEvent.press(await screen.findByTestId('horario-15:30', {}, TETO));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(await screen.findByTestId('tela-confirmada', {}, TETO)).toBeOnTheScreen();
    expect(screen.getByTestId('titulo-confirmada')).toHaveTextContent('Consulta Confirmada!');
    expect(screen.getByTestId('resumo-medico')).toHaveTextContent('Dra Camila Rocha');
    expect(screen.getByTestId('resumo-hora')).toHaveTextContent('15:30');
    expect(screen.getByTestId('lembrete-programado')).toBeOnTheScreen();
    expect(agendarLembrete).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/consultas$/),
      expect.objectContaining({ method: 'POST' })
    );
  });
});

// ---------------------------------------------------------------- cancelamento
describe('fluxo de cancelamento', () => {
  async function abrirConsulta101() {
    await entrar();
    await fireEvent.press(screen.getByTestId('atalho-consultas'));
    await screen.findByTestId('tela-consultas', {}, TETO);
    await fireEvent.press(await screen.findByTestId('consulta-101', {}, TETO));
    return screen.findByTestId('tela-confirmada', {}, TETO);
  }

  it('pede confirmação antes e, se o usuário desiste, nada é cancelado', async () => {
    await abrirConsulta101();

    await fireEvent.press(screen.getByTestId('botao-cancelar'));
    expect(screen.getByTestId('confirmacao-cancelamento')).toBeOnTheScreen();
    expect(cancelarLembrete).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('botao-manter-consulta'));
    expect(screen.queryByTestId('confirmacao-cancelamento')).toBeNull();
    expect(screen.getByTestId('botao-cancelar')).toBeOnTheScreen();
    expect(cancelarLembrete).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: 'DELETE' }));
  });

  it('depois de confirmar, o registro some das próximas e o lembrete é cancelado', async () => {
    await abrirConsulta101();

    await fireEvent.press(screen.getByTestId('botao-cancelar'));
    await fireEvent.press(screen.getByTestId('botao-confirmar-cancelamento'));

    await waitFor(() => expect(screen.queryByTestId('tela-confirmada')).toBeNull(), TETO);
    expect(screen.getByTestId('tela-consultas')).toBeOnTheScreen();
    expect(screen.queryByTestId('consulta-101')).toBeNull();
    expect(cancelarLembrete).toHaveBeenCalledWith('101');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/consultas$/),
      expect.objectContaining({
        method: 'DELETE',
        body: JSON.stringify({ idConsulta: 101, motivo: 'PACIENTE_DESISTIU' }),
      })
    );

    await fireEvent.press(screen.getByTestId('filtro-cancelada'));
    expect(screen.getByTestId('consulta-101')).toBeOnTheScreen();
  });
});

// ---------------------------------------------------------------- remarcação
describe('fluxo de remarcação', () => {
  it('remarca a consulta, envia PUT para a API e reprograma o lembrete', async () => {
    await entrar();
    await fireEvent.press(screen.getByTestId('atalho-consultas'));
    await screen.findByTestId('tela-consultas', {}, TETO);
    await fireEvent.press(await screen.findByTestId('consulta-101', {}, TETO));
    await screen.findByTestId('tela-confirmada', {}, TETO);

    await fireEvent.press(screen.getByTestId('botao-remarcar'));
    await screen.findByTestId('tela-confirmar', {}, TETO);

    await fireEvent.press(screen.getByTestId('botao-proximo-mes'));
    await fireEvent.press(screen.getByTestId('dia-20'));
    await fireEvent.press(await screen.findByTestId('horario-15:30', {}, TETO));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(await screen.findByTestId('tela-confirmada', {}, TETO)).toBeOnTheScreen();
    expect(screen.getByTestId('titulo-confirmada')).toHaveTextContent('Consulta Remarcada!');
    expect(screen.getByTestId('resumo-hora')).toHaveTextContent('15:30');
    expect(screen.getByTestId('lembrete-programado')).toBeOnTheScreen();
    expect(agendarLembrete).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/consultas\/101$/),
      expect.objectContaining({ method: 'PUT' })
    );
  });
});

// ---------------------------------------------------------------- jornada
describe('jornada completa', () => {
  it('entra, escolhe médico e horário, confirma, vê o resumo e volta com as escolhas limpas', async () => {
    await entrar();
    await escolherMedico(2);
    expect(screen.getByTestId('medico-selecionado')).toHaveTextContent(/Dr Roberto Mendes/);

    await fireEvent.press(screen.getByTestId('botao-proximo-mes'));
    await fireEvent.press(screen.getByTestId('dia-10'));
    await fireEvent.press(await screen.findByTestId('horario-12:00', {}, TETO));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    await screen.findByTestId('tela-confirmada', {}, TETO);
    expect(screen.getByTestId('resumo-medico')).toHaveTextContent('Dr Roberto Mendes');
    expect(screen.getByTestId('resumo-hora')).toHaveTextContent('12:00');

    // Volta ao início do fluxo
    await fireEvent.press(screen.getByTestId('botao-fechar'));
    await waitFor(() => expect(screen.queryByTestId('tela-confirmada')).toBeNull(), TETO);
    await fireEvent.press(screen.getByTestId('atalho-agendar'));
    await screen.findByTestId('tela-agendar', {}, TETO);

    // Escolhas anteriores foram limpas: nenhum médico marcado, botão bloqueado
    expect(screen.getByTestId('medico-2')).not.toBeSelected();
    expect(screen.getByTestId('botao-agendar')).toBeDisabled();
  });
});

// ---------------------------------------------------------------- novos fluxos
describe('primeiro acesso do médico, conclusão de consulta e dados pessoais', () => {
  it('médico com senha provisória precisa definir nova senha antes de acessar o app', async () => {
    await abrirApp();
    await preencherLogin('novo.medico@clinichub.com', 'temp123');

    expect(await screen.findByTestId('tela-definir-nova-senha', {}, TETO)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('campo-nova-senha'), 'novaSenha123');
    await fireEvent.changeText(screen.getByTestId('campo-confirmar-nova-senha'), 'novaSenha123');
    await fireEvent.press(screen.getByTestId('botao-salvar-nova-senha'));

    expect(await screen.findByTestId('tela-inicio', {}, TETO)).toBeOnTheScreen();
  });

  it('médico marca consulta como concluída e ela vai para a aba Concluídas', async () => {
    await entrar('camila@clinichub.com', '123456');
    await fireEvent.press(screen.getByTestId('atalho-consultas'));
    await screen.findByTestId('tela-consultas', {}, TETO);
    await fireEvent.press(await screen.findByTestId('consulta-101', {}, TETO));
    await screen.findByTestId('tela-confirmada', {}, TETO);

    await fireEvent.press(screen.getByTestId('botao-concluir-consulta'));
    await fireEvent.press(screen.getByTestId('botao-confirmar-conclusao'));

    await waitFor(() => {
      expect(screen.getByTestId('titulo-confirmada')).toHaveTextContent('Consulta Concluída');
    }, TETO);
    expect(screen.queryByTestId('botao-cancelar')).toBeNull();
  });

  it('exibe os dados pessoais do usuário na área do Perfil', async () => {
    await entrar();
    await fireEvent.press(screen.getByTestId('atalho-perfil'));
    await screen.findByTestId('tela-perfil', {}, TETO);

    await fireEvent.press(screen.getByTestId('item-dados-pessoais'));
    expect(await screen.findByTestId('tela-dados-pessoais', {}, TETO)).toBeOnTheScreen();
    expect(await screen.findByTestId('dado-cpf', {}, TETO)).toHaveTextContent('529.982.247-25');
    expect(screen.getByTestId('dado-cidade-uf')).toHaveTextContent('São Paulo - SP');
  });
});
