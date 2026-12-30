import {
  createEmptyExtensionRegistrationRegistry, getActiveExtensionRegistrations, PmClient,
  runWithActiveExtensions, setActiveExtensionRegistrations,
} from "@unbrained/pm-cli/sdk";
import type { PmCompleteListResult } from "@unbrained/pm-cli/sdk";

/**
 * Read every item of a project with the item types of all installed packages, and
 * nothing else of them.
 *
 * A client without extensions does not know the types of packages. Since pm 2026.12.30
 * it refuses to list a project with such items (`list_source_incomplete`); older versions
 * leave the items out without a word. The read runs in a scope of its own, so it starts no
 * hook of another package, and the running pm keeps its packages. Outside a
 * running pm there are no packages, and only the types of pm and of the project count.
 */
export async function readCompleteItems(pmRoot: string): Promise<PmCompleteListResult> {
  const host = getActiveExtensionRegistrations();
  if (host === null) return new PmClient({ pmRoot, noExtensions: true }).listAllComplete();
  return runWithActiveExtensions({ path: pmRoot, noExtensions: true }, /** Keep only the types of the running pm. */ async () => {
    setActiveExtensionRegistrations({ ...createEmptyExtensionRegistrationRegistry(), item_types: host.item_types });
    return PmClient.forActiveExtensionHost({ pmRoot, noExtensions: true }).listAllComplete();
  });
}
