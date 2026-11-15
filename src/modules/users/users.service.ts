import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UsersRepository } from './users.repository.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { normalizeEmail } from '../../common/utils/normalize-email.js';
import { OwnProfile } from './types/own-profile.js';
import { PublicProfile } from './types/public-profile.js';
import { User } from './types/user.js';
import { UsersTransaction } from './types/users-transaction.js';
import { UsersUnitOfWork } from './users-unit-of-work.js';
import { UpdateProfileData } from './types/update-profile-data.js';
import { NewUserData } from './types/new-user.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly usersUnitOfWork: UsersUnitOfWork,
  ) {}

  create(data: NewUserData, trx?: UsersTransaction): Promise<User> {
    return this.repositoryFor(trx).create(data);
  }

  findForRefreshRotation(
    userId: number,
    trx: UsersTransaction,
  ): Promise<User | undefined> {
    return this.repositoryFor(trx).findByIdForUpdate(userId);
  }

  updateRefreshTokenHash(
    userId: number,
    refreshTokenHash: string | null,
    trx?: UsersTransaction,
  ): Promise<void> {
    return this.repositoryFor(trx).updateRefreshTokenHash(
      userId,
      refreshTokenHash,
    );
  }

  async loginExists(login: string): Promise<boolean> {
    return Boolean(await this.usersRepository.findByLogin(login));
  }

  async emailExists(email: string): Promise<boolean> {
    return Boolean(await this.usersRepository.findByEmail(email));
  }

  findActiveByLogin(login: string): Promise<User | undefined> {
    return this.usersRepository.findActiveByLogin(login);
  }

  transaction<T>(work: (trx: UsersTransaction) => Promise<T>): Promise<T> {
    return this.usersUnitOfWork.execute(work);
  }

  async getProfile(userId: number): Promise<OwnProfile> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }

    const { login, email, age, description } = user;

    return {
      login,
      email,
      age,
      description,
    };
  }

  async getProfiles(
    page: number,
    limit: number,
    login: string = '',
  ): Promise<PublicProfile[]> {
    const offset = (page - 1) * limit;
    return this.usersRepository.searchProfiles(limit, offset, login);
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<OwnProfile> {
    const updateData: UpdateProfileData = {};

    if (dto.login !== undefined) {
      updateData.login = dto.login;
    }

    if (dto.age !== undefined) {
      updateData.age = dto.age;
    }

    if (dto.description !== undefined) {
      updateData.description = dto.description;
    }

    if (dto.email !== undefined) {
      const normalizedEmail = normalizeEmail(dto.email);
      const existingUser =
        await this.usersRepository.findByEmail(normalizedEmail);

      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException(
          'Пользователь с таким email уже существует',
        );
      }

      updateData.email = normalizedEmail;
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException('Необходимо указать хотя бы одно поле');
    }

    const profile = await this.usersRepository.updateProfile(
      userId,
      updateData,
    );

    if (!profile) {
      throw new NotFoundException('Пользователь не найден');
    }

    return profile;
  }

  async deleteProfile(userId: number): Promise<void> {
    const isDeleted = await this.usersRepository.deleteProfile(userId);

    if (!isDeleted) {
      throw new NotFoundException('Пользователь не найден');
    }
  }

  private repositoryFor(trx?: UsersTransaction): UsersRepository {
    if (trx) {
      return this.usersUnitOfWork.repositoryFor(trx);
    }

    return this.usersRepository;
  }
}
