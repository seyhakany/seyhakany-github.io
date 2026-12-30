import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import CssBaseline from "@mui/material/CssBaseline";
import type { Viewport } from "next";
import { Niramit } from "next/font/google";
import type { ReactNode } from "react";
import RootLayoutContainer from "@/classic/RootLayoutContainer";
import ThemeContextProvider from "@/classic/ThemeContextProvider";
import { arrivalScript } from "@/components/switch/arrivalScript";
import { VersionSwitch } from "@/components/switch/VersionSwitch";
import { VersionToggle } from "@/components/switch/VersionToggle";
import { themeScript } from "@/components/theme/themeScript";
import { rootMetadata } from "@/content/metadata";
import "@/classic/classic.css";

const niramit = Niramit({ weight: "200", display: "swap", subsets: ["latin"] });

export const metadata = rootMetadata;

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark light" };

export default function ClassicLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={niramit.className}>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: arrivalScript }} />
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
        <VersionToggle current="classic" />
        <VersionSwitch current="classic" />
      </body>
    </html>
  );
}
