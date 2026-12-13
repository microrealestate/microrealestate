import type {
  DueDay,
  RentFrequency,
  RentPaymentTiming
} from '../../../entities/lease';
import type { LeaseData } from './types';

export type RequestParams = { id: string };
export type RequestBody = {
  _id: string;
  name: string;
  description?: string;
  numberOfTerms?: number;
  rentFrequency?: RentFrequency;
  dueDay?: DueDay | null;
  dueMonth?: number | null;
  avoidWeekend?: boolean;
  paymentTiming?: RentPaymentTiming;
  active?: boolean;
  autoRenew?: boolean;
  stepperMode?: boolean;
};
export type ResponseBody = LeaseData;
