import type { BankInfo, CompanyInfo } from '../../../common';

import type { RealmType, ReverseProxy } from '../../../entities/realm';

export type RealmThirdParties = NonNullable<RealmType['thirdParties']>;

export type RealmThirdPartiesRequestBody = {
  smtp?: RealmThirdParties['smtp'] & { passwordUpdated?: boolean };
};

export type RealmData = Omit<
  RealmType,
  'thirdParties' | 'bankInfo' | 'companyInfo'
> & {
  bankInfo?: BankInfo;
  companyInfo?: CompanyInfo;
  thirdParties?: RealmThirdParties;
  reverseProxy?: ReverseProxy;
};
