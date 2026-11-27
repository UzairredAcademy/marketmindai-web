import AuthForm from '@/components/AuthForm';

export const metadata = { title: 'Sign in | MarketMindAI' };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
