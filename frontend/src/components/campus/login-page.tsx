import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, GraduationCap, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  beginCognitoSignIn,
  CampusApiError,
  completeCognitoSignIn,
  confirmAccount,
  confirmMfaSignIn,
  confirmPasswordReset,
  isCognitoConfigured,
  isGoogleSignInConfigured,
  registerWithPassword,
  requestPasswordReset,
  resendAccountConfirmation,
  signInWithPassword,
  type PasswordSignInResult,
} from "@/lib/campus-api";

type AuthView =
  "options" | "signin" | "signup" | "confirm-signup" | "forgot-password" | "reset-password" | "mfa";

const authHeadings: Record<AuthView, { eyebrow: string; title: string; intro: string }> = {
  options: {
    eyebrow: "YOUR CAMPUS STARTS HERE",
    title: "Welcome back.",
    intro: "Sign in or create an account to find your people and make campus yours.",
  },
  signin: {
    eyebrow: "EXISTING STUDENTS",
    title: "Sign in to CampusSync",
    intro: "Use the email address and password on your student account.",
  },
  signup: {
    eyebrow: "NEW TO CAMPUSSYNC?",
    title: "Create your account",
    intro: "Set up your student account to get started.",
  },
  "confirm-signup": {
    eyebrow: "EMAIL VERIFICATION",
    title: "Check your inbox",
    intro: "Enter the verification code we sent to your email address.",
  },
  "forgot-password": {
    eyebrow: "ACCOUNT RECOVERY",
    title: "Forgot your password?",
    intro: "We’ll send a reset code to the email address on your account.",
  },
  "reset-password": {
    eyebrow: "ACCOUNT RECOVERY",
    title: "Choose a new password",
    intro: "Enter the reset code from your email and choose a new password.",
  },
  mfa: {
    eyebrow: "EXTRA SECURITY",
    title: "Verify it’s you",
    intro: "Enter the code from your authenticator app or text message.",
  },
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function LoginPage() {
  const navigate = useNavigate();
  const configured = isCognitoConfigured();
  const googleConfigured = isGoogleSignInConfigured();
  const [view, setView] = useState<AuthView>("options");
  const [authError, setAuthError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [signInForm, setSignInForm] = useState({ email: "", password: "" });
  const [createForm, setCreateForm] = useState({
    fullName: "",
    college: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [mfaChallenge, setMfaChallenge] = useState<Extract<
    PasswordSignInResult,
    { kind: "challenge" }
  > | null>(null);

  useEffect(() => {
    let active = true;
    completeCognitoSignIn()
      .then((student) => {
        if (active && student) void navigate({ to: "/" });
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthError(error instanceof Error ? error.message : "Sign-in could not be completed.");
        }
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  const openView = (nextView: AuthView) => {
    setAuthError("");
    setNotice("");
    setView(nextView);
  };

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await signInWithPassword(signInForm.email, signInForm.password);
      if (result.kind === "challenge") {
        setMfaChallenge(result);
        setVerificationCode("");
        setView("mfa");
        return;
      }
      window.location.assign("/");
    } catch (error) {
      setAuthError(errorMessage(error, "You could not be signed in."));
      if (error instanceof CampusApiError && error.code === "UserNotConfirmedException") {
        setConfirmationEmail(signInForm.email.trim().toLowerCase());
        setView("confirm-signup");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setNotice("");
    if (createForm.password !== createForm.confirmPassword) {
      setAuthError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      const email = createForm.email.trim().toLowerCase();
      const result = await registerWithPassword(createForm);
      setConfirmationEmail(email);
      setSignInForm({ email, password: "" });
      setCreateForm((current) => ({ ...current, password: "", confirmPassword: "" }));
      setVerificationCode("");
      if (result.confirmed) {
        setNotice("Your account is ready. Sign in to continue.");
        setView("signin");
      } else {
        setNotice(`We sent a verification code to ${email}.`);
        setView("confirm-signup");
      }
    } catch (error) {
      setAuthError(errorMessage(error, "Your account could not be created."));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setNotice("");
    setBusy(true);
    try {
      await confirmAccount(confirmationEmail, verificationCode);
      setSignInForm((current) => ({ ...current, email: confirmationEmail, password: "" }));
      setVerificationCode("");
      setNotice("Your email is verified. Sign in to continue.");
      setView("signin");
    } catch (error) {
      setAuthError(errorMessage(error, "Your email could not be verified."));
    } finally {
      setBusy(false);
    }
  };

  const handleResendConfirmation = async () => {
    setAuthError("");
    setNotice("");
    setBusy(true);
    try {
      await resendAccountConfirmation(confirmationEmail);
      setNotice(`A new verification code was sent to ${confirmationEmail}.`);
    } catch (error) {
      setAuthError(errorMessage(error, "A new verification code could not be sent."));
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPasswordReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setNotice("");
    setBusy(true);
    try {
      const email = recoveryEmail.trim().toLowerCase();
      await requestPasswordReset(email);
      setRecoveryEmail(email);
      setVerificationCode("");
      setNotice(`We sent a password reset code to ${email}.`);
      setView("reset-password");
    } catch (error) {
      setAuthError(errorMessage(error, "A password reset code could not be sent."));
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setNotice("");
    if (newPassword !== confirmNewPassword) {
      setAuthError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      await confirmPasswordReset({
        email: recoveryEmail,
        confirmationCode: verificationCode,
        newPassword,
      });
      setSignInForm({ email: recoveryEmail, password: "" });
      setNewPassword("");
      setConfirmNewPassword("");
      setVerificationCode("");
      setNotice("Your password has been reset. Sign in with your new password.");
      setView("signin");
    } catch (error) {
      setAuthError(errorMessage(error, "Your password could not be reset."));
    } finally {
      setBusy(false);
    }
  };

  const handleMfa = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mfaChallenge) return;
    setAuthError("");
    setBusy(true);
    try {
      await confirmMfaSignIn(mfaChallenge, verificationCode);
      window.location.assign("/");
    } catch (error) {
      setAuthError(errorMessage(error, "The verification code could not be confirmed."));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setBusy(true);
    try {
      await beginCognitoSignIn("signin", "Google");
    } catch (error) {
      setAuthError(errorMessage(error, "Google sign-in could not be started."));
      setBusy(false);
    }
  };

  const heading = authHeadings[view];
  const googleButton = (
    <Button
      type="button"
      className="login-google-action"
      variant="outline"
      disabled={!googleConfigured || busy}
      onClick={() => void handleGoogleSignIn()}
    >
      <span className="google-mark" aria-hidden="true">
        G
      </span>
      Continue with Google
    </Button>
  );
  const configurationNote = !configured && (
    <p className="login-config-note" role="status">
      Account access isn’t configured yet. Set <code>VITE_COGNITO_REGION</code> and{" "}
      <code>VITE_COGNITO_CLIENT_ID</code> in <code>frontend/.env</code>, then restart the frontend.
    </p>
  );

  return (
    <main className="login-page">
      <div className="login-layout">
        <section className="login-story">
          <Link to="/" className="login-brand">
            <span className="login-brand-mark">
              <GraduationCap aria-hidden="true" size={24} />
            </span>
            <span>
              Campus<span>Sync</span>
              <small>Your campus, connected.</small>
            </span>
          </Link>
          <div className="login-copy">
            <span className="login-kicker">
              <Sparkles aria-hidden="true" size={15} />
              Nobody left behind
            </span>
            <h1>
              College feels better
              <br />
              <span>when we find our people.</span>
            </h1>
            <p>
              A calmer, kinder way to stay in the loop, explore what’s possible, and feel more at
              home on campus.
            </p>
          </div>
          <div className="login-visual" aria-hidden="true">
            <img src="/campus.svg" alt="" />
            <div className="login-float-card login-float-card-top">
              <span className="login-float-icon is-lavender">
                <Sparkles size={16} />
              </span>
              <span>
                <strong>Find your next step</strong>
                <small>One helpful thing at a time</small>
              </span>
            </div>
            <div className="login-float-card login-float-card-bottom">
              <span className="login-float-icon is-green">
                <UsersRound size={16} />
              </span>
              <span>
                <strong>Belong at your own pace</strong>
                <small>Connection, without pressure</small>
              </span>
            </div>
          </div>
          <div className="login-promises">
            <div>
              <UsersRound aria-hidden="true" size={18} />
              <span>
                <strong>People who get it</strong>
                <small>Find students with shared interests.</small>
              </span>
            </div>
            <div>
              <ShieldCheck aria-hidden="true" size={18} />
              <span>
                <strong>Your profile, your choice</strong>
                <small>You choose whether your profile is discoverable.</small>
              </span>
            </div>
          </div>
          <p className="login-footer">
            Made for every kind of student <span>♥</span>
          </p>
        </section>

        <section className="login-card">
          <div className="login-card-mark">
            <GraduationCap aria-hidden="true" size={24} />
          </div>
          {view !== "options" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="login-back-action"
              onClick={() => openView("options")}
            >
              <ArrowLeft aria-hidden="true" />
              Back
            </Button>
          )}
          <div className="login-card-heading">
            <p className="login-card-eyebrow">{heading.eyebrow}</p>
            <h2>{heading.title}</h2>
            <p>{heading.intro}</p>
          </div>

          {notice && (
            <p className="login-success-note" role="status">
              {notice}
            </p>
          )}
          {authError && (
            <p className="login-error-note" role="alert">
              {authError}
            </p>
          )}

          {view === "options" && (
            <>
              <div className="login-actions">
                <Button
                  type="button"
                  className="login-primary-action"
                  onClick={() => openView("signin")}
                >
                  Sign in
                </Button>
                <Button
                  type="button"
                  className="login-secondary-action"
                  variant="outline"
                  onClick={() => openView("signup")}
                >
                  Create Account
                </Button>
              </div>
              <div className="login-alternative">
                <Button
                  type="button"
                  variant="link"
                  className="login-inline-link"
                  onClick={() => {
                    setRecoveryEmail("");
                    openView("forgot-password");
                  }}
                >
                  Forgot Password?
                </Button>
                {googleButton}
                {!googleConfigured && (
                  <p className="login-provider-note">
                    Google sign-in is optional and needs to be enabled in Cognito.
                  </p>
                )}
              </div>
            </>
          )}

          {view === "signin" && (
            <form className="login-form" onSubmit={(event) => void handleSignIn(event)}>
              <label className="login-field" htmlFor="signin-email">
                Email address
                <input
                  id="signin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={signInForm.email}
                  onChange={(event) =>
                    setSignInForm((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </label>
              <label className="login-field" htmlFor="signin-password">
                Password
                <input
                  id="signin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={signInForm.password}
                  onChange={(event) =>
                    setSignInForm((current) => ({ ...current, password: event.target.value }))
                  }
                />
              </label>
              <div className="login-form-tools">
                <Button
                  type="button"
                  variant="link"
                  className="login-inline-link"
                  onClick={() => {
                    setRecoveryEmail(signInForm.email);
                    openView("forgot-password");
                  }}
                >
                  Forgot Password?
                </Button>
              </div>
              <Button type="submit" className="login-primary-action" disabled={!configured || busy}>
                {busy ? "Signing in..." : "Sign In"}
              </Button>
              {googleButton}
              {!googleConfigured && (
                <p className="login-provider-note">
                  Google sign-in is optional and needs to be enabled in Cognito.
                </p>
              )}
              <p className="login-action-hint">
                New to CampusSync?{" "}
                <button type="button" onClick={() => openView("signup")}>
                  Create an account
                </button>
              </p>
            </form>
          )}

          {view === "signup" && (
            <form className="login-form" onSubmit={(event) => void handleCreateAccount(event)}>
              <label className="login-field" htmlFor="signup-name">
                Full name
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  value={createForm.fullName}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, fullName: event.target.value }))
                  }
                />
              </label>
              <label className="login-field" htmlFor="signup-college">
                College name
                <input
                  id="signup-college"
                  name="college"
                  type="text"
                  autoComplete="organization"
                  maxLength={160}
                  required
                  value={createForm.college}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, college: event.target.value }))
                  }
                />
              </label>
              <label className="login-field" htmlFor="signup-email">
                Email address
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={createForm.email}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </label>
              <div className="login-form-grid">
                <label className="login-field" htmlFor="signup-password">
                  Password
                  <input
                    id="signup-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    required
                    value={createForm.password}
                    onChange={(event) =>
                      setCreateForm((current) => ({ ...current, password: event.target.value }))
                    }
                  />
                </label>
                <label className="login-field" htmlFor="signup-confirm-password">
                  Confirm password
                  <input
                    id="signup-confirm-password"
                    name="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    required
                    value={createForm.confirmPassword}
                    onChange={(event) =>
                      setCreateForm((current) => ({
                        ...current,
                        confirmPassword: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>
              <p className="login-provider-note">
                Use at least 12 characters with uppercase and lowercase letters, a number, and a
                symbol.
              </p>
              <Button type="submit" className="login-primary-action" disabled={!configured || busy}>
                {busy ? "Creating account..." : "Create Account"}
              </Button>
              <p className="login-action-hint">
                Already registered?{" "}
                <button type="button" onClick={() => openView("signin")}>
                  Sign in
                </button>
              </p>
            </form>
          )}

          {view === "confirm-signup" && (
            <form className="login-form" onSubmit={(event) => void handleConfirmAccount(event)}>
              <p className="login-provider-note">Verification code sent to {confirmationEmail}.</p>
              <label className="login-field" htmlFor="signup-code">
                Verification code
                <input
                  id="signup-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  required
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value)}
                />
              </label>
              <Button type="submit" className="login-primary-action" disabled={!configured || busy}>
                {busy ? "Verifying..." : "Verify email"}
              </Button>
              <Button
                type="button"
                variant="link"
                className="login-inline-link"
                disabled={!configured || busy}
                onClick={() => void handleResendConfirmation()}
              >
                Resend verification code
              </Button>
            </form>
          )}

          {view === "forgot-password" && (
            <form
              className="login-form"
              onSubmit={(event) => void handleRequestPasswordReset(event)}
            >
              <label className="login-field" htmlFor="recovery-email">
                Email address
                <input
                  id="recovery-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                />
              </label>
              <Button type="submit" className="login-primary-action" disabled={!configured || busy}>
                {busy ? "Sending code..." : "Send reset code"}
              </Button>
            </form>
          )}

          {view === "reset-password" && (
            <form className="login-form" onSubmit={(event) => void handleResetPassword(event)}>
              <label className="login-field" htmlFor="reset-code">
                Password reset code
                <input
                  id="reset-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  required
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value)}
                />
              </label>
              <label className="login-field" htmlFor="reset-password">
                New password
                <input
                  id="reset-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
              </label>
              <label className="login-field" htmlFor="reset-confirm-password">
                Confirm new password
                <input
                  id="reset-confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={confirmNewPassword}
                  onChange={(event) => setConfirmNewPassword(event.target.value)}
                />
              </label>
              <Button type="submit" className="login-primary-action" disabled={!configured || busy}>
                {busy ? "Updating password..." : "Reset password"}
              </Button>
            </form>
          )}

          {view === "mfa" && (
            <form className="login-form" onSubmit={(event) => void handleMfa(event)}>
              <label className="login-field" htmlFor="mfa-code">
                Verification code
                <input
                  id="mfa-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  required
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value)}
                />
              </label>
              <Button
                type="submit"
                className="login-primary-action"
                disabled={!configured || busy || !mfaChallenge}
              >
                {busy ? "Verifying..." : "Verify and continue"}
              </Button>
            </form>
          )}

          {configurationNote}
          <div className="login-security-note">
            <ShieldCheck aria-hidden="true" size={18} />
            <p>Your password stays with Cognito. CampusSync never asks for or stores it.</p>
          </div>
          <p className="login-account-note">
            A student account is required to access your personalized workspace.
          </p>
        </section>
      </div>
    </main>
  );
}
