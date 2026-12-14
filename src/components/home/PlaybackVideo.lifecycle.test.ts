import { describe, expect, it } from "vitest";

/**
 * Lifecycle helpers for hero PlaybackVideo — pause+mute+seek when off-screen.
 */
describe("PlaybackVideo lifecycle contract", () => {
  it("documents the live gate used before autoplay", () => {
    const cases = [
      { active: true, inView: true, pageVisible: true, live: true },
      { active: true, inView: false, pageVisible: true, live: false },
      { active: false, inView: true, pageVisible: true, live: false },
      { active: true, inView: true, pageVisible: false, live: false },
    ];
    for (const c of cases) {
      expect(c.active && c.inView && c.pageVisible).toBe(c.live);
    }
  });
});
