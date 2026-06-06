import { ClerkProvider } from "@clerk/clerk-react";
import { CLERK_PUBLISHABLE_KEY, clerkAuthReady } from "../lib/supabaseAuth";

export function AuthProvider({ children }) {
  if (!clerkAuthReady) return children;
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      signInUrl="/login"
      signUpUrl="/register"
      afterSignOutUrl="/login"
    >
      {children}
    </ClerkProvider>
  );
}
