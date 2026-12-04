import { Suspense } from 'react';
import { RoomsView } from '@/components/huddle/rooms/RoomsView';

export const metadata = { title: 'huddle · rooms - North' };

export default function HuddleRoomsPage() {
  // RoomsView reads an invite link's ?community and ?code.
  return (
    <Suspense>
      <RoomsView />
    </Suspense>
  );
}
