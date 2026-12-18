/**
 * The backup file and the old-site hand-off share one shape. Validated by hand: zod here pulled ~90 KB
 * (gzipped) into the first load for a check that runs only on import or a domain move.
 */
export interface Backup {
  app: string;
  version: number;
  exportedAt?: string;
  data: Record<string, unknown>;
}

/** Throws unless `v` is a backup from one of `apps` (the current brand or the legacy one). */
export function parseBackup(v: unknown, apps: readonly string[]): Backup {
  const o = v as Partial<Backup> | null;
  const ok =
    !!o &&
    typeof o === "object" &&
    typeof o.app === "string" &&
    apps.includes(o.app) &&
    typeof o.version === "number" &&
    (o.exportedAt === undefined || typeof o.exportedAt === "string") &&
    !!o.data &&
    typeof o.data === "object" &&
    !Array.isArray(o.data);
  if (!ok) throw new Error("invalid backup");
  return o as Backup;
}
