'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Store, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface ApprovedShop {
  id: string
  user_id: string
  business_name: string
  shop_logo_url?: string
  pageviews?: number
}

export default function HomeSearchBar() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [shops, setShops] = useState<ApprovedShop[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadApprovedShops() {
      const { data, error } = await supabase
        .from('merchant_applications')
        .select('id, user_id, business_name, shop_logo_url, pageviews')
        .eq('status', 'approved')

      if (!error && data && isMounted) {
        setShops(data)
      }
    }

    loadApprovedShops()

    return () => {
      isMounted = false
    }
  }, [])

  const matchedShops = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []

    return shops.filter((shop) => {
      const nameMatch = (shop.business_name || '').toLowerCase().includes(q)
      const fullIdMatch = (shop.user_id || '').toLowerCase().includes(q)
      const shortIdMatch = (shop.user_id || '').slice(0, 8).toLowerCase().includes(q)
      const appIdMatch = (shop.id || '').toLowerCase().includes(q)
      return nameMatch || fullIdMatch || shortIdMatch || appIdMatch
    })
  }, [query, shops])

  const handleSelectShop = (shop: ApprovedShop) => {
    setOpen(false)
    setQuery('')
    router.push(`/shop/${shop.user_id}`)
  }

  return (
    <div className="relative flex-1 mr-3">
      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
        <Search size={16} />
      </span>

      <input
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        placeholder="Enter shop ID or shop name..."
        className="w-full pl-9 pr-8 py-1.5 bg-white rounded-full text-xs focus:outline-none placeholder-gray-400 text-gray-800"
      />

      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery('')
            setOpen(false)
          }}
          aria-label="Clear search"
          className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600"
        >
          <X size={14} />
        </button>
      )}

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50 max-h-72 overflow-y-auto">
          {matchedShops.length === 0 ? (
            <div className="px-4 py-3 text-xs text-gray-500">
              No approved shop found for “{query.trim()}”.
            </div>
          ) : (
            matchedShops.map((shop) => {
              const shortId = (shop.user_id || '').slice(0, 8).toUpperCase()
              return (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => handleSelectShop(shop)}
                  className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-emerald-50 transition border-b border-gray-50 last:border-b-0"
                >
                  <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center border border-gray-200">
                    {shop.shop_logo_url ? (
                      <img
                        src={shop.shop_logo_url}
                        alt={shop.business_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store size={18} className="text-emerald-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-gray-900 truncate">
                      {shop.business_name}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                      <span>ID: {shortId}</span>
                      <span>•</span>
                      <span>pageviews {Number(shop.pageviews ?? 0)}</span>
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}