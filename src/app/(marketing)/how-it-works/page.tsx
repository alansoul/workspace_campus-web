import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function HowItWorksPage() {
  return (
    <MarketingEditorialPage
      title="How Northstar Workflow works"
      subtitle="A unified operating environment from project discovery and milestone escrow to verified payouts."
      sections={[
        {
          heading: '1. Publish a scoped brief',
          body: 'Clients configure fixed, hourly, or milestone contracts scoped globally or exclusively to verified university campuses.',
        },
        {
          heading: '2. Explainable proposal ranking',
          body: 'Specialists and agency collectives submit structured proposals scored transparently on skills, experience, rate alignment, and campus trust.',
        },
        {
          heading: '3. Signed webhook escrow funding',
          body: 'Milestones lock funds via Razorpay Route or Cashfree Easy Split orders verified only by cryptographic HMAC gateway webhooks.',
        },
        {
          heading: '4. Double-entry settlement & payouts',
          body: 'Every escrow release creates balanced immutable ledger postings, platform GST invoices, and verified beneficiary bank withdrawals.',
        },
      ]}
    />
  );
}
