'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

export interface LanguageOption {
  code: string
  label: string
  flag: React.ReactNode
}

const FlagIcon = ({ code }: { code: string }) => {
  switch (code) {
    case 'zh-TW':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#de2910" />
          <rect width="12" height="8" fill="#000095" />
          <circle cx="6" cy="4" r="2.2" fill="#ffffff" />
        </svg>
      )
    case 'en':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#fff" strokeWidth="2.6" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#c8102e" strokeWidth="1.4" />
          <path d="M12 0V16M0 8H24" stroke="#fff" strokeWidth="4" />
          <path d="M12 0V16M0 8H24" stroke="#c8102e" strokeWidth="2.4" />
        </svg>
      )
    case 'de':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#000" />
          <rect y="5.34" width="24" height="5.33" fill="#dd0000" />
          <rect y="10.67" width="24" height="5.33" fill="#ffce00" />
        </svg>
      )
    case 'fr':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect x="0" width="8" height="16" fill="#002395" />
          <rect x="8" width="8" height="16" fill="#fff" />
          <rect x="16" width="8" height="16" fill="#ed2939" />
        </svg>
      )
    case 'ja':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs border border-gray-200">
          <rect width="24" height="16" fill="#fff" />
          <circle cx="12" cy="8" r="4.2" fill="#bc002d" />
        </svg>
      )
    case 'es':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="4" fill="#aa151b" />
          <rect y="4" width="24" height="8" fill="#f1bf00" />
          <rect y="12" width="24" height="4" fill="#aa151b" />
        </svg>
      )
    case 'vi':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#da251d" />
          <polygon points="12,3.2 13.5,6.8 17.4,7.1 14.4,9.6 15.3,13.4 12,11.3 8.7,13.4 9.6,9.6 6.6,7.1 10.5,6.8" fill="#ffff00" />
        </svg>
      )
    case 'th':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="2.6" fill="#a51931" />
          <rect y="2.6" width="24" height="2.6" fill="#fff" />
          <rect y="5.2" width="24" height="5.6" fill="#2d2a4a" />
          <rect y="10.8" width="24" height="2.6" fill="#fff" />
          <rect y="13.4" width="24" height="2.6" fill="#a51931" />
        </svg>
      )
    case 'ko':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs border border-gray-200">
          <rect width="24" height="16" fill="#fff" />
          <circle cx="12" cy="8" r="3.6" fill="#cd2e3a" />
          <path d="M8.4 8 A3.6 3.6 0 0 0 15.6 8 A1.8 1.8 0 0 1 12 8 A1.8 1.8 0 0 0 8.4 8" fill="#0047a0" />
        </svg>
      )
    case 'tr':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#e30a17" />
          <circle cx="10.2" cy="8" r="3.5" fill="#fff" />
          <circle cx="11.2" cy="8" r="2.8" fill="#e30a17" />
        </svg>
      )
    case 'pt':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect x="0" width="9.6" height="16" fill="#006600" />
          <rect x="9.6" width="14.4" height="16" fill="#ff0000" />
          <circle cx="9.6" cy="8" r="2.8" fill="#ffcc00" />
        </svg>
      )
    case 'ru':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#fff" />
          <rect y="5.34" width="24" height="5.33" fill="#0039a6" />
          <rect y="10.67" width="24" height="5.33" fill="#d52b1e" />
        </svg>
      )
    case 'id':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs border border-gray-200">
          <rect y="0" width="24" height="8" fill="#ff0000" />
          <rect y="8" width="24" height="8" fill="#fff" />
        </svg>
      )
    case 'ar':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#006c35" />
          <rect x="5" y="10.5" width="14" height="1.5" fill="#fff" />
        </svg>
      )
    case 'it':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect x="0" width="8" height="16" fill="#009246" />
          <rect x="8" width="8" height="16" fill="#fff" />
          <rect x="16" width="8" height="16" fill="#ce2b37" />
        </svg>
      )
    case 'pl':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs border border-gray-200">
          <rect y="0" width="24" height="8" fill="#fff" />
          <rect y="8" width="24" height="8" fill="#dc143c" />
        </svg>
      )
    case 'ro':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect x="0" width="8" height="16" fill="#002b7f" />
          <rect x="8" width="8" height="16" fill="#fcd116" />
          <rect x="16" width="8" height="16" fill="#ce1126" />
        </svg>
      )
    case 'hu':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#cd2a3e" />
          <rect y="5.34" width="24" height="5.33" fill="#fff" />
          <rect y="10.67" width="24" height="5.33" fill="#436f4d" />
        </svg>
      )
    case 'el':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#0d5eaf" />
          <rect y="3.5" width="24" height="2" fill="#fff" />
          <rect y="10.5" width="24" height="2" fill="#fff" />
          <rect width="10" height="8.5" fill="#0d5eaf" />
          <rect x="4" width="2" height="8.5" fill="#fff" />
          <rect y="3.25" width="10" height="2" fill="#fff" />
        </svg>
      )
    case 'nl':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#ae1c28" />
          <rect y="5.34" width="24" height="5.33" fill="#fff" />
          <rect y="10.67" width="24" height="5.33" fill="#21468b" />
        </svg>
      )
    case 'fi':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs border border-gray-200">
          <rect width="24" height="16" fill="#fff" />
          <rect x="6.5" width="3" height="16" fill="#003580" />
          <rect y="6.5" width="24" height="3" fill="#003580" />
        </svg>
      )
    case 'sv':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#006aa7" />
          <rect x="6.5" width="3" height="16" fill="#fecc00" />
          <rect y="6.5" width="24" height="3" fill="#fecc00" />
        </svg>
      )
    case 'da':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#c60c30" />
          <rect x="6.5" width="2.8" height="16" fill="#fff" />
          <rect y="6.6" width="24" height="2.8" fill="#fff" />
        </svg>
      )
    case 'nb':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#ba0c2f" />
          <rect x="6" width="4" height="16" fill="#fff" />
          <rect y="6" width="24" height="4" fill="#fff" />
          <rect x="7" width="2" height="16" fill="#00205b" />
          <rect y="7" width="24" height="2" fill="#00205b" />
        </svg>
      )
    case 'cs':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs border border-gray-200">
          <rect y="0" width="24" height="8" fill="#fff" />
          <rect y="8" width="24" height="8" fill="#d7141a" />
          <polygon points="0,0 11,8 0,16" fill="#11457e" />
        </svg>
      )
    case 'uk':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="8" fill="#005bbb" />
          <rect y="8" width="24" height="8" fill="#ffd500" />
        </svg>
      )
    case 'bg':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#fff" />
          <rect y="5.34" width="24" height="5.33" fill="#00966e" />
          <rect y="10.67" width="24" height="5.33" fill="#d62612" />
        </svg>
      )
    case 'sr':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#c6363c" />
          <rect y="5.34" width="24" height="5.33" fill="#0c4076" />
          <rect y="10.67" width="24" height="5.33" fill="#fff" />
        </svg>
      )
    case 'sk':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#fff" />
          <rect y="5.34" width="24" height="5.33" fill="#0b4ea2" />
          <rect y="10.67" width="24" height="5.33" fill="#ee1c25" />
        </svg>
      )
    case 'hr':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#ff0000" />
          <rect y="5.34" width="24" height="5.33" fill="#fff" />
          <rect y="10.67" width="24" height="5.33" fill="#171796" />
        </svg>
      )
    case 'sl':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#fff" />
          <rect y="5.34" width="24" height="5.33" fill="#005da4" />
          <rect y="10.67" width="24" height="5.33" fill="#ed1c24" />
        </svg>
      )
    case 'lv':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="6.4" fill="#9e3039" />
          <rect y="6.4" width="24" height="3.2" fill="#fff" />
          <rect y="9.6" width="24" height="6.4" fill="#9e3039" />
        </svg>
      )
    case 'lt':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#fdb913" />
          <rect y="5.34" width="24" height="5.33" fill="#006a44" />
          <rect y="10.67" width="24" height="5.33" fill="#c1272d" />
        </svg>
      )
    case 'et':
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect y="0" width="24" height="5.34" fill="#0072ce" />
          <rect y="5.34" width="24" height="5.33" fill="#000" />
          <rect y="10.67" width="24" height="5.33" fill="#fff" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 16" className="w-5 h-3.5 rounded-[2px] shrink-0 shadow-xs">
          <rect width="24" height="16" fill="#012169" />
          <path d="M12 0V16M0 8H24" stroke="#fff" strokeWidth="3.5" />
          <path d="M12 0V16M0 8H24" stroke="#c8102e" strokeWidth="2" />
        </svg>
      )
  }
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'zh-TW', label: '繁體中文', flag: <FlagIcon code="zh-TW" /> },
  { code: 'en', label: 'English', flag: <FlagIcon code="en" /> },
  { code: 'de', label: 'Deutsch', flag: <FlagIcon code="de" /> },
  { code: 'fr', label: 'Français', flag: <FlagIcon code="fr" /> },
  { code: 'ja', label: '日本語', flag: <FlagIcon code="ja" /> },
  { code: 'es', label: 'español', flag: <FlagIcon code="es" /> },
  { code: 'vi', label: 'Tiếng Việt', flag: <FlagIcon code="vi" /> },
  { code: 'th', label: 'ภาษาไทย', flag: <FlagIcon code="th" /> },
  { code: 'ko', label: '한국어', flag: <FlagIcon code="ko" /> },
  { code: 'tr', label: 'Türk', flag: <FlagIcon code="tr" /> },
  { code: 'pt', label: 'Português', flag: <FlagIcon code="pt" /> },
  { code: 'ru', label: 'Русский', flag: <FlagIcon code="ru" /> },
  { code: 'id', label: 'bahasa Indonesia', flag: <FlagIcon code="id" /> },
  { code: 'ar', label: 'عربي', flag: <FlagIcon code="ar" /> },
  { code: 'it', label: 'italiano', flag: <FlagIcon code="it" /> },
  { code: 'pl', label: 'Polski', flag: <FlagIcon code="pl" /> },
  { code: 'ro', label: 'Română', flag: <FlagIcon code="ro" /> },
  { code: 'hu', label: 'Magyar', flag: <FlagIcon code="hu" /> },
  { code: 'el', label: 'Ελληνικά', flag: <FlagIcon code="el" /> },
  { code: 'nl', label: 'Nederlands', flag: <FlagIcon code="nl" /> },
  { code: 'fi', label: 'Suomi', flag: <FlagIcon code="fi" /> },
  { code: 'sv', label: 'Svenska', flag: <FlagIcon code="sv" /> },
  { code: 'da', label: 'Dansk', flag: <FlagIcon code="da" /> },
  { code: 'nb', label: 'Norsk', flag: <FlagIcon code="nb" /> },
  { code: 'cs', label: 'Čeština', flag: <FlagIcon code="cs" /> },
  { code: 'uk', label: 'Українська', flag: <FlagIcon code="uk" /> },
  { code: 'bg', label: 'Български', flag: <FlagIcon code="bg" /> },
  { code: 'sr', label: 'Srpski', flag: <FlagIcon code="sr" /> },
  { code: 'sk', label: 'Slovenčina', flag: <FlagIcon code="sk" /> },
  { code: 'hr', label: 'Hrvatski', flag: <FlagIcon code="hr" /> },
  { code: 'sl', label: 'Slovenščina', flag: <FlagIcon code="sl" /> },
  { code: 'lv', label: 'Latviešu', flag: <FlagIcon code="lv" /> },
  { code: 'lt', label: 'Lietuvių', flag: <FlagIcon code="lt" /> },
  { code: 'et', label: 'Eesti', flag: <FlagIcon code="et" /> },
]

const BASE_EN: Record<string, string> = {
  searchPlaceholder: 'Enter shop ID or shop name...',
  message: 'Message',
  explore: 'EXPLORE',
  management: 'Management',
  shop: 'Shop',
  service: 'Service',
  aboutUs: 'About us',
  featuredProducts: 'FEATURED PRODUCTS',
  home: 'Home',
  classification: 'Classification',
  cart: 'Cart',
  street: 'Street',
  mine: 'Mine',
  myOrder: 'My Order',
  order: 'Order',
  payment: 'Payment',
  shipment: 'Shipment',
  delivery: 'Delivery',
  review: 'Review',
  refund: 'Refund',
  myWallet: 'My Wallet',
  wallet: 'Wallet',
  balance: 'balance',
  essentialTools: 'Essential tools',
  more: 'More',
  address: 'Address',
  apply: 'Apply',
  verified: 'Verified',
  customerService: 'Customer Service',
  wholesale: 'Wholesale',
  storeDetails: 'Store details',
  goods: 'Goods',
  storeNews: 'Store news',
  loginPassword: 'Login password',
  paymentPassword: 'Payment password',
  signOut: 'Sign out',
  ordinaryMember: 'Ordinary member',
  collection: 'Collection',
  coupon: 'Coupon',
  shopCollection: 'Shop Collection',
  browse: 'Browse',
  messages: 'Messages',
  chat: 'Chat',
  list: 'List',
  typeMessage: 'Type a message...',
  noOrdersYet: 'No orders yet',
  browseProducts: 'Browse Products',
  received: 'Received',
  confirmed: 'Confirmed',
  confirmOrder: 'Confirm Order',
  contactBuyer: 'Contact Buyer',
  contactMerchant: 'Contact Merchant',
  deposit: 'Deposit',
  withdraw: 'Withdraw',
  recharge: 'Recharge',
  depositAmount: 'Deposit Amount',
  enterAmount: 'Enter amount',
  selectNetwork: 'Select Network / Method',
  walletAddress: 'Wallet Address',
  copyAddress: 'Copy Address',
  copied: 'Copied',
  uploadReceipt: 'Upload Payment Receipt / Screenshot',
  submitDeposit: 'Submit Deposit',
  depositHistory: 'Deposit History',
  transactionHistory: 'Transaction History',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  wholesaleCenter: 'Wholesale Center',
  wholesaleMarket: 'Wholesale Market',
  wholesalePrice: 'Wholesale Price',
  retailPrice: 'Retail Price',
  profitMargin: 'Profit',
  addToShop: 'Add to My Shop',
  addedToShop: 'Added to Shop',
  allCategories: 'All Categories',
  searchWholesale: 'Search wholesale products...',
  minOrderQty: 'Min. Order',
  bulkDiscount: 'Bulk Discount',
  applyForMerchant: 'Apply for Merchant',
  merchantVerified: 'Merchant Verified',
  shopLogo: 'shop logo',
  businessName: 'Business Name',
  contact: 'contact',
  idNumber: 'ID number',
  invitationCode: 'Invitation code',
  idCard: 'ID card',
  idCardFront: 'ID card front photo',
  idCardBack: 'Reverse photo of ID card',
  merchantClassification: 'Merchant classification',
  submit: 'submit',
  allOrders: 'All Orders',
  pendingPayment: 'Pending Payment',
  pendingShipment: 'Pending Shipment',
  pendingDelivery: 'Pending Delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
  orderNumber: 'Order No.',
  totalAmount: 'Total Amount',
  noMessagesYet: 'No messages yet',
  sendMessage: 'Send',
  online: 'Online',
  offline: 'Offline',
  // Merchant Sales Center Keys (matching reference image)
  merchantSalesCenter: 'Merchant Sales Center',
  shopNameLabel: 'shop name:',
  accountBalanceLabel: 'Account Balance:',
  followQuantity: 'Follow quantity',
  orderToday: 'Order today',
  cumulativeOrderVolume: 'Cumulative order volume',
  productsLabel: 'Products',
  totalSalesToday: 'Total sales today',
  totalSales: 'Total sales',
  todaysProfit: "Today's Profit",
  salesProfit: 'sales profit',
}

const TRANSLATIONS: Record<string, Record<string, string>> = {
  en: BASE_EN,
  'zh-TW': {
    ...BASE_EN,
    searchPlaceholder: '輸入商店 ID 或商店名稱...',
    message: '訊息',
    explore: '探索',
    management: '管理',
    shop: '商店',
    service: '客服',
    aboutUs: '關於我們',
    featuredProducts: '精選商品',
    home: '首頁',
    classification: '分類',
    cart: '購物車',
    street: '逛街',
    mine: '我的',
    myOrder: '我的訂單',
    order: '訂單',
    payment: '待付款',
    shipment: '待發貨',
    delivery: '待收貨',
    review: '待評價',
    refund: '退款/售後',
    myWallet: '我的錢包',
    wallet: '錢包',
    balance: '餘額',
    essentialTools: '常用工具',
    more: '更多',
    address: '收貨地址',
    apply: '申請入駐',
    verified: '已認證',
    customerService: '聯繫客服',
    wholesale: '批發市場',
    storeDetails: '店鋪詳情',
    goods: '商品管理',
    storeNews: '店鋪消息',
    loginPassword: '登錄密碼',
    paymentPassword: '支付密碼',
    signOut: '退出登錄',
    ordinaryMember: '普通會員',
    collection: '收藏',
    coupon: '優惠券',
    shopCollection: '關注店鋪',
    browse: '瀏覽記錄',
    messages: '消息中心',
    chat: '聊天',
    list: '列表',
    typeMessage: '輸入訊息...',
    noOrdersYet: '暫無訂單',
    browseProducts: '瀏覽商品',
    received: '已收貨',
    confirmed: '已確認',
    confirmOrder: '確認訂單',
    contactBuyer: '聯繫買家',
    contactMerchant: '聯繫商家',
    deposit: '充值 / 存款',
    withdraw: '提現',
    recharge: '立即充值',
    depositAmount: '充值金額',
    enterAmount: '請輸入金額',
    selectNetwork: '選擇網絡 / 支付方式',
    walletAddress: '錢包地址',
    copyAddress: '複製地址',
    copied: '已複製',
    uploadReceipt: '上傳付款憑證 / 截圖',
    submitDeposit: '提交充值',
    depositHistory: '充值記錄',
    transactionHistory: '交易記錄',
    pending: '審核中',
    approved: '已通過',
    rejected: '已拒絕',
    wholesaleCenter: '批發中心',
    wholesaleMarket: '批發市場',
    wholesalePrice: '批發價',
    retailPrice: '零售價',
    profitMargin: '利潤',
    addToShop: '上架到店鋪',
    addedToShop: '已上架',
    allCategories: '全部分類',
    searchWholesale: '搜索批發商品...',
    minOrderQty: '起訂量',
    bulkDiscount: '批發優惠',
    applyForMerchant: '申請成為商家',
    merchantVerified: '商家已認證',
    shopLogo: '店鋪 Logo',
    businessName: '企業名稱',
    contact: '聯繫方式',
    idNumber: '證件號碼',
    invitationCode: '邀請碼',
    idCard: '身份證件',
    idCardFront: '身份證正面照',
    idCardBack: '身份證反面照',
    merchantClassification: '商家分類',
    submit: '提交',
    allOrders: '全部訂單',
    pendingPayment: '待付款',
    pendingShipment: '待發貨',
    pendingDelivery: '待收貨',
    completed: '已完成',
    cancelled: '已取消',
    orderNumber: '訂單編號',
    totalAmount: '合計金額',
    noMessagesYet: '暫無消息',
    sendMessage: '發送',
    online: '在線',
    offline: '離線',
    merchantSalesCenter: '商家銷售中心',
    shopNameLabel: '店鋪名稱:',
    accountBalanceLabel: '賬戶餘額:',
    followQuantity: '關注數量',
    orderToday: '今日訂單',
    cumulativeOrderVolume: '累計訂單量',
    productsLabel: '商品數量',
    totalSalesToday: '今日銷售額',
    totalSales: '總銷售額',
    todaysProfit: '今日利潤',
    salesProfit: '銷售利潤',
  },
  de: {
    ...BASE_EN,
    searchPlaceholder: 'Shop-ID oder Shop-Namen eingeben...',
    message: 'Nachricht',
    explore: 'ENTDECKEN',
    management: 'Verwaltung',
    shop: 'Shop',
    service: 'Service',
    aboutUs: 'Über uns',
    featuredProducts: 'AUSGEWÄHLTE PRODUKTE',
    home: 'Start',
    classification: 'Kategorien',
    cart: 'Warenkorb',
    street: 'Markt',
    mine: 'Mein Konto',
    myOrder: 'Meine Bestellung',
    order: 'Bestellung',
    payment: 'Zahlung',
    shipment: 'Versand',
    delivery: 'Lieferung',
    review: 'Bewertung',
    refund: 'Erstattung',
    myWallet: 'Mein Guthaben',
    wallet: 'Wallet',
    balance: 'Guthaben',
    essentialTools: 'Wichtige Tools',
    more: 'Mehr',
    address: 'Adresse',
    apply: 'Bewerben',
    verified: 'Verifiziert',
    customerService: 'Kundenservice',
    wholesale: 'Großhandel',
    storeDetails: 'Shop-Details',
    goods: 'Waren',
    storeNews: 'Shop-News',
    loginPassword: 'Login-Passwort',
    paymentPassword: 'Zahlungspasswort',
    signOut: 'Abmelden',
    applyForMerchant: 'Als Händler bewerben',
    merchantVerified: 'Händler verifiziert',
    shopLogo: 'Shop-Logo',
    businessName: 'Unternehmensname',
    contact: 'Kontakt',
    idNumber: 'Ausweisnummer',
    invitationCode: 'Einladungscode',
    idCard: 'Ausweis',
    idCardFront: 'Ausweis Vorderseite',
    idCardBack: 'Ausweis Rückseite',
    merchantClassification: 'Händlerkategorie',
    submit: 'Absenden',
    merchantSalesCenter: 'Händler-Verkaufszentrum',
    shopNameLabel: 'Shop-Name:',
    accountBalanceLabel: 'Kontostand:',
    followQuantity: 'Follower-Anzahl',
    orderToday: 'Bestellungen heute',
    cumulativeOrderVolume: 'Gesamtbestellvolumen',
    productsLabel: 'Produkte',
    totalSalesToday: 'Heutiger Umsatz',
    totalSales: 'Gesamtumsatz',
    todaysProfit: 'Heutiger Gewinn',
    salesProfit: 'Verkaufsgewinn',
  },
  fr: {
    ...BASE_EN,
    searchPlaceholder: 'Entrez l’ID ou le nom de la boutique...',
    message: 'Message',
    explore: 'EXPLORER',
    management: 'Gestion',
    shop: 'Boutique',
    service: 'Service',
    aboutUs: 'À propos',
    featuredProducts: 'PRODUITS VEDETTES',
    home: 'Accueil',
    classification: 'Catégories',
    cart: 'Panier',
    street: 'Rue',
    mine: 'Moi',
    myOrder: 'Mes Commandes',
    order: 'Commande',
    payment: 'Paiement',
    shipment: 'Expédition',
    delivery: 'Livraison',
    review: 'Avis',
    refund: 'Remboursement',
    myWallet: 'Mon Portefeuille',
    wallet: 'Portefeuille',
    balance: 'solde',
    essentialTools: 'Outils essentiels',
    more: 'Plus',
    address: 'Adresse',
    apply: 'Postuler',
    verified: 'Vérifié',
    customerService: 'Service client',
    wholesale: 'Grossiste',
    storeDetails: 'Détails boutique',
    goods: 'Produits',
    storeNews: 'Actus boutique',
    loginPassword: 'Mot de passe',
    paymentPassword: 'Code paiement',
    signOut: 'Déconnexion',
    applyForMerchant: 'Devenir marchand',
    merchantVerified: 'Marchand vérifié',
    shopLogo: 'Logo boutique',
    businessName: 'Nom commercial',
    contact: 'Contact',
    idNumber: 'Numéro d’identité',
    invitationCode: 'Code d’invitation',
    idCard: 'Carte d’identité',
    idCardFront: 'Recto carte d’identité',
    idCardBack: 'Verso carte d’identité',
    merchantClassification: 'Catégorie marchand',
    submit: 'Soumettre',
    merchantSalesCenter: 'Centre des ventes marchand',
    shopNameLabel: 'Nom de la boutique :',
    accountBalanceLabel: 'Solde du compte :',
    followQuantity: 'Abonnés',
    orderToday: 'Commandes du jour',
    cumulativeOrderVolume: 'Volume total commandes',
    productsLabel: 'Produits',
    totalSalesToday: 'Ventes du jour',
    totalSales: 'Ventes totales',
    todaysProfit: 'Profit du jour',
    salesProfit: 'Profit des ventes',
  },
  ja: {
    ...BASE_EN,
    searchPlaceholder: 'ショップIDまたはショップ名を入力...',
    message: 'メッセージ',
    explore: '探す',
    management: '管理',
    shop: 'ショップ',
    service: 'サポート',
    aboutUs: '会社概要',
    featuredProducts: 'おすすめ商品',
    home: 'ホーム',
    classification: '分類',
    cart: 'カート',
    street: 'ストリート',
    mine: 'マイページ',
    myOrder: '注文一覧',
    order: '注文',
    payment: '支払い',
    shipment: '発送中',
    delivery: '配達完了',
    review: 'レビュー',
    refund: '返金',
    myWallet: 'ウォレット',
    wallet: '財布',
    balance: '残高',
    essentialTools: '便利ツール',
    more: 'もっと見る',
    address: '住所',
    apply: '申請',
    verified: '認証済',
    customerService: 'カスタマー',
    wholesale: '卸売',
    storeDetails: '店舗詳細',
    goods: '商品管理',
    storeNews: 'お知らせ',
    loginPassword: 'ログインPW',
    paymentPassword: '決済PW',
    signOut: 'ログアウト',
    applyForMerchant: '出店申請',
    merchantVerified: '認証済み加盟店',
    shopLogo: 'ショップロゴ',
    businessName: '屋号・会社名',
    contact: '連絡先',
    idNumber: '身分証番号',
    invitationCode: '招待コード',
    idCard: '身分証明書',
    idCardFront: '身分証明書（表面）',
    idCardBack: '身分証明書（裏面）',
    merchantClassification: '加盟店区分',
    submit: '送信',
    merchantSalesCenter: 'マーチャント販売センター',
    shopNameLabel: 'ショップ名:',
    accountBalanceLabel: '口座残高:',
    followQuantity: 'フォロワー数',
    orderToday: '本日の注文',
    cumulativeOrderVolume: '累計注文数',
    productsLabel: '商品数',
    totalSalesToday: '本日の売上',
    totalSales: '総売上',
    todaysProfit: '本日の利益',
    salesProfit: '販売利益',
  },
  es: {
    ...BASE_EN,
    searchPlaceholder: 'Ingrese ID o nombre de tienda...',
    message: 'Mensaje',
    explore: 'EXPLORAR',
    management: 'Gestión',
    shop: 'Tienda',
    service: 'Servicio',
    aboutUs: 'Nosotros',
    featuredProducts: 'PRODUCTOS DESTACADOS',
    home: 'Inicio',
    classification: 'Categorías',
    cart: 'Carrito',
    street: 'Calle',
    mine: 'Yo',
    myOrder: 'Mis Pedidos',
    order: 'Pedido',
    payment: 'Pago',
    shipment: 'Envío',
    delivery: 'Entrega',
    review: 'Reseña',
    refund: 'Reembolso',
    myWallet: 'Mi Billetera',
    wallet: 'Billetera',
    balance: 'saldo',
    essentialTools: 'Herramientas',
    more: 'Más',
    address: 'Dirección',
    apply: 'Solicitar',
    verified: 'Verificado',
    customerService: 'Atención',
    wholesale: 'Mayorista',
    storeDetails: 'Detalles tienda',
    goods: 'Productos',
    storeNews: 'Noticias',
    loginPassword: 'Contraseña',
    paymentPassword: 'Clave de pago',
    signOut: 'Cerrar sesión',
    applyForMerchant: 'Solicitar ser comerciante',
    merchantVerified: 'Comerciante verificado',
    shopLogo: 'Logo de tienda',
    businessName: 'Nombre comercial',
    contact: 'Contacto',
    idNumber: 'Número de ID',
    invitationCode: 'Código de invitación',
    idCard: 'Documento de identidad',
    idCardFront: 'Foto frontal del documento',
    idCardBack: 'Foto reverso del documento',
    merchantClassification: 'Clasificación de comerciante',
    submit: 'Enviar',
    merchantSalesCenter: 'Centro de Ventas del Comerciante',
    shopNameLabel: 'nombre de tienda:',
    accountBalanceLabel: 'Saldo de cuenta:',
    followQuantity: 'Seguidores',
    orderToday: 'Pedidos hoy',
    cumulativeOrderVolume: 'Volumen acumulado de pedidos',
    productsLabel: 'Productos',
    totalSalesToday: 'Ventas de hoy',
    totalSales: 'Ventas totales',
    todaysProfit: 'Ganancia de hoy',
    salesProfit: 'ganancia por ventas',
  },
  vi: {
    ...BASE_EN,
    searchPlaceholder: 'Nhập ID hoặc tên cửa hàng...',
    message: 'Tin nhắn',
    explore: 'KHÁM PHÁ',
    management: 'Quản lý',
    shop: 'Cửa hàng',
    service: 'Dịch vụ',
    aboutUs: 'Về chúng tôi',
    featuredProducts: 'SẢN PHẨM NỔI BẬT',
    home: 'Trang chủ',
    classification: 'Danh mục',
    cart: 'Giỏ hàng',
    street: 'Dạo phố',
    mine: 'Của tôi',
    myOrder: 'Đơn hàng của tôi',
    order: 'Đơn hàng',
    payment: 'Thanh toán',
    shipment: 'Vận chuyển',
    delivery: 'Đã giao',
    review: 'Đánh giá',
    refund: 'Hoàn tiền',
    myWallet: 'Ví của tôi',
    wallet: 'Ví',
    balance: 'số dư',
    essentialTools: 'Tiện ích',
    more: 'Thêm',
    address: 'Địa chỉ',
    apply: 'Đăng ký',
    verified: 'Đã xác minh',
    customerService: 'CSKH',
    wholesale: 'Bán sỉ',
    storeDetails: 'Chi tiết shop',
    goods: 'Hàng hóa',
    storeNews: 'Tin cửa hàng',
    loginPassword: 'Mật khẩu',
    paymentPassword: 'MK thanh toán',
    signOut: 'Đăng xuất',
    applyForMerchant: 'Đăng ký làm người bán',
    merchantVerified: 'Đã xác minh người bán',
    shopLogo: 'Logo cửa hàng',
    businessName: 'Tên doanh nghiệp',
    contact: 'Liên hệ',
    idNumber: 'Số giấy tờ',
    invitationCode: 'Mã mời',
    idCard: 'Giấy tờ tùy thân',
    idCardFront: 'Ảnh mặt trước CCCD/CMND',
    idCardBack: 'Ảnh mặt sau CCCD/CMND',
    merchantClassification: 'Phân loại người bán',
    submit: 'Gửi',
    merchantSalesCenter: 'Trung tâm bán hàng',
    shopNameLabel: 'tên cửa hàng:',
    accountBalanceLabel: 'Số dư tài khoản:',
    followQuantity: 'Số người theo dõi',
    orderToday: 'Đơn hôm nay',
    cumulativeOrderVolume: 'Tổng sản lượng đơn',
    productsLabel: 'Sản phẩm',
    totalSalesToday: 'Doanh số hôm nay',
    totalSales: 'Tổng doanh số',
    todaysProfit: 'Lợi nhuận hôm nay',
    salesProfit: 'lợi nhuận bán hàng',
  },
  th: {
    ...BASE_EN,
    searchPlaceholder: 'กรอกรหัสร้านหรือชื่อร้าน...',
    message: 'ข้อความ',
    explore: 'สำรวจ',
    management: 'จัดการ',
    shop: 'ร้านค้า',
    service: 'บริการ',
    aboutUs: 'เกี่ยวกับเรา',
    featuredProducts: 'สินค้าแนะนำ',
    home: 'หน้าหลัก',
    classification: 'หมวดหมู่',
    cart: 'ตะกร้า',
    street: 'สตรีท',
    mine: 'ฉัน',
    myOrder: 'คำสั่งซื้อของฉัน',
    order: 'คำสั่งซื้อ',
    payment: 'รอชำระ',
    shipment: 'จัดส่ง',
    delivery: 'สำเร็จ',
    review: 'รีวิว',
    refund: 'คืนเงิน',
    myWallet: 'กระเป๋าเงิน',
    wallet: 'กระเป๋า',
    balance: 'ยอดคงเหลือ',
    essentialTools: 'เครื่องมือหลัก',
    more: 'เพิ่มเติม',
    address: 'ที่อยู่',
    apply: 'สมัคร',
    verified: 'ยืนยันแล้ว',
    customerService: 'ฝ่ายบริการ',
    wholesale: 'ขายส่ง',
    storeDetails: 'ข้อมูลร้าน',
    goods: 'สินค้า',
    storeNews: 'ข่าวสารร้าน',
    loginPassword: 'รหัสผ่าน',
    paymentPassword: 'รหัสชำระเงิน',
    signOut: 'ออกจากระบบ',
    applyForMerchant: 'สมัครเป็นผู้ขาย',
    merchantVerified: 'ยืนยันตัวตนผู้ขายแล้ว',
    shopLogo: 'โลโก้ร้านค้า',
    businessName: 'ชื่อธุรกิจ',
    contact: 'ข้อมูลติดต่อ',
    idNumber: 'เลขบัตรประจำตัว',
    invitationCode: 'รหัสคำเชิญ',
    idCard: 'บัตรประจำตัว',
    idCardFront: 'รูปบัตรด้านหน้า',
    idCardBack: 'รูปบัตรด้านหลัง',
    merchantClassification: 'ประเภทผู้ขาย',
    submit: 'ส่งข้อมูล',
    merchantSalesCenter: 'ศูนย์การขายผู้ค้า',
    shopNameLabel: 'ชื่อร้าน:',
    accountBalanceLabel: 'ยอดคงเหลือบัญชี:',
    followQuantity: 'จำนวนผู้ติดตาม',
    orderToday: 'คำสั่งซื้อวันนี้',
    cumulativeOrderVolume: 'ปริมาณคำสั่งซื้อสะสม',
    productsLabel: 'สินค้า',
    totalSalesToday: 'ยอดขายวันนี้',
    totalSales: 'ยอดขายทั้งหมด',
    todaysProfit: 'กำไรวันนี้',
    salesProfit: 'กำไรจากการขาย',
  },
  ko: {
    ...BASE_EN,
    searchPlaceholder: '상점 ID 또는 상점명 입력...',
    message: '메시지',
    explore: '탐색',
    management: '관리',
    shop: '상점',
    service: '고객센터',
    aboutUs: '소개',
    featuredProducts: '추천 상품',
    home: '홈',
    classification: '분류',
    cart: '장바구니',
    street: '스트리트',
    mine: '마이',
    myOrder: '내 주문',
    order: '주문',
    payment: '결제',
    shipment: '배송중',
    delivery: '배송완료',
    review: '리뷰',
    refund: '환불',
    myWallet: '내 지갑',
    wallet: '지갑',
    balance: '잔액',
    essentialTools: '필수 도구',
    more: '더보기',
    address: '주소',
    apply: '신청',
    verified: '인증됨',
    customerService: '고객지원',
    wholesale: '도매',
    storeDetails: '상점 정보',
    goods: '상품',
    storeNews: '상점 소식',
    loginPassword: '로그인 PW',
    paymentPassword: '결제 PW',
    signOut: '로그아웃',
    applyForMerchant: '판매자 신청',
    merchantVerified: '판매자 인증 완료',
    shopLogo: '상점 로고',
    businessName: '상호명',
    contact: '연락처',
    idNumber: '신분증 번호',
    invitationCode: '초대 코드',
    idCard: '신분증',
    idCardFront: '신분증 앞면 사진',
    idCardBack: '신분증 뒷면 사진',
    merchantClassification: '판매자 분류',
    submit: '제출',
    merchantSalesCenter: '판매자 영업 센터',
    shopNameLabel: '상점명:',
    accountBalanceLabel: '계좌 잔액:',
    followQuantity: '팔로워 수',
    orderToday: '오늘 주문',
    cumulativeOrderVolume: '누적 주문량',
    productsLabel: '상품',
    totalSalesToday: '오늘 매출',
    totalSales: '총 매출',
    todaysProfit: '오늘 수익',
    salesProfit: '판매 수익',
  },
  ar: {
    ...BASE_EN,
    searchPlaceholder: 'أدخل معرف المتجر أو اسمه...',
    message: 'رسالة',
    explore: 'استكشف',
    management: 'الإدارة',
    shop: 'المتجر',
    service: 'الخدمة',
    aboutUs: 'من نحن',
    featuredProducts: 'منتجات مميزة',
    home: 'الرئيسية',
    classification: 'التصنيفات',
    cart: 'السلة',
    street: 'المتاجر',
    mine: 'حسابي',
    myOrder: 'طلباتي',
    order: 'طلب',
    payment: 'الدفع',
    shipment: 'الشحن',
    delivery: 'التسليم',
    review: 'التقييم',
    refund: 'استرداد',
    myWallet: 'محفظتي',
    wallet: 'المحفظة',
    balance: 'الرصيد',
    essentialTools: 'الأدوات الأساسية',
    more: 'المزيد',
    address: 'العنوان',
    apply: 'تقديم',
    verified: 'موثق',
    customerService: 'خدمة العملاء',
    wholesale: 'الجملة',
    storeDetails: 'تفاصيل المتجر',
    goods: 'المنتجات',
    storeNews: 'أخبار المتجر',
    loginPassword: 'كلمة المرور',
    paymentPassword: 'رمز الدفع',
    signOut: 'تسجيل الخروج',
    applyForMerchant: 'التقديم كتاجر',
    merchantVerified: 'تم التحقق من التاجر',
    shopLogo: 'شعار المتجر',
    businessName: 'اسم النشاط التجاري',
    contact: 'جهة الاتصال',
    idNumber: 'رقم الهوية',
    invitationCode: 'رمز الدعوة',
    idCard: 'بطاقة الهوية',
    idCardFront: 'صورة وجه الهوية',
    idCardBack: 'صورة ظهر الهوية',
    merchantClassification: 'تصنيف التاجر',
    submit: 'إرسال',
    merchantSalesCenter: 'مركز مبيعات التاجر',
    shopNameLabel: 'اسم المتجر:',
    accountBalanceLabel: 'رصيد الحساب:',
    followQuantity: 'عدد المتابعين',
    orderToday: 'طلبات اليوم',
    cumulativeOrderVolume: 'إجمالي حجم الطلبات',
    productsLabel: 'المنتجات',
    totalSalesToday: 'مبيعات اليوم',
    totalSales: 'إجمالي المبيعات',
    todaysProfit: 'ربح اليوم',
    salesProfit: 'ربح المبيعات',
  },
}

interface LanguageContextValue {
  langCode: string
  currentLang: LanguageOption
  setLangCode: (code: string) => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  langCode: 'en',
  currentLang: LANGUAGE_OPTIONS[1],
  setLangCode: () => {},
  t: (key: string) => BASE_EN[key] || key,
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [langCode, setLangCodeState] = useState<string>('en')

  useEffect(() => {
    try {
      const saved = localStorage.getItem('platform_lang_code')
      if (saved && LANGUAGE_OPTIONS.some((l) => l.code === saved)) {
        setLangCodeState(saved)
      }
    } catch {
      // ignore storage error
    }
  }, [])

  const setLangCode = (code: string) => {
    setLangCodeState(code)
    try {
      localStorage.setItem('platform_lang_code', code)
    } catch {
      // ignore storage error
    }
  }

  const currentLang =
    LANGUAGE_OPTIONS.find((l) => l.code === langCode) || LANGUAGE_OPTIONS[1]

  const t = (key: string): string => {
    return TRANSLATIONS[langCode]?.[key] || BASE_EN[key] || key
  }

  return (
    <LanguageContext.Provider value={{ langCode, currentLang, setLangCode, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}