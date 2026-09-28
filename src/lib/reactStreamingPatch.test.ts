/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import { reactStreamingPatchScript, shouldApplyReactStreamingPatch } from "./reactStreamingPatch";

declare global {
  interface Window {
    $RS?: () => string;
  }
}

describe("react streaming patch", () => {
  it("applies only on react 19.2 and next 16.3", () => {
    expect(shouldApplyReactStreamingPatch("19.2.8", "16.3.2")).toBe(true);
    expect(shouldApplyReactStreamingPatch("19.3.0", "16.3.2")).toBe(false);
    expect(shouldApplyReactStreamingPatch("19.2.8", "16.4.0")).toBe(false);
    expect(shouldApplyReactStreamingPatch("20.0.0", "17.0.0")).toBe(false);
  });

  it("lets React install its own $RS outside the pinned versions", () => {
    expect(reactStreamingPatchScript("20.0.0", "17.0.0")).toBeNull();
    const reactRs = () => "react";
    window.$RS = reactRs;
    expect(window.$RS).toBe(reactRs);
    delete window.$RS;
  });

  it("blocks a later $RS assignment while the pinned workaround is installed", () => {
    const script = reactStreamingPatchScript("19.2.8", "16.3.2");
    expect(script).toContain("set:function()");
    window.eval(script!);
    const reactRs = () => "react";
    window.$RS = reactRs;
    expect(window.$RS).not.toBe(reactRs);
    delete window.$RS;
  });
});
