'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import {
  ChevronLeft,
  Search,
  Heart,
  Home,
  ShoppingBag,
  Grid,
  Headphones,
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
  buyersCount: number
}

function computeBuyersCount(idStr: string): number {
  let hash = 0
  for (let i = 0; i < idStr.length; i++) {
    hash = (hash * 31 + idStr.charCodeAt(i)) % 90000
  }
  return 1000 + (hash % 29000)
}

export default function ApprovedShopPage() {
  const params = useParams()
  const router = useRouter()
  const { t } = useLanguage()
  const merchantId = String(params?.merchantId || '')

  const viewedKeyRef = useRef<string>('')

  const [shop, setShop] = useState<ShopInfo | null>(null)
  const [pageviews, setPageviews] = useState<number>(0)
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'home' | 'intro'>('home')
  const [searchQuery, setSearchQuery] = useState('')
  const [focused, setFocused] = useState(false)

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
      const baseViews = Number(appByUser.pageviews ?? 0)
      setPageviews(baseViews)

      if (viewedKeyRef.current !== `${merchantId}:${appByUser.id}`) {
        viewedKeyRef.current = `${merchantId}:${appByUser.id}`

        const { data: rpcViews, error: rpcError } = await supabase.rpc(
          'increment_shop_pageviews',
          { shop_row_id: appByUser.id }
        )

        if (!rpcError && typeof rpcViews === 'number' && isMounted) {
          setPageviews(rpcViews)
        } else {
          const nextViews = baseViews + 1
          if (isMounted) setPageviews(nextViews)
          await supabase
            .from('merchant_applications')
            .update({ pageviews: nextViews })
            .eq('id', appByUser.id)
        }
      }

      const { data: userProds } = await supabase
        .from('user_products')
        .select('*')
        .eq('user_id', appByUser.user_id)

      const rows = userProds || []
      const prodIdSet = new Set(
        rows
          .map((r: any) => r.product_id)
          .filter(
            (id: any) =>
              id !== null && id !== undefined && String(id).trim() !== ''
          )
          .map((id: any) => String(id).trim())
      )

      let loadedProducts: ShopProduct[] = []

      if (prodIdSet.size > 0) {
        const { data: allProducts } = await supabase.from('products').select('*')

        if (allProducts && allProducts.length > 0) {
          loadedProducts = allProducts
            .filter((p: any) => {
              const pid = String(p.id ?? '').trim()
              const pno = String(p.product_no ?? '').trim()
              return prodIdSet.has(pid) || (pno && prodIdSet.has(pno))
            })
            .map((p: any) => {
              const pid = String(p.id)
              return {
                id: pid,
                name: String(p.name || p.title || 'Unnamed Product'),
                price: Number(p.price ?? 0),
                image_url: p.image_url || p.image || '',
                category: p.category || '',
                product_no: p.product_no ? String(p.product_no) : '',
                buyersCount: Number(
                  p.buyers_count ?? p.sales_count ?? computeBuyersCount(pid)
                ),
              }
            })
        }
      }

      if (loadedProducts.length === 0 && rows.length > 0) {
        loadedProducts = rows
          .filter((r: any) => r.name || r.title || r.product_name)
          .map((r: any) => {
            const pid = String(r.product_id || r.id)
            return {
              id: pid,
              name: String(r.name || r.title || r.product_name),
              price: Number(r.price ?? 0),
              image_url: r.image_url || r.image || '',
              category: r.category || '',
              product_no: r.product_no ? String(r.product_no) : '',
              buyersCount: Number(
                r.buyers_count ?? r.sales_count ?? computeBuyersCount(pid)
              ),
            }
          })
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

  const handleToggleFocus = async () => {
    const nextFocused = !focused
    setFocused(nextFocused)
    if (shop?.user_id) {
      const { data: statsRow } = await supabase
        .from('store_stats')
        .select('follow_count')
        .eq('user_id', shop.user_id)
        .maybeSingle()

      if (statsRow && typeof statsRow.follow_count === 'number') {
        const updatedFollow = Math.max(
          0,
          statsRow.follow_count + (nextFocused ? 1 : -1)
        )
        await supabase
          .from('store_stats')
          .update({ follow_count: updatedFollow })
          .eq('user_id', shop.user_id)
      }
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
        <p className="text-xs text-gray-500">
          This shop does not exist or has not been approved yet.
        </p>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          Go Back
        </button>
      </div>
    )
  }

  const targetShopRouteId = shop.user_id || merchantId

  return (
    <div className="min-h-screen bg-[#f4f4f4] pb-20 max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Dark Storefront Header */}
      <div className="bg-gradient-to-b from-[#171717] via-[#1f1f1f] to-[#2b2b2b] text-white pt-3 px-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-1 text-white/90 hover:text-white cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft size={22} />
          </button>
          <div className="flex-1 relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Please enter your search"
              className="w-full bg-white/25 text-white placeholder-gray-200 text-xs rounded-full pl-9 pr-4 py-2 focus:outline-none focus:bg-white/30"
            />
          </div>
        </div>

        {/* Shop Logo, Shop Name & Auto Pageviews */}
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
            onClick={handleToggleFocus}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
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
            className={`pb-2.5 relative transition cursor-pointer ${
              activeTab === 'home' ? 'text-white' : 'text-gray-400'
            }`}
          >
            {t('home')}
            {activeTab === 'home' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-white rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('intro')}
            className={`pb-2.5 relative transition cursor-pointer ${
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
                <Link
                  key={item.id}
                  href={`/shop/${targetShopRouteId}/product/${item.id}`}
                  prefetch={true}
                  className="bg-white rounded-lg overflow-hidden shadow-sm border border-gray-100 active:scale-[0.99] transition flex flex-col"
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
                    <div className="flex items-center justify-between gap-1 mt-2">
                      <span className="text-xs font-bold text-[#e11d48]">
                        $ {Number(item.price || 0).toFixed(2)}
                      </span>
                      <span className="text-[10px] text-gray-400 truncate">
                        Buyers: {item.buyersCount}
                      </span>
                    </div>
                  </div>
                </Link>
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
              <span className="text-gray-800">
                {shop.merchant_classification || 'General'}
              </span>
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

      {/* Store Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2 z-40 text-[10px] text-gray-500">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center cursor-pointer ${
            activeTab === 'home' ? 'text-[#389e0d] font-semibold' : ''
          }`}
        >
          <Home size={19} />
          <span className="mt-0.5">{t('home')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex flex-col items-center cursor-pointer"
        >
          <ShoppingBag size={19} />
          <span className="mt-0.5">commodity</span>
        </button>
        <Link href="/wholesale" className="flex flex-col items-center">
          <Grid size={19} />
          <span className="mt-0.5">{t('classification')}</span>
        </Link>
        <Link href="/support" className="flex flex-col items-center">
          <Headphones size={19} />
          <span className="mt-0.5">{t('customerService')}</span>
        </Link>
      </nav>
    </div>
  )
}