import type { Metadata } from 'next'
import './globals.css'
import { Navbar } from '@/components/header/Navbar'
import { Footer } from '@/components/footer/Footer'
import { CartProvider } from '@/context/CartContext'

export const metadata: Metadata = {
  title: 'Selorg — Fresh groceries, delivered',
  description: 'Order fresh groceries and everyday essentials from Selorg.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <CartProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  )
}
