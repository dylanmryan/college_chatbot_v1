import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Verified College Process Copilot",
  description:
    "An accuracy-first college admissions copilot that answers only from verified official sources.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
