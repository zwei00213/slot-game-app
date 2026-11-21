'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  Check,
  Plus,
  Home,
  Grid,
  ShoppingBag,
  User,
  Lock,
  FileCheck2,
  Clock,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import Link from 'next/link'

interface Product {
  id: string
  name: string
  cost: number
  price: number
  image_url?: string
  category?: string
  product_no?: string
}

const DEFAULT_CATEGORIES = [
  'digital',
  'accessories',
  "Women's",
  'shoes',
  'Baby & Kids',
]

export default function WholesalePage() {
  const router = useRouter()
  const { t } = useLanguage()
  const [products, setProducts] = useState<Product[]>([])
  const [listedProductIds, setListedProductIds] = useState<Set<string>>(
    new Set()
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [userId, setUserId] = useState<string | null>(null)
  const [isApprovedMerchant, setIsApprovedMerchant] = useState(false)
  const [merchantStatus, setMerchantStatus] = useState<string | null>(null)
  const [checkingAccess, setCheckingAccess] = useState(true)

  useEffect(() => {
    let isMounted = true
    let channel: ReturnType<typeof supabase.channel> | null = null

    async function initData() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.user) {
        if (isMounted) router.replace('/login')
        return
      }

      const uid = session.user.id
      if (isMounted) setUserId(uid)

      const [appRes, prodRes, listedRes] = await Promise.all([
        supabase
          .from('merchant_applications')
          .select('status')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from('products').select('*'),
        supabase
          .from('user_products')
          .select('product_id')
          .eq('user_id', uid),
      ])

      if (!isMounted) return

      const st = appRes.data?.status || null
      setMerchantStatus(st)
      setIsApprovedMerchant(st === 'approved')

      if (prodRes.data) setProducts(prodRes.data)
      if (listedRes.data) {
        setListedProductIds(
          new Set(listedRes.data.map((item) => item.product_id))
        )
      }

      setCheckingAccess(false)

      channel = supabase
        .channel(`wholesale-merchant-watch-${uid}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'merchant_applications',
            filter: `user_id=eq.${uid}`,
          },
          (payload: any) => {
            const nextStatus = payload?.new?.status || null
            if (isMounted) {
              setMerchantStatus(nextStatus)
              setIsApprovedMerchant(nextStatus === 'approved')
            }
          }
        )
        .subscribe()
    }

    initData()

    return () => {
      isMounted = false
      if (channel) {
        supabase.removeChannel(channel)
      }
    }
  }, [router])

  // Default categories + Database ထဲမှာ ရှိသမျှ category အသစ်အားလုံးကို ပေါင်းစည်းပြသရန်
  const dynamicCategories = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = ['All']

    DEFAULT_CATEGORIES.forEach((cat) => {
      const clean = cat.trim()
      const key = clean.toLowerCase()
      if (clean && !seen.has(key)) {
        seen.add(key)
        list.push(clean)
      }
    })

    products.forEach((p) => {
      const clean = String(p.category ?? '').trim()
      const key = clean.toLowerCase()
      if (clean && key !== 'all' && !seen.has(key)) {
        seen.add(key)
        list.push(clean)
      }
    })

    return list
  }, [products])

  const handleListToStore = useCallback(
    async (productId: string) => {
      if (!userId || !isApprovedMerchant || listedProductIds.has(productId))
        return

      setListedProductIds((prev) => {
        const next = new Set(prev)
        next.add(productId)
        return next
      })

      const { error } = await supabase
        .from('user_products')
        .insert({ user_id: userId, product_id: productId })

      if (error) {
        setListedProductIds((prev) => {
          const rollback = new Set(prev)
          rollback.delete(productId)
          return rollback
        })
      }
    },
    [userId, isApprovedMerchant, listedProductIds]
  )

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const cat = selectedCategory.trim().toLowerCase()
    return products.filter((p) => {
      const matchesSearch = !q || (p.name || '').toLowerCase().includes(q)
      const itemCat = String(p.category ?? '').trim().toLowerCase()
      const matchesCategory = cat === 'all' || itemCat === cat
      return matchesSearch && matchesCategory
    })
  }, [products, searchQuery, selectedCategory])

  return (
    <div className="min-h-screen bg-gray-100 pb-24 max-w-md mx-auto font-sans shadow-xl flex flex-col">
      <div className="bg-white px-4 py-3 sticky top-0 z-20 border-b border-gray-200">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder={t('searchWholesale')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={!isApprovedMerchant}
            className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-full text-xs focus:outline-none focus:ring-1 focus:ring-[#ff6600] text-gray-800 disabled:opacity-60"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
          {dynamicCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              disabled={!isApprovedMerchant}
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#ff6600] text-white font-medium'
                  : 'bg-gray-100 text-gray-600 active:bg-gray-200'
              } disabled:opacity-60`}
            >
              {cat === 'All' ? t('allCategories') : cat}
            </button>
          ))}
        </div>
      </div>

      {checkingAccess ? (
        <div className="p-3 space-y-3 flex-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl p-3 flex gap-3 items-center animate-pulse"
            >
              <div className="w-24 h-24 bg-gray-200 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-1/3" />
                <div className="h-6 bg-gray-200 rounded-full w-24 mt-3 ml-auto" />
              </div>
            </div>
          ))}
        </div>
      ) : !isApprovedMerchant ? (
        <div className="p-5 flex-1 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 text-center space-y-4 w-full">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              {merchantStatus === 'pending' ? (
                <Clock size={26} />
              ) : (
                <Lock size={26} />
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-gray-900">
                {merchantStatus === 'pending'
                  ? t('pending')
                  : t('wholesaleCenter')}
              </h2>
              <p className="text-xs text-gray-600 leading-relaxed">
                {merchantStatus === 'pending'
                  ? 'Your merchant application is currently pending Admin approval. You can access Wholesale once approved.'
                  : 'To access Wholesale, please submit an application via Apply with a valid invitation code and wait for Admin approval.'}
              </p>
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <Link
                href="/apply-merchant"
                className="w-full bg-[#ff6600] hover:bg-[#e65c00] text-white text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                <FileCheck2 size={16} />
                <span>{t('apply')}</span>
              </Link>
              <Link
                href="/mine"
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2.5 rounded-xl transition"
              >
                {t('mine')}
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 space-y-3 flex-1">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-400">
              {t('noOrdersYet')}
            </div>
          ) : (
            filteredProducts.map((item) => {
              const isListed = listedProductIds.has(item.id)
              const cost =
                item.cost ||
                (item.price ? Number((item.price * 0.75).toFixed(2)) : 20)
              const sell = item.price || 35
              const profit = Number((sell - cost).toFixed(2))

              return (
                <div
                  key={item.id}
                  style={{
                    contentVisibility: 'auto',
                    containIntrinsicSize: '120px',
                  }}
                  className="bg-white rounded-2xl p-3 border border-gray-100 flex gap-3 items-center"
                >
                  <Link
                    href={`/products/${item.id}`}
                    prefetch={true}
                    className="w-24 h-24 bg-gray-100 rounded-xl overflow-hidden shrink-0 block"
                  >
                    <img
                      src={
                        item.image_url ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
                      }
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <Link href={`/products/${item.id}`} prefetch={true}>
                        <h4 className="text-xs font-bold text-gray-800 line-clamp-2">
                          {item.name}
                        </h4>
                      </Link>
                      <span className="text-[10px] text-gray-400">
                        #{item.product_no || String(item.id).slice(0, 4)}
                      </span>
                      <div className="text-[11px] text-gray-600 mt-1 flex gap-3">
                        <span>
                          {t('wholesalePrice')}:{' '}
                          <strong className="text-gray-900">${cost}</strong>
                        </span>
                        <span>
                          {t('retailPrice')}:{' '}
                          <strong className="text-[#e65c00]">${sell}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md font-medium border border-amber-100">
                        {t('profitMargin')}: +${profit}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleListToStore(item.id)}
                        disabled={isListed}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition-transform active:scale-95 ${
                          isListed
                            ? 'bg-red-600 text-white cursor-not-allowed'
                            : 'bg-[#ff6600] text-white cursor-pointer'
                        }`}
                      >
                        {isListed ? (
                          <>
                            <Check size={13} /> {t('addedToShop')}
                          </>
                        ) : (
                          <>
                            <Plus size={13} /> {t('addToShop')}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2.5 z-50 text-[10px] text-gray-500">
        <Link href="/" prefetch={true} className="flex flex-col items-center">
          <Home size={20} />
          <span className="mt-0.5">{t('home')}</span>
        </Link>
        <Link
          href="/wholesale"
          prefetch={true}
          className="flex flex-col items-center text-[#ff6600]"
        >
          <Grid size={20} />
          <span className="mt-0.5">{t('classification')}</span>
        </Link>
        <Link
          href="/cart"
          prefetch={true}
          className="flex flex-col items-center"
        >
          <ShoppingBag size={20} />
          <span className="mt-0.5">{t('cart')}</span>
        </Link>
        <Link
          href="/mine"
          prefetch={true}
          className="flex flex-col items-center"
        >
          <User size={20} />
          <span className="mt-0.5">{t('mine')}</span>
        </Link>
      </nav>
    </div>
  )
}