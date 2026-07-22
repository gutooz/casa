import type { Metadata } from "next";
import { Parisienne, Amatic_SC, Montserrat } from "next/font/google";
import "./globals.css";

const script = Parisienne({
  weight: "400",
  subsets: ["latin"],
  variable: "--fonte-script",
  display: "swap",
});

const display = Amatic_SC({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--fonte-display",
  display: "swap",
});

const corpo = Montserrat({
  weight: ["300", "400", "500"],
  subsets: ["latin"],
  variable: "--fonte-corpo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Chá de Casa Nova · Gustavo & Beatriz",
  description:
    "Bem vindo ao início do nosso lar! Confirme sua presença no nosso chá de casa nova — 23.10, às 15:00hs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${script.variable} ${display.variable} ${corpo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
