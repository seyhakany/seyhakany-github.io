import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import CssBaseline from "@mui/material/CssBaseline";
import type { Viewport } from "next";
import { Niramit } from "next/font/google";
import type { ReactNode } from "react";
import RootLayoutContainer from "@/classic/RootLayoutContainer";
import ThemeContextProvider from "@/classic/ThemeContextProvider";
import { rootMetadata } from "@/content/metadata";
import "@/classic/classic.css";
import "@/styles/turn-page.css";

const niramit = Niramit({ weight: "200", display: "swap", subsets: ["latin"] });

export const metadata = rootMetadata;

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark light" };

export default function ClassicLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-version="classic" data-scroll-behavior="smooth">
      <body className={niramit.className}>
        <ThemeContextProvider>
          <Box>
            <CssBaseline />
            <RootLayoutContainer>
              <Container component="main" sx={{ position: "relative" }}>
                {children}
              </Container>
            </RootLayoutContainer>
          </Box>
        </ThemeContextProvider>
      </body>
    </html>
  );
}
