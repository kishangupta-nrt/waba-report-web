"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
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
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="group relative overflow-hidden rounded-full"
    >
      <span
        className={`absolute inset-0 bg-gradient-to-br from-amber-200/60 via-transparent to-violet-300/50 opacity-0 transition-opacity duration-300 dark:opacity-100 ${
          dark ? "" : "group-hover:opacity-60"
        }`}
        aria-hidden="true"
      />
      <span className="relative flex items-center justify-center">
        {dark ? (
          <Sun className="size-4 transition-transform duration-500 group-hover:rotate-90" />
        ) : (
          <Moon className="size-4 transition-transform duration-500 group-hover:-rotate-12" />
        )}
      </span>
    </Button>
  );
}
