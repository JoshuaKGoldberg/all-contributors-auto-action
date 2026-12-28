import * as core from "@actions/core";
import * as github from "@actions/github";
import { getAllContributorsForRepository } from "all-contributors-for-repository";

import { githubToken, locator, octokit } from "./context.ts";
import { getExistingContributors } from "./getExistingContributors.ts";
import { postContributorComments } from "./postContributorComments.ts";
import { resolveSince } from "./resolveSince.ts";

core.debug("About to retrieve contributors...");

const ignoredLoginsRaw = core.getMultilineInput("ignored-logins");
const ignoredLogins = ignoredLoginsRaw.map(
	(rawInput) => new RegExp(rawInput, "i"),
);

function getNamesInput(name: string) {
	// Lines with only whitespace become empty strings, which as the accepting PRs
	// label would match every issue
	const names = core.getMultilineInput(name).filter(Boolean);

	// Empty arrays would override the package's defaults
	return names.length ? names : undefined;
}

const since = await resolveSince(
	core.getInput("since"),
	octokit,
	locator,
	github.context.runId,
);

core.debug(
	`Looking for contributions since: ${since?.toISOString() ?? "(all history)"}`,
);

const contributors = await getAllContributorsForRepository({
	auth: githubToken,
	// Don't include at all, if no option was provided, so we fall back to defaults
	...(ignoredLogins.length ? { ignoredLogins } : {}),
	issueTypeBug: getNamesInput("issue-type-bug"),
	issueTypeDocs: getNamesInput("issue-type-docs"),
	issueTypeIdeas: getNamesInput("issue-type-ideas"),
	issueTypeTool: getNamesInput("issue-type-tool"),
	labelAcceptingPrs: getNamesInput("label-accepting-prs"),
	labelTypeBug: getNamesInput("label-type-bug"),
	labelTypeDocs: getNamesInput("label-type-docs"),
	labelTypeIdeas: getNamesInput("label-type-ideas"),
	labelTypeTool: getNamesInput("label-type-tool"),
	since,
	...locator,
});

core.debug(`Retrieved contributors: ${JSON.stringify(contributors)}`);

const existingContributors = await getExistingContributors(octokit, locator);

await Promise.all(
	Object.entries(contributors).map(async ([contributor, contributions]) => {
		await postContributorComments(
			contributor,
			contributions,
			existingContributors,
		);
	}),
);
