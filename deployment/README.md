# AWS deployment

This deployment packages the frontend SSR server and Express API in one container.
Amazon ECS Express Mode supplies the public HTTPS endpoint. The build project pulls
the public `main` branch from GitHub and publishes the image to ECR.

## Provision the application resources

1. In the AWS Console, select **Asia Pacific (Mumbai) (`ap-south-1`)**.
2. In CloudFormation, create a stack from `backend/template.yaml`. Use the stack
   name `CampusSync`, enter a globally unique lowercase `CognitoDomainPrefix`,
   leave the Google OAuth values empty unless Google sign-in is configured, and
   acknowledge IAM resource creation.
3. Wait for `CREATE_COMPLETE`. The stack creates Cognito, DynamoDB, a private
   uploads bucket, an ECR repository, a CodeBuild project, and the ECS task role.
4. In CodeBuild, start the `CampusSyncBuild` project. If AWS prompts to connect
   GitHub, authorize the public `Harshaaa9/CampusSync` repository. Wait for a
   successful build; it publishes the `latest` image to the ECR URI in stack
   outputs.

## Run the container

1. In ECS, open **Express Mode** and create a service from the ECR image URI in
   stack outputs, appending `:latest`.
2. Set the container port to `8080`, the health-check path to `/api/health`, and
   select the `TaskRoleArn` stack output as the task role. Create the task
   execution and infrastructure roles when prompted.
3. Set these container environment variables from the stack outputs:

   | Name | Value |
   | --- | --- |
   | `AWS_REGION` | `ap-south-1` |
   | `COGNITO_USER_POOL_ID` | `CognitoUserPoolId` |
   | `COGNITO_CLIENT_ID` | `CognitoClientId` |
   | `CAMPUSSYNC_TABLE_NAME` | `DynamoTableName` |
   | `PORT` | `8080` |

4. After the service is healthy, open its HTTPS service URL. The frontend and
   `/api` endpoints share the same origin. Email/password sign-in uses the public
   Cognito client baked into the image by CodeBuild.

The campus guide and notice summarizer require an approved Bedrock model and
appropriate runtime permissions. The campus guide also requires verified,
non-sensitive campus information in `CAMPUS_GUIDE_CONTEXT`; it is intentionally
not invented or populated by this deployment.

AWS resource usage can incur ongoing charges. Delete the ECS service to stop its
compute and load-balancer charges. Before deleting the CloudFormation stack,
empty the ECR repository; the template retains the DynamoDB table and uploads
bucket, so review their data and remove them separately only when it is safe.
