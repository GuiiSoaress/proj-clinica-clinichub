# ClinicHub — Squad ClinicHub

Aplicativo mobile de agendamento de consultas para uma clínica médica, desenvolvido na Unidade Curricular **Aplicações Mobile** (SENAI, 4º termo de Tecnologia em Análise e Desenvolvimento de Sistemas — Turma STADS, Prof. Dr. Maurício Falvo).

> **Manual de Uso (para pacientes, médicos e recepção):** [Docs/Manual_de_Uso.md](Docs/Manual_de_Uso.md)  
> **Matriz de Consolidação (Aula 13):** [Docs/A13_05_Matriz_Consolidacao_Recursos.md](Docs/A13_05_Matriz_Consolidacao_Recursos.md)

## Sumário

- [Como rodar](#como-rodar)
- [Arquitetura](#arquitetura)
- [Telas](#telas)
- [Serviços externos](#serviços-externos)
- [Testes](#testes)
- [Build de produção](#build-de-produção)
- [Limitações conhecidas](#limitações-conhecidas)
- [Equipe](#equipe)

---

## Como rodar

### Pré-requisitos

- **Node.js** 18+ (LTS) e **npm** (no Windows PowerShell, use `npm.cmd` e `npx.cmd` se a execução de scripts `.ps1` estiver bloqueada)
- **Docker Desktop** ativo (para subir o banco **MySQL 8.0**)
- **Java JDK 25** (para rodar o backend Spring Boot localmente; ou usar `docker compose --profile full` na pasta `back/`)
- **Expo Go** no celular (com `EXPO_PUBLIC_BLE_SIMULADO=true`), emulador Android/iOS ou **APK/Development Build** (para Bluetooth BLE real e Push)
- **Git**

### Servidores e portas do projeto

| Servidor | Pasta | Porta | O que faz |
|---|---|---|---|
| MySQL 8.0 (Docker) | `back/` | `3306` | Banco de dados relacional (tabelas e dados iniciais criados via Flyway `V1`–`V11`) |
| API Spring Boot 4 (Java 25) | `back/` | `8080` | Autenticação JWT, RBAC (`PACIENTE`, `MEDICO`, `RECEPCAO`), CRUDs, consultas, sinais vitais, push e ponte de SMS |
| Gateway de SMS (Node puro) | `front/` | `3002` | Simulador local (`npm run gateway`) ou integração real Twilio (`npm run gateway:twilio`), chamado exclusivamente pelo backend |
| Metro Bundler (Expo) | `front/` | `8081` | Servidor do aplicativo React Native / Expo durante o desenvolvimento |

### Passo a passo

1. **Clone o repositório e instale as dependências do app:**

```bash
git clone https://github.com/GuiiSoaress/proj-clinica-clinichub.git
cd proj-clinica-clinichub/front
npm install
```

2. **Suba o banco MySQL e a API Spring Boot (Terminal 1, na pasta `back/`):**

```powershell
cd back
copy .env.example .env
docker compose up -d mysql
# Aguarde o container ficar "healthy" (confira com: docker compose ps)
.\mvnw.cmd spring-boot:run
```

*(Alternativa sem Java instalado localmente: `docker compose --profile full up -d --build` sobe MySQL e API juntos em container.)*

3. **Suba o Gateway de SMS (Terminal 2, na pasta `front/`):**

```powershell
cd front
npm.cmd run gateway
```

*(Para envio real via Twilio Trial, copie `front/servidor/env.exemplo` para `front/servidor/.env`, preencha suas credenciais e rode `npm.cmd run gateway:twilio`.)*

4. **Configure o `.env` do app e inicie o Expo (Terminal 3, na pasta `front/`):**

```powershell
cd front
copy .env.example .env
npx.cmd expo start
```

Em `front/.env`, ajuste o endereço da API quando necessário:

```env
# Web e iOS Simulator: http://localhost:8080
# Emulador Android:    http://10.0.2.2:8080
# Celular físico:      http://<IP-DA-SUA-MAQUINA>:8080 (ex.: http://192.168.1.15:8080)
EXPO_PUBLIC_API_URL=http://localhost:8080
EXPO_PUBLIC_BLE_SIMULADO=true
```

> **Por que `localhost` não funciona em celular físico?**  
> Quando o app roda no celular, `localhost` (`127.0.0.1`) aponta para o **próprio aparelho**, não para o computador onde a API está rodando. Por isso, em dispositivo físico conectado ao mesmo Wi-Fi, é obrigatório informar o **IP local da máquina** na rede (ex.: `http://192.168.1.15:8080`) ou uma URL HTTPS pública/túnel, e liberar a porta `8080` no firewall. No emulador Android padrão, o host do computador responde em `10.0.2.2`.

### Credenciais de teste

Criadas automaticamente na primeira subida pelas migrations Flyway (`V7` e `V8`). Senha padrão de todas: **`123456`**.

| Perfil | E-mail | Senha | O que pode fazer |
|---|---|---|---|
| **Recepção (Admin)** | `admin@clinichub.com` | `123456` | Cadastrar/editar/excluir médicos, ver todos os atendimentos, sincronizar agenda, enviar SMS |
| **Médico** | `camila@clinichub.com` | `123456` | Ver própria agenda, registrar sinais vitais, concluir ou cancelar consultas, enviar SMS |
| **Paciente** | `paciente@clinichub.com` | `123456` | Agendar, remarcar e cancelar suas consultas, medir distância e sinais vitais *(novos pacientes também podem usar "Criar conta" no Login)* |

---

## Arquitetura

### Estrutura de pastas

```text
proj-clinica-clinichub/
  back/                     # API REST Spring Boot 4 (Java 25, JWT, Flyway, MySQL 8)
    src/main/java/.../
      controller/           # Endpoints REST (Auth, Consultas, Médicos, Pacientes, Agenda, Sinais, Dispositivos, SMS)
      service/              # Regras de negócio, validações de agendamento/cancelamento e SmsService
      model/                # Entidades JPA e DTOs (records com Bean Validation)
      repository/           # Repositórios Spring Data JPA
      infra/                # Segurança JWT/RBAC e TratadorDeErros
    src/main/resources/
      db/migration/         # Migrations Flyway V1 a V11
  Docs/                     # ADRs, Manual de Uso, Matriz de Consolidação, Plano de Testes e Relatório de Bugs
  front/                    # App mobile Expo / React Native (JS puro)
    app.config.js           # Configuração dinâmica de build, permissões e variáveis de ambiente
    eas.json                # Perfis de build na nuvem (development, preview, production)
    servidor/               # Scripts Node do gateway de SMS (simulado e Twilio) e utilitários de Push
    src/
      components/           # Componentes reutilizáveis (Layout, ConsultaCard, MedicoForm, FotoPerfilCampo, Icons)
      context/              # Estado global e sincronização com a API (AppContext)
      data/                 # Constantes de especialidades, unidade e motivos de cancelamento
      hooks/                # Hooks customizados (useTarefaPesada para processamento em fatias)
      screens/              # Telas divididas por domínio (Login, Inicio, Agendar, Confirmar, Confirmada, Consultas, Perfil, Medico, Clinica, Consulta, Notificacoes, Agenda)
      services/             # Camada isolada de HTTP, sessão segura, serviços externos e periféricos
      regras.js             # Regras puras de validação, máscaras (telefone/CEP/CPF), SMS e agendamento
```

### Camada de serviços (`front/src/services/`)

| Arquivo | Responsabilidade |
|---|---|
| `services/api.js` | Cliente HTTP centralizado da API da clínica; injeta `Authorization: Bearer <token>`, aplica timeout de 10 s (`ApiIndisponivel`) e padroniza erros HTTP |
| `services/sessao.js` | Persistência do token e usuário no cofre seguro (`expo-secure-store` no mobile; `sessionStorage` na Web para isolar abas) |
| `services/viacep.js` | Consulta pública de CEP na API ViaCEP (sem enviar o token da clínica) para preencher logradouro, bairro, cidade e UF |
| `services/camera.js` | Única interface com `expo-image-picker` para capturar foto de perfil com tratamento de permissão negada (`CameraPermissaoNegada`) |
| `services/localizacao.js` | Permissão e leitura de GPS (`expo-location`), distância de Haversine até a clínica e estimativa de tempo |
| `services/bluetooth.js` | Integração BLE (`react-native-ble-plx`) para leitura de frequência cardíaca com alternância via `EXPO_PUBLIC_BLE_SIMULADO` |
| `services/lembretes.js` | Agendamento e cancelamento de notificações locais (`expo-notifications`, 1 h antes) e navegação por toque |
| `services/push.js` | Obtenção de `ExpoPushToken`, envio para `POST /dispositivos` e degradação graciosa em emulador/web |
| `services/sms.js` | Dois caminhos explícitos: envio gratuito pelo aparelho (`expo-sms` + `isAvailableAsync`) e envio pelo servidor (`POST /consultas/{id}/sms`), além de contador de segmentos e modelos LGPD |
| `services/processamento.js` | Detecção cooperativa de conflitos de agenda em fatias ($O(n \log n)$ + `setTimeout(0)`) com suporte a cancelamento sem travar a UI |

**Por que os periféricos ficam atrás de serviços?**  
Isolar câmera, GPS, biometria, Bluetooth, notificações e SMS atrás de módulos em `src/services/` impede que as telas dependam diretamente de SDKs nativos. Na prática, isso permite rodar todos os testes de falha da Aula 14 em memória (trocando apenas o service por um mock no Jest) e garante que o app continue funcionando quando um recurso está indisponível (como Web, emulador ou permissão negada).

### Decisões arquiteturais

| # | Decisão | Registro |
|---|---|---|
| 001 | Serviço de mapas (`react-native-maps` + rota delegada ao app nativo) | [Docs/001-servico-de-mapas-ADR.docx](Docs/001-servico-de-mapas-ADR.docx) |
| 002 | Push notifications (Expo Push Service) | [Docs/002-push-notifications-ADR.docx](Docs/002-push-notifications-ADR.docx) |
| 003 | SMS via gateway no servidor + `expo-sms` no aparelho | [Docs/003-sms-ADR.docx](Docs/003-sms-ADR.docx) |
| 004 | Bluetooth Low Energy (modo real vs. simulado por `.env`) | [Docs/004-bluetooth-modo-real.md](Docs/004-bluetooth-modo-real.md) |

---

## Telas

| Tela | Arquivo | O que faz | Recursos usados |
|---|---|---|---|
| **Login** | `src/screens/Login/Login.js` | Autentica usuário na API, grava sessão e dá acesso ao cadastro | `api.js`, `sessao.js`, `regras.js` |
| **Login Biométrico** | `src/screens/Login/LoginBiometrico.js` | Destranca o token salvo no cofre usando digital/FaceID | `expo-local-authentication`, `sessao.js` |
| **Criar Conta** | `src/screens/Login/Cadastro.js` | Auto-cadastro completo de paciente com máscaras e busca de CEP | `api.js`, `viacep.js`, `regras.js` |
| **Primeiro Acesso** | `src/screens/Login/DefinirNovaSenha.js` | Troca obrigatória de senha provisória de médicos recém-cadastrados | `api.js` (`PUT /perfil/senha`) |
| **Início** | `src/screens/Inicio/Inicio.js` | Atalhos por perfil e próximas consultas com atualização ao focar | `AppContext`, `ConsultaCard` |
| **Agendar / Médicos** | `src/screens/Agendar/Agendar.js` | Busca/filtro de médicos (paciente) ou gestão da equipe (recepção) | `regras.js`, `api.js` |
| **Cadastro/Edição Médico** | `src/screens/Medico/CadastroEdicaoMedicoScreen.js` | Formulário completo de médico com foto, especialidade, senha provisória e ViaCEP | `camera.js`, `viacep.js`, `MedicoForm` |
| **Confirmar / Remarcar** | `src/screens/Confirmar/Confirmar.js` | Calendário e horários reais disponíveis do médico selecionado | `api.js`, `regras.js` |
| **Detalhes / Confirmada** | `src/screens/Confirmada/Confirmada.js` | Resumo, lembrete, sinais vitais, conclusão (médico), remarcação, cancelamento e SMS | `lembretes.js`, `api.js` |
| **Minhas Consultas / Agenda** | `src/screens/Consultas/Consultas.js` | Listagem por abas (*Próximas*, *Concluídas*, *Canceladas*) | `AppContext`, `lembretes.js` |
| **Sinais Vitais** | `src/screens/Consulta/SinaisVitais.js` | Leitura de frequência cardíaca via BLE ou digitação manual | `bluetooth.js`, `api.js` |
| **Avisar por SMS** | `src/screens/Consulta/EnviarSms.js` | Envio manual pelo aparelho ou gateway com contador de segmentos e aviso LGPD | `sms.js` (`expo-sms` + API) |
| **Como Chegar** | `src/screens/Clinica/MapaClinica.js` | Mapa interativo da unidade, distância/tempo via GPS e abertura de rota externa | `react-native-maps`, `localizacao.js` |
| **Perfil** | `src/screens/Perfil/Perfil.js` | Avatar via câmera, bloqueio biométrico, logout e atalhos administrativos | `camera.js`, `sessao.js` |
| **Dados Pessoais** | `src/screens/Perfil/DadosPessoais.js` | Exibição dos dados cadastrais completos conforme o perfil autenticado | `api.js` (`GET /perfil/dados`) |
| **Notificações** | `src/screens/Notificacoes/NotificacoesScreen.js` | Auditoria de permissões, lembretes locais e status do token push | `lembretes.js`, `push.js` |
| **Sincronizar Agenda** | `src/screens/Agenda/SincronizarAgenda.js` | Conferência de conflitos de horários da clínica sem travar a interface | `processamento.js`, `useTarefaPesada` |

---

## Serviços externos

| Serviço | Para que | Exige chave? | Cota / limites |
|---|---|---|---|
| **ViaCEP** | Preenchimento automático de endereço a partir do CEP no cadastro | Não | API pública gratuita (sujeita a disponibilidade de rede) |
| **Google Maps SDK for Android** | Renderização de tiles do mapa nativo em builds Android | Sim (`GOOGLE_MAPS_API_KEY`) | Exige projeto no Google Cloud com faturamento cadastrado *(opcional no Expo Go)* |
| **Expo Push Service** | Entrega de notificações push remotas (`POST https://exp.host/--/api/v2/push/send`) | Não (usa `projectId` EAS; Android próprio requer FCM) | Apenas aparelhos físicos; emulador não recebe |
| **Twilio SMS API** | Envio real de SMS a partir do gateway Node no servidor (`gateway-sms-twilio.js`) | Sim (`TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN`) | Conta Trial: 100 SMS / 30 dias, até 5 números verificados e somente templates prontos |

### Variáveis de ambiente

> **Nenhuma chave real é versionada no Git.** Copie os arquivos `.env.example` / `env.exemplo` para `.env` antes de rodar.

**App (`front/.env.example` → `front/.env`):**

| Variável | Para que serve | Onde obter |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | URL base do backend Spring Boot acessada pelo app | IP local da máquina na porta `8080` ou URL HTTPS do servidor/túnel |
| `GOOGLE_MAPS_API_KEY` | Chave do Maps SDK for Android injetada em `front/app.config.js` | Google Cloud Console *(não utilizada neste projeto sem conta paga — ver Limitações)* |
| `EXPO_PUBLIC_BLE_SIMULADO` | Define `true` para simular oxímetro BLE no Expo Go ou `false` para hardware real | Definido pela squad conforme o modo de execução |

**Backend (`back/.env.example` → `back/.env`) e Gateway (`front/servidor/env.exemplo` → `front/servidor/.env`):**

| Variável | Para que serve | Onde obter |
|---|---|---|
| `DB_NAME`, `DB_PORT`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Conexão do Spring Boot com o MySQL 8 | Configurado no `back/docker-compose.yml` |
| `JWT_SECRET` | Segredo de assinatura dos tokens JWT | Definido no ambiente do servidor |
| `CORS_ALLOWED_ORIGINS` | Origens liberadas no CORS do backend | Configurado conforme frontend/Web |
| `SMS_GATEWAY_URL` | URL do gateway Node que o Spring Boot chama (padrão `http://localhost:3002`) | Terminal onde roda `npm run gateway` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_NUMERO`, `TWILIO_MODELO_TRIAL` | Credenciais do Twilio usadas **exclusivamente no servidor** (`gateway-sms-twilio.js`) | Console do Twilio (`console.twilio.com`) |

---

## Testes

### Frontend (`front/`)

```powershell
cd front
npm.cmd test -- --watchAll=false   # 16 suítes, 155 testes (unidade, periféricos e integração)
npm.cmd run test:coverage          # relatório de cobertura
```

### Backend (`back/`)

```powershell
cd back
.\mvnw.cmd test -Dtest="ClinichubControllersTest,ConsultaServiceTest,SecurityAndJwtTest,SmsControllerTest"   # 40 testes unitários/MVC
```

*(Com o MySQL ativo no Docker, `.\mvnw.cmd test` executa também `SecurityIntegrationTest`.)*

**O que a suíte cobre:**  
- **Unidade (`regras.test.js`, `processamento.test.js`, `sms.test.js`):** validações de login, cadastro de médico e paciente, CPF, máscaras de telefone/CEP, contagem de segmentos SMS e algoritmo de conflitos.
- **Cenários de falha dos periféricos (`*.test.js`):** câmera negada/cancelada, GPS negado, biometria ausente/cancelada, Bluetooth sem aparelho, notificação sem permissão, `expo-sms` indisponível e API lenta/fora do ar.
- **Integração (`App.test.js` e controllers/services no `back/`):** login, troca obrigatória de senha do médico, agendamento, remarcação, conclusão pelo médico, cancelamento, envio de SMS, dados pessoais e RBAC por perfil.

**O que a suíte NÃO cobre, e por quê:**  
- **Testes E2E automatizados em dispositivo real (Maestro/Detox):** priorizamos testes de integração em memória (`App.test.js` com Testing Library) e testes reais manuais no aparelho (registrados na Matriz da Aula 13), pois a execução E2E em emulador não havia sido montada até o prazo da Aula 14.
- **Entrega real na operadora (Twilio) e hardware BLE físico:** nos testes automatizados, gateway e periféricos nativos são substituídos por mocks para manter a execução determinística sem custo nem hardware acoplado.

Plano de testes e relatório de bugs completos: [Docs/A14_05_Plano_de_Testes.docx](Docs/A14_05_Plano_de_Testes.docx) e [Docs/A14_06_Relatorio_de_Bugs.docx](Docs/A14_06_Relatorio_de_Bugs.docx).

---

## Build de produção

Configuração em [front/app.config.js](front/app.config.js) e [front/eas.json](front/eas.json) (`version: "1.0.0"`, `versionCode: 1`, `package: "com.clinichub.app"`):

```powershell
npm.cmd install -g eas-cli
eas login
cd front
eas build --platform android --profile preview      # APK instalável para testes/apresentação
eas build --platform android --profile production   # AAB para Google Play (autoIncrement ativo)
```

- **Perfis disponíveis em `eas.json`:**
  - `development`: gera APK com `developmentClient: true` para testar bibliotecas nativas fora do Expo Go (BLE real e Push).
  - `preview`: gera APK interno instalável diretamente no Android (perfil usado para homologação e apresentação da Aula 16).
  - `production`: gera `.aab` assinado para publicação na Play Store com `autoIncrement: true` no `versionCode`.
- **Pendências / decisões de build documentadas:**
  - `GOOGLE_MAPS_API_KEY` não está configurada como EAS Secret porque a criação de chave no Google Cloud exige faturamento pago (cartão). O build gera normalmente sem ela, e o impacto está documentado abaixo.
  - Para testar no APK instalado, o secret/variável `EXPO_PUBLIC_API_URL` deve apontar para uma URL acessível pelo celular (não `localhost`).

---

## Limitações conhecidas

| Limitação | Impacto | Contorno |
|---|---|---|
| **Sem chave paga do Google Maps (`GOOGLE_MAPS_API_KEY`) no APK** | No build APK/AAB instalado, os tiles visuais do `MapView` aparecem cinzas/em branco (no Expo Go funciona normalmente com a chave embutida) | O painel inferior acessível em texto (endereço, telefone, horário), o cálculo de distância via GPS e o botão "Como chegar" (deep link para Google Maps / Waze / Apple Maps) continuam 100% funcionais |
| **Bluetooth BLE real exige Development Build** | No Expo Go e na Web, o módulo nativo `react-native-ble-plx` não existe | Definir `EXPO_PUBLIC_BLE_SIMULADO=true` no `.env` para simular leituras, ou usar a digitação manual na tela de Sinais Vitais |
| **Push remoto no Android em APK próprio** | Requer `google-services.json` (Firebase/FCM) e aparelho físico; emulador e Expo Go Android têm restrições | O app degrada graciosamente sem quebrar; o lembrete local (1 h antes) funciona normalmente e avisos críticos de cancelamento/remarcação disparam por SMS |
| **Sincronização periódica em segundo plano (Aula 11) fora do escopo** | Sem internet ao abrir o app, não há cache offline de consultas | Decisão registrada na Matriz da Aula 13: o app recarrega dados ao focar telas, voltar do background (`AppState`) e via pull-to-refresh |
| **Conta Trial do Twilio (SMS)** | Só envia mensagens para até 5 celulares verificados e com texto de template pronto (`TWILIO_MODELO_TRIAL`) | Para testar livremente sem custo e com textos dinâmicos, use o gateway simulado (`npm run gateway`) na mesma porta `3002` |
| **Expo SMS (`expo-sms`) indisponível em emulador/Web** | O botão "Enviar do meu celular" fica desabilitado sem chip telefônico e o Android retorna `unknown` | A recepção pode sempre usar o caminho pelo servidor da clínica |

---

## Equipe

| Integrante | Frentes principais |
|---|---|
| **Guilherme Soares da Silva** | Backend Spring Boot + MySQL/Docker, autenticação/RBAC, integração real front/back, câmera, biometria, GPS, BLE, notificações, multithreading, SMS e testes |
| **João Vitor Colleto de Souza** | Mapa nativo da clínica (`MapaClinica`, Aula 12), protótipo/fluxos e ADR de SMS |
| **Guilherme dos Anjos Silva** | Documentação/ADRs (Push Notifications) e apoio nas validações da squad |
