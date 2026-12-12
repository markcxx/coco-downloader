"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

type BaseButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label"
> & {
  variant?: ButtonVariant;
  pill?: boolean;
};

type RegularButtonProps = BaseButtonProps & {
  size?: Exclude<ButtonSize, "icon">;
  iconOnly?: false;
  "aria-label"?: string;
};

type IconOnlyButtonProps = BaseButtonProps & {
  size?: ButtonSize;
  iconOnly: true;
  "aria-label": string;
};

type IconSizedButtonProps = BaseButtonProps & {
  size: "icon";
  iconOnly?: boolean;
  "aria-label": string;
};

export type ButtonProps =
  | RegularButtonProps
  | IconOnlyButtonProps
  | IconSizedButtonProps;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary shadow-sm hover:bg-primary-hover active:scale-[0.98]",
  secondary:
    "border border-border bg-surface text-text-primary hover:bg-surface-hover active:scale-[0.98]",
  ghost:
    "bg-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary",
  danger:
    "bg-danger text-on-danger shadow-sm hover:opacity-90 active:scale-[0.98]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
  icon: "h-9 w-9 p-0",
};

const ICON_ONLY_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 w-8 p-0",
  md: "h-9 w-9 p-0",
  lg: "h-11 w-11 p-0",
  icon: "h-9 w-9 p-0",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      size = "md",
      iconOnly = false,
      pill = false,
      type = "button",
      className,
      children,
      ...rest
    },
    ref
  ) {
    const isIconOnly = iconOnly || size === "icon";
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:pointer-events-none disabled:opacity-45",
          pill || isIconOnly ? "rounded-full" : "rounded-md",
          VARIANT_CLASSES[variant],
          isIconOnly ? ICON_ONLY_SIZE_CLASSES[size] : SIZE_CLASSES[size],
          className
        )}
        {...rest}
      >
        {children}
      </button>
    );
  }
);
