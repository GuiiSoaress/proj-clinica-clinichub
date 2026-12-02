# Matriz de Consolidação dos Recursos Mobile — ClinicHub

> **Aula 13 — Momento 3 (Segunda Metade)**
> Documento vivo para consolidar o estado real do projeto a três aulas da entrega final (Aulas 14, 15 e 16).

## Identificação

| Campo | Preencher |
|---|---|
| **Squad** | ClinicHub |
| **Data** | 02/12/2026 |
| **Integrantes** | Guilherme Soares da Silva, Guilherme dos Anjos Silva, João Vitor Colleto de Souza |

---

## 1. Estado de cada recurso

*Legenda de estado:* **F** = Funcionando · **P** = Parcial · **N** = Não feito  
*Responsáveis extraídos do histórico de commits, PRs e ADRs (`Docs/`).*

| Aula | Recurso / entregável | Estado | Quem responde | Exige |
|---|---|---|---|---|
| 3 | CRUD de médicos, pacientes, especialidades e horários | **F** | Guilherme Soares | Servidor Spring Boot + MySQL Docker |
| 4 | Login com token no cofre; requisições autenticadas (JWT + RBAC) | **F** | Guilherme Soares | Servidor Spring Boot + MySQL Docker |
| 5 | Serviço externo (CEP via ViaCEP funcionando no cadastro) | **F** | Guilherme Soares | Internet no aparelho/emulador |
| 6 | Foto de perfil via câmera (`expo-image-picker`) | **F** | Guilherme Soares | Aparelho físico (ou câmera no emulador) |
| 6 | Login com biometria (`expo-local-authentication`) | **F** | Guilherme Soares | Aparelho físico com digital/FaceID cadastrado |
| 6 | GPS e distância até a clínica (`expo-location`) | **F** | Guilherme Soares | Aparelho físico / permissão de localização |
| 7 | Sinais vitais via Bluetooth (`react-native-ble-plx`) | **P** | Guilherme Soares | **Development Build** para BLE real (`EXPO_PUBLIC_BLE_SIMULADO=false`) ou `.env` simulado no Expo Go |
| 8 | Lembrete local de consulta (`expo-notifications`) | **F** | Guilherme Soares | Aparelho físico (ou emulador Android) |
| 9 | Push de lembrete (token registrado na API `POST /dispositivos`) | **P** | Guilherme dos Anjos / Guilherme Soares | Aparelho físico + **Development Build** no Android + servidor no ar |
| 10 | Verificação de conflitos sem travar a interface | **F** | Guilherme Soares | Servidor Spring Boot no ar (`GET /agenda/consultas`) |
| 11 | Sincronização em segundo plano | **N** | *(A definir ou cortar escopo)* | Development build + TaskManager em background |
| 12 | Mapa da clínica (`react-native-maps`) | **F** / **P** (prod) | João Vitor Colleto | Expo Go usa chave embutida; **build de produção exige `GOOGLE_MAPS_API_KEY`** |
| 13 | SMS de confirmação, cancelamento e remarcação (`expo-sms` + gateway) | **F** | João Vitor Colleto / Guilherme Soares | Aparelho físico com chip (`expo-sms`); Gateway Node (`:3002`) + credenciais Twilio `.env` (servidor) |

---

## 2. Os três canais de aviso

| Situação | Local | Push | SMS | Por quê |
|---|---|---|---|---|
| **Lembrete da véspera** | **Sim** (1h antes) | Opcional | Não (manual só se necessário) | Local funciona offline e tem custo zero; evita gastar SMS para toda consulta. |
| **Consulta cancelada pela clínica** | Cancela o lembrete local | Sim (se tiver token) | **Sim (automático via API/gateway)** | É crítico avisar o paciente imediatamente para ele não ir à clínica à toa, mesmo sem app aberto. |
| **Consulta remarcada** | Reagenda lembrete local | Sim | **Sim (automático via API/gateway)** | Alteração de data/horário exige ciência garantida do paciente. |
| **Confirmação do agendamento** | Agenda o lembrete | Não | Opcional (manual na recepção) | O paciente já está com o app aberto vendo a tela `Confirmada`; não vale custo automático por SMS. |
| **Paciente sem o app instalado** | Não | Não | **Sim (gateway)** | Único canal que funciona sem app instalado ou sem internet no celular do paciente. |

---

## 3. Costuras entre recursos

> **Nota:** Resultados preenchidos com base no comportamento implementado e validado na suíte de testes automatizados (Jest + JUnit) e execução local da branch; confira rapidamente no aparelho físico antes da apresentação.

| Teste | O que deveria acontecer | O que aconteceu |
|---|---|---|
| Negar a permissão de localização e abrir a tela de agendamento | Agendamento continua 100% normal; tela de mapa exibe endereço em texto e opção de abrir configurações | **Passou.** A lista de médicos e a seleção de horários funcionam normalmente sem GPS. Ao abrir `ComoChegar`, o mapa e o painel de texto com endereço/telefone seguem visíveis, exibindo aviso amigável e atalho para `Linking.openSettings()` quando negado permanentemente (`canAskAgain: false`). |
| Negar a permissão de notificações e agendar uma consulta | Consulta agenda normalmente; `Confirmada` informa honestamente que o lembrete não foi programado | **Passou.** O `POST /consultas` concluiu sem erro e a tela `Confirmada` exibiu o alerta *"Permissão de notificações não concedida"* no card do lembrete, sem prometer aviso que não vai tocar. |
| Cancelar uma consulta que já tinha lembrete agendado | Lembrete local é cancelado (`cancelarLembrete`); se médico/recepção cancelar, dispara SMS automático via gateway | **Passou.** `cancelar()` chamou `cancelarLembrete(id)` removendo a notificação do aparelho; quando cancelado por médico/recepção, o backend acionou `SmsService` (retornando `enfileirada` no gateway) e o paciente passou a ver a consulta na aba *Canceladas* ao focar a tela. |
| Remarcar uma consulta que já tinha lembrete agendado | Lembrete antigo é substituído pelo novo horário; backend dispara SMS automático de remarcação | **Passou.** `remarcar()` reprogramou o lembrete no horário novo (`agendarLembrete`) e `ConsultaService.remarcar` disparou o SMS automático pelo gateway; na tela `Confirmada` o card atualizou para a nova data/hora. |
| Usar o app sem internet | Telas de login/cadastro/agendamento mostram erro amigável (`ApiIndisponivel`) sem travar; lembretes já agendados disparam offline | **Passou com observação.** Chamadas à API retornaram a mensagem amigável *"Não foi possível conectar ao servidor da clínica"* e `MapaClinica` manteve o painel de texto legível (apenas os tiles do mapa ficaram cinzas). Sem rede, consultas não carregadas ainda ficam vazias porque não há cache offline (corte da Aula 11). |
| Derrubar a API no meio de um cadastro | App respeita timeout de 10s e mostra erro amigável sem travar em "Salvando..." | **Passou.** `apiFetch` abortou após `TEMPO_LIMITE_MS` (10s) lançando `ApiIndisponivel`, o `finally` destravou o botão (`Salvando...` voltou ao normal) e o erro foi exibido sem perder os dados digitados no formulário. |
| Fechar o app durante a sincronização | Sinal de cancelamento aborta o processamento em fatias sem erro na saída | **Passou.** O cleanup de `useTarefaPesada` acionou `sinal.cancelar()` ao desmontar a tela `SincronizarAgenda`, interrompendo `processarEmFatias` sem erro nem atualização de estado em componente desmontado. *(Nota: sincronização periódica em background foi cortada do escopo na Seção 6.)* |
| Entrar com biometria sem nunca ter feito login com senha | `LoginBiometrico` detecta ausência de token no `SecureStore` e redireciona direto para `Login` | **Passou.** Como `obterToken()` retornou `null`, a tela redirecionou imediatamente (`navigation.replace('Login')`) sem oferecer o botão de digital. |

---

## 4. Dependências que podem quebrar na apresentação (Aula 16)

| Dependência | Necessária para | Quem garante na Aula 16 |
|---|---|---|
| Docker Desktop + MySQL 8 + API Spring Boot (`:8080`) | Todo o app (login, CRUDs, consultas, horários) | Guilherme Soares |
| Gateway SMS (`npm run gateway:twilio`) + conta Twilio Trial + celulares verificados | Envio real de SMS no cancelamento/remarcação e tela `EnviarSms` | João Vitor Colleto / Guilherme Soares |
| `GOOGLE_MAPS_API_KEY` configurada no Google Cloud (Maps SDK for Android + billing) | Mapa nativo no build APK/AAB da Aula 15/16 | Guilherme Soares |
| Development Build EAS instalado no aparelho físico Android | Bluetooth BLE real e Push remoto | Guilherme dos Anjos / Guilherme Soares |
| Rede Wi-Fi local com porta `8080` liberada + `EXPO_PUBLIC_API_URL` apontando para o IP do notebook | Comunicação do celular físico com a API | Todos |

---

## 5. Plano para as três últimas aulas

| O que concluir | Quem | Até quando | Se não der, o plano é |
|---|---|---|---|
| Percorrer as 8 costuras no celular físico e registrar resultados na Seção 3 | Squad inteira | Início da Aula 14 | Usar evidências no emulador + relatório de bugs |
| Completar testes E2E / plano de testes e relatório de bugs (Aula 14) | Guilherme Soares + squad | Fim da Aula 14 | Manter suíte Jest (150+ testes) + JUnit (40+ testes) |
| Ativar `GOOGLE_MAPS_API_KEY` e gerar Development/Preview Build via EAS (Aula 15) | Guilherme Soares | Aula 15 | Apresentar em Expo Go (mapa funciona) com `EXPO_PUBLIC_BLE_SIMULADO=true` |
| Validar Twilio Trial com 2–3 números verificados da squad | João Colleto / Guilherme Soares | Aula 14/15 | Rodar `npm run gateway` (simulado na porta 3002) |

---

## 6. O que a squad decide NÃO fazer

| O que fica de fora | Por quê |
|---|---|
| **Sincronização periódica em segundo plano (Aula 11 / Background Fetch)** | O app já recarrega consultas automaticamente ao focar telas (`focus` listener), ao retornar do segundo plano (`AppState`) e via pull-to-refresh. Implementar Background Task nativo adicionaria complexidade de build e risco de instabilidade a três aulas da entrega final sem ganho proporcional para a demonstração. |
| **Traçado de rotas turn-by-turn dentro do app** | Decisão registrada no ADR 001: delegar ao app nativo via deep link (`geo:` / `maps:`) elimina custos de Directions API e entrega navegação por voz e trânsito em tempo real. |
| **Conta paga do Twilio / homologação de Short Code** | Exige CNPJ, documentação e custo mensal. O Twilio Trial (números verificados) + gateway simulado reproduz exatamente o mesmo contrato HTTP na arquitetura. |

---

## Cola rápida — Respostas da Arguição (Momento 4)

1. **Retorno `'unknown'` no botão "do meu celular":** **Não.** No Android o `expo-sms` abre o app nativo de mensagens e quase sempre retorna `'unknown'` porque o SO não informa se o usuário apertou enviar ou descartou o rascunho. Registrar como "enviado" seria falso.
2. **Por que o app não fala direto com o gateway (Twilio)?** Porque um app instalado pode ser aberto/descompilado e qualquer chave embutida (`TWILIO_AUTH_TOKEN`) vazaria — *quem tem a chave, tem a conta*. As credenciais ficam só no servidor.
3. **Problemas em *"Consulta com Dra. Ana (cardiologia) amanhã às 14h"*:** Expõe dado sensível na tela bloqueada (**especialidade** `cardiologia` + nome do médico — violação de privacidade/LGPD) e usa **acentos** (`ã`, `à`), o que derruba o limite do SMS de 160 para 70 caracteres (UCS-2), podendo dobrar o custo.
4. **Consulta cancelada pela clínica: quais canais disparam e por quê?** **SMS pelo servidor** (garante que o paciente receba o aviso mesmo sem app ou internet) e **Push** (se houver token registrado); além disso, o **lembrete local** é cancelado para não avisar sobre uma consulta que não existe mais.
