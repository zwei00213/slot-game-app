'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  ChevronLeft,
  Search,
  Heart,
  Home,
  ShoppingBag,
  Grid,
  Headphones,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react'
import Link from 'next/link'

interface ShopInfo {
  id: string
  user_id: string
  business_name: string
  shop_logo_url?: string
  merchant_classification?: string
  address?: string
  contact?: string
  pageviews?: number
}

interface ShopProduct {
  id: string
  name: string
  price: number
  image_url?: string
  category?: string
  product_no?: string
}

export default function ApprovedShopPage() {
  const params = useParams()
  const router = useRouter()
  const merchantId = String(params?.merchantId || '')

  const [shop, setShop] = useState<ShopInfo | null>(null)
  const [pageviews, setPageviews] = useState<number>(0)
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'home' | 'intro'>('home')
  const [searchQuery, setSearchQuery] = useState('')
  const [focused, setFocused] = useState(false)

  // Order Modal States
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [buyerAddress, setBuyerAddress] = useState('')
  const [placingOrder, setPlacingOrder] = useState(false)
  const [orderMessage, setOrderMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadShopData() {
      if (!merchantId) {
        if (isMounted) setLoading(false)
        return
      }

      const { data: appByUser } = await supabase
        .from('merchant_applications')
        .select('*')
        .eq('status', 'approved')
        .or(`user_id.eq.${merchantId},id.eq.${merchantId}`)
        .limit(1)
        .maybeSingle()

      if (!isMounted) return

      if (!appByUser) {
        setLoading(false)
        return
      }

      setShop(appByUser)
      const currentViews = Number(appByUser.pageviews ?? 0)
      setPageviews(currentViews)

      const { data: rpcViews, error: rpcError } = await supabase.rpc(
        'increment_shop_pageviews',
        { shop_row_id: appByUser.id }
      )

      if (!rpcError && typeof rpcViews === 'number' && isMounted) {
        setPageviews(rpcViews)
      } else if (rpcError) {
        const nextViews = currentViews + 1
        const { error: updErr } = await supabase
          .from('merchant_applications')
          .update({ pageviews: nextViews })
          .eq('id', appByUser.id)
        if (!updErr && isMounted) {
          setPageviews(nextViews)
        }
      }

      // ၁။ user_products မှ rows များ ဆွဲထုတ်ခြင်း
      const { data: userProds } = await supabase
        .from('user_products')
        .select('*')
        .eq('user_id', appByUser.user_id)

      const rows = userProds || []
      const prodIdSet = new Set(
        rows
          .map((r: any) => r.product_id)
          .filter((id: any) => id !== null && id !== undefined && String(id).trim() !== '')
          .map((id: any) => String(id).trim())
      )

      let loadedProducts: ShopProduct[] = []

      if (prodIdSet.size > 0) {
        // products table မှ အားလုံးဆွဲထုတ်ပြီး id / product_no ကို string အဖြစ် နှိုင်းယှဉ်ခြင်း (uuid / bigint type mismatch ကျော်လွှားရန်)
        const { data: allProducts } = await supabase
          .from('products')
          .select('*')

        if (allProducts && allProducts.length > 0) {
          loadedProducts = allProducts
            .filter((p: any) => {
              const pid = String(p.id ?? '').trim()
              const pno = String(p.product_no ?? '').trim()
              return prodIdSet.has(pid) || (pno && prodIdSet.has(pno))
            })
            .map((p: any) => ({
              id: String(p.id),
              name: String(p.name || p.title || 'Unnamed Product'),
              price: Number(p.price ?? 0),
              image_url: p.image_url || p.image || '',
              category: p.category || '',
              product_no: p.product_no ? String(p.product_no) : '',
            }))
        }
      }

      // products မှာ မတွေ့သေးလျှင် user_products row ထဲတွင် ရှိသော အချက်အလက်ဖြင့် fallback ပြသခြင်း
      if (loadedProducts.length === 0 && rows.length > 0) {
        loadedProducts = rows
          .filter((r: any) => r.name || r.title || r.product_name)
          .map((r: any) => ({
            id: String(r.product_id || r.id),
            name: String(r.name || r.title || r.product_name),
            price: Number(r.price ?? 0),
            image_url: r.image_url || r.image || '',
            category: r.category || '',
            product_no: r.product_no ? String(r.product_no) : '',
          }))
      }

      if (isMounted) {
        setProducts(loadedProducts)
        setLoading(false)
      }
    }

    loadShopData()

    return () => {
      isMounted = false
    }
  }, [merchantId])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => (p.name || '').toLowerCase().includes(q))
  }, [products, searchQuery])

  const handlePlaceOrder = async () => {
    if (!selectedProduct || !shop) return

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      router.push('/login')
      return
    }

    if (!buyerAddress.trim()) {
      setOrderMessage('Please enter your delivery address.')
      return
    }

    setPlacingOrder(true)
    setOrderMessage('')

    try {
      const totalAmount = Number(((selectedProduct.price || 0) * quantity).toFixed(2))

      const { error } = await supabase.from('orders').insert([
        {
          user_id: session.user.id,
          merchant_id: shop.user_id,
          product_id: selectedProduct.id,
          product_name: selectedProduct.name,
          quantity,
          total_amount: totalAmount,
          shipping_address: buyerAddress.trim(),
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

      setOrderMessage('Order placed successfully!')
      setTimeout(() => {
        setSelectedProduct(null)
        setOrderMessage('')
        setQuantity(1)
      }, 1200)
    } catch (err: any) {
      setOrderMessage(err.message || 'Failed to place order.')
    } finally {
      setPlacingOrder(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 max-w-md mx-auto flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-gray-600" />
      </div>
    )
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-gray-100 max-w-md mx-auto flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-sm font-bold text-gray-800">Approved Shop Not Found</p>
        <p className="text-xs text-gray-500">This shop does not exist or has not been approved yet.</p>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg"
        >
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f4f4] pb-20 max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Dark Storefront Header */}
      <div className="bg-gradient-to-b from-[#171717] via-[#1f1f1f] to-[#2b2b2b] text-white pt-3 px-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-1 text-white/90 hover:text-white"
            aria-label="Back"
          >
            <ChevronLeft size={22} />
          </button>
          <div className="flex-1 relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Please enter your search"
              className="w-full bg-white/25 text-white placeholder-gray-200 text-xs rounded-full pl-9 pr-4 py-2 focus:outline-none focus:bg-white/30"
            />
          </div>
        </div>

        {/* Shop Logo, Shop Name & Real Pageviews */}
        <div className="flex items-center justify-between mt-4 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-12 h-12 rounded-lg bg-white overflow-hidden shrink-0 border border-white/20 flex items-center justify-center">
              {shop.shop_logo_url ? (
                <img
                  src={shop.shop_logo_url}
                  alt={shop.business_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-emerald-700 font-extrabold text-sm">
                  {shop.business_name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h1 className="text-sm font-bold text-white truncate">
                  {shop.business_name}
                </h1>
                <span className="text-white/80 text-xs">&gt;</span>
              </div>

              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className="bg-[#7c3aed] text-white text-[10px] font-medium px-2 py-0.5 rounded">
                  good shop recommendation
                </span>
                <span className="text-[10px] text-gray-300">
                  pageviews {pageviews}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFocused((prev) => !prev)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1 transition ${
              focused ? 'bg-gray-600 text-white' : 'bg-[#f43f5e] text-white'
            }`}
          >
            <Heart size={12} fill="currentColor" />
            <span>{focused ? 'focused' : 'focus on'}</span>
          </button>
        </div>

        {/* Home / Introduction Tabs */}
        <div className="grid grid-cols-2 text-center text-xs font-semibold pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`pb-2.5 relative transition ${
              activeTab === 'home' ? 'text-white' : 'text-gray-400'
            }`}
          >
            Home
            {activeTab === 'home' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-white rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('intro')}
            className={`pb-2.5 relative transition ${
              activeTab === 'intro' ? 'text-white' : 'text-gray-400'
            }`}
          >
            Introduction
            {activeTab === 'intro' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-white rounded-full" />
            )}
          </button>
        </div>
      </div>

      {/* Content Area */}
      {activeTab === 'home' ? (
        <div className="p-2.5 flex-1">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center text-xs text-gray-400 mt-2">
              No products listed in this shop yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredProducts.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedProduct(item)
                    setQuantity(1)
                    setOrderMessage('')
                  }}
                  className="bg-white rounded-lg overflow-hidden shadow-sm border border-gray-100 cursor-pointer active:scale-[0.99] transition flex flex-col"
                >
                  <div className="aspect-square bg-gray-100 overflow-hidden">
                    <img
                      src={
                        item.image_url ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
                      }
                      alt={item.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col justify-between">
                    <h3 className="text-xs text-gray-800 font-medium line-clamp-1">
                      {item.name}
                    </h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs font-bold text-[#e11d48]">
                        $ {Number(item.price || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 space-y-3 flex-1">
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">Shop Name</span>
              <span className="font-bold text-gray-900">{shop.business_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Shop ID</span>
              <span className="font-mono font-semibold text-gray-800">
                {shop.user_id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Category</span>
              <span className="text-gray-800">{shop.merchant_classification || 'General'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Contact</span>
              <span className="text-gray-800">{shop.contact || '-'}</span>
            </div>
            <div className="pt-2 border-t border-gray-100">
              <span className="text-gray-400 block mb-1">Shop Address</span>
              <p className="text-gray-800">{shop.address || '-'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Order Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={
                    selectedProduct.image_url ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
                  }
                  alt={selectedProduct.name}
                  className="w-16 h-16 rounded-lg object-cover bg-gray-100"
                />
                <div>
                  <h4 className="text-xs font-bold text-gray-900 line-clamp-2">
                    {selectedProduct.name}
                  </h4>
                  <p className="text-sm font-extrabold text-[#e11d48] mt-1">
                    $ {Number(selectedProduct.price || 0).toFixed(2)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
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
                value={buyerAddress}
                onChange={(e) => setBuyerAddress(e.target.value)}
                placeholder="Enter your shipping address..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {orderMessage && (
              <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg flex items-center gap-1.5">
                <CheckCircle2 size={14} />
                <span>{orderMessage}</span>
              </div>
            )}

            <button
              type="button"
              disabled={placingOrder}
              onClick={handlePlaceOrder}
              className="w-full bg-[#e11d48] hover:bg-rose-700 disabled:bg-gray-300 text-white font-bold text-xs py-3 rounded-full transition flex items-center justify-center gap-2"
            >
              {placingOrder && <Loader2 size={14} className="animate-spin" />}
              <span>
                Order Now ($ {(Number(selectedProduct.price || 0) * quantity).toFixed(2)})
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Store Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2 z-40 text-[10px] text-gray-500">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center ${activeTab === 'home' ? 'text-[#389e0d] font-semibold' : ''}`}
        >
          <Home size={19} />
          <span className="mt-0.5">Home</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex flex-col items-center"
        >
          <ShoppingBag size={19} />
          <span className="mt-0.5">commodity</span>
        </button>
        <Link href="/wholesale" className="flex flex-col items-center">
          <Grid size={19} />
          <span className="mt-0.5">Classification</span>
        </Link>
        <Link href="/support" className="flex flex-col items-center">
          <Headphones size={19} />
          <span className="mt-0.5">Customer Service</span>
        </Link>
      </nav>
    </div>
  )
}