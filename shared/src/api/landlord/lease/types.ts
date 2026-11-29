import type { LeaseType, RentFrequency } from '../../../entities/lease';

export type LeaseData = Omit<LeaseType, 'active' | 'timeRange'> & {
  rentFrequency?: RentFrequency;
  active?: boolean;
  usedByTenants: boolean;
};
