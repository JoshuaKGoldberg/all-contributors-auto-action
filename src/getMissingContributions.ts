import type { ContributorContributions } from "all-contributors-for-repository";

import type { ExistingContributors } from "./getExistingContributors.ts";

export function getMissingContributions(
	contributor: string,
	contributions: ContributorContributions,
	existingContributors: ExistingContributors,
): ContributorContributions {
	const existing = existingContributors[contributor.toLowerCase()];
	if (!existing) {
		return contributions;
	}

	return Object.fromEntries(
		Object.entries(contributions).filter(
			([type]) => !existing.contributions.has(type),
		),
	);
}
