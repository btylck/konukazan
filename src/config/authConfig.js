export const authConfig = {
  authProvider: "clerk",
  enabledMethods: ["clerk", "email_password_dev_fallback"],
  sessionPersistence: true,
  rememberMe: true,
  redirectAfterLogin: "/app/dashboard",
  redirectAfterLogout: "/login",
  passwordRules: {
    minLength: 8,
    requireNumber: true,
    requireLetter: true,
  },
  profileFields: {
    displayName: true,
    username: true,
    avatarUrl: true,
    email: true,
  },
};
