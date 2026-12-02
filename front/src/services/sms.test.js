// src/services/sms.test.js
import * as SMS from 'expo-sms';
import {
  MODELOS,
  avaliarTexto,
  normalizarNumero,
  pedirEnvioPeloAparelho,
  pedirEnvioPeloServidor,
  verificarDisponibilidadeAparelho,
} from './sms';
import { post } from './api';

jest.mock('./api', () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('service de SMS (Aula 13)', () => {
  it('normaliza número brasileiro para E.164 e rejeita inválido', () => {
    expect(normalizarNumero('(11) 99999-8888')).toBe('+5511999998888');
    expect(normalizarNumero('123')).toBeNull();
  });

  it('calcula segmentos corretamente e alerta acima de 1 segmento', () => {
    const curto = avaliarTexto('Clinica: consulta amanha as 14h.');
    expect(curto.segmentos).toBe(1);
    expect(curto.alerta).toBeNull();

    const longo = avaliarTexto('a'.repeat(161));
    expect(longo.segmentos).toBe(2);
    expect(longo.alerta).toMatch(/2 mensagens/);

    const comAcento = avaliarTexto('ã'.repeat(71));
    expect(comAcento.segmentos).toBe(2);
    expect(comAcento.limite).toBe(70);
  });

  it('modelos de texto não contêm acentos, cabem em 160 chars e não expõem dado clínico', () => {
    const amostras = [
      MODELOS.confirmacao('15/12/2026', '14:00'),
      MODELOS.lembrete('14:00'),
      MODELOS.cancelamento('15/12/2026', '14:00'),
      MODELOS.remarcacao('20/12/2026', '10:00'),
    ];
    amostras.forEach((texto) => {
      expect(/[^\u0000-\u007F]/.test(texto)).toBe(false);
      expect(texto.length).toBeLessThanOrEqual(160);
      expect(texto).not.toMatch(/cardiolog|oncolog|exame|remedio|medicac|diagnost/i);
    });
  });

  it('confere isAvailableAsync antes de enviar pelo aparelho e devolve result sem interpretar unknown', async () => {
    SMS.isAvailableAsync.mockResolvedValueOnce(false);
    expect(await verificarDisponibilidadeAparelho()).toBe(false);

    SMS.isAvailableAsync.mockResolvedValueOnce(false);
    await expect(pedirEnvioPeloAparelho('(11) 99999-8888', 'Oi')).rejects.toThrow(/não consegue enviar/i);
    expect(SMS.sendSMSAsync).not.toHaveBeenCalled();

    SMS.isAvailableAsync.mockResolvedValueOnce(true);
    SMS.sendSMSAsync.mockResolvedValueOnce({ result: 'unknown' });
    const res = await pedirEnvioPeloAparelho('(11) 99999-8888', 'ClinicHub: sua consulta e amanha.');
    expect(res.result).toBe('unknown');
  });

  it('envio pelo servidor chama a API da clínica (nunca o gateway direto)', async () => {
    post.mockResolvedValueOnce({ id: 'msg1', status: 'enfileirada', segmentos: 1 });
    const res = await pedirEnvioPeloServidor(10, { tipo: 'cancelamento', para: '(11) 99999-8888' });
    expect(post).toHaveBeenCalledWith('/consultas/10/sms', {
      tipo: 'cancelamento',
      para: '+5511999998888',
    });
    expect(res.status).toBe('enfileirada');
  });
});
