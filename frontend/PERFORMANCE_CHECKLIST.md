# Frontend Performance Checklist

## Development validation

- [ ] Record a Chrome Performance trace while scrolling the landing page.
- [ ] Profile the landing page in React DevTools and confirm pointer/scroll activity does not re-render large page trees every frame.
- [ ] Check that one landing canvas owns one render loop and that route changes leave no duplicate RAF loops.
- [ ] Inspect FPS, long tasks, and the main-thread flame chart while scrolling.
- [ ] Repeat under a throttled CPU profile.
- [ ] Test at DPR 2/high-DPI, then confirm adaptive canvas quality settles without visual flashing.
- [ ] Test a low-end mobile viewport and confirm decorative 3D falls back or uses lower quality.
- [ ] Enable `prefers-reduced-motion` and verify state changes remain understandable with no looping decoration.
- [ ] Background the tab and verify the 3D hero/landing canvas stops or demand-renders.
- [ ] Navigate between landing, editor, analytics, template, and presentation routes; inspect memory after returning to landing.

## Success criteria

- [ ] Landing scroll has no sustained tasks above 50 ms under normal conditions.
- [ ] Route changes leave no duplicate animation loops, observers, or listeners.
- [ ] The 3D hero/landing canvas pauses when hidden, off-screen, or reduced motion is enabled.
- [ ] Heavy 3D and workspace routes load lazily.
- [ ] The story remains readable and coherent without motion.
- [ ] Animation uses transforms/opacity; no continuous layout-property animation is introduced.
- [ ] New motion uses shared timing/easing tokens.
- [ ] Authentication, APIs, project editing, version history, publishing, analytics, templates, and presentation routes remain functional.
