import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { AppShellRouter } from "@/components/layout/AppShellRouter";
import { MotionProvider } from "@/components/ui/MotionProvider";
import "@/styles/globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ARCADEVERSE | One Universe. Endless Ways to Play.",
    template: "%s | ARCADEVERSE",
  },
  description:
    "ARCADEVERSE — futuristic retro-gaming web platform with 8 classic arcade machines, local progression, and upcoming 3D walkable corridor.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-bg-primary font-sans text-text-primary">
        <MotionProvider>
          <AppShellRouter>{children}</AppShellRouter>
        </MotionProvider>
      </body>
    </html>
  );
}
