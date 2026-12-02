// src/services/viacep.js
// Integração isolada com o serviço público ViaCEP para preenchimento automático de endereço.

const TEMPO_LIMITE_VIACEP_MS = 6000;

/**
 * Consulta um CEP brasileiro (8 dígitos) na API ViaCEP.
 * Retorna { cep, logradouro, bairro, cidade, uf, complemento }.
 */
export async function buscarEnderecoPorCep(cep) {
  const cepLimpo = String(cep ?? '').replace(/\D/g, '');
  if (cepLimpo.length !== 8) {
    throw new Error('Informe um CEP válido com 8 dígitos.');
  }

  const controle = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let temporizador;
  const tempoEsgotado = new Promise((_, rejeitar) => {
    temporizador = setTimeout(() => {
      controle?.abort();
      rejeitar(new Error('Tempo esgotado ao consultar o CEP. Você pode preencher o endereço manualmente.'));
    }, TEMPO_LIMITE_VIACEP_MS);
  });

  try {
    const resposta = await Promise.race([
      fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`, {
        ...(controle ? { signal: controle.signal } : {}),
      }),
      tempoEsgotado,
    ]);

    if (!resposta.ok) {
      throw new Error('Não foi possível consultar o CEP no momento.');
    }

    const dados = await resposta.json();
    if (!dados || dados.erro) {
      throw new Error('CEP não encontrado.');
    }

    return {
      cep: `${cepLimpo.slice(0, 5)}-${cepLimpo.slice(5)}`,
      logradouro: dados.logradouro || '',
      bairro: dados.bairro || '',
      cidade: dados.localidade || '',
      uf: (dados.uf || '').toUpperCase(),
      complemento: dados.complemento || '',
    };
  } catch (e) {
    if (e instanceof Error && (e.message.includes('CEP') || e.message.includes('Tempo esgotado'))) {
      throw e;
    }
    throw new Error('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
  } finally {
    clearTimeout(temporizador);
  }
}
