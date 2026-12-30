"use client";
import type { PaletteMode } from "@mui/material";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { createContext, useMemo, type ReactNode } from "react";
import { toggleTheme, useThemeName } from "@/components/theme/themeStore";

export const ThemeContext = createContext<{ theme: PaletteMode; setTheme: () => void }>({
  theme: "dark",
  setTheme: () => undefined,
});

const ThemeContextProvider = ({ children }: { children: ReactNode }) => {
  const mode = useThemeName();
  const theme = useMemo(() => createTheme({ palette: { mode } }), [mode]);
  const value = useMemo(() => ({ theme: mode, setTheme: () => toggleTheme() }), [mode]);

  return (
    <ThemeContext value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ThemeContext>
  );
};

export default ThemeContextProvider;
