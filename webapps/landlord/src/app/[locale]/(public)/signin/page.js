import { setRequestLocale } from 'next-intl/server';
import { isSignUpAvailable } from '@/utils/signup';
import SignInForm from './SignInForm';

export default async function SignIn({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SignInForm signUpAvailable={await isSignUpAvailable()} />;
}
