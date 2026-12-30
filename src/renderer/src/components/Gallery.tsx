import type { Photo } from '../../../shared/types'
import { PhotoCard } from './PhotoCard'

// Offline swatch palette keeps Day 1 working under Electron's strict CSP (no external image URLs)
const PLACEHOLDER_COLORS: readonly string[] = [
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f59e0b',
  '#6366f1',
  '#10b981',
  '#ef4444'
]

interface GalleryProps {
  photos: Photo[]
  // Maps photo.id -> preview blob: URL on Day 2 (and Supabase signed URL on Day 4)
  imageUrls?: Record<string, string>
  deletingId?: string | null
  onDelete?: (photo: Photo) => Promise<void>
}

export function Gallery({
  photos,
  imageUrls,
  deletingId,
  onDelete
}: GalleryProps): React.JSX.Element {
  if (photos.length === 0) {
    return (
      <p className="gallery-empty">
        No photos yet. Click &ldquo;Add photos&rdquo; to select images.
      </p>
    )
  }

  return (
    <section className="gallery-grid" aria-label="Photo gallery">
      {photos.map((photo, index) => (
        // Use the stable photo.id (not array index) so React tracks each card properly across deletes
        <PhotoCard
          key={photo.id} /* a unique id form photo db is tied to every card to the exact photo */
          photo={photo}
          imageUrl={imageUrls?.[photo.id]}
          placeholderColor={PLACEHOLDER_COLORS[index % PLACEHOLDER_COLORS.length]}
          isDeleting={deletingId === photo.id}
          onDelete={onDelete}
        />
      ))}
    </section>
  )
}
