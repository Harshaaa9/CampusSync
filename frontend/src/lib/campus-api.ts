import {
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
  ConfirmSignUpCommand,
  ForgotPasswordCommand,
  InitiateAuthCommand,
  ResendConfirmationCodeCommand,
  RespondToAuthChallengeCommand,
  SignUpCommand,
  type AuthenticationResultType,
} from "@aws-sdk/client-cognito-identity-provider";

const ACCESS_TOKEN_KEY = "campussync.access-token";
const ID_TOKEN_KEY = "campussync.id-token";
const CODE_VERIFIER_KEY = "campussync.code-verifier";
const OAUTH_STATE_KEY = "campussync.oauth-state";
const OAUTH_NONCE_KEY = "campussync.oauth-nonce";

type CognitoConfig = {
  region: string;
  clientId: string;
  domain?: string;
  redirectUri: string;
};

export type SignedInStudent = {
  sub: string;
  name: string;
  email?: string;
  college?: string;
};

export class CampusApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "CampusApiError";
  }
}

export type PasswordSignInResult =
  | { kind: "signed-in"; student: SignedInStudent }
  | {
      kind: "challenge";
      challengeName: "SMS_MFA" | "SOFTWARE_TOKEN_MFA";
      session: string;
      username: string;
    };

let cognitoClient: CognitoIdentityProviderClient | undefined;

function getCognitoConfig(): CognitoConfig | null {
  const domain = import.meta.env["VITE_COGNITO_DOMAIN"]?.replace(/\/$/, "");
  const clientId = import.meta.env["VITE_COGNITO_CLIENT_ID"];
  const region =
    import.meta.env["VITE_COGNITO_REGION"] ||
    domain?.match(/\.auth\.([a-z0-9-]+)\.amazoncognito\.com$/i)?.[1];
  if (!region || !clientId) return null;
  return {
    region,
    clientId,
    ...(domain ? { domain } : {}),
    redirectUri:
      import.meta.env["VITE_COGNITO_REDIRECT_URI"] ||
      (typeof window === "undefined" ? "" : window.location.origin),
  };
}

export function isCognitoConfigured() {
  return getCognitoConfig() !== null;
}

export function isGoogleSignInConfigured() {
  const config = getCognitoConfig();
  return Boolean(config?.domain && import.meta.env["VITE_COGNITO_GOOGLE_ENABLED"] === "true");
}

function getCognitoClient() {
  const config = getCognitoConfig();
  if (!config) {
    throw new CampusApiError(
      "Cognito is not configured. Set VITE_COGNITO_REGION and VITE_COGNITO_CLIENT_ID.",
      503,
    );
  }
  cognitoClient ??= new CognitoIdentityProviderClient({ region: config.region });
  return { client: cognitoClient, config };
}

export function getSignedInStudent(): SignedInStudent | null {
  const token = sessionStorage.getItem(ID_TOKEN_KEY);
  if (!token) return null;
  try {
    const claims = JSON.parse(decodeBase64Url(token.split(".")[1] ?? "")) as {
      sub?: unknown;
      name?: unknown;
      email?: unknown;
      "custom:college"?: unknown;
      exp?: unknown;
    };
    if (
      typeof claims.sub !== "string" ||
      typeof claims.exp !== "number" ||
      claims.exp * 1000 <= Date.now()
    ) {
      throw new CampusApiError("Your sign-in has expired. Please sign in again.", 401);
    }
    return {
      sub: claims.sub,
      name: typeof claims.name === "string" ? claims.name : "CampusSync student",
      ...(typeof claims.email === "string" ? { email: claims.email } : {}),
      ...(typeof claims["custom:college"] === "string"
        ? { college: claims["custom:college"] }
        : {}),
    };
  } catch (error) {
    if (error instanceof CampusApiError) throw error;
    throw new CampusApiError("The saved sign-in is invalid. Please sign in again.", 401);
  }
}

export async function registerWithPassword(input: {
  fullName: string;
  college: string;
  email: string;
  password: string;
}) {
  const { client, config } = getCognitoClient();
  const email = input.email.trim().toLowerCase();
  try {
    const result = await client.send(
      new SignUpCommand({
        ClientId: config.clientId,
        Username: email,
        Password: input.password,
        UserAttributes: [
          { Name: "email", Value: email },
          { Name: "name", Value: input.fullName.trim() },
          { Name: "custom:college", Value: input.college.trim() },
        ],
      }),
    );
    return { confirmed: result.UserConfirmed === true };
  } catch (error) {
    throw cognitoError(error, "Your account could not be created.");
  }
}

export async function confirmAccount(email: string, confirmationCode: string) {
  const { client, config } = getCognitoClient();
  try {
    await client.send(
      new ConfirmSignUpCommand({
        ClientId: config.clientId,
        Username: email.trim().toLowerCase(),
        ConfirmationCode: confirmationCode.trim(),
      }),
    );
  } catch (error) {
    throw cognitoError(error, "Your email could not be verified.");
  }
}

export async function resendAccountConfirmation(email: string) {
  const { client, config } = getCognitoClient();
  try {
    await client.send(
      new ResendConfirmationCodeCommand({
        ClientId: config.clientId,
        Username: email.trim().toLowerCase(),
      }),
    );
  } catch (error) {
    throw cognitoError(error, "A new verification code could not be sent.");
  }
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<PasswordSignInResult> {
  const { client, config } = getCognitoClient();
  const username = email.trim().toLowerCase();
  try {
    const result = await client.send(
      new InitiateAuthCommand({
        AuthFlow: "USER_PASSWORD_AUTH",
        ClientId: config.clientId,
        AuthParameters: { USERNAME: username, PASSWORD: password },
      }),
    );
    if (result.ChallengeName) {
      if (
        (result.ChallengeName === "SMS_MFA" || result.ChallengeName === "SOFTWARE_TOKEN_MFA") &&
        result.Session
      ) {
        return {
          kind: "challenge",
          challengeName: result.ChallengeName,
          session: result.Session,
          username,
        };
      }
      throw new CampusApiError(
        "This account requires an authentication step that CampusSync does not support yet.",
        409,
        result.ChallengeName,
      );
    }
    return { kind: "signed-in", student: storeAuthenticationResult(result.AuthenticationResult) };
  } catch (error) {
    throw cognitoError(error, "You could not be signed in.");
  }
}

export async function confirmMfaSignIn(
  challenge: Extract<PasswordSignInResult, { kind: "challenge" }>,
  code: string,
) {
  const { client, config } = getCognitoClient();
  const responseKey =
    challenge.challengeName === "SMS_MFA" ? "SMS_MFA_CODE" : "SOFTWARE_TOKEN_MFA_CODE";
  try {
    const result = await client.send(
      new RespondToAuthChallengeCommand({
        ClientId: config.clientId,
        ChallengeName: challenge.challengeName,
        Session: challenge.session,
        ChallengeResponses: {
          USERNAME: challenge.username,
          [responseKey]: code.trim(),
        },
      }),
    );
    return storeAuthenticationResult(result.AuthenticationResult);
  } catch (error) {
    throw cognitoError(error, "The verification code could not be confirmed.");
  }
}

export async function requestPasswordReset(email: string) {
  const { client, config } = getCognitoClient();
  try {
    await client.send(
      new ForgotPasswordCommand({
        ClientId: config.clientId,
        Username: email.trim().toLowerCase(),
      }),
    );
  } catch (error) {
    throw cognitoError(error, "A password reset code could not be sent.");
  }
}

export async function confirmPasswordReset(input: {
  email: string;
  confirmationCode: string;
  newPassword: string;
}) {
  const { client, config } = getCognitoClient();
  try {
    await client.send(
      new ConfirmForgotPasswordCommand({
        ClientId: config.clientId,
        Username: input.email.trim().toLowerCase(),
        ConfirmationCode: input.confirmationCode.trim(),
        Password: input.newPassword,
      }),
    );
  } catch (error) {
    throw cognitoError(error, "Your password could not be reset.");
  }
}

export async function beginCognitoSignIn(
  mode: "signin" | "signup" = "signin",
  identityProvider?: "Google",
) {
  const config = getCognitoConfig();
  if (!config?.domain) {
    throw new CampusApiError(
      "Cognito hosted sign-in is not configured. Set VITE_COGNITO_DOMAIN.",
      503,
    );
  }
  const verifier = randomBase64Url(48);
  const state = randomBase64Url(32);
  const nonce = randomBase64Url(32);
  const challenge = await createCodeChallenge(verifier);
  sessionStorage.setItem(CODE_VERIFIER_KEY, verifier);
  sessionStorage.setItem(OAUTH_STATE_KEY, state);
  sessionStorage.setItem(OAUTH_NONCE_KEY, nonce);

  const authorizeUrl = new URL(`${config.domain}/oauth2/authorize`);
  const authorizeParams = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: "openid email profile aws.cognito.signin.user.admin",
    state,
    nonce,
    code_challenge_method: "S256",
    code_challenge: challenge,
  });
  if (identityProvider) authorizeParams.set("identity_provider", identityProvider);
  if (mode === "signup") authorizeParams.set("screen_hint", "signup");
  authorizeUrl.search = authorizeParams.toString();
  window.location.assign(authorizeUrl);
}

export async function completeCognitoSignIn() {
  const config = getCognitoConfig();
  if (!config?.domain) return getSignedInStudent();

  const callbackUrl = new URL(window.location.href);
  const code = callbackUrl.searchParams.get("code");
  const oauthError = callbackUrl.searchParams.get("error");
  if (oauthError) {
    callbackUrl.searchParams.delete("error");
    callbackUrl.searchParams.delete("error_description");
    window.history.replaceState(
      {},
      "",
      `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`,
    );
    throw new CampusApiError("Cognito sign-in was cancelled or denied.", 401);
  }
  if (!code) return getSignedInStudent();

  const returnedState = callbackUrl.searchParams.get("state");
  const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
  const verifier = sessionStorage.getItem(CODE_VERIFIER_KEY);
  const expectedNonce = sessionStorage.getItem(OAUTH_NONCE_KEY);
  sessionStorage.removeItem(OAUTH_STATE_KEY);
  sessionStorage.removeItem(CODE_VERIFIER_KEY);
  sessionStorage.removeItem(OAUTH_NONCE_KEY);
  if (!returnedState || returnedState !== expectedState || !verifier || !expectedNonce) {
    throw new CampusApiError("Cognito sign-in could not be verified. Please try again.", 400);
  }

  const tokenResponse = await fetch(`${config.domain}/oauth2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: config.clientId,
      code,
      redirect_uri: config.redirectUri,
      code_verifier: verifier,
    }),
  });
  if (!tokenResponse.ok) {
    throw new CampusApiError("Cognito sign-in failed. Please try again.", tokenResponse.status);
  }
  const tokens = (await tokenResponse.json()) as {
    access_token?: unknown;
    id_token?: unknown;
  };
  if (typeof tokens.access_token !== "string" || typeof tokens.id_token !== "string") {
    throw new CampusApiError("Cognito returned an incomplete sign-in response.", 502);
  }
  const idTokenClaims = JSON.parse(decodeBase64Url(tokens.id_token.split(".")[1] ?? "")) as {
    nonce?: unknown;
  };
  if (idTokenClaims.nonce !== expectedNonce) {
    throw new CampusApiError("Cognito sign-in could not be verified. Please try again.", 401);
  }

  sessionStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
  sessionStorage.setItem(ID_TOKEN_KEY, tokens.id_token);
  callbackUrl.searchParams.delete("code");
  callbackUrl.searchParams.delete("state");
  callbackUrl.searchParams.delete("session_state");
  window.history.replaceState(
    {},
    "",
    `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`,
  );
  return getSignedInStudent();
}

export function signOutOfCognito() {
  const config = getCognitoConfig();
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(ID_TOKEN_KEY);
  if (!config?.domain) return;
  const logoutUrl = new URL(`${config.domain}/logout`);
  logoutUrl.search = new URLSearchParams({
    client_id: config.clientId,
    logout_uri: config.redirectUri,
  }).toString();
  window.location.assign(logoutUrl);
}

function storeAuthenticationResult(result?: AuthenticationResultType): SignedInStudent {
  if (!result?.AccessToken || !result.IdToken) {
    throw new CampusApiError("Cognito returned an incomplete sign-in response.", 502);
  }
  sessionStorage.setItem(ACCESS_TOKEN_KEY, result.AccessToken);
  sessionStorage.setItem(ID_TOKEN_KEY, result.IdToken);
  const student = getSignedInStudent();
  if (!student) {
    throw new CampusApiError("Cognito did not return a valid student account.", 502);
  }
  return student;
}

function cognitoError(error: unknown, fallback: string) {
  if (error instanceof CampusApiError) return error;
  const code = error instanceof Error ? error.name : undefined;
  const messages: Record<string, string> = {
    CodeMismatchException: "That code is incorrect. Check your email and try again.",
    ExpiredCodeException: "That code has expired. Request a new one and try again.",
    InvalidPasswordException:
      "Use at least 12 characters with uppercase and lowercase letters, a number, and a symbol.",
    LimitExceededException: "Too many attempts. Wait a little while before trying again.",
    NotAuthorizedException: "The email or password is incorrect.",
    TooManyRequestsException: "Too many attempts. Wait a little while before trying again.",
    UserNotConfirmedException: "Verify your email address before signing in.",
    UsernameExistsException: "An account with this email already exists. Sign in instead.",
  };
  const status =
    code === "NotAuthorizedException" || code === "UserNotConfirmedException"
      ? 401
      : code === "UsernameExistsException"
        ? 409
        : code === "LimitExceededException" || code === "TooManyRequestsException"
          ? 429
          : 400;
  return new CampusApiError((code && messages[code]) || fallback, status, code);
}

export async function campusApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = import.meta.env["VITE_API_BASE_URL"] || "http://localhost:3001/api";
  const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    let message = `CampusSync API request failed (${response.status}).`;
    try {
      const body = (await response.json()) as { error?: unknown };
      if (typeof body.error === "string") message = body.error;
    } catch {
      // Keep the HTTP status message when the server does not return JSON.
    }
    throw new CampusApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function randomBase64Url(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return encodeBase64Url(bytes);
}

async function createCodeChallenge(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return encodeBase64Url(new Uint8Array(digest));
}

function encodeBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
