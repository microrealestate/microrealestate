'use client';

import { SubmitButton } from '@microrealestate/commonui/components/formfields/SubmitButton';
import { TextField } from '@microrealestate/commonui/components/formfields/TextField';
import { toast } from '@microrealestate/commonui/components/ui/sonner';
import { Form, Formik } from 'formik';
import { useTranslations } from 'next-intl';
import { use, useState } from 'react';
import * as Yup from 'yup';
import Loading from '@/components/loading';
import { useRouter } from '@/i18n/navigation';
import apiClient from '@/utils/fetch/client';

const signInFormSchema = Yup.object({
  email: Yup.string().email().required()
});

type SignInFormValues = Yup.InferType<typeof signInFormSchema>;

export default function SignIn(props: {
  searchParams: Promise<{ email?: string }>;
}) {
  const t = useTranslations('common');
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const initialValues = { email: use(props.searchParams).email ?? '' };

  async function onSubmit(values: SignInFormValues) {
    try {
      setLoading(true);
      const response = await apiClient.post(
        '/api/v2/authenticator/tenant/signin',
        {
          email: values.email
        }
      );
      if (response.status >= 200 && response.status < 300) {
        return router.replace(`/otp/${encodeURIComponent(values.email)}`);
      }
    } catch (error) {
      console.error(error);
    }
    toast.error(t('There was an error while signing in.'));
    setLoading(false);
  }

  return (
    <>
      {loading && <Loading fullScreen />}
      <Formik
        enableReinitialize={true}
        initialValues={initialValues}
        validationSchema={signInFormSchema}
        onSubmit={onSubmit}
      >
        {() => {
          return (
            <Form className="space-y-10 w-full">
              <div className="p-5 w-full m-auto space-y-6 md:p-0 md:max-w-sm">
                <div className="space-y-2 pb-5">
                  <div className="text-2xl font-medium text-secondary-foreground">
                    {t('Welcome to your tenant space')}
                  </div>
                  <p className="text-muted-foreground">
                    {t(
                      'Enter your email address. We will send you a code to sign in.'
                    )}
                  </p>
                </div>
                <TextField
                  label={t('Your email')}
                  name="email"
                  autoComplete="username"
                  autoFocus
                  disabled={loading}
                />
                <SubmitButton label={t('Sign in')} className="w-1/2" />
              </div>
            </Form>
          );
        }}
      </Formik>
    </>
  );
}
