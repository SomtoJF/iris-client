/**
 * This folder ships only the "Suggested" build: the paid, mass-application product
 * (Autopilot, Matches, Inbox, Schedule, plans). Shared pages still ask which build is
 * on, so the answer is fixed here.
 */
export type Build = "suggested";
export const getBuild = (): Build => "suggested";
export const useBuild = (): Build => "suggested";
export const useSuggested = () => true;
