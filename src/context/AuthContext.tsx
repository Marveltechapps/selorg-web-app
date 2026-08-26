"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  validateSignupPhone,
  verifyAuthOtp,
  verifyPhoneChangeOtp,
} from "@/services/authService";
import { isValidEmail, isValidPhone10, last10Digits } from "@/lib/validation";
import { DIAL_CODES } from "@/lib/constants";
import { SEED_PROFILE } from "@/lib/data/seed";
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
  startSignup: () => void;
  startLogin: () => void;
  resendOtp: () => void;
  setOtp: (otp: string) => void;
  verifyOtp: () => boolean;
  backToPhone: () => void;
  completeSignup: () => void;
  loginAsGuest: () => void;
  logout: () => void;
  // profile editing
  profileEditing: boolean;
  profileDraft: UserProfile;
  profileError: string;
  startEditProfile: () => void;
  cancelEditProfile: () => void;
  setProfileField: (field: keyof UserProfile, value: string) => void;
  saveProfile: () => void;
  // phone-change re-verification
  phoneOtp: string;
  phoneOtpError: string;
  setPhoneOtp: (otp: string) => void;
  verifyPhoneChange: () => void;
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
};

const INITIAL_SIGNUP: SignupDraft = { name: "", phone: "", email: "", referral: "" };

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showToast, closeModal, openModal } = useUI();
  const { triggerAccountReset } = useAccountReset();
  const [auth, setAuth] = useState<AuthState>(INITIAL_AUTH);
  const [profile, setProfile] = useState<UserProfile>(SEED_PROFILE);
  const [signup, setSignup] = useState<SignupDraft>(INITIAL_SIGNUP);
  const [signupError, setSignupError] = useState("");
  const [dialCode, setDialCode] = useState(DIAL_CODES[0]!.d);
  const [dialOpen, setDialOpen] = useState(false);

  const [profileEditing, setProfileEditing] = useState(false);
  const [profileDraft, setProfileDraft] = useState<UserProfile>(SEED_PROFILE);
  const [profileError, setProfileError] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpError, setPhoneOtpError] = useState("");
  const [pendingProfileSave, setPendingProfileSave] = useState<UserProfile | null>(null);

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

  const startSignup = useCallback(() => {
    const result = validateSignupPhone(auth.phone);
    if (!result.ok) {
      setSignupError(result.error ?? "Invalid phone number");
      return;
    }
    setSignupError("");
    setSignup((s) => ({ ...s, phone: auth.phone }));
    setAuth((s) => ({ ...s, step: "otp" }));
  }, [auth.phone]);

  const startLogin = useCallback(() => {
    setAuth((s) => ({ ...s, step: "otp" }));
  }, []);

  const resendOtp = useCallback(() => {
    showToast("OTP resent · use 1234");
  }, [showToast]);

  const setOtp = useCallback((otp: string) => {
    setAuth((s) => ({ ...s, otp }));
  }, []);

  const backToPhone = useCallback(() => {
    setAuth((s) => ({ ...s, step: "phone", otp: "" }));
  }, []);

  /** Any 4+ digit code succeeds. Signup advances to the details step; login logs in immediately. */
  const verifyOtp = useCallback((): boolean => {
    if (!verifyAuthOtp(auth.otp)) return false;
    if (auth.mode === "signup") {
      setAuth((s) => ({ ...s, step: "details" }));
    } else {
      setAuth((s) => ({ ...s, loggedIn: true }));
      showToast(`Welcome back, ${profile.name.split(" ")[0]}!`);
    }
    return true;
  }, [auth.mode, auth.otp, profile.name, showToast]);

  const completeSignup = useCallback(() => {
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
    const email =
      signup.email ||
      `${signup.name.trim().toLowerCase().replace(/\s+/g, ".")}@email.com`;
    const newProfile: UserProfile = {
      name: signup.name.trim(),
      email,
      phone: `${dialCode} ${signup.phone || auth.phone}`,
    };
    setProfile(newProfile);
    setProfileDraft(newProfile);
    setAuth((s) => ({ ...s, loggedIn: true }));
    triggerAccountReset();
    showToast(`Welcome to Selorg, ${firstName}!`);
  }, [auth.phone, dialCode, showToast, signup, triggerAccountReset]);

  const loginAsGuest = useCallback(() => {
    setAuth((s) => ({ ...s, loggedIn: true }));
  }, []);

  const logout = useCallback(() => {
    setAuth(INITIAL_AUTH);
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

  const saveProfile = useCallback(() => {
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
      setPendingProfileSave(profileDraft);
      setPhoneOtp("");
      setPhoneOtpError("");
      openModal({ type: "phoneOtp" });
      return;
    }

    setProfile(profileDraft);
    setProfileEditing(false);
  }, [openModal, profile.phone, profileDraft]);

  const setPhoneOtpFn = useCallback((otp: string) => setPhoneOtp(otp), []);

  const verifyPhoneChange = useCallback(() => {
    const result = verifyPhoneChangeOtp(phoneOtp);
    if (!result.ok) {
      setPhoneOtpError(result.error ?? "Incorrect code");
      return;
    }
    if (pendingProfileSave) {
      setProfile(pendingProfileSave);
    }
    setPendingProfileSave(null);
    setPhoneOtpError("");
    setProfileEditing(false);
    closeModal();
    showToast("Profile updated");
  }, [closeModal, pendingProfileSave, phoneOtp, showToast]);

  const cancelPhoneOtp = useCallback(() => {
    setPendingProfileSave(null);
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

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
