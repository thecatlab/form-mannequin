# Form • mannequin study 01

Open [the published viewer](https://thecatlab.github.io/form-mannequin/) or open docs/index.html directly in a WebGL 2 browser. Everything is embedded, including the original reference. Drag to rotate. Select a static pose, change light elevation before adjusting azimuth, or use Shape to edit one joint. In Shape, select a body part and set Part midtone to give it its own five-shade ramp. Use global color returns it to the shared palette. Custom colors use Shade Studio and follow the All gaps slider. Parts hides individual meshes while retaining their children. Scale backs out if longer limbs leave the frame. Reset studio discards changes.

## Source

From src/ run npm ci and node build.cjs with Node 24. The build writes ../docs/index.html. With Google Chrome installed, node qa.cjs full exercises the controls, node stats.cjs measures the frames and node report.cjs writes the comparison PNG. The tests use headless Chrome with software WebGL.

- rig.js defines 16 mesh groups. Each joint has a named empty socket for future attachments. The profiles and rounded hands are simplified. The neutral figure measures about 2.77 heads. These are hand-set angles for static checks, without IK or foot locking. Extreme edits can cause intersections or gaps. The right leg sets root height.
- render.js uses an orthographic normal and depth pass, directional shadow map, screen-space ambient occlusion and five hard light bands. Ambient fill approximates indirect light. Silhouettes and occlusion can change with view. There is no floor plane. A pose need not expose every shade.
- shade.js reuses the local Shade Studio ramp and spacing math, including hue shifts, neutral tint and luminance guards. At 150%, each of four default steps in cube-root relative luminance is multiplied by 1.5 from the midtone outward. The bright side starts with two half steps. Linear RGB interpolation and gamut limits mean some extreme colors merge. With Shade Studio off the viewer uses the five fixed grays.
- app.js and index.html control the 64px preview and larger preview. The source sheet is 184 by 138 with four columns and two rows. Each 46 by 69 cell drops five empty rows at the top and gains nine columns either side. No per-frame recentering. Screen-right and down is southeast. The 21 degree pitch is a visual estimate from one direction. Only southeast has reference data.

## QA

At default settings the projected crown follows rows 14,14,13,13,14,14,13,13. Source heights are 46,46,46,44,43,44,43,45 px. Model heights are 46,46,46,44,44,44,44,45 px. Mean mask intersection over union is about 72.1%. The dressed source includes hair, sleeves, skirt and boots. The main remaining differences are those outlines and the exact hand and foot placements. The measurement is silhouette coverage, not anatomical accuracy. All eight default poses showed five shades. On pose 01 disabling cast shadows changed 61 native samples and disabling ambient occlusion changed 31. Tested all eight directions and all four camera presets.
