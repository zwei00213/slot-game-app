'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Search, Check, Plus, Home, Grid, ShoppingBag, User } from 'lucide-react'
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

  const categories = ['All', 'digital', 'accessories', "Women's", 'shoes', 'Baby & Kids']

  useEffect(() => {
    async function initData() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        router.push('/login')
        return
      }

      const uid = session.user.id
      setUserId(uid)

      // Fetch products
      const { data: prodData } = await supabase.from('products').select('*')
      if (prodData) setProducts(prodData)

      // Fetch user's already listed products
      const { data: listedData } = await supabase
        .from('user_products')
        .select('product_id')
        .eq('user_id', uid)

      if (listedData) {
        setListedProductIds(new Set(listedData.map((item) => item.product_id)))
      }
    }

    initData()
  }, [router])

  const handleListToStore = async (productId: string) => {
    if (!userId || listedProductIds.has(productId)) return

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
            className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-full text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-gray-800"
          />
        </div>

        {/* Categories Horizontal Scroll */}
        <div className="flex gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs px-3.5 py-1.5 rounded-full whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-[#389e0d] text-white font-medium shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products List */}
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
                {/* ပုံကိုနှိပ်ပါက Product Detail သို့သွားရန် Link ထည့်သွင်းထားသည် */}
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
                    {/* ထုတ်ကုန်နာမည်ကို နှိပ်ပါက Product Detail သို့သွားရန် Link ထည့်သွင်းထားသည် */}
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