/**
 * Connection Status Component
 * Componente para monitorar status da conexão com backend Python
 */

import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { useHealthCheck } from '../hooks/useApi';
import { config } from '../config/environment';

interface ConnectionStatusProps {
  showDetails?: boolean;
  className?: string;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  showDetails = false,
  className = ''
}) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const { data: healthData, loading, error, execute: checkHealth } = useHealthCheck();

  // Monitorar status de conectividade
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Verificar saúde do backend periodicamente
  useEffect(() => {
    const checkBackendHealth = async () => {
      if (isOnline) {
        try {
          await checkHealth();
          setLastCheck(new Date());
        } catch (err) {
          console.error('Erro ao verificar saúde do backend:', err);
        }
      }
    };

    // Verificação inicial
    checkBackendHealth();

    // Verificar a cada 2 minutos
    const interval = setInterval(checkBackendHealth, 2 * 60 * 1000);

    return () => clearInterval(interval);
  }, [isOnline, checkHealth]);

  const getConnectionStatus = () => {
    if (!isOnline) {
      return {
        status: 'offline' as const,
        message: 'Sem conexão com a internet',
        color: 'destructive' as const,
        icon: WifiOff
      };
    }

    if (loading) {
      return {
        status: 'checking' as const,
        message: 'Verificando conexão...',
        color: 'secondary' as const,
        icon: Wifi
      };
    }

    if (error || !healthData) {
      return {
        status: 'error' as const,
        message: 'Erro de conexão com o servidor',
        color: 'destructive' as const,
        icon: AlertCircle
      };
    }

    return {
      status: 'online' as const,
      message: 'Conectado ao servidor',
      color: 'success' as const,
      icon: CheckCircle
    };
  };

  const connectionInfo = getConnectionStatus();
  const Icon = connectionInfo.icon;

  const handleRetryConnection = async () => {
    if (isOnline) {
      await checkHealth();
      setLastCheck(new Date());
    }
  };

  if (!showDetails) {
    // Versão compacta - apenas o badge
    return (
      <div className={className}>
        <Badge 
          variant={connectionInfo.color === 'success' ? 'default' : 'destructive'}
          className="flex items-center gap-1"
        >
          <Icon className="w-3 h-3" />
          <span className="hidden sm:inline">{connectionInfo.message}</span>
        </Badge>
      </div>
    );
  }

  // Versão detalhada
  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon 
            className={`w-5 h-5 ${
              connectionInfo.status === 'online' 
                ? 'text-green-500' 
                : connectionInfo.status === 'checking'
                ? 'text-yellow-500'
                : 'text-red-500'
            }`}
          />
          <span className="font-medium">{connectionInfo.message}</span>
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={handleRetryConnection}
          disabled={loading}
        >
          {loading ? 'Verificando...' : 'Verificar'}
        </Button>
      </div>

      {/* Informações detalhadas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
        <div>
          <div className="font-medium text-foreground mb-1">Backend</div>
          <div>{config.api.baseUrl}</div>
          {healthData && (
            <div className="text-xs mt-1">
              Servidor: {healthData.status}
            </div>
          )}
        </div>

        <div>
          <div className="font-medium text-foreground mb-1">Última verificação</div>
          <div>
            {lastCheck 
              ? lastCheck.toLocaleString('pt-BR')
              : 'Nunca verificado'
            }
          </div>
          {healthData?.timestamp && (
            <div className="text-xs mt-1">
              Servidor: {new Date(healthData.timestamp).toLocaleString('pt-BR')}
            </div>
          )}
        </div>
      </div>

      {/* Alertas de erro */}
      {connectionInfo.status === 'error' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {config.features.mockAuthForDevelopment ? (
              <>
                Não foi possível conectar ao backend Python. 
                Verificar se o servidor está rodando em <code>{config.api.baseUrl}</code>.
                <br />
                <span className="text-xs mt-1 block">
                  Modo de desenvolvimento ativo - algumas funcionalidades usarão dados simulados.
                </span>
              </>
            ) : (
              <>
                Falha na comunicação com o servidor. 
                Algumas funcionalidades podem estar indisponíveis.
              </>
            )}
          </AlertDescription>
        </Alert>
      )}

      {connectionInfo.status === 'online' && healthData && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Conexão estabelecida com sucesso. Todos os serviços estão operacionais.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default ConnectionStatus;