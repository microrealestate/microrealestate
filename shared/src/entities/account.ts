export interface AccountType {
  _id: string;
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  mustChangePassword?: boolean;
  sessionVersion?: number;
  createdDate?: string;
}
