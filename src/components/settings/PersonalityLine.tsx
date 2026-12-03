import Link from 'next/link';
import { ROUTES } from '@/constants';

/** Personality questions are optional in onboarding; this is the way back to them. */
export function PersonalityLine({ answered }: { answered: boolean }) {
  return (
    <p className="text-[13px] text-[var(--ink-2)]">
      Personality questions: {answered ? 'answered' : 'not answered yet'} -{' '}
      <Link href={`${ROUTES.ONBOARDING}?step=choices`} className="font-semibold underline">
        {answered ? 'retake' : 'take them'}
      </Link>
    </p>
  );
}
