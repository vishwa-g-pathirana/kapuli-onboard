import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';

// ✅ Export this interface for reusability
export interface JwtPayload {
  sub: string;
  email: string;
}

// ✅ Define a typed Request with cookies
interface RequestWithCookies extends Request {
  cookies: Record<string, string>;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req?: RequestWithCookies): string | null => {
          if (!req || !req.cookies) return null;
          const token = req.cookies.access_token;
          return token ?? null;
        },
      ]),
      secretOrKey: process.env.JWT_SECRET || 'super-secret-key',
    });
  }

  // ✅ No need for async since there’s no await
  validate(payload: JwtPayload): { id: string; email: string } {
    return { id: payload.sub, email: payload.email };
  }
}
