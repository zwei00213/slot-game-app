'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Check, Plus, Home, Grid, ShoppingBag, User, Lock, FileCheck2, Clock, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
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

export default function WholesalePage() {
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [listedProductIds, setListedProductIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [userId, setUserId] = useState<string | null>(null)
  const [isApprovedMerchant, setIsApprovedMerchant] = useState(false)
  const [merchantStatus, setMerchantStatus] = useState<string | null>(null)
  const [checkingAccess, setCheckingAccess] = useState(true)

  const categories = ['All', 'digital', 'accessories', "Women's", 'shoes', 'Baby & Kids']

  useEffect(() => {
    let isMounted = true
    let channel: ReturnType<typeof supabase.channel> | null = null

    const fetchMerchantStatus = async (uid: string) => {
      const { data: appRow } = await supabase
        .from('merchant_applications')
        .select('status')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!isMounted) return
      const st = appRow?.status || null
      setMerchantStatus(st)
      setIsApprovedMerchant(st === 'approved')
    }

    async function initData() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        if (isMounted) router.push('/login')
        return
      }

      const uid = session.user.id
      if (isMounted) setUserId(uid)

      await fetchMerchantStatus(uid)

      const { data: prodData } = await supabase.from('products').select('*')
      if (prodData && isMounted) setProducts(prodData)

      const { data: listedData } = await supabase
        .from('user_products')
        .select('product_id')
        .eq('user_id', uid)

      if (listedData && isMounted) {
        setListedProductIds(new Set(listedData.map((item) => item.product_id)))
      }

      if (isMounted) setCheckingAccess(false)

      channel = supabase
        .channel(`wholesale-merchant-watch-${uid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'merchant_applications',
            filter: `user_id=eq.${uid}`,
          },
          async () => {
            await fetchMerchantStatus(uid)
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

  const handleListToStore = async (productId: string) => {
    if (!userId || !isApprovedMerchant || listedProductIds.has(productId)) return

    const { error } = await supabase
      .from('user_products')
      .insert({ user_id: userId, product_id: productId })

    if (!error) {
      setListedProductIds((prev) => new Set(prev).add(productId))
    }
  }

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory =
      selectedCategory === 'All' ||
      p.category?.toLowerCase() === selectedCategory.toLowerCase()
    return matchesSearch && matchesCategory
  })

  return (
    <div className="min-h-screen bg-gray-100 pb-24 max-w-md mx-auto font-sans shadow-xl flex flex-col">
      {/* Top Header with Search */}
      <div className="bg-white px-4 py-3 sticky top-0 z-20 border-b border-gray-200 shadow-sm">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search wholesale products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={!isApprovedMerchant}
            className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-full text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-gray-800 disabled:opacity-60"
          />
        </div>

        {/* Categories Horizontal Scroll */}
        <div className="flex gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              disabled={!isApprovedMerchant}
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs px-3.5 py-1.5 rounded-full whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-[#389e0d] text-white font-medium shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              } disabled:opacity-60`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      {checkingAccess ? (
        <div className="flex-1 flex items-center justify-center py-20 text-emerald-600 text-xs font-semibold gap-2">
          <Loader2 size={18} className="animate-spin" />
          <span>Checking merchant verification...</span>
        </div>
      ) : !isApprovedMerchant ? (
        <div className="p-5 flex-1 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 text-center space-y-4 w-full">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              {merchantStatus === 'pending' ? <Clock size={26} /> : <Lock size={26} />}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-gray-900">
                {merchantStatus === 'pending'
                  ? 'Pending Admin Approval'
                  : 'Wholesale Access Restricted'}
              </h2>
              <p className="text-xs text-gray-600 leading-relaxed">
                {merchantStatus === 'pending'
                  ? 'သင့်ကုန်သည်လျှောက်လွှာကို Admin က အတည်ပြုပေးရန် စောင့်ဆိုင်းနေပါသည်။ Admin Confirm လုပ်ပြီးမှသာ Wholesale ကို အသုံးပြုနိုင်ပါမည်။'
                  : 'Wholesale ကို အသုံးပြုရန် Apply မှတစ်ဆင့် Admin ကုတ်ဖြင့် လျှောက်လွှာတင်ပြီး Admin အတည်ပြုချက် ရယူရန် လိုအပ်ပါသည်။'}
              </p>
            </div>

            <div className="pt-1 flex flex-col gap-2">
              <Link
                href="/apply-merchant"
                className="w-full bg-[#389e0d] hover:bg-emerald-700 text-white text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                <FileCheck2 size={16} />
                <span>{merchantStatus === 'pending' ? 'View / Update Application' : 'Apply for Merchant'}</span>
              </Link>
              <Link
                href="/mine"
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2.5 rounded-xl transition"
              >
                Back to Mine
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 space-y-3 flex-1 overflow-y-auto">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-400">
              No wholesale products found.
            </div>
          ) : (
            filteredProducts.map((item) => {
              const isListed = listedProductIds.has(item.id)
              const cost = item.cost || (item.price ? Number((item.price * 0.75).toFixed(2)) : 20)
              const sell = item.price || 35
              const profit = Number((sell - cost).toFixed(2))

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 flex gap-3 items-center"
                >
                  <Link href={`/products/${item.id}`} className="w-24 h-24 bg-gray-100 rounded-xl overflow-hidden shrink-0 block hover:opacity-90 transition">
                    <img
                      src={
                        item.image_url ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
                      }
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <Link href={`/products/${item.id}`}>
                        <h4 className="text-xs font-bold text-gray-800 line-clamp-2 hover:text-emerald-600 transition">
                          {item.name}
                        </h4>
                      </Link>
                      <span className="text-[10px] text-gray-400">
                        #{item.product_no || item.id.slice(0, 4)}
                      </span>
                      <div className="text-[11px] text-gray-600 mt-1 flex gap-3">
                        <span>
                          Cost: <strong className="text-gray-900">${cost}</strong>
                        </span>
                        <span>
                          Sell: <strong className="text-emerald-700">${sell}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-md font-medium border border-amber-100">
                        Est. Profit: +${profit}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleListToStore(item.id)}
                        disabled={isListed}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition shadow-sm ${
                          isListed
                            ? 'bg-red-600 text-white cursor-not-allowed'
                            : 'bg-[#389e0d] hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {isListed ? (
                          <>
                            <Check size={13} /> Listed
                          </>
                        ) : (
                          <>
                            <Plus size={13} /> List to Store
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

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2.5 z-50 text-[10px] text-gray-500">
        <Link href="/" className="flex flex-col items-center hover:text-emerald-600">
          <Home size={20} />
          <span className="mt-0.5">Home</span>
        </Link>
        <Link href="/wholesale" className="flex flex-col items-center text-[#389e0d]">
          <Grid size={20} />
          <span className="mt-0.5">Classification</span>
        </Link>
        <Link href="/cart" className="flex flex-col items-center hover:text-emerald-600">
          <ShoppingBag size={20} />
          <span className="mt-0.5">Cart</span>
        </Link>
        <Link href="/mine" className="flex flex-col items-center hover:text-emerald-600">
          <User size={20} />
          <span className="mt-0.5">Mine</span>
        </Link>
      </nav>
    </div>
  )
}