export const props = ["tomato", "pie", "duck"] as const;
export type Prop = (typeof props)[number];

export const nav = {
  resume: "Resume",
  spotify: "Spotifi",
  photos: "Photos",
};
export type Nav = keyof typeof nav;
export type Panel = Nav | "hire" | "invoice";
export type Reaction = Prop | "poke" | "gullhit";

export const lines = {
  gullhit: ["I just washed that.", "I asked for a bird’s-eye view.", "Good luck, apparently."],
  tomato: ["Was it the font?", "I'll make the logo bigger.", "Cool. I'll try it in red.", "This counts as a meeting."],
  pie: ["I said more white space.", "Sweet. More revisions.", "Is this my performance review?", "There's cream in my USB port."],
  duck: ["He's my creative director.", "We work as a pair.", "He bills by the quack.", "Please copy him on all emails."],
  poke: ["I'm kerning.", "Per my last email.", "That's my good nostril.", "Please don't touch the designer.", "That'll be 80 dollars."],
  dark: ["Finally. Some me time.", "Just me and my laptop.", "One more pixel."],
  resume: ["Sorry. That was my cover letter.", "I have excellent references."],
  photos: ["That's going on LinkedIn.", "Get my good side.", "No flash please. Too late."],
  hire: ["I can start on Monday. Which Monday?", "Does this include dental?"],
};

export const captions = {
  gullhit: "Plop!",
  tomato: "Splat!",
  pie: "Splosh!",
  duck: "Quack!",
  poke: "Eep!",
};

export type Round = Record<Prop, number>;
export const total = (counts: Round) => counts.tomato + counts.pie + counts.duck;
export const limit = 3;
export type Phase = "idle" | "windup" | "throw" | "wipe";

export type Sky = "clear" | "rain" | "zap" | "sun";
export const poses = ["static", "tangle", "springs", "bones", "dizzy", "fried"] as const;
