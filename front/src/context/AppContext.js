import React, { createContext, useContext, useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { UNIDADE, rotuloEspecialidade } from '../data/clinica';
import { recuperarSessao, limparSessao, salvarSessao } from '../services/sessao';
import { apiFetch, definirTokenAtivo, get, post, put, del } from '../services/api';
import { agendarLembrete, cancelarLembrete, sincronizarLembretes } from '../services/lembretes';
import { manterRegistroAtualizado } from '../services/push';

const AppContext = createContext(null);

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const MESES_ABREV = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export const pad = (n) => String(n).padStart(2, '0');
export const formatarData = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
export const formatarDataIsoDia = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function formatarDataHoraLocalIso(data, hora) {
  const d = data instanceof Date ? data : new Date(data);
  const [h = '00', m = '00'] = String(hora || '00:00').split(':');
  return `${formatarDataIsoDia(d)}T${pad(Number(h))}:${pad(Number(m))}:00`;
}

function normalizarMedico(m) {
  return {
    ...m,
    especialidade: rotuloEspecialidade(m.especialidade),
    especialidadeCodigo: m.especialidade,
  };
}

function normalizarConsulta(c) {
  const data = c.data instanceof Date ? c.data : new Date(c.data);
  const hora = c.hora || `${pad(data.getHours())}:${pad(data.getMinutes())}`;
  return {
    id: String(c.id),
    idMedico: c.idMedico,
    medico: c.medicoNome || c.medico || `Médico #${c.idMedico}`,
    especialidade: rotuloEspecialidade(c.especialidade),
    idPaciente: c.idPaciente,
    paciente: c.pacienteNome || c.paciente || `Paciente #${c.idPaciente}`,
    pacienteTelefone: c.pacienteTelefone || null,
    data,
    hora,
    unidade: c.unidade || UNIDADE.nome,
    status: c.status || (c.motivoCancelamento ? 'cancelada' : 'proxima'),
    motivoCancelamento: c.motivoCancelamento || null,
    sinaisVitais: c.sinaisVitais || null,
  };
}

export function AppProvider({ children }) {
  const [consultas, setConsultas] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [medicoSelecionado, setMedicoSelecionado] = useState(null);
  const [fotoPacienteUri, setFotoPacienteUri] = useState(null);

  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const carregandoRef = useRef(false);

  const carregarDadosApi = useCallback(async () => {
    if (carregandoRef.current) return;
    carregandoRef.current = true;
    try {
      const [resMedicos, resConsultas] = await Promise.allSettled([
        get('/medicos?size=100'),
        get('/consultas?size=100'),
      ]);

      if (resMedicos.status === 'fulfilled' && resMedicos.value) {
        const listaM = Array.isArray(resMedicos.value) ? resMedicos.value : resMedicos.value.content;
        if (Array.isArray(listaM)) {
          setMedicos(listaM.map(normalizarMedico));
        }
      }
      if (resConsultas.status === 'fulfilled' && resConsultas.value) {
        const listaC = Array.isArray(resConsultas.value) ? resConsultas.value : resConsultas.value.content;
        if (Array.isArray(listaC)) {
          const normalizadas = listaC.map(normalizarConsulta);
          setConsultas((anteriores) =>
            normalizadas.map((nova) => {
              const antiga = anteriores.find((a) => String(a.id) === String(nova.id));
              return {
                ...nova,
                lembrete: nova.status === 'proxima' ? antiga?.lembrete || null : null,
              };
            })
          );
        }
      }
    } finally {
      carregandoRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!token) return undefined;

    manterRegistroAtualizado();
    carregarDadosApi().catch(() => {});

    const subAppState = AppState?.addEventListener?.('change', (estado) => {
      if (estado === 'active') {
        carregarDadosApi().catch(() => {});
      }
    });

    return () => {
      subAppState?.remove?.();
    };
  }, [token, carregarDadosApi]);

  useEffect(() => {
    const carregarSessao = async () => {
      try {
        await recuperarSessao();
      } finally {
        setVerificandoSessao(false);
      }
    };
    carregarSessao();
  }, []);

  const destrancarSessao = async () => {
    const sessao = await recuperarSessao();
    if (!sessao || !sessao.token) {
      throw new Error('Nenhuma sessão salva encontrada para destrancar.');
    }
    definirTokenAtivo(sessao.token);
    let dadosUsuario = sessao.usuario || null;
    try {
      const perfilAtual = await get('/perfil');
      if (perfilAtual) {
        dadosUsuario = perfilAtual;
        await salvarSessao(sessao.token, dadosUsuario);
      }
    } catch (e) {
      if (e?.status === 401) {
        definirTokenAtivo(null);
        await limparSessao();
        throw new Error('Sua sessão expirou. Entre novamente com e-mail e senha.');
      }
    }
    setToken(sessao.token);
    setUsuario(dadosUsuario);
    if (dadosUsuario?.fotoUri) {
      setFotoPacienteUri(dadosUsuario.fotoUri);
    }
    return { token: sessao.token, usuario: dadosUsuario };
  };

  const bloquearSessao = () => {
    definirTokenAtivo(null);
    setToken(null);
    setUsuario(null);
  };

  const login = async (email, senha) => {
    const resposta = await apiFetch('/login', {
      method: 'POST',
      semAuth: true,
      body: JSON.stringify({ login: email.trim(), senha }),
    });

    if (resposta.status === 401) {
      throw new Error('E-mail ou senha inválidos.');
    }
    if (!resposta.ok) {
      let msg = `Erro HTTP ${resposta.status}`;
      try {
        const erroJson = await resposta.json();
        msg = erroJson?.mensagem || erroJson?.erro || msg;
      } catch (e) {}
      throw new Error(msg);
    }

    const dados = await resposta.json();
    let dadosUsuario = dados.usuario;

    definirTokenAtivo(dados.token);
    await salvarSessao(dados.token, dadosUsuario);
    if (!dadosUsuario) {
      dadosUsuario = await get('/perfil');
      await salvarSessao(dados.token, dadosUsuario);
    }

    setToken(dados.token);
    setUsuario(dadosUsuario);
    setFotoPacienteUri(dadosUsuario?.fotoUri || null);
  };

  const cadastrarPaciente = async (dadosCadastro) => {
    const dados = await post('/cadastro', dadosCadastro, { semAuth: true });
    const dadosUsuario = dados.usuario;
    definirTokenAtivo(dados.token);
    await salvarSessao(dados.token, dadosUsuario);
    setToken(dados.token);
    setUsuario(dadosUsuario);
    setFotoPacienteUri(dadosUsuario?.fotoUri || null);
    return dadosUsuario;
  };

  const definirNovaSenha = async (novaSenha, senhaAtual = null) => {
    const atualizado = await put('/perfil/senha', {
      ...(senhaAtual ? { senhaAtual } : {}),
      novaSenha,
    });
    const usuarioAtualizado = { ...usuario, ...atualizado, precisaTrocarSenha: false };
    setUsuario(usuarioAtualizado);
    if (token) {
      await salvarSessao(token, usuarioAtualizado);
    }
    return usuarioAtualizado;
  };

  const buscarDadosPessoais = useCallback(async () => {
    return get('/perfil/dados');
  }, []);

  const buscarMedicoPorId = useCallback(async (id) => {
    const dados = await get(`/medicos/${id}`);
    return normalizarMedico(dados);
  }, []);

  const atualizarFotoUsuario = async (uri) => {
    await put('/perfil/foto', { fotoUri: uri });
    setFotoPacienteUri(uri);
    if (usuario) {
      const atualizado = { ...usuario, fotoUri: uri };
      setUsuario(atualizado);
      if (token) {
        await salvarSessao(token, atualizado);
      }
    }
  };

  const salvarMedico = async (dadosMedico) => {
    const salvoApi = dadosMedico.id
      ? await put(`/medicos/${dadosMedico.id}`, dadosMedico)
      : await post('/medicos', dadosMedico);

    const registroSalvo = normalizarMedico(salvoApi);

    if (dadosMedico.id) {
      setMedicos((atuais) =>
        atuais.map((m) => (String(m.id) === String(dadosMedico.id) ? { ...m, ...registroSalvo } : m))
      );
      setMedicoSelecionado((atual) =>
        atual && String(atual.id) === String(dadosMedico.id) ? { ...atual, ...registroSalvo } : atual
      );
    } else {
      setMedicos((atuais) => [registroSalvo, ...atuais]);
    }

    return registroSalvo;
  };

  const excluirMedico = async (id) => {
    await del(`/medicos/${id}`);
    setMedicos((atuais) => atuais.filter((m) => String(m.id) !== String(id)));
    setMedicoSelecionado((atual) => (atual && String(atual.id) === String(id) ? null : atual));
  };

  const buscarHorariosDisponiveis = useCallback(async (medicoId, data) => {
    return get(`/medicos/${medicoId}/horarios?data=${formatarDataIsoDia(data)}`);
  }, []);

  const recarregarConsulta = useCallback(async (id) => {
    const atual = await get(`/consultas/${id}`);
    if (!atual || atual.id == null) return null;
    const normalizada = normalizarConsulta(atual);
    setConsultas((lista) => {
      const existe = lista.some((c) => String(c.id) === String(normalizada.id));
      if (!existe) return [...lista, normalizada];
      return lista.map((c) =>
        String(c.id) === String(normalizada.id)
          ? {
              ...c,
              ...normalizada,
              lembrete: normalizada.status === 'proxima' ? c.lembrete || null : null,
            }
          : c
      );
    });
    return normalizada;
  }, []);

  const ehPaciente = usuario?.perfil === 'paciente';

  const concluirConsulta = async (id) => {
    const atualizadaApi = await put(`/consultas/${id}/concluir`);
    if (ehPaciente) {
      await cancelarLembrete(id);
    }
    const normalizada = atualizadaApi ? normalizarConsulta(atualizadaApi) : null;
    setConsultas((atual) =>
      atual.map((c) =>
        String(c.id) === String(id)
          ? { ...c, ...(normalizada || {}), status: 'concluida', lembrete: null }
          : c
      )
    );
    return normalizada;
  };

  const logout = async () => {
    definirTokenAtivo(null);
    await limparSessao();
    setToken(null);
    setUsuario(null);
    setFotoPacienteUri(null);
    setConsultas([]);
    setMedicos([]);
    setMedicoSelecionado(null);
  };

  const value = useMemo(
    () => ({
      usuario,
      token,
      verificandoSessao,
      login,
      cadastrarPaciente,
      definirNovaSenha,
      buscarDadosPessoais,
      buscarMedicoPorId,
      logout,
      destrancarSessao,
      bloquearSessao,
      carregarDadosApi,
      recarregarConsulta,
      concluirConsulta,
      fotoPacienteUri,
      atualizarFotoUsuario,
      medicos,
      salvarMedico,
      excluirMedico,
      buscarHorariosDisponiveis,
      consultas,
      medicoSelecionado,
      setMedicoSelecionado,
      agendar: async ({ medico, data, hora, opcoesLembrete = {} }) => {
        const criadaApi = await post('/consultas', {
          idMedico: medico.id,
          idPaciente: usuario?.pacienteId,
          data: formatarDataHoraLocalIso(data, hora),
          especialidade: medico.especialidadeCodigo,
        });

        const nova = normalizarConsulta({
          ...criadaApi,
          medicoNome: criadaApi.medicoNome || medico.nome,
          especialidade: criadaApi.especialidade || medico.especialidade,
          hora,
        });

        const resultadoLembrete = ehPaciente ? await agendarLembrete(nova, opcoesLembrete) : null;
        const consultaComLembrete = { ...nova, lembrete: resultadoLembrete };

        setConsultas((atual) => [...atual, consultaComLembrete]);
        return { id: nova.id, consulta: consultaComLembrete, lembrete: resultadoLembrete };
      },

      remarcar: async (id, { data, hora, opcoesLembrete = {} }) => {
        const atualizadaApi = await put(`/consultas/${id}`, {
          data: formatarDataHoraLocalIso(data, hora),
        });

        const alvo = consultas.find((c) => String(c.id) === String(id));
        const base = alvo || normalizarConsulta(atualizadaApi);
        const consultaAtualizada = {
          ...base,
          data: atualizadaApi?.data ? new Date(atualizadaApi.data) : data,
          hora,
        };

        const resultadoLembrete = ehPaciente ? await agendarLembrete(consultaAtualizada, opcoesLembrete) : null;
        const consultaFinal = { ...consultaAtualizada, lembrete: resultadoLembrete };

        setConsultas((atual) => atual.map((c) => (String(c.id) === String(id) ? consultaFinal : c)));
        return { id: String(id), consulta: consultaFinal, lembrete: resultadoLembrete };
      },

      cancelar: async (id, motivo = 'PACIENTE_DESISTIU') => {
        await del('/consultas', { idConsulta: Number(id) || id, motivo });
        if (ehPaciente) {
          await cancelarLembrete(id);
        }

        setConsultas((atual) =>
          atual.map((c) =>
            String(c.id) === String(id)
              ? { ...c, status: 'cancelada', motivoCancelamento: motivo, lembrete: null }
              : c
          )
        );
      },

      sincronizarLembretesAgenda: async () => {
        if (!ehPaciente) return null;
        return await sincronizarLembretes(consultas);
      },

      registrarSinaisVitais: (id, sinaisVitais) =>
        setConsultas((atual) =>
          atual.map((c) => (String(c.id) === String(id) ? { ...c, sinaisVitais } : c))
        ),
    }),
    [consultas, medicos, medicoSelecionado, usuario, token, verificandoSessao, fotoPacienteUri, carregarDadosApi, buscarHorariosDisponiveis]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
