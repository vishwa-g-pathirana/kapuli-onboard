import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): Promise<string> {
    const headers = req.headers as { [key: string]: string | string[] | undefined } | undefined;
    const forwarded = headers?.['x-forwarded-for'];

    if (forwarded && typeof forwarded === 'string') {
      const ips = forwarded.split(',').map((ip) => ip.trim());
      return Promise.resolve(ips[0] ?? (req.ip as string));
    }

    const ips = req.ips as string[] | undefined;
    return Promise.resolve(ips?.[0] ?? (req.ip as string));
  }
}
