import type { Rent } from '../../../entities/tenant';

export type RequestQuery = { from: string; to: string };

export type ResponseBody = {
  tenant: {
    _id: string;
    name: string;
    reference: string;
  };
  balance: number;
  rent: Rent;
}[];
