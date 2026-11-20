import { supabase } from '@/lib/supabase'
import HomePageClient from '@/components/HomePageClient'

export default async function HomePage() {
  const { data: products, error } = await supabase.from('products').select('*')

  if (error) {
    console.error('Error fetching products:', error)
  }

  return <HomePageClient products={products || []} />
}