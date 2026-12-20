// Types for content/*.json (keep in step with content/schema/*.schema.json).
type Word = [en: string, ja: string];
type Question = [q: string, answer: string, wrong: [string, string, string], explanation: string];
interface Explain { q: string; ideas: string[][]; model: string }
interface Unit { id: string; g: number; s: string; t: string; ja: string; gen?: string; words: Word[]; qs?: Question[]; explain?: Explain[] }
interface Subject { id: string; t: string; ja: string; color: string }

declare var SUBJECTS: Subject[];
declare var UNITS: Unit[];
interface Window { ER_AUTH: { client: () => Promise<any>; userId: () => string | null }; ER_SYNC?: { flush: () => Promise<void>; forget: () => void; erase: () => void; history: () => any[] | null; itemKey: (unitId: string, gen: string | null, question: string) => Promise<string> }; ER_REVIEW?: { due: any[] | null }; ER_CONFIG: { authUrl: string; dataUrl: string }; claude?: any; SUBJECTS: Subject[]; UNITS: Unit[] }
