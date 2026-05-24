import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Macro Summary",
  description: "Estimate recipe macros and protein per serving."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
