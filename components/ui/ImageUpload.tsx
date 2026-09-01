"use client"

import { useState, useRef, useEffect } from 'react'

interface ImageUploadProps {
  value?: string
  onChange?: (url: string) => void
  onUpload?: (url: string) => void
  folder?: string
  label?: string
  placeholder?: string
  existingImage?: string
  className?: string
}

export default function ImageUpload({ 
  value = '',
  onChange,
  onUpload,
  folder = 'hotels', 
  label = 'Photo / Image', 
  placeholder = 'https://...',
  existingImage,
  className = ''
}: ImageUploadProps) {
  const currentUrl = value || existingImage || ''
  const [preview, setPreview] = useState<string>(currentUrl)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setPreview(value || existingImage || '')
  }, [value, existingImage])

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value
    setPreview(newUrl)
    if (onChange) onChange(newUrl)
    if (onUpload) onUpload(newUrl)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', folder)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (data.success && data.url) {
        setPreview(data.url)
        if (onChange) onChange(data.url)
        if (onUpload) onUpload(data.url)
      } else {
        alert(data.error || 'Upload failed')
      }
    } catch (error) {
      alert('Error uploading file')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
          {label}
        </label>
      )}
      <div className="space-y-3">
        {/* URL Text Input */}
        <div className="relative">
          <input
            type="text"
            value={value || ''}
            onChange={handleUrlChange}
            placeholder={placeholder}
            className="w-full bg-slate-50 border border-gray-300 rounded-xl p-3 text-xs font-medium text-gray-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:border-emerald-500 outline-none transition-all placeholder:text-gray-400"
          />
        </div>

        {/* Local Storage File Picker & Thumbnail Preview */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-gray-300 rounded-xl text-xs font-bold text-gray-800 transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <span>📁 {uploading ? 'Uploading...' : 'Choose Image from Device / Storage'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {preview ? (
            <div className="relative w-14 h-14 rounded-xl border border-gray-200 overflow-hidden bg-slate-100 shrink-0 shadow-sm">
              <img
                src={preview}
                alt="Preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  ;(e.target as any).src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=300'
                }}
              />
            </div>
          ) : (
            <span className="text-[11px] text-gray-400 italic">No image selected</span>
          )}
        </div>
      </div>
    </div>
  )
}