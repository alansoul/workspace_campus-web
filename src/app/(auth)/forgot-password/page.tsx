import { Suspense } from 'react';
import { ModernAuthCard } from '@/features/auth/ui/ModernAuthCard';

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <ModernAuthCard initialMode="signin" />
    </Suspense>
  );
}
