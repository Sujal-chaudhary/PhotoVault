export interface Photo {
  // a phto stored in the DB
  id: string
  userId: string
  filePath: string
  fileName: string
  createdAt: string
  sizeBytes: number
}

export interface PickedImage {
  //one valid image file read from disk by Electron's main process
  name: string
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'
  sizeBytes: number
  data: Uint8Array
}

export interface PickResult {
  //the response from our file picker
  images: PickedImage[]
  rejected: { name: string; reason: string }[]
}
