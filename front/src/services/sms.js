// src/services/sms.js
// Serviço de SMS com os dois caminhos explícitos e separados (Aula 13 / ADR 003):
// 1) Aparelho (`expo-sms`): grátis, sai do número do atendente, não confirma envio.
// 2) Servidor (`POST /consultas/:id/sms`): nossa API fala com o gateway (Twilio/simulado),
//    nunca expondo credenciais no app; responde 202 "enfileirada" e cobra por segmento.

import { Platform } from 'react-native';
import * as SMS from 'expo-sms';
import { get, post } from './api';
import { normalizarTelefone, contarSegmentosSms } from '../regras';

export function normalizarNumero(numero) {
  return normalizarTelefone(numero);
}

export function contarSegmentos(texto) {
  return contarSegmentosSms(texto) || 1;
}

export function avaliarTexto(texto) {
  const mensagem = String(texto ?? '');
  const temAcento = /[^\u0000-\u007F]/.test(mensagem);
  const limite = temAcento ? 70 : 160;
  const segmentos = contarSegmentos(mensagem);
  return {
    caracteres: mensagem.length,
    segmentos,
    temAcento,
    limite,
    alerta:
      segmentos > 1
        ? `Atencao: este texto sera cobrado como ${segmentos} mensagens (${limite} chars/segmento).`
        : null,
  };
}

// Modelos sem acento (160 chars GSM-7) e sem dado clínico (LGPD na tela bloqueada).
export const MODELOS = {
  confirmacao: (data = '', hora = '') =>
    `ClinicHub: sua consulta foi confirmada para ${data} as ${hora}. Duvidas, ligue (11) 3254-7000.`,
  lembrete: (hora = '') =>
    `ClinicHub: voce tem uma consulta amanha as ${hora}. Responda SIM para confirmar ou ligue (11) 3254-7000.`,
  cancelamento: (data = '', hora = '') =>
    `ClinicHub: sua consulta de ${data} as ${hora} foi cancelada. Ligue (11) 3254-7000 para remarcar.`,
  remarcacao: (data = '', hora = '') =>
    `ClinicHub: sua consulta foi remarcada para ${data} as ${hora}. Duvidas, ligue (11) 3254-7000.`,
};

export async function verificarDisponibilidadeAparelho() {
  if (Platform.OS === 'web') return false;
  try {
    return await SMS.isAvailableAsync();
  } catch (e) {
    return false;
  }
}

export async function pedirEnvioPeloAparelho(numeros, texto) {
  const disponivel = await verificarDisponibilidadeAparelho();
  if (!disponivel) {
    throw new Error('Este aparelho não consegue enviar SMS (emulador, web ou sem chip).');
  }
  const lista = Array.isArray(numeros) ? numeros : [numeros];
  const normalizados = lista.map(normalizarNumero).filter(Boolean);
  if (normalizados.length === 0) {
    throw new Error('Número inválido. Use DDD + número, ex.: (11) 99999-8888.');
  }
  if (!String(texto ?? '').trim()) {
    throw new Error('Digite o texto da mensagem antes de enviar.');
  }

  // sendSMSAsync abre o app de mensagens; no Android quase sempre volta 'unknown'.
  const { result } = await SMS.sendSMSAsync(normalizados, String(texto).trim());
  return { result: result || 'unknown', destinatarios: normalizados };
}

export async function pedirEnvioPeloServidor(consultaId, { tipo, texto, para } = {}) {
  const normalizado = para ? normalizarNumero(para) : null;
  if (para && !normalizado) {
    throw new Error('Número inválido. Use DDD + número, ex.: (11) 99999-8888.');
  }
  return post(`/consultas/${consultaId}/sms`, {
    ...(tipo ? { tipo } : {}),
    ...(texto ? { texto: String(texto).trim() } : {}),
    ...(normalizado ? { para: normalizado } : {}),
  });
}

export async function consultarHistoricoSms() {
  return get('/sms/mensagens');
}

export async function consultarStatusSms(id) {
  return get(`/sms/mensagens/${id}`);
}
