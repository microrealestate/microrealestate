import type { API, PeriodUnit } from '@microrealestate/shared';
import type { Moment } from 'moment';
import type { RentSort, RentSortKey } from './rentView';

export type MonthRent = API.Landlord.Rent.RentViewData & {
  _id: string;
  occupant: API.Landlord.Tenant.OccupantData & { hasContactEmails: boolean };
};

export type MonthRents = {
  overview: API.Landlord.Rent.RentsOverview;
  rents: MonthRent[];
};

export type PagePeriod = { unit: PeriodUnit; from: Moment; to: Moment };

export type RentTableViewProps = {
  rents: MonthRent[];
  onDetails: (rent: MonthRent) => void;
  selectableIds: string[];
  canSelect: boolean;
  sort: RentSort;
  onSort: (key: RentSortKey) => void;
  pagePeriod: PagePeriod;
};
