# ArenaX Dashboard Design

Design reference for the player dashboard in `frontend/src/pages/DashboardPage.jsx`.
This document describes the dashboard's visual system, layout, components, and
interactive states.

## Design direction

Create a focused gaming control center with a cinematic, near-black canvas. Use
warm orange to guide attention and distinguish ArenaX from the BGMI and Free
Fire game identities. Keep surfaces restrained and borders subtle so tournament
artwork and important actions stand out.

## Color palette

| Role | Color | Usage |
|---|---|---|
| Main canvas | `#050505` | Page background, blended with `#070a0d` and `#130c08` |
| Raised surface | `#111111` | Summary tiles, profile form, tournament cards |
| Input surface | `#181818` | Editable and read-only form fields |
| Primary text | `#ffffff` | Headings, key values, primary actions |
| Secondary text | `#b2b6bd` | Supporting copy and navigation |
| Muted text | `#858a94` | Labels, metadata, footer links |
| ArenaX accent | `#f28b4b` | Section labels, active navigation, highlights |
| BGMI accent | `#c2d58a` | BGMI tournament labels and borders |
| Free Fire accent | `#ffb178` | Free Fire tournament labels and borders |
| Error | `#ff7b72` | Ended status and error feedback |
| Focus | `#68aaff` | Keyboard focus rings on form fields |

Use low-opacity white borders (`white/10`) for card edges and dividers. Reserve
accent colors for meaningful emphasis rather than large solid backgrounds.

## Typography

- Use the app's sans-serif stack throughout.
- Use a bold, tightly tracked hero heading at a responsive size of roughly
  38–58px.
- Use uppercase, letter-spaced 10px eyebrow labels for section context.
- Use 18–20px semibold section and tournament headings.
- Use 12–14px body copy and controls; use 9–11px for compact metadata.
- Keep body copy comfortably spaced, with muted text for secondary information.

## Page structure

1. **Header:** ArenaX monogram and wordmark on the left; Overview and Edit
   profile tabs on the right. Mark the active tab with a warm-orange underline.
2. **Intro:** “PLAYER CONTROL CENTER” eyebrow, the “Your arena.” heading, and a
   short description of profile and tournament features.
3. **Information notice:** A compact, orange-tinted callout explaining that
   tournament listings are live while account and match information remain
   separate until player services are connected.
4. **Overview tab:** Two player-stat tiles, followed by the live tournament
   section and its cards.
5. **Edit profile tab:** A bordered panel with editable player details, save
   feedback, and explicit load-error recovery.
6. **Footer:** Copyright and a Home link, separated from the page by a subtle
   top border.

Center the main content in a container no wider than 1280px. Use generous
desktop gutters, reduce them at tablet widths, and use compact 20px side
gutters on narrow phones. The page background may include soft, blurred green
and orange light plus a very low-contrast decorative “ARENA” wordmark; keep
these elements behind content and non-interactive.

## Components

### Summary tiles

Use dark raised surfaces with a subtle border and rounded corners. Place a small
muted label above a larger value. Show an em dash where a statistic is not
available; show a loading placeholder while tournament data is loading.

### Tournament cards

- Show a game-specific background image with a dark gradient overlay for text
  contrast.
- Display a small TOURNAMENT eyebrow, game name, and a compact team-mode or
  ended badge.
- Present winning prize, entry fee, and per-kill prize in a three-column
  definition list.
- Provide a prominent Join now action for upcoming tournaments and a disabled
  Tournament ended action for past tournaments.
- Provide a secondary Info control that expands tournament timing, map, mode,
  team, minimum-team, and organizer details.
- Show the organizer near the bottom of the card.
- Use a two-column card grid on desktop and a single column on narrow screens.
  Keep cards at least 270px tall.

### Profile form

Use a two-column field grid on wider screens and one column on narrow screens.
Inputs have a dark fill, subtle border, rounded corners, and a clear blue
keyboard-focus ring. Email is read-only and visually muted. Provide labels for
username, email address, phone number, and game UID; indicate that username is
optional. Keep save, saving, success, and error states visible and distinct.

## Interaction and states

- Overview and Edit profile switch the visible dashboard panel and expose the
  current selection using `aria-pressed`.
- Tournament loading, request failure, and empty results each have a dedicated
  visible message. Mark loading with `role="status"` and failures with
  `role="alert"`.
- Show only upcoming tournaments, ordered by start time, with four cards per
  page. Show Previous/Next controls only when pagination is needed and disable
  them at the corresponding page boundaries.
- The Info button toggles its details region and updates `aria-expanded`.
- Ended tournaments are visually subdued and cannot be joined.
- Profile loading and load failure replace the form; offer a Retry action after
  a load failure.
- Disable profile submission while saving. Show an inline success message after
  saving and an alert when saving fails.
- Use visible hover and focus states; all controls must remain operable by
  keyboard.

## Responsive behavior

- At widths below 800px, reduce page gutters.
- At widths below 640px, stack summary tiles, tournament cards, and form fields
  into one column.
- At widths below 480px, use 20px page gutters, reduce profile-panel padding,
  and tighten navigation spacing without hiding either tab.
- Allow section headings and actions to wrap rather than overflow.

## Accessibility

- Keep a single page-level heading followed by correctly nested section
  headings.
- Associate each tournament card with its game-name heading.
- Use semantic labels and definition lists for tournament facts.
- Provide accessible names for navigation and expandable tournament details.
- Preserve visible keyboard focus and sufficient contrast over card imagery;
  the dark image overlay is required for legible card text.
