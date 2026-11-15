import { User } from './user.js';

export type PublicProfile = Pick<User, 'id' | 'login' | 'age' | 'description'>;
