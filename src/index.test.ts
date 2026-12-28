import { getInput, getMultilineInput } from "@actions/core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getAllContributorsForRepositorySpy = vi.fn();
vi.mock("all-contributors-for-repository", () => ({
	getAllContributorsForRepository: getAllContributorsForRepositorySpy,
}));

const mockRepo = "test-repository";

const mockRequest = vi.fn((route: string) => {
	switch (route) {
		case "GET /repos/{owner}/{repo}/actions/runs/{run_id}":
			return {
				data: { workflow_id: 456 },
			};

		case "GET /repos/{owner}/{repo}/actions/workflows/{workflow_id}/runs":
			return {
				data: {
					workflow_runs: [{ created_at: "2026-01-07T00:00:00Z", id: 122 }],
				},
			};

		case "GET /repos/{owner}/{repo}/contents/{path}":
			return {
				data: {
					content: JSON.stringify({
						contributors: [
							{
								contributions: ["bug"],
								login: "Existing-Login",
							},
						],
					}),
					type: "file",
				},
			};

		case "POST /repos/{owner}/{repo}/issues/{issue_number}/comments":
			return {
				data: {
					id: 333,
				},
			};
	}
});

const mockListComments = vi.fn();

const mockPaginate = vi.fn(() => []);

const mockOctokit = {
	paginate: mockPaginate,
	request: mockRequest,
	rest: { issues: { listComments: mockListComments } },
};

vi.mock("@actions/core", () => ({
	debug: vi.fn(),
	getInput: vi.fn(),
	getMultilineInput: vi.fn(),
	info: vi.fn(),
}));

vi.mock("@actions/github", () => ({
	context: {
		repo: {
			owner: "Mock-Owner",
			repo: mockRepo,
		},
		runId: 123,
	},
	getOctokit: () => mockOctokit,
}));

function mockInputs(inputs: Record<string, string>) {
	vi.mocked(getInput).mockImplementation((name) => inputs[name] ?? "");
	vi.mocked(getMultilineInput).mockImplementation((name) =>
		(inputs[name] ?? "")
			.split("\n")
			.filter((line) => line !== "")
			.map((line) => line.trim()),
	);
}

describe("end-to-end", () => {
	getAllContributorsForRepositorySpy.mockResolvedValue({
		"Existing-Login": {
			feat: [111],
		},
		"New-Login": {
			ideas: [222],
		},
	});

	beforeEach(() => {
		vi.resetModules();
		getAllContributorsForRepositorySpy.mockClear();
		mockRequest.mockClear();
		mockInputs({ since: "all" });
	});

	it("should correctly call with octokit", async () => {
		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(mockPaginate.mock.calls).toMatchInlineSnapshot(`
		[
		  [
		    [MockFunction],
		    {
		      "headers": {
		        "X-GitHub-Api-Version": "2022-11-28",
		      },
		      "issue_number": 111,
		      "owner": "Mock-Owner",
		      "per_page": 100,
		      "repo": "test-repository",
		    },
		  ],
		  [
		    [MockFunction],
		    {
		      "headers": {
		        "X-GitHub-Api-Version": "2022-11-28",
		      },
		      "issue_number": 222,
		      "owner": "Mock-Owner",
		      "per_page": 100,
		      "repo": "test-repository",
		    },
		  ],
		]
	`);

		expect(mockRequest.mock.calls).toMatchInlineSnapshot(`
		[
		  [
		    "GET /repos/{owner}/{repo}/contents/{path}",
		    {
		      "headers": {
		        "X-GitHub-Api-Version": "2022-11-28",
		      },
		      "owner": "Mock-Owner",
		      "path": ".all-contributorsrc",
		      "repo": "test-repository",
		    },
		  ],
		  [
		    "POST /repos/{owner}/{repo}/issues/{issue_number}/comments",
		    {
		      "body": "@all-contributors please add Existing-Login for feat.

		> 🤖 Beep boop! This comment was added automatically by [all-contributors-auto-action](https://github.com/marketplace/actions/all-contributors-auto-action).
		> Not all contributions can be detected from Git & GitHub alone. Please comment any missing contribution types this bot missed.
		> ...and of course, thank you for contributing! 💙",
		      "headers": {
		        "X-GitHub-Api-Version": "2022-11-28",
		      },
		      "issue_number": 111,
		      "owner": "Mock-Owner",
		      "repo": "test-repository",
		    },
		  ],
		  [
		    "POST /repos/{owner}/{repo}/issues/{issue_number}/comments",
		    {
		      "body": "@all-contributors please add New-Login for ideas.

		> 🤖 Beep boop! This comment was added automatically by [all-contributors-auto-action](https://github.com/marketplace/actions/all-contributors-auto-action).
		> Not all contributions can be detected from Git & GitHub alone. Please comment any missing contribution types this bot missed.
		> ...and of course, thank you for contributing! 💙",
		      "headers": {
		        "X-GitHub-Api-Version": "2022-11-28",
		      },
		      "issue_number": 222,
		      "owner": "Mock-Owner",
		      "repo": "test-repository",
		    },
		  ],
		]
	`);
	});

	it("should call getAllContributorsForRepository with the correct ignoreLogins option", async () => {
		mockInputs({ "ignored-logins": "\\[bot\\]$", since: "all" });

		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		const expectedIgnoredLogins = /\[bot\]$/i;
		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				ignoredLogins: expect.arrayContaining([expectedIgnoredLogins]),
			}),
		);
	});

	it("should pass label options when label inputs are provided", async () => {
		mockInputs({
			"label-accepting-prs": "help wanted",
			"label-type-bug": "bug",
			"label-type-docs": "documentation",
			"label-type-ideas": "enhancement",
			"label-type-tool": "tooling",
			since: "all",
		});

		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				labelAcceptingPrs: ["help wanted"],
				labelTypeBug: ["bug"],
				labelTypeDocs: ["documentation"],
				labelTypeIdeas: ["enhancement"],
				labelTypeTool: ["tooling"],
			}),
		);
	});

	it("should pass each non-blank line as a label when label inputs have multiple lines", async () => {
		mockInputs({
			"label-accepting-prs": "good first issue\n  \nhelp wanted\n",
			"label-type-bug": "bug\nregression",
			"label-type-docs": "  \n",
			since: "all",
		});

		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				labelAcceptingPrs: ["good first issue", "help wanted"],
				labelTypeBug: ["bug", "regression"],
				labelTypeDocs: undefined,
			}),
		);
	});

	it("should leave label options undefined when label inputs are not provided", async () => {
		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				labelAcceptingPrs: undefined,
				labelTypeBug: undefined,
				labelTypeDocs: undefined,
				labelTypeIdeas: undefined,
				labelTypeTool: undefined,
			}),
		);
	});

	it("should pass issue type options when issue type inputs are provided", async () => {
		mockInputs({
			"issue-type-bug": "Bug",
			"issue-type-docs": "Documentation",
			"issue-type-ideas": "Feature\n  \nIdea\n",
			"issue-type-tool": "Tooling",
			since: "all",
		});

		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				issueTypeBug: ["Bug"],
				issueTypeDocs: ["Documentation"],
				issueTypeIdeas: ["Feature", "Idea"],
				issueTypeTool: ["Tooling"],
			}),
		);
	});

	it("should leave issue type options undefined when issue type inputs are not provided", async () => {
		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				issueTypeBug: undefined,
				issueTypeDocs: undefined,
				issueTypeIdeas: undefined,
				issueTypeTool: undefined,
			}),
		);
	});

	it("should not pass since when the since input is 'all'", async () => {
		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.not.objectContaining({ since: expect.anything() }),
		);
	});

	it("should pass the previous run's time as since when the since input is 'auto'", async () => {
		mockInputs({ since: "auto" });

		process.env.GITHUB_TOKEN = "gh_abc123";
		process.env.GITHUB_REPOSITORY = mockRepo;

		await import("./index.ts");

		expect(getAllContributorsForRepositorySpy).toHaveBeenCalledWith(
			expect.objectContaining({
				since: new Date("2026-01-07T00:00:00.000Z"),
			}),
		);
	});
});
