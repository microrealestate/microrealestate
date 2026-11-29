import type { RentsOverview, RentViewData } from './types';

export type RequestParams = Record<string, never>;
export type RequestQuery = { from: string; to: string };
export type RequestBody = Record<string, never>;
export type ResponseBody = {
  overview: RentsOverview;
  rents: RentViewData[];
};
