export type RequestQuery = { from: string; to: string };

export type ResponseBody = {
  paid: number;
  notPaid: number;
  paidCount: number;
  partiallyPaidCount: number;
  notPaidCount: number;
};
