
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(
    err: unknown,
    user: TUser | false | null,
    info: unknown,
  ): TUser | null {
    if (err) {
      throw err;
    }

    if (!user) {
      if (
        info instanceof Error &&
        info.message === 'No auth token'
      ) {
        return null;
      }

      if (info instanceof Error) {
        throw info;
      }

      throw new UnauthorizedException(
        'Invalid authentication token',
      );
    }

    return user as TUser;
  }
}
