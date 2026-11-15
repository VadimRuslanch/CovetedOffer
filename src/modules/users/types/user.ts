export interface User {
  id: number;
  login: string;
  email: string;
  passwordHash: string;
  age: number;
  description: string;
  createdAt: Date;
  refreshTokenHash: string | null;
  deletedAt: Date | null;
}
