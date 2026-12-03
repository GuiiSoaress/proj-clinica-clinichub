// src/components/MedicoForm.test.js
// Cenários de falha da CÂMERA no cadastro de médico, sem câmera nenhuma.
// O formulário usa src/services/camera.js; o teste troca esse service por um
// falso que se comporta como a câmera com "defeito".
import { Alert } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import MedicoForm from './MedicoForm';
import { tirarFoto, CameraPermissaoNegada } from '../services/camera';
import { buscarEnderecoPorCep } from '../services/viacep';

jest.mock('../services/camera', () => ({
  ...jest.requireActual('../services/camera'),
  tirarFoto: jest.fn(),
}));

jest.mock('../services/viacep', () => ({
  buscarEnderecoPorCep: jest.fn(),
}));

let onSave;
let navigation;

beforeEach(() => {
  tirarFoto.mockReset();
  buscarEnderecoPorCep.mockReset();
  buscarEnderecoPorCep.mockResolvedValue({
    cep: '01310-100',
    logradouro: 'Av. Paulista',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
    complemento: '',
  });
  onSave = jest.fn(async (dados) => ({ ...dados, id: 99 }));
  navigation = { goBack: jest.fn() };
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function preencherObrigatorios() {
  await fireEvent.changeText(screen.getByTestId('campo-nome'), 'Dra Paula Teste');
  await fireEvent.changeText(screen.getByTestId('campo-crm'), '123456');
  await fireEvent.changeText(screen.getByTestId('campo-email'), 'paula@clinica.com');
  await fireEvent.changeText(screen.getByTestId('campo-senha-provisoria'), 'temp123');
  await fireEvent.changeText(screen.getByTestId('campo-telefone'), '11999998888');
  await fireEvent.changeText(screen.getByTestId('campo-cep'), '01310100');
}

describe('Cadastro de médico — câmera com defeito', () => {
  it('usuário cancela a câmera: o formulário não quebra e o cadastro é concluído sem foto', async () => {
    tirarFoto.mockResolvedValue(null); // equivale a { canceled: true } da biblioteca

    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.press(screen.getByTestId('botao-tirar-foto'));

    expect(tirarFoto).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('foto-medico')).toBeNull();
    expect(Alert.alert).not.toHaveBeenCalled(); // cancelar não é erro

    await preencherObrigatorios();
    await fireEvent.press(screen.getByTestId('botao-salvar-medico'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Dra Paula Teste', crm: '123456', fotoUri: null })
    );
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('permissão da câmera negada: avisa o motivo e o cadastro continua possível', async () => {
    tirarFoto.mockRejectedValue(new CameraPermissaoNegada());

    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.press(screen.getByTestId('botao-tirar-foto'));

    expect(Alert.alert).toHaveBeenCalledWith('Permissão necessária', expect.stringMatching(/câmera/));

    await preencherObrigatorios();
    await fireEvent.press(screen.getByTestId('botao-salvar-medico'));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ fotoUri: null }));
  });

  it('câmera indisponível no aparelho: mostra erro amigável sem travar o formulário', async () => {
    tirarFoto.mockRejectedValue(new Error('Camera not available on simulator'));

    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.press(screen.getByTestId('botao-tirar-foto'));

    expect(Alert.alert).toHaveBeenCalledWith('Erro na câmera', expect.any(String));
    expect(screen.getByTestId('botao-salvar-medico')).toBeEnabled();
  });

  it('formulário incompleto é barrado antes de salvar', async () => {
    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.press(screen.getByTestId('botao-salvar-medico'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByTestId('erro-campo-nome')).toBeOnTheScreen();
    expect(screen.getByTestId('erro-campo-crm')).toBeOnTheScreen();
  });

  it('telefone opcional inválido é apontado no campo', async () => {
    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await preencherObrigatorios();
    await fireEvent.changeText(screen.getByTestId('campo-telefone'), '1234');
    await fireEvent.press(screen.getByTestId('botao-salvar-medico'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByTestId('erro-campo-telefone')).toBeOnTheScreen();
  });

  it('com a câmera funcionando: mostra a foto e salva a URI junto com o médico', async () => {
    tirarFoto.mockResolvedValue('file:///fotos/medico.jpg');

    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.press(screen.getByTestId('botao-tirar-foto'));

    expect(await screen.findByTestId('foto-medico')).toBeOnTheScreen();

    await preencherObrigatorios();
    await fireEvent.press(screen.getByTestId('botao-salvar-medico'));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ fotoUri: 'file:///fotos/medico.jpg' }));
  });

  it('mascara telefone e CEP, preenche endereço pelo ViaCEP e permite editar especialidade', async () => {
    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.changeText(screen.getByTestId('campo-telefone'), '119999988889999');
    expect(screen.getByTestId('campo-telefone').props.value).toBe('(11) 99999-8888');

    await fireEvent.changeText(screen.getByTestId('campo-cep'), '01310100');
    expect(screen.getByTestId('campo-cep').props.value).toBe('01310-100');
    expect(buscarEnderecoPorCep).toHaveBeenCalledWith('01310100');
    expect(screen.getByTestId('campo-logradouro').props.value).toBe('Av. Paulista');
    expect(screen.getByTestId('campo-bairro').props.value).toBe('Bela Vista');
    expect(screen.getByTestId('campo-cidade').props.value).toBe('São Paulo');
    expect(screen.getByTestId('campo-uf').props.value).toBe('SP');
  });

  it('permite alterar especialidade no modo edição', async () => {
    const medicoExistente = {
      id: 7,
      nome: 'Dra Paula',
      crm: '123456',
      email: 'paula@clinica.com',
      telefone: '11999998888',
      especialidade: 'Cardiologia',
      especialidadeCodigo: 'CARDIOLOGIA',
      endereco: { cep: '01310100', logradouro: 'Av. Paulista', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP' },
    };

    await render(<MedicoForm medico={medicoExistente} onSave={onSave} navigation={navigation} />);
    expect(screen.queryByTestId('campo-senha-provisoria')).toBeNull();
    await fireEvent(screen.getByTestId('campo-especialidade'), 'valueChange', 'ORTOPEDIA');
    await fireEvent.press(screen.getByTestId('botao-salvar-medico'));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 7, especialidade: 'ORTOPEDIA' }));
  });

  it('campo número da casa aceita apenas dígitos numéricos', async () => {
    await render(<MedicoForm onSave={onSave} navigation={navigation} />);
    await fireEvent.changeText(screen.getByTestId('campo-numero'), '12ab34');
    expect(screen.getByTestId('campo-numero').props.value).toBe('1234');
  });
});
