import { useState, useEffect, FC } from 'react'
import { toastCloseStyle, toastItemStyle, toastStackStyle } from '../layoutStyles'
import { createToastId } from './createToastId'

// Define types for a toast
interface Toast {
    id: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    duration?: number;
}

const Toast: FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const handleAddToast = (event: CustomEvent<Toast>) => {
      const { message, type, duration } = event.detail

      // Add the new toast, avoiding duplicates with same message & type
      const id = createToastId()
      setToasts(prev => {
        const hasDuplicate = prev.some(t => t.message === message && t.type === type)
        if (hasDuplicate) return prev

        return [...prev, { id, message, type, duration }]
      })

      // Auto-remove (default keeps error toasts from sticking forever)
      const dismissAfter = duration ?? 8000
      if (dismissAfter > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((toast) => toast.id !== id))
        }, dismissAfter)
      }
    }

    const handleClearToasts = () => {
      setToasts([])
    }

    // Listen for the custom event
    window.addEventListener('add-toast', handleAddToast as EventListener)
    window.addEventListener('clear-toasts', handleClearToasts)

    return () => {
      // Cleanup event listener on component unmount
      window.removeEventListener('add-toast', handleAddToast as EventListener)
      window.removeEventListener('clear-toasts', handleClearToasts)
    }
  }, [])

  // Remove toast manually
  const handleClose = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }

  return (
    <div style={toastStackStyle}>
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md shadow-md text-white
            ${toast.type === 'success' ? 'bg-green-500' : ''}
            ${toast.type === 'error' ? 'bg-red-500' : ''}
            ${toast.type === 'warning' ? 'bg-yellow-500' : ''}
            ${toast.type === 'info' ? 'bg-blue-500' : ''}
          `}
          style={toastItemStyle}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => handleClose(toast.id)}
            className={'text-xl font-bold text-white hover:opacity-75'}
            style={toastCloseStyle}
          >&times;</button>
        </div>
      ))}
    </div>
  )
}

export {
  Toast
}