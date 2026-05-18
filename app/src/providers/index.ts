import type { CampingProvider } from "./types";
import { swissProvider } from "./swiss";

export const providers: CampingProvider[] = [swissProvider];

export const getProvider = (id: string): CampingProvider | undefined =>
  providers.find((p) => p.id === id);

export const defaultProvider = swissProvider;

export type { CampingProvider } from "./types";
export type { ProtectedZoneHit, RiskCheckResult, Severity, MapOverlay } from "./types";
