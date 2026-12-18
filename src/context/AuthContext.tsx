"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as authService from "@/services/authService";
import { refreshCustomerSession } from "@/services/api";
import { getRefreshToken, getSessionUser, getToken, onAuthChange } from "@/services/session";
import { formatAuthError } from "@/lib/apiError";
import { ApiError } from "@/services/api";
import { safeRedirectPath } from "@/lib/safeRedirect";
import { isValidEmail, isValidEmailOrEmpty, isValidPersonName, isValidPhone10, last10Digits } from "@/lib/validation";
import { DIAL_CODES } from "@/lib/constants";
import type {
  AuthMethod,
  AuthMode,
  AuthState,
  SignupDraft,
  UserProfile,
} from "@/types";
import { useUI } from "./UIContext";
import { useAccountReset } from "./AccountResetContext";

function missingAccountAlert(method: AuthMethod): string {
  return method === "email"
    ? "No account found for this email. Please sign up before logging in."
    : "No account found for this number. Please sign up before logging in.";
}

interface AuthContextValue {
  /** False until the client has read persisted session state (avoids SSR/client mismatch). */
  authReady: boolean;
  auth: AuthState;
  profile: UserProfile;
  signup: SignupDraft;
  signupError: string;
  dialCode: string;
  dialOpen: boolean;
  setDialOpen: (open: boolean) => void;
  setDialCode: (code: string) => void;
  setAuthMode: (mode: AuthMode) => void;
  setAuthMethod: (method: AuthMethod) => void;
  setAuthPhone: (phone: string) => void;
  setSignupField: (field: keyof SignupDraft, value: string) => void;
  startSignup: (identifierOverride?: string) => Promise<void>;
  startLogin: (identifierOverride?: string) => Promise<void>;
  resendOtp: () => void;
  setOtp: (otp: string) => void;
  verifyOtp: () => Promise<boolean>;
  backToPhone: () => void;
  /** Name and mobile are valid — move signup to the email step. */
  continueToEmail: (phoneOverride?: string) => void;
  /** Step 2: send the signup code. Pass `{ skipEmail: true }` to leave email blank. */
  sendSignupCode: (opts?: { skipEmail?: boolean }) => Promise<void>;
  backToName: () => void;
  /** Saves the name, and the email when one was entered. Pass `{ skipEmail: true }` to leave email blank. */
  completeSignup: (opts?: { skipEmail?: boolean }) => Promise<void>;
  logout: () => void;
  // profile editing
  profileEditing: boolean;
  profileDraft: UserProfile;
  profileError: string;
  profileSaving: boolean;
  /** Backend rule: once a phone is OTP-verified it is immutable
   *  (`PHONE_LOCKED`), so the number is shown read-only rather than offering a
   *  re-verification the server would reject. */
  phoneLocked: boolean;
  startEditProfile: () => void;
  cancelEditProfile: () => void;
  setProfileField: (field: keyof UserProfile, value: string) => void;
  saveProfile: () => Promise<void>;
  // phone-change re-verification
  phoneOtp: string;
  phoneOtpError: string;
  otpError: string;
  setPhoneOtp: (otp: string) => void;
  verifyPhoneChange: () => Promise<void>;
  cancelPhoneOtp: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const INITIAL_AUTH: AuthState = {
  loggedIn: false,
  mode: "login",
  method: "mobile",
  step: "phone",
  profileStep: "name",
  phone: "",
  otp: "",
  sessionId: "",
  submitting: false,
};

const INITIAL_SIGNUP: SignupDraft = { name: "", phone: "", email: "", referral: "" };

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showToast, closeModal, openModal } = useUI();
  const { triggerAccountReset } = useAccountReset();
  const [authReady, setAuthReady] = useState(false);
  const [auth, setAuth] = useState<AuthState>(INITIAL_AUTH);
  const authRef = useRef(auth);
  authRef.current = auth;
  const [profile, setProfile] = useState<UserProfile>({ name: "", email: "", phone: "" });
  const [signup, setSignup] = useState<SignupDraft>(INITIAL_SIGNUP);
  const signupRef = useRef(signup);
  signupRef.current = signup;
  const [signupError, setSignupError] = useState("");
  const [dialCode, setDialCode] = useState(DIAL_CODES[0]!.d);
  const [dialOpen, setDialOpen] = useState(false);

  const [profileEditing, setProfileEditing] = useState(false);
  const [profileDraft, setProfileDraft] = useState<UserProfile>({ name: "", email: "", phone: "" });
  const [profileError, setProfileError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpError, setPhoneOtpError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [phoneChangeSessionId, setPhoneChangeSessionId] = useState("");
  const [pendingProfileSave, setPendingProfileSave] = useState<UserProfile | null>(null);
  const [phoneLocked, setPhoneLocked] = useState(false);

  // True while OTP succeeded but the user still has to enter their name.
  // Hydrate must not flip loggedIn=true here — saveSession() after verify-otp
  // would otherwise bounce /auth off the name card.
  const pendingNameRef = useRef(false);

  // Restore a persisted session on mount / when it changes in another tab.
  // An expired access cookie is rotated with the refresh cookie before the
  // UI decides the customer is signed out.
  useEffect(() => {
    let cancelled = false;
    const hydrate = () => {
      if (cancelled) return;
      const token = getToken();
      const refresh = getRefreshToken();
      const user = getSessionUser();
      // Refresh alone is enough — the user cookie can lag a rotation and must
      // not force a logout when the refresh session is still valid.
      if (token || refresh) {
        if (user) {
          const restored: UserProfile = {
            name: user.name || "",
            email: user.email || "",
            phone: user.phone || "",
          };
          setProfile(restored);
          setProfileDraft(restored);
          setPhoneLocked(Boolean(user.phoneVerified && user.phone));
        }
        if (pendingNameRef.current) {
          setSignup((s) => ({
            ...s,
            phone: user?.phone || s.phone,
            email: user?.email || s.email,
            name: user?.name || s.name,
          }));
          setAuth((s) => ({
            ...s,
            loggedIn: false,
            step: s.step === "otp" ? "otp" : "details",
            profileStep: s.profileStep === "email" ? "email" : "name",
          }));
        } else {
          setAuth((s) => ({ ...s, loggedIn: true }));
        }
      } else {
        pendingNameRef.current = false;
        setPhoneLocked(false);
        setAuth((s) => ({ ...s, loggedIn: false }));
      }
      setAuthReady(true);
    };
    void (async () => {
      const needsRotate = !getToken() && Boolean(getRefreshToken());
      const needsBootstrap = Boolean(getToken()) && !getRefreshToken();
      if (needsRotate || needsBootstrap) await refreshCustomerSession();
      if (!cancelled) hydrate();
    })();
    const stop = onAuthChange(() => {
      if (!cancelled) hydrate();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const setAuthMode = useCallback((mode: AuthMode) => {
    setSignupError("");
    setOtpError("");
    setAuth((s) => {
      if (mode === "signup") {
        return {
          ...s,
          mode,
          step: "details",
          profileStep: "name",
          method: s.method === "email" ? "mobile" : s.method,
          phone: s.method === "email" ? "" : s.phone,
          otp: "",
          sessionId: "",
        };
      }
      return { ...s, mode, step: "phone", otp: "", sessionId: "" };
    });
  }, []);

  const setAuthMethod = useCallback((method: AuthMethod) => {
    setSignupError("");
    setAuth((s) => {
      const kind = (m: AuthMethod) => (m === "email" ? "email" : "phone");
      // Email and mobile/WhatsApp do not share an identifier. Clearing avoids
      // a typed Gmail address staying in the phone field after the switch.
      const clearIdentifier = kind(s.method) !== kind(method);
      return { ...s, method, phone: clearIdentifier ? "" : s.phone };
    });
  }, []);

  const setAuthPhone = useCallback((phone: string) => {
    setAuth((s) => ({ ...s, phone }));
  }, []);

  const setSignupField = useCallback((field: keyof SignupDraft, value: string) => {
    setSignupError("");
    setSignup((s) => ({ ...s, [field]: value }));
  }, []);

  const channelForMethod = (method: AuthMethod): "sms" | "whatsapp" | "email" =>
    method === "whatsapp" ? "whatsapp" : method === "email" ? "email" : "sms";

  /** The backend still hands back a usable session when the provider rejected the
   *  message (non-production only), so without this the OTP screen would sit there
   *  waiting for a code that was never sent. */
  const warnIfUndelivered = useCallback(
    (deliveryStatus?: string, devNote?: string) => {
      if (deliveryStatus === "failed") {
        showToast(devNote ?? "OTP could not be sent — SMS provider failed. Check server logs for the code.");
      }
    },
    [showToast],
  );

  const startSignup = useCallback(async (identifierOverride?: string) => {
    const current = authRef.current;
    const identifier = (identifierOverride ?? current.phone).trim();
    const snapshot = { ...current, phone: identifier };
    const result = validateSignupPhoneOrEmail(snapshot);
    if (!result.ok) {
      setSignupError(result.error ?? "Invalid phone number");
      return;
    }
    setSignupError("");
    setOtpError("");
    setSignup((s) => ({ ...s, phone: identifier }));
    setAuth((s) => ({ ...s, phone: identifier, submitting: true }));
    try {
      const { sessionId, deliveryStatus, devNote, resendCooldownSeconds } = await authService.sendOtp(
        identifier,
        channelForMethod(snapshot.method),
        "signup",
      );
      const resendAvailableAt = Date.now() + (resendCooldownSeconds ?? 30) * 1000;
      setAuth((s) => ({ ...s, step: "otp", sessionId, submitting: false, resendAvailableAt }));
      warnIfUndelivered(deliveryStatus, devNote);
    } catch (err) {
      if (err instanceof ApiError && (err.appCode === "PHONE_EXISTS" || err.appCode === "EMAIL_EXISTS")) {
        setAuth((s) => ({ ...s, mode: "login", step: "phone", submitting: false }));
        setSignupError(
          err.appCode === "EMAIL_EXISTS"
            ? "This email is already registered. Please log in."
            : "This number is already registered. Please log in.",
        );
        return;
      }
      // Signup must not reuse the login "no account" copy.
      if (err instanceof ApiError && err.appCode === "USER_NOT_FOUND") {
        setSignupError("Could not start signup for this number. If you already have an account, use Log in.");
        setAuth((s) => ({ ...s, submitting: false }));
        return;
      }
      setSignupError(formatAuthError(err, "Could not send the code. Please try again."));
      setAuth((s) => ({ ...s, submitting: false }));
    }
  }, [warnIfUndelivered]);

  const startLogin = useCallback(async (identifierOverride?: string) => {
    const current = authRef.current;
    const identifier = (identifierOverride ?? current.phone).trim();
    const snapshot = { ...current, phone: identifier };
    const result = validateSignupPhoneOrEmail(snapshot);
    if (!result.ok) {
      setSignupError(result.error ?? "Enter a valid mobile number or email address");
      return;
    }
    setSignupError("");
    setOtpError("");
    setAuth((s) => ({ ...s, phone: identifier, submitting: true }));
    try {
      const { sessionId, deliveryStatus, devNote, resendCooldownSeconds } = await authService.sendOtp(
        identifier,
        channelForMethod(snapshot.method),
        "login",
      );
      const resendAvailableAt = Date.now() + (resendCooldownSeconds ?? 30) * 1000;
      setAuth((s) => ({ ...s, step: "otp", sessionId, submitting: false, resendAvailableAt }));
      warnIfUndelivered(deliveryStatus, devNote);
    } catch (err) {
      if (err instanceof ApiError && err.appCode === "USER_NOT_FOUND") {
        const message = missingAccountAlert(snapshot.method);
        setAuth((s) => ({ ...s, mode: "login", step: "phone", submitting: false }));
        setSignupError(message);
        showToast(message);
        return;
      }
      setSignupError(formatAuthError(err, "Could not send the code. Please try again."));
      setAuth((s) => ({ ...s, submitting: false }));
    }
  }, [showToast, warnIfUndelivered]);

  const resendOtp = useCallback(() => {
    if (!auth.sessionId) return;
    authService
      .resendOtp(auth.sessionId)
      .then((r) => {
        const resendAvailableAt = Date.now() + (r?.resendCooldownSeconds ?? 30) * 1000;
        setAuth((s) => ({ ...s, resendAvailableAt }));
        if (r?.deliveryStatus === "failed") warnIfUndelivered(r.deliveryStatus, (r as { devNote?: string }).devNote);
        else showToast("OTP resent");
      })
      .catch((err) => showToast(formatAuthError(err, "Could not resend the code")));
  }, [auth.sessionId, showToast, warnIfUndelivered]);

  const setOtp = useCallback((otp: string) => {
    setOtpError("");
    setAuth((s) => ({ ...s, otp }));
  }, []);

  const backToPhone = useCallback(() => {
    setOtpError("");
    setAuth((s) =>
      s.mode === "signup"
        ? { ...s, step: "details", profileStep: "name", otp: "", sessionId: "" }
        : { ...s, step: "phone", otp: "", sessionId: "" },
    );
  }, []);

  const finishLoggedIn = useCallback((loaded: UserProfile, greeting: string) => {
    pendingNameRef.current = false;
    setProfile(loaded);
    setProfileDraft(loaded);
    setAuth((s) => ({ ...s, loggedIn: true, submitting: false, step: "phone", profileStep: "name", otp: "" }));
    showToast(greeting);
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/auth") && getToken()) {
      const next = safeRedirectPath(new URLSearchParams(window.location.search).get("redirect"));
      window.location.replace(next);
    }
  }, [showToast]);

  /** Verifies the OTP. Login finishes for an existing account.
   *  Signup saves the name and email collected in steps 1 and 2. */
  const verifyOtp = useCallback(async (): Promise<boolean> => {
    if (!auth.sessionId || !auth.otp) return false;
    if (auth.mode === "signup") pendingNameRef.current = true;
    setAuth((s) => ({ ...s, submitting: true }));
    try {
      const result = await authService.verifyOtp(auth.sessionId, auth.otp);
      if (auth.mode === "login" && result.isNewUser) {
        authService.logout();
        const message = missingAccountAlert(auth.method);
        setAuth((s) => ({
          ...s,
          loggedIn: false,
          submitting: false,
          step: "phone",
          otp: "",
          sessionId: "",
          mode: "login",
        }));
        setSignupError(message);
        showToast(message);
        return false;
      }
      let loadedProfile: UserProfile = {
        name: result.user.name || "",
        email: result.user.email || "",
        phone: result.user.phoneNumber || "",
      };
      try {
        const fresh = await authService.getProfile();
        loadedProfile = {
          name: fresh.name || loadedProfile.name,
          email: fresh.email || loadedProfile.email,
          phone: fresh.phoneNumber || loadedProfile.phone,
        };
      } catch {
        // use profile from verify-otp response
      }

      if (auth.mode === "signup") {
        const draft = signupRef.current;
        const email = draft.email.trim();
        try {
          const updated = await authService.updateProfile({
            name: draft.name.trim(),
            ...(email && isValidEmail(email) ? { email } : {}),
          });
          const newProfile: UserProfile = {
            name: updated.name || draft.name.trim(),
            email: updated.email || email,
            phone: updated.phoneNumber || loadedProfile.phone || auth.phone,
          };
          const firstName = newProfile.name.split(" ")[0] || newProfile.name;
          triggerAccountReset();
          finishLoggedIn(newProfile, `Welcome to Selorg, ${firstName}!`);
        } catch (err) {
          pendingNameRef.current = true;
          setAuth((s) => ({ ...s, submitting: false, step: "details", profileStep: "email" }));
          setSignupError(formatAuthError(err, "Could not save your details. Please try again."));
        }
        return true;
      }

      finishLoggedIn(
        loadedProfile,
        loadedProfile.name
          ? `Welcome back, ${loadedProfile.name.split(" ")[0]}!`
          : "Welcome back!",
      );
      return true;
    } catch (err) {
      if (auth.mode === "login" && err instanceof ApiError && err.appCode === "USER_NOT_FOUND") {
        authService.logout();
        const message = missingAccountAlert(auth.method);
        setAuth((s) => ({
          ...s,
          loggedIn: false,
          submitting: false,
          step: "phone",
          otp: "",
          sessionId: "",
          mode: "login",
        }));
        setSignupError(message);
        showToast(message);
        return false;
      }
      if (auth.mode === "signup") pendingNameRef.current = false;
      setAuth((s) => ({ ...s, submitting: false }));
      setOtpError(formatAuthError(err, "Incorrect or expired code. Please try again."));
      return false;
    }
  }, [auth.method, auth.mode, auth.otp, auth.phone, auth.sessionId, finishLoggedIn, showToast, triggerAccountReset]);

  const continueToEmail = useCallback((phoneOverride?: string) => {
    if (!isValidPersonName(signup.name)) {
      setSignupError("Enter your name using letters (at least 2 characters).");
      return;
    }
    const phone = (phoneOverride ?? auth.phone).replace(/\D/g, "").slice(0, 10);
    if (!isValidPhone10(phone)) {
      setSignupError("Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9");
      return;
    }
    setSignupError("");
    setSignup((s) => ({ ...s, phone }));
    setAuth((s) => ({ ...s, phone, profileStep: "email" }));
  }, [auth.phone, signup.name]);

  const backToName = useCallback(() => {
    setSignupError("");
    setAuth((s) => ({ ...s, profileStep: "name" }));
  }, []);

  const sendSignupCode = useCallback(async (opts?: { skipEmail?: boolean }) => {
    const draft = signupRef.current;
    if (!isValidPersonName(draft.name)) {
      setSignupError("Enter your name using letters (at least 2 characters).");
      setAuth((s) => ({ ...s, step: "details", profileStep: "name" }));
      return;
    }
    if (!opts?.skipEmail) {
      const email = draft.email.trim();
      if (email && !isValidEmail(email)) {
        setSignupError("Enter a valid email address, or skip this step.");
        return;
      }
    } else {
      signupRef.current = { ...draft, email: "" };
      setSignup((s) => ({ ...s, email: "" }));
    }
    setSignupError("");
    await startSignup();
  }, [startSignup]);

  const completeSignup = useCallback(async (opts?: { skipEmail?: boolean }) => {
    if (!isValidPersonName(signup.name)) {
      setSignupError("Enter your name using letters (at least 2 characters).");
      setAuth((s) => ({ ...s, profileStep: "name" }));
      return;
    }
    const email = opts?.skipEmail ? "" : signup.email.trim();
    if (email && !isValidEmail(email)) {
      setSignupError("Enter a valid email address, or skip this step.");
      return;
    }
    setSignupError("");
    const firstName = signup.name.trim().split(" ")[0] ?? signup.name.trim();
    setAuth((s) => ({ ...s, submitting: true }));
    pendingNameRef.current = false;
    try {
      const updated = await authService.updateProfile({
        name: signup.name.trim(),
        ...(email ? { email } : {}),
      });
      const newProfile: UserProfile = {
        name: updated.name,
        email: updated.email || email,
        phone: updated.phoneNumber || `${dialCode} ${signup.phone || auth.phone}`,
      };
      const isSignup = auth.mode === "signup";
      if (isSignup) triggerAccountReset();
      finishLoggedIn(
        newProfile,
        isSignup ? `Welcome to Selorg, ${firstName}!` : `Welcome, ${firstName}!`,
      );
    } catch (err) {
      pendingNameRef.current = true;
      setAuth((s) => ({ ...s, submitting: false }));
      setSignupError(formatAuthError(err, "Could not save your details. Please try again."));
    }
  }, [auth.mode, auth.phone, dialCode, finishLoggedIn, signup, triggerAccountReset]);

  const logout = useCallback(() => {
    pendingNameRef.current = false;
    authService.logout();
    setAuth(INITIAL_AUTH);
    setSignup(INITIAL_SIGNUP);
    setProfile({ name: "", email: "", phone: "" });
    setProfileDraft({ name: "", email: "", phone: "" });
    closeModal();
  }, [closeModal]);

  const startEditProfile = useCallback(() => {
    setProfileDraft(profile);
    setProfileError("");
    setProfileEditing(true);
  }, [profile]);

  const cancelEditProfile = useCallback(() => {
    setProfileEditing(false);
    setProfileError("");
  }, []);

  const setProfileFieldFn = useCallback((field: keyof UserProfile, value: string) => {
    setProfileError("");
    setProfileDraft((s) => ({ ...s, [field]: value }));
  }, []);

  const saveProfile = useCallback(async () => {
    if (!isValidPersonName(profileDraft.name)) {
      setProfileError("Enter your name using letters (at least 2 characters).");
      showToast("Enter your name using letters (at least 2 characters).");
      return;
    }
    // Backend treats email as optional; only block a typed-but-invalid value.
    if (!isValidEmailOrEmpty(profileDraft.email)) {
      setProfileError("Enter a valid email address");
      showToast("Enter a valid email address");
      return;
    }
    if (!phoneLocked && !isValidPhone10(profileDraft.phone)) {
      setProfileError("Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9");
      showToast("Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9");
      return;
    }
    setProfileError("");

    const currentDigits = last10Digits(profile.phone);
    const nextDigits = last10Digits(profileDraft.phone);
    const emailPayload = profileDraft.email.trim();

    if (!phoneLocked && currentDigits !== nextDigits) {
      try {
        const { sessionId } = await authService.sendPhoneChangeOtp(profileDraft.phone);
        setPhoneChangeSessionId(sessionId);
        setPendingProfileSave(profileDraft);
        setPhoneOtp("");
        setPhoneOtpError("");
        openModal({ type: "phoneOtp" });
      } catch (err) {
        const message = formatAuthError(err, "Could not send a verification code to that number.");
        setProfileError(message);
        showToast(message);
      }
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await authService.updateProfile({
        name: profileDraft.name.trim(),
        email: emailPayload,
      });
      setProfile({
        ...profileDraft,
        name: updated.name,
        email: updated.email || emailPayload,
        phone: phoneLocked ? profile.phone : profileDraft.phone,
      });
      setProfileEditing(false);
      showToast("Profile updated");
    } catch (err) {
      const message = formatAuthError(err, "Could not update your profile.");
      setProfileError(message);
      showToast(message);
    } finally {
      setProfileSaving(false);
    }
  }, [openModal, phoneLocked, profile.phone, profileDraft, showToast]);

  const setPhoneOtpFn = useCallback((otp: string) => setPhoneOtp(otp), []);

  const verifyPhoneChange = useCallback(async () => {
    if (!phoneChangeSessionId) return;
    const result = await authService.verifyPhoneChangeOtp(phoneChangeSessionId, phoneOtp);
    if (!result.ok) {
      setPhoneOtpError(result.error ?? "Incorrect code");
      return;
    }
    if (pendingProfileSave) {
      try {
        const updated = await authService.updateProfile({
          name: pendingProfileSave.name.trim(),
          email: pendingProfileSave.email,
        });
        setProfile({ ...pendingProfileSave, name: updated.name, email: updated.email || pendingProfileSave.email });
      } catch (err) {
        setPhoneOtpError(formatAuthError(err, "Could not save your changes."));
        return;
      }
    }
    setPendingProfileSave(null);
    setPhoneChangeSessionId("");
    setPhoneOtpError("");
    setProfileEditing(false);
    closeModal();
    showToast("Profile updated");
  }, [closeModal, pendingProfileSave, phoneChangeSessionId, phoneOtp, showToast]);

  const cancelPhoneOtp = useCallback(() => {
    setPendingProfileSave(null);
    setPhoneChangeSessionId("");
    setPhoneOtpError("");
    closeModal();
  }, [closeModal]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        auth,
        profile,
        signup,
        signupError,
        dialCode,
        dialOpen,
        setDialOpen,
        setDialCode,
        setAuthMode,
        setAuthMethod,
        setAuthPhone,
        setSignupField,
        startSignup,
        startLogin,
        resendOtp,
        setOtp,
        verifyOtp,
        backToPhone,
        continueToEmail,
        backToName,
        sendSignupCode,
        completeSignup,
        logout,
        profileEditing,
        profileDraft,
        profileError,
        profileSaving,
        phoneLocked,
        startEditProfile,
        cancelEditProfile,
        setProfileField: setProfileFieldFn,
        saveProfile,
        phoneOtp,
        phoneOtpError,
        otpError,
        setPhoneOtp: setPhoneOtpFn,
        verifyPhoneChange,
        cancelPhoneOtp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function validateSignupPhoneOrEmail(auth: AuthState): { ok: boolean; error?: string } {
  if (auth.method === "email") {
    if (!isValidEmail(auth.phone)) return { ok: false, error: "Enter a valid email address" };
    return { ok: true };
  }
  return authService.validateSignupPhone(auth.phone);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
