# Design system

The supplied Neo-Brutalism reference informs the interface structure: flat fills, visible dark outlines, square inputs, hard offset shadows, compact uppercase labels, and clear hover/press feedback. The Studio uses its own color identity rather than the reference's orange/teal combination.

## Studio palette

| Role | Color | Hex |
|---|---|---|
| Ink / outlines | Deep charcoal | `#171725` |
| Main canvas | Warm paper | `#F5F1E8` |
| Panel | Soft ivory | `#FFFDF6` |
| Alternate fill | Pale lavender | `#EAE1FF` |
| Primary action | Violet | `#7048E8` |
| Secondary accent | Coral | `#DA5A4E` |
| Success accent | Mint | `#62CDA8` |
| Highlight | Soft sun | `#F5CE57` |

## Rules

- No gradients or blurred shadows; use solid fills and hard bottom-right offsets.
- Main panels use a 3px ink outline and 6px hard shadow. Inputs use square corners.
- Buttons use visible outlines and hard shadows; hover lifts and press moves down with the shadow collapsing.
- The header stays dark. Headings use a condensed display fallback; labels use a monospace fallback.
- Preserve readable contrast and keyboard focus; honor reduced-motion preferences.
