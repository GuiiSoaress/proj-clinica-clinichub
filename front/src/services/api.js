import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { recuperarSessao } from './sessao';

// Endereço base da API de Autenticação (porta 3001 conforme a Demo)
// No navegador web usa localhost; no dispositivo/emulador tenta extrair o IP do servidor Expo
// (hostUri) e usa o IP local da máquina como fallback.
function descobrirHostApi() {
  if (Platform.OS === 'web') return 'localhost';

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost;

  if (typeof hostUri === 'string' && hostUri.includes(':')) {
    const host = hostUri.split(':')[0].trim();
    if (host) return host;
  }

  return 'localhost';
}

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ||
  `http://${descobrirHostApi()}:8080`;

// Teto de espera por resposta da API. Sem ele, uma API lenta deixava a tela
// presa em "Entrando..."/"Carregando..." para sempre (bug encontrado na Aula 14).
export const TEMPO_LIMITE_MS = 10000;

// Ponto de ajuste para testes de tela (encurtar o teto sem esperar 10 s de verdade).
export const configuracaoApi = { tempoLimiteMs: TEMPO_LIMITE_MS };

/**
 * Erro lançado quando a API não responde: fora do ar, sem rede ou lenta demais.
 * Não tem `status` HTTP — as telas usam isso para diferenciar de um 4xx/5xx.
 * `motivo`: 'offline' | 'tempo_esgotado'.
 */
export class ApiIndisponivel extends Error {
  constructor(motivo) {
    super(
      motivo === 'tempo_esgotado'
        ? 'O servidor da clínica demorou demais para responder. Tente novamente em instantes.'
        : 'Não foi possível conectar ao servidor da clínica. Verifique sua internet e tente novamente.'
    );
    this.name = 'ApiIndisponivel';
    this.motivo = motivo;
  }
}

let tokenAtivoEmMemoria = null;

export function definirTokenAtivo(token) {
  tokenAtivoEmMemoria = token || null;
}

/**
 * Wrapper (encapsulador) em volta da função fetch padrão.
 * Ele serve para interceptar a requisição antes de sair e injetar o Token no cabeçalho.
 */
export async function apiFetch(endpoint, options = {}) {
  const { semAuth = false, ...fetchOptions } = options;

  // 1. Prepara os cabeçalhos (diz que estamos enviando JSON)
  const headers = {
    'Content-Type': 'application/json',
    ...fetchOptions.headers,
  };

  // 2. Se a rota exige autenticação, anexa o Bearer Token (prioriza o token ativo em memória)
  if (!semAuth) {
    let token = tokenAtivoEmMemoria;
    if (!token) {
      const sessao = await recuperarSessao();
      token = sessao?.token || null;
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  // 3. Executa a requisição real com teto de TEMPO_LIMITE_MS. Falha de rede vira ApiIndisponivel.
  const controle = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let temporizador;
  const tempoEsgotado = new Promise((_, rejeitar) => {
    temporizador = setTimeout(() => {
      controle?.abort();
      rejeitar(new ApiIndisponivel('tempo_esgotado'));
    }, configuracaoApi.tempoLimiteMs);
  });

  try {
    return await Promise.race([
      fetch(`${BASE_URL}${endpoint}`, {
        ...fetchOptions,
        headers,
        ...(controle ? { signal: controle.signal } : {}),
      }),
      tempoEsgotado,
    ]);
  } catch (e) {
    if (e instanceof ApiIndisponivel) throw e;
    throw new ApiIndisponivel('offline');
  } finally {
    clearTimeout(temporizador);
  }
}

function extrairMensagemErro(dados, status) {
  if (Array.isArray(dados) && dados.length > 0) {
    return dados.map((d) => (d.campo ? `${d.campo}: ${d.mensagem}` : d.mensagem)).join(' · ');
  }
  return dados?.mensagem || dados?.erro || `Erro HTTP ${status}`;
}

async function requisitarJson(method, endpoint, corpo, opcoesExtras = {}) {
  const options = { method, ...opcoesExtras };
  if (corpo !== undefined) {
    options.body = JSON.stringify(corpo);
  }
  const response = await apiFetch(endpoint, options);

  let dados = null;
  try {
    dados = await response.json();
  } catch (e) {
    // Resposta sem corpo JSON: segue com null.
  }

  if (!response.ok) {
    const erro = new Error(extrairMensagemErro(dados, response.status));
    erro.status = response.status;
    throw erro;
  }
  return dados;
}

export const get = (endpoint, opcoes) => requisitarJson('GET', endpoint, undefined, opcoes);
export const post = (endpoint, corpo, opcoes) => requisitarJson('POST', endpoint, corpo, opcoes);
export const put = (endpoint, corpo, opcoes) => requisitarJson('PUT', endpoint, corpo, opcoes);
export const del = (endpoint, corpo, opcoes) => requisitarJson('DELETE', endpoint, corpo, opcoes);

export default BASE_URL;
