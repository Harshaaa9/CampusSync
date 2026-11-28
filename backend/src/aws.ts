import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { config } from "./config.js";
import { ApiError } from "./errors.js";

let bedrockClient: BedrockRuntimeClient | undefined;
let documentClient: DynamoDBDocumentClient | undefined;
let cognitoIdentityClient: CognitoIdentityProviderClient | undefined;

export function getBedrockClient() {
  if (!config.awsRegion || !config.bedrockModelId) {
    throw new ApiError("Bedrock is not configured on the server.", 503);
  }
  bedrockClient ??= new BedrockRuntimeClient({ region: config.awsRegion });
  return { client: bedrockClient, modelId: config.bedrockModelId };
}

export function getDocumentClient() {
  if (!config.awsRegion || !config.dynamoTableName) {
    throw new ApiError("DynamoDB is not configured on the server.", 503);
  }
  documentClient ??= DynamoDBDocumentClient.from(
    new DynamoDBClient({ region: config.awsRegion }),
    { marshallOptions: { removeUndefinedValues: true } },
  );
  return { client: documentClient, tableName: config.dynamoTableName };
}

export function getCognitoIdentityClient() {
  if (!config.awsRegion) {
    throw new ApiError("Cognito is not configured on the server.", 503);
  }
  cognitoIdentityClient ??= new CognitoIdentityProviderClient({
    region: config.awsRegion,
  });
  return cognitoIdentityClient;
}
