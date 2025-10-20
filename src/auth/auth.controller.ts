import {
  Controller,
  Post,
  Get,
  Body,
  HttpException,
  HttpStatus,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiResponse as SwaggerResponse,
} from '@nestjs/swagger';
import { ResponseDto } from 'src/dto/response.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RegisterDto } from './dto/register-user.dto';
import { LoginDto } from './dto/login-user.dto';
import { Request } from 'express';
import { JwtPayload } from './jwt.strategy';
import { seconds, SkipThrottle, Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: 'Register a new user' })
  @SwaggerResponse({
    status: 201,
    description: 'User registered successfully',
    type: ResponseDto,
  })
  @Throttle({
    short: { limit: 2, ttl: seconds(1) },
    medium: { limit: 5, ttl: seconds(10) },
    long: { limit: 20, ttl: seconds(60) },
  })
  @Post('register')
  async register(@Body() body: RegisterDto) {
    try {
      const response = await this.authService.register(body.name, body.email, body.password);
      return ResponseDto.success(response, 'Registration successful');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      throw new HttpException(ResponseDto.error(message), HttpStatus.BAD_REQUEST);
    }
  }

  @ApiOperation({ summary: 'Login with email and password' })
  @SwaggerResponse({
    status: 200,
    description: 'User logged in successfully',
    type: ResponseDto,
  })
  @Throttle({
    short: { limit: 2, ttl: seconds(1) },
    medium: { limit: 5, ttl: seconds(10) },
    long: { limit: 20, ttl: seconds(60) },
  })
  @Post('login')
  async login(@Body() body: LoginDto) {
    try {
      const response = await this.authService.login(body.email, body.password);
      return ResponseDto.success(response, 'Login successful');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      throw new HttpException(ResponseDto.error(message), HttpStatus.UNAUTHORIZED);
    }
  }

  @ApiOperation({ summary: 'Refresh access token' })
  @SwaggerResponse({
    status: 200,
    description: 'Token refreshed successfully',
    type: ResponseDto,
  })
  @Post('refresh')
  async refresh(@Body('refreshToken') refreshToken?: string) {
    if (!refreshToken) {
      throw new HttpException(ResponseDto.error('Refresh token missing'), HttpStatus.BAD_REQUEST);
    }

    try {
      const response = await this.authService.refreshToken(refreshToken);
      return ResponseDto.success(response, 'Token refreshed successfully');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Token refresh failed';
      throw new HttpException(ResponseDto.error(message), HttpStatus.UNAUTHORIZED);
    }
  }

  @ApiOperation({ summary: 'Logout user' })
  @SwaggerResponse({
    status: 200,
    description: 'Logout successful',
    type: ResponseDto,
  })
  @Post('logout')
  async logout(@Body('refreshToken') refreshToken?: string) {
    if (!refreshToken) {
      throw new HttpException(ResponseDto.error('Refresh token missing'), HttpStatus.BAD_REQUEST);
    }

    await this.authService.logout(refreshToken);
    return ResponseDto.success(null, 'Logout successful');
  }

  @ApiOperation({ summary: 'Protected route for testing JWT' })
  @ApiBearerAuth('Authorization')
  @SwaggerResponse({
    status: 200,
    description: 'Access granted',
    type: ResponseDto,
  })
  @UseGuards(JwtAuthGuard)
  @SkipThrottle({ default: true })
  @Get('protected')
  protectedRoute(@Req() req: Request & { user?: JwtPayload }): ResponseDto {
    const user = req.user ?? null;
    return ResponseDto.success({ user }, 'Protected route accessed');
  }
}
