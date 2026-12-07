# Costs & Free-Tier Limits (`docs/COSTS.md`)

Detailed comparison and paid-risk flags are documented in [BLUEPRINT.md §11–12](BLUEPRINT.md).

- **Current Phase 1 Monthly Cost**: **\$0** (local development + free-tier architecture).
- **Key Paid-Risk Watchlist**:
  - Supabase Free pauses after 7 days of inactivity and caps DB at 500 MB / storage at 1 GB / egress at 5 GB.
  - Supabase built-in auth SMTP is severely rate-limited; use Resend/Brevo free tiers for verification emails.
  - Vercel Hobby prohibits commercial team usage; verify deployment terms or use Cloudflare adapter if required.
  - AI free tiers have strict RPM/RPD caps and provider-specific logging/training terms.
