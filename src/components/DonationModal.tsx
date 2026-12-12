"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Coffee, X } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./donation-modal.module.css";

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type PaymentMethod = "wechat" | "alipay";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function DonationModal({ isOpen, onClose }: DonationModalProps) {
  const [method, setMethod] = useState<PaymentMethod>("wechat");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot
  );

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    if (isOpen && !element.open) element.showModal();
    if (!isOpen && element.open) element.close();
  }, [isOpen, mounted]);

  if (!mounted) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label="支持作者"
      className={styles.dialog}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (isOpen) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          onClose();
        }
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="关闭支持作者"
        title="关闭"
        className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="flex flex-col items-center pt-2">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-warning-soft text-warning">
          <Coffee className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mb-2 text-xl font-bold text-text-primary">支持作者</h2>
        <p className="mb-6 text-center text-sm leading-6 text-text-secondary">
          如果觉得这个项目对你有帮助，
          <br />
          欢迎请作者喝一杯咖啡
        </p>

        <div
          role="tablist"
          aria-label="赞赏方式"
          className="mb-5 flex w-full rounded-lg bg-surface-subtle p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={method === "wechat"}
            onClick={() => setMethod("wechat")}
            className={cn(
              "flex-1 cursor-pointer rounded-md py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              method === "wechat"
                ? "bg-surface text-success shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            微信支付
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={method === "alipay"}
            onClick={() => setMethod("alipay")}
            className={cn(
              "flex-1 cursor-pointer rounded-md py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              method === "alipay"
                ? "bg-surface text-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            支付宝
          </button>
        </div>

        <div className="relative flex aspect-square w-full items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface-subtle p-4">
          <div className="relative h-full w-full">
            <Image
              src={
                method === "wechat"
                  ? "/images/weixin_given.png"
                  : "/images/zhifubao_given.png"
              }
              alt={method === "wechat" ? "微信支付收款码" : "支付宝收款码"}
              fill
              className="object-contain"
              unoptimized
            />
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-text-muted">
          您的支持是项目持续维护的最大动力
        </p>
      </div>
    </dialog>,
    document.body
  );
}
