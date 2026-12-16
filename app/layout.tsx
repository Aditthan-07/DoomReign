import type { Metadata, Viewport } from "next";
import { Anton, Chakra_Petch } from "next/font/google";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const chakra = Chakra_Petch({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-chakra",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "DOOMREIGN — Interactive 3D Scroll Experience",
  description:
    "Scroll-driven 3D WebGL cinematic experience built with Next.js, Three.js custom GLSL shaders, GSAP ScrollTrigger, and Lenis.",
  openGraph: {
    title: "DOOMREIGN — Interactive 3D Scroll Experience",
    description:
      "Scroll-driven Emerald-to-Void 3D WebGL teaser experience inspired by Avengers: Doomsday.",
    type: "website",
    images: [
      {
        url: "/videos/doom-reveal-poster.jpg",
        width: 1280,
        height: 720,
        alt: "DoomReign — The End Begins",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DOOMREIGN — Interactive 3D Scroll Experience",
    description:
      "Scroll-driven Emerald-to-Void 3D WebGL teaser experience inspired by Avengers: Doomsday.",
    images: ["/videos/doom-reveal-poster.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anton.variable} ${chakra.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
