'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Image as ImageIcon, CheckCircle2, Trash2, RefreshCw } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface ExistingProduct {
  id: string | number
  name: string
  price: number
  brand?: string | null
  category?: string | null
  image_url?: string | null
  created_at?: string
}

const BASE_CATEGORIES = [
  'digital',
  'accessories',
  "Women's",
  'shoes',
  'Baby & Kids',
  'Man',
  'Industrial',
  'Auto',
  'medical',
  'Cleaning',
]

export default function AddProductPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [brand, setBrand] = useState('')
  const [availableCategories, setAvailableCategories] =
    useState<string[]>(BASE_CATEGORIES)
  const [selectedCategory, setSelectedCategory] = useState('digital')
  const [customCategory, setCustomCategory] = useState('')
  const [description, setDescription] = useState('')

  // Image URL ၈ ခု (၄ ခု + ၄ ခု ထပ်တိုး) - ဘယ်နှခုထည့်ထည့်၊ မထည့်ထည့် Save ရပါမယ်
  const [images, setImages] = useState<string[]>([
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
  ])

  // ထည့်ပြီးသား ထုတ်ကုန်များ စာရင်းနှင့် ဖျက်ခြင်း State
  const [existingProducts, setExistingProducts] = useState<ExistingProduct[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [deletingId, setDeletingId] = useState<string | number | null>(null)

  const syncCategoriesFromRows = useCallback(
    (rows: { category?: string | null }[]) => {
      const seen = new Set<string>()
      const merged: string[] = []

      BASE_CATEGORIES.forEach((c) => {
        const clean = c.trim()
        const key = clean.toLowerCase()
        if (clean && !seen.has(key)) {
          seen.add(key)
          merged.push(clean)
        }
      })

      rows.forEach((row) => {
        const clean = String(row.category ?? '').trim()
        const key = clean.toLowerCase()
        if (clean && key !== 'all' && !seen.has(key)) {
          seen.add(key)
          merged.push(clean)
        }
      })

      setAvailableCategories(merged)
    },
    []
  )

  const loadProductsAndCategories = useCallback(async () => {
    setLoadingProducts(true)
    const { data, error } = await supabase
      .from('products')
      .select('id, name, price, brand, category, image_url, created_at')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setExistingProducts(data)
      syncCategoriesFromRows(data)
    }
    setLoadingProducts(false)
  }, [syncCategoriesFromRows])

  useEffect(() => {
    loadProductsAndCategories()
  }, [loadProductsAndCategories])

  const handleImageChange = (index: number, value: string) => {
    const newImages = [...images]
    newImages[index] = value
    setImages(newImages)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const finalCategory =
      selectedCategory === '__custom__'
        ? customCategory.trim()
        : selectedCategory.trim()

    if (!name.trim() || !price) {
      alert('ကျေးဇူးပြု၍ ထုတ်ကုန်အမည်နှင့် ဈေးနှုန်းကို ဖြည့်ပါ။')
      return
    }

    if (!finalCategory) {
      alert('ကျေးဇူးပြု၍ Category ရွေးပါ သို့မဟုတ် အသစ်ရိုက်ထည့်ပါ။')
      return
    }

    setLoading(true)

    // ထည့်ထားသော Image URL များကိုသာ စစ်ယူမည် (မထည့်ထားလျှင်လည်း ဗလာ array / empty string ဖြင့် Save ရပါမယ်)
    const filteredImages = images
      .map((img) => img.trim())
      .filter((img) => img !== '')
    const mainImageUrl = filteredImages.length > 0 ? filteredImages[0] : ''

    const { error } = await supabase.from('products').insert({
      name: name.trim(),
      price: parseFloat(price),
      brand: brand.trim(),
      category: finalCategory,
      description: description.trim(),
      image_url: mainImageUrl,
      images: filteredImages,
    })

    setLoading(false)

    if (!error) {
      alert('ထုတ်ကုန်အသစ် ထည့်သွင်းပြီးပါပြီ!')
      router.push('/admin/products')
    } else {
      alert('မှားယွင်းမှု ရှိပါသည်။ ပြန်လည်ကြိုးစားပါ။')
      console.error(error)
    }
  }

  const handleDeleteProduct = async (product: ExistingProduct) => {
    const confirmed = window.confirm(
      `"${product.name}" ထုတ်ကုန်ကို ပလက်ဖောင်းမှ အပြီးဖယ်ရှားမှာ သေချာပါသလား?`
    )
    if (!confirmed) return

    setDeletingId(product.id)

    // သက်ဆိုင်ရာ user_products မှတ်တမ်းများ ရှိလျှင် ဦးစွာ ရှင်းလင်းရန် ကြိုးစားမည်
    await supabase.from('user_products').delete().eq('product_id', product.id)

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)

    setDeletingId(null)

    if (!error) {
      setExistingProducts((prev) => prev.filter((item) => item.id !== product.id))
      alert('ထုတ်ကုန်ကို ပလက်ဖောင်းမှ ဖယ်ရှားပြီးပါပြီ။')
    } else {
      alert('ဖယ်ရှားရာတွင် မှားယွင်းမှု ရှိပါသည်။')
      console.error(error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 font-sans">
      <div className="max-w-xl mx-auto space-y-8">
        {/* Add Product Card */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden p-6">
          <h1 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Plus className="text-[#ff6600]" size={20} /> Add New Product (Amazon Style)
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Product Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ဥပမာ - Wireless Bluetooth Headphones"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Price ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="29.99"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Brand
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Official Store"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#ff6600]"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__custom__">+ New Category (အသစ်ထည့်ရန်)</option>
              </select>

              {selectedCategory === '__custom__' && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Category နာမည်အသစ် ရိုက်ထည့်ပါ..."
                  className="mt-2 w-full px-3 py-2 border border-orange-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
                />
              )}
            </div>

            {/* Product Images (ပုံ ၈ ခု Input - မထည့်လည်း Save လို့ရပါသည်) */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-600 flex items-center gap-1">
                <ImageIcon size={14} className="text-[#ff6600]" /> Product Images (ပုံ ၈ ခုအထိ URL ထည့်ရန် - မထည့်လည်း ရပါသည်)
              </label>
              {images.map((imgUrl, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={imgUrl}
                    onChange={(e) => handleImageChange(index, e.target.value)}
                    placeholder={`Image URL ${index + 1} (Optional)`}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
                  />
                  {imgUrl.trim() && (
                    <img
                      src={imgUrl.trim()}
                      alt={`preview ${index + 1}`}
                      className="w-8 h-8 object-cover rounded border border-gray-200 flex-shrink-0"
                    />
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Description / About this item
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="ထုတ်ကုန်အကြောင်း အသေးစိတ် ဖော်ပြချက်..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#ff6600] hover:bg-[#e65c00] text-white font-bold rounded-lg text-xs transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {loading ? 'Submitting...' : 'Save & Publish Product'}
            </button>
          </form>
        </div>

        {/* Existing Products Management (ထည့်ပြီးသား ထုတ်ကုန်များကို ဖယ်ရှားရန်) */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-gray-800">
              Published Products ({existingProducts.length})
            </h2>
            <button
              type="button"
              onClick={loadProductsAndCategories}
              disabled={loadingProducts}
              className="text-xs text-[#ff6600] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={13} className={loadingProducts ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {loadingProducts ? (
            <p className="text-xs text-gray-400 py-4 text-center">Loading products...</p>
          ) : existingProducts.length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">ထုတ်ကုန် မရှိသေးပါ။</p>
          ) : (
            <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {existingProducts.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={
                        item.image_url ||
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30'
                      }
                      alt={item.name}
                      className="w-10 h-10 object-cover rounded border border-gray-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        ${Number(item.price || 0).toFixed(2)}
                        {item.category ? ` • ${item.category}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(item)}
                    disabled={deletingId === item.id}
                    className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                    {deletingId === item.id ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}