'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Check, Plus, ShoppingCart } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface Product {
  id: string
  name: string
  price: number
  image_url?: string
  product_no?: string
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [isListed, setIsListed] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    async function loadProduct() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        setUserId(session.user.id)
        const { data: listed } = await supabase
          .from('user_products')
          .select('*')
          .eq('user_id', session.user.id)
          .eq('product_id', resolvedParams.id)
          .single()
        if (listed) setIsListed(true)
      }

      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('id', resolvedParams.id)
        .single()

      if (data) setProduct(data)
      setLoading(false)
    }
    loadProduct()
  }, [resolvedParams.id])

  const handleListToStore = async () => {
    if (!userId || !product || isListed) return
    const { error } = await supabase
      .from('user_products')
      .insert({ user_id: userId, product_id: product.id })
    if (!error) setIsListed(true)
  }

  const handleBuyNow = async () => {
    if (!userId || !product) {
      router.push('/login')
      return
    }

    setOrdering(true)
    const { error } = await supabase.from('orders').insert({
      user_id: userId,
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      status: 'Pending'
    })

    setOrdering(false)

    if (!error) {
      alert('Order placed successfully!')
      router.push('/orders')
    } else {
      alert('Failed to place order. Please try again.')
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center text-xs text-gray-500">Loading product details...</div>
  }

  if (!product) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center text-xs text-gray-500">Product not found.</div>
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto font-sans shadow-xl flex flex-col pb-24">
      {/* Top Header */}
      <div className="bg-[#389e0d] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-md">
        <button onClick={() => router.back()} className="p-1 hover:bg-white/10 rounded-full transition">
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-sm font-bold">Product Details</h1>
        <div className="w-6" />
      </div>

      {/* Product Image & Info */}
      <div className="bg-white">
        <div className="h-80 bg-gray-200">
          <img
            src={product.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30'}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-4 space-y-2">
          <span className="text-[10px] text-gray-400">#{product.product_no || product.id.slice(0, 6)}</span>
          <h2 className="text-sm font-bold text-gray-800 leading-relaxed">{product.name}</h2>
          <div className="text-lg font-black text-emerald-700">${product.price}</div>
        </div>
      </div>

      {/* Description */}
      <div className="p-4 mt-2 bg-white flex-1 space-y-2">
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wide">Description</h3>
        <p className="text-xs text-gray-500 leading-relaxed">
          Official wholesale certified product. Guaranteed high quality, fast shipping support, and seamless merchant synchronization.
        </p>
      </div>

      {/* Bottom Action Buttons (List to Store & Buy Now) */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white p-3 border-t border-gray-200 flex gap-2 z-50">
        <button
          onClick={handleListToStore}
          disabled={isListed}
          className={`flex-1 py-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm ${
            isListed
              ? 'bg-red-600 text-white cursor-not-allowed'
              : 'bg-emerald-50 text-[#389e0d] hover:bg-emerald-100 border border-emerald-200'
          }`}
        >
          {isListed ? (
            <>
              <Check size={15} /> Listed
            </>
          ) : (
            <>
              <Plus size={15} /> List to Store
            </>
          )}
        </button>

        <button
          onClick={handleBuyNow}
          disabled={ordering}
          className="flex-1 py-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 bg-[#389e0d] hover:bg-emerald-700 text-white transition shadow-sm"
        >
          <ShoppingCart size={15} />
          {ordering ? 'Processing...' : 'Buy Now'}
        </button>
      </div>
    </div>
  )
}