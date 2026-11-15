import {
  ConflictException,
  UnauthorizedException,
  Injectable,
} from '@nestjs/common';
import type { RegisterDto } from './dto/register.dto.js';
import type { User } from '../users/types/user.js';
import { LoginDto } from './dto/login.dto.js';
import { HashService } from './services/hash.service.js';
import { TokenService } from './services/token.service.js';
import { normalizeEmail } from '../../common/utils/normalize-email.js';
import { UsersService } from '../users/users.service.js';
import { TokenPair } from './types/token-pair.js';
import { UsersTransaction } from '../users/types/users-transaction.js';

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

    const data = {
      login: dto.login,
      email: normalizedEmail,
      age: dto.age,
      description: dto.description,
      passwordHash,
      refreshTokenHash: null,
    };

    return this.usersService.transaction(async (trx) => {
      const user = await this.usersService.create(data, trx);

      const tokens = await this.tokenService.issueTokens(user.id);
      const refreshHash = await this.hashService.hash(tokens.refreshToken);

      await this.usersService.updateRefreshTokenHash(user.id, refreshHash, trx);

      return tokens;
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

    return this.usersService.transaction(async (trx) => {
      const user = await this.usersService.findForRefreshRotation(jwt.sub, trx);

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

      await this.hashAndUpdateRefreshToken(user.id, tokens.refreshToken, trx);

      return tokens;
    });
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
    trx?: UsersTransaction,
  ): Promise<void> {
    const hash = await this.hashService.hash(refreshToken);

    await this.usersService.updateRefreshTokenHash(userId, hash, trx);
  }
}
