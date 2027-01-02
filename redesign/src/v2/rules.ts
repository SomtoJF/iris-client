// Work arrangement and salary are asked once, with the job search. Application forms ask for them too, so a change
// there is copied onto the profile, which is what Iris fills forms from.
import type { QueryClient } from "@tanstack/react-query";
import { api, type Autopilot } from "@/lib/api";

type Targets = Autopilot["targets"];
const shared = (t: Targets) => ({ preferredWorkingArrangement: t.arrangements, salaryMin: t.salaryFloor, salaryMax: t.salaryMax, salaryCurrency: t.currency });

/** `was` is the last saved search: with it, nothing is sent unless one of the shared answers changed. */
export async function syncProfile(qc: QueryClient, t: Targets, was?: Targets) {
  if (was && JSON.stringify(shared(was)) === JSON.stringify(shared(t))) return;
  await api.patchProfile(shared(t)).catch(() => {});
  qc.invalidateQueries({ queryKey: ["profile"] });
}
