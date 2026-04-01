import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { PwaRegistrar } from "@/components/providers/pwa-registrar";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://deskfit-coach.local"),
  title: {
    default: "DeskFit Coach",
    template: "%s | DeskFit Coach",
  },
  description:
    "Pendamping diet, gerak, dan latihan untuk pekerja Indonesia yang banyak duduk.",
  applicationName: "DeskFit Coach",
  keywords: [
    "DeskFit Coach",
    "diet",
    "latihan",
    "kebugaran",
    "pekerja kantor",
    "Indonesia",
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DeskFit Coach",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.svg", type: "image/svg+xml" },
      { url: "/icons/icon-512.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#f59e0b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
