"use client";

import { useEffect, useState } from "react";
import { getSocketLinkState, onSocketLinkState, type SocketLinkState } from "@/services/socket";

export function useSocketLinkState(): SocketLinkState {
  const [state, setState] = useState<SocketLinkState>(getSocketLinkState);
  useEffect(() => onSocketLinkState(setState), []);
  return state;
}
