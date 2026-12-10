import type { Metadata } from "next"
import { Geist_Mono, Urbanist } from "next/font/google"

import { ThemeProvider } from "@/components/theme/ThemeProvider"
import { Toaster } from "@/components/ui/sonner"
import { paletteScript } from "@/lib/palettes"
import { cn } from "@/lib/utils"

import "./globals.css"

const urbanist = Urbanist({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "Jim Fort",
  description: "Gym management workspace",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased",
        urbanist.variable,
        fontMono.variable
      )}
    >
      <head>
        {/* Applies the saved accent palette before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: paletteScript }} />
      </head>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster position="bottom-right" richColors />
        </ThemeProvider>
      </body>
    </html>
  )
}
