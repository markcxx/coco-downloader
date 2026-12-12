import { Code, Mail, User } from "lucide-react";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <section className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <User className="h-8 w-8" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">关于作者</h1>
            <p className="mt-0.5 text-sm text-text-muted">CoCo Studio</p>
          </div>
        </div>

        <div className="space-y-6 text-sm leading-7 text-text-secondary">
          <p>
            欢迎来到 CoCo Downloader。这是一个致力于提供纯净、快速音乐搜索与下载体验的开源项目。
            我们摒弃繁杂的广告与干扰，只为您呈现最直接的音乐内容。
          </p>

          <div className="mt-8 grid gap-4">
            <div className="flex items-center gap-3.5 rounded-lg border border-border-subtle bg-surface-subtle p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Code className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">
                  技术栈
                </h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  Next.js, React, Tailwind CSS
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-lg border border-border-subtle bg-surface-subtle p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">
                  联系我们
                </h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  contact@coco.studio
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
