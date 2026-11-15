import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsersModule } from '../users/users.module.js';
import { HashService } from './services/hash.service.js';
import { AccessTokenModule } from './access-token.module.js';

@Module({
  imports: [UsersModule, AccessTokenModule],
  controllers: [AuthController],
  providers: [AuthService, HashService],
})
export class AuthModule {}
