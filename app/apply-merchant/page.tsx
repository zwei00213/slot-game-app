'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useLanguage } from '@/lib/i18n'
import { ChevronLeft, Image as ImageIcon, Loader2, CheckCircle2, Clock, AlertCircle } from 'lucide-react'

const ADMIN_INVITATION_CODE = 'AMZ1994'

export default function ApplyMerchantPage() {
  const router = useRouter()
  const { t } = useLanguage()

  const [userId, setUserId] = useState<string | null>(null)
  const [existingApp, setExistingApp] = useState<any>(null)

  const [shopLogoPreview, setShopLogoPreview] = useState<string>('')
  const [shopLogoUrl, setShopLogoUrl] = useState<string>('')

  const [businessName, setBusinessName] = useState('')
  const [contact, setContact] = useState('')
  const [idNumber, setIdNumber] = useState('')
  const [invitationCode, setInvitationCode] = useState('')

  const [idFrontPreview, setIdFrontPreview] = useState<string>('')
  const [idFrontUrl, setIdFrontUrl] = useState<string>('')

  const [idBackPreview, setIdBackPreview] = useState<string>('')
  const [idBackUrl, setIdBackUrl] = useState<string>('')

  const [merchantClassification, setMerchantClassification] = useState('')
  const [address, setAddress] = useState('')

  const [uploadingField, setUploadingField] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        router.replace('/login')
        return
      }
      setUserId(session.user.id)

      const { data: appRow } = await supabase
        .from('merchant_applications')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (appRow) {
        setExistingApp(appRow)
        setBusinessName(appRow.business_name || '')
        setContact(appRow.contact || '')
        setIdNumber(appRow.id_number || '')
        setInvitationCode(appRow.invitation_code || '')
        setMerchantClassification(appRow.merchant_classification || '')
        setAddress(appRow.address || '')
        if (appRow.shop_logo_url) {
          setShopLogoUrl(appRow.shop_logo_url)
          setShopLogoPreview(appRow.shop_logo_url)
        }
        if (appRow.id_card_front_url) {
          setIdFrontUrl(appRow.id_card_front_url)
          setIdFrontPreview(appRow.id_card_front_url)
        }
        if (appRow.id_card_back_url) {
          setIdBackUrl(appRow.id_card_back_url)
          setIdBackPreview(appRow.id_card_back_url)
        }
      }
    }
    loadData()
  }, [router])

  const uploadImageFile = async (
    file: File,
    folder: string,
    onPreview: (url: string) => void,
    onUploaded: (url: string) => void,
    fieldKey: string
  ) => {
    const localUrl = URL.createObjectURL(file)
    onPreview(localUrl)
    setUploadingField(fieldKey)
    setMessage('')
    setIsError(false)

    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `merchant/${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`

      let bucket = 'chat-images'
      let { error } = await supabase.storage.from(bucket).upload(path, file)
      if (error) {
        bucket = 'products'
        const retry = await supabase.storage.from(bucket).upload(path, file)
        if (retry.error) throw retry.error
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(path)
      onUploaded(data.publicUrl)
    } catch (err: any) {
      setIsError(true)
      setMessage('Image upload failed: ' + (err.message || 'Upload failed'))
    } finally {
      setUploadingField(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return

    if (!businessName.trim() || !contact.trim() || !idNumber.trim() || !merchantClassification.trim() || !address.trim()) {
      setIsError(true)
      setMessage('Please fill in all required fields.')
      return
    }

    if (!invitationCode.trim()) {
      setIsError(true)
      setMessage('Please enter the invitation code.')
      return
    }

    if (invitationCode.trim().toUpperCase() !== ADMIN_INVITATION_CODE.toUpperCase()) {
      setIsError(true)
      setMessage('Invalid invitation code. Please enter a valid invitation code.')
      return
    }

    setSubmitting(true)
    setMessage('')
    setIsError(false)

    try {
      const payload = {
        user_id: userId,
        shop_logo_url: shopLogoUrl || null,
        business_name: businessName.trim(),
        contact: contact.trim(),
        id_number: idNumber.trim(),
        invitation_code: invitationCode.trim().toUpperCase(),
        id_card_front_url: idFrontUrl || null,
        id_card_back_url: idBackUrl || null,
        merchant_classification: merchantClassification.trim(),
        address: address.trim(),
        status: 'pending',
        updated_at: new Date().toISOString(),
      }

      if (existingApp?.id) {
        const { data, error } = await supabase
          .from('merchant_applications')
          .update(payload)
          .eq('id', existingApp.id)
          .select()
          .single()
        if (error) throw error
        setExistingApp(data)
      } else {
        const { data, error } = await supabase
          .from('merchant_applications')
          .insert([payload])
          .select()
          .single()
        if (error) throw error
        setExistingApp(data)
      }

      setIsError(false)
      setMessage(
        'Your application has been submitted. Once verified with the invitation code, you will become Verified and able to use Wholesale. It will be approved within a few minutes.'
      )
    } catch (err: any) {
      setIsError(true)
      setMessage('Submission failed: ' + (err.message || 'Submit failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-10 font-sans">
      <header className="bg-[#52b817] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-30">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 rounded-full hover:bg-white/15 transition"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-base font-bold tracking-wide">{t('applyForMerchant')}</h1>
        <div className="w-7" />
      </header>

      <form onSubmit={handleSubmit} className="divide-y divide-gray-100 text-xs">
        {existingApp?.status === 'approved' && (
          <div className="px-4 py-3 bg-emerald-50 text-emerald-700 flex items-center gap-2 font-semibold">
            <CheckCircle2 size={16} />
            <span>{t('merchantVerified')}</span>
          </div>
        )}
        {existingApp?.status === 'pending' && (
          <div className="px-4 py-3 bg-amber-50 text-amber-700 flex items-center gap-2 font-semibold">
            <Clock size={16} />
            <span>{t('pending')}</span>
          </div>
        )}

        <div className="px-4 py-4 flex items-center justify-between">
          <span className="font-bold text-gray-900">{t('shopLogo')}</span>
          <label className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden cursor-pointer border border-gray-200 relative">
            {uploadingField === 'logo' ? (
              <Loader2 size={20} className="animate-spin text-gray-500" />
            ) : shopLogoPreview ? (
              <img src={shopLogoPreview} alt="Shop Logo" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon size={24} className="text-gray-500" />
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  uploadImageFile(file, 'logos', setShopLogoPreview, setShopLogoUrl, 'logo')
                }
              }}
            />
          </label>
        </div>

        <div className="px-4 py-4 flex items-center gap-4">
          <label className="w-28 font-bold text-gray-900 shrink-0">{t('businessName')}</label>
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder={t('businessName')}
            className="flex-1 bg-transparent text-gray-800 placeholder-gray-300 focus:outline-none"
          />
        </div>

        <div className="px-4 py-4 flex items-center gap-4">
          <label className="w-28 font-bold text-gray-900 shrink-0">{t('contact')}</label>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={t('contact')}
            className="flex-1 bg-transparent text-gray-800 placeholder-gray-300 focus:outline-none"
          />
        </div>

        <div className="px-4 py-4 flex items-center gap-4">
          <label className="w-28 font-bold text-gray-900 shrink-0">{t('idNumber')}</label>
          <input
            type="text"
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
            placeholder={t('idNumber')}
            className="flex-1 bg-transparent text-gray-800 placeholder-gray-300 focus:outline-none"
          />
        </div>

        <div className="px-4 py-4 flex items-center gap-4">
          <label className="w-28 font-bold text-gray-900 shrink-0">{t('invitationCode')} *</label>
          <input
            type="text"
            value={invitationCode}
            onChange={(e) => setInvitationCode(e.target.value)}
            placeholder={t('invitationCode')}
            className="flex-1 bg-transparent text-gray-800 placeholder-gray-300 focus:outline-none font-mono"
          />
        </div>

        <div className="px-4 py-4 space-y-3">
          <div className="font-bold text-gray-900">{t('idCard')}</div>
          <div className="grid grid-cols-2 gap-3">
            <label className="rounded-lg overflow-hidden border border-blue-100 bg-[#e8f1fc] cursor-pointer flex flex-col">
              <div className="h-28 flex items-center justify-center p-2 relative">
                {uploadingField === 'front' ? (
                  <Loader2 size={22} className="animate-spin text-blue-600" />
                ) : idFrontPreview ? (
                  <img src={idFrontPreview} alt="ID Front" className="w-full h-full object-cover rounded" />
                ) : (
                  <div className="w-full h-full border border-dashed border-blue-300 rounded flex flex-col items-center justify-center text-blue-500 text-[11px] font-medium">
                    <span>FRONT ID</span>
                  </div>
                )}
              </div>
              <div className="bg-[#b7d4fa] text-[#2b6cb0] text-[11px] font-medium text-center py-1.5">
                {t('idCardFront')}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    uploadImageFile(file, 'id-front', setIdFrontPreview, setIdFrontUrl, 'front')
                  }
                }}
              />
            </label>

            <label className="rounded-lg overflow-hidden border border-blue-100 bg-[#e8f1fc] cursor-pointer flex flex-col">
              <div className="h-28 flex items-center justify-center p-2 relative">
                {uploadingField === 'back' ? (
                  <Loader2 size={22} className="animate-spin text-blue-600" />
                ) : idBackPreview ? (
                  <img src={idBackPreview} alt="ID Back" className="w-full h-full object-cover rounded" />
                ) : (
                  <div className="w-full h-full border border-dashed border-blue-300 rounded flex flex-col items-center justify-center text-blue-500 text-[11px] font-medium">
                    <span>REVERSE ID</span>
                  </div>
                )}
              </div>
              <div className="bg-[#b7d4fa] text-[#2b6cb0] text-[11px] font-medium text-center py-1.5">
                {t('idCardBack')}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    uploadImageFile(file, 'id-back', setIdBackPreview, setIdBackUrl, 'back')
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="px-4 py-4 flex items-center gap-4">
          <label className="w-28 font-bold text-gray-900 shrink-0">{t('merchantClassification')}</label>
          <select
            value={merchantClassification}
            onChange={(e) => setMerchantClassification(e.target.value)}
            className="flex-1 bg-transparent text-gray-800 focus:outline-none"
          >
            <option value="">{t('merchantClassification')}</option>
            <option value="Wholesale & General">Wholesale & General</option>
            <option value="Apparel & Fashion">Apparel & Fashion</option>
            <option value="Electronics & Accessories">Electronics & Accessories</option>
            <option value="Home & Living">Home & Living</option>
            <option value="Beauty & Personal Care">Beauty & Personal Care</option>
          </select>
        </div>

        <div className="px-4 py-4 space-y-2">
          <label className="block font-bold text-gray-900">{t('address')}</label>
          <textarea
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t('address')}
            className="w-full bg-transparent text-gray-800 placeholder-gray-300 focus:outline-none resize-none"
          />
        </div>

        {message && (
          <div
            className={`px-4 py-3 text-xs font-medium flex items-center gap-2 ${
              isError ? 'text-red-600 bg-red-50' : 'text-emerald-700 bg-emerald-50/70'
            }`}
          >
            {isError && <AlertCircle size={15} className="shrink-0" />}
            <span>{message}</span>
          </div>
        )}

        <div className="p-4 pt-6">
          <button
            type="submit"
            disabled={submitting || !!uploadingField}
            className="w-full bg-[#52b817] hover:bg-[#469f13] disabled:bg-gray-300 text-white font-semibold text-sm py-3 rounded-lg transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            <span>{submitting ? '...' : t('submit')}</span>
          </button>
        </div>
      </form>
    </div>
  )
}