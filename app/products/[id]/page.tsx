'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ChevronLeft, Store, MessageCircle } from 'lucide-react'

// ထုတ်ကုန်အမျိုးအစားအလိုက် သီးသန့် ရှုထောင့်ပုံ ၄ ပုံစီ (Gallery)
const PRODUCT_GALLERIES: { [key: string]: string[] } = {
  leggings: [
    'https://images.unsplash.com/photo-1506630448388-4e683c67ddb0',
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f',
    'https://images.unsplash.com/photo-1539109136881-3be0616acf4b',
    'https://images.unsplash.com/photo-1550639525-c97d455acf70',
  ],
  shoes: [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff',
    'https://images.unsplash.com/photo-1608256246200-53e635b5b65f',
    'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a',
    'https://images.unsplash.com/photo-1560769629-975ec94e6a86',
  ],
  watch: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d',
    'https://images.unsplash.com/photo-1533139502658-0198f920d8e8',
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1',
  ],
  bag: [
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62',
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa',
    'https://images.unsplash.com/photo-1590874103328-eac38a683ce7',
    'https://images.unsplash.com/photo-1584917865442-de89df76afd3',
  ],
  default: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff',
    'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f',
  ]
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const { id } = params
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState<string>('')

  useEffect(() => {
    async function fetchProduct() {
      let { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !data) {
        const { data: allProducts } = await supabase
          .from('products')
          .select('*')
          .limit(1)
        if (allProducts && allProducts.length > 0) {
          data = allProducts[0]
        }
      }

      if (data) {
        setProduct(data)
        const name = data.name?.toLowerCase() || ''
        let images = PRODUCT_GALLERIES.default
        
        if (name.includes('legging') || name.includes('pant') || name.includes('trousers')) {
          images = PRODUCT_GALLERIES.leggings
        } else if (name.includes('shoe') || name.includes('sneaker') || name.includes('boot') || name.includes('footwear')) {
          images = PRODUCT_GALLERIES.shoes
        } else if (name.includes('watch') || name.includes('clock')) {
          images = PRODUCT_GALLERIES.watch
        } else if (name.includes('bag') || name.includes('backpack') || name.includes('purse')) {
          images = PRODUCT_GALLERIES.bag
        } else if (data.image_url) {
          images = [data.image_url, ...PRODUCT_GALLERIES.default.slice(1)]
        }
        setSelectedImage(images[0])
      }
      setLoading(false)
    }
    fetchProduct()
  }, [id])

  if (loading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-xs text-gray-500 font-sans">Loading...</div>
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

  const name = product.name?.toLowerCase() || ''
  let images = PRODUCT_GALLERIES.default
  if (name.includes('legging') || name.includes('pant') || name.includes('trousers')) {
    images = PRODUCT_GALLERIES.leggings
  } else if (name.includes('shoe') || name.includes('sneaker') || name.includes('boot') || name.includes('footwear')) {
    images = PRODUCT_GALLERIES.shoes
  } else if (name.includes('watch') || name.includes('clock')) {
    images = PRODUCT_GALLERIES.watch
  } else if (name.includes('bag') || name.includes('backpack') || name.includes('purse')) {
    images = PRODUCT_GALLERIES.bag
  } else if (product.image_url) {
    images = [product.image_url, ...PRODUCT_GALLERIES.default.slice(1)]
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-24 max-w-md mx-auto relative shadow-xl font-sans">
      {/* နှာခေါင်းစီး Header & Back Button */}
      <div className="absolute top-3 left-3 z-20">
        <Link href="/" className="w-8 h-8 bg-white/80 backdrop-blur rounded-full flex items-center justify-center shadow text-gray-700">
          <ChevronLeft size={20} />
        </Link>
      </div>

      {/* အဓိက ပုံပြသမှု Gallery */}
      <div className="bg-white">
        <div className="w-full h-80 bg-gray-200 relative">
          <img
            src={selectedImage}
            alt={product.name}
            className="w-full h-full object-cover transition-all duration-300"
          />
        </div>
        <div className="grid grid-cols-4 gap-1 p-2 bg-white">
          {images.map((img: string, idx: number) => (
            <div 
              key={idx} 
              onClick={() => setSelectedImage(img)}
              className={`h-16 bg-gray-100 rounded overflow-hidden border-2 cursor-pointer transition ${selectedImage === img ? 'border-green-600 scale-95' : 'border-gray-200 hover:opacity-80'}`}
            >
              <img src={img} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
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