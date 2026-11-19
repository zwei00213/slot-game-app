'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

const PROMO_SLIDES = [
  {
    id: 1,
    badge: 'BLACK FRIDAY',
    badgeClass: 'bg-black text-white',
    title: 'Year End Promotion',
    subtitlePrefix: 'UP TO ',
    highlight: '30%',
    subtitleSuffix: ' OFF',
    cta: 'SHOP NOW',
    href: '/wholesale',
    containerClass: 'from-gray-200 via-slate-200 to-gray-300 text-gray-900',
    subTextClass: 'text-gray-700',
    highlightClass: 'text-red-600',
    ctaClass: 'bg-black text-white hover:bg-gray-800',
    dotActive: 'bg-gray-900 w-4',
    dotInactive: 'bg-gray-500/50 w-1.5',
  },
  {
    id: 2,
    badge: 'AMAZON OFFICIAL',
    badgeClass: 'bg-[#FF9900] text-[#111827]',
    title: 'Amazon Global Wholesale',
    subtitlePrefix: 'Verified Suppliers • ',
    highlight: 'FACTORY DIRECT',
    subtitleSuffix: '',
    cta: 'EXPLORE',
    href: '/wholesale',
    containerClass: 'from-[#131921] via-[#1f2937] to-[#232f3e] text-white',
    subTextClass: 'text-gray-300',
    highlightClass: 'text-[#FF9900]',
    ctaClass: 'bg-[#FF9900] text-[#111827] hover:bg-[#f08804]',
    dotActive: 'bg-[#FF9900] w-4',
    dotInactive: 'bg-white/40 w-1.5',
  },
  {
    id: 3,
    badge: 'TODAY’S DEALS',
    badgeClass: 'bg-amber-400 text-gray-950',
    title: 'Amazon Lightning Deals',
    subtitlePrefix: 'Save up to ',
    highlight: '45%',
    subtitleSuffix: ' on Bulk Orders',
    cta: 'VIEW DEALS',
    href: '/wholesale',
    containerClass: 'from-[#0f172a] via-[#1e3a8a] to-[#0f172a] text-white',
    subTextClass: 'text-blue-100',
    highlightClass: 'text-amber-300',
    ctaClass: 'bg-white text-slate-900 hover:bg-gray-100',
    dotActive: 'bg-amber-300 w-4',
    dotInactive: 'bg-white/40 w-1.5',
  },
  {
    id: 4,
    badge: 'AMAZON PRIME',
    badgeClass: 'bg-sky-400 text-slate-950',
    title: 'Fast & Priority Shipping',
    subtitlePrefix: 'On-time Dispatch • ',
    highlight: 'TRACKED DELIVERY',
    subtitleSuffix: '',
    cta: 'MY ORDERS',
    href: '/orders',
    containerClass: 'from-[#064e3b] via-[#047857] to-[#065f46] text-white',
    subTextClass: 'text-emerald-100',
    highlightClass: 'text-amber-300',
    ctaClass: 'bg-white text-emerald-950 hover:bg-emerald-50',
    dotActive: 'bg-white w-4',
    dotInactive: 'bg-white/40 w-1.5',
  },
  {
    id: 5,
    badge: 'SELLER PRIVILEGE',
    badgeClass: 'bg-rose-500 text-white',
    title: 'Amazon Store Support',
    subtitlePrefix: '24/7 Official Help & ',
    highlight: 'SHOP PROTECTION',
    subtitleSuffix: '',
    cta: 'SUPPORT',
    href: '/support',
    containerClass: 'from-[#27272a] via-[#3f3f46] to-[#18181b] text-white',
    subTextClass: 'text-zinc-300',
    highlightClass: 'text-amber-400',
    ctaClass: 'bg-[#FF9900] text-gray-950 hover:bg-amber-400',
    dotActive: 'bg-[#FF9900] w-4',
    dotInactive: 'bg-white/40 w-1.5',
  },
]

export default function PromoBannerSlider() {
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PROMO_SLIDES.length)
    }, 3500)

    return () => clearInterval(timer)
  }, [])

  const current = PROMO_SLIDES[activeIndex]

  return (
    <div className="p-3">
      <div
        className={`bg-gradient-to-r ${current.containerClass} rounded-xl p-4 flex flex-col justify-between shadow transition-all duration-500 min-h-[104px]`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="z-10">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded inline-block ${current.badgeClass}`}
            >
              {current.badge}
            </span>
            <h2 className="text-base font-black mt-1 uppercase tracking-wide">
              {current.title}
            </h2>
            <p className={`text-xs mt-0.5 ${current.subTextClass}`}>
              {current.subtitlePrefix}
              <strong className={`text-sm font-extrabold ${current.highlightClass}`}>
                {current.highlight}
              </strong>
              {current.subtitleSuffix}
            </p>
          </div>

          <Link
            href={current.href}
            className={`text-xs font-bold px-3.5 py-2 rounded-full transition whitespace-nowrap shrink-0 ${current.ctaClass}`}
          >
            {current.cta}
          </Link>
        </div>

        <div className="flex items-center justify-center gap-1.5 mt-3">
          {PROMO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex ? current.dotActive : current.dotInactive
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}