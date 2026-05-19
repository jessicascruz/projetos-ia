import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hub Alquimista de Ideias",
  description: "Second Brain com IA contextual - Capture e organize seus insights",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
