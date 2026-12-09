import { Global, Module } from '@nestjs/common';
import { CryptoRandom, Random } from './random.js';

@Global()
@Module({
  providers: [{ provide: Random, useClass: CryptoRandom }],
  exports: [Random],
})
export class RandomModule {}
