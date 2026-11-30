/* ==========================================================================
   MALITA — OUR LITTLE UNIVERSE
   Everything personal lives in this one file. Edit freely.
   - Text: change any string below.
   - Photos: files live in /images as  <id>-640.webp, <id>-1080.webp,
     (optional) <id>-1600.webp and <id>-blur.webp.
   - Gallery order: reorder the `gallery` array.
   - Gallery layout is chosen automatically from each photo's shape;
     set `layout` to force one: "full" | "wide" | "offset" | "overlap" | "inset".
   - Song: replace /audio/best-part.mp3 and update `song`.
   ========================================================================== */
window.SITE = {
  her: "Malita",
  him: "Hunter",
  title: "Malita — Our Little Universe",
  milestone: { iso: "2026-11-29", display: "November 29, 2026." },

  song: {
    src: "audio/best-part.mp3",
    title: "Best Part",
    artist: "Daniel Caesar ft. H.E.R.",
  },

  // Every photo used on the site. w/h = processed pixel size, sizes = widths available.
  // `focus` is the CSS object-position used when a photo is cropped.
  photos: {
    kiss:     { w: 1080, h: 1920, sizes: [640, 1080], focus: "50% 30%",
                alt: "Hunter kissing Malita on the cheek while she pouts at the camera",
                caption: "A kiss on the cheek, a pout for the camera." },
    portrait: { w: 1932, h: 2576, sizes: [640, 1080, 1600], focus: "45% 35%",
                alt: "Malita smiling softly, looking down, in a grey ‘Be you babe’ t-shirt",
                caption: "That smile." },
    hands:    { w: 1080, h: 1920, sizes: [640, 1080], focus: "50% 70%",
                alt: "Our hands held together, fingers intertwined",
                caption: "Hand in hand." },
    close:    { w: 1449, h: 2576, sizes: [640, 1080], focus: "50% 40%",
                alt: "Hunter's arm wrapped around Malita's waist as she rests her hand by her chin",
                caption: "Held close." },
    cuddle:   { w: 1080, h: 1920, sizes: [640, 1080], focus: "50% 50%",
                alt: "Malita and Hunter curled up together, seen from above",
                caption: "Curled up together." },
    side:     { w: 1920, h: 1080, sizes: [640, 1080, 1600], focus: "50% 50%",
                alt: "Our feet side by side on a tiled floor",
                caption: "Side by side." },
  },

  // Where photos appear in the story
  placement: {
    opening: "kiss",
    beginning: ["portrait", "close"],
    yes: "kiss",
    nextChapter: "hands",
    finale: "portrait",
  },

  // Gallery order (Chapter 03). Reorder or remove ids freely.
  gallery: ["kiss", "close", "hands", "side", "portrait", "cuddle"],

  opening: {
    lines: [
      "Some moments deserve to be remembered.",
      "Malita, this little corner of the internet is yours.",
      "Made with love, by Hunter. ❤️",
    ],
    button: "Enter our little world",
  },

  beginning: {
    heading: "Somehow, it all led to you.",
    paragraphs: [
      "Before we got to share these little moments in person, there were conversations, anticipation and distance.",
      "Then came the day we finally got to make memories together.",
      "And honestly, I wouldn't trade those moments.",
    ],
  },

  memories: { heading: "Moments I wish I could pause." },

  littleThings: {
    heading: "It's the little things.",
    notes: [
      "Your smile.",
      "The way you make ordinary moments special.",
      "The little things you do without even noticing.",
      "Your presence.",
      "The way being around you makes me happy.",
    ],
  },

  yes: {
    date: "November 29, 2026.",
    line: "The day you said YES.",
    paragraphs: [
      "Yesterday, I asked you to be my girl, and you said yes.",
      "I don't know how to explain how happy that made me, but I know one thing: I'm really glad I asked.",
      "So here's to us, Malita.",
      "To the memories we've already made, the ones we're yet to create and everything beautiful in between.",
    ],
  },

  letter: {
    heading: "A little letter from me to you.",
    greeting: "Dear Malita,",
    paragraphs: [
      "I wanted to make you something that you could come back to whenever you wanted a reminder of how special you are to me.",
      "Meeting you and finally getting to spend time with you made me appreciate our connection in a completely different way.",
      "I loved the little moments, the cuddles, the laughter and even the nervousness of being together.",
      "And now, knowing that I get to call you my girlfriend makes me genuinely happy.",
      "I don't expect us to be perfect. I just hope we keep choosing each other, communicating, growing and making beautiful memories along the way.",
      "Thank you for saying yes.",
      "Here's to our little story.",
    ],
    closing: "With love,",
    signature: "Hunter",
  },

  missMe: {
    label: "For the moments when you miss me.",
    hint: "Tap the envelope",
    paragraphs: [
      "Even when I'm not beside you, I hope you remember that there's someone somewhere smiling because you exist.",
      "I wish I could steal another hug right now.",
      "Until then, here's a little reminder that you're loved.",
    ],
  },

  nextChapter: {
    heading: "This is only the beginning.",
    paragraphs: [
      "We have so many memories left to make, places to see, conversations to have and moments to experience.",
      "I don't know exactly what every chapter will look like, but I'm excited that this story now has an us.",
    ],
  },

  finale: {
    lines: [
      "To my favourite new chapter.",
      "Thank you for being part of my story, Malita.",
      "Until I see you again. ❤️",
    ],
    button: "Replay our little story",
  },
};
