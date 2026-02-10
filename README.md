# Pro-Air Supplies – Quick Order App (Clean Starter, GoDaddy SMTP)

## What it does
- Customers search/filter items and enter whole-number quantities
- Submit emails:
  - Sales inbox (PDF attached)
  - Customer confirmation (same PDF)

## Deploy on Vercel
1) Upload to GitHub (recommended) and import into Vercel
2) Add environment variables from `.env.example`
3) Deploy

## Custom domain
Vercel → Project → Settings → Domains → add `order.pro-airsupplies.net.au`
Then add the DNS record Vercel gives you in GoDaddy.
