# MainStreet Handoff - production-ish image for local/dev deployments.
# Intentionally simple (single stage, full node_modules) so `prisma migrate`
# and `prisma db seed` work inside the container. Optimize with a
# multi-stage/standalone build before real production use.
FROM node:20-alpine

WORKDIR /app

# OpenSSL is required by Prisma's query engine on Alpine.
RUN apk add --no-cache openssl

COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY . .

# Prisma client must exist before `next build`.
RUN npx prisma generate

# Dummy values so `next build` succeeds; real values come from the environment.
ENV NEXTAUTH_SECRET=build-time-placeholder
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build

RUN npm run build

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
