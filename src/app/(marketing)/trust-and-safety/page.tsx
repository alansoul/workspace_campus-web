import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function TrustAndSafetyPage() {
  return (
    <MarketingEditorialPage
      title="Trust, Security & Payment Protection"
      subtitle="Engineered with strict multi-tenant campus boundaries, idempotent webhooks, and immutable double-entry ledgers."
      sections={[
        {
          heading: 'Signed Gateway Webhooks Only',
          body: 'Client browsers never confirm escrow funding directly. Only constant-time HMAC-verified provider webhooks unlock FUNDED state.',
        },
        {
          heading: 'Balanced Double-Entry Ledger',
          body: 'Every escrow fund, commission split, refund, and payout enforces DEBIT === CREDIT equality in minor integer currency units.',
        },
        {
          heading: 'IDOR & Role Escalation Prevention',
          body: 'Contracts, chat rooms, sessions, and org teams validate strict participant ownership and verified admin capabilities server-side.',
        },
        {
          heading: 'Verified Campus Tenant Isolation',
          body: 'CAMPUS-scoped briefs remain strictly visible only to students and faculty verified against matching university domains.',
        },
      ]}
    />
  );
}
