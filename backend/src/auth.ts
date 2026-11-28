import { CognitoJwtVerifier } from "aws-jwt-verify";
import { GetUserCommand } from "@aws-sdk/client-cognito-identity-provider";
import {
  FailedAssertionError,
  JwtInvalidSignatureError,
  JwtParseError,
} from "aws-jwt-verify/error";
import type { Request, RequestHandler } from "express";
import { config } from "./config.js";
import { ApiError } from "./errors.js";
import { getCognitoIdentityClient } from "./aws.js";

declare global {
  namespace Express {
    interface Request {
      campusUser?: { sub: string; email: string };
    }
  }
}

let verifier: ReturnType<typeof CognitoJwtVerifier.create> | undefined;

function getVerifier() {
  if (!config.cognitoUserPoolId || !config.cognitoClientId) {
    throw new ApiError(
      "Cognito authentication is not configured on the server.",
      503,
    );
  }
  verifier ??= CognitoJwtVerifier.create({
    userPoolId: config.cognitoUserPoolId,
    clientId: config.cognitoClientId,
    tokenUse: "access",
  });
  return verifier;
}

export const requireUser: RequestHandler = async (request, _response, next) => {
  const token = bearerToken(request);
  if (!token) {
    throw new ApiError("Sign in is required for this action.", 401);
  }
  let claims: Awaited<
    ReturnType<ReturnType<typeof CognitoJwtVerifier.create>["verify"]>
  >;
  try {
    claims = await getVerifier().verify(token);
  } catch (error) {
    if (
      error instanceof FailedAssertionError ||
      error instanceof JwtInvalidSignatureError ||
      error instanceof JwtParseError
    ) {
      throw new ApiError("The sign-in token is invalid or expired.", 401);
    }
    throw error;
  }
  const cognitoUser = await getCognitoIdentityClient().send(
    new GetUserCommand({ AccessToken: token }),
  );
  const email = cognitoUser.UserAttributes?.find(
    (attribute) => attribute.Name === "email",
  )?.Value;
  const emailVerified = cognitoUser.UserAttributes?.find(
    (attribute) => attribute.Name === "email_verified",
  )?.Value;
  if (!email || emailVerified !== "true") {
    throw new ApiError(
      "A verified email address is required to use CampusSync.",
      403,
    );
  }
  request.campusUser = { sub: claims.sub, email };
  next();
};

function bearerToken(request: Request) {
  const authorization = request.header("authorization");
  if (!authorization?.startsWith("Bearer ")) return undefined;
  return authorization.slice("Bearer ".length).trim();
}

export function getUserSub(request: Request) {
  if (!request.campusUser) {
    throw new ApiError(
      "The authenticated student profile is unavailable.",
      401,
    );
  }
  return request.campusUser.sub;
}
