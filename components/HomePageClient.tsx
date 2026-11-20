'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
  Bell,
  ShoppingBag,
  Grid,
  Home,
  User,
  Award,
  Store,
  Headphones,
  Info,
} from 'lucide-react'
import PromoBannerSlider from '@/components/PromoBannerSlider'
import HomeSearchBar from '@/components/HomeSearchBar'
import { LANGUAGE_OPTIONS, useLanguage } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'

interface ProductItem {
  id: string | number
  name?: string | null
  price?: number | string | null
  image_url?: string | null
  product_no?: string | number | null
}

function Amazon3DWatermark() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden flex items-center justify-end pr-3 opacity-20"
    >
      <div
        className="flex flex-col items-center justify-center"
        style={{
          transform: 'perspective(500px) rotateX(12deg) rotateY(-14deg) scale(1.08)',
          filter: 'drop-shadow(0 6px 10px rgba(0, 0, 0, 0.35))',
        }}
      >
        <span className="text-white font-black tracking-tight text-xl leading-none">
          amazon
        </span>
        <svg
          viewBox="0 0 120 34"
          className="w-20 h-6 -mt-0.5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 12C34 27 72 28 99 14"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M91 10L102 13L98 23"
            stroke="#ffffff"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

export default function HomePageClient({
  products,
}: {
  products: ProductItem[]
}) {
  const { langCode, currentLang, setLangCode, t } = useLanguage()
  const [langOpen, setLangOpen] = useState(false)
  const [shopHref, setShopHref] = useState<string>('/shop/default')
  const langRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null
      if (langRef.current && target && !langRef.current.contains(target)) {
        setLangOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('touchstart', handleOutsideClick)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('touchstart', handleOutsideClick)
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    async function resolveShopRoute() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        const uid = session?.user?.id

        if (uid) {
          const { data: userApp } = await supabase
            .from('merchant_applications')
            .select('user_id, id')
            .eq('status', 'approved')
            .eq('user_id', uid)
            .limit(1)
            .maybeSingle()

          if (isMounted && userApp) {
            setShopHref(`/shop/${userApp.user_id || userApp.id}`)
            return
          }
        }

        const { data: anyApproved } = await supabase
          .from('merchant_applications')
          .select('user_id, id')
          .eq('status', 'approved')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (isMounted && anyApproved) {
          setShopHref(`/shop/${anyApproved.user_id || anyApproved.id}`)
          return
        }

        if (isMounted && uid) {
          setShopHref(`/shop/${uid}`)
        }
      } catch {
        // keep default fallback
      }
    }

    resolveShopRoute()

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-gray-100 pb-20 max-w-md mx-auto relative shadow-xl font-sans">
      {/* ၁။ အပေါ်ဆုံး Header ပိုင်း (Amazon Orange + 3D Logo Background) */}
      <header className="relative bg-gradient-to-r from-[#ff6600] via-[#ff7700] to-[#ff9900] px-4 py-3 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <Amazon3DWatermark />
        <div className="relative z-10 flex-1 pr-2">
          <HomeSearchBar />
        </div>
        <div className="relative z-20 flex items-center space-x-3 text-white shrink-0">
          <Link
            href="/messages"
            prefetch={true}
            className="flex flex-col items-center cursor-pointer"
          >
            <Bell size={18} />
            <span className="text-[9px] font-medium">{t('message')}</span>
          </Link>

          {/* အလံပုံနှင့် ဘာသာစကား Dropdown */}
          <div ref={langRef} className="relative z-50">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setLangOpen((prev) => !prev)
              }}
              className="flex items-center space-x-1.5 cursor-pointer bg-black/20 hover:bg-black/30 px-2 py-1 rounded transition border border-white/25"
            >
              {currentLang.flag}
              <span className="text-xs font-medium whitespace-nowrap">
                {currentLang.label}
              </span>
            </button>

            {langOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-full mt-1.5 w-44 max-h-80 overflow-y-auto bg-white text-gray-800 rounded-md shadow-2xl border border-gray-200 z-[9999] py-1"
              >
                {LANGUAGE_OPTIONS.map((item) => {
                  const isSelected = item.code === langCode
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLangCode(item.code)
                        setLangOpen(false)
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center gap-2.5 hover:bg-orange-50 transition cursor-pointer ${
                        isSelected
                          ? 'bg-orange-50 text-[#e65c00] font-bold'
                          : 'text-gray-700'
                      }`}
                    >
                      {item.flag}
                      <span className="truncate">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ၂။ Promo Banner (၅ မျိုး အလိုအလျောက် လည်ပတ်နေမည့် Slider) */}
      <PromoBannerSlider />

      {/* ၃။ ၄ ခုတွဲ ခလုတ်များ */}
      <div className="px-3 mb-4">
        <div className="bg-white rounded-xl p-3 shadow-sm grid grid-cols-4 gap-2 text-center">
          <Link
            href="/orders"
            prefetch={true}
            className="flex flex-col items-center cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-1">
              <Award size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">
              {t('management')}
            </span>
          </Link>

          <Link
            href={shopHref}
            prefetch={true}
            className="flex flex-col items-center cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-orange-50 text-[#ff6600] flex items-center justify-center mb-1">
              <Store size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">
              {t('shop')}
            </span>
          </Link>

          <Link
            href="/support"
            prefetch={true}
            className="flex flex-col items-center cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-1">
              <Headphones size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">
              {t('service')}
            </span>
          </Link>

          <div className="flex flex-col items-center cursor-pointer">
            <div className="w-11 h-11 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-1">
              <Info size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">
              {t('aboutUs')}
            </span>
          </div>
        </div>
      </div>

      {/* ၄။ ကုန်ပစ္စည်းများစာရင်း */}
      <div className="px-3">
        <h3 className="text-xs font-bold text-gray-800 mb-2.5 uppercase tracking-wide">
          {t('featuredProducts')}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {products?.map((item) => (
            <Link
              key={item.id}
              href={`/products/${item.id}`}
              prefetch={true}
              className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 flex flex-col hover:shadow-md transition cursor-pointer"
            >
              <div className="h-36 bg-gray-200 relative">
                <img
                  src={
                    item.image_url ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
                  }
                  alt={item.name || 'Product'}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-medium text-gray-800 line-clamp-2">
                    {item.name}
                  </h4>
                  <span className="text-[10px] text-gray-400">
                    #{item.product_no || String(item.id).slice(0, 4)}
                  </span>
                </div>
                <div className="mt-2 font-bold text-[#e65c00] text-sm">
                  ${item.price}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ၅။ အောက်ဆုံး Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2.5 z-50 text-[10px] text-gray-500">
        <Link
          href="/"
          prefetch={true}
          className="flex flex-col items-center text-[#ff6600] font-semibold"
        >
          <Home size={20} />
          <span className="mt-0.5">{t('home')}</span>
        </Link>
        <Link
          href="/wholesale"
          prefetch={true}
          className="flex flex-col items-center hover:text-[#ff6600]"
        >
          <Grid size={20} />
          <span className="mt-0.5">{t('classification')}</span>
        </Link>
        <Link
          href="/cart"
          prefetch={true}
          className="flex flex-col items-center hover:text-[#ff6600]"
        >
          <ShoppingBag size={20} />
          <span className="mt-0.5">{t('cart')}</span>
        </Link>
        <Link
          href="/mine"
          prefetch={true}
          className="flex flex-col items-center hover:text-[#ff6600]"
        >
          <User size={20} />
          <span className="mt-0.5">{t('mine')}</span>
        </Link>
      </nav>
    </div>
  )
}