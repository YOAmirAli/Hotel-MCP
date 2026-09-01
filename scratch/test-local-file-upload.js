async function testLocalFileUpload() {
  const baseUrl = 'http://localhost:3000'

  console.log('--- 1. Testing Direct Local File Upload Endpoint (/api/upload) ---')
  const formData = new FormData()
  const dummyBlob = new Blob(['fake image content'], { type: 'image/png' })
  formData.append('file', dummyBlob, 'test-avatar.png')
  formData.append('folder', 'avatars')

  const uploadRes = await fetch(`${baseUrl}/api/upload`, {
    method: 'POST',
    body: formData,
  })
  const uploadData = await uploadRes.json()
  console.log('Upload Result:', uploadData)

  if (uploadData.success && uploadData.url) {
    console.log('✅ Local file upload succeeded! Image URL:', uploadData.url)
  }
}

testLocalFileUpload()
