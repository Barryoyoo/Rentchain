import React, { useEffect, useState } from 'react';
import { Moon, Sun, Monitor } from '@phosphor-icons/react';
import { useTheme } from 'next-themes';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex items-center gap-1.5 bg-secondary/30 p-1 rounded-full border border-border w-[112px] h-8"></div>
    );
  }

  const themes = [
    { id: 'light', icon: Sun, label: 'Light' },
    { id: 'dark', icon: Moon, label: 'Dark' },
    { id: 'system', icon: Monitor, label: 'System' }
  ];

  return (
    <div className="flex items-center gap-1.5 bg-secondary/30 p-1 rounded-full border border-border backdrop-blur-sm transition-all duration-300">
      {themes.map(({ id, icon: Icon, label }) => {
        const isActive = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            className={`
              relative flex items-center justify-center w-7 h-7 rounded-full transition-all duration-200
              ${isActive 
                ? 'bg-white dark:bg-primary text-primary dark:text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10 z-10' 
                : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground active:opacity-70'
              }
            `}
            title={`${label} Mode`}
          >
            <Icon size={14} weight={isActive ? "fill" : "regular"} />
          </button>
        );
      })}
    </div>
  );
}
