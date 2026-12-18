"use client";

import { Moon, Sun } from "lucide-react";

function toggleTheme() {
  const root = document.documentElement;
  const dark =
    root.dataset.theme === "dark" ||
    (root.dataset.theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const mode = dark ? "light" : "dark";
  root.dataset.theme = mode;
  document.cookie = `careflow-theme=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function ThemeToggle() {
  return (
    <button className="themeToggle" type="button" onClick={toggleTheme}>
      <Moon className="toDark" aria-hidden />
      <small className="sr-only toDark">Switch to dark mode</small>
      <Sun className="toLight" aria-hidden />
      <small className="sr-only toLight">Switch to light mode</small>
    </button>
  );
}
