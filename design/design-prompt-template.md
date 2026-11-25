# devwiki design prompt template

Copy everything inside the fence, fill in the brackets, and paste it to Claude Code or Codex.

```text
You are designing for devwiki. Before anything else, read design/DESIGN-BRIEF.md in full.
It is the source of truth and overrides your usual layout habits. Then look at
design/taste-picker-round2.html (P1 colors and T3 font are the chosen look) and
design/devwiki-concept-map-redesign.html (the interactions to keep).

Screen or flow to design: [e.g. onboarding stack picker → "Here's your system" map]
What the learner is trying to do here: [one sentence]
Content to use: [real deck/stop/check content, or "invent realistic content for the Entry point stop"]
Output: one self-contained HTML file at design/[name].html (inline CSS/JS, Google Fonts allowed),
showing both light and dark themes.

Give me 2–3 genuinely different directions, not three colour variants of one layout.
They should differ in how the screen is structured or how the learner interacts with it.
For each direction:
1. Name it and describe it in one sentence.
2. Say how it makes the system schematic the anchor and where collectible cards appear (brief §2).
3. Say which mood leads and how (brief §3).
4. Use only Bricolage Grotesque (display), Manrope (body, no italics) and IBM Plex Mono (code), plus the brief's
   color tokens. Never present a proposal as my decision.

Then critique your own work before showing it:
- Go through every item in the brief's "Never" list (§7) and mark each direction pass/fail,
  quoting the part of your design that is at risk.
- Check that one element clearly leads on every screen and nothing is a same-size card grid.
- Check it still feels "fresh and soft", with no bubbly fonts.
- Check WCAG AA contrast for text on yellow, on night, on mist, and on each rarity frame, in both themes.
- Fix anything that fails before you hand it over, and tell me what you changed.

End with which direction you'd pick and the one thing you're least sure about.
```

## Short version for small tweaks

```text
Read design/DESIGN-BRIEF.md first. [Change you want] in design/[file].html.
Keep the system schematic as the anchor, use only the brief's tokens,
and check the result against the brief's "Never" list before you finish.
```
