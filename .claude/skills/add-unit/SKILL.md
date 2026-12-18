---
name: add-unit
description: Add or update study units for a grade and subject, with the write, check and review loop. Use when asked to add units, questions or curriculum coverage.
---
1. Decide the units to add from the course of study (学習指導要領) for the grade and subject asked. Skip units that already exist in data.js (search by `ja` and `t`).
2. Hand the unit list to the `content-writer` subagent. Give it at most 5 units per call.
3. Run `npm run check`. If it fails, send only the failing lines back to `content-writer`.
4. Hand the diff to the `reviewer` subagent. Fix what it reports, then run `npm run check` once more.
5. Commit with the message `content: add <grade> <subject> units`. Report the units added and anything left out.
