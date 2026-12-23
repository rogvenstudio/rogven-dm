import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rogven DM",
  robots: { index: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
