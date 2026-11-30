# Alpha 0.36 — Golf Mk1 Airbrush Studio

Customize → Airbrush Studio adds JPG, PNG and WebP uploads, automatic edge-connected background removal, airbrush smoothing and manual erase/restore. All image processing happens locally; no paid APIs, external model downloads or new hosting services. Difficult photographic backgrounds need manual cleanup; this is a deterministic cutout, not a semantic subject segmentation model.

Nine placements: both doors, both full sides, bonnet, roof, both bumpers and rear hatch. DecalGeometry clips the real Golf body triangles; a CPU depth mask from the actual visible model protects glass, lamps, tyres and trim. Side door shut-line guards preserve seams in the continuous exported shell. Decals remain children of their original body meshes, including the opening bonnet. Original models and every existing modular garage option are retained. Roof accessories occlude the artwork. Starting support is the prepared Golf Mk1; arbitrary uploaded GLBs and other vehicles are disabled until their material and panel masks are authored.

Drag on the placement pad, pinch to scale, twist to rotate, or use explicit controls for horizontal/vertical position, size, rotation, mirroring, opacity, edge softness, gloss/satin/matte and paint/multiply blending. Place on Car enables direct raycast placement; turn it off for finger camera orbit. 360° Preview rotates the garage camera. Layers can be selected, duplicated and deleted with 20-step undo/redo. The flat preview is a placement aid; the 3D car shows the final clipping.

## Saving and sharing

IndexedDB autosaves the design by vehicle on this device. Save requests persistent browser storage where supported. This is **device persistence**, not an account/cloud sync: clearing site data, uninstalling the browser or OS eviction can remove it. Export Backup creates a JSON copy; Import Backup restores it on another device. Originals are kept only during the editing session; saved designs contain compressed processed images, without original photo metadata. Restore reverses brushing against that session's baseline; re-upload the original to change automatic cutout after reopening.

Friend races upload a validated content-addressed design to the existing Railway process, then send only its SHA-256 ID through WebSockets. Opponents fetch the compact design once while preparing cars. Active room designs are pinned for reconnection; unused designs expire and the server registry is bounded to 128 entries/32 MiB. Race creation re-shares device designs. This temporary registry is not permanent storage and resets on server deployment. No image payloads enter the 20 Hz racing snapshots. Solo and friend cars retain projected meshes when cloned. Current physics, engine samples and audio controllers are untouched.

## Mobile bounds

Uploads: 10 MB, 36 megapixels, maximum side 16,000 px. Decode downsizes to 512 px. Processed images are compressed WebP (PNG fallback), retried at 384/256 px if needed. Maximum 4 source images, 12 layers, 768 KiB design JSON. At most 12 contiguous finish/panel atlas runs; atlas longest side 512 px, dimensions follow the physical panel's aspect ratio. Cached projection geometry, masks, materials and mipmapped textures update only when edited. Projection/raycast/processing runs in the garage, never on every racing frame. Pixel processing runs in a module worker with a local fallback. Textures and geometry are released on replacement.

## Validation

`npm test` includes existing physics, audio baseline, garage and real two-client multiplayer suites plus:

- `tests/livery.mjs`: local cutout, enclosed detail/transparency preservation, malformed images/schema, real IndexedDB transactions/reopen, touch drag/pinch/twist, bounded/pinned registry, real HTTP upload/fetch and independent Colyseus clients receiving identical design IDs/content.
- `tests/livery_projection.mjs`: actual shipped Golf geometry on all nine panels, glass/wheel holes, curved normals, source transforms, race clones and opening bonnet.
- `tests/livery_studio.mjs`: real JPEG/PNG/WebP decode/compress through the studio, layer controls, duplicate/delete/undo/redo, saved reopen, real canvas atlas pixels, dimensions, draw reuse, race clone and disposal.

Browser visual and phone GPU performance checks remain distinct from these CPU/DOM integration tests. The test browser cannot render WebGL, so flat editing can be exercised there; on-device curved preview and frame rate need a WebGL-capable phone/browser.
