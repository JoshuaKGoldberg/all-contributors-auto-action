import { commentPrefix } from "./comments.ts";
import { Locator, Octokit } from "./types.ts";

const requestMatcher = new RegExp(
	`${commentPrefix} @?(\\S+) for ([^\\r\\n]+)`,
	"gi",
);

/**
 * Finds which contribution types comments on an issue or PR already request for a contributor.
 * @returns Those types, in lowercase.
 */
export async function getRequestedTypes(
	octokit: Octokit,
	locator: Locator,
	contributor: string,
	id: number,
) {
	const comments = await octokit.paginate(octokit.rest.issues.listComments, {
		...locator,
		headers: {
			"X-GitHub-Api-Version": "2022-11-28",
		},
		issue_number: id,
		per_page: 100,
	});

	return comments
		.flatMap(({ body }) => Array.from(body?.matchAll(requestMatcher) ?? []))
		.filter(([, login]) => login.toLowerCase() === contributor.toLowerCase())
		.flatMap(([, , types]) => types.toLowerCase().match(/[a-z]+/g) ?? []);
}
