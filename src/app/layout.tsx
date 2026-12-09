import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PromoBot",
  description: "Bot pessoal de promoções com links de afiliado",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
