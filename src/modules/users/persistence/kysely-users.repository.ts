import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { UsersRepository } from '../users.repository.js';
import type { User } from '../types/user.js';
import { mapUserRow } from './user.mapper.js';
import { Database } from '../../../database/database.types.js';
import { NewUserData } from '../types/new-user.js';
import { PublicProfile } from '../types/public-profile.js';
import { UpdateProfileData } from '../types/update-profile-data.js';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterKysely } from '@nestjs-cls/transactional-adapter-kysely';

@Injectable()
export class KyselyUsersRepository extends UsersRepository {
  constructor(
    private readonly txHost: TransactionHost<
      TransactionalAdapterKysely<Database>
    >,
  ) {
    super();
  }

  async findByLogin(login: string): Promise<User | undefined> {
    const row = await this.txHost.tx
      .selectFrom('users')
      .selectAll()
      .where('login', '=', login)
      .executeTakeFirst();

    return row ? mapUserRow(row) : undefined;
  }

  async findActiveByLogin(login: string): Promise<User | undefined> {
    const row = await this.txHost.tx
      .selectFrom('users')
      .selectAll()
      .where('login', '=', login)
      .where('deleted_at', 'is', null)
      .executeTakeFirst();

    return row ? mapUserRow(row) : undefined;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const row = await this.txHost.tx
      .selectFrom('users')
      .selectAll()
      .where('email', '=', email)
      .executeTakeFirst();

    return row ? mapUserRow(row) : undefined;
  }

  async findById(userId: number): Promise<User | undefined> {
    const row = await this.txHost.tx
      .selectFrom('users')
      .selectAll()
      .where('id', '=', userId)
      .where('deleted_at', 'is', null)
      .executeTakeFirst();

    return row ? mapUserRow(row) : undefined;
  }

  async findByIdForUpdate(userId: number) {
    const row = await this.txHost.tx
      .selectFrom('users')
      .selectAll()
      .where('id', '=', userId)
      .where('deleted_at', 'is', null)
      .forUpdate()
      .executeTakeFirst();

    return row ? mapUserRow(row) : undefined;
  }

  async create(data: NewUserData): Promise<User> {
    const row = await this.txHost.tx
      .insertInto('users')
      .values({
        login: data.login,
        email: data.email,
        password_hash: data.passwordHash,
        age: data.age,
        description: data.description,
        refresh_token_hash: data.refreshTokenHash,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return mapUserRow(row);
  }

  async updateRefreshTokenHash(
    userId: number,
    refreshTokenHash: string | null,
  ): Promise<void> {
    await this.txHost.tx
      .updateTable('users')
      .set({
        refresh_token_hash: refreshTokenHash,
      })
      .where('id', '=', userId)
      .executeTakeFirst();
  }

  async searchProfiles(
    limit: number,
    offset: number,
    login: string,
  ): Promise<PublicProfile[]> {
    let query = this.txHost.tx
      .selectFrom('users')
      .select(['id', 'login', 'age', 'description'])
      .where('deleted_at', 'is', null)
      .orderBy('id', 'asc')
      .limit(limit)
      .offset(offset);

    if (login) {
      query = query.where('login', 'ilike', `%${login}%`);
    }

    return query.execute();
  }

  async updateProfile(userId: number, data: UpdateProfileData) {
    return this.txHost.tx
      .updateTable('users')
      .set(data)
      .where('id', '=', userId)
      .where('deleted_at', 'is', null)
      .returning(['login', 'email', 'age', 'description'])
      .executeTakeFirst();
  }

  async deleteProfile(userId: number): Promise<boolean> {
    const result = await this.txHost.tx
      .updateTable('users')
      .set({
        deleted_at: sql`now()`,
        refresh_token_hash: null,
      })
      .where('id', '=', userId)
      .where('deleted_at', 'is', null)
      .executeTakeFirst();

    return result.numUpdatedRows > 0n;
  }
}
