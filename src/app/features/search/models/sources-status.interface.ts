export interface SourcesStatus {
  ok: boolean;
  sources: { name: string; ok: boolean; checkedAt: string | null; lastOkAt: string | null }[];
}
