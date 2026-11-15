export interface NewUserData {
  login: string;
  email: string;
  passwordHash: string;
  age: number;
  description: string;
  refreshTokenHash: string | null;
}
