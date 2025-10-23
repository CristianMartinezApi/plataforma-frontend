# 📦 Arquivos Docker Explicados

## Resumo dos Arquivos Docker

Agora o projeto tem **3 arquivos Docker principais** organizados corretamente:

### **1. `/infra/docker/Dockerfile.dev`** ✅
```dockerfile
FROM node:18-alpine
# Configuração para desenvolvimento
# Hot reload com Vite
# Porta 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]
```

**Uso:** Desenvolvimento com hot reload
**Chamado por:** `docker-compose-dev.yml`

### **2. `/infra/docker/Dockerfile.prod`** ✅
```dockerfile
# Multi-stage build
FROM node:18-alpine AS builder
# Build da aplicação

FROM nginx:alpine AS production
# Serve com Nginx otimizado
```

**Uso:** Produção com Nginx
**Chamado por:** `docker-compose-prod.yml`

### **3. `/infra/docker/nginx.prod.conf`** ✅
```nginx
server {
    listen 3000;
    # Configuração otimizada PGE
    # Headers de segurança
    # Proxy para backend
}
```

**Uso:** Configuração Nginx para produção
**Usado por:** `Dockerfile.prod`

## 🗑️ Arquivos Removidos

- ❌ `/Dockerfile` (original não usado)
- ❌ `/nginx.conf` (genérico não usado)
- ❌ `/docker-compose.yml` (substituído por docker-compose-dev.yml)
- ❌ `/docker-compose.prod.yml` (substituído por docker-compose-prod.yml)

## 📁 Estrutura Final

```
plataforma-frontend/
├── docker-compose-dev.yml     # ✅ Desenvolvimento (usa Dockerfile.dev)
├── docker-compose-prod.yml    # ✅ Produção (usa Dockerfile.prod)
└── infra/
    └── docker/
        ├── Dockerfile.dev      # ✅ Container desenvolvimento
        ├── Dockerfile.prod     # ✅ Container produção
        └── nginx.prod.conf     # ✅ Config Nginx produção
```

## 🚀 Como Usar

### Desenvolvimento
```bash
# Usar arquivos da equipe PGE
docker-compose -f docker-compose-dev.yml up

# Ou com Make
make dev
```

### Produção
```bash
# Usar arquivos da equipe PGE
docker-compose -f docker-compose-prod.yml up

# Ou com Make
make prod-deploy
```

## 🔧 Diferenças Principais

| Aspecto | Desenvolvimento | Produção |
|---------|----------------|----------|
| **Dockerfile** | `Dockerfile.dev` | `Dockerfile.prod` |
| **Servidor** | Vite dev server | Nginx |
| **Hot Reload** | ✅ Sim | ❌ Não |
| **Build** | ❌ Não | ✅ Otimizado |
| **Porta Host** | 3001 | 3001 |
| **Porta Container** | 3000 | 3000 |
| **Volumes** | Código fonte | Apenas build |

## 🌐 Rede Docker

Ambos os ambientes usam a rede externa `plataforma`:

```bash
# Criar rede (apenas uma vez)
docker network create plataforma

# Verificar rede
docker network ls | grep plataforma
```

## 📝 Configurações

### Desenvolvimento
- **Env File**: `./infra/.env/.env.dev`
- **Backend URL**: `http://backend:8000` (nome do serviço)
- **Debug**: Ativo
- **Mock Auth**: Falso (usa backend real)

### Produção
- **Env File**: `./infra/.env/.env.prod`
- **Backend URL**: `https://plataforma.sc.gov.br`
- **Debug**: Inativo
- **Build Args**: Otimizações ativas

## 🎯 Resultado Final

✅ **Estrutura limpa e organizada**
✅ **Separação clara dev/prod**
✅ **Compatível com padrão da equipe PGE**
✅ **Arquivos desnecessários removidos**
✅ **Documentação completa**

Os 3 arquivos Docker agora estão organizados e cada um tem uma função específica e clara!