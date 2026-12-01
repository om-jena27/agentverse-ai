"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import DatabaseService from "@/lib/services/db";

interface ThemeContextType {
  theme: string;
  setTheme: (theme: string) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState("blue");

  // Load theme on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const settings = await DatabaseService.getUserSettings();
        if (settings && settings.appearanceTheme) {
          setThemeState(settings.appearanceTheme);
          document.documentElement.setAttribute("data-theme", settings.appearanceTheme);
        }
      } catch (e) {
        console.warn("Failed to load user theme setting on mount:", e);
      }
    };
    loadTheme();
  }, []);

  const setTheme = async (newTheme: string) => {
    setThemeState(newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
    
    try {
      const currentSettings = await DatabaseService.getUserSettings();
      await DatabaseService.saveUserSettings({
        ...currentSettings,
        appearanceTheme: newTheme
      });
    } catch (e) {
      console.warn("Failed to save user theme preference:", e);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useAppTheme must be used within a ThemeProvider");
  }
  return context;
}
