import type { RegionKey } from './types'

export const BEFORE: Record<string, string> = {
    'services/api/server.ts':
`import { createServer } from "@/packages/core/http"
import { logger } from "@/packages/core/logger"
import { config } from "@/services/api/config"
import { requireSession } from "@/services/api/middleware/auth"
import { onError } from "@/services/api/middleware/errors"
import { orders } from "@/services/api/routes/orders"
import { payments } from "@/services/api/routes/payments"
import { health } from "@/services/api/routes/health"

const app = createServer()

app.get("/health", health)

app.use("/v1", requireSession)
app.route("/v1/orders", orders)
app.route("/v1/payments", payments)

app.onError(onError)

app.listen(config.port, () => {
  logger.info("api listening", { port: config.port })
})
`,
    'services/api/config.ts':
`import { env } from "@/packages/core/env"

export const config = {
  port: env.number("PORT", 4000),
  databaseUrl: env.string("DATABASE_URL"),
  sessionTtl: env.number("SESSION_TTL", 3600),
}
`,
    'services/api/middleware/auth.ts':
`import { readSession } from "@/packages/core/auth/session"
import type { Context, Next } from "@/packages/core/http"

// Every /v1 route passes through here.
export async function requireSession(ctx: Context, next: Next) {
  const session = await readSession(ctx.header("authorization"))
  if (!session) return ctx.json({ error: "unauthorized" }, 401)
  ctx.set("session", session)
  return next()
}
`,
    'services/api/routes/orders.ts':
`import { createRouter } from "@/packages/core/http"
import { formatMoney } from "@/packages/core/money"
import { Order } from "@/packages/schema/order"
import { listOrders } from "@/services/api/services/orders"

export const orders = createRouter()

orders.get("/", async (ctx) => {
  const { userId } = ctx.get("session")
  const rows: Order[] = await listOrders(userId)
  return ctx.json(
    rows.map((o) => ({ ...o, total: formatMoney(o.total) })),
  )
})
`,
    'packages/core/auth/session.ts':
`import { verify } from "@/packages/core/auth/token"
import { cache } from "@/packages/core/cache"
import { now } from "@/packages/core/date"

export type Session = { userId: string; expiresAt: number }

export async function readSession(header?: string) {
  const token = header?.replace("Bearer ", "")
  if (!token) return null

  const hit = await cache.get<Session>(token)
  if (hit && hit.expiresAt > now()) return hit

  return refreshSession(token)
}

export async function refreshSession(token: string) {
  const claims = await verify(token)
  if (!claims) return null
  const session = { userId: claims.sub, expiresAt: now() + 3600 }
  await cache.set(token, session)
  return session
}
`,
    'packages/core/money.ts':
`// Amounts are integers in minor units. Never floats.
export type Money = { amount: number; currency: string }

export function formatMoney({ amount, currency }: Money) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).format(amount / 100)
}

export function add(a: Money, b: Money): Money {
  if (a.currency !== b.currency) throw new Error("currency mismatch")
  return { amount: a.amount + b.amount, currency: a.currency }
}
`,
    'apps/web/pages/checkout.tsx':
`import { Cart } from "@/apps/web/components/cart"
import { Button } from "@/apps/web/components/button"
import { Price } from "@/apps/web/components/price"
import { useCart } from "@/apps/web/hooks/use-cart"
import { useSession } from "@/apps/web/hooks/use-session"
import { client } from "@/apps/web/lib/client"

export default function Checkout() {
  const { items, total } = useCart()
  const session = useSession()

  async function pay() {
    await client.post("/v1/payments", { items })
  }

  return (
    <main>
      <Cart items={items} />
      <Price value={total} />
      <Button disabled={!session} onClick={pay}>Pay</Button>
    </main>
  )
}
`
}

export const AFTER: Record<string, string> = {
    'services/api/config.ts': BEFORE['services/api/config.ts'].replace(
      '  sessionTtl', '  rateLimit: {\n    perMinute: env.number("RATE_LIMIT_PER_MINUTE", 120),\n    burst: env.number("RATE_LIMIT_BURST", 20),\n  },\n  sessionTtl'),
    'services/api/server.ts': BEFORE['services/api/server.ts']
      .replace('import { orders }', 'import { rateLimit } from "@/services/api/middleware/rate-limit"\nimport { orders }')
      .replace('app.use("/v1", requireSession)', 'app.use("/v1", rateLimit(config.rateLimit))\napp.use("/v1", requireSession)'),
    'services/api/middleware/rate-limit.ts':
`import { cache } from "@/packages/core/cache"
import { now } from "@/packages/core/date"
import type { Context, Next } from "@/packages/core/http"

type Limit = { perMinute: number; burst: number }

// Token bucket, one per client. Refills continuously.
export function rateLimit({ perMinute, burst }: Limit) {
  return async (ctx: Context, next: Next) => {
    const key = "rl:" + ctx.ip
    const seen = await cache.get(key) ?? { tokens: burst, at: now() }
    const refill = ((now() - seen.at) / 60) * perMinute
    const tokens = Math.min(burst, seen.tokens + refill)

    if (tokens < 1) {
      ctx.header("retry-after", Math.ceil(60 / perMinute))
      return ctx.json({ error: "too many requests" }, 429)
    }

    await cache.set(key, { tokens: tokens - 1, at: now() })
    return next()
  }
}
`,
    'services/api/test/rate-limit.test.ts':
`import { rateLimit } from "@/services/api/middleware/rate-limit"

test("the burst is allowed, the next request is not", async () => {
  const limit = rateLimit({ perMinute: 60, burst: 2 })
  expect(await hit(limit)).toBe(200)
  expect(await hit(limit)).toBe(200)
  expect(await hit(limit)).toBe(429)
})

test("a refused request says when to retry", async () => {
  const res = await exhaust(rateLimit({ perMinute: 60, burst: 1 }))
  expect(res.headers.get("retry-after")).toBe("1")
})
`
}

export const TREE: [RegionKey, string, string][] = [
    ['web', 'apps/web', 'pages/index.tsx pages/checkout.tsx pages/orders.tsx pages/login.tsx pages/account.tsx pages/invoices.tsx components/cart.tsx components/table.tsx components/chart.tsx components/nav.tsx components/modal.tsx components/price.tsx components/toast.tsx components/avatar.tsx components/field.tsx components/badge.tsx components/empty.tsx components/button.tsx hooks/use-orders.ts hooks/use-invoices.ts hooks/use-cart.ts hooks/use-session.ts hooks/use-toast.ts hooks/use-query.ts lib/client.ts lib/router.ts lib/theme.ts lib/storage.ts'],
    ['api', 'services/api', 'server.ts test/rate-limit.test.ts test/orders.test.ts middleware/auth.ts middleware/rate-limit.ts middleware/logger.ts middleware/errors.ts routes/orders.ts routes/users.ts routes/login.ts routes/payments.ts routes/webhooks.ts routes/search.ts routes/invoices.ts routes/health.ts jobs/email.ts jobs/settle.ts jobs/cleanup.ts services/billing.ts services/orders.ts services/users.ts services/search.ts services/mailer.ts config.ts'],
    ['core', 'packages/core', 'auth/session.ts auth/roles.ts auth/token.ts http.ts events.ts validate.ts cache.ts logger.ts retry.ts result.ts money.ts id.ts date.ts env.ts'],
    ['schema', 'packages/schema', 'index.ts order.ts invoice.ts payment.ts user.ts event.ts'],
    ['worker', 'services/worker', 'index.ts scheduler.ts handlers/order-paid.ts handlers/order-shipped.ts handlers/user-created.ts handlers/invoice-due.ts queue.ts'],
    ['infra', 'infra', 'deploy.ts cluster.ts network.ts database.ts queue.ts secrets.ts alerts.ts']
]

export const DEPS: Record<RegionKey, RegionKey[]> = { web: ['web', 'web', 'core', 'schema'], api: ['api', 'api', 'core', 'core', 'schema'], core: ['core'], schema: ['schema'], worker: ['worker', 'core', 'schema', 'api'], infra: ['infra'] }
export const HIDDEN = new Set(['services/api/middleware/rate-limit.ts', 'services/api/test/rate-limit.test.ts'])
