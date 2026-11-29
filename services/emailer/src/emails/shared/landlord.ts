import { ServiceError } from '@microrealestate/common';
import {
  landlordName,
  type Member,
  type RealmType
} from '@microrealestate/shared';

export type LandlordData = ReturnType<typeof toLandlordData>;

export function toLandlordData(realm: RealmType) {
  const name = landlordName(realm);
  const hasCompanyInfo = !!realm.companyInfo;
  return {
    ...realm,
    name,
    hasCompanyInfo,
    legalName:
      realm.isCompany && realm.companyInfo?.legalStructure
        ? `${realm.companyInfo.legalStructure} ${name}`
        : name,
    hasBankInfo: !!realm.bankInfo?.iban,
    hasAddress: !!realm.addresses?.length,
    hasContact: !!realm.contacts?.length,
    members: [realm.member1, realm.member2].filter(
      (member): member is Member => !!member?.email
    )
  };
}

export function appUrl(realm: RealmType, pathname: string): string {
  if (!realm.webServer?.domain) {
    throw new ServiceError('missing domain', 422);
  }
  const scheme = realm.webServer.httpsEnabled ? 'https' : 'http';
  return `${scheme}://${realm.webServer.domain}${pathname}`;
}
