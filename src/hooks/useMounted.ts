import { useSyncExternalStore } from "react";

// Never notifies: "have we mounted?" only ever flips once, and React already
// re-reads the client snapshot on the commit after hydration.
const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/** True only after the client has mounted — false on the server and during
 *  hydration so SSR markup and the first client paint agree. `useSyncExternalStore`
 *  models this directly via its server snapshot; the previous useState+useEffect
 *  form tripped react-hooks/set-state-in-effect. */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
