// src/screens/Perfil/DadosPessoais.js
// Exibe os dados cadastrais do usuário autenticado conforme o perfil (paciente, médico ou recepção).

import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import Icon from '../../components/Icons';
import { Screen, Botao } from '../../components/Layout';
import { useApp } from '../../context/AppContext';
import { rotuloEspecialidade } from '../../data/clinica';
import { mascararCep, mascararCpf, formatarTelefone } from '../../regras';
import { colors, fonts } from '../../theme';

function Linha({ rotulo, valor, ultima, testID }) {
  if (!valor) return null;
  return (
    <View style={[styles.linha, !ultima && styles.linhaBorda]}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <Text testID={testID} selectable style={styles.valor}>{valor}</Text>
    </View>
  );
}

export default function DadosPessoais({ navigation }) {
  const { usuario, buscarDadosPessoais } = useApp();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await buscarDadosPessoais();
      setDados(res);
    } catch (e) {
      setErro(e.message || 'Não foi possível carregar seus dados pessoais.');
    } finally {
      setCarregando(false);
    }
  }, [buscarDadosPessoais]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const perfil = dados?.perfil || usuario?.perfil || 'paciente';
  const papelLabel =
    perfil === 'recepcao' ? 'Recepção (Admin)' : perfil === 'medico' ? 'Médico' : 'Paciente';
  const telefoneFormatado = dados?.telefone
    ? formatarTelefone(dados.telefone) || dados.telefone
    : null;
  const cpfFormatado = dados?.cpf ? mascararCpf(dados.cpf) : null;
  const end = dados?.endereco;
  const cepFormatado = end?.cep ? mascararCep(end.cep) : null;
  const enderecoLinha = end?.logradouro
    ? `${end.logradouro}${end.numero ? `, ${end.numero}` : ''}`
    : null;
  const cidadeUf = end?.cidade ? `${end.cidade}${end.uf ? ` - ${end.uf}` : ''}` : null;

  return (
    <Screen navigation={navigation} testID="tela-dados-pessoais" refreshing={carregando} onRefresh={carregar}>
      <View style={styles.header}>
        <Pressable
          testID="botao-voltar-dados"
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => navigation.goBack()}
          style={styles.voltar}
        >
          <Icon name="back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.titulo}>Dados pessoais</Text>
      </View>

      {carregando && !dados ? (
        <View style={styles.centro}>
          <ActivityIndicator size="large" color={colors.green} />
          <Text style={styles.info}>Carregando seus dados...</Text>
        </View>
      ) : erro && !dados ? (
        <View style={styles.erroBox}>
          <Text testID="erro-dados-pessoais" style={styles.erroTexto}>{erro}</Text>
          <Botao titulo="Tentar novamente" onPress={carregar} style={{ marginTop: 14 }} />
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.secao}>Identificação</Text>
            <Linha testID="dado-nome" rotulo="Nome" valor={dados?.nome || usuario?.nome} />
            <Linha testID="dado-email" rotulo="E-mail" valor={dados?.email || usuario?.email} />
            <Linha testID="dado-perfil" rotulo="Perfil" valor={papelLabel} ultima={!cpfFormatado && !dados?.crm && !telefoneFormatado} />
            <Linha testID="dado-cpf" rotulo="CPF" valor={cpfFormatado} ultima={!telefoneFormatado} />
            <Linha testID="dado-crm" rotulo="CRM" valor={dados?.crm} />
            <Linha
              testID="dado-especialidade"
              rotulo="Especialidade"
              valor={dados?.especialidade ? rotuloEspecialidade(dados.especialidade) : null}
            />
            <Linha testID="dado-telefone" rotulo="Telefone" valor={telefoneFormatado} ultima />
          </View>

          {end ? (
            <View style={styles.card}>
              <Text style={styles.secao}>{perfil === 'medico' ? 'Endereço profissional' : 'Endereço'}</Text>
              <Linha testID="dado-cep" rotulo="CEP" valor={cepFormatado} />
              <Linha testID="dado-logradouro" rotulo="Logradouro" valor={enderecoLinha} />
              <Linha testID="dado-complemento" rotulo="Complemento" valor={end.complemento} />
              <Linha testID="dado-bairro" rotulo="Bairro" valor={end.bairro} />
              <Linha testID="dado-cidade-uf" rotulo="Cidade / UF" valor={cidadeUf} ultima />
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 },
  voltar: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fonts.title, fontSize: 28, color: colors.ink, flex: 1 },
  centro: { padding: 36, alignItems: 'center', gap: 12 },
  info: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  erroBox: { margin: 24, backgroundColor: colors.white, borderRadius: 24, padding: 20 },
  erroTexto: { fontFamily: fonts.medium, fontSize: 14, color: colors.danger },
  card: { marginTop: 20, marginHorizontal: 24, backgroundColor: colors.white, borderRadius: 24, paddingVertical: 16, paddingHorizontal: 20 },
  secao: { fontFamily: fonts.titleSemi, fontSize: 18, color: colors.ink, marginBottom: 6 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, gap: 12 },
  linhaBorda: { borderBottomWidth: 1, borderBottomColor: colors.line },
  rotulo: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  valor: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, flexShrink: 1, textAlign: 'right' },
});
