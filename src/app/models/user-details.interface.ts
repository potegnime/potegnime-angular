export interface UserDetails {
  username: string;
  email: string;
  joined: string;
  role: 'user' | 'admin';
  hasPfp?: boolean;
  bio?: string | null;
  country?: string | null;
}
