/**
 * Compensates for React 19 flight hydration calling `window.$RS` before the
 * client runtime assigns it ("$RS is not a function"), which drops Suspense
 * segments. The no-op setter keeps this copy in place, so it must not outlive
 * the versions it was written for: react 19.2.x and next 16.3.x.
 * Newer releases are left alone so React can install its own `$RS`.
 */
export function shouldApplyReactStreamingPatch(reactVersion: string, nextVersion: string): boolean {
  const react = majorMinor(reactVersion);
  const next = majorMinor(nextVersion);
  if (!react || !next) return false;
  return react[0] === 19 && react[1] === 2 && next[0] === 16 && next[1] === 3;
}

export function reactStreamingPatchScript(reactVersion: string, nextVersion: string): string | null {
  if (!shouldApplyReactStreamingPatch(reactVersion, nextVersion)) return null;
  return `(function(){function completeSegment(segmentId,placeholderId){var segment=document.getElementById(segmentId);var placeholder=document.getElementById(placeholderId);if(!segment||!placeholder||!segment.parentNode||!placeholder.parentNode){return}for(segment.parentNode.removeChild(segment);segment.firstChild;){placeholder.parentNode.insertBefore(segment.firstChild,placeholder)}placeholder.parentNode.removeChild(placeholder)}try{Object.defineProperty(window,"$RS",{configurable:true,enumerable:false,get:function(){return completeSegment},set:function(){}})}catch(e){window.$RS=completeSegment}})();`;
}

function majorMinor(version: string): [number, number] | null {
  const match = /^(\d+)\.(\d+)/.exec(version.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2])];
}
