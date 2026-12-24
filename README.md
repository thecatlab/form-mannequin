# Character Studio

Turns a 3D mannequin into 64 by 64 pixel art, for a 2D farming RPG in eight directions. Open `docs/index.html` in a WebGL 2 browser. Everything is in that one file.

The large 3D view and the 64 px sprite made from it sit next to each other. Drag either one to turn it, double-click to go back. The bar below zooms both together, moves them, plays and pauses, and shows or hides the pixel grid. Pinch or Command and scroll zooms at the pointer, Space and dragging moves, and 0 fits the window.

## Testing the picture step by step

The Picture tab builds the sprite in eleven steps. All are off on the first start, which gives the plain picture: the middle point of every pixel, in hard shades. Switch them on one by one from the top. A step that is on shows its own few numbers and a button, **Without**, that shows the picture without it for as long as it is held. **All on** gives the full look, **All off** the plain one.

| | Step | What it does | Numbers |
|---|---|---|---|
| 1 | Cast shadows | Head, arms and clothes throw a shadow on what is behind them | Brightness, Softness |
| 2 | Corner shadows | Darkens folds and places where parts meet | Strength, Reach |
| 3 | Smooth 3D light | Every pixel takes the mean light of its whole area | Gradation |
| 4 | Clean skin shadows | Keeps shadows on skin and brown in their own hue | |
| 5 | Full shapes | Fills a pixel by how much of it the body covers | Filled from |
| 6 | Clean pixels | Removes lone pixels, the largest color in a pixel wins | Smallest patch |
| 7 | Clean lines | Evens out stair steps, along the figure and between colors | Strength |
| 8 | Hair lines | Draws locks, buns, tails and braids | Method (3D hair or Previous), Locks (how many), Clear top |
| 9 | Lines between parts | Arm over body, hair over shirt, shirt over pants | From a depth of, and a switch and strength for each place where parts meet |
| 10 | Outline | A line along the edge, in the color of each part | Position (Inside or Around), Darkness, Colors per part |
| 11 | Small palette | Joins colors that are nearly alike, usually to 16 to 24 | Similarity, Never more than |

**Where parts meet**, folded below step 9, has a row for every border of the character, such as Shirt and neck. Its switch takes away that line only. Auto is the color that Darkness gives; 1, 2 and 3 are shades of the part's own ramp, from light to dark, so they add no colors. Where the part is already as dark as its line, the line takes one shade more. With five shades per color or fewer there are fewer strengths. `borders.js` says which parts make which border.

The outline lies Inside, on the last pixel of the figure, or Around it, on the first pixel outside, which leaves every pixel of the figure as it is. A pixel that a line between parts uses is never changed by the outline.

**Similarity** of Small palette says how much alike two colors must be to become one. 50 % is the standard. Less keeps more colors, up to Never more than, which counts the colors of all directions together; one picture shows fewer. More joins more.

Below the steps are the colors in the picture and the ten settings that always count: shades, sun and view. Every number has a button that takes it back to its start. Presets keep the whole picture and character under a name.

Every color gets its shades by the Munsell method of the color-ramp skill, at 150 % spacing (Contrast). At Purple 100 and five shades they are exactly those of the skill.

## The other tabs and the body

- **Character** has the standing poses, the idle animations, the walk, hair, clothes, skin and eyes. A click on a tile picks it, a second click takes it off. The eye designs are not final.
- **Marks** points at pixels, rectangles or circles, each with a note. A mark belongs to the view it was made in, and Copy all lists them with their pixels, view and settings.
- **Body parts**, on the left, has one size for each part and the other measures behind its arrow. Left and right limbs change together. Male and Female keep their own sizes, and body presets keep them under a name.

Everything is saved in the browser. Settings from before 24 December 2026 are read once for the character, while the picture starts new. Old presets still load. The version from before, with about a hundred settings, is in `../form-mannequin-before-simplify-2026-12-24`.

## Hair and clothes

Hair is made of flat, pointed locks that overlap, over a darker underlayer. It stands about two pixels off the skull, as `VOLUME` in `hair.js` sets for the top, front, sides and back; a style can have its own. Below its widest part every lock follows the head (`cling` in `hair.js`): the cheek at the sides, the skull down to the nape at the back. Beside the face it closes in from above the temple, the locks are thinner there, and their inside reaches the skin (`beside` and `ground`), so nothing shows between hair and cheek. Fringes lie down on the forehead (`flat` and `lay`). Only tails hang free. In an animation or the walk hair has weight (`sway.js`): every lock hangs on a line that is fixed where it lies on the skull; the rest falls to the ground however the head leans, trails behind quick moves, keeps its length and rests on the head, the body and the arms. A loop is worked out once and kept, so a frame always looks the same. The Movement switch picks one of the `SWINGS`: Bouncy, the start, swings past its place before it settles, and Realistic trails a little and settles at once. `sway` in `hairstyles.js` says how loose a style is (`flex`) and how quickly it follows (`rate`); Crop, Undercut and Spiky have none and keep their shape, as with wax. The mannequins start at four heads tall and leave room above for it. They are placed on the head by direction and distance from the crown, so they follow every size of the head. Plaits, buns, tails and ribbons are built the same way. Hair that would leave the top of the picture is pressed down, never into the skull: first what stands above the crown, such as a bun.

Clothes are cut from the skin of the body and pushed out by less than a third of a pixel, so they bend with it and keep its shape. The skin below is drawn in, so it never shows through. Neither hair nor clothes change the shading of the body.

Every foot that carries weight lies flat on the ground, seen from any side (`plant` in `body.js`). Only a foot in the air, or a heel or toe raised on purpose, may tip.

## Source

From `src/`, run `npm ci` and `node build.cjs` with Node 24. It writes `docs/index.html`. After a change to the body, hair, poses or steps, draw the tiles again: `node build.cjs && node bake-hair.cjs && node bake-animations.cjs && node build.cjs`.

The picture, in the order it is made
- `character.js` holds the character: body, pose, skin, eyes, hair, clothes and their colors.
- `render.js` draws it once with depth, direction and shadows, and reads the light at 6 by 6 points for each pixel of the sprite.
- `sprite.js` runs the steps on that reading, on plain lists with one entry per pixel. The colors come in at the very end.
- `settings.js` lists every setting and step. A new number or switch goes there first, and the page makes its control by itself.
- The steps have their work in `fill.js` (5), `tidy.js` (6 and 8), `clean-lines.js` (7), `outline.js` (9 and 10) and `palette.js` (11).
- `munsell-shades.js` makes the shades of a color with the skill's own files in `munsell/` (munsell.js is under MPL 2.0, see the license there). `shade.js` says where the shades lie, and `shares.js` finds the light limits that give each its share.

The body
- `figures.js` holds the measurements of the male and female body, in sprite pixels.
- `sculpt.js` turns them into one closed skin.
- `body.js` puts the skin on joints, so elbows, knees and shoulders bend without gaps. It also holds the walk and the standing pose.
- `testshape.js` holds the cube, ball and cylinder.

Animations
- `poses.js` holds the standing poses and `idles.js` the idle animations. `motion.js` puts one on the mannequin: squash and stretch, chest swell, planted feet, reaching hands.
- `node bake-animations.cjs` draws every frame for the tiles (`idle-thumbs.json`) and checks that it fits the sprite in all eight directions. Run `node build.cjs` before and after it. `--sheets file.json` also saves every direction as a sprite sheet.

Eyes, hair and clothes
- `eyes.js` builds the eyes of the 3D view. `eye-pixels.js` holds a small drawing of each design for the front, the three-quarter view and the side. In the sprite the head decides where the eyes go and what covers them, and the drawing is set on whole pixels.
- `hair.js` makes locks, plaits, braids around the head, buns, tails and ribbons. `hairstyles.js` arranges them into the sixteen styles.
- `seams.js` takes the lines between locks from the 3D hair. It finds every place where one lock comes out from under another once, on the hair at rest, and keeps it fixed to the lock, so the lines stay the same in every frame. While it is on, the head moves in whole sprite pixels, counted from where it is on a character that just stands. With Method on Previous, `tidy.js` looks for the lines in the pixels of every picture instead.
- `clothes.js` cuts the clothes. `tidy.js` cleans hair, clothes and face in the sprite: it draws the lines between locks and removes specks, puts a closed line around buns and tails, and draws the strands of the crown braid pixel by pixel on the band where the model has it.
- `node bake-hair.cjs` draws the tiles (`hair-thumbs.json`). Run `node build.cjs` before and after it.

The page
- `app.js` and `index.html` are the page. `defaults.js` holds its first colors.
- `marks.js`, `presets.js`, `zoom.js` and `stepper.js` are its tools.

## Checks

With Google Chrome installed, `node qa.cjs` in `src/` runs every check, and `node qa.cjs steps` a single part. The parts are start, page, steps, sprite, marks, zoom, body, figure, presets, idles, feet, eyes, hair and clothes. `idles` checks that every step on draws the tiles pixel for pixel, so draw the tiles again after a wanted change to the look.
