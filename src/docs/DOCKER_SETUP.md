# Configuração Docker - PGE Plataforma

## Visão Geral

Esta documentação explica como usar Docker para desenvolvimento e produção da PGE Plataforma, integrando o frontend React com o backend Django existente.

## Estrutura Docker

```
├── Dockerfile                 # Multi-stage build (dev/prod)
├── docker-compose.yml         # Desenvolvimento
├── docker-compose.prod.yml    # Produção
├── nginx.conf                 # Configuração Nginx
├── .env.docker               # Variáveis desenvolvimento
├── .env.example              # Exemplo configurações
└── scripts/
    ├── docker-dev.sh         # Script desenvolvimento
    └── docker-prod.sh        # Script produção
```

## Pré-requisitos

- Docker 20.10+
- Docker Compose 2.0+
- Git
- Acesso ao backend Django da PGE

## Configuração Inicial

### 1. Clonar Repositório

```bash
git clone <repository-url>
cd pge-plataforma-frontend
```

### 2. Configurar Variáveis de Ambiente

```bash
# Desenvolvimento
cp .env.example .env.docker
# Editar .env.docker conforme necessário

# Produção (quando necessário)
cp .env.example .env.prod
# Configurar valores de produção
```

### 3. Dar Permissão aos Scripts

```bash
chmod +x scripts/docker-dev.sh
chmod +x scripts/docker-prod.sh
```

## Desenvolvimento

### Início Rápido

```bash
# 1. Criar rede Docker externa (apenas uma vez)
make network-create

# 2. Setup inicial
make setup

# 3. Iniciar ambiente
make dev

# Ou usando scripts diretamente
./scripts/docker-dev.sh up
```

### Comandos Disponíveis

```bash
# Iniciar ambiente
./scripts/docker-dev.sh up

# Ver logs
./scripts/docker-dev.sh logs
./scripts/docker-dev.sh logs frontend
./scripts/docker-dev.sh logs backend

# Parar ambiente
./scripts/docker-dev.sh down

# Reinstalar dependências
./scripts/docker-dev.sh install

# Abrir shell
./scripts/docker-dev.sh shell frontend
./scripts/docker-dev.sh shell backend

# Verificar status
./scripts/docker-dev.sh status

# Limpeza completa
./scripts/docker-dev.sh clean
```

### Acessos

- **Frontend:** http://localhost:3001
- **Backend API:** http://localhost:8001
- **PostgreSQL:** localhost:5432

### Hot Reload

O ambiente de desenvolvimento possui hot reload automático:
- Frontend: Vite HMR ativo
- Backend: Django auto-reload ativo
- Alterações são refletidas automaticamente

## Produção

### Deploy Inicial

```bash
# Configurar .env.prod primeiro!
./scripts/docker-prod.sh deploy
```

### Comandos de Produção

```bash
# Deploy completo
./scripts/docker-prod.sh deploy

# Atualizar aplicação (zero downtime)
./scripts/docker-prod.sh update

# Status e health checks
./scripts/docker-prod.sh status

# Backup do banco
./scripts/docker-prod.sh backup

# Restaurar backup
./scripts/docker-prod.sh restore ./backups/backup.sql.gz

# Ver logs
./scripts/docker-prod.sh logs
./scripts/docker-prod.sh logs nginx

# Parar (requer confirmação)
./scripts/docker-prod.sh stop
```

### Acessos Produção

- **Aplicação:** https://plataforma.sc.gov.br
- **API:** https://plataforma.sc.gov.br/api/
- **Admin Django:** https://plataforma.sc.gov.br/admin/

## Estrutura dos Serviços

### Desenvolvimento

```yaml
services:
  frontend:     # React + Vite (dev server)
  backend:      # Django + LDAP
  db:           # PostgreSQL
  redis:        # Cache/Sessions
```

### Produção

```yaml
services:
  frontend:     # React build + Nginx
  backend:      # Django (múltiplas réplicas)
  db:           # PostgreSQL
  redis:        # Cache/Sessions (com senha)
  nginx:        # Load balancer
```

## Configuração LDAP

O sistema integra com o Active Directory da PGE:

```bash
# Configurações necessárias
AUTH_LDAP_ENABLED=true
AUTH_LDAP_SERVER_URI=ldap://172.26.16.3:389
AUTH_LDAP_BIND_DN=CN=scanner,CN=Users,DC=pge,DC=sc,DC=gov,DC=br
AUTH_LDAP_BIND_PASSWORD=hoje
AUTH_LDAP_USER_BASE=OU=PGE-SC,DC=pge,DC=sc,DC=gov,DC=br
```

## Backup e Restore

### Backup Automático

```bash
# Backup manual
./scripts/docker-prod.sh backup

# Backup automático (cron)
0 2 * * * /path/to/scripts/docker-prod.sh backup
```

### Restore

```bash
# Restaurar backup específico
./scripts/docker-prod.sh restore ./backups/prod/backup_20241015_020000.sql.gz

# Listar backups disponíveis
ls -la ./backups/prod/
```

## Monitoramento

### Health Checks

Todos os serviços possuem health checks configurados:

```bash
# Verificar status geral
./scripts/docker-dev.sh status

# Health check manual
curl http://localhost:3000/health          # Frontend
curl http://localhost:8000/api/v1/health_check/execucao/  # Backend
```

### Logs

```bash
# Logs em tempo real
docker-compose logs -f

# Logs específicos
docker-compose logs -f frontend
docker-compose logs -f backend

# Logs com timestamp
docker-compose logs -f -t
```

## Troubleshooting

### Problemas Comuns

#### 1. Containers não sobem

```bash
# Verificar logs de erro
docker-compose logs

# Verificar portas ocupadas
netstat -tulpn | grep :3000
netstat -tulpn | grep :8000

# Limpar ambiente
./scripts/docker-dev.sh clean
```

#### 2. LDAP não conecta

```bash
# Verificar conectividade
docker-compose exec backend ping 172.26.16.3

# Testar LDAP manualmente
docker-compose exec backend ldapsearch -H ldap://172.26.16.3:389 -D "CN=scanner,CN=Users,DC=pge,DC=sc,DC=gov,DC=br" -w hoje -b "OU=PGE-SC,DC=pge,DC=sc,DC=gov,DC=br"
```

#### 3. Frontend não conecta no backend

```bash
# Verificar rede Docker
docker network ls
docker network inspect pge_network

# Verificar variáveis de ambiente
docker-compose exec frontend env | grep REACT_APP
```

#### 4. Banco de dados com problemas

```bash
# Verificar logs do PostgreSQL
docker-compose logs db

# Conectar no banco manualmente
docker-compose exec db psql -U plataforma -d plataforma

# Resetar banco (CUIDADO!)
docker-compose down -v
docker-compose up -d
```

### Performance

#### Otimizações de Desenvolvimento

```bash
# Usar volumes para node_modules
volumes:
  - .:/app
  - /app/node_modules  # Evita sincronizar node_modules

# Aumentar recursos Docker
# Docker Desktop > Settings > Resources
# CPU: 4 cores
# Memory: 8GB
```

#### Otimizações de Produção

```bash
# Limites de recursos
deploy:
  resources:
    limits:
      memory: 2G
      cpus: '1.0'

# Múltiplas réplicas
deploy:
  replicas: 2
```

## Segurança

### Desenvolvimento

- Senhas padrão (OK para dev)
- CORS aberto (OK para dev)
- Debug ativo (OK para dev)

### Produção

```bash
# Senhas fortes obrigatórias
DJANGO_SECRET_KEY=<senha-muito-forte>
POSTGRES_PASSWORD=<senha-forte>
REDIS_PASSWORD=<senha-forte>

# CORS restritivo
CORS_ALLOW_ALL_ORIGINS=false
CORS_ALLOWED_ORIGINS=https://plataforma.sc.gov.br

# Debug desativado
DJANGO_DEBUG=false
REACT_APP_DEBUG=false
```

### SSL/TLS

```bash
# Certificados Let's Encrypt (recomendado)
# Ou certificados fornecidos pela PGE

# Nginx SSL config
server {
    listen 443 ssl http2;
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    ...
}
```

## CI/CD Integration

### GitLab CI/CD

```yaml
# .gitlab-ci.yml
stages:
  - build
  - test
  - deploy

build:
  script:
    - docker build -t pge-frontend .

deploy_prod:
  script:
    - ./scripts/docker-prod.sh deploy
  only:
    - main
```

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy
        run: ./scripts/docker-prod.sh deploy
```

## Migração do Ambiente Atual

### 1. Backend Django Existente

```bash
# Adaptar Dockerfile do backend para usar as mesmas configurações
# Garantir que o docker-compose.yml aponta para o diretório correto
backend:
  build:
    context: ../backend  # Ajustar caminho
```

### 2. Banco de Dados Existente

```bash
# Exportar dados do banco atual
pg_dump -h localhost -U usuario -d banco_atual > backup_migracao.sql

# Importar no novo ambiente Docker
./scripts/docker-dev.sh up
docker-compose exec db psql -U plataforma -d plataforma < backup_migracao.sql
```

### 3. Configurações LDAP

```bash
# Usar exatamente as mesmas configurações que funcionam atualmente
# Testar conectividade primeiro
```

---

## Suporte

Para dúvidas ou problemas:

1. Verificar logs: `./scripts/docker-dev.sh logs`
2. Consultar esta documentação
3. Verificar issues no repositório
4. Contatar equipe de TI da PGE-SC

## Próximos Passos

1. ✅ Setup básico do Docker
2. ✅ Integração com backend Django
3. ✅ Configuração LDAP
4. ⏳ Monitoramento avançado (Prometheus/Grafana)
5. ⏳ CI/CD pipeline
6. ⏳ Backup automático
7. ⏳ Alta disponibilidade