import React, { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { UNIDADE, rotuloEspecialidade } from '../data/clinica';
import { recuperarSessao, limparSessao, salvarSessao } from '../services/sessao';
import { apiFetch, get, post, put, del } from '../services/api';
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

  const carregarDadosApi = useCallback(async () => {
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
        setConsultas(listaC.map(normalizarConsulta));
      }
    }
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let ativo = true;

    manterRegistroAtualizado();
    carregarDadosApi().catch(() => {});

    return () => {
      ativo = false;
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
    setToken(sessao.token);
    setUsuario(sessao.usuario || null);
    if (sessao.usuario?.fotoUri) {
      setFotoPacienteUri(sessao.usuario.fotoUri);
    }
    return sessao;
  };

  const bloquearSessao = () => {
    setToken(null);
    setUsuario(null);
  };

  const login = async (email, senha) => {
    const resposta = await apiFetch('/login', {
      method: 'POST',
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

    await salvarSessao(dados.token, dadosUsuario);
    if (!dadosUsuario) {
      dadosUsuario = await get('/perfil');
      await salvarSessao(dados.token, dadosUsuario);
    }

    setToken(dados.token);
    setUsuario(dadosUsuario);
    setFotoPacienteUri(dadosUsuario?.fotoUri || null);
  };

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

  const logout = async () => {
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
      logout,
      destrancarSessao,
      bloquearSessao,
      carregarDadosApi,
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

        const resultadoLembrete = await agendarLembrete(nova, opcoesLembrete);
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

        const resultadoLembrete = await agendarLembrete(consultaAtualizada, opcoesLembrete);
        const consultaFinal = { ...consultaAtualizada, lembrete: resultadoLembrete };

        setConsultas((atual) => atual.map((c) => (String(c.id) === String(id) ? consultaFinal : c)));
        return { id: String(id), consulta: consultaFinal, lembrete: resultadoLembrete };
      },

      cancelar: async (id, motivo = 'PACIENTE_DESISTIU') => {
        await del('/consultas', { idConsulta: Number(id) || id, motivo });
        await cancelarLembrete(id);

        setConsultas((atual) =>
          atual.map((c) =>
            String(c.id) === String(id)
              ? { ...c, status: 'cancelada', motivoCancelamento: motivo, lembrete: null }
              : c
          )
        );
      },

      sincronizarLembretesAgenda: async () => {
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
