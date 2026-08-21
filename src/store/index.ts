/**
 * Barrel for the Zustand stores.
 *
 * `authStore` and `skillStore` used to be re-exported here. Neither was ever
 * imported anywhere, and `authStore` modelled a localStorage bearer token while
 * the app actually authenticates with NextAuth sessions — so it described an
 * architecture the product does not have. Both are gone.
 */
export * from './themeStore';
export * from './contentStore';
export * from './progressStore';
export * from './onboardingStore';
