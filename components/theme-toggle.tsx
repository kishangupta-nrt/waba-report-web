"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("waba-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label="Toggle color theme"
      title="Toggle color theme"
      className="group relative overflow-hidden rounded-full"
    >
      <span
        className="absolute inset-0 bg-gradient-to-br from-amber-200/60 via-transparent to-violet-300/50 opacity-0 transition-opacity duration-300 group-hover:opacity-60 dark:opacity-100"
        aria-hidden="true"
      />
      <span className="relative flex items-center justify-center">
        <Sun className="hidden size-4 transition-transform duration-500 group-hover:rotate-90 dark:block" />
        <Moon className="size-4 transition-transform duration-500 group-hover:-rotate-12 dark:hidden" />
      </span>
    </Button>
  );
}
