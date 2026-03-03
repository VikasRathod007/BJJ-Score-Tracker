import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "BJJ Score Tracker – Live Competition Scoring",
  description: "Professional real-time Brazilian Jiu-Jitsu competition scoring system for referees",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-gray-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
