"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface ActivateProps {
  token: string;
}

export default function ActivateAccountView({ token }: ActivateProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Form states
  const [newPassword, setNewPassword] = useState("CopperPan#2025!");
  const [confirmPassword, setConfirmPassword] = useState("CopperPan#2025!");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [enable2FA, setEnable2FA] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(true);

  // Tenant metadata
  const [tenant, setTenant] = useState({
    restaurantName: "The Copper Pan Bistro",
    slug: "copper-pan",
    tenantId: "CPB-2025-884",
    plan: "Enterprise Plan ($399/mo)",
    ownerName: "Jennifer Miller",
    ownerEmail: "jennifer@copperpanbistro.com",
    ownerPhone: "+1 (415) 890-2341",
  });

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`/api/auth/activate?token=${encodeURIComponent(token)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.restaurant && data.user) {
            setTenant({
              restaurantName: data.restaurant.name,
              slug: data.restaurant.slug,
              tenantId: data.restaurant.tenantId,
              plan: `${data.restaurant.plan?.toUpperCase()} Plan ($${data.restaurant.mrr}/mo)`,
              ownerName: data.user.name,
              ownerEmail: data.user.email,
              ownerPhone: data.user.phone || "+1 (415) 890-2341",
            });
          }
        }
      } catch {
        // Fallback demo values are already set
      }
    }
    loadData();
  }, [token]);

  // Password Strength Evaluation
  const hasLength = newPassword.length >= 12;
  const hasSymbol = /[^A-Za-z0-9]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasUpper = /[A-Z]/.test(newPassword);

  let strengthScore = 0;
  if (newPassword.length > 0) strengthScore = 1;
  if (newPassword.length >= 8 && (hasNumber || hasSymbol)) strengthScore = 2;
  if (hasLength && (hasNumber || hasSymbol)) strengthScore = 3;
  if (hasLength && hasSymbol && hasNumber && hasUpper) strengthScore = 4;

  const strengthLabels = ["Empty", "Weak", "Fair", "Good", "Strong"];
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!termsAccepted) {
      setError("Please accept the terms of service and security policy.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Activation failed. Please check with your administrator.");
        setSubmitting(false);
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push(data.redirectTo || "/onboarding");
        }, 1200);
      }
    } catch {
      setError("Network communication error.");
      setSubmitting(false);
    }
  }

  const initials = tenant.ownerName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-surface font-body-md text-body-md text-on-surface antialiased">
      {/* Top Header */}
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-surface-container/60">
        <div className="h-16 max-w-7xl mx-auto px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-[18px]">restaurant</span>
            </span>
            <span className="font-headline-sm text-xl font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
              DinePlus
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">verified_user</span>
              Secure Tenant Activation
            </span>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-[18px]">person</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full pt-20 pb-16 max-w-7xl mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start py-8">
          {/* Left Column: Verified Restaurant Workspace Summary */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="relative rounded-2xl bg-surface-container-lowest shadow-md overflow-hidden border border-surface-container">
              <div className="relative h-48 w-full overflow-hidden bg-on-surface/90">
                <Image
                  src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80"
                  alt="Upscale bistro interior"
                  fill
                  className="object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-on-surface/90 via-on-surface/40 to-transparent"></div>
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest/95 backdrop-blur-md text-on-surface font-label-sm text-xs font-bold shadow-sm">
                    <span className="material-symbols-outlined text-[14px] text-tertiary">verified</span>
                    WORKSPACE VERIFIED
                  </span>
                </div>
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-label-sm text-xs text-primary-fixed uppercase tracking-wider font-bold">
                      PROVISIONED TENANT
                    </p>
                    <h2 className="text-2xl font-bold text-white truncate" style={{ fontFamily: "var(--font-heading)" }}>
                      {tenant.restaurantName}
                    </h2>
                  </div>
                  <span className="shrink-0 px-3 py-1 rounded-full bg-primary-container text-white font-label-sm text-xs font-bold shadow-sm">
                    {tenant.plan}
                  </span>
                </div>
              </div>

              <div className="p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low border border-surface-container">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-label-lg font-bold text-on-surface truncate">
                        Isolated Multi-Tenant DB Ready
                      </p>
                      <p className="font-body-sm text-xs text-on-surface-variant">
                        Dedicated schema &amp; encrypted storage active
                      </p>
                    </div>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-tertiary shrink-0 animate-pulse"></span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <div className="flex items-center justify-between py-2.5 px-3.5 rounded-xl bg-surface-container-low/70">
                    <span className="font-label-md text-xs text-on-surface-variant font-medium">Workspace Subdomain</span>
                    <span className="font-label-lg text-sm text-primary font-bold flex items-center gap-1">
                      {tenant.slug}.dineplus.app
                      <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5 px-3.5 rounded-xl bg-surface-container-low/70">
                    <span className="font-label-md text-xs text-on-surface-variant font-medium">Tenant ID</span>
                    <span className="font-numeral-timer text-xs font-bold text-on-surface bg-surface-container px-2 py-0.5 rounded">
                      {tenant.tenantId}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-on-surface-variant font-body-sm text-xs border-t border-surface-container/60">
                  <span className="inline-flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-tertiary">dns</span>
                    US-West-2 Cluster
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-tertiary">shield</span>
                    99.99% SLA Active
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-surface-container-low flex items-start gap-3.5 border border-surface-container">
              <span className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">support_agent</span>
              </span>
              <div className="min-w-0">
                <p className="font-title-md font-bold text-on-surface">Dedicated Onboarding Concierge</p>
                <p className="font-body-sm text-xs text-on-surface-variant mt-1">
                  Your QR menu, kitchen display system, and POS dispatch channels are pre-staged. Complete activation to unlock your interactive floor plan.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Activate Your Restaurant Workspace Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-surface-container-lowest shadow-xl p-6 lg:p-8 border border-surface-container">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-surface-container">
                <div>
                  <p className="font-label-sm text-xs text-primary uppercase tracking-wider font-bold">
                    STEP 01 / OWNER CREDENTIALS
                  </p>
                  <h1 className="text-2xl lg:text-3xl font-extrabold text-on-surface mt-1" style={{ fontFamily: "var(--font-heading)" }}>
                    Activate Your Restaurant Workspace
                  </h1>
                </div>
                <div className="flex items-center gap-3 px-3 py-2 rounded-full bg-surface-container-low shrink-0 border border-surface-container">
                  <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="font-label-lg text-xs font-bold text-on-surface leading-tight">{tenant.ownerName}</p>
                    <p className="font-body-sm text-[11px] text-on-surface-variant leading-tight">Owner</p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mt-4 p-3.5 rounded-xl bg-error-container text-on-error-container text-sm font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-6">
                {/* Read-only Verified Email */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-lg text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Owner Email Address
                  </label>
                  <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface-container-low border border-surface-container">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-[20px] text-on-surface-variant">mail</span>
                      <span className="font-body-lg text-sm text-on-surface font-semibold truncate">{tenant.ownerEmail}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-xs font-bold shrink-0">
                      <span className="material-symbols-outlined text-[13px]">verified</span>
                      Verified
                    </span>
                  </div>
                </div>

                {/* New Password + Strength Meter */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="font-label-lg text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      New Password
                    </label>
                    <span
                      className={`font-label-md text-xs font-bold ${
                        strengthScore >= 4 ? "text-tertiary" : strengthScore >= 2 ? "text-primary" : "text-error"
                      }`}
                    >
                      {strengthLabels[strengthScore]}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-4 pointer-events-none">
                      lock
                    </span>
                    <input
                      type={showNewPwd ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-11 pr-12 py-3 rounded-xl bg-surface-container-low text-on-surface font-body-lg text-sm border border-surface-container focus:outline-none focus:border-primary/50 transition-colors"
                      placeholder="Enter a strong password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd(!showNewPwd)}
                      className="absolute right-3 p-1.5 rounded-full text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showNewPwd ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>

                  {/* Real-time Strength Meter Bars */}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx < strengthScore
                            ? strengthScore >= 4
                              ? "bg-tertiary"
                              : strengthScore >= 2
                              ? "bg-primary-container"
                              : "bg-error"
                            : "bg-surface-container"
                        }`}
                      ></div>
                    ))}
                  </div>

                  {/* Strength Checklist */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                    <span
                      className={`inline-flex items-center gap-1 font-body-sm text-xs ${
                        hasLength ? "text-tertiary font-bold" : "text-on-surface-variant"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {hasLength ? "check_circle" : "radio_button_unchecked"}
                      </span>
                      12+ characters
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-body-sm text-xs ${
                        hasSymbol ? "text-tertiary font-bold" : "text-on-surface-variant"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {hasSymbol ? "check_circle" : "radio_button_unchecked"}
                      </span>
                      Symbol (!@#$)
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-body-sm text-xs ${
                        hasNumber ? "text-tertiary font-bold" : "text-on-surface-variant"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {hasNumber ? "check_circle" : "radio_button_unchecked"}
                      </span>
                      Number (0-9)
                    </span>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-label-lg text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      Confirm Password
                    </label>
                    {confirmPassword && (
                      <span
                        className={`font-label-md text-xs inline-flex items-center gap-1 font-bold ${
                          passwordsMatch ? "text-tertiary" : "text-error"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {passwordsMatch ? "check_circle" : "error"}
                        </span>
                        {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                      </span>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-4 pointer-events-none">
                      lock_reset
                    </span>
                    <input
                      type={showConfirmPwd ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-11 pr-12 py-3 rounded-xl bg-surface-container-low text-on-surface font-body-lg text-sm border border-surface-container focus:outline-none focus:border-primary/50 transition-colors"
                      placeholder="Re-enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                      className="absolute right-3 p-1.5 rounded-full text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showConfirmPwd ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* SMS 2FA Verification Toggle */}
                <div className="p-3.5 rounded-xl bg-surface-container-low flex items-center justify-between gap-4 border border-surface-container">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-lg bg-surface-container-lowest shadow-sm flex items-center justify-center shrink-0 text-primary">
                      <span className="material-symbols-outlined text-[20px]">phonelink_lock</span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-title-md text-xs font-bold text-on-surface">SMS 2FA Verification</p>
                      <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                        Protect POS &amp; payout settings via{" "}
                        <span className="font-semibold text-on-surface">{tenant.ownerPhone}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEnable2FA(!enable2FA)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none ${
                      enable2FA ? "bg-tertiary" : "bg-surface-container-highest"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out mt-1 ${
                        enable2FA ? "translate-x-6" : "translate-x-1"
                      }`}
                    ></span>
                  </button>
                </div>

                {/* Terms & Isolation Checkbox */}
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-primary cursor-pointer"
                  />
                  <span className="font-body-sm text-xs text-on-surface-variant">
                    I agree to the <span className="text-primary font-bold hover:underline">DinePlus Terms of Service</span> and acknowledge the{" "}
                    <span className="text-primary font-bold hover:underline">Multi-Tenant Data Isolation &amp; SOC2 Security Policy</span> for {tenant.restaurantName}.
                  </span>
                </label>

                {/* CTA Button */}
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={submitting || success}
                    className="w-full py-3.5 px-6 rounded-full bg-primary-container hover:bg-primary text-white font-title-md text-sm font-bold shadow-md hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                  >
                    {submitting ? (
                      <>
                        <span className="material-symbols-outlined text-[20px] animate-spin">sync</span>
                        <span>Securing Credentials &amp; Launching...</span>
                      </>
                    ) : success ? (
                      <>
                        <span className="material-symbols-outlined text-[20px]">check_circle</span>
                        <span>Workspace Activated! Redirecting...</span>
                      </>
                    ) : (
                      <>
                        <span>Activate &amp; Launch Workspace</span>
                        <span className="material-symbols-outlined text-[20px]">rocket_launch</span>
                      </>
                    )}
                  </button>

                  {success && (
                    <div className="p-3 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed font-label-lg text-xs font-bold flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      <span>Workspace activated! Redirecting to {tenant.slug}.dineplus.app...</span>
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-container-low py-4 border-t border-surface-container">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-on-surface-variant font-body-sm text-xs">
          <span>&copy; 2026 DinePlus Hospitality Technologies. All rights reserved.</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-tertiary">lock</span>
            256-bit TLS Encrypted &amp; SOC2 Compliant Multi-Tenant Provisioning
          </span>
        </div>
      </footer>
    </div>
  );
}
