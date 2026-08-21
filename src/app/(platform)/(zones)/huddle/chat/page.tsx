import { Suspense } from 'react';
import { ChatView } from '@/components/huddle/chat/ChatView';

export const metadata = { title: 'huddle · chat — North' };

export default function HuddleChatPage() {
  return (
    // ChatView reads `?thread=` to deep-link a conversation, so it needs a
    // Suspense boundary for prerendering.
    <Suspense
      fallback={
        <div className="mx-auto h-[calc(100dvh-3.5rem)] w-full max-w-5xl px-4 pb-24 pt-4">
          <div
            className="h-full animate-pulse rounded-2xl border"
            style={{ background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' }}
          />
        </div>
      }
    >
      <ChatView />
    </Suspense>
  );
}
