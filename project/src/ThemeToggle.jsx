import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => localStorage.getItem('restaurant-theme') || 'garden')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('restaurant-theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme((current) => current === 'garden' ? 'previous' : 'garden')
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label="Switch design theme"
      title="Switch design theme"
    >
      {theme === 'garden' ? 'Previous style' : 'Green style'}
    </button>
  )
}
