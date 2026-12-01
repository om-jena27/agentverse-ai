import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import GlowEffect from "@/components/shared/GlowEffect";
import GlassNavbar from "@/components/shared/GlassNavbar";
import CommandPalette from "@/components/shared/CommandPalette";
import { ToastProvider } from "@/components/shared/ToastProvider";
import { ThemeProvider } from "@/components/shared/ThemeProvider";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "AgentVerse AI | Neo-Intelligence OS",
  description: "Experience the ultimate Apple VisionOS glassmorphic AI operating system. Chain agents, chat with experts, and run high-efficiency production pipelines.",
  openGraph: {
    title: "AgentVerse AI - AI Operating System",
    description: "Chain AI agents, automate workflows, and experience futuristic VisionOS-inspired workspace.",
    url: "https://agentverse.ai",
    type: "website",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans select-none relative overflow-x-hidden">
        <ToastProvider>
          <ThemeProvider>
            {/* Animated VisionOS background lights and grains */}
            <GlowEffect />

            {/* Floating glass navbar */}
            <GlassNavbar />

            {/* Command palette handler (Ctrl+K) */}
            <CommandPalette />

            {/* Main Workspace Frame */}
            <main className="flex-1 flex flex-col pt-28 pb-10 z-10 px-4 md:px-8 max-w-7xl mx-auto w-full relative">
              {children}
            </main>
          </ThemeProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
