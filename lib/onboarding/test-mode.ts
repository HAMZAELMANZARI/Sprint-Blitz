export const ONBOARDING_TEST_FIXTURE = {
  teamName: 'Onboarding Test Team',
  identifier: 'TESTTEAM',
  ownerEmail: 'owner.test@sprintblitz.dev',
  memberEmail: 'member.test@sprintblitz.dev',
  password: 'SprintBlitz123!',
  // A deliberately misleading job title used to prove it grants no permissions.
  memberJobTitle: 'Owner',
} as const;

export function isOnboardingTestMode(): boolean {
  return (process.env.ONBOARDING_TEST_MODE ?? '').trim().toLowerCase() === 'true';
}
