/**
 * Custom Hook for API Integration
 * Hook personalizado para integração com a API Python
 */

import { useState, useCallback } from 'react';
import { apiService, DjangoApiResponse } from '../services/ApiService';
import { useAuth } from '../contexts/AuthContext';

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface UseApiReturn<T> extends UseApiState<T> {
  execute: (...args: any[]) => Promise<T | null>;
  reset: () => void;
}

/**
 * Hook genérico para chamadas à API
 */
export function useApi<T = any>(
  apiFunction: (...args: any[]) => Promise<DjangoApiResponse<T>>
): UseApiReturn<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  const { logout } = useAuth();

  const execute = useCallback(
    async (...args: any[]): Promise<T | null> => {
      setState(prev => ({ ...prev, loading: true, error: null }));

      try {
        const response = await apiFunction(...args);

        if (!response.error && (response.data || response.results)) {
          const data = response.data || response.results;
          setState({
            data,
            loading: false,
            error: null,
          });
          return data;
        } else {
          // Se erro de autenticação, fazer logout
          if (response.status === 'UNAUTHORIZED' || response.status?.includes('401')) {
            console.warn('Token inválido detectado, fazendo logout...');
            await logout();
          }

          setState({
            data: null,
            loading: false,
            error: response.error || response.detail || 'Erro desconhecido',
          });
          return null;
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Erro de comunicação';
        setState({
          data: null,
          loading: false,
          error: errorMessage,
        });
        return null;
      }
    },
    [apiFunction, logout]
  );

  const reset = useCallback(() => {
    setState({
      data: null,
      loading: false,
      error: null,
    });
  }, []);

  return {
    ...state,
    execute,
    reset,
  };
}

/**
 * Hooks específicos para diferentes endpoints
 */

// Pautas
export function usePautas() {
  return useApi(apiService.getPautas.bind(apiService));
}

export function usePautaById() {
  return useApi(apiService.getPautaById.bind(apiService));
}

// Documentos
export function useDocuments() {
  return useApi(apiService.getDocuments.bind(apiService));
}

export function useDocumentUpload() {
  return useApi(apiService.uploadDocument.bind(apiService));
}

// Miner
export function useMinerSearch() {
  return useApi(apiService.searchMiner.bind(apiService));
}

// IA PGE
export function useIAQuery() {
  return useApi(apiService.askIA.bind(apiService));
}

// Pareceres Jurídicos
export function usePareceres() {
  return useApi(apiService.getPareceres.bind(apiService));
}

export function useCreateParecer() {
  return useApi(apiService.createParecer.bind(apiService));
}

// Atos Normativos
export function useAtosNormativos() {
  return useApi(apiService.getAtosNormativos.bind(apiService));
}

export function useCreateAtoNormativo() {
  return useApi(apiService.createAtoNormativo.bind(apiService));
}

// Usuários
export function useUserGroups() {
  return useApi(apiService.getUserGroups.bind(apiService));
}

export function useUserAdmin() {
  return useApi(apiService.isUserAdmin.bind(apiService));
}

// Health Check
export function useHealthCheck() {
  return useApi(apiService.healthCheck.bind(apiService));
}

/**
 * Hook para múltiplas chamadas simultâneas
 */
export function useMultipleApi<T extends Record<string, any>>(
  apiFunctions: {
    [K in keyof T]: (...args: any[]) => Promise<DjangoApiResponse<T[K]>>;
  }
) {
  const [state, setState] = useState<{
    data: Partial<T>;
    loading: Record<keyof T, boolean>;
    errors: Partial<Record<keyof T, string>>;
  }>({
    data: {},
    loading: {} as Record<keyof T, boolean>,
    errors: {},
  });

  const execute = useCallback(
    async (requests: {
      [K in keyof T]?: Parameters<typeof apiFunctions[K]>;
    }): Promise<Partial<T>> => {
      const keys = Object.keys(requests) as (keyof T)[];
      
      // Inicializar loading states
      const initialLoading = keys.reduce((acc, key) => {
        acc[key] = true;
        return acc;
      }, {} as Record<keyof T, boolean>);

      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, ...initialLoading },
        errors: {},
      }));

      const results: Partial<T> = {};
      const errors: Partial<Record<keyof T, string>> = {};

      // Executar todas as chamadas simultaneamente
      await Promise.allSettled(
        keys.map(async (key) => {
          try {
            const args = requests[key] || [];
            const response = await apiFunctions[key](...args);

            if (!response.error && (response.data || response.results)) {
              results[key] = response.data || response.results;
            } else {
              errors[key] = response.error || response.detail || 'Erro desconhecido';
            }
          } catch (error) {
            errors[key] = error instanceof Error ? error.message : 'Erro de comunicação';
          }
        })
      );

      // Finalizar loading states
      const finalLoading = keys.reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {} as Record<keyof T, boolean>);

      setState(prev => ({
        data: { ...prev.data, ...results },
        loading: { ...prev.loading, ...finalLoading },
        errors: { ...prev.errors, ...errors },
      }));

      return results;
    },
    [apiFunctions]
  );

  const reset = useCallback(() => {
    setState({
      data: {},
      loading: {} as Record<keyof T, boolean>,
      errors: {},
    });
  }, []);

  return {
    ...state,
    execute,
    reset,
  };
}

/**
 * Hook para paginação
 */
export function usePaginatedApi<T>(
  apiFunction: (page: number, pageSize: number, ...args: any[]) => Promise<DjangoApiResponse<{
    results: T[];
    count: number;
    next?: string;
    previous?: string;
  }>>
) {
  const [state, setState] = useState({
    items: [] as T[],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
    loading: false,
    error: null as string | null,
  });

  const loadPage = useCallback(
    async (page: number, pageSize?: number, ...args: any[]) => {
      setState(prev => ({ ...prev, loading: true, error: null }));

      try {
        const response = await apiFunction(page, pageSize || state.pageSize, ...args);

        if (response.success && response.data) {
          setState(prev => ({
            ...prev,
            items: response.data!.items,
            total: response.data!.total,
            page: response.data!.page,
            pageSize: response.data!.pageSize,
            totalPages: response.data!.totalPages,
            loading: false,
            error: null,
          }));
        } else {
          setState(prev => ({
            ...prev,
            loading: false,
            error: response.error || 'Erro ao carregar dados',
          }));
        }
      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: error instanceof Error ? error.message : 'Erro de comunicação',
        }));
      }
    },
    [apiFunction, state.pageSize]
  );

  const nextPage = useCallback(() => {
    if (state.page < state.totalPages) {
      loadPage(state.page + 1);
    }
  }, [state.page, state.totalPages, loadPage]);

  const prevPage = useCallback(() => {
    if (state.page > 1) {
      loadPage(state.page - 1);
    }
  }, [state.page, loadPage]);

  const goToPage = useCallback(
    (page: number) => {
      if (page >= 1 && page <= state.totalPages) {
        loadPage(page);
      }
    },
    [state.totalPages, loadPage]
  );

  return {
    ...state,
    loadPage,
    nextPage,
    prevPage,
    goToPage,
    hasNextPage: state.page < state.totalPages,
    hasPrevPage: state.page > 1,
  };
}

export default useApi;