import { useState } from 'react'
import type { Photo } from '../../../shared/types'

// this is the props that PhotoCard expects
interface PhotoCardProps {
  photo: Photo
  // Signed URL from Supabase Storage; falls back to a color swatch if absent
  imageUrl?: string
  placeholderColor?: string
  isDeleting?: boolean
  onDelete?: (photo: Photo) => Promise<void>
}

function formatFileSize(bytes: number): string {
  const bytesPerMb = 1024 * 1024
  if (bytes >= bytesPerMb) {
    return `${(bytes / bytesPerMb).toFixed(1)} MB`
  }
  // Clamp at 1 KB so tiny files never display a confusing "0 KB"
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export function PhotoCard({
  photo,
  imageUrl,
  placeholderColor = '#334155',
  isDeleting = false,
  onDelete
}: PhotoCardProps): React.JSX.Element {
  //creating local state for iniline confirmation
  const [isConfirming, setIsConfirming] = useState<boolean>(false)

  async function handleConfirmDelete(): Promise<void> {
    if (!onDelete) {
      return
    }
    try {
      await onDelete(photo)
    } finally {
      setIsConfirming(false)
    }
  }
  return (
    <article className="photo-card">
      <div className="photo-card__media">
        {imageUrl ? (
          <img className="photo-card__img" src={imageUrl} alt={photo.fileName} loading="lazy" />
        ) : (
          <div
            className="photo-card__placeholder"
            style={{ backgroundColor: placeholderColor }}
            role="img"
            aria-label={`Placeholder preview for ${photo.fileName}`}
          />
        )}
      </div>

      <div className="photo-card__meta">
        <p className="photo-card__name" title={photo.fileName}>
          {photo.fileName}
        </p>
        {/* footer part: file size on left , delete/confirm control on the right */}
        <div className="photo-card__footer">
          <span className="photo-card__size">{formatFileSize(photo.sizeBytes)}</span>
          {onDelete &&
            (isConfirming ? (
              <div
                className="photo-card__confirm"
                role="group"
                aria-label={`Confirm deleting ${photo.fileName}`}
              >
                <button
                  type="button"
                  className="btn-danger"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                >
                  {isDeleting ? 'Deleting...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  disabled={isDeleting}
                  onClick={() => setIsConfirming(false)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-danger-ghost"
                disabled={isDeleting}
                aria-label={`Delete ${photo.fileName}`}
                onClick={() => setIsConfirming(true)}
              >
                Delete
              </button>
            ))}
        </div>
      </div>
    </article>
  )
}
