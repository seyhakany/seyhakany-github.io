"use client";
import type { PaletteMode } from "@mui/material";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { createContext, useMemo, useState, type ReactNode } from "react";

export const ThemeContext = createContext<{ theme: PaletteMode; setTheme: () => void }>({
  theme: "dark",
  setTheme: () => undefined,
});

const ThemeContextProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setMode] = useState<PaletteMode>("dark");
  const theme = useMemo(() => createTheme({ palette: { mode } }), [mode]);
  const value = useMemo(
    () => ({
      theme: mode,
      setTheme: () => setMode((current) => (current === "dark" ? "light" : "dark")),
    }),
    [mode],
  );

  return (
    <ThemeContext value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ThemeContext>
  );
};

export default ThemeContextProvider;
