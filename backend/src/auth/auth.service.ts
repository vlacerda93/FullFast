// Servico com toda a regra de negocio de autenticacao:
// cadastro com hash BCrypt, validacao de login, GitHub OAuth 2.0, geracao de JWT e consulta de perfil.

import { randomBytes } from 'crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthenticatedUser } from './jwt.guard';

interface GithubOAuthStatePayload {
  purpose: 'github_oauth_state';
  nonce: string;
}

interface GithubTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GithubProfileResponse {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
}

interface GithubEmailItem {
  email: string;
  primary: boolean;
  verified: boolean;
}

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  githubUsername: true,
  avatarUrl: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  // Custo do BCrypt (10 rodadas): equilibrio padrao de mercado entre seguranca e performance
  private readonly bcryptSaltRounds = 10;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // Cadastra um novo membro da equipe e ja devolve o token JWT para entrar direto no painel
  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    // Evita duplicidade de e-mail antes de tentar gravar no banco
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new ConflictException('Já existe um usuário cadastrado com este e-mail.');
    }

    // Bootstrap inteligente pro MVP: o primeiro usuario cadastrado vira ADMIN automaticamente;
    // os demais entram como DEV por padrao (pronto para RBAC no Pos-MVP).
    const totalUsers = await this.prisma.user.count();
    const role = totalUsers === 0 ? UserRole.ADMIN : UserRole.DEV;

    // Transforma a senha em hash irreversivel (BCrypt) — jamais salvamos senha em texto puro
    const passwordHash = await bcrypt.hash(dto.password, this.bcryptSaltRounds);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: normalizedEmail,
        passwordHash,
        role,
      },
      // select explicito garante que passwordHash NUNCA vaze na resposta da API
      select: USER_PUBLIC_SELECT,
    });

    const accessToken = await this.signToken(user.id, user.email, user.role);

    return {
      user,
      accessToken,
    };
  }

  // Autentica o usuario (Tela 1 — Login) comparando a senha informada com o hash salvo
  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Seguranca: retornamos a MESMA mensagem generica para e-mail inexistente ou senha errada,
    // evitando que atacantes descubram quais e-mails existem cadastrados no sistema.
    if (!user) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    // Conta criada apenas via GitHub OAuth nao possui senha local cadastrada
    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'Esta conta está vinculada ao GitHub. Use o botão "Entrar com GitHub".',
      );
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const accessToken = await this.signToken(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        githubUsername: user.githubUsername,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
      accessToken,
    };
  }

  // Monta a URL oficial de autorizacao OAuth 2.0 do GitHub com state assinado (protecao CSRF)
  async getGithubAuthorizationUrl(): Promise<string> {
    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID')?.trim();
    if (!clientId || clientId === 'seu_github_oauth_client_id') {
      throw new ServiceUnavailableException(
        'Login com GitHub não configurado no backend (defina GITHUB_CLIENT_ID e GITHUB_CLIENT_SECRET no .env).',
      );
    }

    const callbackUrl = this.getGithubCallbackUrl();
    const statePayload: GithubOAuthStatePayload = {
      purpose: 'github_oauth_state',
      nonce: randomBytes(16).toString('hex'),
    };
    const state = await this.jwtService.signAsync(statePayload, {
      expiresIn: '10m',
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      scope: 'read:user user:email',
      state,
    });

    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  // Troca o code do GitHub por token, busca perfil/e-mail, cria ou vincula o usuario e devolve JWT
  async handleGithubCallback(code: string, state: string) {
    if (!code || !state) {
      throw new UnauthorizedException('Retorno de autenticação do GitHub incompleto.');
    }

    // Valida o state JWT para impedir ataques CSRF no callback
    try {
      const statePayload = await this.jwtService.verifyAsync<GithubOAuthStatePayload>(state);
      if (statePayload.purpose !== 'github_oauth_state') {
        throw new Error('Invalid OAuth state purpose');
      }
    } catch {
      throw new UnauthorizedException(
        'Sessão de login com GitHub expirada ou inválida. Tente novamente.',
      );
    }

    const clientId = this.configService.get<string>('GITHUB_CLIENT_ID')?.trim();
    const clientSecret = this.configService.get<string>('GITHUB_CLIENT_SECRET')?.trim();

    if (
      !clientId ||
      !clientSecret ||
      clientId === 'seu_github_oauth_client_id' ||
      clientSecret === 'seu_github_oauth_client_secret'
    ) {
      throw new ServiceUnavailableException(
        'Credenciais OAuth do GitHub não configuradas no backend.',
      );
    }

    // 1) Troca o authorization code por um access_token do GitHub
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: this.getGithubCallbackUrl(),
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedException('Falha ao validar código de autorização no GitHub.');
    }

    const tokenData = (await tokenRes.json()) as GithubTokenResponse;
    if (!tokenData.access_token) {
      throw new UnauthorizedException(
        tokenData.error_description || 'O GitHub não retornou um token de acesso válido.',
      );
    }

    const githubHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'FullFast-Terabits',
    };

    // 2) Consulta os dados publicos do perfil autenticado
    const profileRes = await fetch('https://api.github.com/user', {
      headers: githubHeaders,
    });

    if (!profileRes.ok) {
      throw new UnauthorizedException('Não foi possível obter os dados do perfil no GitHub.');
    }

    const profile = (await profileRes.json()) as GithubProfileResponse;
    if (!profile?.id || !profile?.login) {
      throw new UnauthorizedException('Perfil do GitHub inválido.');
    }

    // 3) Resolve o e-mail principal (quando o usuario oculta o e-mail publico no GitHub)
    let resolvedEmail = profile.email?.trim().toLowerCase() || null;
    if (!resolvedEmail) {
      const emailsRes = await fetch('https://api.github.com/user/emails', {
        headers: githubHeaders,
      });

      if (emailsRes.ok) {
        const emails = (await emailsRes.json()) as GithubEmailItem[];
        const primaryVerified = emails.find((item) => item.primary && item.verified);
        const anyVerified = emails.find((item) => item.verified);
        resolvedEmail = (primaryVerified?.email || anyVerified?.email || '').trim().toLowerCase() || null;
      }
    }

    if (!resolvedEmail) {
      resolvedEmail = `${profile.id}+${profile.login.toLowerCase()}@users.noreply.github.com`;
    }

    const githubId = String(profile.id);
    const displayName = (profile.name || profile.login).trim();

    // 4) Busca usuario existente pelo githubId ou pelo e-mail para vincular sem duplicar conta
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ githubId }, { email: resolvedEmail }],
      },
    });

    let user;
    if (existingUser) {
      user = await this.prisma.user.update({
        where: { id: existingUser.id },
        data: {
          githubId,
          githubUsername: profile.login,
          avatarUrl: profile.avatar_url,
          name: existingUser.name || displayName,
        },
        select: USER_PUBLIC_SELECT,
      });
    } else {
      const totalUsers = await this.prisma.user.count();
      const role = totalUsers === 0 ? UserRole.ADMIN : UserRole.DEV;

      user = await this.prisma.user.create({
        data: {
          name: displayName,
          email: resolvedEmail,
          passwordHash: null,
          githubId,
          githubUsername: profile.login,
          avatarUrl: profile.avatar_url,
          role,
        },
        select: USER_PUBLIC_SELECT,
      });
    }

    // 5) Emite o mesmo JWT padrao usado pelo restante da API FullFast
    const accessToken = await this.signToken(user.id, user.email, user.role);

    return {
      user,
      accessToken,
    };
  }

  // Retorna a URL base do Frontend configurada no .env para redirecionamento apos o OAuth
  getFrontendUrl(): string {
    const explicitUrl = this.configService.get<string>('FRONTEND_URL')?.trim();
    if (explicitUrl) {
      return explicitUrl.replace(/\/+$/, '');
    }

    const corsOrigin = this.configService.get<string>('CORS_ORIGIN')?.split(',')[0]?.trim();
    return (corsOrigin || 'http://localhost:5173').replace(/\/+$/, '');
  }

  // Retorna os dados do usuario logado (usado pelo Frontend para validar sessao ao recarregar a pagina)
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    return user;
  }

  private getGithubCallbackUrl(): string {
    const configured = this.configService.get<string>('GITHUB_CALLBACK_URL')?.trim();
    if (configured) {
      return configured;
    }

    const port = this.configService.get<string>('PORT', '3001');
    return `http://localhost:${port}/auth/github/callback`;
  }

  // Gera o token JWT assinado contendo ID, e-mail e role (usado pelo JwtAuthGuard e RolesGuard)
  private async signToken(
    userId: string,
    email: string,
    role: UserRole,
  ): Promise<string> {
    const payload: AuthenticatedUser = {
      sub: userId,
      email,
      role,
    };

    return this.jwtService.signAsync(payload);
  }
}
