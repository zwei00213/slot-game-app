import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ChevronLeft, Store, MessageCircle } from 'lucide-react'

// Leggings အတွက် သီးသန့် ဓာတ်ပုံ ၄ ပုံ (Gallery)
const LEGGINS_GALLERY = [
  'https://images.unsplash.com/photo-1506630448388-4e683c67ddb0',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f',
  'https://images.unsplash.com/photo-1539109136881-3be0616acf4b',
  'https://images.unsplash.com/photo-1550639525-c97d455acf70',
]

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const { id } = params

  // Supabase မှ သက်ဆိုင်ရာ Product အချက်အလက်ကို ID ဖြင့် ရှာဖွေခြင်း (မတွေ့ပါက ပထမဆုံး Product ကို ယူမည်)
  let { data: product, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single()

  // အကယ်၍ ID ဖြင့် တိုက်ရိုက်မတွေ့ပါက (URL ပုံစံပြဿနာရှိလျှင်) products အားလုံးထဲမှ ပထမဆုံးတစ်ခုကို ယူဆောင်ပြသမည်
  if (error || !product) {
    const { data: allProducts } = await supabase
      .from('products')
      .select('*')
      .limit(1)
    
    if (allProducts && allProducts.length > 0) {
      product = allProducts[0]
    }
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
        <h2 className="text-lg font-bold text-gray-800 mb-2">Product not found</h2>
        <Link href="/" className="text-xs bg-green-600 text-white px-4 py-2 rounded-full">
          Back to Home
        </Link>
      </div>
    )
  }

  // Product နာမည် သို့မဟုတ် ဖော်ပြချက်တွင် Leggings ပါမှသာ Leggings Gallery ကိုသုံးမည်
  const isLeggings = 
    product.name?.toLowerCase().includes('legging') || 
    product.description?.toLowerCase().includes('legging')

  const images = isLeggings 
    ? LEGGINS_GALLERY 
    : [product.image_url || product.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30']

  return (
    <div className="min-h-screen bg-gray-100 pb-24 max-w-md mx-auto relative shadow-xl font-sans">
      {/* နှာခေါင်းစီး Header & Back Button */}
      <div className="absolute top-3 left-3 z-20">
        <Link href="/" className="w-8 h-8 bg-white/80 backdrop-blur rounded-full flex items-center justify-center shadow text-gray-700">
          <ChevronLeft size={20} />
        </Link>
      </div>

      {/* ပုံပြသမှု Gallery */}
      <div className="bg-white">
        <div className="w-full h-80 bg-gray-200 relative">
          <img
            src={images[0]}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
        {images.length > 1 && (
          <div className="grid grid-cols-4 gap-1 p-2 bg-white">
            {images.map((img: string, idx: number) => (
              <div key={idx} className="h-16 bg-gray-100 rounded overflow-hidden border border-gray-200">
                <img src={img} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ကုန်ပစ္စည်းအသေးစိတ် အချက်အလက်များ */}
      <div className="p-3 bg-white mt-2 space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-black text-red-600">${product.price}</span>
          <span className="text-[10px] text-gray-400">Stock: {product.stock || 'In Stock'}</span>
        </div>
        <h1 className="text-sm font-bold text-gray-900 leading-snug">{product.name}</h1>
        <p className="text-xs text-gray-600">{product.description || 'High quality product available for wholesale and retail.'}</p>
      </div>

      {/* အောက်ဆုံး Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 p-2.5 flex items-center justify-between z-50">
        <div className="flex space-x-4 text-gray-500 text-[10px] px-2">
          <div className="flex flex-col items-center cursor-pointer">
            <Store size={18} />
            <span>Store</span>
          </div>
          <div className="flex flex-col items-center cursor-pointer">
            <MessageCircle size={18} />
            <span>Chat</span>
          </div>
        </div>
        <div className="flex space-x-2">
          <button className="bg-amber-500 text-white text-xs font-bold px-4 py-2 rounded-full shadow hover:bg-amber-600 transition">
            Add to Cart
          </button>
          <button className="bg-red-600 text-white text-xs font-bold px-5 py-2 rounded-full shadow hover:bg-red-700 transition">
            Buy Now
          </button>
        </div>
      </div>
    </div>
  )
}