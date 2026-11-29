'use client';

import { Button } from '@microrealestate/commonui/components/ui/button';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@microrealestate/commonui/components/ui/input-otp';
import { RotateCwIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { use, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { BASE_PATH } from '@/utils/basepath';
import apiClient from '@/utils/fetch/client';

export default function OTP(props: {
  params: Promise<{
    email: string;
  }>;
}) {
  const params = use(props.params);
  const t = useTranslations('common');
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const [otpValue, setOtpValue] = useState<string>('');
  const [invalid, setInvalid] = useState<boolean>(false);
  const email = decodeURIComponent(params.email);

  async function onSubmit(otp: string) {
    try {
      setLoading(true);
      const response = await apiClient.get(
        `/api/v2/authenticator/tenant/signedin?${new URLSearchParams({
          otp,
          email
        })}`
      );
      if (response.status >= 200 && response.status < 300) {
        return window.location.replace(`${BASE_PATH}/`);
      }
    } catch (error) {
      console.error(error);
    }
    setOtpValue('');
    setInvalid(true);
    setLoading(false);
  }

  function handleChange(value: string) {
    setOtpValue(value);
    setInvalid(false);
  }

  return (
    <div className="p-5 w-full mx-auto space-y-6 md:p-0 md:max-w-sm">
      <div className="space-y-2 pb-5">
        <div className="text-2xl font-medium text-secondary-foreground">
          {t('Check your email')}
        </div>
        <p className="wrap-break-word text-muted-foreground">
          {t.rich(
            'Enter the 6-digit code we sent to <strong>{email}</strong>.',
            {
              email,
              strong: (chunks) => (
                <span className="font-medium text-foreground">{chunks}</span>
              )
            }
          )}
        </p>
      </div>
      <InputOTP
        value={otpValue}
        maxLength={6}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="^\d+$"
        onComplete={onSubmit}
        onChange={handleChange}
        disabled={loading}
      >
        <InputOTPGroup>
          {Array(6)
            .fill(0)
            .map((_, index) => (
              <InputOTPSlot
                // biome-ignore lint/suspicious/noArrayIndexKey: order not going to change
                key={`slot-${index}`}
                index={index}
                className="bg-card size-12 text-2xl"
              />
            ))}
        </InputOTPGroup>
      </InputOTP>
      <div aria-live="polite" className="text-sm">
        {loading ? (
          <p className="flex items-center gap-2 text-muted-foreground">
            <RotateCwIcon className="size-4 animate-spin" />
            {t('Checking the code...')}
          </p>
        ) : null}
        {invalid ? (
          <p role="alert" className="text-destructive">
            {t('This code is not valid or has expired.')}
          </p>
        ) : null}
      </div>
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>{t('The code is valid for 5 minutes.')}</p>
        <p>{t('No email? Check your spam folder.')}</p>
      </div>
      <Button
        variant="link"
        className="h-auto p-0 whitespace-normal text-left"
        disabled={loading}
        onClick={() =>
          router.replace(`/signin?email=${encodeURIComponent(email)}`)
        }
      >
        {t('Get a new code')}
      </Button>
    </div>
  );
}
