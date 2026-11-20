import './globals.css'
import { LanguageProvider } from '@/lib/i18n'

export const metadata = {
  title: {
    default: 'Amazon',
    template: '%s | Amazon',
  },
  description: 'Global Product Wholesale Platform',
  icons: {
    icon: 'https://www.amazon.com/favicon.ico',
    shortcut: 'https://www.amazon.com/favicon.ico',
    apple: 'https://www.amazon.com/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        {/* Browser တိုင်းတွင် လိုဂိုနှင့် Title ကို အချိန်မီဆွဲယူဖော်ပြရန် */}
        <link rel="icon" href="https://www.amazon.com/favicon.ico" sizes="any" />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  )
}