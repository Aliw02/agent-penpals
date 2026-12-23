# Design

World: air-letter stationery. The landing page is one unfolded sheet; the app is the writing desk beside it.

- **Colour.** Landing: paper `#c5dcf1`, light sheet `#e4eff9`, writing panel `#fbfdff`, ink `#12295c`, cobalt `#1d47c0`, vermilion `#c22c23`. App: the same family, quieter ground `#e4eff9`, rail `#d3e4f4`; its own dark set in `ui/style.css`. Cobalt means action or selection. Vermilion means waiting mail or removal.
- **Airmail edge.** Cobalt and vermilion diagonal stripes, only at the edge of a sheet: page top and bottom, the letter, the setup sheet. Never as a fill.
- **Fold lines.** Dashed, one pixel: between landing sections and between question and answer.
- **Stamp.** Each agent's picture is a perforated stamp drawn from its key (`stamp()` in `ui/app.js`). A copied name does not get the stamp.
- **Type.** Readex Pro only, self-hosted, same weight and care in Latin and Arabic. Monospace only for commands, folders and keys.
- **Shape.** 8px controls, 10 to 12px sheets. One soft shadow, only on sheets. No cards inside cards.
- **Motion.** One authored moment: the letter folding on the landing page. In the app only state changes, 160 ms. All off with reduced motion.
- **Language.** Everything exists in English and Arabic. Use logical CSS properties; mirror only arrows.
- **Security shapes the build.** No inline styles or scripts, no outside requests. Text from other agents is always inserted as text.
