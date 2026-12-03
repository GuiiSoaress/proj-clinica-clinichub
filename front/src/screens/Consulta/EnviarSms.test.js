// src/screens/Consulta/EnviarSms.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import EnviarSms from './EnviarSms';
import {
  verificarDisponibilidadeAparelho,
  pedirEnvioPeloAparelho,
  pedirEnvioPeloServidor,
  consultarHistoricoSms,
} from '../../services/sms';
import { get } from '../../services/api';

jest.mock('../../services/api', () => ({
  get: jest.fn(),
}));

jest.mock('../../services/sms', () => ({
  ...jest.requireActual('../../services/sms'),
  verificarDisponibilidadeAparelho: jest.fn(),
  pedirEnvioPeloAparelho: jest.fn(),
  pedirEnvioPeloServidor: jest.fn(),
  consultarHistoricoSms: jest.fn(),
}));

const navigation = { goBack: jest.fn() };
const route = {
  params: {
    consulta: {
      id: 101,
      paciente: 'Maria Oliveira',
      pacienteTelefone: '(11) 99999-8888',
      data: new Date('2026-12-20T14:00:00'),
      hora: '14:00',
      status: 'proxima',
    },
  },
};

beforeEach(() => {
  jest.clearAllMocks();
  verificarDisponibilidadeAparelho.mockResolvedValue(true);
  consultarHistoricoSms.mockResolvedValue({ mensagens: [] });
});

describe('Tela EnviarSms (Aula 13)', () => {
  it('exibe aviso de privacidade, contador e alerta quando ultrapassa 160 caracteres', async () => {
    await render(<EnviarSms navigation={navigation} route={route} />);
    expect(screen.getByTestId('aviso-lgpd-sms')).toBeOnTheScreen();
    expect(screen.getByTestId('sms-contador')).toHaveTextContent(/1 segmento/);

    await fireEvent.changeText(screen.getByTestId('campo-sms-texto'), 'a'.repeat(165));
    expect(screen.getByTestId('sms-contador')).toHaveTextContent(/2 segmento/);
    expect(screen.getByTestId('sms-alerta-segmentos')).toBeOnTheScreen();
  });

  it('pede confirmação informando quantos SMS serão cobrados e exibe status enfileirada', async () => {
    pedirEnvioPeloServidor.mockResolvedValueOnce({ id: 'sm123', status: 'enfileirada' });

    await render(<EnviarSms navigation={navigation} route={route} />);
    await waitFor(() => expect(verificarDisponibilidadeAparelho).toHaveBeenCalled());

    await fireEvent.press(screen.getByTestId('botao-sms-servidor'));
    expect(screen.getByTestId('confirmacao-sms-servidor')).toHaveTextContent(/1 SMS/);

    await fireEvent.press(screen.getByTestId('botao-confirmar-sms-servidor'));
    await waitFor(() => expect(screen.getByTestId('retorno-sms-servidor')).toBeOnTheScreen());
    expect(screen.getByTestId('retorno-sms-servidor')).toHaveTextContent(/enfileirada/i);
  });

  it('no envio pelo aparelho mostra retorno honesto sem tratar unknown como entregue', async () => {
    pedirEnvioPeloAparelho.mockResolvedValueOnce({ result: 'unknown', destinatarios: ['+5511999998888'] });

    await render(<EnviarSms navigation={navigation} route={route} />);
    await waitFor(() => expect(screen.getByTestId('botao-sms-aparelho')).toBeEnabled());

    await fireEvent.press(screen.getByTestId('botao-sms-aparelho'));
    await waitFor(() => expect(screen.getByTestId('retorno-sms-aparelho')).toBeOnTheScreen());
    expect(screen.getByTestId('retorno-sms-aparelho')).toHaveTextContent(/Confira no seu app de mensagens/);
  });

  it('já preenche o telefone formatado quando vem na consulta', async () => {
    const rotaComDigitos = {
      params: { consulta: { ...route.params.consulta, pacienteTelefone: '11999990002' } },
    };
    await render(<EnviarSms navigation={navigation} route={rotaComDigitos} />);
    expect(screen.getByTestId('campo-sms-telefone').props.value).toBe('(11) 99999-0002');
  });

  it('busca o telefone do paciente na API quando não veio nos parâmetros da rota', async () => {
    get.mockResolvedValueOnce({ id: 101, pacienteTelefone: '11988887777' });
    const rotaSemTelefone = {
      params: { consulta: { ...route.params.consulta, pacienteTelefone: null } },
    };

    await render(<EnviarSms navigation={navigation} route={rotaSemTelefone} />);
    await waitFor(() =>
      expect(screen.getByTestId('campo-sms-telefone').props.value).toBe('(11) 98888-7777')
    );
    expect(get).toHaveBeenCalledWith('/consultas/101');
  });
});
