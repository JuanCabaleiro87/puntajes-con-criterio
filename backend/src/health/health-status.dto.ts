import { ApiProperty } from '@nestjs/swagger';

export class HealthStatusDto {
  @ApiProperty({ enum: ['ok'], description: 'Estado de la API.' })
  status!: 'ok';
}
