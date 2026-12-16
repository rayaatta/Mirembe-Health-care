# Mirembe Health

A responsive website concept for a Kampala family clinic. It uses a soft, sky-to-night visual style, scroll-driven sections and a WhatsApp-based visit request flow. It is built with semantic HTML, modern CSS and dependency-free vanilla JavaScript.

> **Portfolio demo.** This is a front-end concept, not a live booking system. It stores no patient data and does not check appointment availability. See [Before a real clinic launch](#before-a-real-clinic-launch).

## Highlights

- **Pinned hero.** The headline stays fixed while a tilted booking tablet slides up over it, then a rounded sheet covers the sky.
- **Three-field booking form** (department, branch, preferred day) that builds a WhatsApp message and opens it for review. Nothing is sent until the user presses Send.
- **Service explorer.** Illustrated category tiles, an accessible tab/panel pattern and "add to request" selections that feed into the message.
- **Stacking step cards** beside a pinned heading, built with CSS `position: sticky` alone. They contain a branch picker, a live message preview and a schematic Kampala locator.
- **One shared state.** The form, branch cards, map pins, location cards and preview all stay in sync through a single `setBranch()` function.
- **Footer reveal.** A starry night-sky footer is uncovered as the page scrolls away.
- **Custom illustrations.** Soft 3D-style objects are drawn as inline SVG gradients, so there are no image requests.
- **Accessible by default.** It uses semantic landmarks, labelled controls, a visible focus ring, ARIA tab roles, keyboard-operable map pins and `prefers-reduced-motion` support.

## Run locally

No build step or dependencies. Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
# or use the VS Code "Live Server" extension
```

## Project structure

```
index.html   Semantic markup, SVG illustration sprite, section content
styles.css   Design tokens, components, page sections, responsive rules
script.js    State, WhatsApp message builder, services, branches, navigation
README.md
```

### How the code is organised

| File | Organisation |
| --- | --- |
| `styles.css` | Tokens (`:root`) → base → typography → buttons → hero → sheet sections → footer → responsive. All colours, radii and shadows come from custom properties. |
| `script.js` | A `CONFIG` object and data catalogue at the top, one shared `state` object, and one `setup*` function per feature. DOM creation uses `textContent` only (no `innerHTML`). |
| `index.html` | One `<symbol>` sprite holds each illustration. Components reuse it with `<use>`. |

## Customising

All clinic-specific values are at the top of `script.js`:

```js
const CONFIG = {
  clinicWhatsApp: '256700000000', // verified number, country code first, no "+"
  clinicName: 'Mirembe Health',
  defaultBranch: 'Kololo',
};
```

Colours live in the `:root` block of `styles.css`. Services are plain objects in `CATALOG`.

## Design notes

- **Palette:** warm cream `#f5f3ef`, navy `#1f3049`, sky blues, a night-sky navy and a yellow accent for the one main action.
- **Type:** DM Sans, tight tracking on headings, roomy body line height. Body text never drops below 13px.
- **Shape:** large radii, pill buttons and circular category tiles with slightly tilted labels.
- **Motion:** each effect has one job. The pinned hero, stacking cards and footer reveal tell the story. The floating objects are the only decoration and stop under reduced motion.
- **Small screens:** pinned and stacking effects switch off below 1000px so content simply flows.

## Before a real clinic launch

- Replace `clinicWhatsApp` with the clinic's verified WhatsApp number.
- Confirm real branch addresses, opening hours, phone numbers and map pins. The Kololo/Kira map is schematic and not to scale.
- Verify every service description and clinical statement with the clinic.
- Add practitioner names only after confirming their UMDPC registration details. Verify pharmacy credentials and licences with the relevant PSU/NDA records.
- Confirm insurer participation before displaying insurance names or logos. This demo avoids naming unverified insurers.
- Keep the visit-flow copy accurate: an appointment request does not guarantee a time, and urgent cases must continue to be assessed according to clinical priority.
- Connect a secure backend and appropriate privacy controls before collecting or storing patient information.
