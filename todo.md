# Project TODO

- [x] Generate and install the custom Ledge Drop football logo across required app icon assets
- [x] Update app branding configuration with the Ledge Drop display name and generated logo URL
- [x] Configure the neon stadium visual theme
- [x] Implement the portrait live game screen with scrolling ledges and gaps
- [x] Implement football movement, tilt control, simulator fallback, and edge clamping
- [x] Implement accelerating upward camera movement and descent scoring
- [x] Implement low-zone bonus feedback and top danger-zone game over
- [x] Implement speed power-ups with temporary movement boost and feedback
- [x] Implement start, pause, restart, and game-over flows
- [x] Add local best-score persistence for the current app
- [x] Validate TypeScript, lint, tests, and the rendered mobile preview

- [x] Refine football size, ledge thickness, ledge length, and vertical spacing for a faster, more realistic descent
- [x] Generate staggered two-column ledges with non-linear horizontal placement
- [x] Remove visible directional buttons and make tilt the primary control presentation
- [x] Increase horizontal acceleration, top speed, and scroll-speed ramp
- [x] Re-run tests, TypeScript, lint, Expo export, and save a refined checkpoint

- [x] Increase ledge count substantially and tighten vertical spacing for a dense continuous course
- [x] Resize ledges to only slightly exceed the football width while keeping narrow gaps
- [x] Reverse accelerometer mapping so right tilt moves left and left tilt moves right
- [x] Add regression tests for dense geometry and reversed tilt direction
- [x] Re-run validation and save the denser refined checkpoint

- [x] Make exactly ten straight horizontal ledges visible in the opening view before scrolling
- [x] Give every opening ledge one narrow ball-sized randomized hole
- [x] Prevent consecutive opening holes from aligning vertically
- [x] Add regression tests for opening count, straight ledge geometry, and hole separation
- [x] Re-run validation and save the revised opening-course checkpoint

- [x] Match the reference with dense straight horizontal ledges split into two long segments
- [x] Alternate hole positions across the screen to create a forced zig-zag descent
- [x] Keep holes narrow and the course dense while preserving the corrected tilt mapping
- [x] Add regression tests for alternating hole sides and two-segment ledge structure
- [x] Re-run validation and save the reference-matched checkpoint

- [x] Fix Android accelerometer permission and subscription initialization so tilt control becomes available
- [x] Distinguish web preview limitations from Android sensor availability in the status UI
- [x] Add regression coverage for the inverted tilt mapping and platform-aware sensor state
- [x] Re-run validation and save the sensor fix checkpoint

- [x] Remove the first three ledges from the opening challenge so the descent starts more forgivingly
- [x] Place speed power-ups on every fifth level
- [x] Add a visible flame trail and glow while the speed boost is active
- [x] Add regression coverage for the new opening count and power-up cadence
- [x] Re-run validation and save the balance update checkpoint

- [x] Start the screen movement at a slower opening speed
- [x] Increase screen speed at each 30-second stage and change ledge colors by stage
- [x] Widen all ledge gaps slightly while keeping the zig-zag course challenging
- [x] Add regression coverage for stage timing, speed progression, palette changes, and gap width
- [x] Re-run validation and save the pacing update checkpoint

- [x] Keep the existing ledge geometry and staged pacing unchanged
- [x] Move all power-ups onto safe platform surfaces, never inside gaps
- [x] Make the speed pickup shrink the football and increase movement speed temporarily
- [x] Add a clearance pickup that removes the four ledges beneath the football
- [x] Render distinct visuals and feedback for the two pickup types
- [x] Add regression coverage for safe placement, both effects, and unchanged ledges
- [x] Re-run validation and save the power-up update checkpoint

- [x] Replace time-based difficulty stages with a monotonic level 1–100 speed curve
- [x] Ensure camera speed never decreases and is unaffected by the speed pickup
- [x] Keep the speed pickup focused on smaller football size and faster steering only
- [x] Reduce both pickup types to appear every 10 falls
- [x] Add regression coverage for monotonic speed, level progression, and pickup cadence
- [x] Re-run validation and save the one-way difficulty checkpoint

- [x] Slow the level 1–100 screen-speed curve slightly without changing its one-way progression
- [x] Award 2 persistent points per second survived on every run
- [x] Persist the accumulated point balance locally between games and app launches
- [x] Add a shop with a basic ball plus unlockable 500-point and 1,000-point balls
- [x] Allow purchased balls to be selected for future runs
- [x] Add regression coverage for scoring, persistence, purchase, and selection
- [x] Re-run validation and save the points-and-shop checkpoint

- [x] Keep the first landing page fixed and non-scrolling
- [x] Move the ball shop to a dedicated second page with clear navigation
- [x] Expand the catalogue to 20 balls priced from 100 to 20,000 points, including multiple 500-point balls
- [x] Preserve local ownership, point balance, and selected-ball persistence across the two pages
- [x] Slow the speed ramp after the first 30 seconds while keeping the one-way progression
- [x] Add regression coverage for navigation, catalogue pricing, persistence, and softer speed progression
- [x] Re-run validation and save the two-page shop checkpoint

- [x] Rename all visible branding and app configuration from Ledge Drop to Fast Drop
- [x] Make the player ball smaller and slow the speed ramp further without reversing progression
- [x] Widen the ledge gaps slightly again
- [x] Redesign the 20-ball catalogue with real football, baseball, bowling ball, patterned balls, and a tiny 20,000-point tennis ball
- [x] Add a persistent owned-ball collection screen and allow re-selection of purchased balls
- [x] Add a tap-to-switch control mode between tilt and bottom-screen left/right arrows
- [x] Seed the local testing balance with 100,000 points
- [x] Add regression coverage for branding, ball catalogue, controls, persistence, and balance
- [x] Re-run validation and save the Fast Drop checkpoint

- [ ] Slightly reduce player-ball steering and boost movement speed
- [ ] Slightly increase the screen movement speed while preserving the one-way curve
- [ ] Replace the game-over shop action with clear Return to Menu and Restart actions
- [ ] Redesign catalogue previews so all 20 ball graphics are clearly visible before selection
- [ ] Add regression coverage for movement tuning and game-over navigation labels
- [ ] Re-run validation and save the refined Fast Drop checkpoint

- [ ] Generate a custom Fast Drop speed-ball launcher logo with motion streaks, not a basketball
- [ ] Replace icon, splash, favicon, and Android adaptive icon assets with the speed-ball logo
- [ ] Update app branding configuration with the new logo URL and Fast Drop name

- [ ] Preserve the current game speed and ball speed exactly as they are
- [ ] Keep the clearer Return to Menu and Restart game-over actions
- [ ] Keep the improved readable shop previews for every ball
- [ ] Correctly apply the speed-ball logo without altering gameplay tuning

- [x] Prevent fast horizontal movement from skipping through ledge holes
- [x] Preserve current game speed and ball speed values exactly
- [x] Add regression coverage for swept horizontal hole detection
- [x] Re-run validation and save the collision-fix checkpoint

- [x] Add authenticated user-account entry flow using the existing Manus OAuth integration
- [x] Set the requested display name to Dale Kay after account sign-in
- [x] Add a server-backed leaderboard table keyed to authenticated users and best scores
- [x] Add protected score submission and public leaderboard retrieval routes
- [x] Add leaderboard/profile UI with the current user highlighted as Dale Kay
- [x] Keep gameplay speeds, local shop balance, and offline gameplay behavior unchanged
- [x] Add regression coverage for score validation, ranking, and authenticated ownership
- [x] Run migrations, validate the app, and save the leaderboard checkpoint

- [x] Add a QUIT TO MENU action to the pause overlay next to RESUME
- [x] Preserve points, shop ownership, selected ball, and leaderboard state when quitting a run

- [x] Rebuild the Fast Drop start screen so the logo, instructions, account/shop actions, and PLAY NOW stay visible on tall and short devices
- [x] Add calm background music that increases intensity with the level without becoming abrasive
- [x] Add subtle rolling, landing, pickup, pause, resume, and game-over sound effects
- [x] Handle audio loading, playback, intensity changes, pause, and cleanup safely across Android and web
- [x] Add responsive-layout and audio regression coverage, then save the update checkpoint

- [x] Replace the oversized background and unused sound-pack assets with a lighter Fast Drop audio palette
- [x] Point the game at the new compact background track and remove oversized committed audio files
- [x] Re-run audio, TypeScript, lint, tests, and checkpoint validation

- [ ] Diagnose why the installed Android build has different screen fitting from the preview
- [ ] Diagnose why audio works in preview but not on the other Android phone
- [ ] Add cross-device layout and production audio-bundle regression coverage, then save a fix checkpoint

- [ ] Audit Fast Drop release metadata, Android/iOS identifiers, icons, splash, audio, and store-build requirements
- [ ] Resolve publication-blocking configuration and known device compatibility issues where possible
- [ ] Run release validation and save a final publication-ready checkpoint

- [x] Persist submitted scores globally for all authenticated Fast Drop users
- [x] Keep each score tied to the submitting account and preserve Dale Kay as the registered profile
- [x] Show cross-user rankings and validate score submission, retrieval, and account persistence

- [x] Verify leaderboard, account identity, responsive layout, audio, and release behavior across Android, iOS, web, and varied screen sizes

- [ ] Fix Android/system-font-scaling overflow on the Fast Drop landing screen and other key screens
- [ ] Generate and install a football-on-fire icon in every required app branding slot
- [ ] Complete final app-store validation and save the publication-ready checkpoint

- [ ] Replace the pending football icon concept with a soccer-ball-on-fire launcher icon across all branding slots
