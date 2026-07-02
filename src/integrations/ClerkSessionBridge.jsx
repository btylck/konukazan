import { useClerk, useSession, useUser } from "@clerk/clerk-react";
import { useEffect, useRef } from "react";
import { clerkUserIsBtylckAdmin, normalizeRoleForBtylck } from "../config/adminAccess";
import { brandConfig } from "../config/brand";
import { ensureClerkProfile } from "../lib/supabaseDb";
import { clearClerkAuthSession, setClerkAuthSession, setClerkProfileSession } from "../lib/supabaseAuth";

const CLERK_SUPABASE_JWT_TEMPLATE = import.meta.env.VITE_CLERK_SUPABASE_JWT_TEMPLATE || "";
const PRIVILEGED_ROLES = new Set(["admin", "teacher"]);

function clerkMetadataRole(user) {
  return normalizeRoleForBtylck(user?.publicMetadata?.role || user?.unsafeMetadata?.role, {
    email: user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || user?.email || "",
    username: user?.username,
  });
}

export function ClerkSessionBridge({ game }) {
  const { signOut } = useClerk();
  const { isLoaded, isSignedIn, user } = useUser();
  const { session } = useSession();
  const gameRef = useRef(game);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    let active = true;

    function applyClerkFallbackProfile() {
      if (!user) return;
      const email = user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress || "";
      const firstName = user.firstName || brandConfig.defaultFirstName;
      const lastName = user.lastName || brandConfig.defaultLastName;
      const displayName = user.fullName || `${firstName} ${lastName}`.trim() || email.split("@")[0] || brandConfig.defaultStudentName;
      const metadataRole = clerkMetadataRole(user);
      const effectiveRole = clerkUserIsBtylckAdmin(user) ? "admin" : metadataRole || "student";
      gameRef.current.update?.({
        authProvider: "clerk",
        userId: gameRef.current.state.userId || user.id,
        email,
        firstName,
        lastName,
        name: displayName,
        displayName,
        username: user.username || gameRef.current.state.username || email.split("@")[0] || "",
        profileLink: user.username ? `@${user.username}` : gameRef.current.state.profileLink,
        profileImage: gameRef.current.state.profileImage || "",
        googleAvatarUrl: user.imageUrl || gameRef.current.state.googleAvatarUrl || "",
        avatarStyle: gameRef.current.state.profileImage ? "photo" : "default",
        role: effectiveRole,
        roleVerified: PRIVILEGED_ROLES.has(effectiveRole),
      });
    }

    async function sync() {
      if (!isLoaded) return;
      if (!isSignedIn) {
        clearClerkAuthSession();
        return;
      }
      if (!user || !session) return;

      applyClerkFallbackProfile();

      const token = await session.getToken(CLERK_SUPABASE_JWT_TEMPLATE ? { template: CLERK_SUPABASE_JWT_TEMPLATE } : undefined);
      if (!active || !token) return;
      setClerkAuthSession({ user, token });
      const metadataRole = clerkMetadataRole(user);
      gameRef.current.update?.({
        authProvider: "clerk",
        role: metadataRole,
        roleVerified: PRIVILEGED_ROLES.has(metadataRole),
      });

      const profile = await ensureClerkProfile(user).catch((error) => {
        console.warn("KonuKazan Clerk profile sync skipped:", error?.message || error);
        return null;
      });
      if (!active || !profile) return;
      setClerkProfileSession(profile);

      const currentGame = gameRef.current;
      const firstName = profile.first_name || user.firstName || brandConfig.defaultFirstName;
      const lastName = profile.last_name || user.lastName || brandConfig.defaultLastName;
      const displayName = profile.display_name || profile.name || user.fullName || `${firstName} ${lastName}`.trim();
      const profileRole = profile.role ? normalizeRoleForBtylck(profile.role, { email: profile.email, username: profile.username }) : "";
      const effectiveRole = clerkUserIsBtylckAdmin(user) ? "admin" : profileRole || metadataRole;
      currentGame.update?.({
        userId: profile.id,
        email: profile.email || user.primaryEmailAddress?.emailAddress || "",
        firstName,
        lastName,
        name: displayName || brandConfig.defaultStudentName,
        displayName: displayName || brandConfig.defaultStudentName,
        username: profile.username || user.username || currentGame.state.username,
        profileLink: profile.profile_link || (profile.username ? `@${profile.username}` : currentGame.state.profileLink),
        profileImage: profile.avatar_url || currentGame.state.profileImage || "",
        googleAvatarUrl: user.imageUrl || currentGame.state.googleAvatarUrl || "",
        avatarStyle: profile.avatar_url || currentGame.state.profileImage ? "photo" : "default",
        grade: profile.grade || currentGame.state.grade,
        goal: profile.goal || currentGame.state.goal,
        city: profile.city || currentGame.state.city || "",
        district: profile.district || currentGame.state.district || "",
        role: effectiveRole,
        roleVerified: PRIVILEGED_ROLES.has(effectiveRole),
        profileCompleted: Boolean(profile.profile_completed),
        authProvider: "clerk",
        createdAt: profile.created_at || currentGame.state.createdAt,
        plan: profile.plan || currentGame.state.plan || "free",
        isPlus: Boolean(profile.is_plus ?? currentGame.state.isPlus),
        plusStartedAt: profile.plus_started_at || currentGame.state.plusStartedAt || "",
        plusExpiresAt: profile.plus_expires_at || currentGame.state.plusExpiresAt || "",
        plusSource: profile.plus_source || currentGame.state.plusSource || "",
        dailyTestLimit: profile.daily_test_limit ?? currentGame.state.dailyTestLimit,
        usedDailyTests: profile.used_daily_tests ?? currentGame.state.usedDailyTests,
        lastLimitResetAt: profile.last_limit_reset_at || currentGame.state.lastLimitResetAt || "",
        plusBadges: profile.plus_badges || currentGame.state.plusBadges || [],
      });
    }

    sync().catch((error) => {
      console.warn("KonuKazan Clerk session bridge skipped:", error?.message || error);
      if (active && isSignedIn) applyClerkFallbackProfile();
    });
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, session, user]);

  useEffect(() => {
    async function handleLogout() {
      await signOut().catch(() => {});
    }

    window.addEventListener("konukazan:logout", handleLogout);
    return () => window.removeEventListener("konukazan:logout", handleLogout);
  }, [signOut]);

  return null;
}
