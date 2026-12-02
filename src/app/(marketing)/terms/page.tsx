import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function TermsPage() {
  return (
    <MarketingEditorialPage
      title="Terms of Service"
      subtitle="Clear operating terms governing marketplace contracts, escrow settlements, and intellectual property handoffs."
      sections={[
        {
          heading: 'Milestone Agreements & Commission',
          body: 'Accepted proposals establish binding milestone schedules with a default 10% platform commission split upon client acceptance.',
        },
        {
          heading: 'Deliverable Acceptance & Arbitration',
          body: 'Platform dispute rulings bind escrow ledger release or refund adjustments alongside full immutable audit logs.',
        },
      ]}
    />
  );
}
