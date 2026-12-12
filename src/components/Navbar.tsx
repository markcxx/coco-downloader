"use client";

import Link from "next/link";
import Image from "next/image";
import localFont from "next/font/local";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import { useTheme } from "next-themes";
import {
  Coffee,
  Download,
  Github,
  ListMusic,
  MonitorDown,
  Moon,
  Sun,
} from "lucide-react";
import { DonationModal } from "./DonationModal";

const geo = localFont({
  src: "../../public/fonts/geo/Geo-Regular.ttf",
  display: "swap",
});

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function Navbar() {
  const [showDonation, setShowDonation] = useState(false);
  const [downloadCount, setDownloadCount] = useState(0);
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";
  const visibleDownloadCount = isHome ? downloadCount : 0;
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot
  );
  const currentTheme = mounted ? (resolvedTheme ?? theme ?? "light") : "light";

  useEffect(() => {
    const handleDownloadCount = (event: Event) => {
      const customEvent = event as CustomEvent<number>;
      const nextCount =
        typeof customEvent.detail === "number" && Number.isFinite(customEvent.detail)
          ? Math.max(0, Math.floor(customEvent.detail))
          : 0;
      setDownloadCount(nextCount);
    };

    window.addEventListener("download-count", handleDownloadCount);
    return () => {
      window.removeEventListener("download-count", handleDownloadCount);
    };
  }, []);

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const isDark = currentTheme === "dark";
    const newTheme = isDark ? "light" : "dark";
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || prefersReducedMotion) {
      setTheme(newTheme);
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      setTheme(newTheme);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: "ease-in",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  };

  return (
    <>
      <nav
        aria-label="主导航"
        className="coco-navbar z-50 border-b border-border-subtle bg-surface-glass px-3 backdrop-blur-md transition-colors duration-200 md:px-8"
      >
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <Image
            src="/images/coco-downloader.svg"
            alt="CoCo Downloader"
            width={40}
            height={40}
            className="h-9 w-9 transition-transform group-hover:scale-105 sm:h-10 sm:w-10"
          />
          <span
            className={`${geo.className} hidden text-[28px] leading-none tracking-normal text-primary sm:inline`}
          >
            CoCo Downloader
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <a
            href="https://github.com/markcxx/coco-downloader/releases"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="下载客户端"
            title="下载客户端"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <MonitorDown className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">下载客户端</span>
          </a>

          <button
            type="button"
            onClick={() => {
              if (isHome) {
                window.dispatchEvent(new Event("toggle-downloads"));
              } else {
                router.push("/?panel=downloads");
              }
            }}
            aria-label={
              visibleDownloadCount > 0
                ? `下载中心（${visibleDownloadCount} 个进行中）`
                : "下载中心"
            }
            title="下载中心"
            className="relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">下载</span>
            {visibleDownloadCount > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-on-primary tabular-nums">
                {visibleDownloadCount > 99 ? "99+" : visibleDownloadCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isHome) {
                window.dispatchEvent(new Event("toggle-playlist"));
              } else {
                router.push("/?panel=playlist");
              }
            }}
            aria-label="我的歌单"
            title="我的歌单"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <ListMusic className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">歌单</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDonation(true)}
            aria-label="支持作者"
            title="支持作者"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </button>

          <a
            href="https://github.com/markcxx/coco-downloader"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub 仓库"
            title="GitHub 仓库"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Github className="h-5 w-5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="切换主题"
            title="切换主题"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {currentTheme === "dark" ? (
              <Sun className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      <DonationModal
        isOpen={showDonation}
        onClose={() => setShowDonation(false)}
      />
    </>
  );
}
