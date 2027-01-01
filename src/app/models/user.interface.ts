export interface UserModel {
  username: string;
  email: string;
  role: 'user' | 'admin';
  hasPfp: boolean;
  joined: string;
  bio: string | null;
  country: string | null;
}
