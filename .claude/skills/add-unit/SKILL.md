---
name: add-unit
description: Add or update study units for a grade and subject, with the write, check and review loop. Use when asked to add units, questions or curriculum coverage.
---
1. Decide the units to add from the course of study (学習指導要領) for the grade and subject asked. Skip units that already exist in content/units/ (search by `ja` and `t`).
2. For each unit, ask the `content-writer` agent to draft it into content/units/ and add the id to content/index.json in display order. Then run `npm run check` and ask the `reviewer` agent to check the facts before anything is marked as checked.
3. Run `npm run check`. If it fails, fix only the failing lines by hand or re-run the draft for that unit.
4. List facts you are unsure of for the user to check. Use the `reviewer` subagent only if the user asks.
5. Commit with the message `content: add <grade> <subject> units`. Report the units added and anything left out.

New units are `"status": "draft"` (hidden from the public site; open `?draft=1` to see them). Only a person changes it to `checked`, with the date.
