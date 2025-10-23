/**
 * API Service for Python Backend Integration
 * Serviço de API para integração com backend Python da PGE-SC
 */

import { config } from '../config/environment';

// Interfaces para comunicação com backend Django
export interface DjangoApiResponse<T = any> {
  // Django REST Framework response format
  results?: T;
  data?: T;
  detail?: string;
  error?: string;
  message?: string;
  status?: string;
  count?: number;
  next?: string;
  previous?: string;
}

export interface LoginRequest {
  username: string;  // Django auth usa 'username' por padrão
  password: string;
}

export interface LoginResponse {
  user: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    is_active: boolean;
    is_staff: boolean;
    is_superuser: boolean;
    last_login?: string;
    date_joined: string;
    groups: Array<{
      id: number;
      name: string;
    }>;
  };
  token?: string;
  refresh?: string;
  access?: string;
  expires_at?: string;
}

// Django Token Authentication não usa refresh tokens por padrão
// Se precisar implementar, considere usar JWT com SimpleJWT

export interface ValidateTokenRequest {
  token: string;
}

export interface ValidateTokenResponse {
  valid: boolean;
  user?: LoginResponse['user'];
}

class ApiService {
  private baseUrl: string;
  private timeout: number;
  private retryAttempts: number;
  private authToken: string | null = null;

  constructor() {
    this.baseUrl = config.api.baseUrl;
    this.timeout = config.api.timeout;
    this.retryAttempts = config.api.retryAttempts;

    if (config.app.debug) {
      console.log('🔧 ApiService inicializado:', {
        baseUrl: this.baseUrl,
        timeout: this.timeout,
        retryAttempts: this.retryAttempts
      });
    }
  }

  /**
   * Define o token de autenticação para todas as requisições
   */
  setAuthToken(token: string | null): void {
    this.authToken = token;
  }

  /**
   * Método genérico para fazer requisições HTTP para Django
   */
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    retry: number = 0
  ): Promise<DjangoApiResponse<T>> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      
      // Headers padrão
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
      };

      // Adicionar token de autenticação se disponível (Django Token Authentication)
      if (this.authToken) {
        headers['Authorization'] = `Token ${this.authToken}`;
      }

      // Configurar timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json().catch(() => ({}));

      // Verificar se a resposta foi bem-sucedida
      if (!response.ok) {
        return {
          error: data.detail || data.error || data.message || `HTTP ${response.status}: ${response.statusText}`,
          status: `HTTP_${response.status}`,
          ...data
        };
      }

      return {
        status: 'success',
        ...data
      };

    } catch (error) {
      console.error(`Erro na requisição para ${endpoint}:`, error);

      // Tentar novamente em caso de erro de rede
      if (retry < this.retryAttempts && this.isRetryableError(error)) {
        console.log(`Tentativa ${retry + 1}/${this.retryAttempts} para ${endpoint}`);
        await this.delay(1000 * (retry + 1)); // Backoff exponencial
        return this.makeRequest(endpoint, options, retry + 1);
      }

      return {
        error: this.getErrorMessage(error),
        status: 'NETWORK_ERROR'
      };
    }
  }

  /**
   * Autentica usuário no backend Django
   */
  async login(email: string, password: string): Promise<DjangoApiResponse<LoginResponse>> {
    // Extrair username do email (tudo antes do @)
    const username = email.split('@')[0];
    const loginData: LoginRequest = { username, password };

    const response = await this.makeRequest<LoginResponse>('/api/v1/auth/login/', {
      method: 'POST',
      body: JSON.stringify(loginData),
    });

    // Se o login foi bem-sucedido, armazenar o token
    if (response.status === 'success' && (response.data?.token || response.data?.access)) {
      const token = response.data?.token || response.data?.access;
      if (token) {
        this.setAuthToken(token);
      }
    }

    return response;
  }

  /**
   * Valida token de acesso
   */
  async validateToken(token: string): Promise<DjangoApiResponse<ValidateTokenResponse>> {
    // Para Django, validamos fazendo uma requisição autenticada para /auth/user/
    return this.makeRequest<ValidateTokenResponse>('/api/v1/auth/user/', {
      method: 'GET',
      headers: {
        'Authorization': `Token ${token}`,
      },
    });
  }

  /**
   * Renova token de acesso (Django Token Authentication não expira por padrão)
   * Se precisar de refresh tokens, considere usar Django SimpleJWT
   */
  async refreshToken(refreshToken: string): Promise<DjangoApiResponse<any>> {
    // Por enquanto, apenas retornar o token atual como válido
    // Em produção, implementar com JWT se necessário
    return {
      status: 'success',
      data: {
        token: this.authToken,
        expires_at: null // Tokens Django não expiram por padrão
      }
    };
  }

  /**
   * Realiza logout no backend Django
   */
  async logout(): Promise<DjangoApiResponse<void>> {
    const response = await this.makeRequest<void>('/api/v1/auth/logout/', {
      method: 'POST',
    });

    // Limpar token local independentemente do resultado
    this.setAuthToken(null);

    return response;
  }

  /**
   * Busca dados do usuário atual
   */
  async getCurrentUser(): Promise<DjangoApiResponse<LoginResponse['user']>> {
    return this.makeRequest<LoginResponse['user']>('/api/v1/auth/user/', {
      method: 'GET',
    });
  }

  /**
   * Busca usuário por username
   */
  async getUserByUsername(username: string): Promise<DjangoApiResponse<LoginResponse['user']>> {
    return this.makeRequest<LoginResponse['user']>(`/api/v1/users/${encodeURIComponent(username)}/`, {
      method: 'GET',
    });
  }

  /**
   * Busca grupos do usuário
   */
  async getUserGroups(username: string): Promise<DjangoApiResponse<string[]>> {
    return this.makeRequest<string[]>(`/api/v1/users/${encodeURIComponent(username)}/groups/`, {
      method: 'GET',
    });
  }

  /**
   * Verifica se usuário é administrador
   */
  async isUserAdmin(username: string): Promise<DjangoApiResponse<boolean>> {
    return this.makeRequest<boolean>(`/api/v1/users/${encodeURIComponent(username)}/is-admin/`, {
      method: 'GET',
    });
  }

  /**
   * Endpoints para as ferramentas específicas
   */

  // Pautas
  async getPautas(filters?: any): Promise<DjangoApiResponse<any[]>> {
    const queryParams = filters ? `?${new URLSearchParams(filters).toString()}` : '';
    return this.makeRequest<any[]>(`/api/v1/pautas/${queryParams}`, {
      method: 'GET',
    });
  }

  async getPautaById(id: string): Promise<DjangoApiResponse<any>> {
    return this.makeRequest<any>(`/api/v1/pautas/${id}/`, {
      method: 'GET',
    });
  }

  // Documentos
  async getDocuments(filters?: any): Promise<DjangoApiResponse<any[]>> {
    const queryParams = filters ? `?${new URLSearchParams(filters).toString()}` : '';
    return this.makeRequest<any[]>(`/api/v1/documents/${queryParams}`, {
      method: 'GET',
    });
  }

  async uploadDocument(file: File, metadata?: any): Promise<DjangoApiResponse<any>> {
    const formData = new FormData();
    formData.append('file', file);
    
    if (metadata) {
      formData.append('metadata', JSON.stringify(metadata));
    }

    return this.makeRequest<any>('/api/v1/documents/upload/', {
      method: 'POST',
      body: formData,
      headers: {
        // Remover Content-Type para permitir boundary automático do FormData
        'Content-Type': undefined as any,
      },
    });
  }

  // Miner (Mineração de dados)
  async searchMiner(query: string, filters?: any): Promise<DjangoApiResponse<any[]>> {
    const searchData = { query, ...filters };
    
    return this.makeRequest<any[]>('/api/v1/miner/search/', {
      method: 'POST',
      body: JSON.stringify(searchData),
    });
  }

  // IA PGE
  async askIA(question: string, context?: any): Promise<DjangoApiResponse<any>> {
    const iaData = { question, context };
    
    return this.makeRequest<any>('/api/v1/ia/ask/', {
      method: 'POST',
      body: JSON.stringify(iaData),
    });
  }

  // Pareceres Jurídicos
  async getPareceres(filters?: any): Promise<DjangoApiResponse<any[]>> {
    const queryParams = filters ? `?${new URLSearchParams(filters).toString()}` : '';
    return this.makeRequest<any[]>(`/api/v1/pareceres/${queryParams}`, {
      method: 'GET',
    });
  }

  async createParecer(parecer: any): Promise<DjangoApiResponse<any>> {
    return this.makeRequest<any>('/api/v1/pareceres/', {
      method: 'POST',
      body: JSON.stringify(parecer),
    });
  }

  // Atos Normativos
  async getAtosNormativos(filters?: any): Promise<DjangoApiResponse<any[]>> {
    const queryParams = filters ? `?${new URLSearchParams(filters).toString()}` : '';
    return this.makeRequest<any[]>(`/api/v1/atos-normativos/${queryParams}`, {
      method: 'GET',
    });
  }

  async createAtoNormativo(ato: any): Promise<DjangoApiResponse<any>> {
    return this.makeRequest<any>('/api/v1/atos-normativos/', {
      method: 'POST',
      body: JSON.stringify(ato),
    });
  }

  // Métodos utilitários privados

  /**
   * Verifica se um erro pode ser resolvido com nova tentativa
   */
  private isRetryableError(error: any): boolean {
    if (error.name === 'AbortError') return false; // Timeout não deve ser repetido
    if (error.name === 'TypeError' && error.message.includes('fetch')) return true; // Erro de rede
    return false;
  }

  /**
   * Extrai mensagem de erro de forma consistente
   */
  private getErrorMessage(error: any): string {
    if (error.name === 'AbortError') {
      return 'Timeout na requisição - verifique sua conexão com a internet';
    }
    
    if (error.message) {
      return error.message;
    }
    
    return 'Erro desconhecido na comunicação com o servidor';
  }

  /**
   * Delay para retry com backoff
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Health check do backend Django
   */
  async healthCheck(): Promise<DjangoApiResponse<{ status: string; timestamp?: string }>> {
    return this.makeRequest<{ status: string; timestamp?: string }>('/api/v1/health_check/execucao/', {
      method: 'GET',
    });
  }
}

// Singleton instance
export const apiService = new ApiService();
export default apiService;