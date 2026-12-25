import * as core from "@actions/core";
import { ContributorContributions } from "all-contributors-for-repository";

import { locator, octokit } from "./context.ts";
import { ExistingContributors } from "./getExistingContributors.ts";
import { getMissingContributions } from "./getMissingContributions.ts";
import { getRequestedTypes } from "./getRequestedTypes.ts";
import { postContributionComment } from "./postContributionComment.ts";

export async function postContributorComments(
	contributor: string,
	contributions: ContributorContributions,
	existingContributors: ExistingContributors,
) {
	core.debug(
		`Retrieving missing contributions for contributor: ${contributor}`,
	);

	const missingContributions = getMissingContributions(
		contributor,
		contributions,
		existingContributors,
	);
	if (!Object.keys(missingContributions).length) {
		core.debug(`${contributor} is not missing any contributions.`);
		return;
	}

	core.debug(
		`${contributor} is missing: ${JSON.stringify(missingContributions)}`,
	);

	const latestIds = Object.entries(missingContributions).map(
		([type, ids]) => [type, ids[ids.length - 1]] as const,
	);

	const requestedTypes = new Set(
		(
			await Promise.all(
				Array.from(new Set(latestIds.map(([, id]) => id)), (id) =>
					getRequestedTypes(octokit, locator, contributor, id),
				),
			)
		).flat(),
	);

	const remaining = latestIds.filter(
		([type]) => !requestedTypes.has(type.toLowerCase()),
	);
	if (!remaining.length) {
		core.debug(`${contributor} already has requests for those contributions.`);
		return;
	}

	// The all-contributors bot can fail if it receives multiple requests for the
	// same contributor at once, so all their types go in a single comment.
	await postContributionComment(
		// The bot matches logins case-sensitively, so requests with different casing
		// than the config file can overwrite the contributor's existing contributions.
		existingContributors[contributor.toLowerCase()]?.login ?? contributor,
		Math.max(...remaining.map(([, id]) => id)),
		remaining.map(([type]) => type),
	);
}
