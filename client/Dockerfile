# Etapa 1 .- Builder
FROM node:22-alpine AS builder
WORKDIR /app

# 1. Variables públicas del cliente (NEXT_PUBLIC_*)
ARG NEXT_PUBLIC_URL
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_PUSHER_KEY
ARG NEXT_PUBLIC_PUSHER_CLUSTER
ARG NEXT_PUBLIC_DEMO_TENANT_ID

# 2. Variables necesarias en tiempo de build
ARG DEMO_MODE=true
ARG DEMO_TENANT_ID
ARG DATABASE_URL

# 3. Las pasamos a ENV para que `npm run build` las detecte
ENV NEXT_PUBLIC_URL=$NEXT_PUBLIC_URL
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_PUSHER_KEY=$NEXT_PUBLIC_PUSHER_KEY
ENV NEXT_PUBLIC_PUSHER_CLUSTER=$NEXT_PUBLIC_PUSHER_CLUSTER
ENV NEXT_PUBLIC_DEMO_TENANT_ID=$NEXT_PUBLIC_DEMO_TENANT_ID
ENV DEMO_MODE=$DEMO_MODE
ENV DEMO_TENANT_ID=$DEMO_TENANT_ID
ENV DATABASE_URL=$DATABASE_URL

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Generamos el cliente de Prisma antes del build
RUN npx prisma generate
RUN npm run build

# Etapa 2 .- Runner
FROM node:22-alpine AS runner
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]