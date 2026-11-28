# CampusSync API

The Express API keeps AWS access on the server. It validates Cognito access tokens, invokes Amazon Bedrock through the AWS SDK, and stores student profile, connection, bookmark, and availability records in DynamoDB.

## Local setup

1. Deploy `template.yaml` in the AWS region where the selected Bedrock model is available. Supply a unique Cognito domain prefix.
2. Copy `.env.example` to `.env`. Fill in the CloudFormation outputs and `BEDROCK_MODEL_ID`. Set `CAMPUS_GUIDE_CONTEXT` to approved, non-sensitive campus information. Do not put credentials in the frontend or commit `.env`.
3. Give the API runtime an IAM role or AWS profile with least-privilege access to `bedrock:InvokeModel` for the chosen model and read/write access to the `CampusSync` table. The AWS SDK uses its standard credential provider chain.
4. Install and start the API:

   ```powershell
   npm install
   npm run dev
   ```

5. Copy `frontend/.env.example` to `frontend/.env`, set the Cognito region and public client ID from CloudFormation, then run the frontend with `npm run dev`.

The frontend uses a public Cognito app client with email/password auth; passwords go directly to Cognito over HTTPS and are never sent to the CampusSync API. The client also supports authorization-code flow with PKCE for optional Google federation and has no client secret. Register each deployed frontend origin as both a callback and sign-out URL. To enable Google, provide the Google OAuth client ID and secret as CloudFormation parameters, then register Cognito's `/oauth2/idpresponse` URL with Google.

## Data notes

Student profiles are private by default and appear in the directory only after a student opts in. MVP profile matching scans the single table; replace it with a suitable DynamoDB index before using this pattern at larger campus scale. The S3 bucket is provisioned private for a later profile-image upload flow; the MVP does not expose public object access.

The API does not publish college updates or opportunities. Connect a campus-approved feed or admin publishing workflow before showing those as live college information. The campus guide responds only when verified information is configured through `CAMPUS_GUIDE_CONTEXT`.
