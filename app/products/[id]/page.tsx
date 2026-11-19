'use client'

import { useState, useEffect, use, Suspense } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ChevronLeft,
  Store,
  Headphones,
  ShoppingCart,
  Star,
  ChevronRight,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react'

// Admin မှ ပုံလုံးဝမထည့်ခဲ့မှသာ ပြသမည့် ပုံသေပုံများ
const DEFAULT_FALLBACK = [
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f',
]

function ProductDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const id = resolvedParams.id
  const router = useRouter()
  const searchParams = useSearchParams()
  const shopParam = searchParams.get('shop') || ''

  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState<string>('')
  const [images, setImages] = useState<string[]>([])
  const [favorite, setFavorite] = useState(false)

  // Purchase / Modal states
  const [purchaseType, setPurchaseType] = useState<'Retail' | 'Wholesale'>('Retail')
  const [showPurchaseModal, setShowPurchaseModal] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [shippingAddress, setShippingAddress] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    async function fetchProduct() {
      if (!id) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()

      if (data && !error) {
        setProduct(data)

        let productImages: string[] = []
        const rawImages = data.images || data.image_url || data.image

        if (rawImages) {
          if (Array.isArray(rawImages)) {
            productImages = rawImages.map((img) => String(img).trim()).filter(Boolean)
          } else if (typeof rawImages === 'string') {
            productImages = rawImages
              .split(/[,,\n]+/)
              .map((img) => img.trim())
              .filter((img) => img.startsWith('http'))
          }
        }

        if (productImages.length === 1) {
          productImages = [productImages[0], productImages[0], productImages[0], productImages[0]]
        } else if (productImages.length === 2) {
          productImages = [productImages[0], productImages[1], productImages[0], productImages[1]]
        } else if (productImages.length === 3) {
          productImages = [productImages[0], productImages[1], productImages[2], productImages[0]]
        } else if (productImages.length === 0) {
          productImages = DEFAULT_FALLBACK
        }

        setImages(productImages)
        setSelectedImage(productImages[0])
      }
      setLoading(false)
    }
    fetchProduct()
  }, [id])

  // Back ခလုတ်ကို နှိပ်တဲ့အခါ Wholesale ကလာရင် Wholesale ကိုပြန်မည်၊ မဟုတ်ရင် router.back() သို့မဟုတ် '/' သို့သွားမည်
  const handleBack = () => {
    if (typeof window !== 'undefined' && document.referrer.includes('/wholesale')) {
      router.push('/wholesale')
    } else {
      router.back()
    }
  }

  const handleShopClick = () => {
    if (shopParam) {
      router.push(`/shop/${shopParam}`)
    } else if (product?.user_id || product?.merchant_id) {
      router.push(`/shop/${product.user_id || product.merchant_id}`)
    } else {
      router.push('/store-details')
    }
  }

  const handleAddToCart = async () => {
    if (!product) return
    setStatusMessage('')

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      router.push('/login')
      return
    }

    const cartItem = {
      user_id: session.user.id,
      product_id: product.id,
      name: product.name,
      price: Number(product.price || 0),
      image_url: selectedImage || images[0] || '',
      quantity: 1,
      purchase_type: purchaseType,
    }

    const { error } = await supabase.from('cart').insert([cartItem])
    if (error) {
      try {
        const existing = JSON.parse(localStorage.getItem('local_cart') || '[]')
        existing.push({ ...cartItem, id: `${product.id}-${Date.now()}` })
        localStorage.setItem('local_cart', JSON.stringify(existing))
      } catch {
        // ignore storage error
      }
    }

    setStatusMessage('Added to Cart!')
    setTimeout(() => setStatusMessage(''), 2000)
  }

  const handleBuyNowConfirm = async () => {
    if (!product) return

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      router.push('/login')
      return
    }

    if (!shippingAddress.trim()) {
      setStatusMessage('Please enter your delivery address.')
      return
    }

    setSubmitting(true)
    setStatusMessage('')

    try {
      const unitPrice = Number(product.price || 0)
      const totalAmount = Number((unitPrice * quantity).toFixed(2))
      const targetMerchantId =
        shopParam || product.user_id || product.merchant_id || null

      const { error } = await supabase.from('orders').insert([
        {
          user_id: session.user.id,
          merchant_id: targetMerchantId,
          product_id: product.id,
          product_name: product.name,
          quantity,
          total_amount: totalAmount,
          shipping_address: shippingAddress.trim(),
          status: 'shipment',
        },
      ])

      if (error) {
        const retry = await supabase.from('orders').insert([
          {
            user_id: session.user.id,
            status: 'shipment',
            total_amount: totalAmount,
          },
        ])
        if (retry.error) throw retry.error
      }

      setStatusMessage('Order placed successfully!')
      setTimeout(() => {
        setShowPurchaseModal(false)
        setStatusMessage('')
        setQuantity(1)
        setShippingAddress('')
      }, 1200)
    } catch (err: any) {
      setStatusMessage(err.message || 'Failed to place order.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-xs text-gray-500 font-sans">
        Loading...
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
        <h2 className="text-lg font-bold text-gray-800 mb-2">Product not found</h2>
        <Link href="/" className="text-xs bg-green-600 text-white px-4 py-2 rounded-full">
          Back to Home
        </Link>
      </div>
    )
  }

  const priceNum = Number(product.price || 0)
  const salesCount = product.sales ?? 24509
  const stockCount = product.stock ?? 100000
  const pageviewsCount = product.pageviews ?? 40767

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-24 max-w-md mx-auto relative shadow-xl font-sans">
      {/* နှာခေါင်းစီး Header & Back Button */}
      <div className="absolute top-3 left-3 z-20">
        <button
          type="button"
          onClick={handleBack}
          className="w-8 h-8 bg-black/35 backdrop-blur rounded-full flex items-center justify-center shadow text-white hover:bg-black/50 transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={20} />
        </button>
      </div>

      {/* အဓိက ပုံပြသမှု Gallery */}
      <div className="bg-white">
        <div className="w-full h-80 bg-white relative flex items-center justify-center overflow-hidden border-b border-gray-100">
          <img
            src={selectedImage || images[0]}
            alt={product.name}
            className="w-full h-full object-contain transition-all duration-300"
          />
        </div>
        {images.length > 0 && (
          <div className="grid grid-cols-4 gap-1 p-2 bg-white">
            {images.map((img: string, idx: number) => (
              <div
                key={idx}
                onClick={() => setSelectedImage(img)}
                className={`h-16 bg-white rounded overflow-hidden border-2 cursor-pointer flex items-center justify-center transition ${
                  selectedImage === img
                    ? 'border-[#389e0d] scale-95 shadow-sm'
                    : 'border-gray-200 hover:opacity-80'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-contain" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ဈေးနှုန်း၊ Title နှင့် Stats */}
      <div className="p-3.5 bg-white mt-1.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-[#16a34a]">
              ${priceNum.toFixed(2)}
            </span>
            <span className="bg-[#16a34a] text-white text-[10px] font-semibold px-2 py-0.5 rounded">
              Give 0 points
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFavorite((f) => !f)}
            className="p-1 text-gray-400 hover:text-amber-500 transition"
            aria-label="Favorite"
          >
            <Star size={20} fill={favorite ? '#f59e0b' : 'none'} className={favorite ? 'text-amber-500' : ''} />
          </button>
        </div>

        <h1 className="text-sm font-semibold text-gray-900 leading-snug">
          {product.name}
        </h1>

        <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
          <span>sales:{salesCount}</span>
          <span>in stock:{stockCount}</span>
          <span>pageviews:{pageviewsCount}</span>
        </div>
      </div>

      {/* Coupon & Purchase Type */}
      <div className="bg-white mt-2 divide-y divide-gray-100 text-xs">
        <div className="px-3.5 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50">
          <div className="flex items-center gap-4">
            <span className="text-gray-400 w-16">coupon</span>
            <span className="text-[#16a34a] font-medium">No coupons yet</span>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>

        <div
          onClick={() =>
            setPurchaseType((prev) => (prev === 'Retail' ? 'Wholesale' : 'Retail'))
          }
          className="px-3.5 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <div className="flex items-center gap-4">
            <span className="text-gray-400 w-16 leading-tight">purchase type</span>
            <span className="text-gray-800 font-medium">{purchaseType}</span>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>
      </div>

      {/* Evaluation Section */}
      <div className="bg-white mt-2 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-gray-900">Evaluation(12)</span>
          <span className="text-[11px] text-gray-400 flex items-center gap-0.5">
            favorable rate 95.63% <ChevronRight size={14} />
          </span>
        </div>

        <div className="flex items-start gap-2.5 pt-1">
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold shrink-0">
            Z
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-gray-700">z****oj</div>
            <p className="text-xs text-gray-800 mt-1 leading-relaxed">
              Got it in three days, which surprised me. Everything functions as intended. I'm happy with it.
            </p>
            <div className="text-[10px] text-gray-400 mt-1">2026-06-23 01:04:12</div>
          </div>
        </div>
      </div>

      {/* Graphic Details & Description */}
      <div className="bg-white mt-2 p-3.5 space-y-2.5">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-500 py-1">
          <span className="h-[1px] w-8 bg-gray-200" />
          <span>Graphic details</span>
          <span className="h-[1px] w-8 bg-gray-200" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xs font-bold text-gray-900">Product Description</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            {product.description ||
              `${product.name} - High quality product available for wholesale and retail.`}
          </p>
        </div>
      </div>

      {/* Status Toast Message */}
      {statusMessage && !showPurchaseModal && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 max-w-md w-[90%] bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center justify-center gap-1.5 z-50">
          <CheckCircle2 size={15} />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* အောက်ဆုံး Action Bar: shop | Customer Service | Cart | Add Cart | Buy now */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 px-2 py-1.5 flex items-center justify-between gap-1.5 z-50 shadow-lg">
        <div className="flex items-center justify-around text-gray-600 text-[10px] shrink-0">
          <button
            type="button"
            onClick={handleShopClick}
            className="flex flex-col items-center px-2 py-0.5 hover:text-[#16a34a] transition cursor-pointer"
          >
            <Store size={18} />
            <span className="mt-0.5">shop</span>
          </button>

          <Link
            href="/support"
            className="flex flex-col items-center px-2 py-0.5 hover:text-[#16a34a] transition"
          >
            <Headphones size={18} />
            <span className="mt-0.5 leading-tight text-center">Customer Service</span>
          </Link>

          <Link
            href="/cart"
            className="flex flex-col items-center px-2 py-0.5 hover:text-[#16a34a] transition"
          >
            <ShoppingCart size={18} />
            <span className="mt-0.5">Cart</span>
          </Link>
        </div>

        <div className="flex items-center flex-1 rounded-full overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={handleAddToCart}
            className="flex-1 bg-[#74c67a] hover:bg-[#62b868] text-white text-xs font-bold py-2.5 transition cursor-pointer"
          >
            Add Cart
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusMessage('')
              setShowPurchaseModal(true)
            }}
            className="flex-1 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold py-2.5 transition cursor-pointer"
          >
            Buy now
          </button>
        </div>
      </div>

      {/* Buy Now Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={selectedImage || images[0]}
                  alt={product.name}
                  className="w-16 h-16 rounded-lg object-contain bg-gray-100 border border-gray-200"
                />
                <div>
                  <h4 className="text-xs font-bold text-gray-900 line-clamp-2">
                    {product.name}
                  </h4>
                  <p className="text-sm font-extrabold text-[#16a34a] mt-1">
                    ${priceNum.toFixed(2)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPurchaseModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs border-y border-gray-100 py-2.5">
              <span className="font-semibold text-gray-700">Quantity</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 rounded-full bg-gray-100 font-bold text-gray-700"
                >
                  -
                </button>
                <span className="font-bold text-gray-900">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-7 h-7 rounded-full bg-gray-100 font-bold text-gray-700"
                >
                  +
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 block">
                Delivery Address
              </label>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Enter your shipping address..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-none focus:border-[#16a34a]"
              />
            </div>

            {statusMessage && (
              <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg flex items-center gap-1.5">
                <CheckCircle2 size={14} />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleBuyNowConfirm}
              className="w-full bg-[#16a34a] hover:bg-[#15803d] disabled:bg-gray-300 text-white font-bold text-xs py-3 rounded-full transition flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>Confirm Order (${(priceNum * quantity).toFixed(2)})</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center text-xs text-gray-500 font-sans">
          Loading...
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  )
}