---
name: new-year
description: Build or integrate a polished New Year surprise experience into an existing website. Use when the user asks for New Year, a New Year tree, a romantic New Year reveal, snow effects, or to reuse this experience on another site.
---

# New Year Skill

## Mission
Create a complete, polished, responsive New Year experience that can be adapted to an existing website without damaging its current features. Treat it as one connected sequence, not disconnected effects.

## Mandatory workflow
1. **Inspect before editing.** Read the latest relevant HTML, CSS, JavaScript, authentication, routing, and image-loading code. Identify the framework, entry points, existing overlays, roles, asset sources, breakpoints, and dependencies. Never assume filenames, IDs, functions, tables, columns, storage buckets, or URLs. If current source is unavailable, ask for it.
2. **Plan integration.** Map each stage below onto the existing app. Reuse its authentication and content sources. Keep feature code isolated and namespaced. Do not introduce backend/schema changes without explicit agreement.
3. **Explain the change.** State the files to be changed and the practical purpose of each significant modification.
4. **Implement the whole flow.** Keep stages coherent, preserve the normal website, and provide a safe exit.
5. **Verify.** Test from a fresh login/session on desktop and mobile. Check console/network errors, loading and failure states, scroll/focus behavior, and all existing features affected by shared code. Never claim deployment or live testing unless verified.

## Canonical experience sequence

### 1. Login and opening
- Trigger the surprise at the agreed point in the existing login/session lifecycle.
- Never bypass, weaken, or replace authentication.
- Respect the host site's existing roles and permissions.
- Confirm whether it should show once, on every login, or within a date window. Never silently add a localStorage/sessionStorage gate.

### 2. Romantic message and envelope
- Start with a clear, centered romantic message.
- Follow it with an interactive envelope/letter.
- Keep the entire letter readable on mobile and desktop.
- Match the site's language and visual identity. Lola's reference uses English interface headings and Arabic romantic copy.

### 3. First memories — exactly 10 photos
- Show exactly 10 opening photos.
- Do not advance to the tree until all 10 photos have loaded and are ready.
- Preserve original image quality; do not use destructive compression or low-resolution substitutes to conceal loading delays.
- Implement explicit loading, retry, and error states; never leave an endless spinner.
- Preserve the agreed order and avoid unexpected cropping of faces or important content.
- Keep cards consistent and usable on narrow mobile screens.

### 4. New Year tree — exactly 6 different photos
- Show the tree stage after the opening photo stage is complete.
- Use exactly 6 additional photos, all distinct from the first 10.
- Support the agreed selection/placement interaction with clear progress and satisfying animation.
- The tree must look recognizable and complete, not like an empty placeholder.
- Gift boxes/ornaments must be interactive and reveal their associated photo or surprise.
- Prevent duplicate photo assignment when uniqueness is part of the agreed behavior.
- Handle missing selections clearly; never present an incomplete tree as finished.

### 5. Snow effect
- Add smooth, continuous snowfall for the agreed experience/date window.
- Use an efficient animation loop (such as requestAnimationFrame), limit work on mobile, and respect reduced-motion preferences.
- Decorative snow must not block taps, scrolling, or controls; use pointer-events: none on the decorative layer.
- Pause/reduce work when the page is hidden where appropriate.
- Do not add fireworks or effects the user explicitly removed.
- Keep layering behind important content.

### 6. Closing and return to the website
- Provide a clear final action to close the surprise and enter the normal site.
- Lola's agreed button wording is "ندخل موقعنا ❤️".
- Closing must not log the user out, delete content, or corrupt page state.
- If the surprise is meant to remain available during a date window, closing must not permanently suppress it on the next login.

## Lola reference decisions (adapt, do not hard-code globally)
- Opening photo set: 10.
- Tree photo set: 6 different photos.
- Load/prepare the 10 opening photos first; then prepare the 6 tree photos.
- Romantic message and envelope precede the first photo memories.
- Lola's example date window: Jan 1 through Jan 3 inclusive, Egypt local time, ending at the start of Jan 4.
- In that example, the surprise is available again on a fresh login during the active window; closing it does not mark it permanently seen.
- Fireworks were removed and must not be reintroduced without approval.
- The tree and snowfall on the normal website may be separate from the surprise overlay. Do not conflate their visibility or lifecycle.

## Visual and responsive requirements
- Match the target site's own visual identity; do not impose Lola's colors on another site.
- Lola reference palette: #09090d background, #121117 / #19151d panels, #e3a0bb pink, #d8b77a gold.
- Design mobile-first. Check narrow widths, safe areas, scrolling, landscape, and touch targets.
- Never require horizontal panning to reach photos or controls.
- Keep images large and preserve the full image when requested; avoid arbitrary fixed heights that crop content.
- Use readable typography and smooth transitions without unnecessary waiting.

## Engineering and security rules
- Preserve existing site behavior; do not rewrite unrelated modules.
- Namespace feature classes, IDs, storage keys, and functions to avoid collisions.
- Avoid duplicate IDs, listeners, timers, observers, and animation loops.
- Clean up listeners, timers, observers, and animation frames when closing or navigating away.
- Lock background scrolling only while the overlay is active, then restore the previous state.
- Handle slow networks, broken images, refreshes, repeated logins, and partial data.
- Avoid unnecessary downloads while preserving image quality.
- Never expose service-role keys or secrets in frontend code.
- Never weaken authentication, authorization, or database security to fix frontend issues.
- Preserve existing RLS policies unless an explicitly approved and reviewed migration is required.
- Do not invent schema, IDs, asset URLs, roles, or data.
- Support keyboard access, visible focus, meaningful labels, contrast, and reduced motion.
- Prefer integrated fixes over repeated disconnected patches.

## Definition of done
- Correct login/session trigger.
- Message and envelope work.
- All 10 opening photos are ready before the tree stage.
- Tree contains 6 distinct photos and agreed placement interactions work.
- Gifts reveal the correct content.
- Snow is smooth, lightweight, and non-blocking.
- Final action returns to the normal site.
- Mobile and desktop layouts work.
- Existing login, navigation, albums, media, and unrelated features still work.
- No unverified deployment/testing claims.

## Invocation
When the user says "استخدم Skill New Year", "طبّق New Year", or asks to add this surprise to another website:
1. Read this skill.
2. Inspect the target website's latest source.
3. Ask only for essential missing assets/content or access.
4. Briefly explain the integration plan.
5. Implement and verify the complete flow while preserving existing features.
