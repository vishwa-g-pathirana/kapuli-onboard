import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from 'src/user/user.entity';
import { Auth } from './auth.entity';
import { buildAuthResponse } from './utils/auth-response.util';

// ✅ Define a proper type for JWT payload
interface JwtPayload {
  sub: number;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(Auth) private readonly authRepo: Repository<Auth>,
    private readonly jwtService: JwtService,
  ) {}

  // ✅ Register
  async register(name: string, email: string, password: string) {
    const existing = await this.usersRepo.findOne({ where: { email } });
    if (existing) throw new UnauthorizedException('Email already in use');

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.usersRepo.create({ name, email, password: hashedPassword });
    await this.usersRepo.save(user);

    const tokens = await this.getTokens(user);
    return buildAuthResponse(user, tokens);
  }

  // ✅ Login
  async login(email: string, password: string) {
    const user = await this.usersRepo.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.getTokens(user);
    return buildAuthResponse(user, tokens);
  }

  // ✅ Refresh token (typed and safe)
  async refreshToken(refreshToken: string) {
    const decoded: unknown = this.jwtService.decode(refreshToken);

    // Type guard to check payload structure
    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded) || !('email' in decoded)) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const payload = decoded as JwtPayload;

    const auth = await this.authRepo.findOne({
      where: { user: { id: payload.sub }, refreshToken },
      relations: ['user'],
    });

    if (!auth) throw new UnauthorizedException('Invalid or expired refresh token');

    return this.getTokens(auth.user);
  }

  // ✅ Logout (typed and safe)
  async logout(refreshToken: string) {
    const decoded: unknown = this.jwtService.decode(refreshToken);

    if (!decoded || typeof decoded !== 'object' || !('sub' in decoded)) return;
    const payload = decoded as JwtPayload;

    const auth = await this.authRepo.findOne({ where: { user: { id: payload.sub } } });
    if (!auth) return;

    auth.refreshToken = null;
    await this.authRepo.save(auth);
  }

  // ✅ Generate tokens & save refresh token
  private async getTokens(user: User) {
    const payload: JwtPayload = { sub: user.id, email: user.email };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    const refreshTokenRaw = this.jwtService.sign(payload, { expiresIn: '7d' });

    let auth = await this.authRepo.findOne({ where: { user: { id: user.id } } });
    if (!auth) {
      auth = this.authRepo.create({ user, refreshToken: refreshTokenRaw });
    } else {
      auth.refreshToken = refreshTokenRaw;
    }

    await this.authRepo.save(auth);
    return { accessToken, refreshToken: refreshTokenRaw };
  }
}
