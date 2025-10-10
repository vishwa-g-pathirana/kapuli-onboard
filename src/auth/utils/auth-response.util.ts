import { User } from '../../user/user.entity';
import { buildUserResponse } from './user.util';

export function buildAuthResponse(
  user: User,
  tokens: { accessToken: string; refreshToken: string },
) {
  return {
    ...buildUserResponse(user),
    tokens,
  };
}
