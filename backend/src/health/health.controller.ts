import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { HealthStatusDto } from './health-status.dto.js';

@ApiTags('salud')
@Public()
@Controller('health')
export class HealthController {
  @Get()
  @ApiOkResponse({ type: HealthStatusDto, description: 'La API está en funcionamiento.' })
  check(): HealthStatusDto {
    return { status: 'ok' };
  }
}
