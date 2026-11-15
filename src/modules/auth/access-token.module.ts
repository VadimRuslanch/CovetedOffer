import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TokenService } from './services/token.service.js';
import { JwtAccessGuard } from './guards/jwt-access.guard.js';

@Module({
  imports: [JwtModule.register({})],
  providers: [TokenService, JwtAccessGuard],
  exports: [TokenService, JwtAccessGuard],
})
export class AccessTokenModule {}
