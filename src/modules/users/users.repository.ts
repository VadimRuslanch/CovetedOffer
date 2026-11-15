import { User } from './types/user.js';
import { NewUserData } from './types/new-user.js';
import { PublicProfile } from './types/public-profile.js';
import { UpdateProfileData } from './types/update-profile-data.js';
import { OwnProfile } from './types/own-profile.js';

export abstract class UsersRepository {
  abstract findByLogin(login: string): Promise<User | undefined>;

  abstract findActiveByLogin(login: string): Promise<User | undefined>;

  abstract findByEmail(email: string): Promise<User | undefined>;

  abstract findById(userId: number): Promise<User | undefined>;

  abstract findByIdForUpdate(userId: number): Promise<User | undefined>;

  abstract create(data: NewUserData): Promise<User>;

  abstract updateRefreshTokenHash(
    userId: number,
    refreshTokenHash: string | null,
  ): Promise<void>;

  abstract searchProfiles(
    limit: number,
    offset: number,
    login: string,
  ): Promise<PublicProfile[]>;

  abstract updateProfile(
    userId: number,
    data: UpdateProfileData,
  ): Promise<OwnProfile | undefined>;

  abstract deleteProfile(userId: number): Promise<boolean>;
}
