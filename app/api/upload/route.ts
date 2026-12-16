import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'
import { requireUser } from '@/lib/auth/get-user'
import { ValidationError, withErrorHandling } from '@/lib/errors'

/** Only these sub-folders of public/uploads may be written to (blocks "../" path traversal). */
const UPLOAD_FOLDERS = ['hotels', 'rooms', 'food', 'avatars'] as const

/** Image types only, keyed by MIME type, with the extension the file is saved under. */
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB

export const POST = withErrorHandling(async (request: NextRequest) => {
  const formData = await request.formData()
  const file = formData.get('file')
  const folder = String(formData.get('folder') || 'hotels')

  if (!(file instanceof File)) {
    throw new ValidationError('No file uploaded')
  }
  if (!(UPLOAD_FOLDERS as readonly string[]).includes(folder)) {
    throw new ValidationError('Invalid upload folder')
  }
  // Hotel, room and menu photos are uploaded during hotel registration, before the
  // account exists. A profile photo belongs to an account, so it needs a login.
  if (folder === 'avatars') {
    requireUser(request)
  }
  const ext = ALLOWED_TYPES[file.type]
  if (!ext) {
    throw new ValidationError('Only JPG, PNG, WEBP or GIF images can be uploaded')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ValidationError('Image must be 5 MB or smaller')
  }

  const buffer = Buffer.from(await file.arrayBuffer())

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder)
  await mkdir(uploadDir, { recursive: true })

  // The name is generated on the server; nothing from the client's file name is used
  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
  await writeFile(path.join(uploadDir, filename), buffer)

  return NextResponse.json({ success: true, url: `/uploads/${folder}/${filename}` })
})
