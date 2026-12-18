// Hoot, the study owl. mascot(mood) returns an inline SVG.
// Moods: "happy", "think", "cheer", "oops".
function mascot(mood = "happy") {
  const ink = "#1b2a4a";
  const eyes = {
    happy: `<circle cx="72" cy="98" r="24" fill="#fff" stroke="${ink}" stroke-width="5"/><circle cx="128" cy="98" r="24" fill="#fff" stroke="${ink}" stroke-width="5"/>
      <circle cx="75" cy="101" r="12" fill="${ink}"/><circle cx="125" cy="101" r="12" fill="${ink}"/>
      <circle cx="79" cy="96" r="4.5" fill="#fff"/><circle cx="129" cy="96" r="4.5" fill="#fff"/><circle cx="72" cy="106" r="2" fill="#fff"/><circle cx="122" cy="106" r="2" fill="#fff"/>`,
    think: `<circle cx="72" cy="98" r="24" fill="#fff" stroke="${ink}" stroke-width="5"/><circle cx="128" cy="98" r="24" fill="#fff" stroke="${ink}" stroke-width="5"/>
      <circle cx="80" cy="90" r="11" fill="${ink}"/><circle cx="136" cy="90" r="11" fill="${ink}"/>
      <circle cx="83" cy="86" r="4" fill="#fff"/><circle cx="139" cy="86" r="4" fill="#fff"/>
      <path d="M52 70 q20 -10 38 0" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    cheer: `<path d="M52 104 q20 -26 40 0" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M108 104 q20 -26 40 0" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    oops: `<path d="M56 88 l28 12 l-28 12" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M144 88 l-28 12 l28 12" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  }[mood];
  const beak = mood === "cheer"
    ? `<path d="M86 118 h28 q-2 22 -14 24 q-12 -2 -14 -24z" fill="#ff5a3c" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="M86 118 h28 l-14 8z" fill="#ffc531" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>`
    : mood === "oops"
    ? `<path d="M88 122 q6 -6 12 0 q6 6 12 0" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M92 112 h16 l-8 8z" fill="#ffc531" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>`
    : `<path d="M88 116 h24 l-12 16z" fill="#ffc531" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>`;
  const wings = mood === "cheer"
    ? `<path d="M40 120 q-30 -20 -22 -62 q26 22 34 52z" fill="#e8782a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M160 120 q30 -20 22 -62 q-26 22 -34 52z" fill="#e8782a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`
    : mood === "think"
    ? `<path d="M40 124 q-14 30 8 50 q10 -24 4 -50z" fill="#e8782a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M158 126 q-6 18 -38 8 q2 -6 10 -10 q18 -8 28 2z" fill="#e8782a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`
    : `<path d="M40 120 q-18 30 4 56 q12 -24 8 -56z" fill="#e8782a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M160 120 q18 30 -4 56 q-12 -24 -8 -56z" fill="#e8782a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`;
  const extra = {
    happy: "",
    think: `<text x="164" y="60" font-family="Fredoka,sans-serif" font-size="40" font-weight="600" fill="#2a6fdb" stroke="${ink}" stroke-width="2">?</text>`,
    cheer: `<g fill="#ffc531" stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M22 40 l5 11 l12 2 l-9 8 l2 12 l-10 -6 l-10 6 l2 -12 l-9 -8 l12 -2z"/><path d="M174 18 l4 9 l10 1 l-7 7 l2 10 l-9 -5 l-9 5 l2 -10 l-7 -7 l10 -1z"/></g>`,
    oops: `<path d="M160 64 q10 16 0 22 q-10 -6 0 -22z" fill="#7cc8ff" stroke="${ink}" stroke-width="3"/>`,
  }[mood];
  return `<svg class="hoot" viewBox="0 0 200 200" role="img" aria-label="Hoot the owl">
    <path d="M100 196 c-46 0 -68 -28 -68 -74 c0 -44 22 -78 68 -78 c46 0 68 34 68 78 c0 46 -22 74 -68 74z" fill="#ff9a3c" stroke="${ink}" stroke-width="5"/>
    <path d="M44 66 l-6 -26 l26 14z M156 66 l6 -26 l-26 14z" fill="#ff9a3c" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="100" cy="158" rx="40" ry="32" fill="#fff1d6"/>
    <path d="M84 150 q6 6 12 0 M104 150 q6 6 12 0 M94 166 q6 6 12 0" stroke="#e8b27a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${wings}
    <ellipse cx="62" cy="128" rx="9" ry="5" fill="#ff6f91" opacity=".55"/><ellipse cx="138" cy="128" rx="9" ry="5" fill="#ff6f91" opacity=".55"/>
    ${eyes}${beak}
    <path d="M100 22 l50 18 l-50 18 l-50 -18z" fill="${ink}"/><path d="M76 49 v14 q24 10 48 0 v-14" fill="${ink}"/>
    <path d="M150 40 v22" stroke="#ffc531" stroke-width="4" stroke-linecap="round"/><circle cx="150" cy="64" r="5" fill="#ffc531"/>
    ${extra}
  </svg>`;
}

const HOOT_LINES = {
  hello: ["Hi! I'm Hoot. Let's review together!", "Welcome back! Ready to learn?", "Hoo-hoo! Pick a unit and let's go!"],
  think: ["You can do it!", "Read it carefully.", "Take your time.", "Hmm… what do you think?", "Try saying it out loud!"],
  cheer: ["Great job!", "Awesome!", "You got it!", "Perfect!", "Super!"],
  oops: ["Don't worry! Let's check the answer.", "Close! Now you know it.", "Mistakes help us learn!", "Nice try! Read the tip below."],
  cards: ["Say the word out loud!", "Tap the card to flip it.", "Listen with the speaker button!"],
};
