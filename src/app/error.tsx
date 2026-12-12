"use client";

import { useEffect } from "react";
import { message } from "antd";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    void message.error("页面出现异常，请点击重试恢复。", 6);
  }, []);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <div
        role="alert"
        className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-md"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-text-primary">
          页面暂时无法显示
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          加载过程中出现意外错误，您可以点击下方按钮重试恢复。
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          重试
        </button>
      </div>
    </main>
  );
}
