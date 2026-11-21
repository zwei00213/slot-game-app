'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ChevronLeft } from 'lucide-react'

export default function LoginPasswordPage() {
  const router = useRouter()
  const [originalPassword, setOriginalPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleConfirmChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!originalPassword.trim()) {
      setErrorMsg('Please enter the original password.')
      return
    }

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user?.email) {
        setLoading(false)
        setErrorMsg('Unable to verify current account. Please log in again.')
        return
      }

      // Verify original password first
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: originalPassword,
      })

      if (reauthError) {
        setLoading(false)
        setErrorMsg('Original password is incorrect.')
        return
      }

      // Update to new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      setLoading(false)

      if (updateError) {
        setErrorMsg(updateError.message)
        return
      }

      setSuccessMsg('Login password updated successfully.')
      setOriginalPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      setLoading(false)
      setErrorMsg('Something went wrong. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center font-sans">
      <div className="w-full max-w-md bg-[#f5f5f5] min-h-screen relative flex flex-col shadow-xl">
        {/* Top Header - Amazon Orange (No Green) */}
        <header className="sticky top-0 z-20 bg-[#ff6600] text-white px-4 py-3.5 flex items-center justify-between shadow-sm">
          <button
            type="button"
            onClick={() => router.back()}
            className="text-white hover:opacity-80 cursor-pointer flex items-center"
            aria-label="Back"
          >
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-[17px] font-semibold tracking-wide">Login password</h1>
          <div className="w-6" />
        </header>

        {/* Form */}
        <form onSubmit={handleConfirmChanges} className="flex-1 flex flex-col">
          <div className="bg-white divide-y divide-gray-200 border-b border-gray-200">
            <div className="px-4 py-3.5">
              <input
                type="password"
                value={originalPassword}
                onChange={(e) => setOriginalPassword(e.target.value)}
                placeholder="Please enter the original password"
                className="w-full text-sm text-gray-800 placeholder-gray-400 focus:outline-none bg-transparent"
              />
            </div>

            <div className="px-4 py-3.5">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Please enter a new password"
                className="w-full text-sm text-gray-800 placeholder-gray-400 focus:outline-none bg-transparent"
              />
            </div>

            <div className="px-4 py-3.5">
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Please enter new password again"
                className="w-full text-sm text-gray-800 placeholder-gray-400 focus:outline-none bg-transparent"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="mx-4 mt-4 bg-red-50 text-red-600 text-xs px-3.5 py-2.5 rounded-lg border border-red-200">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mx-4 mt-4 bg-orange-50 text-[#cc5200] text-xs px-3.5 py-2.5 rounded-lg border border-orange-200">
              {successMsg}
            </div>
          )}

          {/* Confirm Button - Amazon Orange (No Green) */}
          <div className="px-4 mt-8">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#ff6600] hover:bg-[#e65c00] disabled:bg-gray-400 text-white font-medium py-3 rounded-lg text-sm transition-colors shadow-sm cursor-pointer"
            >
              {loading ? 'Processing...' : 'Confirm the changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}