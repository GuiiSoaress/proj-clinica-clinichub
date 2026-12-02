// src/components/MedicoForm.js
// Formulário de cadastro e edição de médico com foto de perfil via câmera e endereço completo.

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
import { ESPECIALIDADES_LISTA, codigoEspecialidade } from '../data/clinica';
import { colors, fonts } from '../theme';

const initialMedicoState = {
  nome: '',
  especialidade: ESPECIALIDADES_LISTA[0].codigo,
  crm: '',
  email: '',
  telefone: '',
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
};

function mapearEstadoInicial(medico) {
  if (!medico) return initialMedicoState;
  const end = medico.endereco || {};
  return {
    ...initialMedicoState,
    ...medico,
    especialidade: codigoEspecialidade(medico.especialidade),
    cep: end.cep || medico.cep || '',
    logradouro: end.logradouro || medico.logradouro || '',
    numero: end.numero || medico.numero || '',
    complemento: end.complemento || medico.complemento || '',
    bairro: end.bairro || medico.bairro || '',
    cidade: end.cidade || medico.cidade || '',
    uf: end.uf || medico.uf || '',
  };
}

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
  const [formData, setFormData] = useState(() => mapearEstadoInicial(medico));
  const [fotoUri, setFotoUri] = useState(medico?.fotoUri || null);
  const [errors, setErrors] = useState({});
  const [salvando, setSalvando] = useState(false);

  const isEditing = Boolean(medico);
  const buttonTitle = isEditing ? 'Concluir Edição' : 'Concluir Cadastro';

  useEffect(() => {
    setFormData(mapearEstadoInicial(medico));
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

  const validate = () => {
    const newErrors = validarMedico(formData);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      avisar('Revise o formulário', 'Preencha todos os campos obrigatórios e confira os campos destacados.');
      return;
    }

    setSalvando(true);
    try {
      const cepLimpo = String(formData.cep || '').replace(/\D/g, '');
      const dadosCompletos = {
        ...(isEditing ? { id: medico.id } : {}),
        nome: formData.nome.trim(),
        especialidade: codigoEspecialidade(formData.especialidade),
        crm: String(formData.crm || '').trim(),
        email: String(formData.email || '').trim(),
        telefone: String(formData.telefone || '').trim(),
        fotoUri,
        endereco: {
          logradouro: String(formData.logradouro || '').trim(),
          bairro: String(formData.bairro || '').trim(),
          cep: cepLimpo,
          cidade: String(formData.cidade || '').trim(),
          uf: String(formData.uf || '').trim().toUpperCase(),
          numero: String(formData.numero || '').trim(),
          complemento: String(formData.complemento || '').trim(),
        },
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
                enabled={!isEditing}
                onValueChange={(val) => handleChange('especialidade', val)}
                style={styles.picker}
              >
                {ESPECIALIDADES_LISTA.map((esp) => (
                  <Picker.Item key={esp.codigo} label={esp.rotulo} value={esp.codigo} />
                ))}
              </Picker>
            </View>
          </View>

          <ValidatedInput
            testID="campo-crm"
            label="CRM (4 a 6 dígitos) *"
            placeholder="Ex.: 513115"
            keyboardType="number-pad"
            maxLength={6}
            editable={!isEditing}
            value={formData.crm}
            error={errors.crm}
            onChangeText={(text) => handleChange('crm', text)}
          />

          <ValidatedInput
            testID="campo-email"
            label="E-mail *"
            placeholder="medico@clinica.com"
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!isEditing}
            value={formData.email || ''}
            error={errors.email}
            onChangeText={(text) => handleChange('email', text)}
          />

          <ValidatedInput
            testID="campo-telefone"
            label="Telefone *"
            placeholder="(11) 99999-9999"
            keyboardType="phone-pad"
            value={formData.telefone || ''}
            error={errors.telefone}
            onChangeText={(text) => handleChange('telefone', text)}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.secaoTitulo}>Endereço profissional</Text>

          <ValidatedInput
            testID="campo-cep"
            label="CEP (8 dígitos) *"
            placeholder="01310100"
            keyboardType="number-pad"
            maxLength={9}
            value={formData.cep || ''}
            error={errors.cep}
            onChangeText={(text) => handleChange('cep', text)}
          />

          <ValidatedInput
            testID="campo-logradouro"
            label="Logradouro *"
            placeholder="Av. Paulista"
            value={formData.logradouro || ''}
            error={errors.logradouro}
            onChangeText={(text) => handleChange('logradouro', text)}
          />

          <View style={styles.linhaDupla}>
            <ValidatedInput
              testID="campo-numero"
              label="Número"
              placeholder="1200"
              value={formData.numero || ''}
              onChangeText={(text) => handleChange('numero', text)}
              style={styles.metade}
            />
            <ValidatedInput
              testID="campo-complemento"
              label="Complemento"
              placeholder="Sala 4"
              value={formData.complemento || ''}
              onChangeText={(text) => handleChange('complemento', text)}
              style={styles.metade}
            />
          </View>

          <ValidatedInput
            testID="campo-bairro"
            label="Bairro *"
            placeholder="Bela Vista"
            value={formData.bairro || ''}
            error={errors.bairro}
            onChangeText={(text) => handleChange('bairro', text)}
          />

          <View style={styles.linhaDupla}>
            <ValidatedInput
              testID="campo-cidade"
              label="Cidade *"
              placeholder="São Paulo"
              value={formData.cidade || ''}
              error={errors.cidade}
              onChangeText={(text) => handleChange('cidade', text)}
              style={{ flex: 2 }}
            />
            <ValidatedInput
              testID="campo-uf"
              label="UF *"
              placeholder="SP"
              autoCapitalize="characters"
              maxLength={2}
              value={formData.uf || ''}
              error={errors.uf}
              onChangeText={(text) => handleChange('uf', text)}
              style={{ flex: 1 }}
            />
          </View>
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
  linhaDupla: {
    flexDirection: 'row',
    gap: 10,
  },
  metade: {
    flex: 1,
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
