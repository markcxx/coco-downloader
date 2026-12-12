import type { DownloadTask } from "@/types/download";

export const needsBatchConfirmation = (count: number) => count > 5;

export function prepareRetry(task: DownloadTask, startTime: number): DownloadTask | undefined {
  if (task.status !== "error") return;
  return { id: task.id, musicItem: task.musicItem, fileName: task.fileName, startTime, status: "pending", progress: 0 };
}

export function createDownloadQueue() {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async (run: () => Promise<void>) => {
    if (active >= 3) await new Promise<void>(resolve => waiting.push(resolve));
    else active++;
    try { await run(); } finally {
      const next = waiting.shift();
      if (next) next(); else active--;
    }
  };
}
