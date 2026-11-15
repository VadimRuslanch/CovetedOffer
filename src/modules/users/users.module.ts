import { Module } from '@nestjs/common';
import { UsersRepository } from './users.repository.js';
import { DatabaseModule } from '../../database/database.module.js';
import { KyselyUsersRepository } from './persistence/kysely-users.repository.js';
import { UsersService } from './users.service.js';
import { UsersUnitOfWork } from './users-unit-of-work.js';
import { KyselyUsersUnitOfWork } from './persistence/kysely-users-unit-of-work.js';
import { UsersController } from './controllers/users.controller.js';
import { ProfileController } from './controllers/profile.controller.js';
import { AccessTokenModule } from '../auth/access-token.module.js';

@Module({
  imports: [DatabaseModule, AccessTokenModule],
  controllers: [ProfileController, UsersController],
  providers: [
    UsersService,
    {
      provide: UsersRepository,
      useClass: KyselyUsersRepository,
    },
    {
      provide: UsersUnitOfWork,
      useClass: KyselyUsersUnitOfWork,
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}
