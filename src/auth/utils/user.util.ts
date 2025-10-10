import { User } from '../../user/user.entity';
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

export function buildUserResponse(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}
