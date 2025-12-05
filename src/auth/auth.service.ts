import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '../prisma/client';
import { hashPassword, comparePassword } from '../utils/password.util';
import { sanitizeEmail } from '../utils/sanitize.util';
import { createTokenPair, JwtPayload, TokenPair } from '../utils/jwt.util';
import { getEnv } from '../config/env.config';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

  async register(dto: RegisterDto): Promise<TokenPair> {
    const email = sanitizeEmail(dto.email);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password and create user
    const passwordHash = await hashPassword(dto.password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
      },
    });

    // Generate tokens
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };

    return createTokenPair(this.jwtService, payload);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const email = sanitizeEmail(dto.email);

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isValid = await comparePassword(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate tokens
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };

    return createTokenPair(this.jwtService, payload);
  }

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    try {
      const env = getEnv();
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: env.JWT_REFRESH_SECRET,
      });

      // Verify user still exists
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new token pair
      return createTokenPair(this.jwtService, {
        sub: user.id,
        email: user.email,
      });
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}

