import { DateFormat } from '@microrealestate/common';
import Handlebars from 'handlebars';
import i18n from 'i18n';
import moment from 'moment';

interface HelperOptions {
  hash?: Record<string, unknown>;
}

function _split(params: unknown[]): [unknown[], HelperOptions | undefined] {
  return [
    params.slice(0, -1),
    params[params.length - 1] as HelperOptions | undefined
  ];
}

export default function ({
  locale,
  currency
}: {
  locale: string;
  currency: string;
}) {
  moment.locale(locale);
  i18n.setLocale(locale);

  return {
    t: (...params: unknown[]) => {
      const [args, options] = _split(params);
      const [message] = args as [string];
      const namedParams = options?.hash as Record<string, string> | undefined;
      return new Handlebars.SafeString(
        namedParams && Object.keys(namedParams).length
          ? i18n.__(message, namedParams)
          : i18n.__(message)
      );
    },
    formatNumber: (...params: unknown[]) => {
      const [args] = _split(params);
      const [value, style = 'decimal', minimumFractionDigits = 2] = args as [
        number,
        string?,
        number?
      ];

      if (['currency', 'decimal'].includes(style)) {
        return Intl.NumberFormat(locale, {
          style: style as 'currency' | 'decimal',
          currency,
          minimumFractionDigits
        }).format(value);
      }

      if (style === 'percent') {
        return Number(value).toLocaleString(locale, {
          style: 'percent',
          minimumFractionDigits
        });
      }

      return value;
    },
    formatDate: (...params: unknown[]) => {
      const [args] = _split(params);
      const [dateTxt, localizedFormat] = args as [string, string];
      return moment(dateTxt, DateFormat.DATE_FORMAT).format(localizedFormat);
    },
    formatTerm: (...params: unknown[]) => {
      const [args] = _split(params);
      const [termTxt, timeRange] = args as [string, string];
      const term = moment(termTxt, 'YYYYMMDDHH');
      if (timeRange === 'days') {
        return term.format('LL');
      }

      if (timeRange === 'weeks') {
        return `${term.format('MMM')} ${term
          .startOf('week')
          .format('Do')} - ${term.endOf('week').format('Do')}`;
      }

      if (timeRange === 'months') {
        return term.format('MMMM YYYY');
      }

      if (timeRange === 'quarters') {
        return i18n.__('Q{{quarter}} {{year}}', {
          quarter: term.format('Q'),
          year: term.format('YYYY')
        });
      }

      if (timeRange === 'years') {
        return term.format('YYYY');
      }
      return termTxt;
    }
  };
}
