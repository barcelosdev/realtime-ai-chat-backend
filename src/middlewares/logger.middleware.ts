import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    const { method, originalUrl, ip } = req;

    // Don't log sensitive data
    const logData: any = {
      method,
      url: originalUrl,
      ip,
      timestamp: new Date().toISOString(),
    };

    // Only log body for non-sensitive endpoints
    if (
      !originalUrl.includes('/auth/register') &&
      !originalUrl.includes('/auth/login')
    ) {
      logData.body = req.body;
    }

    res.on('finish', () => {
      const duration = Date.now() - start;
      const { statusCode } = res;
      console.log(
        JSON.stringify({
          ...logData,
          statusCode,
          duration: `${duration}ms`,
        }),
      );
    });

    next();
  }
}

