"use client"

import { useEffect, useId, useRef } from "react"

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string
      action?: string
      callback?: (token: string) => void
      "expired-callback"?: () => void
      "error-callback"?: () => void
      theme?: "light" | "dark" | "auto"
    }
  ) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
    onM3eTurnstileLoad?: () => void
  }
}

const SCRIPT_ID = "cf-turnstile-api"
const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onM3eTurnstileLoad"

let scriptLoadPromise: Promise<void> | null = null

function cargarScriptTurnstile(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  if (scriptLoadPromise) return scriptLoadPromise

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existente = document.getElementById(SCRIPT_ID)
    if (existente) {
      const check = () => {
        if (window.turnstile) resolve()
        else setTimeout(check, 50)
      }
      check()
      return
    }
    window.onM3eTurnstileLoad = () => resolve()
    const s = document.createElement("script")
    s.id = SCRIPT_ID
    s.src = SCRIPT_SRC
    s.async = true
    s.defer = true
    s.onerror = () => reject(new Error("No se pudo cargar Turnstile"))
    document.head.appendChild(s)
  })
  return scriptLoadPromise
}

type Props = {
  action: "login" | "forgot" | "signup"
  onToken: (token: string | null) => void
  className?: string
  resetSignal?: number
}

/** Widget managed de Turnstile. Resetear con resetSignal tras cada intento. */
export function TurnstileField({ action, onToken, className, resetSignal = 0 }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<string | null>(null)
  const onTokenRef = useRef(onToken)
  const reactId = useId()
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? ""

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    if (!sitekey || !hostRef.current) return
    let cancelado = false

    ;(async () => {
      try {
        await cargarScriptTurnstile()
      } catch {
        onTokenRef.current(null)
        return
      }
      if (cancelado || !hostRef.current || !window.turnstile) return

      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current)
        } catch {
          /* ignore */
        }
        widgetIdRef.current = null
      }

      hostRef.current.innerHTML = ""
      const id = window.turnstile.render(hostRef.current, {
        sitekey,
        action,
        theme: "light",
        callback: (token) => onTokenRef.current(token),
        "expired-callback": () => onTokenRef.current(null),
        "error-callback": () => onTokenRef.current(null),
      })
      widgetIdRef.current = id
    })()

    return () => {
      cancelado = true
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current)
        } catch {
          /* ignore */
        }
        widgetIdRef.current = null
      }
    }
  }, [action, sitekey, reactId])

  useEffect(() => {
    if (!resetSignal || !widgetIdRef.current || !window.turnstile) return
    onTokenRef.current(null)
    try {
      window.turnstile.reset(widgetIdRef.current)
    } catch {
      /* ignore */
    }
  }, [resetSignal])

  if (!sitekey) {
    return (
      <p className="text-xs text-amber-700" role="status">
        Verificación anti-bot no configurada (falta NEXT_PUBLIC_TURNSTILE_SITE_KEY).
      </p>
    )
  }

  return (
    <div className={className}>
      <div ref={hostRef} className="cf-turnstile" />
    </div>
  )
}
