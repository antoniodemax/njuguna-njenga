import { useEffect, useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

const INSTALLED_KEY = 'admin-app-installed'

/** True when the admin is running from its own home-screen icon (its start address carries `app=1`). */
function openedAsApp() {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  return standalone && new URLSearchParams(window.location.search).has('app')
}

function readInstalled() {
  if (openedAsApp()) {
    // Remember it, so the offer also stays away when the admin is opened in the browser.
    localStorage.setItem(INSTALLED_KEY, '1')
    return true
  }
  return localStorage.getItem(INSTALLED_KEY) === '1'
}

/**
 * Whether the admin has been installed on this device, whether the browser can install
 * it in one tap, and the way to ask. Once installed, every install offer goes away.
 */
export function useAdminInstall() {
  const { canInstall, install } = useInstallPrompt()
  const [installed, setInstalled] = useState(readInstalled)

  useEffect(() => {
    const onInstalled = () => {
      localStorage.setItem(INSTALLED_KEY, '1')
      setInstalled(true)
    }
    window.addEventListener('appinstalled', onInstalled)
    return () => window.removeEventListener('appinstalled', onInstalled)
  }, [])

  return { installed, canInstall, install }
}
