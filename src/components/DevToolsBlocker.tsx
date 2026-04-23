"use client";
import { useEffect } from "react";

export function DevToolsBlocker() {
  useEffect(() => {
    // Disable right-click context menu
    const blockContext = (e: MouseEvent) => e.preventDefault();

    // Block common DevTools keyboard shortcuts
    const blockKeys = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      // F12
      if (e.key === "F12") { e.preventDefault(); return; }
      // Ctrl+Shift+I / Ctrl+Shift+J / Ctrl+Shift+C (inspect, console, element picker)
      if (e.ctrlKey && e.shiftKey && (key === "I" || key === "J" || key === "C")) {
        e.preventDefault(); return;
      }
      // Ctrl+U (view source)
      if (e.ctrlKey && key === "U") { e.preventDefault(); return; }
    };

    document.addEventListener("contextmenu", blockContext);
    document.addEventListener("keydown", blockKeys);

    return () => {
      document.removeEventListener("contextmenu", blockContext);
      document.removeEventListener("keydown", blockKeys);
    };
  }, []);

  return null;
}
