import { ApiProperty } from '@nestjs/swagger';

/** Un género o una plataforma de los listados fijos. */
export class GameOptionDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'RPG' })
  name!: string;

  static from({ id, name }: { id: number; name: string }): GameOptionDto {
    return { id, name };
  }
}
