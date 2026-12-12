import React from 'react';

import { Onboarding, type OnboardingSlide } from '@/components/ui';
import content from '@/data/content.json';
import { useOnboardingDone } from '@/hooks/useSettings';

export default function OnboardingScreen() {
  const [, setDone] = useOnboardingDone();
  return <Onboarding slides={content.onboarding as OnboardingSlide[]} onDone={() => setDone(true)} />;
}
