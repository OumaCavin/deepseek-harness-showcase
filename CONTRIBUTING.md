# Contributing

Thanks for taking the time to improve **DeepSeek Harness Showcase**.

## Ground rules

Every contribution in this repository follows the same contract:

- **Conventional commits.** Commit subjects use `<type>(<scope>): <description>`, for example
  `feat(explorer): add turn simulator timeline`.
- **One author identity.** Commits are authored as `OumaCavin <cavin.otieno012@gmail.com>`.
- **English only.** Code, comments, documentation and user-facing strings are written in English.
- **No vendor-agent signatures.** Generated files must not carry assistant or vendor authorship strings.

The `npm run check:history` and `npm run check:hygiene` scripts enforce the first three rules, and
CI runs both on every push.

## Local workflow

```sh
npm install
npm run lint        # typecheck + repository hygiene + commit history audit
npm test            # unit tests for the kernel, runtime simulator and plugin
npm run build       # production build of the explorer web application
npm run dev         # local development server
```

## Pull requests

1. Keep one logical change per pull request.
2. Describe what changed and why in the pull request body.
3. Make sure `npm run verify` passes locally before you push.

## Reporting problems

Open an issue with the reproduction steps, the observed behavior and the expected behavior.
Screenshots help when the problem is visual.
