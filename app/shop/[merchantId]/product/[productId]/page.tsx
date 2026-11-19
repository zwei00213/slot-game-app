'use client'

import { useState, useEffect, use, Suspense } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft,
  Store,
  Headphones,
  ShoppingCart,
  Star,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Send,
  MessageCircle,
} from 'lucide-react'

const DEFAULT_FALLBACK = [
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f',
]

const COLOR_OPTIONS = [
  'white (colour)',
  'red(colour)',
  'yellow(colour)',
  'black (colour)',
  'same as picture',
  'bice (colour)',
]

const SIZE_OPTIONS = ['M', 'L', 'XL', '2 XL', '3 XL', '4 XL', '5 XL']

interface ChatMessage {
  id: string
  merchant_id: string
  buyer_id: string
  sender_id: string
  product_id?: string
  message: string
  created_at?: string
}

function BuyerShopProductDetailContent({
  merchantId,
  productId,
}: {
  merchantId: string
  productId: string
}) {
  const router = useRouter()

  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [product, setProduct] = useState<any>(null)
  const [shop, setShop] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState<string>('')
  const [images, setImages] = useState<string[]>([])
  const [favorite, setFavorite] = useState(false)
  const [purchaseType, setPurchaseType] = useState<'Retail' | 'Wholesale'>('Retail')

  // Buy Sheet States (Color, Size, Quantity, Address)
  const [showBuySheet, setShowBuySheet] = useState(false)
  const [selectedColor, setSelectedColor] = useState<string>(COLOR_OPTIONS[3])
  const [selectedSize, setSelectedSize] = useState<string>(SIZE_OPTIONS[0])
  const [quantity, setQuantity] = useState<number>(1)
  const [shippingAddress, setShippingAddress] = useState<string>('')
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [isErrorMessage, setIsErrorMessage] = useState(false)

  // Buyer <-> Merchant Chat States
  const [showChatModal, setShowChatModal] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [sendingChat, setSendingChat] = useState(false)

  const showNotice = (msg: string, isError = false) => {
    setStatusMessage(msg)
    setIsErrorMessage(isError)
  }

  useEffect(() => {
    let isMounted = true

    async function loadBuyerProduct() {
      if (!productId) {
        if (isMounted) setLoading(false)
        return
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user && isMounted) {
        setCurrentUserId(session.user.id)
      }

      if (merchantId) {
        const { data: shopData } = await supabase
          .from('merchant_applications')
          .select('*')
          .eq('status', 'approved')
          .or(`user_id.eq.${merchantId},id.eq.${merchantId}`)
          .limit(1)
          .maybeSingle()
        if (shopData && isMounted) {
          setShop(shopData)
        }
      }

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .maybeSingle()

      if (data && !error && isMounted) {
        setProduct(data)

        let productImages: string[] = []
        const rawImages = data.images || data.image_url || data.image

        if (rawImages) {
          if (Array.isArray(rawImages)) {
            productImages = rawImages.map((img) => String(img).trim()).filter(Boolean)
          } else if (typeof rawImages === 'string') {
            productImages = rawImages
              .split(/[,,\n]+/)
              .map((img) => img.trim())
              .filter((img) => img.startsWith('http'))
          }
        }

        if (productImages.length === 1) {
          productImages = [productImages[0], productImages[0], productImages[0], productImages[0]]
        } else if (productImages.length === 2) {
          productImages = [productImages[0], productImages[1], productImages[0], productImages[1]]
        } else if (productImages.length === 3) {
          productImages = [productImages[0], productImages[1], productImages[2], productImages[0]]
        } else if (productImages.length === 0) {
          productImages = DEFAULT_FALLBACK
        }

        setImages(productImages)
        setSelectedImage(productImages[0])
      }

      if (isMounted) setLoading(false)
    }

    loadBuyerProduct()
    return () => {
      isMounted = false
    }
  }, [merchantId, productId])

  const targetMerchantId = shop?.user_id || merchantId
  const localChatKey = `shop_chat_${targetMerchantId || 'default'}`

  const loadChatMessages = async () => {
    if (!targetMerchantId) return
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const uid = session?.user?.id || currentUserId

    let localMsgs: ChatMessage[] = []
    try {
      localMsgs = JSON.parse(localStorage.getItem(localChatKey) || '[]')
    } catch {
      localMsgs = []
    }

    const { data, error } = await supabase
      .from('shop_messages')
      .select('*')
      .eq('merchant_id', targetMerchantId)
      .order('created_at', { ascending: true })

    if (!error && data) {
      const filtered = uid
        ? data.filter(
            (m: any) => m.buyer_id === uid || m.merchant_id === uid || m.sender_id === uid
          )
        : data
      setMessages(filtered.length > 0 ? filtered : localMsgs)
    } else {
      setMessages(localMsgs)
    }
  }

  useEffect(() => {
    if (!showChatModal || !targetMerchantId) return
    loadChatMessages()

    const channel = supabase
      .channel(`shop-chat-${targetMerchantId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'shop_messages',
          filter: `merchant_id=eq.${targetMerchantId}`,
        },
        () => {
          loadChatMessages()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [showChatModal, targetMerchantId])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim() || !targetMerchantId) return

    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session?.user) {
      router.push('/login')
      return
    }

    setSendingChat(true)
    const textToSend = chatInput.trim()
    setChatInput('')

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      merchant_id: targetMerchantId,
      buyer_id: session.user.id,
      sender_id: session.user.id,
      product_id: String(product?.id || productId),
      message: textToSend,
      created_at: new Date().toISOString(),
    }

    const { data: inserted, error } = await supabase
      .from('shop_messages')
      .insert([
        {
          merchant_id: targetMerchantId,
          buyer_id: session.user.id,
          sender_id: session.user.id,
          product_id: String(product?.id || productId),
          message: textToSend,
        },
      ])
      .select()
      .single()

    const savedMsg = !error && inserted ? inserted : newMsg
    setMessages((prev) => {
      const updated = [...prev, savedMsg]
      try {
        localStorage.setItem(localChatKey, JSON.stringify(updated))
      } catch {
        // ignore storage error
      }
      return updated
    })

    setSendingChat(false)
  }

  const handleAddCart = async () => {
    if (!product) return
    showNotice('', false)

    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session?.user) {
      router.push('/login')
      return
    }

    const resolvedProductId = product?.id ?? productId
    const resolvedProductName = String(
      product?.name || product?.title || 'Product'
    ).trim()

    const cartItem = {
      user_id: session.user.id,
      merchant_id: targetMerchantId,
      product_id: resolvedProductId,
      name: resolvedProductName,
      price: Number(product.price || 0),
      image_url: selectedImage || images[0] || '',
      color: selectedColor,
      size: selectedSize,
      quantity: quantity || 1,
      purchase_type: purchaseType,
    }

    const { error } = await supabase.from('cart').insert([cartItem])
    if (error) {
      try {
        const existing = JSON.parse(localStorage.getItem('local_cart') || '[]')
        existing.push({ ...cartItem, id: `${resolvedProductId}-${Date.now()}` })
        localStorage.setItem('local_cart', JSON.stringify(existing))
      } catch {
        // ignore storage error
      }
    }

    showNotice('Added to Cart!', false)
    setTimeout(() => setStatusMessage(''), 2000)
  }

  const handleFinishOrder = async () => {
    if (!product) return

    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session?.user) {
      router.push('/login')
      return
    }

    if (!shippingAddress.trim()) {
      showNotice('Please enter your delivery address.', true)
      return
    }

    const resolvedProductId = product?.id ?? productId
    const resolvedProductName = String(
      product?.name || product?.title || 'Product'
    ).trim()

    if (!resolvedProductId) {
      showNotice('Missing product ID.', true)
      return
    }

    setSubmittingOrder(true)
    showNotice('', false)

    try {
      const unitPrice = Number(product.price || 0)
      const totalAmount = Number((unitPrice * quantity).toFixed(2))
      const orderImage = selectedImage || images[0] || ''
      const noteWithVariants = `${shippingAddress.trim()} | Color: ${selectedColor} | Size: ${selectedSize} | Qty: ${quantity}`

      const candidatePayloads: Record<string, any>[] = [
        {
          user_id: session.user.id,
          merchant_id: targetMerchantId || null,
          product_id: resolvedProductId,
          product_name: resolvedProductName,
          product_image: orderImage,
          color: selectedColor,
          size: selectedSize,
          quantity,
          total_amount: totalAmount,
          shipping_address: noteWithVariants,
          status: 'shipment',
        },
        {
          user_id: session.user.id,
          merchant_id: targetMerchantId || null,
          product_id: resolvedProductId,
          product_name: resolvedProductName,
          quantity,
          total_price: totalAmount,
          shipping_address: noteWithVariants,
          status: 'shipment',
        },
        {
          user_id: session.user.id,
          merchant_id: targetMerchantId || null,
          product_id: resolvedProductId,
          product_name: resolvedProductName,
          quantity,
          total_amount: totalAmount,
          status: 'shipment',
        },
        {
          user_id: session.user.id,
          merchant_id: targetMerchantId || null,
          product_id: resolvedProductId,
          product_name: resolvedProductName,
          quantity,
          total_price: totalAmount,
          status: 'shipment',
        },
        {
          user_id: session.user.id,
          merchant_id: targetMerchantId || null,
          product_id: resolvedProductId,
          product_name: resolvedProductName,
          quantity,
          status: 'shipment',
        },
        {
          user_id: session.user.id,
          product_id: resolvedProductId,
          product_name: resolvedProductName,
          status: 'shipment',
        },
      ]

      let insertedOk = false
      let lastErrorMsg = 'Failed to place order.'

      for (const payload of candidatePayloads) {
        const { error } = await supabase.from('orders').insert([payload])
        if (!error) {
          insertedOk = true
          break
        }
        lastErrorMsg = error.message || lastErrorMsg
      }

      if (!insertedOk) {
        throw new Error(lastErrorMsg)
      }

      showNotice('Order placed successfully!', false)
      setTimeout(() => {
        setShowBuySheet(false)
        setStatusMessage('')
        setQuantity(1)
        setShippingAddress('')
      }, 1200)
    } catch (err: any) {
      showNotice(err?.message || 'Failed to place order.', true)
    } finally {
      setSubmittingOrder(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-xs text-gray-500 font-sans">
        Loading...
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
        <h2 className="text-lg font-bold text-gray-800 mb-2">Product not found</h2>
        <button
          type="button"
          onClick={() => router.back()}
          className="text-xs bg-green-600 text-white px-4 py-2 rounded-full"
        >
          Go Back
        </button>
      </div>
    )
  }

  const priceNum = Number(product.price || 0)
  const salesCount = product.sales ?? 24509
  const stockCount = product.stock ?? 100000
  const pageviewsCount = product.pageviews ?? 40767

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-24 max-w-md mx-auto relative shadow-xl font-sans">
      {/* Back Button */}
      <div className="absolute top-3 left-3 z-20">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-8 h-8 bg-black/35 backdrop-blur rounded-full flex items-center justify-center shadow text-white hover:bg-black/50 transition cursor-pointer"
          aria-label="Back"
        >
          <ChevronLeft size={20} />
        </button>
      </div>

      {/* Product Image Gallery */}
      <div className="bg-white">
        <div className="w-full h-80 bg-white relative flex items-center justify-center overflow-hidden border-b border-gray-100">
          <img
            src={selectedImage || images[0]}
            alt={product.name}
            className="w-full h-full object-contain transition-all duration-300"
          />
        </div>
        {images.length > 0 && (
          <div className="grid grid-cols-4 gap-1 p-2 bg-white">
            {images.map((img: string, idx: number) => (
              <div
                key={idx}
                onClick={() => setSelectedImage(img)}
                className={`h-16 bg-white rounded overflow-hidden border-2 cursor-pointer flex items-center justify-center transition ${
                  selectedImage === img
                    ? 'border-[#16a34a] scale-95 shadow-sm'
                    : 'border-gray-200 hover:opacity-80'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-contain" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Price, Title & Stats */}
      <div className="p-3.5 bg-white mt-1.5 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-[#16a34a]">
              ${priceNum.toFixed(2)}
            </span>
            <span className="bg-[#16a34a] text-white text-[10px] font-semibold px-2 py-0.5 rounded">
              Give 0 points
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFavorite((f) => !f)}
            className="p-1 text-gray-400 hover:text-amber-500 transition"
            aria-label="Favorite"
          >
            <Star
              size={20}
              fill={favorite ? '#f59e0b' : 'none'}
              className={favorite ? 'text-amber-500' : ''}
            />
          </button>
        </div>

        <h1 className="text-sm font-semibold text-gray-900 leading-snug">
          {product.name}
        </h1>

        <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
          <span>sales:{salesCount}</span>
          <span>in stock:{stockCount}</span>
          <span>pageviews:{pageviewsCount}</span>
        </div>
      </div>

      {/* Coupon & Purchase Type */}
      <div className="bg-white mt-2 divide-y divide-gray-100 text-xs">
        <div className="px-3.5 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50">
          <div className="flex items-center gap-4">
            <span className="text-gray-400 w-16">coupon</span>
            <span className="text-[#16a34a] font-medium">No coupons yet</span>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>

        <div
          onClick={() => {
            showNotice('', false)
            setShowBuySheet(true)
          }}
          className="px-3.5 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50"
        >
          <div className="flex items-center gap-4">
            <span className="text-gray-400 w-16 leading-tight">purchase type</span>
            <span className="text-gray-800 font-medium">
              {selectedColor} · {selectedSize} · x{quantity} ({purchaseType})
            </span>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </div>
      </div>

      {/* Evaluation */}
      <div className="bg-white mt-2 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-gray-900">Evaluation(12)</span>
          <span className="text-[11px] text-gray-400 flex items-center gap-0.5">
            favorable rate 95.63% <ChevronRight size={14} />
          </span>
        </div>

        <div className="flex items-start gap-2.5 pt-1">
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold shrink-0">
            Z
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-gray-700">z****oj</div>
            <p className="text-xs text-gray-800 mt-1 leading-relaxed">
              Got it in three days, which surprised me. Everything functions as intended. I'm happy with it.
            </p>
            <div className="text-[10px] text-gray-400 mt-1">2026-06-23 01:04:12</div>
          </div>
        </div>
      </div>

      {/* Graphic Details & Description */}
      <div className="bg-white mt-2 p-3.5 space-y-2.5">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-500 py-1">
          <span className="h-[1px] w-8 bg-gray-200" />
          <span>Graphic details</span>
          <span className="h-[1px] w-8 bg-gray-200" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xs font-bold text-gray-900">Product Description</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            {product.description ||
              `${product.name} - High quality product available for wholesale and retail.`}
          </p>
        </div>
      </div>

      {/* Toast Message */}
      {statusMessage && !showBuySheet && (
        <div
          className={`fixed bottom-16 left-1/2 -translate-x-1/2 max-w-md w-[90%] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center justify-center gap-1.5 z-50 ${
            isErrorMessage ? 'bg-red-600' : 'bg-emerald-700'
          }`}
        >
          {isErrorMessage ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Bottom Action Bar: shop | Customer Service | Cart | Add Cart | Buy now */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 px-2 py-1.5 flex items-center justify-between gap-1.5 z-40 shadow-lg">
        <div className="flex items-center justify-around text-gray-600 text-[10px] shrink-0">
          <Link
            href={`/shop/${targetMerchantId}`}
            className="flex flex-col items-center px-2 py-0.5 hover:text-[#16a34a] transition"
          >
            <Store size={18} />
            <span className="mt-0.5">shop</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowChatModal(true)}
            className="flex flex-col items-center px-2 py-0.5 hover:text-[#16a34a] transition cursor-pointer"
          >
            <Headphones size={18} />
            <span className="mt-0.5 leading-tight text-center">Customer Service</span>
          </button>

          <Link
            href="/cart"
            className="flex flex-col items-center px-2 py-0.5 hover:text-[#16a34a] transition"
          >
            <ShoppingCart size={18} />
            <span className="mt-0.5">Cart</span>
          </Link>
        </div>

        <div className="flex items-center flex-1 rounded-full overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={handleAddCart}
            className="flex-1 bg-[#74c67a] hover:bg-[#62b868] text-white text-xs font-bold py-2.5 transition cursor-pointer"
          >
            Add Cart
          </button>
          <button
            type="button"
            onClick={() => {
              showNotice('', false)
              setShowBuySheet(true)
            }}
            className="flex-1 bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold py-2.5 transition cursor-pointer"
          >
            Buy now
          </button>
        </div>
      </div>

      {/* Buy Variant Sheet (Color, Size, Quantity, Delivery Address & Finish) */}
      {showBuySheet && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-4 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Top Product Preview */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={selectedImage || images[0]}
                  alt={product.name}
                  className="w-20 h-20 rounded-lg object-contain bg-gray-100 border border-gray-200 shrink-0"
                />
                <div>
                  <p className="text-lg font-extrabold text-[#16a34a]">
                    $ {priceNum.toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    in stock: {stockCount}
                  </p>
                  <p className="text-[11px] text-gray-600 mt-1 line-clamp-1">
                    {product.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBuySheet(false)}
                className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Color Selection */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-gray-700">Color</div>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((col) => {
                  const active = selectedColor === col
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSelectedColor(col)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                        active
                          ? 'bg-[#16a34a] text-white border-[#16a34a] font-semibold'
                          : 'bg-[#f5f5f5] text-gray-700 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {col}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Size Selection */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-gray-700">Size</div>
              <div className="flex flex-wrap gap-2">
                {SIZE_OPTIONS.map((sz) => {
                  const active = selectedSize === sz
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3.5 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                        active
                          ? 'bg-[#16a34a] text-white border-[#16a34a] font-semibold'
                          : 'bg-[#f5f5f5] text-gray-700 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {sz}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-gray-700">quantity :</span>
              <div className="flex items-center border border-gray-200 rounded bg-[#f9f9f9]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 font-bold hover:bg-gray-100 cursor-pointer"
                >
                  -
                </button>
                <span className="w-9 text-center text-xs font-bold text-gray-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 font-bold hover:bg-gray-100 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 block">
                Delivery Address
              </label>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Enter your delivery address..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 focus:outline-none focus:border-[#16a34a]"
              />
            </div>

            {statusMessage && (
              <div
                className={`text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 ${
                  isErrorMessage
                    ? 'text-red-700 bg-red-50'
                    : 'text-emerald-700 bg-emerald-50'
                }`}
              >
                {isErrorMessage ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Finish Button */}
            <button
              type="button"
              disabled={submittingOrder}
              onClick={handleFinishOrder}
              className="w-full bg-[#16a34a] hover:bg-[#15803d] disabled:bg-gray-300 text-white font-bold text-sm py-3 rounded-full transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submittingOrder && <Loader2 size={16} className="animate-spin" />}
              <span>
                Finish (${(priceNum * quantity).toFixed(2)})
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Buyer <-> Merchant Chat Modal */}
      {showChatModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl h-[75vh] flex flex-col overflow-hidden">
            <div className="bg-[#16a34a] text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle size={18} />
                <div>
                  <h3 className="text-xs font-bold">
                    {shop?.business_name || 'Merchant Shop'}
                  </h3>
                  <p className="text-[10px] text-emerald-100">
                    Chat with Merchant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowChatModal(false)}
                className="p-1 text-white/90 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 p-3 space-y-2.5 overflow-y-auto bg-gray-50">
              {messages.length === 0 ? (
                <div className="text-center text-xs text-gray-400 py-10">
                  Send a message to {shop?.business_name || 'the merchant'} about this product.
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === currentUserId
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                          isMine
                            ? 'bg-[#16a34a] text-white'
                            : 'bg-white text-gray-800 border border-gray-100'
                        }`}
                      >
                        <p className="break-words">{msg.message}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message to merchant..."
                className="flex-1 border border-gray-200 rounded-full px-3.5 py-2 text-xs text-gray-800 focus:outline-none focus:border-[#16a34a]"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="bg-[#16a34a] hover:bg-[#15803d] disabled:bg-gray-300 text-white p-2.5 rounded-full transition cursor-pointer"
                aria-label="Send message"
              >
                {sendingChat ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function BuyerShopProductDetailPage({
  params,
}: {
  params: Promise<{ merchantId: string; productId: string }>
}) {
  const { merchantId, productId } = use(params)

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center text-xs text-gray-500 font-sans">
          Loading...
        </div>
      }
    >
      <BuyerShopProductDetailContent merchantId={merchantId} productId={productId} />
    </Suspense>
  )
}