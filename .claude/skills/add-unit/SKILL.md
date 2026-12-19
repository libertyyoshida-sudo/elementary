---
name: add-unit
description: Add or update study units for a grade and subject, with the write, check and review loop. Use when asked to add units, questions or curriculum coverage.
---
1. Decide the units to add from the course of study (学習指導要領) for the grade and subject asked. Skip units that already exist in content/units/ (search by `ja` and `t`).
2. For each unit, run `node scripts/draft-local.mjs <grade> <subject> "<title>" "<ja>"` (local model, no credits). If Ollama is not running, stop and tell the user. Move good drafts from content/drafts/ into content/units/ (remove `"draft": true`) and add each id to content/index.json in display order.
3. Run `npm run check`. If it fails, fix only the failing lines by hand or re-run the draft for that unit.
4. List facts you are unsure of for the user to check. Use the `reviewer` subagent only if the user asks.
5. Commit with the message `content: add <grade> <subject> units`. Report the units added and anything left out.
