# SegmentedControl

Use it to choose one option from 2–5: filters, theme, Asr madhab, playback speed, repeat mode or adhan sound.

- It's a pill container with a 1 px `line` border. Items are 34 px tall, or 44 px on touch.
- **Selected:** `green-tint` background with `ink` text in weight 600. **Unselected:** `muted`.
- Use `role="radiogroup"` with `role="radio"` and `aria-checked` on each item. Arrow keys move between items in reading direction.
- Don't use it for page navigation; use tabs for that. Don't use it for more than 5 options; use a select or a pushed list instead.
