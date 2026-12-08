# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Xevli, please report it responsibly.

**Do not open a public issue.** Instead, email us directly at:

?? **security@xevli.vercel.app**

Include the following details:

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Any suggested fixes (optional)
- Your contact information for follow-up

## Response Timeline

- **Acknowledgment:** Within 48 hours
- **Initial assessment:** Within 5 business days
- **Fix timeline:** Depends on severity; we aim to patch critical issues within 7 days

## Scope

This policy applies to:

- The Xevli web application (https://xevli.vercel.app)
- Client-side conversion logic
- Any backend APIs (if applicable)

## Out of Scope

- Issues requiring physical access to user's device
- Social engineering attacks
- Vulnerabilities in third-party dependencies (report to the respective maintainers)
- Denial of service via excessive file processing (rate limiting is handled at infrastructure level)

## Security Features

- **Client-side only processing** — Files never leave the user's browser
- **No data collection** — No analytics, tracking, or user data stored
- **Content Security Policy** — Strict CSP headers enforced
- **HTTPS only** — Enforced via Vercel
- **Dependency scanning** — Automated via GitHub Dependabot

## Disclosure

We follow coordinated disclosure. Once a fix is deployed, we'll publish a security advisory crediting the reporter (unless they prefer anonymity).

## Contact

For security questions or concerns not related to a specific vulnerability:

?? **security@xevli.vercel.app**

---

*Thank you for helping keep Xevli safe!*
