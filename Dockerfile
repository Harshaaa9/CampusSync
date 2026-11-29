FROM node:24-bookworm-slim AS frontend-build

WORKDIR /workspace/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./

ARG VITE_API_BASE_URL=/api
ARG VITE_COGNITO_REGION
ARG VITE_COGNITO_CLIENT_ID
ARG VITE_COGNITO_DOMAIN=
ARG VITE_COGNITO_GOOGLE_ENABLED=false

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_COGNITO_REGION=${VITE_COGNITO_REGION}
ENV VITE_COGNITO_CLIENT_ID=${VITE_COGNITO_CLIENT_ID}
ENV VITE_COGNITO_DOMAIN=${VITE_COGNITO_DOMAIN}
ENV VITE_COGNITO_GOOGLE_ENABLED=${VITE_COGNITO_GOOGLE_ENABLED}

RUN npm run build

FROM node:24-bookworm-slim AS backend-build

WORKDIR /workspace/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PORT=8080
WORKDIR /app

COPY backend/package.json backend/package-lock.json ./backend/
RUN npm --prefix backend ci --omit=dev
COPY --from=backend-build /workspace/backend/dist ./backend/dist
COPY --from=frontend-build /workspace/frontend/dist ./frontend/dist
COPY deployment/server.mjs ./deployment/server.mjs

EXPOSE 8080
CMD ["node", "deployment/server.mjs"]
