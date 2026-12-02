// src/components/Layout.js
// Componentes de layout compartilhados: Screen (com barra de abas/rodapé fixo),
// TabBar, Botao e MedicoAvatar.
import React from 'react';
import { View, Text, ScrollView, Pressable, Image, Platform, StyleSheet, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './Icons';
import { useApp } from '../context/AppContext';
import { colors, fonts, shadowBar } from '../theme';

export function iniciais(nome) {
  const partes = (nome || '').replace(/^(Dr\.?|Dra\.?)\s+/i, '').split(' ').filter(Boolean);
  return ((partes[0]?.[0] || '') + (partes[partes.length - 1]?.[0] || '')).toUpperCase();
}

export function Botao({ titulo, onPress, variante = 'primario', disabled, style, testID }) {
  const v = botaoVariantes[variante];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        { backgroundColor: v.bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <Text style={[styles.botaoTexto, { color: v.cor }]}>{titulo}</Text>
    </Pressable>
  );
}

const botaoVariantes = {
  primario: { bg: colors.coral, cor: colors.ink },
  sucesso: { bg: colors.green, cor: colors.white },
  branco: { bg: colors.white, cor: colors.ink },
  perigo: { bg: colors.dangerBg, cor: colors.danger },
};

export function MedicoAvatar({ nome, fotoUri, size = 56 }) {
  if (fotoUri) {
    return (
      <Image
        source={{ uri: fotoUri }}
        style={[styles.avatarImagem, { width: size, height: size }]}
        accessibilityLabel={`Foto de ${nome}`}
      />
    );
  }
  return (
    <View style={[styles.avatar, { width: size, height: size }]}>
      <Text style={[styles.avatarTexto, { fontSize: size * 0.36 }]}>{iniciais(nome)}</Text>
    </View>
  );
}

const ABAS_POR_PERFIL = {
  paciente: [
    { rota: 'Inicio', rotulo: 'Início', icone: 'home' },
    { rota: 'Agendar', rotulo: 'Agendar', icone: 'calendarPlus' },
    { rota: 'Perfil', rotulo: 'Perfil', icone: 'user' },
  ],
  medico: [
    { rota: 'Inicio', rotulo: 'Início', icone: 'home' },
    { rota: 'Consultas', rotulo: 'Agenda', icone: 'clipboard' },
    { rota: 'Perfil', rotulo: 'Perfil', icone: 'user' },
  ],
  recepcao: [
    { rota: 'Inicio', rotulo: 'Início', icone: 'home' },
    { rota: 'Consultas', rotulo: 'Atendimentos', icone: 'clipboard' },
    { rota: 'Perfil', rotulo: 'Perfil', icone: 'user' },
  ],
};

export function TabBar({ ativa, navigation }) {
  const insets = useSafeAreaInsets();
  const app = useApp();
  const perfil = app?.usuario?.perfil || 'paciente';
  const abas = ABAS_POR_PERFIL[perfil] || ABAS_POR_PERFIL.paciente;

  return (
    <View style={[styles.tabBar, shadowBar, { bottom: Math.max(insets.bottom, 12) + 12 }]}>
      {abas.map((aba) => {
        const ativo = aba.rota === ativa;
        const cor = ativo ? colors.green : colors.muted2;
        return (
          <Pressable
            key={aba.rota}
            testID={`aba-${aba.rota.toLowerCase()}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativo }}
            onPress={() => navigation.navigate(aba.rota)}
            style={styles.tabItem}
          >
            <Icon
              name={aba.icone}
              color={cor}
              filled={ativo && aba.icone !== 'calendarPlus'}
              strokeWidth={ativo && aba.icone === 'calendarPlus' ? 2.2 : 1.8}
            />
            <Text style={[styles.tabTexto, { color: cor }]}>{aba.rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Tela padrão: fundo bege, rolagem, barra de abas opcional (`tab`) e
 * rodapé fixo opcional (`footer`) posicionado acima da barra.
 */
export function Screen({ navigation, tab, footer, children, contentStyle, scroll = true, refreshing = false, onRefresh, testID }) {
  const insets = useSafeAreaInsets();
  const base = Math.max(insets.bottom, 12);
  const tabAltura = tab ? 68 + 24 + base : base + 16;
  const footerAltura = footer ? 54 + 24 : 0;
  const rodapeBottom = tab ? 68 + 24 + base + 8 : base + 16;

  const Container = scroll ? ScrollView : View;
  const containerProps = scroll
    ? {
        showsVerticalScrollIndicator: false,
        keyboardShouldPersistTaps: 'handled',
        ...(onRefresh
          ? {
              refreshControl: (
                <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} colors={[colors.green]} tintColor={colors.green} />
              ),
            }
          : {}),
      }
    : {};

  return (
    <View style={styles.screen} testID={testID}>
      <Container
        style={styles.flex}
        contentContainerStyle={
          scroll ? [{ paddingTop: Math.max(insets.top, 24) + 12, paddingBottom: tabAltura + footerAltura }, contentStyle] : undefined
        }
        {...containerProps}
      >
        {children}
      </Container>
      {footer ? <View style={[styles.footer, { bottom: rodapeBottom }]}>{footer}</View> : null}
      {tab ? <TabBar ativa={tab} navigation={navigation} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: colors.bg,
    ...(Platform.OS === 'web' ? { height: '100%' } : {}),
  },
  flex: { flex: 1, minHeight: 0 },
  botao: { height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  botaoTexto: { fontFamily: fonts.bold, fontSize: 17 },
  avatar: { borderRadius: 16, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  avatarImagem: { borderRadius: 16, backgroundColor: colors.mint },
  avatarTexto: { fontFamily: fonts.title, color: colors.green },
  footer: { position: 'absolute', left: 24, right: 24, zIndex: 10 },
  tabBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 10,
    height: 68,
    backgroundColor: colors.white,
    borderRadius: 24,
    flexDirection: 'row',
    paddingHorizontal: 8,
  },
  tabItem: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabTexto: { fontFamily: fonts.bold, fontSize: 12 },
});
