"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import * as authService from "@/services/authService";
import { getSessionUser, getToken, onAuthChange } from "@/services/session";
import { isValidEmail, isValidPhone10, last10Digits } from "@/lib/validation";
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

interface AuthContextValue {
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
  startSignup: () => Promise<void>;
  startLogin: () => Promise<void>;
  resendOtp: () => void;
  setOtp: (otp: string) => void;
  verifyOtp: () => Promise<boolean>;
  backToPhone: () => void;
  completeSignup: () => Promise<void>;
  loginAsGuest: () => void;
  logout: () => void;
  // profile editing
  profileEditing: boolean;
  profileDraft: UserProfile;
  profileError: string;
  startEditProfile: () => void;
  cancelEditProfile: () => void;
  setProfileField: (field: keyof UserProfile, value: string) => void;
  saveProfile: () => Promise<void>;
  // phone-change re-verification
  phoneOtp: string;
  phoneOtpError: string;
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
  phone: "",
  otp: "",
  sessionId: "",
  submitting: false,
};

const INITIAL_SIGNUP: SignupDraft = { name: "", phone: "", email: "", referral: "" };

/** Maps an ApiError/Error to the text shown under the phone/otp form. */
function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showToast, closeModal, openModal } = useUI();
  const { triggerAccountReset } = useAccountReset();
  const [auth, setAuth] = useState<AuthState>(INITIAL_AUTH);
  const [profile, setProfile] = useState<UserProfile>({ name: "", email: "", phone: "" });
  const [signup, setSignup] = useState<SignupDraft>(INITIAL_SIGNUP);
  const [signupError, setSignupError] = useState("");
  const [dialCode, setDialCode] = useState(DIAL_CODES[0]!.d);
  const [dialOpen, setDialOpen] = useState(false);

  const [profileEditing, setProfileEditing] = useState(false);
  const [profileDraft, setProfileDraft] = useState<UserProfile>({ name: "", email: "", phone: "" });
  const [profileError, setProfileError] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpError, setPhoneOtpError] = useState("");
  const [phoneChangeSessionId, setPhoneChangeSessionId] = useState("");
  const [pendingProfileSave, setPendingProfileSave] = useState<UserProfile | null>(null);

  // Restore a persisted session on mount / when it changes in another tab.
  useEffect(() => {
    const hydrate = () => {
      const token = getToken();
      const user = getSessionUser();
      if (token && user) {
        const restored: UserProfile = {
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
        };
        setProfile(restored);
        setProfileDraft(restored);
        setAuth((s) => ({ ...s, loggedIn: true }));
      } else {
        setAuth((s) => (s.loggedIn ? { ...s, loggedIn: false } : s));
      }
    };
    hydrate();
    return onAuthChange(hydrate);
  }, []);

  const setAuthMode = useCallback((mode: AuthMode) => {
    setAuth((s) => ({ ...s, mode, step: "phone" }));
    setSignupError("");
  }, []);

  const setAuthMethod = useCallback((method: AuthMethod) => {
    setAuth((s) => ({ ...s, method }));
  }, []);

  const setAuthPhone = useCallback((phone: string) => {
    setAuth((s) => ({ ...s, phone }));
  }, []);

  const setSignupField = useCallback((field: keyof SignupDraft, value: string) => {
    setSignup((s) => ({ ...s, [field]: value }));
  }, []);

  const channelForMethod = (method: AuthMethod): "sms" | "whatsapp" | "email" =>
    method === "whatsapp" ? "whatsapp" : method === "email" ? "email" : "sms";

  const startSignup = useCallback(async () => {
    const result = validateSignupPhoneOrEmail(auth);
    if (!result.ok) {
      setSignupError(result.error ?? "Invalid phone number");
      return;
    }
    setSignupError("");
    setSignup((s) => ({ ...s, phone: auth.phone }));
    setAuth((s) => ({ ...s, submitting: true }));
    try {
      const { sessionId } = await authService.sendOtp(auth.phone, channelForMethod(auth.method));
      setAuth((s) => ({ ...s, step: "otp", sessionId, submitting: false }));
    } catch (err) {
      setSignupError(errorMessage(err, "Could not send the code. Please try again."));
      setAuth((s) => ({ ...s, submitting: false }));
    }
  }, [auth]);

  const startLogin = useCallback(async () => {
    const result = validateSignupPhoneOrEmail(auth);
    if (!result.ok) {
      setSignupError(result.error ?? "Enter a valid mobile number or email address");
      return;
    }
    setSignupError("");
    setAuth((s) => ({ ...s, submitting: true }));
    try {
      const { sessionId } = await authService.sendOtp(auth.phone, channelForMethod(auth.method));
      setAuth((s) => ({ ...s, step: "otp", sessionId, submitting: false }));
    } catch (err) {
      setSignupError(errorMessage(err, "Could not send the code. Please try again."));
      setAuth((s) => ({ ...s, submitting: false }));
    }
  }, [auth]);

  const resendOtp = useCallback(() => {
    if (!auth.sessionId) return;
    authService
      .resendOtp(auth.sessionId)
      .then(() => showToast("OTP resent"))
      .catch((err) => showToast(errorMessage(err, "Could not resend the code")));
  }, [auth.sessionId, showToast]);

  const setOtp = useCallback((otp: string) => {
    setAuth((s) => ({ ...s, otp }));
  }, []);

  const backToPhone = useCallback(() => {
    setAuth((s) => ({ ...s, step: "phone", otp: "", sessionId: "" }));
  }, []);

  /** Verifies the OTP against selorg-service. Signup advances to the details
   *  step; login logs the user straight in with the profile the server returns. */
  const verifyOtp = useCallback(async (): Promise<boolean> => {
    if (!auth.sessionId || !auth.otp) return false;
    setAuth((s) => ({ ...s, submitting: true }));
    try {
      const result = await authService.verifyOtp(auth.sessionId, auth.otp);
      setAuth((s) => ({ ...s, submitting: false }));
      if (auth.mode === "signup") {
        setSignup((s) => ({ ...s, phone: result.user.phoneNumber || auth.phone }));
        setAuth((s) => ({ ...s, step: "details" }));
      } else {
        const loadedProfile: UserProfile = {
          name: result.user.name || "",
          email: result.user.email || "",
          phone: result.user.phoneNumber || "",
        };
        setProfile(loadedProfile);
        setProfileDraft(loadedProfile);
        setAuth((s) => ({ ...s, loggedIn: true }));
        showToast(result.user.name ? `Welcome back, ${result.user.name.split(" ")[0]}!` : "Welcome back!");
      }
      return true;
    } catch {
      setAuth((s) => ({ ...s, submitting: false }));
      return false;
    }
  }, [auth.mode, auth.otp, auth.phone, auth.sessionId, showToast]);

  const completeSignup = useCallback(async () => {
    if (!signup.name.trim()) {
      setSignupError("Please enter your full name");
      return;
    }
    if (signup.email && !isValidEmail(signup.email)) {
      setSignupError("Enter a valid email address");
      return;
    }
    setSignupError("");
    const firstName = signup.name.trim().split(" ")[0] ?? signup.name.trim();
    try {
      const updated = await authService.updateProfile({
        name: signup.name.trim(),
        email: signup.email || undefined,
      });
      const newProfile: UserProfile = {
        name: updated.name,
        email: updated.email || "",
        phone: updated.phoneNumber || `${dialCode} ${signup.phone || auth.phone}`,
      };
      setProfile(newProfile);
      setProfileDraft(newProfile);
      setAuth((s) => ({ ...s, loggedIn: true }));
      triggerAccountReset();
      showToast(`Welcome to Selorg, ${firstName}!`);
    } catch (err) {
      setSignupError(errorMessage(err, "Could not save your details. Please try again."));
    }
  }, [auth.phone, dialCode, showToast, signup, triggerAccountReset]);

  const loginAsGuest = useCallback(() => {
    setAuth((s) => ({ ...s, loggedIn: true }));
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setAuth(INITIAL_AUTH);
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
    setProfileDraft((s) => ({ ...s, [field]: value }));
  }, []);

  const saveProfile = useCallback(async () => {
    if (!profileDraft.name.trim() || profileDraft.name.trim().length < 2) {
      setProfileError("Name looks too short");
      return;
    }
    if (!isValidEmail(profileDraft.email)) {
      setProfileError("Enter a valid email address");
      return;
    }
    if (!isValidPhone10(profileDraft.phone)) {
      setProfileError("Enter a valid 10-digit mobile number");
      return;
    }
    setProfileError("");

    const currentDigits = last10Digits(profile.phone);
    const nextDigits = last10Digits(profileDraft.phone);

    if (currentDigits !== nextDigits) {
      try {
        const { sessionId } = await authService.sendPhoneChangeOtp(profileDraft.phone);
        setPhoneChangeSessionId(sessionId);
        setPendingProfileSave(profileDraft);
        setPhoneOtp("");
        setPhoneOtpError("");
        openModal({ type: "phoneOtp" });
      } catch (err) {
        setProfileError(errorMessage(err, "Could not send a verification code to that number."));
      }
      return;
    }

    try {
      const updated = await authService.updateProfile({
        name: profileDraft.name.trim(),
        email: profileDraft.email,
      });
      setProfile({ ...profileDraft, name: updated.name, email: updated.email || profileDraft.email });
      setProfileEditing(false);
    } catch (err) {
      setProfileError(errorMessage(err, "Could not update your profile."));
    }
  }, [openModal, profile.phone, profileDraft]);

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
        setPhoneOtpError(errorMessage(err, "Could not save your changes."));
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
        completeSignup,
        loginAsGuest,
        logout,
        profileEditing,
        profileDraft,
        profileError,
        startEditProfile,
        cancelEditProfile,
        setProfileField: setProfileFieldFn,
        saveProfile,
        phoneOtp,
        phoneOtpError,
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
