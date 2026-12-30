import { useEffect, useState } from 'react'
import type { Photo, PickResult } from '../../shared/types'
import { AuthForm } from './components/AuthForm'
import { Gallery } from './components/Gallery'
import { Toolbar } from './components/Toolbar'
import { useAuth } from './context/AuthContext'
import { ErrorBanner } from './components/ErrorBanner'
import { deletePhoto, listPhotos, uploadPhoto } from './services/photos'

function App(): React.JSX.Element {
  const { user, loading, signOut } = useAuth()
  const userId = user?.id

  const [photos, setPhotos] = useState<Photo[]>([])
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [busyLabel, setBusyLabel] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [rejectedFiles, setRejectedFiles] = useState<PickResult['rejected']>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null)

  const isLoadingPhotos = Boolean(userId && loadedForUserId !== userId)

  async function refreshPhotos(): Promise<void> {
    const result = await listPhotos()
    setPhotos(result.photos)
    setSignedUrls(result.signedUrls)
  }

  //load phtos whenever user?.id changes(with cancelled flag)
  useEffect(() => {
    if (!userId) {
      return
    }
    const activeUserId = userId

    let cancelled = false

    async function load(): Promise<void> {
      try {
        const result = await listPhotos()
        if (!cancelled) {
          setPhotos(result.photos)
          setSignedUrls(result.signedUrls)
          setErrorMessage(null)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'failed to load photos'
          setErrorMessage(message)
        }
      } finally {
        if (!cancelled) {
          setLoadedForUserId(activeUserId)
        }
      }
    }

    void load()

    //cleanup
    return () => {
      cancelled = true
    }
  }, [userId])

  //handling the add photos part where picker via IPC -> uplaod sequentially -> refrsh gallery
  async function handleAddPhotos(): Promise<void> {
    if (!userId) {
      return
    }
    setBusyLabel('Opening Picker...')
    setErrorMessage(null)
    let uploadCount = 0

    try {
      const result = await window.api.pickImages()
      setRejectedFiles(result.rejected)
      //did not use foreach as it ignores await
      for (let i = 0; i < result.images.length; i++) {
        setBusyLabel(`Uploading ${i + 1} of ${result.images.length}...`)
        await uploadPhoto(user.id, result.images[i])
        uploadCount++
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'failed to upload photo , try again!'
      setErrorMessage(message)
    } finally {
      if (uploadCount > 0) {
        try {
          await refreshPhotos()
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Failed to refresh gallery'
          setErrorMessage(message)
        }
      }
      setBusyLabel(null)
    }
  }

  //Delete photos form supabase, then remove it form local react state and signedUrls state
  async function handleDeletePhotos(photo: Photo): Promise<void> {
    setDeletingId(photo.id)
    setErrorMessage(null)

    try {
      await deletePhoto(photo)
      //Passing a function (prev) => ... gives you React's guaranteed latest state.
      setPhotos((prev) => prev.filter((item) => item.id !== photo.id))
      setSignedUrls((prev) => {
        const next = { ...prev }
        delete next[photo.id]
        return next //gives React the new object
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'failed to delete photos'
      setErrorMessage(message)
    } finally {
      setDeletingId(null)
    }
  }

  async function handleSignOut(): Promise<void> {
    setErrorMessage(null)
    try {
      await signOut()
      setPhotos([])
      setSignedUrls({})
      setRejectedFiles([])
      setLoadedForUserId(null)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not sign out'
      setErrorMessage(message)
    }
  }

  // Early returns stay below all hooks (Rules of Hooks)
  if (loading) {
    return (
      <main className="auth-shell">
        <p className="auth-loading">Checking session...</p>
      </main>
    )
  }

  if (!user) {
    return <AuthForm />
  }

  return (
    <main className="app-shell">
      <Toolbar
        photoCount={photos.length}
        isBusy={busyLabel !== null}
        busyLabel={busyLabel ?? undefined}
        userEmail={user.email}
        onAddPhotos={handleAddPhotos}
        onSignOut={handleSignOut}
      />

      <ErrorBanner message={errorMessage} onDismiss={() => setErrorMessage(null)} />

      {rejectedFiles.length > 0 && (
        <div className="banner banner--warning" role="status">
          <div className="banner__header">
            <p className="banner__title">Some files were skipped</p>
            <button type="button" className="banner__dismiss" onClick={() => setRejectedFiles([])}>
              Dismiss
            </button>
          </div>
          <ul className="banner__list">
            {rejectedFiles.map((item, index) => (
              <li key={`${item.name}-${index}`}>
                <strong>{item.name}</strong>: {item.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {isLoadingPhotos ? (
        <section className="gallery-grid" aria-busy="true" aria-label="Loading your photos">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="skeleton-card" aria-hidden="true">
              <div className="skeleton-card__media" />
              <div className="skeleton-card__meta">
                <div className="skeleton-card__line" />
                <div className="skeleton-card__line skeleton-card__line--short" />
              </div>
            </div>
          ))}
        </section>
      ) : (
        <Gallery
          photos={photos}
          imageUrls={signedUrls}
          deletingId={deletingId}
          onDelete={handleDeletePhotos}
        />
      )}
    </main>
  )
}

export default App

/* 
To remove from array = .filter(), remove from object = copy { ...prev } + delete copy[key].)
*/
