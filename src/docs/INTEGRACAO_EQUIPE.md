# Integração com Estrutura da Equipe PGE

## Visão Geral

Este documento explica como o frontend React foi adaptado para funcionar com a estrutura Docker existente da equipe PGE-SC.

## Estrutura de Diretórios

A estrutura esperada é:

```
projeto-pge/
├── plataforma-backend/          # Backend Django (existente)
│   ├── infra/
│   │   ├── docker/
│   │   │   ├── Dockerfile.dev
│   │   │   ├── Dockerfile.prod
│   │   │   └── requirements.txt
│   │   └── .env/
│   │       ├── .env.dev
│   │       └── .env.prod
│   └── manage.py
└── plataforma-frontend/         # Frontend React (este projeto)
    ├── infra/
    │   ├── docker/
    │   │   ├── Dockerfile.dev
    │   │   ├── Dockerfile.prod
    │   │   └── nginx.prod.conf
    │   └── .env/
    │       ├── .env.dev
    │       └── .env.prod
    ├── docker-compose-dev.yml
    ├── docker-compose-prod.yml
    └── package.json
```

## Arquivos Docker Criados

### 1. `/infra/docker/Dockerfile.dev`
- Dockerfile para desenvolvimento
- Usa Node 18 Alpine
- Configurado para hot reload com Vite
- Health check integrado

### 2. `/infra/docker/Dockerfile.prod`
- Multi-stage build para produção
- Nginx para servir arquivos estáticos
- Otimizado para performance
- Health check via endpoint `/health`

### 3. `/infra/docker/nginx.prod.conf`
- Configuração Nginx para produção
- Proxy para API do backend
- Headers de segurança
- Gzip compression
- Cache otimizado

### 4. `/infra/.env/.env.dev` e `/infra/.env/.env.prod`
- Variáveis de ambiente específicas
- Configurações LDAP alinhadas
- URLs corretas para cada ambiente

## Docker Compose

### Desenvolvimento (`docker-compose-dev.yml`)

```yaml
# Portas utilizadas:
# - Frontend: 3001 (host) -> 3000 (container)
# - Backend:  8001 (host) -> 8000 (container)
# - Database: 5432 (host) -> 5432 (container)

# Rede externa 'plataforma' (deve ser criada)
# Volume 'plataforma_db_dev' para persistência
```

### Produção (`docker-compose-prod.yml`)

```yaml
# Portas utilizadas:
# - Frontend: 3001 (host) -> 3000 (container)
# - Backend:  8001 (host) -> 8000 (container)
# - Database: sem exposição externa

# Build-time args para otimização
# Health checks configurados
```

## Comandos Principais

### Setup Inicial

```bash
# 1. Criar rede Docker externa
make network-create

# 2. Setup do projeto
make setup

# 3. Iniciar desenvolvimento
make dev
```

### Desenvolvimento Diário

```bash
# Iniciar ambiente
make dev

# Ver logs
make dev-logs

# Abrir shell
make dev-shell

# Parar ambiente
make dev-stop
```

### Produção

```bash
# Setup produção
make setup-prod

# Deploy
make prod-deploy

# Status
make prod-status
```

## Integração com Backend Django

### Comunicação Inter-Container

- **Desenvolvimento**: Frontend usa `http://backend:8000` (nome do serviço)
- **Produção**: Frontend usa URL pública configurada

### Endpoints Esperados

O frontend espera que o backend exponha:

```
/api/v1/auth/login/           # Login LDAP
/api/v1/auth/user/           # Dados usuário atual
/api/v1/auth/logout/         # Logout
/api/v1/health_check/execucao/ # Health check
/api/v1/pautas/              # Pautas
/api/v1/documents/           # Documentos
# ... outros endpoints
```

### Headers de Autenticação

```
Authorization: Token <django-token>
```

## Variáveis de Ambiente

### Desenvolvimento (`./infra/.env/.env.dev`)

```env
# Backend (nome do serviço Docker)
REACT_APP_API_BASE_URL=http://backend:8000

# LDAP (mesmas configurações do backend)
REACT_APP_AD_ENABLED=true
REACT_APP_AD_DOMAIN=pge.sc.gov.br
REACT_APP_AD_SERVER_URL=ldap://172.26.16.3:389
REACT_APP_AD_BASE_DN=OU=PGE-SC,DC=pge,DC=sc,DC=gov,DC=br

# Desenvolvimento
REACT_APP_MOCK_AUTH=false
REACT_APP_DEBUG=true
NODE_ENV=development
PORT=3000
TZ=America/Sao_Paulo
```

### Produção (`./infra/.env/.env.prod`)

```env
# Backend (URL pública)
REACT_APP_API_BASE_URL=https://plataforma.sc.gov.br

# LDAP (mesmas configurações)
REACT_APP_AD_ENABLED=true
# ... outras configurações LDAP

# Produção
REACT_APP_MOCK_AUTH=false
REACT_APP_DEBUG=false
NODE_ENV=production
PORT=3000
TZ=America/Sao_Paulo
```

## Rede Docker Externa

### Criação da Rede

```bash
# Criar rede externa (apenas uma vez)
docker network create plataforma

# Verificar rede
docker network ls | grep plataforma
```

### Por que Rede Externa?

- Permite comunicação entre frontend e backend
- Isolamento de outros projetos
- Reutilização entre docker-compose diferentes
- Facilita debug e desenvolvimento

## Troubleshooting

### 1. Rede não encontrada

```bash
Error: network plataforma declared as external, but could not be found

# Solução:
make network-create
```

### 2. Backend não responde

```bash
# Verificar se backend está rodando
docker ps | grep backend

# Verificar logs do backend
make dev-logs backend

# Testar conectividade
make dev-shell
curl http://backend:8000/api/v1/health_check/execucao/
```

### 3. Frontend não conecta no backend

```bash
# Verificar variáveis de ambiente
make debug-env

# Verificar rede
make debug-network

# Verificar logs
make dev-logs frontend
```

### 4. Permissões de arquivos

```bash
# Se houver problemas de permissão
chmod +x scripts/docker-dev.sh
chmod +x scripts/docker-prod.sh
```

### 5. Node modules no volume

```bash
# Se dependências não são instaladas
make dev-install

# Rebuild do container
make docker-build
```

## URLs e Acessos

### Desenvolvimento

- **Frontend**: http://localhost:3001
- **Backend**: http://localhost:8001
- **API**: http://localhost:8001/api/v1/
- **Admin Django**: http://localhost:8001/admin/
- **Database**: localhost:5432

### Produção

- **Frontend**: https://plataforma.sc.gov.br
- **Backend**: https://plataforma.sc.gov.br (mesmo domínio)
- **API**: https://plataforma.sc.gov.br/api/v1/

## Comandos de Debug

```bash
# Status geral
make info

# Health check
make health-check

# Verificar rede
make debug-network

# Verificar variáveis
make debug-env

# Logs específicos
make dev-logs frontend
make dev-logs backend

# Shell nos containers
make dev-shell frontend
make dev-shell-backend
```

## Migração de Dados

### Backend Django

```bash
# Executar migrações
make migrate

# Coletar arquivos estáticos
make collectstatic

# Backup do banco
make backup-dev
```

## Performance e Otimização

### Desenvolvimento

- Hot reload ativo (Vite HMR)
- Named volumes para node_modules
- Polling para arquivos (Docker)

### Produção

- Build otimizado (Nginx + React build)
- Gzip compression
- Cache de assets (1 ano)
- Headers de segurança

## Próximos Passos

1. ✅ Integração com backend Django
2. ✅ LDAP/Active Directory configurado
3. ✅ Docker structure alinhada
4. ⏳ Deploy em ambiente de staging
5. ⏳ Configuração SSL/TLS
6. ⏳ Monitoramento e logs centralizados
7. ⏳ CI/CD pipeline

## Contatos

Para dúvidas sobre esta integração:
- Time de TI da PGE-SC
- Documentação em `/docs/DOCKER_SETUP.md`
- Logs: `make dev-logs`