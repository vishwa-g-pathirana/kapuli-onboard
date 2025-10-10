import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { JwtPayload } from './jwt.strategy'; // import your typed payload

// Extend Express Request to include typed `user`
interface RequestWithUser extends Request {
  user?: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const authHeader = req.headers['authorization'];

    if (!authHeader) throw new UnauthorizedException('Authorization header missing');

    const [, token] = authHeader.split(' ');
    if (!token) throw new UnauthorizedException('Token missing');

    try {
      // ✅ Tell TS that payload is JwtPayload
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      req.user = payload; // ✅ typed assignment
      return true;
    } catch (err: unknown) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
