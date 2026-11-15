import {
  ConflictException,
  UnauthorizedException,
  Injectable,
} from '@nestjs/common';
import type { RegisterDto } from './dto/register.dto.js';
import type { User } from '../users/types/user.js';
import { type NewUserData } from '../users/types/new-user.js';
import { type TokenPair } from './types/token-pair.js';
import { LoginDto } from './dto/login.dto.js';
import { HashService } from './services/hash.service.js';
import { TokenService } from './services/token.service.js';
import { normalizeEmail } from '../../common/utils/normalize-email.js';
import { UsersService } from '../users/users.service.js';
import { Transactional } from '@nestjs-cls/transactional';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenPair> {
    await this.ensureLoginAvailable(dto.login);

    const normalizedEmail = normalizeEmail(dto.email);
    await this.ensureEmailAvailable(normalizedEmail);

    const passwordHash = await this.hashService.hash(dto.password);

    return this.persistRegistration({
      login: dto.login,
      email: normalizedEmail,
      age: dto.age,
      description: dto.description,
      passwordHash,
      refreshTokenHash: null,
    });
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.validateCredentials(dto);
    const tokens = await this.tokenService.issueTokens(user.id);
    await this.hashAndUpdateRefreshToken(user.id, tokens.refreshToken);
    return tokens;
  }

  async logout(userId: number): Promise<void> {
    await this.usersService.updateRefreshTokenHash(userId, null);
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const jwt = await this.tokenService.verifyRefreshToken(refreshToken);

    return this.rotateRefreshToken(jwt.sub, refreshToken);
  }

  private async ensureLoginAvailable(login: string): Promise<void> {
    const loginExists = await this.usersService.loginExists(login);

    if (loginExists)
      throw new ConflictException(
        'Пользователь с таким логином уже существует',
      );
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const emailExists = await this.usersService.emailExists(email);

    if (emailExists)
      throw new ConflictException('Пользователь с таким email уже существует');
  }

  private async validateCredentials(dto: LoginDto): Promise<User> {
    const user = await this.usersService.findActiveByLogin(dto.login);

    if (!user) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    const isPasswordValid = await this.hashService.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    return user;
  }

  private async hashAndUpdateRefreshToken(
    userId: number,
    refreshToken: string,
  ): Promise<void> {
    const hash = await this.hashService.hash(refreshToken);

    await this.usersService.updateRefreshTokenHash(userId, hash);
  }

  @Transactional()
  private async persistRegistration(data: NewUserData): Promise<TokenPair> {
    const user = await this.usersService.create(data);
    const tokens = await this.tokenService.issueTokens(user.id);
    const refreshHash = await this.hashService.hash(tokens.refreshToken);

    await this.usersService.updateRefreshTokenHash(user.id, refreshHash);

    return tokens;
  }

  @Transactional()
  private async rotateRefreshToken(
    userId: number,
    refreshToken: string,
  ): Promise<TokenPair> {
    const user = await this.usersService.findForRefreshRotation(userId);

    if (!user?.refreshTokenHash) {
      throw new UnauthorizedException('Недействительный refresh-токен');
    }

    const isValid = await this.hashService.verify(
      user.refreshTokenHash,
      refreshToken,
    );

    if (!isValid) {
      throw new UnauthorizedException('Недействительный refresh-токен');
    }

    const tokens = await this.tokenService.issueTokens(user.id);
    await this.hashAndUpdateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }
}
