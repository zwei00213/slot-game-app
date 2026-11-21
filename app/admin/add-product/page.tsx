'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Image as ImageIcon,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Upload,
} from 'lucide-react'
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

interface BulkProductInput {
  name: string
  price: number | string
  brand?: string
  category?: string
  description?: string
  image_url?: string
  images?: string[]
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

const SAMPLE_BULK_JSON = `[
  {
    "name": "Wireless Sport Earbuds Pro",
    "price": 29.99,
    "brand": "Official Store",
    "category": "digital",
    "description": "High sound quality wireless earbuds.",
    "images": [
      "https://example.com/img1.jpg",
      "https://example.com/img2.jpg",
      "https://example.com/img3.jpg"
    ]
  },
  {
    "name": "Minimalist Leather Crossbody Bag",
    "price": 45.00,
    "brand": "Urban Style",
    "category": "accessories",
    "description": "Durable everyday bag.",
    "images": [
      "https://example.com/bag1.jpg",
      "https://example.com/bag2.jpg"
    ]
  }
]`

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size))
  }
  return chunks
}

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

  // Bulk Import State
  const [bulkJsonText, setBulkJsonText] = useState('')
  const [bulkLoading, setBulkLoading] = useState(false)

  // ထည့်ပြီးသား ထုတ်ကုန်များ စာရင်း၊ Multi-select နှင့် Delete State
  const [existingProducts, setExistingProducts] = useState<ExistingProduct[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set())
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [deletingId, setDeletingId] = useState<string | number | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)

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
      .limit(1000)

    if (!error && data) {
      setExistingProducts(data)
      setSelectedIds(new Set())
      syncCategoriesFromRows(data)
    } else if (error) {
      console.error('Load products error:', error)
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
      alert(`မှားယွင်းမှု ရှိပါသည်။ (${error.message})`)
      console.error(error)
    }
  }

  const handleBulkUpload = async () => {
    if (!bulkJsonText.trim()) {
      alert('ကျေးဇူးပြု၍ ထုတ်ကုန်စာရင်း (JSON Array) ကို ထည့်ပါ။')
      return
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(bulkJsonText)
    } catch {
      alert('JSON format မှားယွင်းနေပါသည်။ Bracket [] နှင့် Comma , များကို စစ်ဆေးပါ။')
      return
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      alert('JSON ထဲတွင် ထုတ်ကုန်အနည်းဆုံး ၁ ခု (Array) ပါဝင်ရပါမယ်။')
      return
    }

    const normalizedRows = []
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i] as BulkProductInput
      const itemName = String(item?.name ?? '').trim()
      const itemPrice = Number(item?.price)

      if (!itemName || Number.isNaN(itemPrice)) {
        alert(`Row #${i + 1} တွင် name သို့မဟုတ် price မှားယွင်းနေပါသည်။`)
        return
      }

      const rawImages = Array.isArray(item?.images)
        ? item.images.map((u) => String(u ?? '').trim()).filter(Boolean)
        : []
      const fallbackMain = String(item?.image_url ?? '').trim()
      const finalImages =
        rawImages.length > 0 ? rawImages : fallbackMain ? [fallbackMain] : []
      const finalMainImage = fallbackMain || finalImages[0] || ''

      normalizedRows.push({
        name: itemName,
        price: itemPrice,
        brand: String(item?.brand ?? '').trim(),
        category: String(item?.category ?? selectedCategory).trim() || 'digital',
        description: String(item?.description ?? '').trim(),
        image_url: finalMainImage,
        images: finalImages,
      })
    }

    setBulkLoading(true)

    const batches = chunkArray(normalizedRows, 25)
    let insertedCount = 0

    for (const batch of batches) {
      const { error } = await supabase.from('products').insert(batch)
      if (error) {
        setBulkLoading(false)
        alert(
          `Bulk upload တွင် မှားယွင်းမှု ရှိပါသည်။ (${insertedCount} ခု ထည့်ပြီးပါပြီ)\nReason: ${error.message}`
        )
        console.error('Bulk insert error:', error)
        await loadProductsAndCategories()
        return
      }
      insertedCount += batch.length
    }

    setBulkLoading(false)
    setBulkJsonText('')
    alert(`ထုတ်ကုန် (${insertedCount}) ခုကို အောင်မြင်စွာ ထည့်သွင်းပြီးပါပြီ!`)
    await loadProductsAndCategories()
  }

  const toggleSelectProduct = (id: string | number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const allSelected =
    existingProducts.length > 0 &&
    existingProducts.every((item) => selectedIds.has(item.id))

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(existingProducts.map((item) => item.id)))
    }
  }

  const handleDeleteProduct = async (product: ExistingProduct) => {
    const confirmed = window.confirm(
      `"${product.name}" ထုတ်ကုန်ကို ပလက်ဖောင်းမှ အပြီးဖယ်ရှားမှာ သေချာပါသလား?`
    )
    if (!confirmed) return

    setDeletingId(product.id)

    await supabase.from('user_products').delete().eq('product_id', product.id)

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)

    setDeletingId(null)

    if (!error) {
      setExistingProducts((prev) => prev.filter((item) => item.id !== product.id))
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(product.id)
        return next
      })
      alert('ထုတ်ကုန်ကို ပလက်ဖောင်းမှ ဖယ်ရှားပြီးပါပြီ။')
    } else {
      alert(`ဖယ်ရှားရာတွင် မှားယွင်းမှု ရှိပါသည်။ (${error.message})`)
      console.error(error)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return

    const idsToDelete = Array.from(selectedIds)
    const confirmed = window.confirm(
      `ရွေးချယ်ထားသော ထုတ်ကုန် (${idsToDelete.length}) ခုကို ပလက်ဖောင်းမှ အပြီးဖယ်ရှားမှာ သေချာပါသလား?`
    )
    if (!confirmed) return

    setBulkDeleting(true)

    const batches = chunkArray(idsToDelete, 50)
    const deletedIds: (string | number)[] = []

    for (const batch of batches) {
      await supabase.from('user_products').delete().in('product_id', batch)

      const { error } = await supabase
        .from('products')
        .delete()
        .in('id', batch)

      if (error) {
        setBulkDeleting(false)
        if (deletedIds.length > 0) {
          const deletedSet = new Set(deletedIds)
          setExistingProducts((prev) =>
            prev.filter((item) => !deletedSet.has(item.id))
          )
          setSelectedIds((prev) => {
            const next = new Set(prev)
            deletedIds.forEach((id) => next.delete(id))
            return next
          })
        }
        alert(
          `ဖယ်ရှားရာတွင် မှားယွင်းမှု ရှိပါသည်။ (${deletedIds.length} ခု ဖျက်ပြီးပါပြီ)\nReason: ${error.message}`
        )
        console.error('Bulk delete error:', error)
        return
      }

      deletedIds.push(...batch)
    }

    setBulkDeleting(false)

    const deletedSet = new Set(deletedIds)
    setExistingProducts((prev) =>
      prev.filter((item) => !deletedSet.has(item.id))
    )
    setSelectedIds(new Set())
    alert(`ရွေးချယ်ထားသော ထုတ်ကုန် (${deletedIds.length}) ခုကို ဖယ်ရှားပြီးပါပြီ။`)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 font-sans">
      <div className="max-w-xl mx-auto space-y-8">
        {/* Single Add Product Card */}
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

        {/* Bulk Upload Card (ထုတ်ကုန်များစွာနှင့် ပုံ URL များစွာ တစ်ခါတည်းတင်ရန်) */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
              <Upload className="text-[#ff6600]" size={16} /> Bulk Upload Products (JSON)
            </h2>
            <button
              type="button"
              onClick={() => setBulkJsonText(SAMPLE_BULK_JSON)}
              className="text-xs text-[#ff6600] hover:underline cursor-pointer"
            >
              Insert Sample
            </button>
          </div>

          <p className="text-[11px] text-gray-500 mb-2">
            ထုတ်ကုန်များစွာကို `images` array ထဲ ပုံ URL အများအပြား ထည့်ပြီး တစ်ပြိုင်နက် တင်နိုင်ပါသည်။
          </p>

          <textarea
            rows={7}
            value={bulkJsonText}
            onChange={(e) => setBulkJsonText(e.target.value)}
            placeholder={SAMPLE_BULK_JSON}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#ff6600]"
          />

          <button
            type="button"
            onClick={handleBulkUpload}
            disabled={bulkLoading}
            className="mt-3 w-full py-2.5 bg-[#ff6600] hover:bg-[#e65c00] text-white font-bold rounded-lg text-xs transition shadow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Upload size={15} />
            {bulkLoading ? 'Uploading...' : 'Bulk Publish Products'}
          </button>
        </div>

        {/* Existing Products Management (Checkbox ဖြင့် Select လုပ်ပြီး Delete လုပ်ရန်) */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-gray-800">
              Published Products ({existingProducts.length})
            </h2>
            <div className="flex items-center gap-2">
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  {bulkDeleting
                    ? 'Deleting...'
                    : `Delete Selected (${selectedIds.size})`}
                </button>
              )}
              <button
                type="button"
                onClick={loadProductsAndCategories}
                disabled={loadingProducts || bulkDeleting}
                className="text-xs text-[#ff6600] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw size={13} className={loadingProducts ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
          </div>

          {!loadingProducts && existingProducts.length > 0 && (
            <div className="pb-2.5 mb-1 border-b border-gray-100 flex items-center justify-between text-xs text-gray-600">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 accent-[#ff6600] cursor-pointer rounded"
                />
                <span>Select All ({selectedIds.size} selected)</span>
              </label>
            </div>
          )}

          {loadingProducts ? (
            <p className="text-xs text-gray-400 py-4 text-center">Loading products...</p>
          ) : existingProducts.length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">ထုတ်ကုန် မရှိသေးပါ။</p>
          ) : (
            <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {existingProducts.map((item) => {
                const isChecked = selectedIds.has(item.id)
                return (
                  <div
                    key={item.id}
                    className={`py-2.5 flex items-center justify-between gap-3 transition ${
                      isChecked ? 'bg-orange-50/50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectProduct(item.id)}
                        className="w-4 h-4 accent-[#ff6600] cursor-pointer rounded shrink-0"
                      />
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
                      disabled={deletingId === item.id || bulkDeleting}
                      className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      {deletingId === item.id ? 'Removing...' : 'Remove'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}