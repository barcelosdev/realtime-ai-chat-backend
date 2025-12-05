import { JwtService } from '@nestjs/jwt';
import { getEnv } from '../config/env.config';

export interface JwtPayload {
  sub: string; // user id
  email: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export function createTokenPair(
  jwtService: JwtService,
  payload: JwtPayload,
): TokenPair {
  const env = getEnv();
  return {
    accessToken: jwtService.sign(payload, {
      secret: env.JWT_SECRET,
      expiresIn: env.JWT_EXPIRES_IN,
    }),
    refreshToken: jwtService.sign(payload, {
      secret: env.JWT_REFRESH_SECRET,
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    }),
  };
}

