import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Import Inter from Google Fonts
import "./globals.css";

const inter = Inter({ subsets: ["latin"] }); // Initialize the Inter font

export const metadata: Metadata = {
  title: "Product CRUD App", // You can change this title
  description: "A simple product management app with Next.js and Appwrite",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}