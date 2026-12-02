// src/screens/Perfil/Perfil.js
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icons';
import { Screen } from '../../components/Layout';
import FotoPerfilCampo, { avisar } from '../../components/FotoPerfilCampo';
import { colors, fonts } from '../../theme';
import { useApp } from '../../context/AppContext';

function Item({ titulo, onPress, testID }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.item, { opacity: pressed ? 0.85 : 1 }]}>
      <Text style={styles.itemTexto}>{titulo}</Text>
      <Text style={styles.itemSeta}>›</Text>
    </Pressable>
  );
}

export default function Perfil({ navigation }) {
  const insets = useSafeAreaInsets();
  const { logout, bloquearSessao, usuario, fotoPacienteUri, atualizarFotoUsuario } = useApp();
  const sair = async () => {
    await logout();
  };

  const nomeExibicao = usuario?.nome || 'Usuário';
  const perfil = usuario?.perfil || 'paciente';
  const ehRecepcao = perfil === 'recepcao';
  const papelExibicao =
    perfil === 'recepcao' ? 'Recepção (Admin)' : perfil === 'medico' ? 'Médico' : 'Paciente';
  const fotoExibicao = usuario?.fotoUri || fotoPacienteUri || null;

  return (
    <Screen navigation={navigation} tab="Perfil" contentStyle={{ paddingTop: 0 }} testID="tela-perfil">
      <View style={[styles.hero, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <View style={styles.heroTopo}>
          <Text style={styles.heroTitulo}>Minha Conta</Text>
          <View style={styles.logo}>
            <Icon name="plus" size={22} color={colors.ink} />
          </View>
        </View>
        <View style={styles.avatarContainer}>
          <FotoPerfilCampo
            fotoUri={fotoExibicao}
            nome={nomeExibicao}
            onAlterarFoto={atualizarFotoUsuario}
            tamanho={96}
            rotuloBotao="Tirar foto"
            claro
          />
        </View>
      </View>

      <View style={styles.identidade}>
        <Text style={styles.nome}>{nomeExibicao}</Text>
        <Text style={styles.papel}>{papelExibicao}</Text>
      </View>

      <View style={styles.lista}>
        <Item
          titulo={perfil === 'medico' ? 'Minha Agenda' : ehRecepcao ? 'Atendimentos' : 'Minhas Consultas'}
          onPress={() => navigation.navigate('Consultas')}
        />
        {ehRecepcao && (
          <>
            <Item titulo="Médicos da clínica" onPress={() => navigation.navigate('Medicos')} />
            <Item titulo="Cadastrar médico" onPress={() => navigation.navigate('CadastroEdicaoMedico')} />
            <Item titulo="Sincronizar agenda da clínica" onPress={() => navigation.navigate('SincronizarAgenda')} />
          </>
        )}
        <Item titulo="Como chegar na clínica" onPress={() => navigation.navigate('ComoChegar')} />
        <Item testID="item-dados-pessoais" titulo="Dados pessoais" onPress={() => navigation.navigate('DadosPessoais')} />
        <Item titulo="Notificações e Lembretes" onPress={() => navigation.navigate('Notificacoes')} />
        <Pressable accessibilityRole="button" onPress={bloquearSessao} style={styles.bloquear}>
          <Icon name="fingerprint" size={20} color={colors.green} />
          <Text style={styles.bloquearTexto}>Bloquear sessão (entrar com biometria)</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={sair} style={styles.sair}>
          <Text style={styles.sairTexto}>Sair</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.green, minHeight: 280, paddingHorizontal: 24, paddingBottom: 18, alignItems: 'center' },
  heroTopo: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTitulo: { fontFamily: fonts.title, fontSize: 28, color: colors.white },
  logo: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' },
  avatarContainer: { marginTop: 18 },
  identidade: { marginTop: 20, alignItems: 'center' },
  nome: { fontFamily: fonts.title, fontSize: 26, color: colors.ink },
  papel: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, marginTop: 4 },
  lista: { paddingHorizontal: 24, paddingTop: 24, gap: 10 },
  item: { height: 56, backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemTexto: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  itemSeta: { fontSize: 20, color: colors.muted2 },
  bloquear: { height: 56, backgroundColor: colors.mint, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 },
  bloquearTexto: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
  sair: { height: 56, backgroundColor: colors.dangerBg, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sairTexto: { fontFamily: fonts.bold, fontSize: 15, color: colors.danger },
});
