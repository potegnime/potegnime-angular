export interface GetUserModel {
  username: string;
  joined: string;
  role: 'user' | 'admin';
  hasPfp?: boolean;
  bio?: string | null;
  country?: string | null;
}
