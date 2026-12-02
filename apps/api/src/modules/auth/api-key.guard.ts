import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const key = request.headers['x-api-key'];

    if (!key) {
      throw new UnauthorizedException('Missing X-API-Key header');
    }

    const user = await this.auth.validateApiKey(key);
    if (!user) {
      throw new UnauthorizedException('Invalid or revoked API key');
    }

    request.user = user;
    return true;
  }
}
