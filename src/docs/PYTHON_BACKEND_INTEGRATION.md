# Integração com Backend Django

## Visão Geral

A plataforma PGE foi integrada com um backend Django que fornece APIs para autenticação LDAP/Active Directory, gerenciamento de usuários e funcionalidades específicas das ferramentas. Esta documentação explica como a integração funciona e como configurá-la.

## Arquitetura

```
┌─────────────────┐    HTTP/HTTPS    ┌──────────────────┐
│                 │ ◄────────────► │                  │
│  Frontend React │                │  Backend Django  │
│                 │                │                  │
└─────────────────┘                └──────────────────┘
        │                                    │
        │                                    ▼
        ▼                          ┌──────────────────┐
┌─────────────────┐                │   LDAP/AD + DB   │
│   LocalStorage  │                │  172.26.16.3     │
│                 │                │  PostgreSQL      │
└─────────────────┘                └──────────────────┘
```

## Configuração

### Variáveis de Ambiente

Configure as seguintes variáveis de ambiente no seu arquivo `.env`:

```bash
# Backend Django
REACT_APP_API_BASE_URL=http://localhost:8000
REACT_APP_API_TIMEOUT=30000
REACT_APP_API_RETRY_ATTEMPTS=3

# Autenticação LDAP/AD
REACT_APP_AD_ENABLED=true
REACT_APP_AD_DOMAIN=pge.sc.gov.br
REACT_APP_TOKEN_EXPIRATION_HOURS=24  # Tokens Django não expiram por padrão

# Desenvolvimento
REACT_APP_MOCK_AUTH=false  # false para usar backend Django real
NODE_ENV=development
```

### URLs do Backend

O frontend espera que o backend Python exponha as seguintes rotas:

#### Autenticação
- `POST /auth/login` - Login do usuário
- `POST /auth/validate` - Validar token
- `POST /auth/refresh` - Renovar token
- `POST /auth/logout` - Logout
- `GET /auth/me` - Dados do usuário atual

#### Usuários
- `GET /users/{email}` - Buscar usuário por email
- `GET /users/{email}/groups` - Grupos do usuário
- `GET /users/{email}/is-admin` - Verificar se é admin

#### Ferramentas Específicas
- `GET /pautas` - Listar pautas
- `GET /pautas/{id}` - Buscar pauta por ID
- `GET /documents` - Listar documentos
- `POST /documents/upload` - Upload de documentos
- `POST /miner/search` - Busca no Miner
- `POST /ia/ask` - Consulta à IA PGE
- `GET /pareceres` - Listar pareceres
- `POST /pareceres` - Criar parecer
- `GET /atos-normativos` - Listar atos normativos
- `POST /atos-normativos` - Criar ato normativo

#### Sistema
- `GET /health` - Health check do servidor

## Estrutura de Dados

### Login Request
```json
{
  "username": "joao.silva",
  "password": "senha123"
}
```

**Nota:** O frontend extrai automaticamente o username do email (parte antes do @)

### Login Response
```json
{
  "data": {
    "user": {
      "id": 1001,
      "username": "joao.silva",
      "email": "joao.silva@pge.sc.gov.br",
      "first_name": "João",
      "last_name": "Silva",
      "is_active": true,
      "is_staff": true,
      "is_superuser": false,
      "last_login": "2024-01-15T10:30:00Z",
      "date_joined": "2023-01-15T09:00:00Z",
      "groups": [
        {"id": 1, "name": "PGE_Users"},
        {"id": 2, "name": "PA_Team"}
      ]
    },
    "token": "9944b09199c62bcf9418ad846dd0e4bbdfc6ee4b",
    "expires_at": null
  }
}
```

**Nota:** Django Token Authentication não usa refresh tokens nem expira por padrão

### Padrão de Resposta da API Django

**Sucesso:**
```json
{
  "data": { /* dados específicos */ },
  "status": "success"
}
```

**Lista paginada:**
```json
{
  "results": [ /* array de itens */ ],
  "count": 100,
  "next": "http://api/endpoint/?page=2",
  "previous": null
}
```

**Erro:**
```json
{
  "error": "Mensagem de erro",
  "detail": "Detalhes específicos",
  "status": "HTTP_400"
}
```

## Uso nos Componentes

### Hook useApi

O hook `useApi` facilita a integração com a API:

```typescript
import { useApi } from '../hooks/useApi';
import { apiService } from '../services/ApiService';

function MeuComponente() {
  const { data, loading, error, execute } = useApi(apiService.getPautas);
  
  useEffect(() => {
    execute({ filtro: 'valor' });
  }, [execute]);

  if (loading) return <div>Carregando...</div>;
  if (error) return <div>Erro: {error}</div>;
  
  return (
    <div>
      {/* data pode ser um array direto ou estar em results para listas paginadas */}
      {(data || []).map(item => (
        <div key={item.id}>{item.nome}</div>
      ))}
    </div>
  );
}
```

### Hooks Específicos

```typescript
import { 
  usePautas, 
  useDocuments, 
  useMinerSearch, 
  useIAQuery 
} from '../hooks/useApi';

function MinhasFerrramentas() {
  const pautas = usePautas();
  const documentos = useDocuments();
  const buscaMiner = useMinerSearch();
  const consultaIA = useIAQuery();

  // Usar os hooks...
}
```

### ApiService Direto

```typescript
import { apiService } from '../services/ApiService';

async function minhaFuncao() {
  const response = await apiService.getPautas({ 
    categoria: 'importante' 
  });
  
  if (!response.error) {
    // data pode ser um array direto ou estar em results
    console.log('Pautas:', response.data || response.results);
  } else {
    console.error('Erro:', response.error);
  }
}
```

## Tratamento de Erros

### Códigos de Erro Comuns

- `INVALID_CREDENTIALS` - Credenciais inválidas
- `INVALID_TOKEN` - Token inválido ou expirado
- `UNAUTHORIZED` - Acesso não autorizado
- `INVALID_DOMAIN` - Email de domínio não autorizado
- `NETWORK_ERROR` - Erro de comunicação
- `INTERNAL_ERROR` - Erro interno do servidor

### Interceptação Automática

O sistema automaticamente:

1. **Retry automático** para erros de rede (até 3 tentativas)
2. **Logout automático** quando token é inválido
3. **Renovação automática** de tokens antes de expirar
4. **Tratamento de timeout** com limite configurável

## Modo de Desenvolvimento

### Mock vs Backend Real

O sistema pode operar em dois modos:

1. **Mock Mode** (`REACT_APP_MOCK_AUTH=true`)
   - Usa dados simulados
   - Não requer backend Python
   - Ideal para desenvolvimento da UI

2. **Backend Mode** (`REACT_APP_MOCK_AUTH=false`)
   - Conecta ao backend Python real
   - Requer servidor rodando
   - Dados reais do sistema

### Configuração de Desenvolvimento

```bash
# Backend Django local
REACT_APP_API_BASE_URL=http://localhost:8000

# Backend Django remoto
REACT_APP_API_BASE_URL=https://plataforma.sc.gov.br

# Mock para desenvolvimento UI apenas (bypass LDAP)
REACT_APP_MOCK_AUTH=true

# Configurações LDAP (devem coincidir com o backend)
REACT_APP_AD_ENABLED=true
REACT_APP_AD_DOMAIN=pge.sc.gov.br
```

## Status de Conexão

O componente `ConnectionStatus` monitora:

- Conectividade de internet
- Saúde do backend Python
- Status das APIs
- Última verificação

```typescript
import { ConnectionStatus } from '../components/ConnectionStatus';

// Versão compacta (apenas badge)
<ConnectionStatus />

// Versão detalhada (com informações completas)
<ConnectionStatus showDetails={true} />
```

## Troubleshooting

### Problemas Comuns

1. **CORS Errors**
   ```
   Erro: Access-Control-Allow-Origin
   Solução: Configurar CORS no backend Python
   ```

2. **Connection Refused**
   ```
   Erro: ECONNREFUSED
   Solução: Verificar se backend está rodando na porta correta
   ```

3. **Token Expired**
   ```
   Erro: Token inválido
   Solução: Sistema faz logout automático, usuário deve fazer login novamente
   ```

4. **Mock Data em Produção**
   ```
   Problema: Dados simulados em produção
   Solução: Definir REACT_APP_MOCK_AUTH=false
   ```

### Debug e Logs

Ativar logs detalhados:

```bash
REACT_APP_DEBUG=true
```

Isso habilitará logs no console para:
- Requisições HTTP
- Tokens de autenticação
- Estados de conexão
- Erros detalhados

## Segurança

### Tokens Django

- Tokens são armazenados no localStorage
- Django Token Authentication não expira por padrão
- Logout automático em caso de token inválido
- Headers Authorization: `Token <token>` em todas as requisições
- Para expiração de tokens, considere migrar para Django SimpleJWT

### Validação de Domínio

Apenas emails dos domínios autorizados podem fazer login:
- `pge.sc.gov.br`
- Outros domínios podem ser configurados via `REACT_APP_REQUIRED_EMAIL_DOMAINS`

### HTTPS em Produção

Em produção, sempre usar HTTPS para:
- Proteger tokens em trânsito
- Evitar man-in-the-middle attacks
- Conformidade com políticas de segurança

## Monitoramento

### Health Checks

O sistema verifica a saúde do backend a cada 2 minutos:

```typescript
const healthResponse = await apiService.healthCheck();
// { status: "ok", timestamp: "2024-01-15T10:30:00Z" }
```

### Métricas

O frontend registra automaticamente:
- Tempo de resposta das APIs
- Taxa de sucesso/erro
- Tentativas de retry
- Status de conectividade

## Próximos Passos

1. **Implementar endpoints Django** conforme arquivo `DJANGO_URLS_REQUIRED.py`
2. **Configurar Django Token expiration** ou migrar para SimpleJWT
3. **Adicionar cache inteligente** para reduzir requisições
4. **Implementar WebSocket** para notificações em tempo real
5. **Adicionar métricas avançadas** e dashboard de monitoramento
6. **Implementar testes automatizados** para integração da API

## Configuração do Backend Django

Ver arquivo `DJANGO_URLS_REQUIRED.py` para:
- URLs necessárias
- Views de exemplo
- Configurações do settings.py
- Setup de Token Authentication

---

Para mais informações, consulte:
- [URLs Django Necessárias](./DJANGO_URLS_REQUIRED.py)
- [Documentação Django REST Framework](https://www.django-rest-framework.org/)
- [Django Auth LDAP](https://django-auth-ldap.readthedocs.io/)