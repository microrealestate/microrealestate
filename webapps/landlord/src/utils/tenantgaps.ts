import type { API } from '@microrealestate/shared';
import moment from 'moment';

export const TENANT_CHECKS = [
  'setup',
  'contact',
  'documents',
  'deposit'
] as const;
export type TenantCheck = (typeof TENANT_CHECKS)[number];

export type TenantGapLevel = 'blocking' | 'warning';

export type TenantGapReason =
  | 'setup_unfinished'
  | 'no_lease'
  | 'no_property'
  | 'no_contact'
  | 'no_email'
  | 'no_phone'
  | 'documents_missing'
  | 'documents_expiring'
  | 'deposit_missing';

export type TenantGap = {
  check: TenantCheck;
  level: TenantGapLevel;
  reason: TenantGapReason;
  count?: number;
  amount?: number;
};

const EXPIRY_WARNING_DAYS = 30;

type GapOccupant = Pick<
  API.Landlord.Tenant.OccupantData,
  | 'stepperMode'
  | 'leaseId'
  | 'beginDate'
  | 'properties'
  | 'contacts'
  | 'filesToUpload'
  | 'expectedSecurityDeposit'
  | 'securityDeposit'
  | 'terminated'
>;

function setupGap(occupant: GapOccupant): TenantGap | undefined {
  if (occupant.stepperMode) {
    return { check: 'setup', level: 'blocking', reason: 'setup_unfinished' };
  }
  if (!occupant.leaseId || !occupant.beginDate) {
    return { check: 'setup', level: 'blocking', reason: 'no_lease' };
  }
  if (!occupant.properties?.length) {
    return { check: 'setup', level: 'blocking', reason: 'no_property' };
  }
}

function contactGap({ contacts = [] }: GapOccupant): TenantGap | undefined {
  const hasEmail = contacts.some(({ email }) => !!email);
  const hasPhone = contacts.some(({ phone1, phone2 }) => !!(phone1 || phone2));
  if (!hasEmail && !hasPhone) {
    return { check: 'contact', level: 'blocking', reason: 'no_contact' };
  }
  if (!hasEmail) {
    return { check: 'contact', level: 'blocking', reason: 'no_email' };
  }
  if (!hasPhone) {
    return { check: 'contact', level: 'warning', reason: 'no_phone' };
  }
}

function documentsGap(
  { filesToUpload = [] }: GapOccupant,
  today: Date
): TenantGap | undefined {
  const missing = filesToUpload.filter(({ missing }) => missing).length;
  if (missing) {
    return {
      check: 'documents',
      level: 'blocking',
      reason: 'documents_missing',
      count: missing
    };
  }

  const warningDate = moment(today).add(EXPIRY_WARNING_DAYS, 'days');
  const expiring = filesToUpload.filter(({ documents }) =>
    documents.some(
      ({ expiryDate }) =>
        !!expiryDate &&
        moment(expiryDate).isBetween(today, warningDate, 'day', '[]')
    )
  ).length;
  if (expiring) {
    return {
      check: 'documents',
      level: 'warning',
      reason: 'documents_expiring',
      count: expiring
    };
  }
}

function depositGap({
  expectedSecurityDeposit = 0,
  securityDeposit = []
}: GapOccupant): TenantGap | undefined {
  const received = securityDeposit.reduce(
    (sum, { amount }) => sum + (amount || 0),
    0
  );
  if (expectedSecurityDeposit > received) {
    return {
      check: 'deposit',
      level: 'warning',
      reason: 'deposit_missing',
      amount: expectedSecurityDeposit - received
    };
  }
}

export function tenantGaps(occupant: GapOccupant, today: Date): TenantGap[] {
  if (!occupant.terminated) {
    const setup = setupGap(occupant);
    if (setup) {
      return [setup];
    }
  }
  const gaps = occupant.terminated
    ? [documentsGap(occupant, today), depositGap(occupant)]
    : [
        contactGap(occupant),
        documentsGap(occupant, today),
        depositGap(occupant)
      ];
  return gaps.filter((gap): gap is TenantGap => !!gap);
}
