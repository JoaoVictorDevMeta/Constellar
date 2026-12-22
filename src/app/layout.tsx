import type { Metadata, Viewport } from 'next'
import {
  Chakra_Petch,
  Cinzel,
  Cormorant_Garamond,
  Exo_2,
  Geist,
  Geist_Mono,
  Orbitron,
  Share_Tech_Mono,
  Space_Grotesk,
} from 'next/font/google'
import { AppearanceProviders } from '@/components/providers/AppearanceProviders'
import './globals.css'
import { cn } from '@/lib/utils'

const nfGeist = Geist({
  variable: '--nf-geist',
  subsets: ['latin'],
  display: 'swap',
})

const nfGeistMono = Geist_Mono({
  variable: '--nf-geist-mono',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
})

const nfChakra = Chakra_Petch({
  variable: '--nf-chakra',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  preload: false,
})

const nfShareTechMono = Share_Tech_Mono({
  variable: '--nf-share-tech-mono',
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  preload: false,
})

const nfCinzel = Cinzel({
  variable: '--nf-cinzel',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
})

const nfCormorant = Cormorant_Garamond({
  variable: '--nf-cormorant',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  display: 'swap',
  preload: false,
})

const nfOrbitron = Orbitron({
  variable: '--nf-orbitron',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
})

const nfExo2 = Exo_2({
  variable: '--nf-exo2',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
})

const nfSpaceGrotesk = Space_Grotesk({
  variable: '--nf-space-grotesk',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: 'Constellar',
  description: 'Seu céu pessoal de tarefas.',
}

export const viewport: Viewport = {
  themeColor: '#02030a',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={cn(
        'dark h-full antialiased',
        nfGeist.variable,
        nfGeistMono.variable,
        nfChakra.variable,
        nfShareTechMono.variable,
        nfCinzel.variable,
        nfCormorant.variable,
        nfOrbitron.variable,
        nfExo2.variable,
        nfSpaceGrotesk.variable,
      )}
    >
      <body className="flex min-h-full flex-col font-sans antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var f=localStorage.getItem("constellar-font");var v=["normal","ops","astral","scifi","cosmos"];document.documentElement.setAttribute("data-font",v.indexOf(f)!==-1?f:"normal");}catch(e){}',
          }}
        />
        <AppearanceProviders>{children}</AppearanceProviders>
      </body>
    </html>
  )
}