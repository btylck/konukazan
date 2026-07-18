import { ClerkProvider } from "@clerk/clerk-react";
import { trTR } from "@clerk/localizations";
import { CLERK_PUBLISHABLE_KEY, clerkAuthReady } from "../lib/supabaseAuth";

const SIGN_IN_REDIRECT = import.meta.env.VITE_CLERK_SIGN_IN_FORCE_REDIRECT_URL || "/app/dashboard";
const SIGN_UP_REDIRECT = import.meta.env.VITE_CLERK_SIGN_UP_FORCE_REDIRECT_URL || "/app/dashboard";

export function AuthProvider({ children }) {
  if (!clerkAuthReady) return children;
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      localization={trTR}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
      signInFallbackRedirectUrl={import.meta.env.VITE_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL || SIGN_IN_REDIRECT}
      signUpFallbackRedirectUrl={import.meta.env.VITE_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL || SIGN_UP_REDIRECT}
    >
      {children}
    </ClerkProvider>
  );
}
