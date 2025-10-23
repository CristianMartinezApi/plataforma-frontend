#!/bin/bash

# Script para produção com Docker
# Gerencia deploy e operações de produção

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

# Verificar se arquivo .env.prod existe
check_env() {
    if [ ! -f ./infra/.env/.env.prod ]; then
        error "Arquivo ./infra/.env/.env.prod não encontrado. Crie o arquivo com as configurações de produção."
        error "Use ./infra/.env/.env.dev como base e ajuste para produção."
        exit 1
    fi
}

# Verificar se está no ambiente correto
check_production() {
    warn "Você está executando comandos de PRODUÇÃO!"
    warn "Certifique-se de que está no ambiente correto."
    echo ""
    echo "Continuar? (digite 'CONFIRMO' para continuar)"
    read -r response
    if [[ "$response" != "CONFIRMO" ]]; then
        log "Operação cancelada."
        exit 0
    fi
}

# Comandos disponíveis
case "${1}" in
    "deploy")
        log "Iniciando deploy de produção..."
        check_production
        check_docker
        check_env
        
        # Build e deploy
        log "Fazendo build das imagens..."
        docker-compose -f docker-compose-prod.yml build --no-cache
        
        log "Iniciando containers de produção..."
        docker-compose -f docker-compose-prod.yml up -d
        
        log "Aguardando containers ficarem saudáveis..."
        sleep 30
        
        log "Verificando status dos containers..."
        docker-compose -f docker-compose-prod.yml ps
        
        log "Deploy concluído!"
        log "Aplicação disponível em: https://plataforma.sc.gov.br"
        ;;
    
    "stop")
        log "Parando ambiente de produção..."
        check_production
        docker-compose -f docker-compose-prod.yml down
        log "Ambiente parado."
        ;;
    
    "restart")
        log "Reiniciando ambiente de produção..."
        check_production
        docker-compose -f docker-compose-prod.yml restart
        log "Ambiente reiniciado."
        ;;
    
    "logs")
        service="${2:-}"
        if [ -n "${service}" ]; then
            docker-compose -f docker-compose-prod.yml logs -f "${service}"
        else
            docker-compose -f docker-compose-prod.yml logs -f
        fi
        ;;
    
    "status")
        log "Status dos containers de produção:"
        docker-compose -f docker-compose-prod.yml ps
        log ""
        log "Health checks:"
        docker-compose -f docker-compose-prod.yml exec frontend curl -f http://localhost:3000/health || echo "Frontend: UNHEALTHY"
        docker-compose -f docker-compose-prod.yml exec backend curl -f http://localhost:8000/api/v1/health_check/execucao/ || echo "Backend: UNHEALTHY"
        log ""
        log "Uso de recursos:"
        docker stats --no-stream
        ;;
    
    "backup")
        log "Fazendo backup do banco de produção..."
        mkdir -p ./backups/prod
        timestamp=$(date +%Y%m%d_%H%M%S)
        backup_file="./backups/prod/prod_backup_${timestamp}.sql"
        
        docker-compose -f docker-compose.prod.yml exec -T db pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" > "${backup_file}"
        
        # Comprimir backup
        gzip "${backup_file}"
        
        log "Backup salvo em ${backup_file}.gz"
        
        # Manter apenas os 7 backups mais recentes
        find ./backups/prod -name "*.sql.gz" -type f -mtime +7 -delete
        log "Backups antigos removidos (mantidos últimos 7 dias)."
        ;;
    
    "restore")
        if [ -z "${2}" ]; then
            error "Especifique o arquivo de backup para restaurar."
            error "Uso: $0 restore <arquivo_backup>"
            exit 1
        fi
        
        backup_file="${2}"
        if [ ! -f "${backup_file}" ]; then
            error "Arquivo de backup não encontrado: ${backup_file}"
            exit 1
        fi
        
        warn "ATENÇÃO: Isso irá SUBSTITUIR todos os dados do banco de produção!"
        check_production
        
        log "Restaurando backup: ${backup_file}"
        
        # Se arquivo está comprimido, descomprimir temporariamente
        if [[ "${backup_file}" == *.gz ]]; then
            temp_file="/tmp/restore_$(date +%s).sql"
            gunzip -c "${backup_file}" > "${temp_file}"
            backup_file="${temp_file}"
        fi
        
        # Restaurar backup
        docker-compose -f docker-compose.prod.yml exec -T db psql -U "${POSTGRES_USER}" "${POSTGRES_DB}" < "${backup_file}"
        
        # Limpar arquivo temporário se foi criado
        if [[ "${backup_file}" == /tmp/restore_* ]]; then
            rm "${backup_file}"
        fi
        
        log "Backup restaurado com sucesso."
        ;;
    
    "update")
        log "Atualizando aplicação de produção..."
        check_production
        
        # Pull do código mais recente
        log "Atualizando código..."
        git pull origin main
        
        # Build das novas imagens
        log "Fazendo build das novas imagens..."
        docker-compose -f docker-compose.prod.yml build --no-cache
        
        # Deploy com zero downtime
        log "Fazendo deploy com zero downtime..."
        docker-compose -f docker-compose.prod.yml up -d --no-deps frontend backend
        
        log "Aguardando containers ficarem saudáveis..."
        sleep 30
        
        # Verificar se tudo está funcionando
        log "Verificando health checks..."
        if docker-compose -f docker-compose.prod.yml exec frontend curl -f http://localhost/health && \
           docker-compose -f docker-compose.prod.yml exec backend curl -f http://localhost:8000/api/v1/health_check/execucao/; then
            log "Atualização concluída com sucesso!"
        else
            error "Problemas detectados após atualização. Verifique os logs."
            exit 1
        fi
        ;;
    
    "rollback")
        log "Fazendo rollback para versão anterior..."
        check_production
        
        # Aqui você implementaria a lógica de rollback
        # Por exemplo, usando tags de imagem Docker ou commits Git
        
        warn "Funcionalidade de rollback não implementada ainda."
        warn "Para rollback manual:"
        echo "1. git checkout <commit_anterior>"
        echo "2. $0 update"
        ;;
    
    "shell")
        service="${2:-frontend}"
        log "Abrindo shell no container ${service} de produção..."
        docker-compose -f docker-compose.prod.yml exec "${service}" /bin/sh
        ;;
    
    "help"|*)
        log "Script de produção Docker para PGE Plataforma"
        echo ""
        echo "Uso: $0 [comando]"
        echo ""
        echo "Comandos disponíveis:"
        echo "  deploy        - Faz deploy completo de produção"
        echo "  stop          - Para ambiente de produção"
        echo "  restart       - Reinicia containers de produção"
        echo "  logs [service]- Mostra logs de produção"
        echo "  status        - Mostra status e health checks"
        echo "  backup        - Faz backup do banco de produção"
        echo "  restore <file>- Restaura backup do banco"
        echo "  update        - Atualiza aplicação (zero downtime)"
        echo "  rollback      - Faz rollback para versão anterior"
        echo "  shell [service] - Abre shell no container"
        echo "  help          - Mostra esta ajuda"
        echo ""
        echo "ATENÇÃO: Todos os comandos requerem confirmação para produção!"
        echo ""
        echo "Exemplos:"
        echo "  $0 deploy                           - Deploy completo"
        echo "  $0 backup                           - Backup do banco"
        echo "  $0 restore ./backups/backup.sql.gz - Restaurar backup"
        echo "  $0 logs backend                     - Logs do backend"
        ;;
esac