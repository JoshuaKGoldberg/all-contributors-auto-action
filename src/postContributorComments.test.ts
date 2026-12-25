import { beforeEach, describe, expect, it, vi } from "vitest";

import { postContributorComments } from "./postContributorComments.ts";

vi.mock("@actions/core");

const mockPostContributionComment = vi.fn();

vi.mock("./postContributionComment.ts", () => ({
	get postContributionComment() {
		return mockPostContributionComment;
	},
}));

const mockGetRequestedTypes = vi.fn();

vi.mock("./getRequestedTypes.ts", () => ({
	get getRequestedTypes() {
		return mockGetRequestedTypes;
	},
}));

vi.mock("./context.ts", () => ({ locator: {}, octokit: {} }));

/** Sets which types are already requested on each issue or PR. */
function mockRequested(requested: Record<number, string[]>) {
	mockGetRequestedTypes.mockImplementation(
		(_octokit, _locator, _contributor, id: number) =>
			Promise.resolve(requested[id] ?? []),
	);
}

const contributor = "Test-Contributor";

describe(postContributorComments, () => {
	beforeEach(() => {
		mockRequested({});
	});

	it("doesn't post comments when the contributor is not missing any contributions", async () => {
		await postContributorComments(contributor, {}, {});

		expect(mockPostContributionComment).not.toHaveBeenCalled();
	});

	it("posts a comment for a missing contribution when it exists", async () => {
		const contribution = 111;
		await postContributorComments(
			contributor,
			{
				fix: [contribution],
			},
			{},
		);

		expect(mockPostContributionComment).toHaveBeenCalledExactlyOnceWith(
			contributor,
			contribution,
			["fix"],
		);
	});

	it("posts a comment on the latest id when an existing contributor's ids have different digit counts", async () => {
		await postContributorComments(
			contributor,
			{ bug: [1], fix: [99, 100] },
			{
				[contributor.toLowerCase()]: {
					contributions: new Set(["bug"]),
					login: contributor,
				},
			},
		);

		expect(mockPostContributionComment).toHaveBeenCalledExactlyOnceWith(
			contributor,
			100,
			["fix"],
		);
	});

	it("posts a single comment for multiple missing contribution types that share the same latest id", async () => {
		await postContributorComments(
			contributor,
			{
				bug: [111, 222],
				maintenance: [222],
			},
			{},
		);

		expect(mockPostContributionComment).toHaveBeenCalledExactlyOnceWith(
			contributor,
			222,
			["bug", "maintenance"],
		);
	});

	it("posts a single comment on the latest id for missing contribution types with different latest ids", async () => {
		await postContributorComments(
			contributor,
			{
				bug: [111],
				maintenance: [222, 333],
				tool: [99],
			},
			{},
		);

		expect(mockPostContributionComment).toHaveBeenCalledExactlyOnceWith(
			contributor,
			333,
			["bug", "maintenance", "tool"],
		);
	});

	it("requests an existing contributor with the login casing from the config file", async () => {
		await postContributorComments(
			contributor,
			{ bug: [111], code: [222] },
			{
				"test-contributor": {
					contributions: new Set(["bug"]),
					login: "test-CONTRIBUTOR",
				},
			},
		);

		expect(mockPostContributionComment).toHaveBeenCalledExactlyOnceWith(
			"test-CONTRIBUTOR",
			222,
			["code"],
		);
	});

	it("only requests types that aren't already requested on any of the ids", async () => {
		mockRequested({ 333: ["bug", "projectManagement".toLowerCase()] });

		await postContributorComments(
			contributor,
			{
				bug: [111],
				code: [222],
				projectManagement: [333],
			},
			{},
		);

		expect(mockPostContributionComment).toHaveBeenCalledExactlyOnceWith(
			contributor,
			222,
			["code"],
		);
	});

	it("doesn't post a comment when all types are already requested", async () => {
		mockRequested({ 222: ["bug", "code"] });

		await postContributorComments(contributor, { bug: [111], code: [222] }, {});

		expect(mockPostContributionComment).not.toHaveBeenCalled();
	});
});
