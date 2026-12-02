import { MarketingEditorialPage } from '@/features/marketing/ui/MarketingEditorialPage';

export default function PrivacyPage() {
  return (
    <MarketingEditorialPage
      title="Privacy Policy"
      subtitle="Strict data minimization, zero PII in public directories, and hashed refresh session storage."
      sections={[
        {
          heading: 'Public Directory Redaction',
          body: 'Public talent directories and project listings omit personal emails, phone numbers, credentials, and private tenant tokens.',
        },
        {
          heading: 'Session & Credential Security',
          body: 'Passwords are hashed with Argon2id and refresh tokens are stored strictly as SHA-256 hashes with reuse detection.',
        },
      ]}
    />
  );
}
