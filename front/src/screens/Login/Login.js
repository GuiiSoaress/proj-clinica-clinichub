import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import Icon from '../../components/Icons';
import { Botao } from '../../components/Layout';
import { colors, fonts } from '../../theme';
import { useApp } from '../../context/AppContext';
import { obterToken } from '../../services/sessao';
import { validarLogin } from '../../regras';

export default function Login({ navigation }) {
  const insets = useSafeAreaInsets();
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [erroLogin, setErroLogin] = useState(null);
  const [biometriaDisponivel, setBiometriaDisponivel] = useState(false);

  // Só exibe o atalho de biometria quando há sensor, biometria cadastrada e token salvo no cofre.
  useEffect(() => {
    let ativo = true;
    const verificarBiometria = async () => {
      try {
        const [hardware, cadastrada, token] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
          obterToken(),
        ]);
        if (ativo) {
          setBiometriaDisponivel(Boolean(hardware && cadastrada && token));
        }
      } catch (e) {
        if (ativo) setBiometriaDisponivel(false);
      }
    };
    verificarBiometria();
    return () => {
      ativo = false;
    };
  }, []);

  const entrar = async () => {
    setErroLogin(null); // Limpa erros antigos ao tentar novamente
    
    // Validação local (regra pura em src/regras.js): impede requisições inúteis
    const erroValidacao = validarLogin(email, senha);
    if (erroValidacao) {
      setErroLogin(erroValidacao);
      return;
    }

    setEntrando(true); // Aciona o indicador de carregamento
    try {
      // Chama a função "login" do nosso Contexto (que faz o fetch e salva o token)
      await login(email, senha);
      
      // OBS: Não precisamos de "navigation.replace('Inicio')" aqui,
      // porque ao mudar o "token" lá no Contexto, o RootNavigator do App.js
      // vai automaticamente trocar a tela de Login pela tela de Inicio!
    } catch (e) {
      setErroLogin(e.message || 'Erro ao entrar.');
    } finally {
      setEntrando(false); // Desliga o carregamento quer tenha dado certo ou errado
    }
  };

  return (
    <KeyboardAvoidingView testID="tela-login" style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 48 }]}>
          <View style={styles.logo}>
            <Icon name="plus" size={28} color={colors.ink} />
          </View>
          <Text style={styles.marca}>ClinicHub</Text>
          <Text style={styles.slogan}>Agende e acompanhe suas consultas em poucos toques.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.titulo}>Entrar na sua conta</Text>

          {erroLogin && <Text testID="mensagem-erro" style={styles.erro}>{erroLogin}</Text>}

          <View style={styles.campo}>
            <Text style={styles.rotulo}>E-mail</Text>
            <TextInput
              testID="campo-email"
              value={email}
              onChangeText={setEmail}
              placeholder="voce@email.com"
              placeholderTextColor={colors.muted2}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              editable={!entrando}
            />
          </View>

          <View style={styles.campo}>
            <Text style={styles.rotulo}>Senha</Text>
            <TextInput
              testID="campo-senha"
              value={senha}
              onChangeText={setSenha}
              placeholder="Digite sua senha"
              placeholderTextColor={colors.muted2}
              secureTextEntry
              style={styles.input}
              editable={!entrando}
            />
          </View>

          <Botao
            testID="botao-entrar"
            titulo={entrando ? 'Entrando...' : 'Entrar'}
            onPress={entrar} 
            style={{ marginTop: 6, opacity: entrando ? 0.7 : 1 }} 
            disabled={entrando} 
          />

          <Pressable
            testID="botao-criar-conta"
            accessibilityRole="button"
            onPress={() => navigation.navigate('Cadastro')}
            style={styles.criarConta}
            disabled={entrando}
          >
            <Text style={styles.criarContaTexto}>Não tem conta? Criar conta de paciente</Text>
          </Pressable>

          {biometriaDisponivel && (
            <Pressable
              testID="botao-biometria"
              accessibilityRole="button"
              onPress={() => navigation.navigate('LoginBiometrico')}
              style={styles.biometria}
              disabled={entrando}
            >
              <Icon name="fingerprint" size={22} color={colors.green} />
              <Text style={styles.biometriaTexto}>Entrar com biometria</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1 },
  hero: { backgroundColor: colors.green, minHeight: 400, paddingHorizontal: 32, paddingBottom: 72, justifyContent: 'flex-end', gap: 14 },
  logo: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' },
  marca: { fontFamily: fonts.title, fontSize: 44, lineHeight: 46, color: colors.white },
  slogan: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.heroText, maxWidth: 280 },
  card: { flex: 1, marginTop: -40, backgroundColor: colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 36, paddingHorizontal: 28, paddingBottom: 28, gap: 18 },
  titulo: { fontFamily: fonts.titleSemi, fontSize: 26, color: colors.ink },
  campo: { gap: 6 },
  rotulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  input: { height: 52, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.bg, paddingHorizontal: 16, fontSize: 16, fontFamily: fonts.body, color: colors.ink },
  biometria: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  biometriaTexto: { fontFamily: fonts.medium, fontSize: 15, color: colors.green },
  criarConta: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  criarContaTexto: { fontFamily: fonts.bold, fontSize: 15, color: colors.green, textDecorationLine: 'underline' },
  erro: { color: colors.coral, fontFamily: fonts.medium, fontSize: 14, marginBottom: 8 },
});
