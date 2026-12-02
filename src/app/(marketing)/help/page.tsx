import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function HelpCenterPage() {
  return (
    <MarketingEditorialPage
      title="Help Center & Documentation"
      subtitle="Guidance for publishing briefs, funding sandbox milestones, submitting deliverables, and requesting payouts."
      sections={[
        {
          heading: 'Funding & Escrow Release',
          body: 'Clients initiate Razorpay or Cashfree orders from the contract workspace. Milestones unlock FUNDED only after webhook confirmation.',
        },
        {
          heading: 'Dispute Resolution & SLA',
          body: 'Open disputes from any contract workspace with supporting notes. Governance operators review evidence and settle via ledger release or refund.',
        },
      ]}
    />
  );
}
