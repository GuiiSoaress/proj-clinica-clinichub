// src/components/MedicoForm.js
// Formulário de cadastro e edição de médico com foto de perfil via câmera (Aula 6).

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { validarMedico } from '../regras';
import FotoPerfilCampo, { avisar } from './FotoPerfilCampo';
import { Botao } from './Layout';
import { ESPECIALIDADES } from '../data/mock';
import { colors, fonts } from '../theme';

// Estado inicial vazio para um novo médico
const initialMedicoState = {
  nome: '',
  especialidade: ESPECIALIDADES[0],
  crm: '',
  email: '',
  telefone: '',
};

// Sub-componente fora do MedicoForm para evitar perda de foco ao digitar
const ValidatedInput = ({ label, value, error, onChangeText, style, testID, ...props }) => (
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
    {error && <Text testID={testID ? `erro-${testID}` : undefined} style={styles.erroTexto}>{error}</Text>}
  </View>
);

const MedicoForm = ({ medico, onSave, onCancel, navigation }) => {
  // Inicializa os dados do formulário e a URI da foto com o que já existir no modo edição
  const [formData, setFormData] = useState(medico ? { ...initialMedicoState, ...medico } : initialMedicoState);
  const [fotoUri, setFotoUri] = useState(medico?.fotoUri || null);
  const [errors, setErrors] = useState({});
  const [salvando, setSalvando] = useState(false);

  const isEditing = Boolean(medico);
  const buttonTitle = isEditing ? 'Concluir Edição' : 'Concluir Cadastro';

  // Quando a prop `medico` muda, sincroniza também `fotoUri` para não manter a
  // foto do médico anterior na tela.
  useEffect(() => {
    setFormData(medico ? { ...initialMedicoState, ...medico } : initialMedicoState);
    setFotoUri(medico?.fotoUri || null);
    setErrors({});
  }, [medico]);

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Regra de validação em função pura (src/regras.js), testada sem tela.
  const validate = () => {
    const newErrors = validarMedico(formData);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      avisar('Revise o formulário', 'Preencha nome, especialidade e CRM do médico e confira os campos destacados.');
      return;
    }

    setSalvando(true);
    try {
      const dadosCompletos = {
        ...formData,
        fotoUri,
      };
      await onSave(dadosCompletos);
      avisar(
        isEditing ? 'Sucesso' : 'Cadastro concluído',
        isEditing ? 'Dados do médico atualizados.' : 'Novo médico cadastrado com sucesso!'
      );
      navigation.goBack();
    } catch (erro) {
      avisar('Erro', erro.message || 'Não foi possível salvar os dados do médico.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        testID="form-medico"
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Foto de perfil em destaque no topo do formulário */}
        <View style={styles.topoFoto}>
          <FotoPerfilCampo
            fotoUri={fotoUri}
            nome={formData.nome}
            onAlterarFoto={setFotoUri}
            onRemoverFoto={() => setFotoUri(null)}
            tamanho={108}
            rotuloBotao="Tirar foto de perfil"
            rotuloTrocar="Tirar outra foto"
            avatarTestID="avatar-foto"
            fotoTestID="foto-medico"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>Dados profissionais</Text>

          <ValidatedInput
            testID="campo-nome"
            label="Nome completo *"
            placeholder="Ex.: Dra Camila Rocha"
            value={formData.nome}
            error={errors.nome}
            onChangeText={(text) => handleChange('nome', text)}
          />

          <View style={styles.campo}>
            <Text style={styles.rotulo}>Especialidade *</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={formData.especialidade}
                onValueChange={(val) => handleChange('especialidade', val)}
                style={styles.picker}
              >
                {ESPECIALIDADES.map((esp) => (
                  <Picker.Item key={esp} label={esp} value={esp} />
                ))}
              </Picker>
            </View>
          </View>

          <ValidatedInput
            testID="campo-crm"
            label="CRM *"
            placeholder="Ex.: 513115-SP"
            autoCapitalize="characters"
            value={formData.crm}
            error={errors.crm}
            onChangeText={(text) => handleChange('crm', text)}
          />

          <ValidatedInput
            testID="campo-email"
            label="E-mail (opcional)"
            placeholder="medico@clinica.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={formData.email || ''}
            error={errors.email}
            onChangeText={(text) => handleChange('email', text)}
          />

          <ValidatedInput
            testID="campo-telefone"
            label="Telefone (opcional)"
            placeholder="(11) 99999-9999"
            keyboardType="phone-pad"
            value={formData.telefone || ''}
            error={errors.telefone}
            onChangeText={(text) => handleChange('telefone', text)}
          />
        </View>

        <View style={styles.acoes}>
          <Botao
            testID="botao-salvar-medico"
            titulo={salvando ? 'Salvando...' : buttonTitle}
            onPress={handleSubmit}
            disabled={salvando}
          />
          <Botao
            testID="botao-cancelar-medico"
            titulo="Cancelar"
            variante="branco"
            onPress={onCancel || (() => navigation.goBack())}
            disabled={salvando}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 20,
  },
  topoFoto: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 24,
    paddingVertical: 22,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  secaoTitulo: {
    fontFamily: fonts.titleSemi,
    fontSize: 19,
    color: colors.ink,
    marginBottom: 2,
  },
  campo: {
    gap: 6,
  },
  rotulo: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.ink,
  },
  input: {
    height: 50,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.bg,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.ink,
  },
  inputErro: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg,
  },
  erroTexto: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.danger,
  },
  pickerWrapper: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  picker: {
    height: Platform.OS === 'ios' ? undefined : 50,
    width: '100%',
    color: colors.ink,
  },
  acoes: {
    gap: 10,
  },
});

export default MedicoForm;
