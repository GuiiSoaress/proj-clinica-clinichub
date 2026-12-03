// src/screens/Confirmada/Confirmada.js
import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Icon from '../../components/Icons';
import { Screen, Botao } from '../../components/Layout';
import { useApp, formatarData } from '../../context/AppContext';
import { MOTIVOS_CANCELAMENTO } from '../../data/clinica';
import { colors, fonts } from '../../theme';

function Linha({ rotulo, valor, ultima, testID }) {
  return (
    <View style={[styles.linha, !ultima && styles.linhaBorda]}>
      <Text style={styles.linhaRotulo}>{rotulo}</Text>
      <Text testID={testID} style={styles.linhaValor}>{valor}</Text>
    </View>
  );
}

export default function Confirmada({ navigation, route }) {
  const { consultas, cancelar, concluirConsulta, recarregarConsulta, usuario } = useApp();
  const consultaId = route.params?.id;
  const consulta = consultas.find((c) => c.id === consultaId);
  const perfil = usuario?.perfil || 'paciente';
  const ehPaciente = perfil === 'paciente';
  const ehMedico = perfil === 'medico';
  const ehRecepcao = perfil === 'recepcao';
  // Cancelar é irreversível: pede confirmação antes (bug da Aula 14 — cancelava no 1º toque).
  const [confirmandoCancelamento, setConfirmandoCancelamento] = useState(false);
  const [confirmandoConclusao, setConfirmandoConclusao] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState('OUTROS');
  const [cancelando, setCancelando] = useState(false);
  const [concluindo, setConcluindo] = useState(false);
  const [erroAcao, setErroAcao] = useState(null);

  useEffect(() => {
    const atualizar = () => {
      if (consultaId && recarregarConsulta) {
        recarregarConsulta(consultaId).catch(() => {});
      }
    };
    const unsubscribe = navigation?.addListener?.('focus', atualizar);
    return unsubscribe;
  }, [navigation, consultaId, recarregarConsulta]);

  if (!consulta) {
    return (
      <Screen navigation={navigation} testID="tela-consulta-nao-encontrada">
        <View style={{ padding: 24, paddingTop: 100 }}>
          <Text style={styles.titulo}>Consulta não encontrada</Text>
          <Botao titulo="Início" onPress={() => navigation.navigate('Inicio')} style={{ marginTop: 20 }} />
        </View>
      </Screen>
    );
  }

  const cancelada = consulta.status === 'cancelada';
  const concluida = consulta.status === 'concluida';
  const emAberto = consulta.status === 'proxima';
  const lembreteInfo = route.params?.lembrete || consulta.lembrete;

  return (
    <Screen navigation={navigation} testID="tela-confirmada">
      <View style={styles.topo}>
        <View style={[styles.selo, cancelada && { backgroundColor: colors.danger }]}>
          <Icon name="check" size={52} color={colors.white} />
        </View>
        <Text testID="titulo-confirmada" style={styles.titulo}>
          {cancelada
            ? 'Consulta Cancelada'
            : concluida
              ? 'Consulta Concluída'
              : route.params?.remarcada
                ? 'Consulta Remarcada!'
                : 'Consulta Confirmada!'}
        </Text>
        {emAberto && <Text style={styles.sub}>Enviamos os detalhes para o seu e-mail.</Text>}
        {concluida && <Text style={styles.sub}>Atendimento finalizado pelo médico responsável.</Text>}
      </View>

      {/* Card de status do lembrete (Passo 3 - Item 13: Honestidade no aviso) */}
      {emAberto && ehPaciente && (
        <View testID="status-lembrete" style={styles.cardLembrete}>
          <View style={styles.lembreteIcone}>
            <Icon name="calendarPlus" size={20} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.lembreteTitulo}>Lembrete no aparelho</Text>
            {lembreteInfo?.motivo === 'horario_passado' ? (
              <Text testID="lembrete-nao-agendado" style={styles.lembreteTextoAlerta}>
                A consulta é em menos de 1 hora. O horário de antecedência do lembrete já passou, portanto nenhum aviso foi programado.
              </Text>
            ) : lembreteInfo?.motivo === 'permissao_negada' ? (
              <Text testID="lembrete-sem-permissao" style={styles.lembreteTextoAlerta}>
                Permissão de notificações não concedida. O aplicativo não poderá lembrá-lo antes do horário.
              </Text>
            ) : lembreteInfo?.agendado ? (
              <Text testID="lembrete-programado" style={styles.lembreteTexto}>
                Programado para avisar 1 hora antes no seu celular (mesmo sem internet).
              </Text>
            ) : (
              // Qualquer outro caso (falha do sistema, web, lembrete desconhecido):
              // não promete um aviso que não foi confirmado.
              <Text testID="lembrete-indisponivel" style={styles.lembreteTextoAlerta}>
                Não foi possível programar o lembrete neste aparelho. Confira a data e o horário em Minhas Consultas.
              </Text>
            )}
          </View>
        </View>
      )}

      <View testID="resumo-consulta" style={styles.card}>
        <Linha testID="resumo-especialidade" rotulo="Especialidade" valor={consulta.especialidade} />
        <Linha testID="resumo-medico" rotulo="Médico" valor={consulta.medico} />
        {!ehPaciente && consulta.paciente ? (
          <Linha testID="resumo-paciente" rotulo="Paciente" valor={consulta.paciente} />
        ) : null}
        <Linha testID="resumo-data" rotulo="Data" valor={formatarData(consulta.data)} />
        <Linha testID="resumo-hora" rotulo="Horário" valor={consulta.hora} />
        <Linha testID="resumo-unidade" rotulo="Unidade" valor={consulta.unidade} ultima={!(cancelada && consulta.motivoCancelamento)} />
        {cancelada && consulta.motivoCancelamento ? (
          <Linha
            testID="resumo-motivo"
            rotulo="Motivo"
            valor={
              MOTIVOS_CANCELAMENTO.find((m) => m.codigo === consulta.motivoCancelamento)?.rotulo ||
              consulta.motivoCancelamento
            }
            ultima
          />
        ) : null}
      </View>

      {/* Sinais vitais (Aula 7): só faz sentido antes da consulta. */}
      {emAberto && (
        <View style={styles.card}>
          <View style={styles.vitaisTopo}>
            <View style={styles.vitaisIcone}>
              <Icon name="heart" size={22} color={colors.coral} filled={!!consulta.sinaisVitais} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.vitaisTitulo}>Sinais vitais</Text>
              {consulta.sinaisVitais ? (
                <Text style={styles.vitaisTexto}>
                  Frequência cardíaca: <Text style={styles.vitaisValor}>{consulta.sinaisVitais.frequenciaMedia} bpm</Text>
                  {consulta.sinaisVitais.origem === 'manual'
                    ? ' (digitado manualmente)'
                    : ` (média de ${consulta.sinaisVitais.quantidadeLeituras} leituras)`}
                </Text>
              ) : (
                <Text style={styles.vitaisTexto}>Importe a frequência cardíaca de um aparelho Bluetooth antes da consulta.</Text>
              )}
            </View>
          </View>
          {!ehRecepcao && (
            <Botao
              testID="botao-sinais-vitais"
              titulo={consulta.sinaisVitais ? 'Medir novamente' : 'Importar sinais vitais'}
              variante={consulta.sinaisVitais ? 'branco' : 'primario'}
              onPress={() => navigation.navigate('SinaisVitais', { consultaId: consulta.id })}
              style={[{ marginVertical: 12 }, consulta.sinaisVitais && styles.botaoContorno]}
            />
          )}
        </View>
      )}

      <View style={styles.acoes}>
        {emAberto && ehMedico && !confirmandoConclusao && !confirmandoCancelamento && (
          <Botao
            testID="botao-concluir-consulta"
            titulo="Marcar como Concluída"
            variante="sucesso"
            onPress={() => {
              setErroAcao(null);
              setConfirmandoConclusao(true);
            }}
          />
        )}
        {emAberto && ehMedico && confirmandoConclusao && (
          <View testID="confirmacao-conclusao" style={styles.confirmacaoSucesso}>
            <Text style={styles.confirmacaoTexto}>
              Confirmar conclusão do atendimento de {consulta.paciente || 'paciente'} em {formatarData(consulta.data)} às {consulta.hora}?
            </Text>
            <Botao
              testID="botao-confirmar-conclusao"
              titulo={concluindo ? 'Finalizando...' : 'Sim, concluir consulta'}
              variante="sucesso"
              disabled={concluindo}
              onPress={async () => {
                setConcluindo(true);
                setErroAcao(null);
                try {
                  await concluirConsulta(consulta.id);
                  setConfirmandoConclusao(false);
                } catch (e) {
                  setErroAcao(e.message || 'Não foi possível concluir a consulta.');
                } finally {
                  setConcluindo(false);
                }
              }}
            />
            <Botao
              testID="botao-cancelar-conclusao"
              titulo="Ainda não"
              variante="branco"
              disabled={concluindo}
              onPress={() => setConfirmandoConclusao(false)}
            />
          </View>
        )}

        <Botao
          testID="botao-minhas-consultas"
          titulo={ehPaciente ? 'Minhas Consultas' : ehMedico ? 'Minha Agenda' : 'Atendimentos'}
          onPress={() => navigation.navigate('Consultas')}
        />
        {(ehRecepcao || ehMedico) && (
          <Botao
            testID="botao-enviar-sms"
            titulo="Avisar paciente por SMS"
            variante="branco"
            onPress={() =>
              navigation.navigate('EnviarSms', {
                consulta,
                tipoInicial: cancelada ? 'cancelamento' : 'lembrete',
              })
            }
          />
        )}
        {emAberto && ehPaciente && (
          <Botao
            testID="botao-remarcar"
            titulo="Remarcar Consulta"
            variante="branco"
            onPress={() => navigation.navigate('Confirmar', { remarcarId: consulta.id })}
          />
        )}
        <Botao testID="botao-fechar" titulo="Fechar" variante="branco" onPress={() => navigation.navigate('Inicio')} />
        {emAberto && !confirmandoCancelamento && !confirmandoConclusao && (
          <Botao
            testID="botao-cancelar"
            titulo="Cancelar Consulta"
            variante="perigo"
            onPress={() => {
              setErroAcao(null);
              setConfirmandoCancelamento(true);
            }}
          />
        )}
        {erroAcao ? (
          <Text testID="erro-cancelamento" style={styles.erroCancelamento}>{erroAcao}</Text>
        ) : null}
        {emAberto && confirmandoCancelamento && (
          <View testID="confirmacao-cancelamento" style={styles.confirmacao}>
            <Text style={styles.confirmacaoTexto}>
              Cancelar a consulta de {formatarData(consulta.data)} às {consulta.hora}? O lembrete
              no aparelho também será cancelado.
            </Text>
            {ehRecepcao && (
              <View style={styles.motivosLista}>
                {MOTIVOS_CANCELAMENTO.map((m) => {
                  const ativo = motivoCancelamento === m.codigo;
                  return (
                    <Pressable
                      key={m.codigo}
                      testID={`motivo-${m.codigo}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: ativo }}
                      onPress={() => setMotivoCancelamento(m.codigo)}
                      style={[styles.motivoChip, ativo && styles.motivoChipAtivo]}
                    >
                      <Text style={[styles.motivoTexto, ativo && styles.motivoTextoAtivo]}>{m.rotulo}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Botao
              testID="botao-confirmar-cancelamento"
              titulo={cancelando ? 'Cancelando...' : 'Sim, cancelar'}
              variante="perigo"
              disabled={cancelando}
              onPress={async () => {
                setCancelando(true);
                setErroAcao(null);
                const motivoFinal = ehRecepcao
                  ? motivoCancelamento
                  : ehMedico
                    ? 'MEDICO_CANCELOU'
                    : 'PACIENTE_DESISTIU';
                try {
                  await cancelar(consulta.id, motivoFinal);
                  navigation.navigate('Consultas');
                } catch (e) {
                  setErroAcao(e.message || 'Não foi possível cancelar a consulta.');
                } finally {
                  setCancelando(false);
                  setConfirmandoCancelamento(false);
                }
              }}
            />
            <Botao
              testID="botao-manter-consulta"
              titulo="Não, manter consulta"
              variante="branco"
              disabled={cancelando}
              onPress={() => setConfirmandoCancelamento(false)}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topo: { alignItems: 'center', paddingTop: 32, paddingHorizontal: 24 },
  selo: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fonts.title, fontSize: 32, color: colors.ink, marginTop: 24, marginBottom: 6, textAlign: 'center' },
  sub: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: 'center' },
  card: { marginTop: 32, marginHorizontal: 24, backgroundColor: colors.white, borderRadius: 24, paddingVertical: 8, paddingHorizontal: 20 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, gap: 12 },
  linhaBorda: { borderBottomWidth: 1, borderBottomColor: colors.line },
  linhaRotulo: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  linhaValor: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  vitaisTopo: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  vitaisIcone: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.dangerBg, alignItems: 'center', justifyContent: 'center' },
  vitaisTitulo: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  vitaisTexto: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 18 },
  vitaisValor: { fontFamily: fonts.bold, color: colors.ink },
  botaoContorno: { borderWidth: 1, borderColor: colors.border },
  acoes: { marginTop: 24, marginHorizontal: 24, gap: 10 },
  confirmacao: { gap: 10, backgroundColor: colors.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.danger },
  confirmacaoSucesso: { gap: 10, backgroundColor: colors.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.green },
  confirmacaoTexto: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, lineHeight: 20 },
  motivosLista: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  motivoChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.bg },
  motivoChipAtivo: { backgroundColor: colors.green },
  motivoTexto: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  motivoTextoAtivo: { fontFamily: fonts.bold, color: colors.white },
  erroCancelamento: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger, textAlign: 'center', marginTop: 4 },
  cardLembrete: {
    marginTop: 20,
    marginHorizontal: 24,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  lembreteIcone: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lembreteTitulo: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  lembreteTexto: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 18 },
  lembreteTextoAlerta: { fontFamily: fonts.body, fontSize: 13, color: colors.coral, marginTop: 2, lineHeight: 18 },
});
