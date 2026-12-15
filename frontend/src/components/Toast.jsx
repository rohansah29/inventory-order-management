import React, { useEffect, useState } from 'react'
import '../styles/Toast.css'

// call from anywhere -> showToast("Saved", "success" | "error" | "info")
export const showToast = (message, status = "success") => {
  window.dispatchEvent(new CustomEvent("app-toast", { detail: { message, status } }))
}

export default function Toast() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    const handler = (e) => {
      const id = Date.now() + Math.random()
      setToasts((prev) => [...prev, { id, ...e.detail }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 5000)
    }
    window.addEventListener("app-toast", handler)
    return () => window.removeEventListener("app-toast", handler)
  }, [])

  const close = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <div className="toast-wrapper">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.status}`}>
          <span>{t.message}</span>
          <button onClick={() => close(t.id)}>×</button>
        </div>
      ))}
    </div>
  )
}
