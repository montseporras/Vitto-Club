import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { InvalidImageException } from '../../../images/application/invalid-image.exception.js';
import { DomainError } from '../../domain/errors/domain.error.js';

const STATUS_NAMES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Internal Server Error',
};

// Mismo patrón que rewards, redemptions y consumptions: HttpException respeta su status/message/code/details tal
// cual (incluido el 403 con su code y los 409 de las notificaciones); DomainError se mapea a 400; cualquier otra
// cosa es un error inesperado, se registra y se responde genérico.
@Catch()
export class NotificationsExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(NotificationsExceptionFilter.name);

  catch(raised: unknown, host: ArgumentsHost) {
    // PROMO-CATALOGO: una foto que pasa el límite de multer llega como 413; se responde 400 INVALID_IMAGE, como en
    // la foto de la recompensa (S5 §3.5.1)
    const exception = raised instanceof PayloadTooLargeException ? new InvalidImageException() : raised;
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Unexpected error.';
    let details: { field: string; message: string }[] | undefined;
    let code: string | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const bodyObj = body as Record<string, unknown>;
        message = (bodyObj.message as string | string[]) ?? exception.message;
        details = bodyObj.details as { field: string; message: string }[] | undefined;
        code = typeof bodyObj.code === 'string' ? bodyObj.code : undefined;
      }
    } else if (exception instanceof DomainError) {
      statusCode = HttpStatus.BAD_REQUEST;
      message = exception.message;
      if (exception.field) {
        details = [{ field: exception.field, message: exception.message }];
      }
    } else {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    }

    response.status(statusCode).json({
      statusCode,
      error: STATUS_NAMES[statusCode] ?? 'Error',
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
      ...(details ? { details } : {}),
      ...(code ? { code } : {}),
    });
  }
}
