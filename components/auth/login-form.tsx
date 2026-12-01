"use client"

import { useState } from "react"
import Link from "next/link"
import { Mail } from "lucide-react"
import { loginAction } from "@/lib/actions/auth"
import { useT } from "@/lib/auth/i18n"
import { TurnstileField } from "@/components/security/TurnstileField"
import {
  AuthAlert,
  AuthDivider,
  AuthHeading,
  BrandLockup,
  PasswordField,
  PrimaryButton,
  TextField,
  authStyles as styles,
} from "./auth-ui"

export type LoginInitialError = "deactivated" | "auth-code-error" | null

export function LoginForm({
  initialError = null,
  next = null,
}: {
  initialError?: LoginInitialError
  next?: string | null
}) {
  const t = useT()
  const [error, setError] = useState<string | null>(
    initialError === "deactivated"
      ? t("errors.accountDeactivated")
      : initialError === "auth-code-error"
        ? t("errors.authCode")
        : null
  )
  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaReset, setCaptchaReset] = useState(0)
  const exigeCaptcha = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim())

  async function handleSubmit(formData: FormData) {
    if (exigeCaptcha && !captchaToken) {
      setError("Completa la verificación anti-bot antes de continuar.")
      return
    }
    setLoading(true)
    setError(null)
    if (next) formData.set("next", next)
    formData.set("hash", window.location.hash)
    if (captchaToken) formData.set("captchaToken", captchaToken)

    const result = await loginAction(formData)

    if (result?.error) {
      setError(result.error)
      setCaptchaToken(null)
      setCaptchaReset((n) => n + 1)
      setLoading(false)
    }
  }

  return (
    <div data-login="">
      <BrandLockup collapsible />
      <AuthHeading title={t("auth.login.title")} subtitle={t("auth.login.subtitle")} />
      <form action={handleSubmit} className={styles.form}>
        {error && <AuthAlert>{error}</AuthAlert>}
        <TextField
          id="email"
          name="email"
          type="email"
          placeholder={t("auth.email")}
          icon={Mail}
          autoComplete="email"
          required
          disabled={loading}
        />
        <PasswordField
          id="password"
          name="password"
          placeholder={t("auth.password")}
          autoComplete="current-password"
          required
          disabled={loading}
        />
        <div className={styles.row}>
          <label className={styles.remember}>
            <input
              type="checkbox"
              name="remember"
              defaultChecked
              className={styles.rememberInput}
              disabled={loading}
            />
            <span className={styles.rememberBox} aria-hidden="true" />
            {t("auth.login.remember")}
          </label>
          <Link href="/forgot-password" className={styles.link}>
            {t("auth.login.forgot")}
          </Link>
        </div>
        <TurnstileField
          action="login"
          onToken={setCaptchaToken}
          resetSignal={captchaReset}
          className="flex justify-center"
        />
        <PrimaryButton loading={loading} withArrow disabled={exigeCaptcha && !captchaToken}>
          {loading ? t("auth.login.submitting") : t("auth.login.submit")}
        </PrimaryButton>
        <AuthDivider>
          {t("auth.login.noAccount")}{" "}
          <Link href="/signup" className={styles.link}>
            {t("auth.login.signupLink")}
          </Link>
        </AuthDivider>
      </form>
    </div>
  )
}
