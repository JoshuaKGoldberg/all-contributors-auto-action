import { describe, expect, it, vi } from "vitest";

import { commentDisclaimer, commentPrefix } from "./comments.ts";
import { getRequestedTypes } from "./getRequestedTypes.ts";

const mockListComments = vi.fn();
const mockPaginate = vi.fn();

const mockOctokit = {
	paginate: mockPaginate,
	rest: { issues: { listComments: mockListComments } },
} as unknown as Parameters<typeof getRequestedTypes>[0];

const contributor = "Test-Contributor";
const locator = { owner: "", repo: "" };

describe(getRequestedTypes, () => {
	it.each([
		["there are no comments", []],
		["a comment has no body", [undefined]],
		["no comment is a request", [`Thanks, ${contributor}, for bug fixes!`]],
		[
			"a request is for a different contributor",
			[`${commentPrefix} Other for bug.`],
		],
		[
			"a request is for a contributor whose login starts the same",
			[`${commentPrefix} ${contributor}-2 for bug.`],
		],
		[
			"a request doesn't name any types",
			[`${commentPrefix} ${contributor} for 🎉`],
		],
	])("returns no types when %s", async (_, bodies) => {
		mockPaginate.mockResolvedValue(bodies.map((body) => ({ body })));

		const actual = await getRequestedTypes(
			mockOctokit,
			locator,
			contributor,
			1,
		);

		expect(actual).toEqual([]);
	});

	it.each([
		["this action", `${contributor} for bug, doc.\n\n${commentDisclaimer}`],
		["older versions of this action", "@test-contributor for bug, doc."],
		["a person", `@${contributor} for bug and doc\r\nThanks for ideas!`],
	])("returns the types from a request written by %s", async (_, request) => {
		mockPaginate.mockResolvedValue([{ body: `${commentPrefix} ${request}` }]);

		const actual = await getRequestedTypes(
			mockOctokit,
			locator,
			contributor,
			1,
		);

		expect(actual).toEqual(expect.arrayContaining(["bug", "doc"]));
		expect(actual).not.toContain("ideas");
	});

	it("returns types from every request for the contributor", async () => {
		mockPaginate.mockResolvedValue([
			{ body: `${commentPrefix} ${contributor} for bug.` },
			{ body: `${commentPrefix} Other for code.` },
			{ body: `${commentPrefix} ${contributor} for projectManagement.` },
		]);

		const actual = await getRequestedTypes(
			mockOctokit,
			locator,
			contributor,
			1,
		);

		expect(actual).toEqual(["bug", "projectManagement".toLowerCase()]);
	});

	it("requests all pages of comments", async () => {
		mockPaginate.mockResolvedValue([]);

		await getRequestedTypes(mockOctokit, locator, contributor, 1);

		expect(mockPaginate).toHaveBeenCalledWith(
			mockListComments,
			expect.objectContaining({ issue_number: 1, per_page: 100 }),
		);
	});
});
