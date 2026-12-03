// src/screens/Consulta/EnviarSms.js
// Tela da clínica (recepção/médico) para enviar SMS ao paciente pelos dois caminhos:
// 1) Aparelho (`expo-sms`) — gratuito, sai do celular do atendente, não confirma envio.
// 2) Servidor (`POST /consultas/:id/sms`) — sai do número da clínica, cobrado por segmento.

import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import Icon from '../../components/Icons';
import { Screen, Botao } from '../../components/Layout';
import { formatarData } from '../../context/AppContext';
import { get } from '../../services/api';
import { mascararTelefone } from '../../regras';
import {
  MODELOS,
  avaliarTexto,
  consultarHistoricoSms,
  normalizarNumero,
  pedirEnvioPeloAparelho,
  pedirEnvioPeloServidor,
  verificarDisponibilidadeAparelho,
} from '../../services/sms';
import { colors, fonts } from '../../theme';

const TIPOS = [
  { chave: 'confirmacao', rotulo: 'Confirmação' },
  { chave: 'lembrete', rotulo: 'Lembrete' },
  { chave: 'cancelamento', rotulo: 'Cancelamento' },
];

function textoDoModelo(tipo, dataStr, hora) {
  if (tipo === 'lembrete') return MODELOS.lembrete(hora);
  if (tipo === 'cancelamento') return MODELOS.cancelamento(dataStr, hora);
  return MODELOS.confirmacao(dataStr, hora);
}

function formatarTelefoneInicial(valor) {
  if (!valor) return '';
  const texto = String(valor).trim();
  const digitos = texto.replace(/\D/g, '');
  if (!texto.startsWith('+') && (digitos.length === 10 || digitos.length === 11)) {
    return mascararTelefone(digitos);
  }
  if (texto.startsWith('+55') && (digitos.length === 12 || digitos.length === 13)) {
    return mascararTelefone(digitos.slice(2));
  }
  return texto;
}

export default function EnviarSms({ navigation, route }) {
  const consulta = route?.params?.consulta || {};
  const dataStr = consulta?.data ? formatarData(new Date(consulta.data)) : '15/12/2026';
  const hora = consulta?.hora || '14:00';
  const tipoInicial = route?.params?.tipoInicial || (consulta?.status === 'cancelada' ? 'cancelamento' : 'lembrete');

  const [tipo, setTipo] = useState(tipoInicial);
  const [telefone, setTelefone] = useState(() => formatarTelefoneInicial(consulta?.pacienteTelefone));
  const [texto, setTexto] = useState(() => textoDoModelo(tipoInicial, dataStr, hora));
  const [aparelhoDisponivel, setAparelhoDisponivel] = useState(null);
  const [confirmandoServidor, setConfirmandoServidor] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [retornoAparelho, setRetornoAparelho] = useState(null);
  const [retornoServidor, setRetornoServidor] = useState(null);
  const [erro, setErro] = useState(null);
  const [historico, setHistorico] = useState([]);

  const avaliacao = avaliarTexto(texto);
  const numeroE164 = normalizarNumero(telefone);

  const carregarHistorico = async () => {
    try {
      const res = await consultarHistoricoSms();
      if (Array.isArray(res?.mensagens)) {
        setHistorico(res.mensagens.slice(0, 5));
      }
    } catch (e) {}
  };

  useEffect(() => {
    verificarDisponibilidadeAparelho().then(setAparelhoDisponivel);
    carregarHistorico();
  }, []);

  useEffect(() => {
    const telParam = formatarTelefoneInicial(consulta?.pacienteTelefone);
    if (telParam) {
      setTelefone((atual) => atual || telParam);
      return undefined;
    }
    if (!consulta?.id) return undefined;

    let ativo = true;
    get(`/consultas/${consulta.id}`)
      .then((detalhe) => {
        if (!ativo || !detalhe?.pacienteTelefone) return;
        const telApi = formatarTelefoneInicial(detalhe.pacienteTelefone);
        if (telApi) {
          setTelefone((atual) => atual || telApi);
        }
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [consulta?.id, consulta?.pacienteTelefone]);

  const selecionarTipo = (novoTipo) => {
    setTipo(novoTipo);
    setTexto(textoDoModelo(novoTipo, dataStr, hora));
    setErro(null);
  };

  const enviarAparelho = async () => {
    setErro(null);
    setRetornoAparelho(null);
    try {
      const res = await pedirEnvioPeloAparelho(telefone, texto);
      setRetornoAparelho(res.result);
    } catch (e) {
      setErro(e.message || 'Não foi possível abrir o app de mensagens.');
    }
  };

  const confirmarEnvioServidor = async () => {
    setErro(null);
    setRetornoServidor(null);
    setEnviando(true);
    try {
      const res = await pedirEnvioPeloServidor(consulta.id, {
        tipo,
        texto,
        para: telefone,
      });
      setRetornoServidor(res);
      setConfirmandoServidor(false);
      await carregarHistorico();
    } catch (e) {
      setErro(e.message || 'Falha ao enviar SMS pelo servidor da clínica.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Screen navigation={navigation} testID="tela-enviar-sms">
      <View style={styles.header}>
        <Pressable
          testID="botao-voltar-sms"
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => navigation.goBack()}
          style={styles.voltar}
        >
          <Icon name="back" size={22} color={colors.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.titulo}>Avisar por SMS</Text>
          <Text style={styles.sub}>{consulta?.paciente || 'Paciente'} · {dataStr} às {hora}</Text>
        </View>
      </View>

      <View testID="aviso-lgpd-sms" style={styles.avisoLgpd}>
        <Text style={styles.avisoLgpdTitulo}>Privacidade (tela bloqueada)</Text>
        <Text style={styles.avisoLgpdTexto}>
          SMS não é criptografado. Nunca escreva diagnóstico, especialidade, medicação ou resultado de exame.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.rotulo}>Modelo seguro (sem acento)</Text>
        <View style={styles.chips}>
          {TIPOS.map((t) => {
            const ativo = t.chave === tipo;
            return (
              <Pressable
                key={t.chave}
                testID={`modelo-sms-${t.chave}`}
                accessibilityRole="button"
                accessibilityState={{ selected: ativo }}
                onPress={() => selecionarTipo(t.chave)}
                style={[styles.chip, ativo && styles.chipAtivo]}
              >
                <Text style={[styles.chipTexto, ativo && styles.chipTextoAtivo]}>{t.rotulo}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.rotulo}>Telefone do paciente</Text>
        <TextInput
          testID="campo-sms-telefone"
          value={telefone}
          onChangeText={setTelefone}
          placeholder="(11) 99999-8888"
          placeholderTextColor={colors.muted2}
          keyboardType="phone-pad"
          style={styles.input}
        />
        <Text testID="sms-numero-e164" style={styles.nota}>
          {numeroE164 ? `Formato internacional: ${numeroE164}` : 'Informe DDD + celular válido para envio.'}
        </Text>

        <Text style={styles.rotulo}>Mensagem</Text>
        <TextInput
          testID="campo-sms-texto"
          value={texto}
          onChangeText={setTexto}
          multiline
          style={[styles.input, styles.textarea]}
        />
        <Text testID="sms-contador" style={[styles.contador, avaliacao.segmentos > 1 && styles.contadorAlerta]}>
          {avaliacao.caracteres} caracteres · {avaliacao.segmentos} segmento(s) cobrado(s)
          {avaliacao.temAcento ? ' (com acento: limite 70/seg)' : ' (limite 160/seg)'}
        </Text>
        {avaliacao.alerta ? (
          <Text testID="sms-alerta-segmentos" style={styles.alertaTexto}>{avaliacao.alerta}</Text>
        ) : null}
      </View>

      {erro ? <Text testID="erro-sms" style={styles.erro}>{erro}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.secao}>1. Do meu celular (expo-sms)</Text>
        <Text style={styles.nota}>
          {aparelhoDisponivel === null
            ? 'Verificando suporte a SMS neste aparelho...'
            : aparelhoDisponivel
              ? 'Abre o app de mensagens do aparelho. Sai do seu número e não custa nada à clínica.'
              : 'Indisponível neste aparelho (emulador, web ou dispositivo sem chip).'}
        </Text>
        <Botao
          testID="botao-sms-aparelho"
          titulo="Enviar do meu celular"
          variante="branco"
          disabled={!aparelhoDisponivel || enviando}
          onPress={enviarAparelho}
          style={styles.botaoContorno}
        />
        {retornoAparelho ? (
          <View testID="retorno-sms-aparelho" style={styles.boxRetorno}>
            <Text style={styles.retornoTitulo}>Confira no seu app de mensagens (retorno: {retornoAparelho})</Text>
            <Text style={styles.nota}>
              O sistema não confirma envio pelo aparelho. Não considere esta mensagem como entregue.
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.secao}>2. Pelo servidor da clínica (gateway)</Text>
        <Text style={styles.nota}>
          Sai do número da clínica mesmo sem o app instalado. Cada segmento de SMS é cobrado na conta da clínica.
        </Text>
        {!confirmandoServidor ? (
          <Botao
            testID="botao-sms-servidor"
            titulo="Enviar pelo servidor"
            disabled={enviando || !numeroE164 || !texto.trim()}
            onPress={() => {
              setErro(null);
              setConfirmandoServidor(true);
            }}
          />
        ) : (
          <View testID="confirmacao-sms-servidor" style={styles.confirmacaoBox}>
            <Text style={styles.confirmacaoTexto}>
              Confirmar envio para {numeroE164}? Serão cobrados {avaliacao.segmentos} SMS (segmento(s)) na conta da clínica.
            </Text>
            <Botao
              testID="botao-confirmar-sms-servidor"
              titulo={enviando ? 'Enviando...' : `Confirmar (${avaliacao.segmentos} SMS)`}
              disabled={enviando}
              onPress={confirmarEnvioServidor}
            />
            <Botao
              testID="botao-cancelar-sms-servidor"
              titulo="Cancelar"
              variante="branco"
              disabled={enviando}
              onPress={() => setConfirmandoServidor(false)}
            />
          </View>
        )}

        {retornoServidor ? (
          <View testID="retorno-sms-servidor" style={styles.boxRetorno}>
            <Text style={styles.retornoTitulo}>
              Status: {retornoServidor.status || 'enfileirada'} (ID: {retornoServidor.id || '—'})
            </Text>
            <Text style={styles.nota}>
              A mensagem foi aceita pelo gateway ("enfileirada"), ainda não significa "entregue".
            </Text>
          </View>
        ) : null}
      </View>

      {historico.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.historicoTopo}>
            <Text style={styles.secao}>Histórico recente</Text>
            <Pressable accessibilityRole="button" onPress={carregarHistorico}>
              <Text style={styles.atualizarLink}>Atualizar</Text>
            </Pressable>
          </View>
          {historico.map((m) => (
            <View key={m.id} style={styles.histItem}>
              <Text style={styles.histStatus}>{m.status} · {m.para}</Text>
              <Text style={styles.nota} numberOfLines={2}>{m.texto}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 },
  voltar: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fonts.title, fontSize: 28, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  avisoLgpd: { marginTop: 18, marginHorizontal: 24, backgroundColor: colors.mint, borderRadius: 18, padding: 14, gap: 4 },
  avisoLgpdTitulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.green },
  avisoLgpdTexto: { fontFamily: fonts.body, fontSize: 13, color: colors.ink, lineHeight: 18 },
  card: { marginTop: 16, marginHorizontal: 24, backgroundColor: colors.white, borderRadius: 24, padding: 18, gap: 10 },
  secao: { fontFamily: fonts.titleSemi, fontSize: 18, color: colors.ink },
  rotulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.bg },
  chipAtivo: { backgroundColor: colors.green },
  chipTexto: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  chipTextoAtivo: { fontFamily: fonts.bold, color: colors.white },
  input: { height: 48, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.bg, paddingHorizontal: 14, fontSize: 15, fontFamily: fonts.body, color: colors.ink },
  textarea: { height: 96, paddingTop: 12, textAlignVertical: 'top' },
  contador: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  contadorAlerta: { color: colors.danger, fontFamily: fonts.bold },
  alertaTexto: { fontFamily: fonts.bold, fontSize: 13, color: colors.danger },
  nota: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  erro: { marginTop: 14, marginHorizontal: 24, color: colors.danger, backgroundColor: colors.dangerBg, padding: 12, borderRadius: 14, fontFamily: fonts.medium, fontSize: 14 },
  botaoContorno: { borderWidth: 1, borderColor: colors.border },
  confirmacaoBox: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.coral },
  confirmacaoTexto: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, lineHeight: 20 },
  boxRetorno: { padding: 12, borderRadius: 14, backgroundColor: colors.bg, gap: 4 },
  retornoTitulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  historicoTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  atualizarLink: { fontFamily: fonts.bold, fontSize: 13, color: colors.green },
  histItem: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.line, gap: 2 },
  histStatus: { fontFamily: fonts.bold, fontSize: 12, color: colors.green },
});
