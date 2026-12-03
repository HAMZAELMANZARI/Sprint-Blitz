import { NextResponse } from 'next/server';
import { isOnboardingTestMode, ONBOARDING_TEST_FIXTURE } from '@/lib/onboarding/test-mode';

export async function GET() {
  if (!isOnboardingTestMode()) {
    return NextResponse.json({ enabled: false });
  }

  // The identifier is only returned when test mode is explicitly enabled.
  return NextResponse.json({
    enabled: true,
    teamName: ONBOARDING_TEST_FIXTURE.teamName,
    identifier: ONBOARDING_TEST_FIXTURE.identifier,
    ownerEmail: ONBOARDING_TEST_FIXTURE.ownerEmail,
    memberEmail: ONBOARDING_TEST_FIXTURE.memberEmail,
    password: ONBOARDING_TEST_FIXTURE.password,
    memberJobTitle: ONBOARDING_TEST_FIXTURE.memberJobTitle,
  });
}
