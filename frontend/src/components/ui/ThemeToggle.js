import React, { useEffect, useState } from 'react';
import { Moon, Sun } from '@phosphor-icons/react';
import { useTheme } from 'next-themes';

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-8 h-8 rounded-full glass-panel opacity-50"></div>
    );
  }

  const currentTheme = theme === 'system' ? resolvedTheme : theme;
  const isDark = currentTheme === 'dark';

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="relative flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 glass-panel hover:bg-secondary/80 text-foreground active:scale-95 shadow-sm border border-border/40"
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      <div className="transition-transform duration-300 hover:rotate-12">
        {isDark ? (
          <Sun size={16} className="text-amber-400 fill-amber-400" weight="fill" />
        ) : (
          <Moon size={16} className="text-indigo-600 dark:text-indigo-400" weight="fill" />
        )}
      </div>
    </button>
  );
}

