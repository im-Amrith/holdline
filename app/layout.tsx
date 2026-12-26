import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Holdline: the scam warning that follows the money",
  description: "Holdline spots a scam as it happens, pauses the next risky payment, and asks your family before the money goes.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a5a45" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
