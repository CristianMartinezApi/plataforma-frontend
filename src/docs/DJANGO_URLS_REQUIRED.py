# URLs Django necessárias para a integração frontend
# Este arquivo mostra as URLs que devem ser implementadas no backend Django

from django.urls import path, include
from django.contrib import admin
from django.http import JsonResponse
from rest_framework.routers import DefaultRouter
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User, Group

# Health check (já existe)
def health_check(request):
    return JsonResponse({
        "status": "ok",
        "timestamp": "2024-01-15T10:30:00Z"
    })

# Autenticação personalizada para LDAP
@api_view(['POST'])
def login_view(request):
    """
    Login com LDAP/Active Directory
    POST /api/v1/auth/login/
    Body: {"username": "joao.silva", "password": "senha123"}
    """
    username = request.data.get('username')
    password = request.data.get('password')
    
    if not username or not password:
        return Response({
            'error': 'Username e password são obrigatórios'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Autenticar via LDAP (django-auth-ldap já configurado)
    user = authenticate(request, username=username, password=password)
    
    if user is not None:
        if user.is_active:
            login(request, user)
            
            # Buscar grupos do usuário
            groups = user.groups.all()
            
            # Criar ou obter token (se usando Token Authentication)
            from rest_framework.authtoken.models import Token
            token, created = Token.objects.get_or_create(user=user)
            
            return Response({
                'data': {
                    'user': {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email,
                        'first_name': user.first_name,
                        'last_name': user.last_name,
                        'is_active': user.is_active,
                        'is_staff': user.is_staff,
                        'is_superuser': user.is_superuser,
                        'last_login': user.last_login.isoformat() if user.last_login else None,
                        'date_joined': user.date_joined.isoformat(),
                        'groups': [{'id': g.id, 'name': g.name} for g in groups]
                    },
                    'token': token.key,
                    'expires_at': None  # Token não expira por padrão
                }
            })
        else:
            return Response({
                'error': 'Conta desativada'
            }, status=status.HTTP_401_UNAUTHORIZED)
    else:
        return Response({
            'error': 'Credenciais inválidas'
        }, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """
    Logout do usuário
    POST /api/v1/auth/logout/
    """
    logout(request)
    return Response({'message': 'Logout realizado com sucesso'})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_detail(request):
    """
    Dados do usuário atual
    GET /api/v1/auth/user/
    """
    user = request.user
    groups = user.groups.all()
    
    return Response({
        'data': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'is_active': user.is_active,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'last_login': user.last_login.isoformat() if user.last_login else None,
            'date_joined': user.date_joined.isoformat(),
            'groups': [{'id': g.id, 'name': g.name} for g in groups]
        }
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_by_username(request, username):
    """
    Buscar usuário por username
    GET /api/v1/users/{username}/
    """
    try:
        user = User.objects.get(username=username)
        groups = user.groups.all()
        
        return Response({
            'data': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'is_active': user.is_active,
                'is_staff': user.is_staff,
                'is_superuser': user.is_superuser,
                'last_login': user.last_login.isoformat() if user.last_login else None,
                'date_joined': user.date_joined.isoformat(),
                'groups': [{'id': g.id, 'name': g.name} for g in groups]
            }
        })
    except User.DoesNotExist:
        return Response({
            'error': 'Usuário não encontrado'
        }, status=status.HTTP_404_NOT_FOUND)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_groups(request, username):
    """
    Grupos do usuário
    GET /api/v1/users/{username}/groups/
    """
    try:
        user = User.objects.get(username=username)
        groups = user.groups.values_list('name', flat=True)
        
        return Response({
            'data': list(groups)
        })
    except User.DoesNotExist:
        return Response({
            'error': 'Usuário não encontrado'
        }, status=status.HTTP_404_NOT_FOUND)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_is_admin(request, username):
    """
    Verificar se usuário é admin
    GET /api/v1/users/{username}/is-admin/
    """
    try:
        user = User.objects.get(username=username)
        is_admin = user.is_superuser or user.groups.filter(
            name__in=['PGE_Admins', 'Admins', 'admin']
        ).exists()
        
        return Response({
            'data': is_admin
        })
    except User.DoesNotExist:
        return Response({
            'error': 'Usuário não encontrado'
        }, status=status.HTTP_404_NOT_FOUND)

# URLs para as ferramentas (exemplo - implementar conforme necessário)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def pautas_list(request):
    """
    Listar pautas
    GET /api/v1/pautas/
    """
    # Implementar lógica de pautas
    return Response({
        'results': [
            {
                'id': 1,
                'titulo': 'Pauta de exemplo',
                'data': '2024-01-15',
                'status': 'ativa'
            }
        ],
        'count': 1
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def documents_list(request):
    """
    Listar documentos
    GET /api/v1/documents/
    """
    # Implementar lógica de documentos
    return Response({
        'results': [
            {
                'id': 1,
                'nome': 'Documento exemplo',
                'tipo': 'PDF',
                'tamanho': '1.2 MB'
            }
        ],
        'count': 1
    })

# URL patterns que devem ser adicionadas ao urls.py principal
urlpatterns = [
    path("admin/", admin.site.urls),
    
    # Health check (já existe)
    path("api/v1/health_check/execucao/", health_check),
    
    # Autenticação
    path("api/v1/auth/login/", login_view),
    path("api/v1/auth/logout/", logout_view),
    path("api/v1/auth/user/", user_detail),
    
    # Usuários
    path("api/v1/users/<str:username>/", user_by_username),
    path("api/v1/users/<str:username>/groups/", user_groups),
    path("api/v1/users/<str:username>/is-admin/", user_is_admin),
    
    # Ferramentas
    path("api/v1/pautas/", pautas_list),
    path("api/v1/documents/", documents_list),
    
    # Adicionar outras URLs conforme necessário:
    # path("api/v1/miner/search/", miner_search),
    # path("api/v1/ia/ask/", ia_ask),
    # path("api/v1/pareceres/", pareceres_list),
    # path("api/v1/atos-normativos/", atos_normativos_list),
]

# CONFIGURAÇÕES NECESSÁRIAS NO SETTINGS.PY

# 1. Adicionar no INSTALLED_APPS:
INSTALLED_APPS = [
    # ... outras apps
    'rest_framework',
    'rest_framework.authtoken',  # Para Token Authentication
    'corsheaders',
    'django_auth_ldap',  # Para LDAP
]

# 2. Configurar REST_FRAMEWORK:
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.TokenAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20
}

# 3. CORS já está configurado corretamente

# 4. Para criar tokens automaticamente quando usuário é criado:
from django.db.models.signals import post_save
from django.dispatch import receiver
from rest_framework.authtoken.models import Token

@receiver(post_save, sender=User)
def create_auth_token(sender, instance=None, created=False, **kwargs):
    if created:
        Token.objects.create(user=instance)