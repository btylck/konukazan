import { useClerk, useSession, useUser } from "@clerk/clerk-react";
import { useEffect, useRef } from "react";
import { brandConfig } from "../config/brand";
import { ensureClerkProfile } from "../lib/supabaseDb";
import { clearClerkAuthSession, setClerkAuthSession, setClerkProfileSession } from "../lib/supabaseAuth";

const CLERK_SUPABASE_JWT_TEMPLATE = import.meta.env.VITE_CLERK_SUPABASE_JWT_TEMPLATE || "";
const PRIVILEGED_ROLES = new Set(["admin", "editor", "institution", "teacher"]);

function clerkMetadataRole(user) {
  const role = String(user?.publicMetadata?.role || user?.unsafeMetadata?.role || "").trim().toLowerCase();
  return ["student", "teacher", "parent", "institution", "editor", "admin"].includes(role) ? role : "student";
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

    async function sync() {
      if (!isLoaded) return;
      if (!isSignedIn || !user || !session) {
        clearClerkAuthSession();
        return;
      }

      const token = await session.getToken(CLERK_SUPABASE_JWT_TEMPLATE ? { template: CLERK_SUPABASE_JWT_TEMPLATE } : undefined);
      if (!active || !token) return;
      setClerkAuthSession({ user, token });
      const metadataRole = clerkMetadataRole(user);
      gameRef.current.update?.({
        authProvider: "clerk",
        role: metadataRole,
        roleVerified: PRIVILEGED_ROLES.has(metadataRole),
      });

      const profile = await ensureClerkProfile(user).catch(() => null);
      if (!active || !profile) return;
      setClerkProfileSession(profile);

      const currentGame = gameRef.current;
      const firstName = profile.first_name || user.firstName || brandConfig.defaultFirstName;
      const lastName = profile.last_name || user.lastName || brandConfig.defaultLastName;
      const displayName = profile.display_name || profile.name || user.fullName || `${firstName} ${lastName}`.trim();
      const effectiveRole = PRIVILEGED_ROLES.has(metadataRole) ? metadataRole : profile.role || metadataRole;
      currentGame.update?.({
        userId: profile.id,
        email: profile.email || user.primaryEmailAddress?.emailAddress || "",
        firstName,
        lastName,
        name: displayName || brandConfig.defaultStudentName,
        displayName: displayName || brandConfig.defaultStudentName,
        username: profile.username || user.username || currentGame.state.username,
        profileLink: profile.profile_link || (profile.username ? `@${profile.username}` : currentGame.state.profileLink),
        profileImage: profile.avatar_url || user.imageUrl || currentGame.state.profileImage || "",
        googleAvatarUrl: user.imageUrl || currentGame.state.googleAvatarUrl || "",
        avatarStyle: profile.avatar_url || user.imageUrl ? "photo" : currentGame.state.avatarStyle,
        grade: profile.grade || currentGame.state.grade,
        goal: profile.goal || currentGame.state.goal,
        role: effectiveRole,
        roleVerified: PRIVILEGED_ROLES.has(effectiveRole),
        profileCompleted: Boolean(profile.profile_completed),
        authProvider: "clerk",
        createdAt: profile.created_at || currentGame.state.createdAt,
      });
    }

    sync();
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
