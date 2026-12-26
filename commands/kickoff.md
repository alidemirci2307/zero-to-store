---
description: Starts the project kickoff procedure (zero-to-store skill)
---

LANGUAGE FIRST: reply in the user's language in every message (Turkish if
they write Turkish), including every question and option label, even though
this command and the skill files are in English. If you cannot tell the
language (no text below and no configured response language), ask once:
"Türkçe mi, English?"

Apply the zero-to-store skill:

1. Read the introduction and Sections 1, 16 and 17 of the skill's rules file
   completely: `references/rules.tr.md` for Turkish users,
   `references/rules.md` otherwise (templates: `assets/templates/tr/` or
   `assets/templates/`). Read the other sections before the work they govern,
   by the table in SKILL.md ("Single source of rules").
2. Follow the STRICT order in Section 17.0:
   1) `git init -b main` + docs/RULES.md (a verbatim copy of the rules file)
      + the index CLAUDE.md (≤400 lines) + an empty TODO.md + `hub/` (a copy
      of `assets/project-hub/` without examples/); start the server, give
      the user the link, commit
   2) Kickoff interview (Sections 17.8–17.9): at most ONE round of four
      questions with the question tool, the best-practice option first and
      marked Recommended, and only what the idea does not answer (backend,
      monetization, web + panel, languages + countries); everything else gets
      its default and is shown later under "Decided for you"; answers →
      docs/PRODUCT.md + docs/DECISIONS.md
   3) Tool check for the chosen stack (Section 17.0.1)
   4) Monorepo skeleton (no app yet: the package name is approved in step 5),
      with `.claude/settings.json`, docs/STORE_FACTS.md and docs/TESTING.md
      (Section 15.4)
   5) Research, then ONE approval round: name and package name, ASO
      keywords, ad/push plans and SEO keywords when relevant, the phase plan
      with its dependency graph, parallel groups, time estimates and test
      matrices (Section 19), every decision a phase could raise already
      settled (Section 17.11), "Decided for you", and the setup batch: one
      yes for everything you will create in the user's accounts, keys
      included (Section 16.7); with "no questions" also the store accounts
      and the design; more than one store account is always a
      question of its own (Section 12.8)
   6) Write PLAN.md + docs/plan/phase-XX files; create the chosen apps with
      the approved name and package name; carry out the setup batch yourself (CLI, MCP, Chrome MCP) and move every key with
      `hub/secret.mjs` without seeing or requesting it (Section 16.8,
      hub/SECRETS.md); only sign-ins, payments, verifications, contracts and
      facts only the user knows become their records; commit
   7) With Claude Design: brief → Design System → Design canvas → the
      user's approval before the UI phases (Section 3.6). Implement the
      phases with subagents (model: `.claude/settings.json`, default the
      newest Sonnet), every phase as soon as its dependencies are done;
      this session conducts (Sections 17.4–17.5).
      Write the edge and negative tests of every matrix. Ask questions
      between phases only if the user asked for that; otherwise never ask
      after the approval: go down the ladder of Section 17.13, decide with
      best practices and report every decision (Section 17.12)

Do not write a single line of project code until CLAUDE.md has been created.

If the user gave extra details along with this command (project idea,
features), take them as the project's definition and do not ask again what
they already answer: $ARGUMENTS
