# Use React Router with Supabase in Frankfurt

Use React Router Framework Mode for the single TypeScript app and Supabase for PostgreSQL and invite-only passwordless email sign-in. Develop with local Supabase and use its test inbox for email flows. Frankfurt remains the planned region for a future managed project. The [runtime decision](0007-run-the-pilot-on-node.md) selects Node.js 24 LTS. Keep ownership checks at both the app and database boundaries, and verify email delivery, backup recovery, and costs before provisioning.

Issue invitations through a local operator command and establish sessions in a server-side callback. Returning testers can request a link for an existing account. Verify workspace access on each private request.

[ADR 0008](0008-sign-in-with-an-emailed-code.md) amends the sign-in method: an emailed 6-digit code replaces the email link.
