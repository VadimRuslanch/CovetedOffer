import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from '../users.service.js';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { OwnProfileResponseDto } from '../dto/own-profile-response.dto.js';
import { ErrorResponseDto } from '../../../common/dto/error-response.dto.js';
import { JwtAccessGuard } from '../../auth/guards/jwt-access.guard.js';
import type { AuthenticatedRequest } from '../../auth/types/authenticated-request.js';
import { UpdateProfileDto } from '../dto/update-profile.dto.js';
import type { Response } from 'express';
import { clearRefreshCookie } from '../../auth/refresh-cookie.helper.js';

@ApiTags('Profile')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({
  description: 'Access-токен отсутствует, недействителен или истёк',
  type: ErrorResponseDto,
})
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: UsersService) {}

  @ApiOperation({ summary: 'Получение своего профиля' })
  @ApiOkResponse({
    description: 'Профиль текущего пользователя',
    type: OwnProfileResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Пользователь не найден',
    type: ErrorResponseDto,
  })
  @UseGuards(JwtAccessGuard)
  @Get('my')
  getProfile(
    @Req() request: AuthenticatedRequest,
  ): Promise<OwnProfileResponseDto> {
    const userId = request.user.sub;
    return this.profileService.getProfile(userId);
  }

  @ApiOperation({ summary: 'Обновление своего профиля' })
  @ApiOkResponse({
    description: 'Обновлённый профиль',
    type: OwnProfileResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Ошибка валидации',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'Логин или email уже используется',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Пользователь не найден',
    type: ErrorResponseDto,
  })
  @UseGuards(JwtAccessGuard)
  @Patch('update')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body()
    dto: UpdateProfileDto,
  ): Promise<OwnProfileResponseDto> {
    return this.profileService.updateProfile(request.user.sub, dto);
  }

  @ApiOperation({ summary: 'Мягкое удаление своего профиля' })
  @ApiOkResponse({
    description: 'Профиль удалён, refresh-токен отозван, cookie очищена',
  })
  @ApiNotFoundResponse({
    description: 'Пользователь не найден',
    type: ErrorResponseDto,
  })
  @UseGuards(JwtAccessGuard)
  @Delete('delete')
  async deleteProfile(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.profileService.deleteProfile(request.user.sub);
    clearRefreshCookie(response);
  }
}
