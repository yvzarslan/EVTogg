This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Charging station coverage

The map includes OpenStreetMap stations by default. To add Open Charge Map coverage, obtain an API key from [Open Charge Map](https://openchargemap.org/site/develop/api) and add it to `.env.local`:

```env
OPEN_CHARGE_MAP_API_KEY=your_api_key
```

Restart the development server after adding the key. Configure the same variable in your production environment. Keep the key server-side; do not use a `NEXT_PUBLIC_` prefix.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Assistant question samples

Questions submitted to the assistant are saved to a **private Vercel Blob store** as gzip-compressed examples. Email addresses and phone-like number sequences are redacted, and no account or IP identifier is stored. Blob objects use a 30-day TTL; a daily production cron removes any entries older than 30 days. The assistant displays this notice to users; avoid entering names, addresses, or sensitive information.

1. Create a **private** Blob store in the Vercel project and connect it to Production. For local development, connect Development as well. Vercel's project connection can provide `BLOB_STORE_ID` and OIDC credentials; alternatively configure `BLOB_READ_WRITE_TOKEN`.
2. Configure `CRON_SECRET` and `ASSISTANT_LOGS_ADMIN_TOKEN` as server-only environment variables in Vercel. Use separate, randomly generated values and never expose either with a `NEXT_PUBLIC_` prefix.
3. Deploy to Production. Vercel runs the cleanup route daily at 03:00 UTC using the schedule in `vercel.json`.
4. Retrieve recent examples from `GET /api/admin/assistant-questions` with `Authorization: Bearer <ASSISTANT_LOGS_ADMIN_TOKEN>`. The endpoint returns up to 100 compressed records decoded as JSON and supports pagination with the `cursor` query parameter.

Without a connected Blob store, questions will not be saved; the assistant answer still works and reports the logging issue in the UI. Collected examples are for manual review and test/rule improvements; they do not automatically change assistant code or `asistan.md`.
