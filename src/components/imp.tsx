"use client";

import { createContext, useContext } from "react";

/** set while Super Admin is inside a client's panel (support session) */
export interface Imp { clientId: string; sessionId: string }
export const ImpCtx = createContext<Imp | null>(null);
export const useImp = () => useContext(ImpCtx);
