# Makefile para PGE Plataforma
# Facilita comandos comuns de desenvolvimento e produção

.PHONY: help dev prod install clean build test lint format docker-build docker-clean

# Variáveis
DOCKER_DEV_SCRIPT = ./scripts/docker-dev.sh
DOCKER_PROD_SCRIPT = ./scripts/docker-prod.sh

# Comando padrão
help: ## Mostra esta ajuda
	@echo "PGE Plataforma - Comandos disponíveis:"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'
	@echo ""
	@echo "Para mais detalhes, consulte docs/DOCKER_SETUP.md"

# Comandos de desenvolvimento
dev: ## Inicia ambiente de desenvolvimento
	@echo "🚀 Iniciando ambiente de desenvolvimento..."
	@$(DOCKER_DEV_SCRIPT) up

dev-stop: ## Para ambiente de desenvolvimento  
	@echo "⏹️  Parando ambiente de desenvolvimento..."
	@$(DOCKER_DEV_SCRIPT) down

dev-restart: ## Reinicia ambiente de desenvolvimento
	@echo "🔄 Reiniciando ambiente de desenvolvimento..."
	@$(DOCKER_DEV_SCRIPT) restart

dev-logs: ## Mostra logs do ambiente de desenvolvimento
	@$(DOCKER_DEV_SCRIPT) logs

dev-status: ## Mostra status dos containers
	@$(DOCKER_DEV_SCRIPT) status

dev-shell: ## Abre shell no container frontend
	@$(DOCKER_DEV_SCRIPT) shell frontend

dev-shell-backend: ## Abre shell no container backend
	@$(DOCKER_DEV_SCRIPT) shell backend

dev-install: ## Instala dependências no container frontend
	@echo "📦 Instalando dependências..."
	@$(DOCKER_DEV_SCRIPT) install

dev-clean: ## Remove todos os containers e volumes
	@echo "🧹 Limpando ambiente Docker..."
	@$(DOCKER_DEV_SCRIPT) clean

# Comandos de produção
prod-deploy: ## Faz deploy de produção
	@echo "🚀 Fazendo deploy de produção..."
	@$(DOCKER_PROD_SCRIPT) deploy

prod-update: ## Atualiza aplicação em produção
	@echo "🔄 Atualizando produção..."
	@$(DOCKER_PROD_SCRIPT) update

prod-stop: ## Para ambiente de produção
	@echo "⏹️  Parando produção..."
	@$(DOCKER_PROD_SCRIPT) stop

prod-status: ## Mostra status de produção
	@$(DOCKER_PROD_SCRIPT) status

prod-logs: ## Mostra logs de produção
	@$(DOCKER_PROD_SCRIPT) logs

prod-backup: ## Faz backup do banco de produção
	@echo "💾 Fazendo backup..."
	@$(DOCKER_PROD_SCRIPT) backup

# Comandos de desenvolvimento local (sem Docker)
install: ## Instala dependências localmente
	@echo "📦 Instalando dependências..."
	@npm ci

build: ## Faz build da aplicação
	@echo "🔨 Fazendo build..."
	@npm run build

test: ## Executa testes
	@echo "🧪 Executando testes..."
	@npm test

lint: ## Executa linting
	@echo "🔍 Executando linting..."
	@npm run lint

lint-fix: ## Corrige problemas de linting automaticamente
	@echo "🔧 Corrigindo linting..."
	@npm run lint:fix

format: ## Formata código (se Prettier configurado)
	@echo "✨ Formatando código..."
	@npx prettier --write .

type-check: ## Verifica tipos TypeScript
	@echo "🔍 Verificando tipos..."
	@npm run type-check

# Comandos Docker específicos
docker-build: ## Faz build das imagens Docker
	@echo "🔨 Fazendo build das imagens Docker..."
	@docker-compose build --no-cache

docker-build-prod: ## Faz build das imagens de produção
	@echo "🔨 Fazendo build de produção..."
	@docker-compose -f docker-compose.prod.yml build --no-cache

docker-clean: ## Remove imagens Docker não utilizadas
	@echo "🧹 Limpando imagens Docker..."
	@docker system prune -f
	@docker image prune -f

# Comandos de setup inicial
setup: ## Setup inicial do projeto
	@echo "⚙️  Configurando projeto..."
	@echo "1. Copiando arquivo de ambiente..."
	@cp .env.example .env.docker 2>/dev/null || echo ".env.docker já existe"
	@echo "2. Dando permissão aos scripts..."
	@chmod +x scripts/docker-dev.sh scripts/docker-prod.sh
	@echo "3. Instalando dependências..."
	@npm ci
	@echo "✅ Setup concluído!"
	@echo ""
	@echo "Próximos passos:"
	@echo "1. Edite .env.docker conforme necessário"
	@echo "2. Execute 'make dev' para iniciar o ambiente"

setup-prod: ## Setup inicial para produção
	@echo "⚙️  Configurando produção..."
	@echo "1. Copiando arquivo de ambiente de produção..."
	@cp .env.example .env.prod 2>/dev/null || echo ".env.prod já existe"
	@echo "2. Dando permissão aos scripts..."
	@chmod +x scripts/docker-dev.sh scripts/docker-prod.sh
	@echo "⚠️  IMPORTANTE: Configure .env.prod com valores de produção!"
	@echo "⚠️  Altere senhas, URLs e configurações sensíveis!"

# Comandos de manutenção
backup-dev: ## Faz backup do banco de desenvolvimento
	@echo "💾 Fazendo backup de desenvolvimento..."
	@$(DOCKER_DEV_SCRIPT) backup

health-check: ## Verifica saúde da aplicação
	@echo "🏥 Verificando saúde da aplicação..."
	@echo "Frontend:" 
	@curl -s http://localhost:3000/health || echo "❌ Frontend não responde"
	@echo "Backend:"
	@curl -s http://localhost:8000/api/v1/health_check/execucao/ || echo "❌ Backend não responde"

# Comandos de documentação
docs: ## Abre documentação no navegador
	@echo "📚 Abrindo documentação..."
	@open docs/DOCKER_SETUP.md 2>/dev/null || xdg-open docs/DOCKER_SETUP.md 2>/dev/null || echo "Abra manualmente: docs/DOCKER_SETUP.md"

# Comandos de debug
debug-env: ## Mostra variáveis de ambiente
	@echo "🔍 Variáveis de ambiente:"
	@docker-compose exec frontend env | grep REACT_APP || echo "Container não está rodando"

debug-network: ## Mostra informações da rede Docker
	@echo "🌐 Rede Docker:"
	@docker network ls | grep pge
	@docker network inspect pge_pge_network 2>/dev/null || echo "Rede não encontrada"

debug-volumes: ## Mostra volumes Docker
	@echo "💿 Volumes Docker:"
	@docker volume ls | grep pge

# Comandos de migração
migrate: ## Executa migrações do Django
	@echo "🗃️  Executando migrações..."
	@$(DOCKER_DEV_SCRIPT) shell backend -c "python manage.py migrate"

migrate-prod: ## Executa migrações em produção
	@echo "🗃️  Executando migrações de produção..."
	@docker-compose -f docker-compose.prod.yml exec backend python manage.py migrate

collectstatic: ## Coleta arquivos estáticos do Django
	@echo "📦 Coletando arquivos estáticos..."
	@$(DOCKER_DEV_SCRIPT) shell backend -c "python manage.py collectstatic --noinput"

# Meta comandos
quick-start: setup dev ## Setup completo e start (primeira vez)
	@echo "🎉 Ambiente pronto! Acesse http://localhost:3000"

full-reset: dev-clean setup dev ## Reset completo do ambiente
	@echo "🔄 Ambiente resetado e reiniciado!"

# Adicionar timestamp aos comandos
TIMESTAMP := $(shell date +"%Y-%m-%d %H:%M:%S")

info: ## Mostra informações do projeto
	@echo "ℹ️  PGE Plataforma - Informações"
	@echo "📅 Data/Hora: $(TIMESTAMP)"
	@echo "📂 Diretório: $(PWD)"
	@echo "🐳 Docker: $$(docker --version 2>/dev/null || echo 'Não instalado')"
	@echo "📦 Node: $$(node --version 2>/dev/null || echo 'Não instalado')"
	@echo "🔧 NPM: $$(npm --version 2>/dev/null || echo 'Não instalado')"
	@echo ""
	@echo "🔗 Links úteis:"
	@echo "   Frontend: http://localhost:3000"
	@echo "   Backend:  http://localhost:8000"
	@echo "   Admin:    http://localhost:8000/admin"
	@echo ""
	@echo "📚 Documentação: docs/DOCKER_SETUP.md"