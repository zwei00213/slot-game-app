import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { Search, Bell, Globe, ShoppingBag, Grid, Home, User, Award, Store, Headphones, Info } from 'lucide-react'

export default async function HomePage() {
  // Supabase မှ ပစ္စည်းများကို ဆွဲထုတ်ခြင်း
  const { data: products, error } = await supabase
    .from('products')
    .select('*')

  if (error) {
    console.error('Error fetching products:', error)
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 max-w-md mx-auto relative shadow-xl font-sans">
      {/* ၁။ အပေါ်ဆုံး Header ပပိုင်း (အစိမ်းရောင်နောက်ခံ၊ ရှာဖွေရန်ကွက်စတုရੰဒ်၊ မက်ဆေ့ချ်/ဘာသာစကား) */}
      <header className="bg-green-600 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="relative flex-1 mr-3">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Enter search content"
            className="w-full pl-9 pr-4 py-1.5 bg-white rounded-full text-xs focus:outline-none placeholder-gray-400 text-gray-800"
          />
        </div>
        <div className="flex items-center space-x-3 text-white">
          <div className="flex flex-col items-center cursor-pointer">
            <Bell size={18} />
            <span className="text-[9px]">Message</span>
          </div>
          <div className="flex items-center space-x-1 cursor-pointer bg-green-700 px-1.5 py-0.5 rounded">
            <Globe size={14} />
            <span className="text-xs font-medium">English</span>
          </div>
        </div>
      </header>

      {/* ၂။ Promo Banner */}
      <div className="p-3">
        <div className="bg-gradient-to-r from-gray-200 via-slate-200 to-gray-300 rounded-xl p-4 flex items-center justify-between shadow">
          <div className="z-10">
            <span className="text-[10px] font-bold bg-black text-white px-2 py-0.5 rounded">BLACK FRIDAY</span>
            <h2 className="text-base font-black text-gray-900 mt-1 uppercase tracking-wide">Year End Promotion</h2>
            <p className="text-xs text-gray-700 mt-0.5">UP TO <strong className="text-red-600 text-sm">30%</strong> OFF</p>
          </div>
          <div className="bg-black text-white text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer hover:bg-gray-800 transition">
            SHOP NOW
          </div>
        </div>
      </div>

      {/* ၃။ ၄ ခုတွဲ ခလုတ်များ (Management, Shop, Service, About us) */}
      <div className="px-3 mb-4">
        <div className="bg-white rounded-xl p-3 shadow-sm grid grid-cols-4 gap-2 text-center">
          <Link href="/orders" className="flex flex-col items-center cursor-pointer">
            <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-1">
              <Award size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">Management</span>
          </Link>

          <Link href="/store-details" className="flex flex-col items-center cursor-pointer">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#389e0d] flex items-center justify-center mb-1">
              <Store size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">Shop</span>
          </Link>

          <Link href="/support" className="flex flex-col items-center cursor-pointer">
            <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-1">
              <Headphones size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">Service</span>
          </Link>

          <div className="flex flex-col items-center cursor-pointer">
            <div className="w-11 h-11 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-1">
              <Info size={20} />
            </div>
            <span className="text-[11px] text-gray-700 font-medium">About us</span>
          </div>
        </div>
      </div>

      {/* ၄။ ကုန်ပစ္စည်းများစာရင်း (Products Grid) - Product Detail သို့ Link ချိတ်ပြီး */}
      <div className="px-3">
        <h3 className="text-xs font-bold text-gray-800 mb-2.5 uppercase tracking-wide">Featured Products</h3>
        <div className="grid grid-cols-2 gap-3">
          {products?.map((item: any) => (
            <Link
              key={item.id}
              href={`/products/${item.id}`}
              className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 flex flex-col hover:shadow-md transition cursor-pointer"
            >
              <div className="h-36 bg-gray-200 relative">
                <img
                  src={item.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30'}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between">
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
      </div>

      {/* ၅။ အောက်ဆုံး Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 flex justify-around py-2.5 z-50 text-[10px] text-gray-500">
        <Link href="/" className="flex flex-col items-center text-[#389e0d]">
          <Home size={20} />
          <span className="mt-0.5">Home</span>
        </Link>
        <Link href="/wholesale" className="flex flex-col items-center hover:text-emerald-600">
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