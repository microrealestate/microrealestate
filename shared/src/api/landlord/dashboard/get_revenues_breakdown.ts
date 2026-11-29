import type { PeriodUnit } from '../../../common/period';

export type RequestQuery = { from: string; to: string; unit: PeriodUnit };

export type ResponseBody = {
  period: string;
  paid: number;
  notPaid: number;
}[];
