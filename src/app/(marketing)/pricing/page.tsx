import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function PricingPage() {
  return (
    <MarketingEditorialPage
      title="Transparent platform pricing & escrow fees"
      subtitle="No hidden markups or synthetic wallet charges. Platform commissions are calculated deterministically per settled milestone."
      sections={[
        {
          heading: 'Standard Freelancer & Client Fee: 10%',
          body: 'Charged in basis points (1000 bps) only upon approved milestone release, recorded transparently on every generated invoice.',
        },
        {
          heading: 'Free Workspace Accounts & Role Switching',
          body: 'One account supports Client hiring, Freelancer delivery, and Agency collaboration at zero recurring seat cost.',
        },
        {
          heading: 'Gateway Processing & Split Settlements',
          body: 'Powered by Razorpay Route and Cashfree Easy Split with sandbox verification prior to live KYC payouts.',
        },
        {
          heading: 'Dispute Protection Included',
          body: 'Every funded milestone includes formal evidence submission, freeze safeguards, and human/admin governance arbitration.',
        },
      ]}
    />
  );
}
