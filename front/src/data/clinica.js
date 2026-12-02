// src/data/clinica.js
// Constantes estáticas da unidade física, especialidades do domínio e motivos de cancelamento.

export const ESPECIALIDADES_LISTA = [
  { codigo: 'CARDIOLOGIA', rotulo: 'Cardiologia' },
  { codigo: 'GINECOLOGIA', rotulo: 'Ginecologia' },
  { codigo: 'PNEUMOLOGIA', rotulo: 'Pneumologia' },
  { codigo: 'CLINICO_GERAL', rotulo: 'Clínico Geral' },
  { codigo: 'UROLOGIA', rotulo: 'Urologia' },
  { codigo: 'DERMATOLOGIA', rotulo: 'Dermatologia' },
  { codigo: 'ORTOPEDIA', rotulo: 'Ortopedia' },
];

export const ESPECIALIDADES = ESPECIALIDADES_LISTA.map((e) => e.rotulo);

export function rotuloEspecialidade(valor) {
  if (!valor) return '';
  const encontrada = ESPECIALIDADES_LISTA.find(
    (e) => e.codigo === String(valor).toUpperCase() || e.rotulo.toLowerCase() === String(valor).toLowerCase()
  );
  return encontrada ? encontrada.rotulo : String(valor);
}

export function codigoEspecialidade(valor) {
  if (!valor) return 'CARDIOLOGIA';
  const encontrada = ESPECIALIDADES_LISTA.find(
    (e) => e.codigo === String(valor).toUpperCase() || e.rotulo.toLowerCase() === String(valor).toLowerCase()
  );
  return encontrada ? encontrada.codigo : String(valor).toUpperCase();
}

export const MOTIVOS_CANCELAMENTO = [
  { codigo: 'PACIENTE_DESISTIU', rotulo: 'Paciente desistiu' },
  { codigo: 'MEDICO_CANCELOU', rotulo: 'Médico cancelou' },
  { codigo: 'OUTROS', rotulo: 'Outros motivos' },
];

export const UNIDADE = {
  nome: 'Clínica Centro',
  endereco: 'Av. Paulista, 1200',
  complemento: 'Bela Vista · São Paulo - SP · CEP 01310-100',
  telefone: '(11) 3254-7000',
  horario: 'Seg a Sáb, das 07h às 18h',
};
