import React from 'react'

interface ErrorBannerProps {
  message: string | null
  onDismiss: () => void
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps): React.JSX.Element | null {
  if (!message) {
    return null
  }

  return (
    <div className="banner banner--error" role="alert">
      <div className="banner__header">
        <p className="banner__title">{message}</p>
        <button type="button" className="banner__dismiss" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  )
}
