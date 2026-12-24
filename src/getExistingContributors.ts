import * as core from "@actions/core";

import { dataIsRepoFile } from "./dataIsRepoFile.ts";
import { AllContributorsConfig, Locator, Octokit } from "./types.ts";

export interface ExistingContributor {
	contributions: Set<string>;

	/** Login with the casing used in the config file. */
	login: string;
}

/** Existing contributors, keyed by lowercase login. */
export type ExistingContributors = Record<
	string,
	ExistingContributor | undefined
>;

const contributorsConfigFile = ".all-contributorsrc";

export async function getExistingContributors(
	octokit: Octokit,
	locator: Locator,
): Promise<ExistingContributors> {
	const { data } = await octokit.request(
		"GET /repos/{owner}/{repo}/contents/{path}",
		{
			...locator,
			headers: {
				"X-GitHub-Api-Version": "2022-11-28",
			},
			path: contributorsConfigFile,
		},
	);

	if (!dataIsRepoFile(data)) {
		throw new Error(
			`${contributorsConfigFile} does not seem to exist as a file in this repository?`,
		);
	}

	const contents = Buffer.from(data.content, data.encoding).toString();
	const allContributorsConfig = JSON.parse(contents) as AllContributorsConfig;

	core.debug(
		`Retrieved allcontributors config: ${JSON.stringify(
			allContributorsConfig,
		)}`,
	);

	return Object.fromEntries(
		allContributorsConfig.contributors?.map(
			(contributor) =>
				[
					contributor.login.toLowerCase(),
					{
						contributions: new Set(contributor.contributions),
						login: contributor.login,
					},
				] as const,
		) ?? [],
	);
}
