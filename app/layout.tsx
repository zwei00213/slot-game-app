import './globals.css'

export const metadata = {
  title: 'Amazon',
  description: 'Global Product Wholesale Platform',
  icons: {
    icon: 'https://www.amazon.com/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}