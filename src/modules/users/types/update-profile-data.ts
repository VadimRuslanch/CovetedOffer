import { User } from './user.js';

export type UpdateProfileData = Partial<
  Pick<User, 'login' | 'email' | 'age' | 'description'>
>;
