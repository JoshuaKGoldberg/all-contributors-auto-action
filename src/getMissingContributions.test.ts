import { describe, expect, it } from "vitest";

import { getMissingContributions } from "./getMissingContributions.ts";

const contributor = "abc123";

describe(getMissingContributions, () => {
	it("returns the contributions when the contributor doesn't yet exist", () => {
		const contributions = { bug: [123], tool: [456, 789] };

		const actual = getMissingContributions(contributor, contributions, {});

		expect(actual).toEqual(contributions);
	});

	it("returns only new contributions when the contributor's login is not lowercase", () => {
		const contributions = { bug: [123], tool: [456] };

		const actual = getMissingContributions("Abc123", contributions, {
			[contributor]: { contributions: new Set(["bug"]), login: contributor },
		});

		expect(actual).toEqual({ tool: [456] });
	});

	it("returns only new contributions in their original order when the contributor already exists", () => {
		const contributions = { bug: [123], tool: [99, 100] };

		const actual = getMissingContributions(contributor, contributions, {
			[contributor]: { contributions: new Set(["bug"]), login: contributor },
		});

		expect(actual).toEqual({ tool: [99, 100] });
	});
});
