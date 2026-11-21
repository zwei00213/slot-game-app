'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { MoreHorizontal, Home, Search, ShoppingBag, User } from 'lucide-react'

interface CartItem {
  id: string | number
  name: string
  price: number
  quantity: number
  image?: string
}

export default function CartPage() {
  const router = useRouter()
  const [items, setItems] = useState<CartItem[]>([])
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cart_items')
      if (saved) {
        const parsed: CartItem[] = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setItems(parsed)
          setSelectedIds(parsed.map((item) => item.id))
        }
      }
    } catch {
      setItems([])
    }
  }, [])

  const saveItems = (updated: CartItem[]) => {
    setItems(updated)
    localStorage.setItem('cart_items', JSON.stringify(updated))
  }

  const allSelected = items.length > 0 && selectedIds.length === items.length

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([])
    } else {
      setSelectedIds(items.map((item) => item.id))
    }
  }

  const toggleSelectItem = (id: string | number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    )
  }

  const updateQuantity = (id: string | number, delta: number) => {
    const updated = items
      .map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + delta } : item
      )
      .filter((item) => item.quantity > 0)
    saveItems(updated)
    setSelectedIds((prev) => prev.filter((itemId) => updated.some((i) => i.id === itemId)))
  }

  const removeSelected = () => {
    const updated = items.filter((item) => !selectedIds.includes(item.id))
    saveItems(updated)
    setSelectedIds([])
    setIsEditing(false)
  }

  const totalAmount = items
    .filter((item) => selectedIds.includes(item.id))
    .reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0)

  const handleSettle = () => {
    if (selectedIds.length === 0) return
    router.push('/checkout')
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center font-sans">
      <div className="w-full max-w-md bg-white min-h-screen relative flex flex-col justify-between shadow-xl">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#f0f0f0] px-4 py-3 flex items-center justify-between border-b border-gray-200 relative">
          <div className="w-14"></div>
          <h1 className="text-[17px] font-bold text-[#111111]">Cart</h1>
          <div className="flex items-center space-x-2 text-xs text-[#222222] w-14 justify-end">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="hover:opacity-75 cursor-pointer"
            >
              {isEditing ? 'done' : 'edit'}
            </button>
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              className="hover:opacity-75 cursor-pointer"
              aria-label="More options"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>

          {showMenu && (
            <div className="absolute right-3 top-11 bg-white border border-gray-200 rounded-md shadow-md py-1.5 px-3 text-xs text-gray-700 z-30 space-y-1.5">
              <Link
                href="/"
                onClick={() => setShowMenu(false)}
                className="block py-1 hover:text-green-600"
              >
                Go to Home
              </Link>
              <button
                type="button"
                onClick={() => {
                  saveItems([])
                  setSelectedIds([])
                  setShowMenu(false)
                }}
                className="block py-1 text-red-600 hover:underline cursor-pointer"
              >
                Clear Cart
              </button>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col pb-28">
          {items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center px-6">
              <p className="text-[14px] text-[#333333] leading-snug">
                There are no items in the shopping cart~
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {items.map((item) => {
                const checked = selectedIds.includes(item.id)
                return (
                  <div
                    key={item.id}
                    className="p-4 flex items-center justify-between bg-white"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSelectItem(item.id)}
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                          checked
                            ? 'border-[#1ea82b] bg-[#1ea82b]'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {checked && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </button>

                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 object-cover rounded border border-gray-100 shrink-0"
                        />
                      )}

                      <div className="min-w-0">
                        <p className="text-sm text-gray-800 truncate">{item.name}</p>
                        <p className="text-xs font-semibold text-[#1ea82b] mt-1">
                          ${Number(item.price || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-6 h-6 rounded border border-gray-300 text-xs text-gray-700 flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-xs text-gray-800 w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-6 h-6 rounded border border-gray-300 text-xs text-gray-700 flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </main>

        {/* Bottom Summary & Navigation */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 z-20">
          {/* Settle Bar */}
          <div className="px-4 py-2.5 flex items-center justify-between bg-white">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="flex items-center space-x-2 text-xs text-[#333333] cursor-pointer"
            >
              <span
                className={`w-4 h-4 rounded-full border inline-block ${
                  allSelected
                    ? 'border-[#1ea82b] bg-[#1ea82b]'
                    : 'border-[#cccccc] bg-white'
                }`}
              />
              <span>select all</span>
            </button>

            <div className="flex items-center space-x-3">
              <div className="text-xs">
                <span className="text-[#333333]">total: </span>
                <span className="text-[#1ea82b] font-bold text-sm">
                  ${totalAmount.toFixed(2)}
                </span>
              </div>

              {isEditing ? (
                <button
                  type="button"
                  onClick={removeSelected}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-medium px-5 py-2 rounded-full cursor-pointer"
                >
                  delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSettle}
                  className="bg-[#1ea82b] hover:bg-[#199224] text-white text-xs font-medium px-5 py-2 rounded-full cursor-pointer"
                >
                  to settle
                </button>
              )}
            </div>
          </div>

          {/* Bottom Tab Bar */}
          <nav className="grid grid-cols-4 border-t border-gray-100 py-1.5 text-[11px] bg-white">
            <Link
              href="/"
              className="flex flex-col items-center justify-center text-gray-500 hover:text-orange-500"
            >
              <Home size={18} />
              <span className="mt-0.5">Home</span>
            </Link>
            <Link
              href="/classification"
              className="flex flex-col items-center justify-center text-gray-500 hover:text-orange-500"
            >
              <Search size={18} />
              <span className="mt-0.5">Classification</span>
            </Link>
            <Link
              href="/cart"
              className="flex flex-col items-center justify-center text-[#ff6600] font-medium"
            >
              <ShoppingBag size={18} />
              <span className="mt-0.5">Cart</span>
            </Link>
            <Link
              href="/mine"
              className="flex flex-col items-center justify-center text-gray-500 hover:text-orange-500"
            >
              <User size={18} />
              <span className="mt-0.5">Mine</span>
            </Link>
          </nav>
        </div>
      </div>
    </div>
  )
}