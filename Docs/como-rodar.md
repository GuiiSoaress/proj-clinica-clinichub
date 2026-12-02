# Guia: Como Rodar o ClinicHub

Este guia detalha o passo a passo para configurar e executar o projeto **ClinicHub** localmente.

---

## 1. Pré-requisitos

- **Node.js** (versão 18 ou superior) e **npm**.
- **Docker** (Docker Desktop ativo) para subir o banco **MySQL 8**.
- **Java 21+** para executar a API Spring Boot localmente (ou usar o perfil `full` do Docker Compose).
- **Development Build** (EAS Build) ou **Expo Go** (com `EXPO_PUBLIC_BLE_SIMULADO=true` no `front/.env`).

---

## 2. Instalação das dependências

Todas as dependências da aplicação ficam concentradas dentro da pasta `front/`.

Abra o terminal e execute:

```powershell
cd front
npm install
```

> [!TIP]
> **Atenção no Windows (PowerShell):**  
> Se você receber o erro `O arquivo npm.ps1 não pode ser carregado porque a execução de scripts foi desabilitada neste sistema`, utilize o executável direto:
> ```powershell
> npm.cmd install
> ```

---

## 3. Executando o Projeto

O projeto depende do banco MySQL no Docker, da API Spring Boot (`back/`, porta `8080`) e do app Expo (`front/`):

### 3.1. Terminal 1: Banco MySQL (Docker) + Backend Spring Boot

Na pasta `back/`, suba o container do MySQL 8 e inicie a API:

```powershell
cd back
copy .env.example .env
docker compose up -d db
.\mvnw.cmd spring-boot:run
```

*(Alternativamente, para subir banco e API juntos no Docker: `docker compose --profile full up -d --build`.)*

As migrations do Flyway criam todas as tabelas e contas iniciais na primeira execução.

#### Credenciais de Teste (senha `123456`):
| Perfil | E-mail | Senha |
|---|---|---|
| Recepção (Admin) | `admin@clinichub.com` | `123456` |
| Médico (Dra. Camila Rocha) | `camila@clinichub.com` | `123456` |
| Paciente | `paciente@clinichub.com` | `123456` |

---

### 3.2. Terminal 2: Servidor Expo / Metro Bundler (Front-end)

Em um segundo terminal, configure `front/.env` a partir de `front/.env.example` e inicie o Metro Bundler:

```powershell
cd front
copy .env.example .env
npx.cmd expo start
```

---

## 4. Visualizando e Gerando Build

Com o Expo em execução no Terminal 2, escolha uma das formas abaixo:

### Opção A: No Navegador Web
- Pressione **`w`** no terminal do Expo ou acesse **`http://localhost:8081`**.

### Opção B: No Celular Físico
1. Conecte o celular na mesma rede Wi-Fi do computador.
2. Descubra o IP local da sua máquina (`ipconfig`, ex.: `192.168.1.15`).
3. Em `front/.env`, defina:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.15:8080
   ```
4. Escaneie o QR Code com o app ou com o Development Build.

### Opção C: No Emulador Android
- Em `front/.env`, use `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080` e pressione **`a`** no terminal do Expo.

### Build com EAS (`front/eas.json`)
- **Development:** `npx.cmd eas build --profile development --platform android`
- **Preview (APK):** `npx.cmd eas build --profile preview --platform android`
- **Production (AAB):** `npx.cmd eas build --profile production --platform android`

---

## 5. Resolução de Problemas Frequentes

### 1. `PluginError: Failed to resolve plugin for module "react-native-ble-plx"`
- **Causa:** O pacote `react-native-ble-plx` está declarado no `app.json`, mas não foi baixado na pasta `node_modules`.
- **Solução:** Rode `npm.cmd install` na pasta `front/`.

### 2. `ExecutionPolicy / PSSecurityException` no PowerShell
- **Causa:** O Windows bloqueia scripts `.ps1` não assinados por padrão.
- **Solução:** Use `.cmd` (`npm.cmd install`, `npx.cmd expo start`, `.\mvnw.cmd spring-boot:run`).

### 3. Falha de Login no Celular (`Não foi possível conectar ao servidor`)
- **Causa:** O app no celular está tentando conectar em `localhost:8080`, que aponta para o próprio aparelho.
- **Solução:** Configure `EXPO_PUBLIC_API_URL=http://<IP_DA_MAQUINA>:8080` em `front/.env` (ou `10.0.2.2` no emulador Android) e garanta que a porta `8080` esteja liberada no firewall.
