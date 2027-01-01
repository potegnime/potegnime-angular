import { GetUserModel } from '@models/get-user.interface';

export interface UserSearchModel {
  /** Number of all matching users, not just the ones on this page */
  total: number;
  users: GetUserModel[];
}
