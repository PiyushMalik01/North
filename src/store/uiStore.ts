import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface UiState {
  /** Desktop sidebar collapsed to icon-rail. Persisted. */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;

  /** Mobile nav drawer open. Not persisted (always starts closed). */
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;
}

/** Chrome state for the unified app shell — collapse + mobile drawer. */
export const useUiStore = create<UiState>()(
  devtools(
    persist(
      (set) => ({
        sidebarCollapsed: false,
        toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
        setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),

        mobileNavOpen: false,
        setMobileNavOpen: (v) => set({ mobileNavOpen: v }),
      }),
      {
        name: 'north-ui',
        // only persist the collapse preference
        partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }),
      },
    ),
    { name: 'ui' },
  ),
);
