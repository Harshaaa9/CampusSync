# Campus Sync

CampusSync is a student workspace for college updates, student connections, opportunities, and useful campus resources.

## Run locally

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Open the local URL printed in the terminal.

## Student sign-in

The `/login` page uses a public Cognito app client for email/password registration and sign-in.
Copy `.env.example` to `.env` and set `VITE_COGNITO_REGION` and `VITE_COGNITO_CLIENT_ID` from the
CloudFormation outputs. The client sends passwords directly to Cognito over HTTPS; CampusSync's API
does not receive or store them. Cognito sends email verification and password-reset codes. New
students provide their name and college during registration, then complete their course and year
profile after signing in.

Google sign-in is optional. Configure the Google OAuth client ID and secret when deploying the
CloudFormation template, register Cognito's `/oauth2/idpresponse` URL with Google, and set
`VITE_COGNITO_DOMAIN` plus `VITE_COGNITO_GOOGLE_ENABLED=true`. Register the frontend callback and
sign-out URLs in the Cognito app client. Never put the Google client secret in frontend environment
variables.

College names are user-provided and are not independently verified. Dashboard and campus feature
pages require verified sign-in. Updates link to a manually verified PCE notice, and the
opportunities page links to PCE placement resources without claiming active vacancies. A
college-approved publishing feed is not connected; the campus guide requires verified information
to be configured on the API. Notice simplification and student profile features require the
configured AWS services.

## Available scripts

```sh
npm run dev       # Start the local development server
npm run build     # Create a production build
npm run preview   # Preview the production build
npm run lint      # Run ESLint
npm test          # Run the test suite
```
