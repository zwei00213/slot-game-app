'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Image as ImageIcon, CheckCircle2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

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

  // Amazon ပုံစံ ပုံ ၄ ပုံ ထည့်ရန် State
  const [images, setImages] = useState<string[]>(['', '', '', ''])

  // Database ထဲမှာ ရှိနှင့်ပြီးသား category များကို အလိုအလျောက် ဆွဲယူပေါင်းစည်းရန်
  useEffect(() => {
    async function loadExistingCategories() {
      const { data } = await supabase.from('products').select('category')
      if (!data) return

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

      data.forEach((row: { category?: string | null }) => {
        const clean = String(row.category ?? '').trim()
        const key = clean.toLowerCase()
        if (clean && key !== 'all' && !seen.has(key)) {
          seen.add(key)
          merged.push(clean)
        }
      })

      setAvailableCategories(merged)
    }

    loadExistingCategories()
  }, [])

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

    // ဗလာဖြစ်နေသော ပုံ URL များကို ဖယ်ထုတ်မည်
    const filteredImages = images.filter((img) => img.trim() !== '')
    const mainImageUrl = filteredImages.length > 0 ? filteredImages[0] : ''

    const { error } = await supabase.from('products').insert({
      name: name.trim(),
      price: parseFloat(price),
      brand: brand.trim(),
      category: finalCategory,
      description: description.trim(),
      image_url: mainImageUrl,     // ပင်မပုံ
      images: filteredImages,      // Amazon လို ၃-၄ ပုံ Array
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

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 font-sans">
      <div className="max-w-xl mx-auto bg-white rounded-xl shadow-md overflow-hidden p-6">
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

          {/* Amazon Style Images (ပုံ ၄ ပုံ Input) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-600 flex items-center gap-1">
              <ImageIcon size={14} className="text-[#ff6600]" /> Product Images (ပုံ ၃-၄ ပုံ URL ထည့်ရန်)
            </label>
            {images.map((imgUrl, index) => (
              <div key={index} className="flex gap-2 items-center">
                <input
                  type="url"
                  value={imgUrl}
                  onChange={(e) => handleImageChange(index, e.target.value)}
                  placeholder={`Image URL ${index + 1}`}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-[#ff6600]"
                />
                {imgUrl && (
                  <img
                    src={imgUrl}
                    alt="preview"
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
    </div>
  )
}