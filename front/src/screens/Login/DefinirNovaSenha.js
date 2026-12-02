// src/screens/Login/DefinirNovaSenha.js
// Tela exibida automaticamente no primeiro acesso de um médico cadastrado com senha provisória.

import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icons';
import { Botao } from '../../components/Layout';
import { useApp } from '../../context/AppContext';
import { validarSenha } from '../../regras';
import { colors, fonts } from '../../theme';

export default function DefinirNovaSenha() {
  const insets = useSafeAreaInsets();
  const { usuario, definirNovaSenha, logout } = useApp();
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  const salvar = async () => {
    setErro(null);
    const erroSenha = validarSenha(novaSenha);
    if (erroSenha) {
      setErro(erroSenha);
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não conferem.');
      return;
    }

    setSalvando(true);
    try {
      await definirNovaSenha(novaSenha);
    } catch (e) {
      setErro(e.message || 'Não foi possível definir a nova senha.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <KeyboardAvoidingView testID="tela-definir-nova-senha" style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 40 }]}>
          <View style={styles.logo}>
            <Icon name="plus" size={28} color={colors.ink} />
          </View>
          <Text style={styles.marca}>Primeiro acesso</Text>
          <Text style={styles.slogan}>
            Olá, {usuario?.nome || 'doutor(a)'}. Defina uma nova senha pessoal para continuar usando o ClinicHub.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.titulo}>Criar sua nova senha</Text>
          <Text style={styles.descricao}>
            Sua conta foi criada com uma senha provisória. Escolha uma nova senha com pelo menos 6 caracteres.
          </Text>

          {erro ? <Text testID="mensagem-erro" style={styles.erro}>{erro}</Text> : null}

          <View style={styles.campo}>
            <Text style={styles.rotulo}>Nova senha *</Text>
            <TextInput
              testID="campo-nova-senha"
              value={novaSenha}
              onChangeText={setNovaSenha}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={colors.muted2}
              secureTextEntry
              style={styles.input}
              editable={!salvando}
            />
          </View>

          <View style={styles.campo}>
            <Text style={styles.rotulo}>Confirmar nova senha *</Text>
            <TextInput
              testID="campo-confirmar-nova-senha"
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              placeholder="Repita a nova senha"
              placeholderTextColor={colors.muted2}
              secureTextEntry
              style={styles.input}
              editable={!salvando}
            />
          </View>

          <Botao
            testID="botao-salvar-nova-senha"
            titulo={salvando ? 'Salvando...' : 'Salvar nova senha'}
            onPress={salvar}
            disabled={salvando}
            style={{ marginTop: 6 }}
          />

          <Pressable
            testID="botao-sair-primeiro-acesso"
            accessibilityRole="button"
            onPress={logout}
            disabled={salvando}
            style={styles.sairLink}
          >
            <Text style={styles.sairTexto}>Sair e voltar para o login</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1 },
  hero: { backgroundColor: colors.green, minHeight: 280, paddingHorizontal: 32, paddingBottom: 64, justifyContent: 'flex-end', gap: 12 },
  logo: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' },
  marca: { fontFamily: fonts.title, fontSize: 36, lineHeight: 40, color: colors.white },
  slogan: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.heroText, maxWidth: 300 },
  card: { flex: 1, marginTop: -36, backgroundColor: colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 32, paddingHorizontal: 28, paddingBottom: 28, gap: 16 },
  titulo: { fontFamily: fonts.titleSemi, fontSize: 24, color: colors.ink },
  descricao: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, lineHeight: 20 },
  campo: { gap: 6 },
  rotulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  input: { height: 52, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.bg, paddingHorizontal: 16, fontSize: 16, fontFamily: fonts.body, color: colors.ink },
  erro: { color: colors.danger, backgroundColor: colors.dangerBg, padding: 12, borderRadius: 12, fontFamily: fonts.medium, fontSize: 14 },
  sairLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  sairTexto: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted, textDecorationLine: 'underline' },
});
