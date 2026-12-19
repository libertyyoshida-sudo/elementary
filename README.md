# Elementary review in English

A study app for reviewing everything from Japanese elementary school (grades 1–6) in English.

- **Subjects:** Math (算数), Japanese (国語), Science (理科), Social Studies (社会), English (外国語), Life Studies (生活)
- **Quiz:** 10 multiple-choice questions per unit, with an explanation after each answer. Math questions are generated at random, so every quiz is new.
- **Word cards:** key words for each unit in English with the Japanese meaning.
- **Hoot the owl:** a cartoon mascot who cheers you on in manga-style speech bubbles.
- **Read aloud:** the 🔊 button reads the question in English.
- **Mistakes:** wrong answers are saved in the browser so you can practice them again.
- **日本語ヒント:** shows or hides Japanese unit names.

Run `npm install` once, then `npm start` and open http://localhost:3000/. No build step. Each unit is one file in `content/units/` (format: `content/schema/unit.schema.json`); the display order is in `content/index.json`. After changing content, run `npm test` (schema check, question check and type check).

Development rules for Claude Code are in `CLAUDE.md`; the plan is in `docs/ROADMAP.md`.
