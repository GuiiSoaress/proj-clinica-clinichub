// src/screens/Login/Cadastro.js
// Criação de conta para pacientes com todos os dados obrigatórios (dados pessoais, endereço com ViaCEP e senha).

import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icons';
import { Botao } from '../../components/Layout';
import { useApp } from '../../context/AppContext';
import {
  mascararCep,
  mascararCpf,
  mascararTelefone,
  validarCadastroPaciente,
} from '../../regras';
import { buscarEnderecoPorCep } from '../../services/viacep';
import { colors, fonts } from '../../theme';

const Campo = ({ label, value, error, onChangeText, style, testID, ...props }) => (
  <View style={[styles.campo, style]}>
    <Text style={styles.rotulo}>{label}</Text>
    <TextInput
      testID={testID}
      style={[styles.input, error && styles.inputErro]}
      value={value}
      onChangeText={onChangeText}
      placeholderTextColor={colors.muted2}
      {...props}
    />
    {error ? <Text testID={testID ? `erro-${testID}` : undefined} style={styles.erroTexto}>{error}</Text> : null}
  </View>
);

export default function Cadastro({ navigation }) {
  const insets = useSafeAreaInsets();
  const { cadastrarPaciente } = useApp();
  const [form, setForm] = useState({
    nome: '',
    email: '',
    cpf: '',
    telefone: '',
    senha: '',
    confirmarSenha: '',
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    uf: '',
  });
  const [errors, setErrors] = useState({});
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState(null);

  const alterar = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    if (errors[campo]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[campo];
        return next;
      });
    }
  };

  const alterarCep = async (texto) => {
    const mascarado = mascararCep(texto);
    alterar('cep', mascarado);

    const digitos = mascarado.replace(/\D/g, '');
    if (digitos.length === 8) {
      setBuscandoCep(true);
      try {
        const end = await buscarEnderecoPorCep(digitos);
        setForm((prev) => ({
          ...prev,
          logradouro: end.logradouro || prev.logradouro,
          bairro: end.bairro || prev.bairro,
          cidade: end.cidade || prev.cidade,
          uf: end.uf || prev.uf,
          complemento: end.complemento || prev.complemento,
        }));
        setErrors((prev) => {
          const next = { ...prev };
          delete next.cep;
          if (end.logradouro) delete next.logradouro;
          if (end.bairro) delete next.bairro;
          if (end.cidade) delete next.cidade;
          if (end.uf) delete next.uf;
          return next;
        });
      } catch (e) {
        setErrors((prev) => ({ ...prev, cep: e.message || 'CEP não encontrado.' }));
      } finally {
        setBuscandoCep(false);
      }
    }
  };

  const criarConta = async () => {
    setErroGeral(null);
    const novosErros = validarCadastroPaciente(form);
    setErrors(novosErros);
    if (Object.keys(novosErros).length > 0) {
      setErroGeral('Revise os campos destacados antes de continuar.');
      return;
    }

    setSalvando(true);
    try {
      await cadastrarPaciente({
        nome: form.nome.trim(),
        email: form.email.trim().toLowerCase(),
        cpf: form.cpf.trim(),
        telefone: form.telefone.trim(),
        senha: form.senha,
        endereco: {
          cep: form.cep.replace(/\D/g, ''),
          logradouro: form.logradouro.trim(),
          numero: form.numero.trim(),
          complemento: form.complemento.trim(),
          bairro: form.bairro.trim(),
          cidade: form.cidade.trim(),
          uf: form.uf.trim().toUpperCase(),
        },
      });
    } catch (e) {
      setErroGeral(e.message || 'Não foi possível criar sua conta.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <KeyboardAvoidingView testID="tela-cadastro" style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.flex} contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, 24) + 12 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable
            testID="botao-voltar-cadastro"
            accessibilityRole="button"
            accessibilityLabel="Voltar para login"
            onPress={() => navigation.goBack()}
            style={styles.voltar}
          >
            <Icon name="back" size={22} color={colors.ink} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.titulo}>Criar conta</Text>
            <Text style={styles.sub}>Cadastre-se como paciente para agendar consultas</Text>
          </View>
        </View>

        {erroGeral ? <Text testID="mensagem-erro" style={styles.erroBanner}>{erroGeral}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.secao}>Dados pessoais</Text>

          <Campo
            testID="campo-cadastro-nome"
            label="Nome completo *"
            placeholder="Ex.: Maria Oliveira"
            value={form.nome}
            error={errors.nome}
            onChangeText={(t) => alterar('nome', t)}
          />

          <Campo
            testID="campo-cadastro-cpf"
            label="CPF *"
            placeholder="000.000.000-00"
            keyboardType="number-pad"
            maxLength={14}
            value={form.cpf}
            error={errors.cpf}
            onChangeText={(t) => alterar('cpf', mascararCpf(t))}
          />

          <Campo
            testID="campo-cadastro-telefone"
            label="Telefone *"
            placeholder="(11) 99999-9999"
            keyboardType="phone-pad"
            maxLength={15}
            value={form.telefone}
            error={errors.telefone}
            onChangeText={(t) => alterar('telefone', mascararTelefone(t))}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.secao}>Endereço</Text>

          <Campo
            testID="campo-cadastro-cep"
            label={buscandoCep ? 'CEP * (buscando endereço...)' : 'CEP *'}
            placeholder="01310-100"
            keyboardType="number-pad"
            maxLength={9}
            value={form.cep}
            error={errors.cep}
            onChangeText={alterarCep}
          />

          <Campo
            testID="campo-cadastro-logradouro"
            label="Logradouro *"
            placeholder="Av. Paulista"
            value={form.logradouro}
            error={errors.logradouro}
            onChangeText={(t) => alterar('logradouro', t)}
          />

          <View style={styles.linhaDupla}>
            <Campo
              testID="campo-cadastro-numero"
              label="Número"
              placeholder="1200"
              value={form.numero}
              onChangeText={(t) => alterar('numero', t)}
              style={{ flex: 1 }}
            />
            <Campo
              testID="campo-cadastro-complemento"
              label="Complemento"
              placeholder="Apto 12"
              value={form.complemento}
              onChangeText={(t) => alterar('complemento', t)}
              style={{ flex: 1 }}
            />
          </View>

          <Campo
            testID="campo-cadastro-bairro"
            label="Bairro *"
            placeholder="Bela Vista"
            value={form.bairro}
            error={errors.bairro}
            onChangeText={(t) => alterar('bairro', t)}
          />

          <View style={styles.linhaDupla}>
            <Campo
              testID="campo-cadastro-cidade"
              label="Cidade *"
              placeholder="São Paulo"
              value={form.cidade}
              error={errors.cidade}
              onChangeText={(t) => alterar('cidade', t)}
              style={{ flex: 2 }}
            />
            <Campo
              testID="campo-cadastro-uf"
              label="UF *"
              placeholder="SP"
              autoCapitalize="characters"
              maxLength={2}
              value={form.uf}
              error={errors.uf}
              onChangeText={(t) => alterar('uf', t.toUpperCase())}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.secao}>Acesso</Text>

          <Campo
            testID="campo-cadastro-email"
            label="E-mail *"
            placeholder="voce@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={form.email}
            error={errors.email}
            onChangeText={(t) => alterar('email', t)}
          />

          <Campo
            testID="campo-cadastro-senha"
            label="Senha *"
            placeholder="Mínimo 6 caracteres"
            secureTextEntry
            value={form.senha}
            error={errors.senha}
            onChangeText={(t) => alterar('senha', t)}
          />

          <Campo
            testID="campo-cadastro-confirmar-senha"
            label="Confirmar senha *"
            placeholder="Repita sua senha"
            secureTextEntry
            value={form.confirmarSenha}
            error={errors.confirmarSenha}
            onChangeText={(t) => alterar('confirmarSenha', t)}
          />
        </View>

        <View style={styles.acoes}>
          <Botao
            testID="botao-concluir-cadastro"
            titulo={salvando ? 'Criando conta...' : 'Criar conta'}
            onPress={criarConta}
            disabled={salvando}
          />
          <Botao
            testID="botao-ja-tenho-conta"
            titulo="Já tenho conta"
            variante="branco"
            onPress={() => navigation.goBack()}
            disabled={salvando}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 24, paddingBottom: 40, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  voltar: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fonts.title, fontSize: 28, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  erroBanner: { color: colors.danger, backgroundColor: colors.dangerBg, padding: 12, borderRadius: 14, fontFamily: fonts.medium, fontSize: 14 },
  card: { backgroundColor: colors.white, borderRadius: 24, padding: 20, gap: 14 },
  secao: { fontFamily: fonts.titleSemi, fontSize: 19, color: colors.ink },
  campo: { gap: 6 },
  linhaDupla: { flexDirection: 'row', gap: 10 },
  rotulo: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  input: { height: 50, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.bg, paddingHorizontal: 16, fontSize: 15, fontFamily: fonts.body, color: colors.ink },
  inputErro: { borderColor: colors.danger, backgroundColor: colors.dangerBg },
  erroTexto: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger },
  acoes: { gap: 10 },
});
