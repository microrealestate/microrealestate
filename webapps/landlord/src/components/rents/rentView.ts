import moment from 'moment';
import type { MonthRent, PagePeriod } from './types';

export type RentSortKey = 'tenant' | 'due' | 'left';
export type RentSort = { key: RentSortKey; direction: 1 | -1 };

export const DEFAULT_RENT_SORT: RentSort = { key: 'left', direction: -1 };

export function leftToPay(rent: MonthRent) {
  return -rent.newBalance;
}

export function showsPeriod(rent: MonthRent, { unit, from, to }: PagePeriod) {
  const term = moment(String(rent.term), 'YYYYMMDDHH');
  return !(
    rent.occupant.rentFrequency === unit &&
    term.isBetween(from, to, undefined, '[]')
  );
}

export function paidPercent(rent: MonthRent) {
  if (rent.totalAmount <= 0) {
    return 100;
  }
  return Math.min(100, Math.round((rent.payment / rent.totalAmount) * 100));
}

export const RENT_STATUSES = [
  'notpaid',
  'partiallypaid',
  'upcoming',
  'paid'
] as const;
export type RentStatusValue = (typeof RENT_STATUSES)[number];

export function rentStatus(rent: MonthRent): RentStatusValue {
  if (
    rent.status === 'paid' ||
    rent.status === 'partiallypaid' ||
    rent.status === 'notpaid'
  ) {
    return rent.status;
  }
  return 'upcoming';
}

export function sortRents(rents: MonthRent[], { key, direction }: RentSort) {
  const value = (rent: MonthRent): string | number => {
    switch (key) {
      case 'tenant':
        return (rent.occupant.name ?? '').toLowerCase();
      case 'due':
        return rent.dueDate
          ? moment(rent.dueDate).valueOf()
          : moment(String(rent.term), 'YYYYMMDDHH').valueOf();
      default:
        return leftToPay(rent);
    }
  };
  return [...rents].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    if (va === vb) {
      return 0;
    }
    return (va > vb ? 1 : -1) * direction;
  });
}

export function rentPropertyList(
  rent: MonthRent
): { id: string; name: string }[] {
  return (rent.occupant.properties ?? [])
    .filter(({ property }) => !!property?.name)
    .map(({ propertyId, property }) => ({
      id: String(propertyId),
      name: property.name
    }));
}

export function rentKey(rent: Pick<MonthRent, '_id' | 'term'>) {
  return `${rent._id}_${rent.term}`;
}
