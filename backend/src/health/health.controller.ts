import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('salud')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOkResponse({ description: 'La API está en funcionamiento.' })
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
