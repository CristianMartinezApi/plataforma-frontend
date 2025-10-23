# PGE Plataforma - Frontend React

## Integração com Estrutura da Equipe

Este frontend React foi adaptado para funcionar com a estrutura Docker existente da equipe PGE-SC.

## 🚀 Quick Start

```bash
# 1. Criar rede Docker (apenas uma vez)
make network-create

# 2. Setup inicial
make setup

# 3. Iniciar desenvolvimento
make dev
```

**Acessos:**
- Frontend: http://localhost:3001
- Backend: http://localhost:8001

## 📁 Estrutura Esperada

```
projeto-pge/
├── plataforma-backend/     # Backend Django (existente)
└── plataforma-frontend/    # Este projeto
```

## 🔧 Comandos Principais

```bash
# Desenvolvimento
make dev           # Iniciar ambiente
make dev-logs      # Ver logs
make dev-shell     # Shell no frontend
make dev-stop      # Parar ambiente

# Produção
make prod-deploy   # Deploy completo
make prod-status   # Status dos serviços

# Utilitários
make health-check  # Verificar saúde
make info          # Informações do projeto
```

## 🐳 Docker

- **Desenvolvimento**: `docker-compose-dev.yml`
- **Produção**: `docker-compose-prod.yml`
- **Rede**: `plataforma` (externa)

## 🔗 Integração Backend

O frontend se conecta automaticamente ao backend Django via:
- **Dev**: `http://backend:8000` (nome do serviço)
- **Prod**: URL pública configurada

## 📋 Configuração

### Variáveis de Ambiente

- **Dev**: `./infra/.env/.env.dev`
- **Prod**: `./infra/.env/.env.prod`

### LDAP/Active Directory

Configurações alinhadas com o backend:
```env
REACT_APP_AD_SERVER_URL=ldap://172.26.16.3:389
REACT_APP_AD_BASE_DN=OU=PGE-SC,DC=pge,DC=sc,DC=gov,DC=br
```

## 🛠️ Tecnologias

- **React 18** + **TypeScript**
- **Vite** (dev server + build)
- **Tailwind CSS v4**
- **ShadCN/UI** (componentes)
- **Django Token Auth** (integração)

## 📚 Documentação

- [Integração com Equipe](./docs/INTEGRACAO_EQUIPE.md)
- [Setup Docker Completo](./docs/DOCKER_SETUP.md)
- [Integração Backend Django](./docs/PYTHON_BACKEND_INTEGRATION.md)

## 🔍 Troubleshooting

### Problemas Comuns

1. **Rede não encontrada**
   ```bash
   make network-create
   ```

2. **Backend não responde**
   ```bash
   make dev-logs backend
   ```

3. **Frontend não conecta**
   ```bash
   make debug-env
   make debug-network
   ```

### Debug

```bash
make info           # Informações gerais
make health-check   # Verificar serviços
make debug-network  # Status da rede Docker
```

## 🚀 Features

### Autenticação
- ✅ Login LDAP/Active Directory
- ✅ Token Authentication (Django)
- ✅ Auto-refresh de sessão
- ✅ Logout automático

### Ferramentas
- ✅ Miner (análise de dados)
- ✅ Pautas (calendário avançado)
- ✅ IA PGE (assistente jurídico)
- ✅ Documentos (repositório)
- ✅ Admin (gestão de usuários)
- ✅ Pareceres Jurídicos
- ✅ Atos Normativos

### Interface
- ✅ Design responsivo (mobile/desktop)
- ✅ Tema dark/light
- ✅ Busca e filtros avançados
- ✅ Sistema de favoritos
- ✅ Histórico de uso

## 📈 Performance

### Desenvolvimento
- Hot reload (Vite HMR)
- Proxy API automático
- Debug integrado

### Produção
- Build otimizado (Nginx)
- Gzip compression
- Cache inteligente
- Health checks

## 🔒 Segurança

- Headers de segurança (CSP, etc.)
- Autenticação obrigatória
- Validação de domínio de email
- Tokens com expiração

## 📝 Ambiente de Desenvolvimento

### Estrutura de Arquivos
```
plataforma-frontend/
├── components/        # Componentes React
├── contexts/         # Contextos (Auth, Theme, etc.)
├── hooks/           # Custom hooks
├── services/        # APIs e serviços
├── styles/          # CSS global
├── infra/           # Docker e configurações
└── docs/           # Documentação
```

### Scripts NPM
```bash
npm run dev      # Desenvolvimento local
npm run build    # Build para produção
npm run lint     # Linting
npm test         # Testes
```

## 📞 Suporte

Para dúvidas ou problemas:

1. Consultar documentação em `/docs/`
2. Verificar logs: `make dev-logs`
3. Health check: `make health-check`
4. Contatar equipe de TI da PGE-SC

---

**Versão**: 1.0.0  
**Última atualização**: $(date +"%Y-%m-%d")  
**Compatível com**: Backend Django PGE-SC