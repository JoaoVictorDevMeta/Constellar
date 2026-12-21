import type { Metadata, Viewport  } from "next";
import { Geist, Geist_Mono, Raleway, Montserrat, Fraunces } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const montserratHeading = Montserrat({subsets:['latin'],variable:'--font-heading'});

const raleway = Raleway({subsets:['latin'],variable:'--font-sans'});

const fraunces = Fraunces({ variable: '--font-fraunces', subsets: ['latin'] })

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: 'Constellar',
  description: 'Seu céu pessoal de tarefas.',
}

export const viewport: Viewport = {
  themeColor: '#02030a',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", raleway.variable, montserratHeading.variable, fraunces.variable)}
    >
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
