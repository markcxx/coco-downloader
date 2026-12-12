"use client";

import * as React from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import zhCN from "antd/locale/zh_CN";
import { MotionConfig } from "framer-motion";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

type ThemeProviderProps = React.ComponentProps<typeof NextThemesProvider>;

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

const LIGHT_ANTD_TOKENS = {
  colorPrimary: "rgb(0, 95, 170)",
  colorSuccess: "rgb(21, 128, 61)",
  colorWarning: "rgb(180, 83, 9)",
  colorError: "rgb(186, 26, 26)",
  colorBgBase: "rgb(252, 249, 248)",
  colorBgContainer: "rgb(255, 255, 255)",
  colorBgElevated: "rgb(255, 255, 255)",
  colorTextBase: "rgb(27, 27, 28)",
  colorBorder: "rgba(113, 120, 134, 0.22)",
  borderRadius: 10,
  fontFamily:
    '"PingFang SC", "Microsoft YaHei", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
};

const DARK_ANTD_TOKENS = {
  colorPrimary: "rgb(163, 201, 255)",
  colorSuccess: "rgb(74, 222, 128)",
  colorWarning: "rgb(251, 191, 36)",
  colorError: "rgb(248, 113, 113)",
  colorBgBase: "rgb(17, 19, 21)",
  colorBgContainer: "rgb(27, 29, 32)",
  colorBgElevated: "rgb(43, 46, 51)",
  colorTextBase: "rgb(243, 240, 239)",
  colorBorder: "rgba(255, 255, 255, 0.14)",
  borderRadius: 10,
  fontFamily:
    '"PingFang SC", "Microsoft YaHei", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
};

function AntdThemeBridge({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot
  );
  const isDark = mounted && resolvedTheme === "dark";

  const themeConfig = React.useMemo(
    () => ({
      algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: isDark ? DARK_ANTD_TOKENS : LIGHT_ANTD_TOKENS,
    }),
    [isDark]
  );

  return (
    <ConfigProvider locale={zhCN} theme={themeConfig}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ConfigProvider>
  );
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <AntdThemeBridge>{children}</AntdThemeBridge>
    </NextThemesProvider>
  );
}
