# Apartment viewer

## GLB assets and placements

- Store all GLB files and their associated JavaScript files directly in `assets/objects/`. Keep floor plan PDFs in `assets/floor plan/`.
- Give every existing and newly added GLB file a stable random UUID v4. Keep the filename-to-UUID mapping in `assets/objects/assets.js`. Running `python3 serve.py` and loading the viewer registers new GLBs in `assets/objects/`. Commit catalog updates with the assets.
- Generate UUIDs locally using operating system randomness or browser Web Crypto. No JavaScript UUID dependency is needed. Generate an asset ID only when registering a new asset. Preserve it across reloads, edits and file renames.
- Give each placed object a separate UUID v4, including multiple placements of the same GLB. Key `layout.json` by placement UUID and reference the asset UUID in each entry. Preserve position, rotation, and the supporting wall and mounting height for wall objects.
- Keep the viewer geometry and the GLB in sync. Register any new furniture type with its dimensions, geometry and floor or wall placement rules.

## Cut, copy and paste

- A single left click on an existing placed object opens its tooltip with Cut, Copy and the existing rotation control. Keyboard shortcuts are optional.
- Cut moves the placement and retains its UUID. Keep the original recoverable until a valid paste is confirmed. Cancel or Escape restores a pending cut.
- Copy keeps the original and supports repeated pastes. Each confirmed copy gets a fresh placement UUID and shares the asset UUID. Copies move and rotate independently.
- Handle single left clicks on each visible solid wall face and floor in the floor-plan viewer. Exclude windows and glazing and prevent clicks through them. Keep panning, rotation, dragging and double-click room view distinct from paste.
- With a compatible object on the clipboard, show a tooltip at the clicked surface asking exactly “paste on this wall?” or “paste on this floor?” with Paste and Cancel buttons. Require confirmation. Explain incompatible targets or insufficient space and keep the clipboard available.
- Place objects near the click within usable bounds. Mount wall items facing the room and allow movement along the chosen wall with Shift-drag or Shift-click. Keep floor items movable on the floor. Preserve collision checks, selection and reflections for copies.
- Persist confirmed changes to the server layout or offline browser storage. Preserve the UUIDs and placement of unrelated objects.

## Verification

Run the built-in `?check` view in the offline renderer and Three.js. Test persistence with a temporary layout by copying floor and wall items, reloading, moving them with Cut and Paste, and reloading again. Check window exclusion, cancellation, wall movement, original poses and UUID stability.
