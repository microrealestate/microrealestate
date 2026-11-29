import type { RentEmailName } from '../../../entities/email';
import type { Payment } from '../../../entities/tenant';
import type { OccupantData } from '../tenant/types';

export type RentsOverview = {
  countAll: number;
  countPaid: number;
  countPartiallyPaid: number;
  countNotPaid: number;
  countCredit: number;
  totalToPay: number;
  totalPaid: number;
  totalNotPaid: number;
  totalCredit: number;
};

export type PatchRentPaymentRequestBody = {
  _id: string;
  payments?: (Partial<Pick<Payment, 'type' | 'reference'>> & {
    amount?: number;
    date?: string | null;
    description?: string;
  })[];
  promo?: number;
  notepromo?: string | null;
  extracharge?: number;
  noteextracharge?: string | null;
  description?: string;
};

export type RentEmailSendRecord = {
  sentTo: string[];
  sentDate: string;
};

export type RentEmailStatusPayload = {
  status: Record<RentEmailName, boolean>;
  last: Partial<Record<RentEmailName, RentEmailSendRecord>>;
  count: Record<RentEmailName, number> & { allRentnotice: number };
} & Record<string, RentEmailSendRecord[] | unknown>;

export type RentViewData = {
  _id?: string;
  term: number;
  balance: number;
  newBalance: number;
  hasMultiplePayments: boolean;
  payment: number;
  payments?: (Payment & { description?: string })[];
  discount: number;
  totalAmount: number;
  totalWithoutBalanceAmount: number;
  totalToPay: number;
  description?: string;
  countMonthNotPaid: number;
  paymentStatus: { month: number; status: string }[];
  promo?: number;
  notepromo?: string;
  extracharge?: number;
  noteextracharge?: string;
  totalWithoutVatAmount?: number;
  vatAmount?: number;
  status: string;
  dueDate?: string;
  emailStatus?: RentEmailStatusPayload;
  occupant?: OccupantData;
  vatRatio?: number;
  uid?: string;
  active?: string;
};
