# Exemplo de arquivo .env para o Frontend React

```bash
# .env.development
# Configurações para desenvolvimento local

# Backend Django
REACT_APP_API_BASE_URL=http://localhost:8000
REACT_APP_API_TIMEOUT=30000
REACT_APP_API_RETRY_ATTEMPTS=3

# Active Directory / LDAP
REACT_APP_AD_ENABLED=true
REACT_APP_AD_DOMAIN=pge.sc.gov.br
REACT_APP_AD_SERVER_URL=ldap://172.26.16.3:389
REACT_APP_AD_BASE_DN=OU=PGE-SC,DC=pge,DC=sc,DC=gov,DC=br

# Autenticação
REACT_APP_TOKEN_EXPIRATION_HOURS=24
REACT_APP_REQUIRED_EMAIL_DOMAINS=pge.sc.gov.br

# Desenvolvimento
REACT_APP_MOCK_AUTH=false
REACT_APP_DEBUG=true
NODE_ENV=development

# Cors (se necessário)
REACT_APP_CORS_ENABLED=true
```

```bash
# .env.production
# Configurações para produção

# Backend Django
REACT_APP_API_BASE_URL=https://plataforma.sc.gov.br
REACT_APP_API_TIMEOUT=30000
REACT_APP_API_RETRY_ATTEMPTS=3

# Active Directory / LDAP
REACT_APP_AD_ENABLED=true
REACT_APP_AD_DOMAIN=pge.sc.gov.br
REACT_APP_AD_SERVER_URL=ldap://172.26.16.3:389
REACT_APP_AD_BASE_DN=OU=PGE-SC,DC=pge,DC=sc,DC=gov,DC=br

# Autenticação
REACT_APP_TOKEN_EXPIRATION_HOURS=24
REACT_APP_REQUIRED_EMAIL_DOMAINS=pge.sc.gov.br

# Produção
REACT_APP_MOCK_AUTH=false
REACT_APP_DEBUG=false
NODE_ENV=production

# Segurança
REACT_APP_CORS_ENABLED=false
```

## Configurações Explicadas

### Backend
- **REACT_APP_API_BASE_URL**: URL base do backend Django
- **REACT_APP_API_TIMEOUT**: Timeout para requisições (ms)
- **REACT_APP_API_RETRY_ATTEMPTS**: Número de tentativas em caso de erro

### Active Directory
- **REACT_APP_AD_ENABLED**: Se deve usar autenticação AD
- **REACT_APP_AD_DOMAIN**: Domínio do AD para validação de email
- **REACT_APP_AD_SERVER_URL**: Servidor LDAP (mesmo do backend)
- **REACT_APP_AD_BASE_DN**: Base DN para busca (mesmo do backend)

### Autenticação
- **REACT_APP_TOKEN_EXPIRATION_HOURS**: Duração do token (informativo)
- **REACT_APP_REQUIRED_EMAIL_DOMAINS**: Domínios permitidos para login

### Desenvolvimento
- **REACT_APP_MOCK_AUTH**: Se deve usar dados simulados ao invés do backend
- **REACT_APP_DEBUG**: Habilita logs detalhados no console
- **NODE_ENV**: Ambiente da aplicação

## Como Usar

1. **Copie o arquivo de exemplo:**
   ```bash
   cp docs/FRONTEND_ENV_EXAMPLE.md .env
   ```

2. **Edite as configurações conforme seu ambiente:**
   - Desenvolvimento: Use `localhost:8000` para backend local
   - Produção: Use URL do servidor de produção

3. **Teste a conectividade:**
   - Abra o DevTools do navegador
   - Verifique os logs de conexão no console
   - Use o componente ConnectionStatus para monitorar

## Troubleshooting

### Backend não conecta
- Verifique se Django está rodando na porta correta
- Confirme CORS configurado no Django
- Teste endpoint de health check: `GET /api/v1/health_check/execucao/`

### LDAP não autentica
- Confirme configurações LDAP no Django settings.py
- Verifique conectividade com servidor LDAP (172.26.16.3:389)
- Teste login com usuário válido do domínio PGE-SC

### Tokens não funcionam
- Confirme Token Authentication configurado no Django
- Verifique headers Authorization: `Token <token>`
- Confirme endpoints protegidos com `@permission_classes([IsAuthenticated])`

### CORS Errors
Adicione no Django settings.py:
```python
CORS_ALLOW_ALL_ORIGINS = True  # Apenas desenvolvimento
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",  # React dev server
    "https://plataforma.sc.gov.br",  # Produção
]
```