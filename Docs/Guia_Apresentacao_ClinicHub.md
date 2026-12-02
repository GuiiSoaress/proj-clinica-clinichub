# Guia Completo da Apresentação — ClinicHub (Squad ClinicHub)

> **Escopo oficial:** Fechamento das **Aulas 01 a 14** · **Duração máxima: 10 minutos** + **Arguição individual e em grupo** após o tempo.  
> **Integrantes da squad:** Guilherme Soares da Silva · João Vitor Colleto de Souza · Guilherme dos Anjos Silva.  
> **Objetivo deste documento:** Servir como roteiro único da apresentação, matriz de contribuições pronta para projetar, material de estudo para os 3 integrantes e checklist de execução/Plano B.

---

## 1. Regras de Ouro e Como a Banca Avalia

A apresentação **não é um resumo do semestre**: é uma **prestação de contas com evidências**. Três provas precisam aparecer juntas:
1. **O app rodando ao vivo** prova que o fluxo funciona (preferencialmente em **aparelho físico Android espelhado no projetor**, com servidor/IP acessível — **nunca `localhost` no celular**).
2. **O histórico do Git + Matriz de Contribuições** prova **quem fez o quê**.
3. **A explicação oral de cada integrante** prova que o time entende o código e as decisões — inclusive o que ficou pendente ou simulado e por quê.

### O que custa pontos (NÃO cometer no dia)
| Erro | Por que zera ou perde pontos | Como o ClinicHub evita |
|---|---|---|
| Começar instalando dependências ou subindo servidores | Consome os 10 minutos antes da demo começar | Deixar Docker/MySQL, API (`:8080`), Gateway SMS (`:3002`) e app abertos **antes** de chamar a squad |
| `EXPO_PUBLIC_API_URL` apontando para `localhost` no celular | Gera `"Network request failed"` ao vivo (erro clássico) | Usar o **IP local da máquina** (`http://<IP>:8080`) ou APK buildado com esse IP na rede/hotspot |
| Só 1 integrante apresentar tudo | Impede avaliar a participação individual e reprova no critério de participação | Todos os 3 integrantes falam e operam o app/código |
| Mostrar só o "caminho feliz" | Falha bem tratada (permissão negada, API fora/lenta) é critério obrigatório | Passo 7 da demo provoca uma falha de propósito e mostra a UI segura |
| Exibir dados reais, tokens JWT ou senhas reais na tela | Viola a ética e LGPD trabalhadas desde a Aula 04 | Usar **apenas** as contas fictícias de teste (`admin@clinichub.com`, `camila@clinichub.com`, `paciente@clinichub.com` / `123456`) |
| Esconder limitações ou fingir que algo funciona | O docente descobre na arguição e derruba a nota de *Decisões e limitações* | Declarar abertamente: BLE simulado (ou dev build), Push indisponível sem dev build/FCM, Maps sem chave paga no APK e corte da Aula 11 |
| Matriz de Contribuições incompatível com o Git | Destrói a credibilidade da equipe | A Matriz abaixo foi conferida diretamente com `git shortlog` e PRs do repositório |

---

## 2. Matriz de Contribuições (Pronta para Projetar e Entregar)

> **Atenção importante para a squad (Regra do Guia):** O histórico do Git mostra a maior parte dos commits concentrada no usuário de **Guilherme Soares da Silva** (56 commits considerando `GUILHERME SOARES DA SILVA` [44], `Guilherme` [9] e `Guilherme Soares` [3]), porque muitas integrações, refatorações e o backend foram codados/committados na máquina dele. Para evitar contradição com `git shortlog`, **não inventem commits inexistentes** na Matriz: listem exatamente o que consta no Git e nos `Docs/` (ADRs) e garantam que **cada integrante saiba explicar em voz alta** cada linha que está sob seu nome.

| Integrante | Aulas / Recursos sob sua responsabilidade | Telas, services e arquivos principais | Evidências concretas (Git, PRs, Docs) | O que demonstra nos 10 minutos |
|---|---|---|---|---|
| **João Vitor Colleto de Souza** | **Aulas 03, 12 e 13** — Cadastro/edição de registros, Mapa da Clínica e especificação/regras de SMS | `MapaClinica.js`, `Agendar.js`, `CadastroEdicaoMedicoScreen.js`, `ComoChegar.test.js`, `sms.js`, `EnviarSms.js` | `2` commits diretos (`72594fa` cadastro/edição, `9ac163a` mapa da clínica); branch `feature/mapa-clinica` (**PR #15**); **ADR 001** (`001-servico-de-mapas-ADR.docx`) e **ADR 003** (`003-sms-ADR.docx`) | **Abertura (0:00–1:00)** ou demo de **Cadastro/Edição de Médico + Mapa (`Como Chegar`) + distância/texto acessível + envio de SMS** |
| **Guilherme dos Anjos Silva** | **Aulas 03, 08 e 09** — Listagem inicial de médicos, notificações locais/Push, validação da jornada do paciente e qualidade | `Agendar.js` (listagem inicial), `NotificacoesScreen.js`, `push.js`, `lembretes.js`, `A13_05_Matriz_Consolidacao_Recursos.md` | `1` commit direto (`a03c052` listagem de médico); **ADR 002** (`002-push-notifications-ADR.docx`); validação funcional dos fluxos da squad | **Fluxo do Paciente (Login/Biometria → Agendar → Confirmada + Lembrete Local → Cancelamento)** + **Fechamento (9:00–10:00)** |
| **Guilherme Soares da Silva** | **Aulas 01–02, 04–07, 10 e 14** — Git/repositório, Backend Spring Boot + MySQL, Auth/JWT/RBAC, ViaCEP, Câmera, Biometria, GPS, BLE, Multithreading e Suíte de Testes | `back/` inteiro, `api.js`, `sessao.js`, `viacep.js`, `camera.js`, `localizacao.js`, `bluetooth.js`, `processamento.js`, `useTarefaPesada.js`, `App.test.js` + `*.test.js` | `56` commits (soma das 3 identidades Git locais); merges dos **PRs #7 a #16**; **ADR 004** (`004-bluetooth-modo-real.md`); **Plano de Testes (`A14_05`)** e **Relatório de Bugs (`A14_06`)** | **Foto/BLE (ou Sinais Vitais) + Falha provocada de propósito** + **Camada de `services/`** + **`npm test` verde, teste de falha de periférico e Git log** |

---

## 3. Roteiro Cronometrado dos 10 Minutos

> **Divisão sugerida dos papéis** (confiram antes se **João** abre e **Guilherme dos Anjos** fecha — a regra pede que quem faz o Fechamento seja diferente de quem fez a Abertura):

### Bloco 1 · `0:00 – 1:00` — Abertura (João Vitor Colleto)
**O que projetar:** Matriz de Contribuições (tabela da Seção 2 acima) e tela inicial do ClinicHub no celular espelhado.  
**Roteiro de fala (~50 s):**
- *"Somos a squad ClinicHub. O ClinicHub resolve o agendamento e acompanhamento de consultas de uma clínica com três perfis reais: Paciente, Médico e Recepção, integrando agenda, lembretes offline, sinais vitais, mapa e SMS."*
- *"Aqui está nossa Matriz de Contribuições, com as responsabilidades de cada integrante e as evidências no GitHub. Eu sou o João Vitor e cuidei do mapa da clínica e das especificações de SMS; o Guilherme dos Anjos atua com o fluxo do paciente e notificações/push; e o Guilherme Soares responde pelo backend, autenticação, periféricos e suíte de testes."*

---

### Bloco 2 · `1:00 – 5:30` — Demonstração ao Vivo (Os 3 integrantes — 4m30s)

> **Regra prática:** Deixem o app já aberto na tela de **Login** e os servidores rodando antes do cronômetro iniciar.

#### Parte A · `1:00 – 2:30` — Fluxo do Paciente, Autenticação e Lembrete Local (**Guilherme dos Anjos**)
1. **Login + Cofre (`Aulas 04 e 06`):** Entrar como paciente (`paciente@clinichub.com` / `123456`). Citar que o JWT emitido pelo Spring Boot é salvo no `expo-secure-store` (não em AsyncStorage comum) e pode ser destrancado depois via **Login Biométrico** (`LoginBiometrico.js`) com saída obrigatória para senha.
2. **Agendar consulta (`Aula 03 e 08`):** Abrir **Agendar**, selecionar um médico vindo da API real (`GET /medicos`), escolher uma data/horário real (`GET /medicos/{id}/horarios-disponiveis`) e confirmar.
3. **Lembrete local criado (`Aula 08`):** Na tela **Confirmada**, apontar o card do lembrete agendado localmente para 1 hora antes da consulta (que funciona mesmo em modo avião) — ou abrir brevemente **Notificações** para mostrar o lembrete listado e o status do Push tratado sem quebrar.

#### Parte B · `2:30 – 4:00` — Gestão de Médico, Mapa, Distância e SMS (**João Vitor Colleto**)
4. **Cadastro/Edição + ViaCEP (`Aulas 03 e 05`) *(rápido, ~35 s)*:** Entrar (ou trocar em outra sessão/aba Web ou relogar) como **Recepção** (`admin@clinichub.com` / `123456`), abrir a lista de médicos, editar um registro (ex.: especialidade/telefone) ou mostrar o preenchimento automático de CEP pelo `viacep.js` no cadastro.
5. **Mapa da clínica + GPS (`Aulas 06 e 12`) *(~30 s)*:** Abrir **Como Chegar** (`MapaClinica.js`). Mostrar o mapa (ou se estiver no APK sem chave paga do Google Maps, apontar honestamente os tiles em branco e mostrar o **painel acessível em texto**, a **distância/tempo até a clínica** via GPS e o botão que abre o app nativo de rotas).
6. **Cancelamento + Lembrete removido + SMS (`Aulas 08 e 13`) *(~30 s)*:** Cancelar uma consulta como Recepção/Médico (mostrando que o backend dispara o SMS automático via gateway `:3002` — ou abrir **Avisar por SMS** `EnviarSms.js` mostrando os 2 caminhos separados: *"Enviar do meu celular"* via `expo-sms` e *"Enviar pela clínica"* via API/gateway). Mostrar que, ao cancelar no app do paciente, o lembrete local é cancelado.

#### Parte C · `4:00 – 5:30` — Periférico + Falha Provocada de Propósito (**Guilherme Soares**)
7. **Recurso do aparelho (`Aulas 06 e 07`) *(~40 s)*:** Mostrar **Foto de perfil** pela câmera (`Perfil.js` → `camera.js`) **ou** **Sinais Vitais** (`SinaisVitais.js` → `bluetooth.js`), explicando claramente se o BLE está em **modo simulado** (`EXPO_PUBLIC_BLE_SIMULADO=true` no Expo Go) ou **modo real** (Development Build com `react-native-ble-plx`) e destacando que a **digitação manual** sempre existe como alternativa.
8. **Falha provocada ao vivo (`Passo 7`) *(~50 s)*:** Escolher **uma** falha garantida e rápida:
   - *Opção recomendada 1 (mais rápida no aparelho):* **Negar permissão de localização** (ou abrir `Como Chegar` com permissão negada) → mostrar que o app **não trava**, **não exibe tela em branco/stack trace** e mantém o endereço legível + botão para configurações do aparelho (`Linking.openSettings()`).
   - *Opção recomendada 2:* **Derrubar o backend (`Ctrl+C` no Spring Boot) ou desligar o Wi-Fi** e tentar atualizar/logar → mostrar a mensagem amigável de `ApiIndisponivel` após o timeout de 10 s (`"Não foi possível conectar ao servidor da clínica..."` / tempo esgotado), sem travar o botão em *"Carregando..."*. *(Se derrubar a API, religuem logo após mostrar ou façam a permissão negada para não atrasar!)*

---

### Bloco 3 · `5:30 – 7:30` — Arquitetura e Decisões (**Guilherme Soares** + apoio de **João Vitor**, ~2 min)
**O que mostrar no editor (fonte aumentada!):**
1. **Camada `front/src/services/`:** Abrir a pasta `front/src/services/` e explicar em 30 s:
   - Nenhuma tela (`screens/`) importa `expo-location`, `expo-image-picker`, `expo-secure-store`, `expo-notifications`, `react-native-ble-plx` ou chama `fetch` direto com token.
   - `api.js` é o único cliente da API da clínica (injeta JWT, trata `401`, aplica `TEMPO_LIMITE_MS = 10000` e lança `ApiIndisponivel`).
   - `viacep.js` fica separado do `api.js` para **nunca vazar o token JWT da clínica** para um serviço público externo (`viacep.com.br`).
2. **Uma decisão arquitetural (`Docs/`) — João ou Guilherme S.:** Abrir `Docs/001-servico-de-mapas-ADR.docx` (ou `Docs/003-sms-ADR.docx` / `Docs/004-bluetooth-modo-real.md`) e resumir em 30 s:
   - Ex.: *ADR 003 (SMS)* — por que a credencial do Twilio fica **só no servidor (`gateway-sms-twilio.js`)** e não no app (app pode ser descompilado; quem tem a chave tem a conta) e por que existem 2 caminhos explícitos (`expo-sms` grátis sem confirmação vs gateway `202 enfileirada`).

---

### Bloco 4 · `7:30 – 9:00` — Qualidade e Versionamento (**Guilherme Soares**, ~1m30s)
**O que mostrar no terminal e GitHub (fonte grande!):**
1. **Testes automatizados verdes:** Rodar (ou deixar o resultado recém-rodado visível e reexecutar rápido):
   - Front: `npm.cmd test -- --watchAll=false` → **16 suítes, 155 testes passando**.
   - Back (se pedirem): `.\mvnw.cmd test -Dtest="ClinichubControllersTest,ConsultaServiceTest,SecurityAndJwtTest,SmsControllerTest"` → **40 testes passando**.
2. **Um teste de cenário de falha de periférico:** Abrir rapidamente `front/src/services/localizacao.test.js` ou `front/src/services/camera.test.js` ou `front/src/services/bluetooth.test.js` (mostrar o mock de permissão negada / aparelho desconectado sem hardware real). Citar o `Docs/A14_06_Relatorio_de_Bugs.docx` com bugs reais achados e corrigidos pela suíte (ex.: API lenta deixando tela presa e botão de BLE nascendo desabilitado).
3. **Evidência do Git:** Rodar `git shortlog -sn --no-merges` e mostrar no GitHub a aba **Pull requests (Closed)** com os PRs revisados (#7 a #16).

---

### Bloco 5 · `9:00 – 10:00` — Fechamento (**Guilherme dos Anjos** — diferente da abertura, ~1 min)
**Os 3 pontos obrigatórios do fechamento:**
1. **Recurso mais frágil do app:** Comunicação em rede local + periféricos que dependem de build nativo (`BLE` real e `Push` remoto no Android). Em rede local sem nuvem, mudança de IP ou firewall derruba a comunicação; e no Expo Go o BLE só roda simulado.
2. **O que ficou pendente e por quê (honestidade):**
   - **Aula 11 (Sincronização periódica em segundo plano / TaskManager):** cortada conscientemente na Matriz da Aula 13; substituída por recarregamento ao focar telas (`focus`), `AppState` e pull-to-refresh para não introduzir risco nativo na reta final.
   - **Google Maps SDK no APK próprio:** a criação da `GOOGLE_MAPS_API_KEY` no Google Cloud exige faturamento/cartão pago, então o APK fica sem tiles visuais, mantendo endereço em texto, GPS e rota externa 100% operacionais.
   - **Push remoto em APK e Twilio Trial:** Push remoto no Android próprio exige Firebase (`google-services.json`); Twilio Trial só dispara para números verificados com template pronto.
3. **O que o time faria diferente:** Configuraria o Git local de todos os integrantes desde o commit zero e usaria `Co-authored-by` nas sessões em par para distribuir o histórico visual de commits proporcionalmente, além de subir API/banco em nuvem mais cedo para não depender de IP local no dia da entrega.

---

## 4. Evidências Esperadas por Aula (Aulas 01 a 14)

Use esta tabela na preparação: **qualquer item abaixo pode ser pedido pelo professor na arguição**.

| Aulas | O que o guia exige | Onde está no ClinicHub (prova exata) | Estado real |
|---|---|---|---|
| **01–02** | Repositório com README, `main` protegida, branch por módulo, commits descritivos e PRs revisados | Repo `GuiiSoaress/proj-clinica-clinichub`; PRs fechados `#7` a `#16`; commits semânticos (`feat:`, `fix:`, `test:`, `docs:`); `README.md` na raiz | **F** |
| **03** | CRUD de médicos e pacientes pela API, estados de carregando/erro e lista recarregada do servidor | `Agendar.js`, `CadastroEdicaoMedicoScreen.js`, `Cadastro.js`, `Consultas.js`, `AppContext.js` + endpoints REST em `back/` (`MedicoController`, `PacienteController`, `ConsultaController`) | **F** |
| **04** | Login com token no `expo-secure-store`, `api.js` único cliente HTTP, `401` tratado e logout que apaga sessão | `front/src/services/sessao.js` (`SecureStore` no mobile, `sessionStorage` na Web), `front/src/services/api.js` (Bearer JWT, limpa sessão/trata 401), `Perfil.js` (logout) | **F** |
| **05** | Serviço externo separado do `api.js`, integração real (ViaCEP) e registro de decisão em `Docs/` | `front/src/services/viacep.js` (timeout 6 s, sem enviar JWT da clínica), usado em `Cadastro.js` e `CadastroEdicaoMedicoScreen.js`; ADRs em `Docs/001..004` | **F** |
| **06** | Foto de perfil, login biométrico com saída por senha e distância até a clínica com permissão negada tratada | `camera.js` (`CameraPermissaoNegada`), `LoginBiometrico.js` (saída para `Login` com senha), `localizacao.js` (`PermissaoNegada` + `Linking.openSettings()` + Haversine) | **F** |
| **07** | Sinais vitais via BLE atrás de `service` com modo real e simulado; digitação manual sempre disponível | `front/src/services/bluetooth.js` (`EXPO_PUBLIC_BLE_SIMULADO === 'true'`), `SinaisVitais.js` (sempre permite digitação manual), `Docs/004-bluetooth-modo-real.md` | **P** (real exige Dev Build; simulado no Expo Go) |
| **08–09** | Lembrete local que acompanha a consulta (criar, remarcar, cancelar) e Push registrado na API (ou indisponível tratado) | `lembretes.js` (`agendarLembrete`, `cancelarLembrete` 1 h antes), `push.js` (`PushIndisponivel`: emulador/permissão/sem projectId), `POST /dispositivos` no backend | **F** (local) / **P** (push em APK exige FCM) |
| **10–11** | Verificação de conflitos sem travar UI (progresso e cancelar), medições e sincronização | `processamento.js` (`ordenar + varredura O(n log n)` em fatias de 500 com `setTimeout(0)` + `sinal.cancelar()`), `useTarefaPesada.js`, `SincronizarAgenda.js` *(Aula 11 Background Fetch cortada na Matriz)* | **F** (A10) / **N** (A11 — corte justificado) |
| **12–13** | Mapa acessível (informação também em texto), SMS pelos dois caminhos e matriz preenchida | `MapaClinica.js` (painel texto + deep link nativo), `sms.js` (`pedirEnvioPeloAparelho` + `pedirEnvioPeloServidor`), `EnviarSms.js`, `SmsService.java`, `Docs/A13_05_Matriz_Consolidacao_Recursos.md` | **F** (Expo Go / Twilio Trial) / **P** (tiles APK sem chave paga) |
| **14** | `npm test` verde, cenários de falha dos periféricos testados e relatório de bugs | `front/`: **16 suítes / 155 testes** (`*.test.js`); `back/`: **40 testes**; `Docs/A14_05_Plano_de_Testes.docx` e `Docs/A14_06_Relatorio_de_Bugs.docx` | **F** |

---

## 5. Cola Técnica de Estudo (Para os 3 Integrantes Dominarem o App)

Leia esta seção antes da apresentação. **Qualquer integrante pode responder sobre qualquer bloco na arguição** se entender estes 7 conceitos:

### 5.1 Por que existe a pasta `front/src/services/`?
- As telas (`screens/`) só cuidam de **exibição e interação**. Elas nunca chamam `fetch` com token manualmente nem importam bibliotecas nativas direto (`expo-location`, `expo-image-picker`, `react-native-ble-plx`, `expo-sms`).
- **Benefícios práticos:**
  1. Se trocar a biblioteca nativa ou o fornecedor (ex.: BLE simulado ↔ BLE real, gateway simulado ↔ Twilio), só muda o arquivo em `services/` — **zero mudança nas telas**.
  2. Nos testes Jest (Aula 14), basta mockar o service para simular câmera negada, GPS negado ou API fora do ar em milissegundos, sem precisar de aparelho físico.

### 5.2 Segurança, JWT e `api.js` vs `viacep.js`
- **`api.js`:** Único cliente da API da clínica. Lê `EXPO_PUBLIC_API_URL` (ou descobre o host do Expo em dev), injeta `Authorization: Bearer <token>`, aplica timeout de **10 segundos** (`TEMPO_LIMITE_MS = 10000`) com `AbortController` e transforma queda/lentidão em `ApiIndisponivel` com mensagem humana.
- **`sessao.js`:** No celular guarda o token JWT no **`expo-secure-store`** (criptografado pelo Keystore/Keychain do sistema, diferente de `AsyncStorage`, que grava texto puro). Na Web usa `sessionStorage` para isolar abas.
- **`viacep.js`:** É separado de `api.js` propositalmente! Motivo de segurança: **`api.js` envia o header `Authorization: Bearer <token>`**. Se chamássemos o ViaCEP pelo `api.js`, vazaríamos o token de autenticação dos nossos usuários para um servidor público de terceiros.
- **RBAC (3 perfis reais no backend Spring Boot):**
  - `PACIENTE`: auto-cadastro via `POST /cadastro`, agenda/remarca/cancela suas consultas, mede sinais vitais, vê distância.
  - `MEDICO`: no primeiro acesso com senha provisória é obrigado a trocar a senha (`DefinirNovaSenha.js` → `PUT /perfil/senha`), vê própria agenda, registra sinais vitais e **conclui** consulta (`PUT /consultas/{id}/concluir`).
  - `RECEPCAO`: cadastra/edita/inativa médicos (bloqueando exclusão se o médico tiver consultas em aberto), enxerga toda a clínica, sincroniza conflitos da agenda e envia SMS.

### 5.3 Periféricos com Falha Tratada (Aula 06 e 07)
- **Câmera (`camera.js`):** Lança `CameraPermissaoNegada` se negada; retorna `null` se o usuário apenas fechou a câmera (não mostra erro quando o usuário só desistiu).
- **Biometria (`LoginBiometrico.js`):** Só aparece se já existe token salvo no `SecureStore`; se não existe token, vai direto para `Login`. Sempre tem botão para sair para o login por senha.
- **GPS (`localizacao.js`):** Se negado, guarda `canAskAgain`. Se `false`, a tela mostra atalho para `Linking.openSettings()` e **nunca** trava o resto da tela nem do agendamento. Distância usa fórmula de **Haversine** em km.
- **Bluetooth BLE (`bluetooth.js`):** Alternado por uma única flag (`EXPO_PUBLIC_BLE_SIMULADO === 'true'`). No Expo Go o módulo nativo `react-native-ble-plx` não existe, então o modo simulado emite leituras realistas e permite até testar falhas (`FALHAS_SIMULADAS`). E na tela `SinaisVitais.js`, a digitação manual está **sempre disponível**.

### 5.4 Notificações: Os 3 Canais de Aviso (Aulas 08, 09 e 13)
| Canal | Quando dispara | Por quê |
|---|---|---|
| **Local (`lembretes.js`)** | Lembrete 1 h antes da consulta agendada/remarcada; cancelado se a consulta for cancelada | Roda **100% offline** no aparelho, custo zero e funciona no Expo Go. |
| **Push (`push.js` + `POST /dispositivos`)** | Cancelamento/remarcação quando o dispositivo tem `ExpoPushToken` registrado | Avisa em tempo real mesmo com app fechado; degrada graciosamente (`PushIndisponivel`) em emulador/web. |
| **SMS (`sms.js` + `SmsService.java`)** | **Automático no backend** quando médico/recepção cancela ou remarca; **manual** na tela `EnviarSms.js` | Único canal que alcança paciente **sem app instalado ou sem internet**. |

- **Por que existem 2 caminhos de SMS?**
  1. *Pelo aparelho (`expo-sms`)*: grátis, sai do chip do atendente e abre o app nativo de SMS — mas **no Android quase sempre retorna `'unknown'`**, porque o SO não conta se o usuário clicou em "Enviar" ou descartou. Por isso o app **nunca** mente dizendo *"Enviado"* quando volta `'unknown'`.
  2. *Pelo servidor (`POST /consultas/{id}/sms` → Spring Boot → Gateway `:3002`)*: devolve HTTP `202 Accepted` com status `'enfileirada'` (gateway real nunca entrega síncrono na hora).
- **Por que o Twilio fica só no servidor (`front/servidor/gateway-sms-twilio.js`)?** Porque um app mobile instalado no celular pode ser descompilado; qualquer `TWILIO_AUTH_TOKEN` dentro do app vazaria e alguém usaria os créditos da clínica.
- **LGPD + Limite de caracteres no SMS:** Os `MODELOS` em `sms.js` e `SmsService.java` são **sem acento** e **sem especialidade/nome do médico**. Motivo 1: acento muda a codificação de **GSM-7 (160 caracteres)** para **UCS-2 (70 caracteres)**, podendo dobrar o custo por segmento. Motivo 2: SMS aparece na tela bloqueada; citar *"cardiologia"* ou diagnóstico viola a privacidade do paciente (LGPD).

### 5.5 Processamento sem Travar a UI (Aula 10)
- Em `processamento.js`, a checagem ingênua de conflitos comparava todo mundo com todo mundo em $O(n^2)$ na thread JS, travando animações e botões em agendas grandes.
- A solução ordena por médico + horário ($O(n \log n)$) e processa em **fatias** (`TAMANHO_FATIA_PADRAO = 500`), cedendo controle ao event loop com `setTimeout(..., 0)` entre fatias para atualizar a barra de progresso e permitir que o botão **Cancelar** (`sinal.cancelar()` no `useTarefaPesada.js`) interrompa a tarefa sem erro quando o usuário fecha a tela.

### 5.6 Mapa Acessível (Aula 12 / ADR 001)
- `MapaClinica.js` renderiza o `MapView`, calcula distância/tempo via `localizacao.js`, sempre mantém um **painel em texto** (endereço completo, horário e telefone — acessível para leitores de tela e útil se o mapa falhar) e delega o trajeto GPS curva a curva ao app nativo instalado (`Google Maps` / `Waze` / `Apple Maps`) via deep link, evitando custo de Directions API.

---

## 6. Banco de Perguntas da Arguição (Com Respostas Curtas)

1. **Por que `localhost` falha no celular físico?**  
   Porque no celular, `localhost` (`127.0.0.1`) é o próprio telefone, não o notebook. Precisamos do IP local da máquina na mesma rede Wi-Fi (ou URL HTTPS pública) e da porta `8080` liberada no firewall.
2. **Por que vocês guardam o token no `SecureStore` e não no `AsyncStorage`?**  
   `AsyncStorage` grava em texto simples sem criptografia do hardware; `expo-secure-store` usa o Keystore (Android) / Keychain (iOS).
3. **O que acontece se a API cair ou ficar lenta no meio de uma tela?**  
   `api.js` aborta em 10 s (`AbortController`) e lança `ApiIndisponivel`. A tela destrava os botões no `finally` e exibe mensagem humana amigável, sem tela branca nem stack trace.
4. **Por que `viacep.js` não usa `api.js`?**  
   Para não enviar o header `Authorization: Bearer <token>` da nossa clínica para um servidor externo de CEP e para aplicar mensagens/timeout próprios de preenchimento opcional de endereço.
5. **Se o usuário negar GPS ou câmera, o app trava?**  
   Não. `localizacao.js` e `camera.js` lançam erros tipados (`PermissaoNegada` / `CameraPermissaoNegada`). As telas continuam funcionando (agendamento continua sem GPS; endereço do mapa fica em texto; perfil pode ficar sem foto) e oferecem atalho para `Linking.openSettings()` quando `canAskAgain` é `false`.
6. **Como vocês testaram falhas de câmera/GPS sem ter erro real no momento do teste?**  
   Porque todo hardware está isolado atrás de módulos em `front/src/services/`. No Jest trocamos o módulo do service por um mock que simula permissão negada ou cancelamento.
7. **Por que o Bluetooth está em modo simulado no Expo Go?**  
   Porque `react-native-ble-plx` usa código nativo que não vem embutido no Expo Go; em modo real exige Development Build / APK nativo (`Docs/004-bluetooth-modo-real.md`). A digitação manual de sinais vitais sempre fica disponível como alternativa.
8. **Qual a diferença prática entre notificação Local, Push e SMS?**  
   Local roda offline no aparelho para lembrar 1 h antes; Push vem da internet via Expo Push Service / servidor; SMS vai pela rede de telefonia para avisos críticos (cancelamento/remarcação) e alcança pacientes sem app ou sem dados móveis.
9. **Se `expo-sms` retornar `'unknown'`, vocês marcam como enviado?**  
   Não. No Android, o SO abre o app nativo de SMS e não informa se o usuário enviou ou fechou; registrar como enviado seria falso.
10. **Por que a chave do Twilio (`TWILIO_AUTH_TOKEN`) não fica no `EnviarSms.js`?**  
    Porque código JavaScript/APK no celular do usuário pode ser inspecionado/descompilado. Segredos pagos ficam exclusivamente no backend/gateway (`gateway-sms-twilio.js`).
11. **Por que os textos dos modelos de SMS não têm acentos nem a especialidade do médico?**  
    Sem acentos mantém **160 caracteres** por segmento (GSM-7) em vez de cair para **70 caracteres** (UCS-2), evitando cobrar 2 SMS; omitir especialidade/diagnóstico protege dados sensíveis na tela bloqueada (LGPD).
12. **Por que `POST /consultas/{id}/sms` responde HTTP `202` e status `'enfileirada'`?**  
    Porque o gateway aceita o pedido para envio assíncrono na fila da operadora — entrega em SMS nunca é instantânea na requisição HTTP.
13. **Como a verificação de conflitos evita travar a interface?**  
    Ordena por médico/data ($O(n \log n)$) e processa em fatias de 500 itens cedendo o event loop com `setTimeout(0)`, atualizando progresso e checando o sinal de cancelamento entre fatias.
14. **Por que a Aula 11 (Background Fetch) não entrou?**  
    Foi um corte consciente documentado na Matriz da Aula 13: sincronização automática ao focar telas (`focus`), voltar do background (`AppState`) e pull-to-refresh já atendem ao caso de uso sem adicionar risco nativo de TaskManager em background na reta final.
15. **Por que os tiles do Google Maps somem no APK próprio, mas aparecem no Expo Go?**  
    Porque o Expo Go traz uma chave interna da Expo, enquanto o APK próprio exige `GOOGLE_MAPS_API_KEY` gerada no Google Cloud com cartão/faturamento ativo. Como mantivemos a decisão de não usar conta paga, documentamos a limitação e garantimos o painel em texto + cálculo de distância + deep link de rota externa funcionando.

---

## 7. Checklist Pré-Apresentação e Plano B

### 7.1 Subir tudo ANTES de começar a apresentação (5 minutos antes)

**1) Descobrir o IP da máquina na rede atual (faculdade ou hotspot):**
```powershell
ipconfig
# Procure "Endereço IPv4" do Wi-Fi (ex.: 192.168.X.Y)
```
> **Dica de ouro:** Se o Wi-Fi da faculdade bloquear conexão entre notebook e celular (*Client Isolation*), ligue o **Roteador Wi-Fi (Hotspot)** do seu próprio celular, conecte o notebook nele e pegue o novo IPv4 com `ipconfig`. Funciona 100% em qualquer sala!

**2) Conferir `.env` do front (se rodar via Expo Go) ou IP no `eas.json` (se usar APK):**
- Em `front/.env`: `EXPO_PUBLIC_API_URL=http://<IP-DA-MAQUINA>:8080` e `EXPO_PUBLIC_BLE_SIMULADO=true`.
- Liberar a porta `8080` no Firewall do Windows (ou confirmar que já responde pelo celular acessando `http://<IP>:8080/medicos` no navegador do celular).

**3) Terminal 1 — Banco MySQL + API Spring Boot (`back/`):**
```powershell
cd back
docker compose up -d mysql
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-25.0.5.0.3'
.\mvnw.cmd spring-boot:run
```

**4) Terminal 2 — Gateway SMS (`front/`):**
```powershell
cd front
npm.cmd run gateway         # modo simulado (sem limites) — ou gateway:twilio se tiver números verificados
```

**5) Terminal 3 — Expo / App + Aba pronta com Testes e Git:**
```powershell
cd front
npx.cmd expo start --clear  # se for usar Expo Go (ou abra direto o APK instalado)
```
Em outro terminal (com fonte aumentada!) já deixem pré-testado na véspera:
```powershell
cd front; npm.cmd test -- --watchAll=false
git shortlog -sn --no-merges
git log --oneline -n 15
```

### 7.2 Credenciais de Teste Sintéticas (NUNCA usar dados reais)
| Perfil | E-mail | Senha |
|---|---|---|
| Recepção (Admin) | `admin@clinichub.com` | `123456` |
| Médico (Dra. Camila) | `camila@clinichub.com` | `123456` |
| Paciente | `paciente@clinichub.com` | `123456` |

### 7.3 Plano B (Obrigatório ter gravado no notebook antes de entrar)
Se o app ou espelhamento falhar no **primeiro minuto**, **não tentem debugar ao vivo** — passem imediatamente para o Plano B e mantenham o roteiro:
1. Gravem antes um **vídeo de até 2 minutos** no celular mostrando o fluxo completo (Login → Agendar → Mapa → Sinais Vitais → Cancelamento/SMS → Falha tratada).
2. Tirem **6–8 capturas de tela** em pasta separada (`Login`, `Agendar`, `Confirmada + Lembrete`, `Mapa + Texto Acessível`, `Sinais Vitais`, `Falha ApiIndisponivel / Permissão Negada`).
3. Mantenham os arquivos `Docs/A13_05_Matriz_Consolidacao_Recursos.md`, `Docs/001..004` e o relatório do `npm test` abertos em abas para não perder segundos procurando janelas.
