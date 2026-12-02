# CLAUDE.md (front)

Guia do app mobile em `front/` (`app_clinica`). Contexto geral do projeto em [../CLAUDE.md](../CLAUDE.md).

## Stack

Expo SDK 54/58, React Native 0.88, React 19, `@react-navigation/stack`, `react-native-maps`, `react-native-svg`, fontes via `@expo-google-fonts` (Fraunces e DM Sans) carregadas com `expo-font`. JavaScript puro (sem TypeScript).

> Os ADRs (`../Docs/`) preveem Google Maps (`react-native-maps`), Expo Push Service e SMS por gateway. O push e o build nativo de produção exigem **development build (EAS)** para Android com chave própria no Google Cloud Console (`GOOGLE_MAPS_API_KEY` em `app.config.js`). Integrações de terceiros devem ficar isoladas em um único módulo (ex.: `src/services/`), sem acoplar as telas ao provedor. Credenciais nunca vão para o Git.


## Arquitetura

- [App.js](App.js): carrega as fontes, envolve tudo em `SafeAreaProvider` e `AppProvider`. Gerencia navegação condicional por token e perfil (`paciente`, `medico`, `recepcao`):
  - Públicas: `LoginBiometrico`, `Login`.
  - Privadas comuns: `Inicio`, `Confirmada`, `Consultas`, `Perfil`, `SinaisVitais`, `ComoChegar`, `Notificacoes`.
  - Exclusivas de `paciente`: `Agendar`, `Confirmar`.
  - Exclusivas de `recepcao`: `Medicos`, `CadastroEdicaoMedico`, `SincronizarAgenda`.
- `src/screens/<Tela>/<Tela>.js`:
  - `Login/LoginBiometrico.js` → checa sensor, biometria cadastrada e `obterToken()`; se não houver token salvo redireciona para `Login`, caso contrário oferece desbloqueio biométrico mantendo sempre visível o link "Entrar com e-mail e senha".
  - `Login/Login.js` → autentica via API e salva token no SecureStore.
  - `Inicio`, `Agendar` e `Perfil` são as abas da barra inferior.
  - `Clinica/MapaClinica.js` (evolução de `ComoChegar.js`, Aula 12) → mapa nativo interativo (`react-native-maps`, carregado apenas fora da Web) na parte superior com marcadores, callout, `initialRegion` e `fitToCoordinates` com `edgePadding`. Painel inferior com endereço selecionável (`selectable`), telefone, horário, cálculo de distância e estimativa de tempo via GPS (`src/services/localizacao.js`), e delegação de rotas para o app nativo (`Linking.openURL`).
  - `Medico/CadastroEdicaoMedicoScreen.js` → cadastro e edição de médico usando `MedicoForm.js` com captura de foto de perfil via câmera.
  - Fluxo de agendamento: `Agendar` → `Confirmar` → `Confirmada` (recebe `route.params.id`).
  - `Consultas` (Minhas Consultas) é aberta pelo Início/Perfil; os cards levam a `Confirmada`. Para o perfil `recepcao`, exibe banner para `SincronizarAgenda`.
  - `Agenda/SincronizarAgenda.js` → tela restrita à recepção para sincronizar a agenda da clínica (`GET /agenda/consultas`) e detectar conflitos sem bloquear a UI usando `useTarefaPesada`, `processamento.js` e cache em `AsyncStorage`.
  - `Confirmada`: detalhes da consulta; para consultas `proxima`, exibe o card de **Sinais vitais** e botão para importar ou medir novamente.
  - `Consulta/SinaisVitais.js`: tela de leitura de frequência cardíaca via BLE (importa média para o prontuário via `post('/sinais-vitais')` ou permite digitação manual).
  - `Perfil` → permite tirar foto de perfil via câmera, bloquear a sessão (para testar desbloqueio biométrico) ou "Sair" (limpa a sessão do cofre e desloga).
- `src/components/`:
  - `Layout.js`: `Screen` (rolagem, safe area, `tab` para a barra inferior, `footer` para botão fixo), `TabBar`, `Botao` (variantes `primario`, `branco`, `perigo`), `MedicoAvatar` (com suporte a `fotoUri`), `iniciais`.
  - `MedicoForm.js`: formulário de cadastro/edição de médico usando `FotoPerfilCampo` para foto de perfil.
  - `FotoPerfilCampo.js`: componente reaproveitável para captura e exibição de foto de perfil com câmera (e helper `avisar`).
  - `Icons.js`: ícones SVG (`<Icon name=... />`, incluindo `heart`, `camera`, `mapPin`, `stethoscope`, `refresh`, `alertTriangle`) e `MiniMap`.
  - `ConsultaCard.js`: card de consulta (variantes `home` e `lista`).
- `src/context/AppContext.js`: estado global (`consultas`, `medicos`, `medicoSelecionado`, `usuario`, `token`, `agendar`, `remarcar`, `cancelar`, `salvarMedico`, `atualizarFotoUsuario`, `destrancarSessao`, `bloquearSessao`, `registrarSinaisVitais`, `login`, `logout`) e helpers de data.
- `src/regras.js`: regras de negócio em funções puras (validação de login e de médico, telefone E.164, segmentos de SMS, frequência cardíaca, `juntarDataHora`, `validarAgendamento`, `filtrarMedicos`). Teste em `src/regras.test.js`.
- `src/services/`:
  - `api.js`: `BASE_URL` (`EXPO_PUBLIC_API_URL` ou descoberta automática na porta 8080 com fallback `localhost`), `apiFetch` (com Bearer token, teto de 10 s e erro `ApiIndisponivel` para rede fora/lenta) e helpers `get`, `post`, `put` e `del` via `requisitarJson`.
  - `camera.js`: `tirarFoto()` e `CameraPermissaoNegada`; única porta para `expo-image-picker` (usada por `MedicoForm` e `FotoPerfilCampo`).
  - `processamento.js`: detecção de conflitos da agenda (`conflita`, `detectarConflitosIngenuo`, `detectarConflitosOrdenado`, `cederAVez`, `criarSinalDeCancelamento`, `processarEmFatias`, `detectarConflitos`).
  - `sessao.js`: persistência da sessão no `expo-secure-store` (`salvarSessao`, `recuperarSessao`, `obterToken`, `limparSessao`).
  - `localizacao.js`: permissão, leitura de GPS (`Accuracy.Balanced`), erro `PermissaoNegada` com `canAskAgain`, cálculo de distância de Haversine (`distanciaKm`), `formatarDistancia`, estimativa de tempo e constantes `COORDENADAS_CLINICA` / `REGIAO_INICIAL`.
  - `bluetooth.js`: interface isolada para BLE (`procurar`, `pararBusca`, `conectar`, `monitorarFrequencia`, `desconectar`). Controlado por `EXPO_PUBLIC_BLE_SIMULADO` (`false` por padrão para build).
  - `lembretes.js`: gerenciador de lembretes locais (Aula 8) com `configurarHandler`, `prepararCanal`, `garantirPermissao`, `agendarLembrete`, `cancelarLembrete`, mapa no AsyncStorage (`@clinichub:lembretes`) e navegação por toque (app aberto e fechado).
  - `push.js`: serviço de push notifications remotas (Aula 9) com `obterTokenPush`, `registrarDispositivo` (`POST /dispositivos`), `manterRegistroAtualizado`, erro customizado `PushIndisponivel` e tratamento gracioso para emulador/web.
- `src/hooks/`:
  - `useTarefaPesada.js`: executa tarefas cooperativas com estados `rodando`, `progresso`, `etapa`, `resultado`, `erro`, `cancelada`, proteção contra desmontagem e cancelamento automático no cleanup.
- `src/data/clinica.js`: constantes da unidade (`UNIDADE`), especialidades (`ESPECIALIDADES_LISTA`, `ESPECIALIDADES`, `rotuloEspecialidade`, `codigoEspecialidade`) e motivos de cancelamento (`MOTIVOS_CANCELAMENTO`).
- `eas.json` e `.env.example`: perfis do EAS Build e variáveis de ambiente (`EXPO_PUBLIC_API_URL`, `GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_BLE_SIMULADO`).
- `src/theme.js`: `colors`, `fonts` e sombra da barra.

## Modelo de dados (em memória)

Consulta: `{ id, medico, especialidade, data: Date, hora: 'HH:mm', unidade, status: 'proxima' | 'concluida' | 'cancelada', sinaisVitais?: { frequenciaMedia, quantidadeLeituras, origem, registradoEm } }`.
Médico: `{ id, nome, especialidade, crm, fotoUri? }`.

## Design

Origem: protótipo "ClinicHub — Telas do Paciente" (Figma em `../Docs/Link Figma.txt`). Paleta: bege `#f6f2ea`, verde `#1f4a42`, coral `#ff7f5f`, menta `#dcebe4`. Títulos em Fraunces, texto em DM Sans. Alvos de toque de pelo menos 44px.

## Pendências conhecidas

- Coordenadas da clínica exibidas em mapa nativo interativo (Aula 12, ADR 001). Chave de API própria do Google Maps configurada via `GOOGLE_MAPS_API_KEY` em `.env`.
- Foto de perfil guarda a URI local no dispositivo e envia para `PUT /perfil/foto`.
- "Dados pessoais" em Perfil mostra aviso.
- Notificações locais implementadas na Aula 8 com tela de auditoria e testes (`src/screens/Notificacoes/NotificacoesScreen.js`).
- Bluetooth usa hardware real por padrão (`EXPO_PUBLIC_BLE_SIMULADO=false`), exigindo development build; defina `EXPO_PUBLIC_BLE_SIMULADO=true` no `.env` para simular no Expo Go (guia em `../Docs/004-bluetooth-modo-real.md`).

## Ao adicionar telas

Crie `src/screens/<Nome>/<Nome>.js`, use `Screen` de `Layout.js` e os tokens de `theme.js`, registre a rota em `App.js` e atualize este arquivo. Ponha `testID` na raiz da tela (`<Screen testID="tela-nome">`), em campos, botões (`<Botao testID=...>`), mensagens de erro e indicadores de carregando; periférico novo entra atrás de um service em `src/services/` para o teste poder simular a falha.
