'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ChevronLeft, Share2, Check, Store, Package, Eye, Star, ShoppingBag, Ban } from 'lucide-react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import MerchantOrdersPanel from '@/components/MerchantOrdersPanel'

interface Product {
  id: string
  name: string
  price: number
  image_url?: string
  product_no?: string
}

function StoreContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sharedShortId = searchParams.get('s') || searchParams.get('id')

  const [copied, setCopied] = useState(false)
  const [storeName, setStoreName] = useState('My Online Store')
  const [storeId, setStoreId] = useState('')
  const [isOwner, setIsOwner] = useState(false)
  const [browseCount, setBrowseCount] = useState(0)
  const [storeProducts, setStoreProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [isRemovedStore, setIsRemovedStore] = useState(false)

  useEffect(() => {
    async function loadStoreData() {
      const { data: { session } } = await supabase.auth.getSession()
      const currentUid = session?.user?.id

      let targetUid = currentUid

      if (sharedShortId) {
        const { data: statsList } = await supabase
          .from('store_stats')
          .select('user_id, browse_count, is_removed')
        const matched = statsList?.find((s: any) => String(s.user_id || '').startsWith(sharedShortId))
        if (matched) {
          targetUid = matched.user_id
        }
      }

      if (!targetUid) {
        router.push('/login')
        return
      }

      setStoreId(targetUid)
      setIsOwner(Boolean(currentUid && currentUid === targetUid))
      setStoreName(`Store #${targetUid.slice(0, 6)}`)

      // store_stats စစ်ဆေးခြင်း (is_removed ဖြစ်နေပါက ဆိုင်မရှိတော့ကြောင်း ပြရန်)
      const { data: stats } = await supabase
        .from('store_stats')
        .select('browse_count, is_removed')
        .eq('user_id', targetUid)
        .maybeSingle()

      if (stats?.is_removed) {
        setIsRemovedStore(true)
        setStoreProducts([])
        setLoading(false)
        return
      }

      // user_products ရှိ/မရှိ စစ်ဆေးခြင်း
      const { data: userProds } = await supabase
        .from('user_products')
        .select('product_id')
        .eq('user_id', targetUid)

      // store_stats row မရှိဘဲ user_products လည်း မရှိပါက ဆိုင်ဖယ်ရှားခံထားရသော/မဖွင့်ရသေးသော အခြေအနေအဖြစ် သတ်မှတ်ခြင်း
      if (!stats && (!userProds || userProds.length === 0)) {
        setIsRemovedStore(true)
        setStoreProducts([])
        setLoading(false)
        return
      }

      if (stats) {
        const currentViews = Number(stats.browse_count || 0)
        setBrowseCount(currentViews)
        await supabase
          .from('store_stats')
          .update({ browse_count: currentViews + 1 })
          .eq('user_id', targetUid)
      }

      if (userProds && userProds.length > 0) {
        const prodIds = userProds.map((up: any) => up.product_id)
        const { data: prodsData } = await supabase
          .from('products')
          .select('*')
          .in('id', prodIds)

        if (prodsData) {
          setStoreProducts(prodsData)
        }
      } else {
        setStoreProducts([])
      }

      setLoading(false)
    }

    loadStoreData()
  }, [sharedShortId, router])

  const handleShareLink = async () => {
    const shortId = storeId ? storeId.slice(0, 8) : ''
    const storeUrl = `${window.location.origin}/store-details?s=${shortId}`

    try {
      await navigator.clipboard.writeText(storeUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      prompt('Copy store link:', storeUrl)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center text-xs text-gray-500">
        Loading store catalog...
      </div>
    )
  }

  if (isRemovedStore) {
    return (
      <div className="min-h-screen bg-gray-100 max-w-md mx-auto font-sans shadow-xl flex flex-col">
        <div className="bg-[#389e0d] text-white px-4 py-3.5 flex items-center justify-between shadow-md">
          <button
            onClick={() => router.back()}
            className="p-1 hover:bg-white/10 rounded-full transition"
          >
            <ChevronLeft size={22} />
          </button>
          <h1 className="text-sm font-bold">Store Details</h1>
          <div className="w-7" />
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm max-w-xs w-full">
            <Ban size={40} className="mx-auto text-red-400 mb-3" />
            <h2 className="text-sm font-bold text-gray-800">ဆိုင်မရှိတော့ပါ (Store Removed)</h2>
            <p className="text-xs text-gray-500 mt-1.5">
              ဤဆိုင်ကို Admin မှ ဖယ်ရှားလိုက်ပါသဖြင့် အသုံးပြု၍ မရတော့ပါ။
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 max-w-md mx-auto font-sans shadow-xl flex flex-col pb-12">
      {/* Top Header */}
      <div className="bg-[#389e0d] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-md">
        <button
          onClick={() => router.back()}
          className="p-1 hover:bg-white/10 rounded-full transition"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-sm font-bold">Store Details</h1>
        <button
          onClick={handleShareLink}
          className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full text-xs transition"
        >
          {copied ? <Check size={14} className="text-emerald-200" /> : <Share2 size={14} />}
          {copied ? 'Copied!' : 'Share'}
        </button>
      </div>

      {/* Store Banner & Profile */}
      <div className="bg-gradient-to-b from-[#389e0d] to-emerald-700 text-white p-6 text-center shadow-sm">
        <div className="w-20 h-20 bg-white text-[#389e0d] rounded-full mx-auto flex items-center justify-center shadow-lg mb-3">
          <Store size={36} />
        </div>
        <h2 className="text-lg font-bold">{storeName}</h2>
        <p className="text-xs text-emerald-100 mt-1">Official Wholesale & Merchant Store</p>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2 mt-5 bg-white/10 backdrop-blur-md rounded-xl p-3">
          <div>
            <div className="font-bold text-sm">{browseCount + 1}</div>
            <div className="text-[10px] text-emerald-100 flex items-center justify-center gap-1">
              <Eye size={12} /> Views
            </div>
          </div>
          <div className="border-x border-white/20">
            <div className="font-bold text-sm">{storeProducts.length}</div>
            <div className="text-[10px] text-emerald-100 flex items-center justify-center gap-1">
              <Package size={12} /> Products
            </div>
          </div>
          <div>
            <div className="font-bold text-sm">4.9</div>
            <div className="text-[10px] text-emerald-100 flex items-center justify-center gap-1">
              <Star size={12} /> Rating
            </div>
          </div>
        </div>
      </div>

      {/* Share Box */}
      <div className="p-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-800">Share Your Store Link</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Let customers browse your products directly.</p>
          </div>
          <button
            onClick={handleShareLink}
            className="bg-[#389e0d] hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            {copied ? <Check size={14} /> : <Share2 size={14} />}
            {copied ? 'Copied' : 'Share Store'}
          </button>
        </div>
      </div>

      {/* Products Catalog Section */}
      <div className="px-4">
        <h3 className="text-xs font-bold text-gray-800 mb-3 uppercase tracking-wider flex items-center gap-1.5">
          <ShoppingBag size={15} className="text-[#389e0d]" /> Store Products ({storeProducts.length})
        </h3>

        {storeProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm">
            <Package size={36} className="mx-auto text-gray-300 mb-2" />
            <p className="text-xs font-medium text-gray-600">No products listed in this store yet.</p>
            <p className="text-[11px] text-gray-400 mt-1">Go to Wholesale to list products to your store.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {storeProducts.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.id}`}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition cursor-pointer"
              >
                <div className="h-36 bg-gray-100 relative">
                  <img
                    src={item.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30'}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-medium text-gray-800 line-clamp-2">{item.name}</h4>
                    <span className="text-[10px] text-gray-400">#{item.product_no || item.id.slice(0, 4)}</span>
                  </div>
                  <div className="mt-2 font-bold text-emerald-700 text-sm">
                    ${item.price}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Merchant Orders & Balance Deduction Section */}
      {isOwner && storeId && (
        <div className="px-4 mt-6 flex-1">
          <h3 className="text-xs font-bold text-gray-800 mb-2 uppercase tracking-wider flex items-center gap-1.5">
            <Package size={15} className="text-[#389e0d]" /> Merchant Orders
          </h3>
          <div className="bg-white/60 rounded-2xl border border-gray-100 overflow-hidden">
            <MerchantOrdersPanel merchantIdProp={storeId} />
          </div>
        </div>
      )}
    </div>
  )
}

export default function StoreDetailsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-100 flex items-center justify-center text-xs">Loading store...</div>}>
      <StoreContent />
    </Suspense>
  )
}