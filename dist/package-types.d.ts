import type { PmCompleteListResult } from "@unbrained/pm-cli/sdk";
/**
 * Read every item of a project with the item types of all installed packages, and
 * nothing else of them.
 *
 * A client without extensions leaves out every item of a package type, and still
 * calls the list complete. The read runs in a scope of its own, so it starts no
 * hook of another package, and the running pm keeps its packages. Outside a
 * running pm there are no packages, and only the types of pm and of the project count.
 */
export declare function readCompleteItems(pmRoot: string): Promise<PmCompleteListResult>;
//# sourceMappingURL=package-types.d.ts.map