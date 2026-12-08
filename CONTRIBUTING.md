# Contributing to Xevli

Thank you for your interest in contributing! This guide will help you get started.

## Ways to Contribute

- **Bug reports** — Found an issue? Let us know.
- **Feature requests** — Have an idea? We'd love to hear it.
- **Code contributions** — Fix bugs, add features, improve performance.
- **Documentation** — Improve docs, add examples, fix typos.
- **Testing** — Test new features, report regressions.

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm/yarn
- Git

### Setup

`ash
# Clone the repository
git clone https://github.com/xevli/xevli.git
cd xevli

# Install dependencies
pnpm install

# Start development server
pnpm dev
`

Visit http://localhost:3000 to see the app running.

## Development Workflow

1. **Create an issue** — Before starting work, open an issue to discuss the change (unless it's a trivial fix).
2. **Fork & branch** — Fork the repo and create a feature branch from main:
   `ash
   git checkout -b feat/your-feature-name
   `
3. **Make changes** — Write clean, well-tested code. Follow the existing code style.
4. **Test locally** — Run the dev server and verify your changes work.
5. **Run checks** — Before committing, run:
   `ash
   pnpm lint
   pnpm typecheck
   pnpm test
   `
6. **Commit** — Use clear, conventional commit messages:
   `
   feat: add PNG to WebP conversion
   fix: resolve memory leak in PDF merger
   docs: update README with new features
   `
7. **Push & PR** — Push to your fork and open a Pull Request against main.

## Code Style

- **TypeScript** — Strict mode enabled. Avoid ny.
- **ESLint + Prettier** — Run pnpm lint to check.
- **Components** — Functional components with hooks. Keep them small and focused.
- **File naming** — PascalCase for components (ImageConverter.tsx), camelCase for utilities (ormatBytes.ts).

## Pull Request Guidelines

- Keep PRs focused — one feature/fix per PR.
- Update documentation if you change user-facing behavior.
- Add tests for new functionality.
- Ensure all CI checks pass.
- Respond to review feedback promptly.

## Reporting Bugs

Use the [Bug Report Template](.github/ISSUE_TEMPLATE/bug_report.md) when filing issues. Include:

- Clear title and description
- Steps to reproduce
- Expected vs actual behavior
- Browser/OS version
- Screenshots if applicable

## Suggesting Features

Use the [Feature Request Template](.github/ISSUE_TEMPLATE/feature_request.md). Explain:

- The problem you're solving
- Your proposed solution
- Alternatives considered
- Any relevant mockups or examples

## Code of Conduct

Be respectful, inclusive, and constructive. Harassment, discrimination, and toxic behavior are not tolerated.

## Questions?

Open a [Discussion](https://github.com/xevli/xevli/discussions) or reach out via [https://xevli.vercel.app/support](https://xevli.vercel.app/support).

---

*Thank you for contributing to Xevli!*
