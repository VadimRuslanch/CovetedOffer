import { User } from './user.js';

export type OwnProfile = Pick<User, 'login' | 'email' | 'age' | 'description'>;
