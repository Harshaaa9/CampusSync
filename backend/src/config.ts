import { z } from "zod";

const optionalEnvironmentValue = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().min(1).optional(),
);

const configSchema = z.object({
  port: z.coerce.number().int().positive().default(3001),
  appOrigin: z.url().default("http://localhost:5173"),
  awsRegion: optionalEnvironmentValue,
  bedrockModelId: optionalEnvironmentValue,
  cognitoUserPoolId: optionalEnvironmentValue,
  cognitoClientId: optionalEnvironmentValue,
  dynamoTableName: optionalEnvironmentValue,
  campusGuideContext: optionalEnvironmentValue,
});

export const config = configSchema.parse({
  port: process.env.PORT,
  appOrigin: process.env.APP_ORIGIN,
  awsRegion: process.env.AWS_REGION,
  bedrockModelId: process.env.BEDROCK_MODEL_ID,
  cognitoUserPoolId: process.env.COGNITO_USER_POOL_ID,
  cognitoClientId: process.env.COGNITO_CLIENT_ID,
  dynamoTableName: process.env.CAMPUSSYNC_TABLE_NAME,
  campusGuideContext: process.env.CAMPUS_GUIDE_CONTEXT,
});
