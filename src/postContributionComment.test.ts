import { describe, expect, it, vi } from "vitest";

import { postContributionComment } from "./postContributionComment.ts";

const mockDebug = vi.fn();

vi.mock("@actions/core", () => ({
	get debug() {
		return mockDebug;
	},
}));

const mockRequest = vi.fn(() => ({
	data: { id: 111 },
}));

vi.mock("./context.ts", () => ({
	locator: {},
	get octokit() {
		return {
			request: mockRequest,
		};
	},
}));

const contributor = "Test-Contributor";

describe(postContributionComment, () => {
	it("logs to core.debug without posting a comment when LOCAL_TESTING is enabled", async () => {
		process.env.LOCAL_TESTING = "true";

		await postContributionComment(contributor, 222, ["bug", "maintenance"]);

		expect(mockRequest).not.toHaveBeenCalled();
		expect(mockDebug.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "LOCAL_TESTING: ["POST /repos/{owner}/{repo}/issues/{issue_number}/comments",{"body":"@all-contributors please add Test-Contributor for bug, maintenance.\\n\\n> 🤖 Beep boop! This comment was added automatically by [all-contributors-auto-action](https://github.com/marketplace/actions/all-contributors-auto-action).\\n> Not all contributions can be detected from Git & GitHub alone. Please comment any missing contribution types this bot missed.\\n> ...and of course, thank you for contributing! 💙","headers":{"X-GitHub-Api-Version":"2022-11-28"},"issue_number":222}]",
			  ],
			]
		`);
	});

	it("logs to core.debug and posts a comment when LOCAL_TESTING is not enabled", async () => {
		process.env.LOCAL_TESTING = "false";

		await postContributionComment(contributor, 222, ["fix"]);

		expect(mockRequest.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "POST /repos/{owner}/{repo}/issues/{issue_number}/comments",
			    {
			      "body": "@all-contributors please add Test-Contributor for fix.

			> 🤖 Beep boop! This comment was added automatically by [all-contributors-auto-action](https://github.com/marketplace/actions/all-contributors-auto-action).
			> Not all contributions can be detected from Git & GitHub alone. Please comment any missing contribution types this bot missed.
			> ...and of course, thank you for contributing! 💙",
			      "headers": {
			        "X-GitHub-Api-Version": "2022-11-28",
			      },
			      "issue_number": 222,
			    },
			  ],
			]
		`);
		expect(mockDebug.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "Posted comment 111 for 222.",
			  ],
			]
		`);
	});
});
