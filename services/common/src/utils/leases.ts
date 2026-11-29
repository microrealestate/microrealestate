import { type RentFrequency, rentFrequencyOf } from '@microrealestate/shared';
import type { ClientSession } from 'mongoose';
import { Collections } from '..';

export async function findRentFrequency(
  realmId: string,
  leaseId: string | undefined,
  session?: ClientSession
): Promise<RentFrequency> {
  if (!leaseId) {
    return rentFrequencyOf(null);
  }
  const lease = await Collections.Lease.findOne(
    { _id: leaseId, realmId },
    { timeRange: 1 }
  )
    .session(session ?? null)
    .lean();
  return rentFrequencyOf(lease);
}
