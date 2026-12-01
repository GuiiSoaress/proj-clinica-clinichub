# ClinicHub — Backend API (Spring Boot + MySQL)

API RESTful do ClinicHub em Java 25 / Spring Boot 4 com autenticação JWT, migrações Flyway e banco MySQL em container Docker.

## Subindo o banco de dados (Docker)

```bash
cd back
docker compose up -d mysql
```

Para acompanhar o status até ficar `healthy`:

```bash
docker compose ps
```

## Rodando a API localmente

```powershell
cd back
.\mvnw.cmd spring-boot:run
```

A API sobe por padrão em `http://localhost:8080`.

### Rodando tudo no Docker (MySQL + API)

```bash
cd back
docker compose --profile full up -d --build
```

## Testes

Com o MySQL ativo no Docker (`docker compose up -d mysql`):

```powershell
cd back
.\mvnw.cmd test
```
