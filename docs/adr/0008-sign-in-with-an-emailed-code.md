---
status: accepted (amends the sign-in part of ADR 0005)
---

# Sign in with an emailed code

Invited testers sign in with a 6-digit code sent by email instead of a passwordless link. A code works on the device where the tester is reading the review. It also avoids email security scanners using up single-use links before the tester clicks them. The Daily Review v4 design already specifies the code entry, expiry, resend and lockout states. The pilot stays invite-only: invitations come from the local operator command, and the v4 **Create workspace** path becomes accepting an invitation. Passkeys and Apple or Google sign-in from the v4 design are deferred until after the pilot so the first app keeps one sign-in method to verify.
