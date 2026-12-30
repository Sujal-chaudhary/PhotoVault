interface ToolbarProps {
  photoCount: number
  isBusy: boolean
  busyLabel?: string
  userEmail?: string
  onAddPhotos: () => void
  onSignOut: () => void
}

export function Toolbar({
  photoCount,
  isBusy,
  busyLabel,
  userEmail,
  onAddPhotos,
  onSignOut
}: ToolbarProps): React.JSX.Element {
  const countLabel = photoCount === 1 ? '1 photo' : `${photoCount} photos`

  return (
    <header className="app-header">
      <div>
        <h1 className="app-title">PhotoVault</h1>
        <p className="app-subtitle">
          {countLabel}
          {userEmail ? ` · ${userEmail}` : ''}
        </p>
      </div>
      <div className="toolbar-actions">
        <button type="button" className="btn-primary" onClick={onAddPhotos} disabled={isBusy}>
          {isBusy ? (busyLabel ?? 'Working...') : 'Add photos'}
        </button>
        <button type="button" className="btn-secondary" onClick={onSignOut}>
          Log out
        </button>
      </div>
    </header>
  )
}
