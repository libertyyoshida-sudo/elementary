// Types for content/*.json (keep in step with content/schema/*.schema.json).
type Word = [en: string, ja: string];
type Question = [q: string, answer: string, wrong: [string, string, string], explanation: string, id: string];
interface Explain { q: string; ideas: string[][]; model: string }
interface Unit { id: string; g: number; s: string; t: string; ja: string; gen?: string; words: Word[]; qs?: Question[]; explain?: Explain[]; nw?: number; n?: number; loaded?: boolean; checked?: string; status?: "draft" | "beta" | "unreviewed" | "checked" }
interface Subject { id: string; t: string; ja: string; color: string }

declare var SUBJECTS: Subject[];
declare var UNITS: Unit[];
interface Window { ER_DRAFT?: boolean; ER_UNITS: { load: (id: string) => Promise<Unit | undefined> }; ER_AUTH: { client: () => Promise<any>; userId: () => string | null }; ER_SYNC?: { carry: () => { xp: number; masters: string[] } | null; flush: () => Promise<void>; forget: () => void; erase: () => void; history: () => any[] | null; itemKey: (unitId: string, gen: string | null, question: string) => Promise<string> }; ER_REVIEW?: { points: ReturnType<typeof import("../points.js").progress> | null; due: any[] | null; memory: { forecast: { day: string; count: number }[]; units: { unit_id: string; r: number; n: number }[]; items: { key: string; unit_id: string; label: string; r: number }[]; curve: (key: string) => { day: number; date: string; r: number }[] } | null }; ER_CONFIG: { authUrl: string; dataUrl: string }; claude?: any; SUBJECTS: Subject[]; UNITS: Unit[] }
