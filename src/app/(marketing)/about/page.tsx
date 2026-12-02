import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function AboutPage() {
  return (
    <MarketingEditorialPage
      title="About Northstar Workflow"
      subtitle="Built to bridge academic innovation and production global freelancing inside one trusted architecture."
      sections={[
        {
          heading: 'Single Identity Across Roles',
          body: 'Operate as a Client, Freelancer, Agency collective, or verified Campus participant without managing fragmented accounts.',
        },
        {
          heading: 'Cross-Platform Continuity',
          body: 'Available seamlessly across Next.js Web, Android, iOS, and Flutter Desktop environments backed by NestJS and Neon PostgreSQL.',
        },
      ]}
    />
  );
}
