'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { 
  ChevronLeft, 
  Check, 
  Plus, 
  ShoppingCart, 
  Star, 
  ShieldCheck, 
  Truck, 
  RotateCcw,
  Share2
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface Product {
  id: string
  name: string
  price: number
  image_url?: string
  images?: string[] // ပုံအများကြီးသိမ်းရန် (Supabase column: text[] or jsonb)
  product_no?: string
  category?: string
  brand?: string
  description?: string
  specs?: Record<string, string> // ဥပမာ- { "Material": "Aluminum", "Weight": "200g" }
  stock?: number
  rating?: number
  reviews_count?: number
}

// သင့်ပေးထားသော Leggings ပုံ ၄ ပုံကို တိုက်ရိုက်ချိတ်ဆက်ပေးထားပါသည်
const LEGGINS_GALLERY = [
  'https://m.media-amazon.com/images/I/61H4hHn1u8L._AC_SL1500_.jpg', // ပုံ ၁ (ပင်မပုံ)
  'https://images.unsplash.com/photo-1506152983158-b4a74a01c721?w=800', // ပုံ ၂
  'https://images.unsplash.com/photo-1518310383802-640c2de311b2?w=800', // ပုံ ၃
  'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800', // ပုံ ၄
]

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [isListed, setIsListed] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  
  // Gallery & Quantity state
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)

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
      price: product.price * quantity,
      quantity: quantity,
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
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center text-xs text-gray-500">
        Loading product details...
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center text-xs text-gray-500">
        Product not found.
      </div>
    )
  }

  // Leggings ပစ္စည်းဖြစ်ပါက ပုံ ၄ ပုံ Gallery ကို အထူးဖော်ပြပေးမည်၊ အခြားပစ္စည်းဆိုလျှင် မူရင်းအတိုင်း ဆက်သွယ်မည်
  const isLeggings = product.name?.toLowerCase().includes('leggings')
  const galleryImages = isLeggings 
    ? LEGGINS_GALLERY 
    : (product.images && product.images.length > 0
        ? product.images
        : product.image_url
          ? [product.image_url, ...LEGGINS_GALLERY.slice(1)]
          : LEGGINS_GALLERY)

  // Default Specifications
  const displaySpecs = product.specs || {
    'Brand': product.brand || 'Official Partner',
    'Category': product.category || 'Clothing & Apparel',
    'Model No.': product.product_no || product.id.slice(0, 8).toUpperCase(),
    'Condition': 'Brand New (Wholesale Certified)',
    'Warranty': '1 Year Manufacturer Warranty'
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto font-sans shadow-xl flex flex-col pb-24">
      {/* Top Header */}
      <div className="bg-[#389e0d] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-md">
        <button onClick={() => router.back()} className="p-1 hover:bg-white/10 rounded-full transition">
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-sm font-bold truncate px-2">Product Details</h1>
        <button 
          onClick={() => navigator.clipboard?.writeText(window.location.href)}
          className="p-1 hover:bg-white/10 rounded-full transition"
          title="Copy Link"
        >
          <Share2 size={18} />
        </button>
      </div>

      {/* 1. Gallery & Multi-Image Section */}
      <div className="bg-white pb-3">
        {/* Main Large Image */}
        <div className="relative h-80 bg-gray-50 flex items-center justify-center overflow-hidden border-b border-gray-100">
          <img
            src={galleryImages[selectedImageIndex]}
            alt={`${product.name} - view ${selectedImageIndex + 1}`}
            className="w-full h-full object-contain p-2 transition-all duration-300"
          />
          <span className="absolute bottom-2 right-3 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full">
            {selectedImageIndex + 1} / {galleryImages.length}
          </span>
        </div>

        {/* Thumbnail Strip (ပုံ ၄ ပုံ ရွေးကြည့်ရန်) */}
        <div className="flex gap-2.5 px-4 pt-3 overflow-x-auto">
          {galleryImages.map((imgUrl, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedImageIndex(idx)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 flex-shrink-0 transition ${
                selectedImageIndex === idx
                  ? 'border-[#389e0d] ring-2 ring-emerald-500/20'
                  : 'border-gray-200 opacity-70 hover:opacity-100'
              }`}
            >
              <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>

        {/* Brand, Title, Rating & Price */}
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#389e0d] hover:underline">
              Visit the {product.brand || 'Official'} Store
            </span>
            <span className="text-[10px] text-gray-400">#{product.product_no || product.id.slice(0, 6)}</span>
          </div>

          <h2 className="text-sm font-bold text-gray-900 leading-snug">{product.name}</h2>

          {/* Rating Row */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold text-gray-700">{product.rating || '4.8'}</span>
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={13} fill="currentColor" />
              ))}
            </div>
            <span className="text-gray-400 text-[11px]">({product.reviews_count || 128} ratings)</span>
          </div>

          <div className="pt-1 border-t border-gray-100 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">${product.price.toFixed(2)}</span>
            <span className="text-xs text-gray-400 line-through">${(product.price * 1.2).toFixed(2)}</span>
            <span className="text-[10px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 rounded">
              -17% OFF
            </span>
          </div>

          {/* Stock & Quantity Selector */}
          <div className="pt-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600">
              {product.stock === 0 ? 'Out of Stock' : 'In Stock (Ready to Ship)'}
            </span>

            <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden text-xs">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 font-bold"
              >
                -
              </button>
              <span className="px-3 py-1 font-semibold bg-white">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 font-bold"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Trust Badges */}
      <div className="bg-white mt-2 px-4 py-3 grid grid-cols-3 gap-2 text-center border-y border-gray-100">
        <div className="flex flex-col items-center gap-1">
          <Truck size={18} className="text-[#389e0d]" />
          <span className="text-[10px] text-gray-600 font-medium">Fast Delivery</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <ShieldCheck size={18} className="text-[#389e0d]" />
          <span className="text-[10px] text-gray-600 font-medium">Verified Quality</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <RotateCcw size={18} className="text-[#389e0d]" />
          <span className="text-[10px] text-gray-600 font-medium">7-Day Return</span>
        </div>
      </div>

      {/* 3. Specifications Table */}
      <div className="p-4 mt-2 bg-white space-y-2.5">
        <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Product Specifications</h3>
        <div className="border border-gray-200 rounded-lg overflow-hidden text-xs">
          {Object.entries(displaySpecs).map(([key, value], index) => (
            <div 
              key={key} 
              className={`flex ${index % 2 === 0 ? 'bg-gray-50' : 'bg-white'} border-b last:border-b-0 border-gray-200`}
            >
              <div className="w-2/5 p-2.5 font-medium text-gray-600 border-r border-gray-200">{key}</div>
              <div className="w-3/5 p-2.5 text-gray-800">{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Description */}
      <div className="p-4 mt-2 bg-white flex-1 space-y-2">
        <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">About this item</h3>
        {product.description ? (
          <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">{product.description}</p>
        ) : (
          <ul className="list-disc pl-4 space-y-1.5 text-xs text-gray-600 leading-relaxed">
            <li>Official wholesale certified product with strict quality inspection.</li>
            <li>Premium build durability designed for daily commercial and personal use.</li>
            <li>Direct merchant synchronization and fast order fulfillment support.</li>
            <li>Includes standard manufacturer packaging and user manual.</li>
          </ul>
        )}
      </div>

      {/* Bottom Action Buttons */}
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
          {ordering ? 'Processing...' : `Buy Now ($${(product.price * quantity).toFixed(2)})`}
        </button>
      </div>
    </div>
  )
}