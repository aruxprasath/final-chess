# FUTECX Chess — Professional Typography & Monochrome Tournament UI Redesign

This plan transforms **FUTECX Chess** from decorative serif typography and repetitive gold-framed inner panels into a crisp, tournament-grade experience inspired by **Chess.com** and flagship 3D Play Store chess apps — while strictly preserving every animated border effect and visual identity on the Lobby entrance screen.

---

> [!IMPORTANT]
> **Confirmed Decisions & Strict Preservation Guardrails**
> - **Global Font Pairing**: `Plus Jakarta Sans` (headings, titles, buttons) + `Inter` (body, labels, controls) + `JetBrains Mono` with `tabular-nums` (live chess clocks, ratings, timers). Replaces `Cinzel` and `Montserrat` across the entire app.
> - **Inner UI Theme**: **Monochrome Pure Black & Crisp White** across Arena Picker modals (`2D`, `3D`, `3D Max`, `Visual`, `Visual Max`), all sub-modals, and the In-Match screen (`#game-screen`). All repetitive AI-style golden boxes and decorative corner brackets inside inner pages will be removed.
> - **Lobby (Entrance Screen) Effects Preserved 100%**: Every Lobby mode card border animation (`Ranked Match` gold stream, `Play Online` rose/violet stream, `Play vs Bot`, `Private Room`, `Pass & Play` frames) and the `PAWN I` Rank Journey banner remain completely untouched. Only the descriptive text lines beneath each Lobby mode card title are removed for a cleaner, uncluttered card silhouette.
> - **In-Match Opponent & Player ("Me") HUD**: Upgraded to a flat, high-contrast Monochrome Tournament Strip layout with inverted solid-white active-turn digital clocks, aligned avatars/ranks/captured pieces, and `>= 44px` mobile touch targets.

---

## 1. Overview & Core Concept

Currently, the app's typography relies on an ornate serif (`Cinzel`), which feels theatrical rather than crisp and legible on mobile screens, and every inner screen (Arena Picker, Matchmaking, Settings, Profile, In-Match HUD) repeats heavy golden borders that visually compete with the 3D chessboard itself.

The redesign establishes a clear **two-layer visual hierarchy**:
1. **Lobby Entrance (Spectacle Preserved, Copy Decluttered)**: Retains the signature high-energy Free Fire–inspired card border effects and the Imperial `PAWN I` Rank Journey banner, while upgrading all text to geometric `Plus Jakarta Sans` / `Inter` and removing the redundant one-line descriptions under each of the 5 mode cards.
2. **Inner Screens & Match Arena (Monochrome Tournament Focus)**: Strips away distracting gold chrome inside the Arena Picker, secondary modals, and active match view. By framing the 2D/3D/Visual chessboards in matte obsidian black (`#09090B`) and crisp white (`#FFFFFF`), the chessboard and pieces become the undisputed hero on both desktop and mobile viewports.

---

## 2. User Experience & Visual Design

### A. Global Typography System (Chess.com Clarity)
- **Display & Headings (`Plus Jakarta Sans`, Weights 600–800)**: Tight tracking (`-0.02em`), crisp geometric letterforms for screen titles, Lobby mode card names, Arena card titles, player usernames, and primary CTA buttons.
- **UI Body & Labels (`Inter`, Weights 400–600)**: High x-height legibility for form inputs, modal lists, match settings, dropdowns, and navigation dock captions across `375px` mobile screens and `1440px` desktops.
- **Clocks, Ratings & Timers (`JetBrains Mono`, Weights 600–700, `font-variant-numeric: tabular-nums`)**: Zero horizontal digit jitter as countdown clocks tick every second, paired with clear `1.0` line-height inside high-contrast clock containers.

### B. Monochrome Pure Black & Crisp White Design Tokens (Inner UI)
- **Base Canvas & Modal Backdrop**: Pure matte obsidian `#09090B` (zero gold radial haze).
- **Elevated Cards & HUD Strips**: Deep graphite `#121216` and `#18181D` with crisp `1px solid rgba(255, 255, 255, 0.12)` hairline borders (active/selected states brighten to `1.5px solid #FFFFFF`).
- **Primary Typography**: Pure crisp white `#FFFFFF` for names, active values, and headings; neutral zinc `#A1A1AA` for secondary metadata (`LVL`, rank tier, subtitles) maintaining WCAG AA+ contrast.
- **Primary Actions (CTAs)**: Inverted solid white button `#FFFFFF` with jet-black `#09090B` bold `Plus Jakarta Sans` text; secondary actions use `#18181D` fill with crisp white hairline border and `#FFFFFF` text.
- **Semantic Accents (Functional Only)**:
  - Online status dot: Subtle emerald `#22C55E`.
  - Low-time clock alert (`< 30s`) & destructive exit/resign cues: Crisp crimson `#EF4444`.

### C. Lobby Mode Card Cleanup (Effects Untouched)
- All 5 Lobby mode cards (`Ranked Match`, `Play Online`, `Play vs Bot`, `Private Room`, `Pass & Play`) keep their exact animated border layers, emblems, glows, and badge structures.
- The subtitle description paragraph beneath each mode title is removed so each card centers cleanly on its emblem and bold `Plus Jakarta Sans` title without text wrapping or mobile crowding.

### D. Arena Picker Redesign (2D / 3D / 3D Max / Visual / Visual Max)
- **Top Header Bar**: Flat matte-black header (`#09090B` with bottom `1px` hairline) displaying the crisp monochrome mode icon, bold `Plus Jakarta Sans` title, compact wallet counters (no heavy gold pill glow), and a clean `✕ EXIT` button sized cleanly for mobile and desktop.
- **Arena Cards Carousel**: Each of the 6 arena cards (`2D`, `3D`, `3D Max`, `Visual`, `Visual Max`, `Classic`) removes the 4 gold corner brackets and thick gold frames. Instead, each card showcases its dark architectural arena artwork behind a refined graphite-to-black gradient scrim, crisp `1px` hairline border (`#FFFFFF` ring on the centered active card), clean tier label, unboxed stakes/reward typography, and a high-contrast white `"ENTER ARENA"` CTA bar.
- **Navigation Arrows**: Monochrome circular buttons (`#121216` surface, crisp white `1px` border, white chevron icon, `44px × 44px` hit target).

### E. In-Match Opponent (Top) & Player / "Me" (Bottom) HUD Wireframe
Designed for immediate peripheral readability without obstructing the chessboard on mobile (`375px–430px`) or desktop (`1280px+`):

```
┌─────────────────────────────────────────────────────────────────────────┐
│  [♚]  OPPONENT  • Pawn I                     ♟♟♞  │   09:42   │  (Wait) │
└─────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│                     [  2D / 3D / VISUAL CHESSBOARD  ]                   │
│                  (Clean Matte-Black Floating Controls)                  │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────┐
│  [♟]  YOU  • Pawn I                          ♛♜+4 │ █████████ │ (Active)│
│                                                   │ █ 09:58 █ │ White BG│
│                                                   │ █████████ │ Black # │
└─────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────┐
│   [ VIEW ]     [ ORBIT ]     [ COACH ]     [ SETTINGS ]     [ LOBBY ]   │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Removed Clutter**: Strips decorative 4-corner brackets and verbose role eyebrows (`CHALLENGER CONTENDER` / `SOVEREIGN COMMANDER`) so the top and bottom HUD strips stay razor-thin, maximizing vertical chessboard space on phones.
- **Active Turn Readability**: When it is your turn, your digital clock container flips to **Solid Crisp White (`#FFFFFF`) with Jet-Black (`#09090B`) tabular digits** and a crisp white left accent edge on the player bar. When the opponent is thinking, the opponent's clock illuminates solid white while yours dims to `#18181D` graphite.
- **Captured Pieces & Material Advantage**: Aligned cleanly inline beside the clock (never overlapping the username on narrow mobile screens), using crisp monochrome piece glyphs and `+N` material indicators.
- **Bottom Command Dock**: Flat `#09090B` bar with `1px` top hairline, uniform monochrome white line icons, `Plus Jakarta Sans` micro-labels (`10px–11px`), and full `>= 44px` tap hitboxes across all 5 actions (`VIEW`, `ORBIT`, `COACH`, `SETTINGS`, `LOBBY`).

---

## 3. Key Product Decisions & Trade-Offs

- **Scoping the Monochrome Palette Strictly to Inner Screens**: Applying Monochrome Black & White to the Lobby would erase the Free Fire–inspired royal card effects the user explicitly likes. Scoping the monochrome system via targeted inner-screen & modal selectors guarantees zero regression on the Lobby entrance while giving the Arena Picker, modals, and live match view an unmistakable Chess.com-level polish.
- **High-Contrast Inverted Clock vs. Glowing Gold Timer**: A solid white box with jet-black `JetBrains Mono` digits delivers instant peripheral turn detection with zero visual bloom or eye strain, especially during fast blitz games on bright or dark mobile screens.
- **Slimmer HUD Bars for Mobile Board Visibility**: Removing eyebrow kickers and corner ornaments from Opponent and Player bars reclaims ~28–36px of vertical height on `375px × 667px` smartphones, keeping the full 8×8 chessboard and bottom command dock comfortably visible without overlap or awkward scaling.

---

## 4. Technical Architecture & Component Mapping

### UI Layer & Style Scope Flow

```
┌───────────────────────────────────────────────────────────────────────────┐
│                    GLOBAL TYPOGRAPHY LAYER (ALL SCREENS)                  │
│   Google Fonts: Plus Jakarta Sans + Inter + JetBrains Mono (tabular)      │
│   CSS Root Tokens: --font-display, --font-main, --font-mono               │
└──────────────────┬───────────────────────────────────┬────────────────────┘
                   │                                   │
                   ▼                                   ▼
┌────────────────────────────────────┐  ┌───────────────────────────────────┐
│   LOBBY ENTRANCE SCREEN (SCOPED)   │  │   INNER MONOCHROME UI LAYER       │
│  • Border FX & Glows: UNTOUCHED    │  │  • Palette: #09090B / #121216 /   │
│  • PAWN I Rank Frame: UNTOUCHED    │  │    #18181D / #FFFFFF / #A1A1AA    │
│  • Mode Card Descriptions: REMOVED │  │  • Arena Picker & 6 Arena Cards   │
│  • Typography: Plus Jakarta Sans   │  │  • Sub-Modals (Profile, Settings, │
│                                    │  │    Store, Rank, Leaderboard, etc.)│
└────────────────────────────────────┘  │  • In-Match Opponent & Player HUD │
                                        │  • Bottom Dock & Floating Popovers│
                                        └───────────────────────────────────┘
```

### Interactive & Persistence Integrity
- **Zero Behavioral Regression**: All existing click handlers, Swiper 3D carousel bindings, live timer IDs (`#timer-val-opponent`, `#timer-val-player`, `#timer-val-white`, `#timer-val-black`), captured piece trays, quick-chat buttons, friend-invite popovers, and Firebase/local state bindings remain intact — only visual markup clutter, font imports, and CSS theme layers are upgraded.
- **Responsive Breakpoints**: Explicit layout rules verified across mobile (`375px–430px`), tablet/small laptop (`768px–1280px`), and desktop (`1440px+`) viewports, enforcing `>= 44px` interactive hitboxes and zero top/bottom clipping.

### Threat & Regression Safeguards

| Scope Zone | Potential Risk | Countermeasure |
| :--- | :--- | :--- |
| **Input & UI Surfaces** | CSS selector spillover accidentally overriding Lobby entrance border animations or hiding active game controls. | Scope all Monochrome Black & White overrides strictly to inner modals (`.arena-slider-full-modal`, sub-modals) and `#game-screen`, leaving `#lobby` animation selectors untouched. |
| **DOM & Live Game State** | Removing visual clutter elements from HUD cards accidentally deleting an ID referenced by live timer/chat/capture JS updaters. | Preserve every JS-referenced element ID (`#opponent-name`, `#player-name`, `#timer-opponent-wrap`, `#timer-player-wrap`, `#opponent-captured-tray`, `#player-captured-tray`, hidden fallback timer spans) while only stripping static decorative spans. |
| **Dynamic Card Rendering** | Arena slider card templates injecting inline gold SVG gradients or broken contrast on dark surfaces. | Update Arena card SVG strokes/fills to clean monochrome/high-contrast styling with safe static HTML escaping (no unsanitized user input injection). |
| **Cross-Viewport Stability** | Narrow mobile screens (`375px`) truncating player names, overlapping captured pieces with clocks, or shrinking buttons below `44px`. | Use `min-width: 0` + `text-overflow: ellipsis` on name clusters, `flex-shrink: 0` on tabular clock boxes, and `min-height: 44px` on all bottom dock and modal action triggers. |
