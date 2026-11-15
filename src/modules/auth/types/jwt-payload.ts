export type JwtPayload = {
  sub: number;
  token: 'access_token' | 'refresh_token';
};