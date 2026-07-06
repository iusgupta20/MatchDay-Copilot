# Accessibility Support

## What is supported

- Semantic structure with clear landmarks (`header`, `main`, `section`) and labeled controls.
- Keyboard-only navigation across role selector, controls, quick actions, and chat forms.
- Visible focus indicators using high-contrast `:focus-visible` outlines.
- Skip link to jump directly to dashboard content.
- Adjustable font size slider for readability.
- Accessibility mode toggle for improved text spacing.
- ARIA live regions in chat transcript areas so screen readers announce new assistant responses.
- Color palette selected for strong contrast on dark surfaces.
- Fan assistant supports multilingual interaction in English, Spanish, French, and Arabic.

## How to test

- Keyboard: use `Tab` / `Shift+Tab` to reach every interactive control and trigger actions with `Enter`/`Space`.
- Screen reader: run NVDA, Narrator, or VoiceOver and verify that new chat responses are announced.
- Contrast: inspect text and controls with browser accessibility tools or Lighthouse.
- Responsive behavior: test mobile width (`<=700px`) and desktop widths for layout readability.
