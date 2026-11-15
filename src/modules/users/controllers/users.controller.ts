import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAccessGuard } from '../../auth/guards/jwt-access.guard.js';
import { GetProfilesQueryDto } from '../dto/get-profiles-query.dto.js';
import { PublicProfileResponseDto } from '../dto/public-profile-response.dto.js';
import { UsersService } from '../users.service.js';
import { ErrorResponseDto } from '../../../common/dto/error-response.dto.js';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({
  description: 'Access-токен отсутствует, недействителен или истёк',
  type: ErrorResponseDto,
})
@UseGuards(JwtAccessGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Список активных пользователей' })
  @ApiOkResponse({
    description: 'Страница профилей, отсортированная по id по возрастанию',
    type: PublicProfileResponseDto,
    isArray: true,
  })
  @ApiBadRequestResponse({
    description: 'Некорректные параметры пагинации или фильтра',
    type: ErrorResponseDto,
  })
  @Get()
  getProfiles(
    @Query() query: GetProfilesQueryDto,
  ): Promise<PublicProfileResponseDto[]> {
    const { page, limit, login } = query;

    return this.usersService.getProfiles(page, limit, login);
  }
}
