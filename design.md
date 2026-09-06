# Ledge Drop — Mobile Game Interface Design

## Product intent

Ledge Drop is a portrait-oriented, one-handed arcade game built around a simple tension loop: the player tilts the phone to roll a colorful football left and right while the world scrolls upward and the ball descends through a sequence of broken ledges. The player is rewarded for staying close to the lower edge of the screen, collecting speed power-ups, and surviving as the scroll accelerates.

The game should feel immediate and readable on a small Android screen. It uses a high-contrast stadium-inspired palette, large touch targets, short text labels, and a persistent HUD that keeps the score and danger state visible without covering the playfield.

## Screen list

| Screen | Primary content and functionality |
|---|---|
| Start / title state | A bold Ledge Drop title, illustrated football mark, one-sentence control hint, best score, and a large “Play” button. A small sensor status label explains whether tilt control is available. |
| Live game screen | Full-screen vertical playfield with colorful ledges, gaps, a shaded football, collectible speed power-ups, a top danger band, score, descent distance, current scroll speed, and a pause button. The user tilts left and right; a tap fallback can be provided for simulator/web testing. |
| Pause overlay | Freezes the simulation and presents “Resume” and “Restart” actions over the dimmed playfield. |
| Game-over overlay | Shows the final score, best-score status, reached distance, a short explanation that the ball reached the top danger zone, and “Play Again”. It must not imply that falling through a gap causes death. |

## Playfield layout

The game uses a fixed portrait canvas. The top 14% is a translucent red-orange danger band with a thin warning line. The bottom 20% is the scoring sweet spot: the ball receives a subtle glow when it remains there, and the HUD communicates that staying low is advantageous. Ledges are horizontal rounded rectangles distributed vertically with one or two irregular gaps each. The camera scrolls upward continuously, moving ledges and power-ups toward the top while the football attempts to descend relative to them.

The football is rendered as a rich graphic rather than a plain circle: warm orange-brown leather, cream panels, dark laces, a small highlight, and a soft shadow. Ledges use alternating saturated colors such as electric blue, coral, lime, and violet, with darker undersides for depth. Speed power-ups are circular neon-yellow tokens with a white lightning mark and a pulsing ring.

## Core interaction flow

1. The player opens the game and sees the title state with the best score and a clear tilt-control instruction.
2. The player taps “Play”. The ball begins near the lower center, the first ledges are visible, and the scroll begins slowly.
3. The player tilts left or right. Accelerometer input is smoothed and mapped to horizontal acceleration, with edge clamping so the ball stays within the screen.
4. The ledges scroll upward at an increasing rate. The ball can pass through gaps and continues descending; passing through a gap is never itself a failure.
5. The player collects a speed token by overlapping it. The ball receives a temporary rolling-speed multiplier, a short glow, a score bonus, and haptic feedback when available.
6. The player earns distance-based score, with an additional low-zone bonus for spending time near the bottom of the screen.
7. If the ball remains too high and crosses into the danger band, the simulation stops and the game-over overlay appears.
8. The player can restart immediately, returning to a fresh procedurally generated ledge sequence and preserving the best score locally for the session.

## Game rules and feedback

| Rule | Feedback |
|---|---|
| Scroll speed starts gentle and ramps with descent distance | HUD speed meter and progressively tighter ledge spacing |
| Horizontal control uses tilt | Football visibly rolls and rotates in the direction of travel |
| Passing through holes is safe | No death animation; the ball continues downward |
| Speed power-up temporarily increases horizontal responsiveness and adds score | Neon trail, “SPEED UP” badge, and light haptic pulse |
| Ball reaching the top danger zone ends the run | Red warning line, brief vibration if available, then game-over overlay |
| Staying near the bottom is beneficial | Bottom-zone glow and small score multiplier indicator |

## Brand colors

The visual identity is “neon stadium at sunset”: deep navy background `#101936`, electric blue `#31B7FF`, coral `#FF6B5E`, lime `#B8F34A`, violet `#8C6BFF`, warm football orange `#D86B2F`, cream `#FFF4D6`, danger red `#FF3B5C`, and power-up yellow `#FFE45E`. Text is primarily cream or white, with muted lavender-gray `#A8B2D8` for secondary information.

## Accessibility and usability

The game should remain understandable without relying solely on color. The danger state uses a top-line warning and a “TOO HIGH” label; power-ups use the lightning glyph; the low-zone bonus uses a “LOW ZONE” label. Motion is limited to the playfield and can be paused. Buttons are large enough for one-handed tapping, and all important actions are available without a precision gesture.

## Technical direction

The first version should remain local-only, with no accounts or cloud sync. A lightweight React Native rendering layer using `react-native-svg` or standard views is sufficient for the prototype. The game loop should use `requestAnimationFrame`, keep game state in a reducer or ref-backed simulation model, and subscribe to the accelerometer with a smoothed value. A deterministic fallback control is useful when sensors are unavailable in a simulator.
