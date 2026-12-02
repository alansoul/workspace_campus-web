import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function ContactPage() {
  return (
    <MarketingEditorialPage
      title="Contact Northstar Support"
      subtitle="Reach marketplace operations, university onboarding partners, or security response teams."
      sections={[
        {
          heading: 'Platform & University Onboarding',
          body: 'Institutions seeking verified domain registration and campus talent workspaces can coordinate onboarding through Campus Admin Setup.',
        },
        {
          heading: 'Security & Incident Disclosures',
          body: 'Authenticated accounts can manage active device sessions at Settings -> Security or escalate contract disputes in-app.',
        },
      ]}
    />
  );
}
