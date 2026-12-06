# CRANK Customs: first private-world pass

The private world now has a drive-in customization bay east of the centre road, at x=38, z=15. A paved driveway connects it to the centre road at z=30. Stop inside the bay and select **Enter CRANK Customs**. The car stays parked while editing. Save & Drive reassembles it and returns the driving camera and controls.

The shop previews front lips/splitters, rear valances/diffusers, sculpted side skirts, Mk1 rear aero, paint, rim designs and wheel finishes. The Mk1 retains its existing actual factory-bumper replacement slots and bonnet choices. Other prepared cars receive fitted front, rear and side aero extensions, not a second complete bumper covering the original. Rear spoiler replacements require dedicated model mounts and remain Mk1-only in this pass. Motorcycle and private i8 customization are not included. The Mk1, Porsche 930, BMW E36, Civic EK9 and RunX have direct geometry checks; other prepared cars use the shared fit and still need visual review. Bespoke replacement bumpers for every car remain future modelling work.

Exploded view moves existing wheel assemblies, a separate bonnet, installed aero, and disconnected authored bumper islands. Connected shells are never cut into invented doors. Tap an exploded part to select its editor field. Reassembly restores the original object positions and geometry pointers. Only compact geometry for separated islands is copied, and component plans are cached for subsequent views. Exploded geometry is temporary and is not saved or sent to other players.

Artwork continues to be decoded, processed, projected and rendered on the player's device. New uploads retain up to 1024 pixels (previously 512), and panel textures use a 1024/2048 long edge depending on reported device memory, capped at 2048. Compression remains bounded; existing compact designs still load. Default uploads preserve the image, with automatic cutout and stylization off, full opacity and no default blur. Explicit cutout/erase/restore tools remain. Projection handles double-sided body assets with inverted normals, including the RunX left side. Paint masks still protect windows, tyres, lamps and trim. Older downsampled artwork needs its original image re-uploaded to gain source detail.

Liveries are validated and stored by vehicle. Online garage writes retain revision/conflict handling and matching vehicle slots. Saved world builds and liveries also load through the existing garage/race paths. A parked player can send a validated build update from inside the shop; the other player's car reloads its wheels, aero, colour and artwork. Network snapshots carry compact livery IDs, not image data. Registry pins retain artwork while players are in the room and are released when they leave.

## Validation

- `npm run test:customs`: actual authored meshes for five cars, reversible exploded transforms/geometries, real projection coverage, image decoder/compositor/editor checks, and two independent multiplayer clients.
- `CRANK_BROWSER_TOOLS=/path/to/browser-tools/package.json npm run test:customs:browser`: phone-size Porsche shop interaction, separated parts, real 1400-pixel upload retained at 1024, visible projected texture, cloud save/reload, and a second browser player seeing the customized Porsche.
- Existing livery, cloud garage, modular replacement, friend UI, scenery, camera and private-route tests.

This changes no driving physics or world render resolution. The shop contains static geometry and uses the existing world lighting. Artwork work and exploded preparation run when the car is parked. These checks do not establish physical-phone FPS or confirm bespoke fit on the complete catalogue.
