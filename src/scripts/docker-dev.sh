#!/bin/bash

# Script para desenvolvimento com Docker
# Facilita comandos comuns do Docker Compose

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para logs coloridos
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
}

# Verificar se Docker está rodando
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        error "Docker não está rodando. Inicie o Docker e tente novamente."
        exit 1
    fi
}

# Verificar se arquivo .env existe
check_env() {
    if [ ! -f ./infra/.env/.env.dev ]; then
        warn "Arquivo ./infra/.env/.env.dev não encontrado. Criando estrutura..."
        mkdir -p ./infra/.env/
        cp .env.example ./infra/.env/.env.dev 2>/dev/null || echo "# Configure as variáveis necessárias" > ./infra/.env/.env.dev
        log "Arquivo ./infra/.env/.env.dev criado. Ajuste as configurações se necessário."
    fi
}

# Comandos disponíveis
case "${1}" in
    "up"|"start")
        log "Iniciando ambiente de desenvolvimento..."
        check_docker
        check_env
        docker-compose -f docker-compose-dev.yml up -d
        log "Ambiente iniciado! Acesse http://localhost:3001"
        ;;
    
    "down"|"stop")
        log "Parando ambiente de desenvolvimento..."
        docker-compose -f docker-compose-dev.yml down
        log "Ambiente parado."
        ;;
    
    "restart")
        log "Reiniciando ambiente de desenvolvimento..."
        docker-compose -f docker-compose-dev.yml restart
        log "Ambiente reiniciado."
        ;;
    
    "logs")
        if [ -n "${2}" ]; then
            docker-compose -f docker-compose-dev.yml logs -f "${2}"
        else
            docker-compose -f docker-compose-dev.yml logs -f
        fi
        ;;
    
    "build")
        log "Fazendo build das imagens..."
        docker-compose -f docker-compose-dev.yml build --no-cache
        log "Build concluído."
        ;;
    
    "clean")
        warn "Isso irá remover todos os containers, volumes e imagens. Continuar? (y/N)"
        read -r response
        if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
            log "Limpando ambiente Docker..."
            docker-compose -f docker-compose-dev.yml down -v --remove-orphans
            docker system prune -af --volumes
            log "Limpeza concluída."
        else
            log "Operação cancelada."
        fi
        ;;
    
    "shell"|"bash")
        service="${2:-frontend}"
        log "Abrindo shell no container ${service}..."
        docker-compose -f docker-compose-dev.yml exec "${service}" /bin/sh
        ;;
    
    "install")
        log "Instalando dependências no container frontend..."
        docker-compose -f docker-compose-dev.yml exec frontend npm install
        log "Dependências instaladas."
        ;;
    
    "test")
        log "Executando testes no container frontend..."
        docker-compose -f docker-compose-dev.yml exec frontend npm test
        ;;
    
    "lint")
        log "Executando linting no container frontend..."
        docker-compose -f docker-compose-dev.yml exec frontend npm run lint
        ;;
    
    "status")
        log "Status dos containers:"
        docker-compose -f docker-compose-dev.yml ps
        log ""
        log "Uso de recursos:"
        docker stats --no-stream
        ;;
    
    "backup")
        log "Fazendo backup do banco de dados..."
        mkdir -p ./backups
        docker-compose -f docker-compose-dev.yml exec db pg_dump -U plataforma plataforma > "./backups/backup_$(date +%Y%m%d_%H%M%S).sql"
        log "Backup salvo em ./backups/"
        ;;
    
    "help"|*)
        log "Script de desenvolvimento Docker para PGE Plataforma"
        echo ""
        echo "Uso: $0 [comando]"
        echo ""
        echo "Comandos disponíveis:"
        echo "  up, start     - Inicia o ambiente de desenvolvimento"
        echo "  down, stop    - Para o ambiente de desenvolvimento"
        echo "  restart       - Reinicia todos os containers"
        echo "  logs [service]- Mostra logs (opcionalmente de um serviço específico)"
        echo "  build         - Faz build de todas as imagens"
        echo "  clean         - Remove todos os containers, volumes e imagens"
        echo "  shell [service] - Abre shell no container (padrão: frontend)"
        echo "  install       - Instala dependências no frontend"
        echo "  test          - Executa testes no frontend"
        echo "  lint          - Executa linting no frontend"
        echo "  status        - Mostra status dos containers"
        echo "  backup        - Faz backup do banco de dados"
        echo "  help          - Mostra esta ajuda"
        echo ""
        echo "Exemplos:"
        echo "  $0 up                 - Inicia ambiente"
        echo "  $0 logs frontend      - Mostra logs do frontend"
        echo "  $0 shell backend      - Abre shell no backend"
        ;;
esac