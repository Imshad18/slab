<p align="center"><img src="assets/icon-256.png" width="96" alt="Slab icon"></p>

<h1 align="center">Slab</h1>
<p align="center"><b>Design a phone, inside and out.</b></p>
<p align="center">Shape the body, the screen, the cameras and the buttons. Build the inside part by part, and it re-fits around whatever you design. Use the working touchscreen, then drop-test it.</p>

<p align="center">
  <a href="https://imshad18.github.io/slab/"><b>Open in your browser</b></a> ·
  <a href="https://github.com/Imshad18/slab/releases/latest"><b>Download for Windows</b></a> ·
  <a href="docs/promo.mp4"><b>Watch the promo video</b></a>
</p>

<p align="center"><a href="docs/promo.mp4"><img src="docs/promo.gif" width="760" alt="Slab promo"></a></p>

---

## What you can do

| | |
|---|---|
| **Shape the outside** | Height, width, thickness, corner radius and edge rounding, all set by slider or by typing exact millimetres. Frame in aluminium, titanium, steel, plastic or ceramic. Back in glossy glass, matte glass, ceramic, aluminium, leather or plastic, in any colour. Antenna lines on or off. |
| **Design the cameras** | A camera bump that's a rounded square, a circle, a full-width bar, a full-width plateau, or none at all (separate rings). Add as many lenses as you want (main, ultra wide, telephoto, periscope, macro, depth), with a size and position for each, plus the flash. |
| **Buttons and ports** | Add, remove, rename and move buttons on either side. Place the USB-C port and set the speaker holes. |
| **Build the inside** | Logic board, chip, storage, modem, battery, cameras, front camera, face sensor, speakers, vibration motor, USB-C, wireless charging coil, vapor chamber, SIM tray and more. **It all re-fits automatically to your body.** Cameras sit under your lenses, the front camera sits under your cutout, and the battery fills whatever space is left. |
| **Nothing is locked** | Pick any part and drag it in 3D with the arrows, resize it, duplicate it, delete it or add new ones (even a cooling fan). Parts you place yourself stay put. Overlaps and parts sticking out are flagged as warnings, never blocked. |
| **A screen that works** | The 3D screen runs SlabOS. Tap to unlock, open apps, swipe up to go home, and press the side power button. It has a camera (each lens gives a different zoom, and you can take photos), photos, a clock, a working calculator, snake, a benchmark, battery and an About page with your phone's specs. The screen follows your design: size, corner radius, cutout (pill, punch hole, notch or under-display), resolution, refresh rate and brightness. |
| **Specs from your design** | Weight from real material densities. Battery capacity from the space you give the battery (Li-ion or silicon-carbon). Screen-on time, pixel density, how much speed the chip holds under heat, drop strength and signal strength (a metal frame without antenna lines kills signal). |
| **Views** | Outside, Inside (back removed), X-ray (see through) and Exploded (every layer pulled apart). |
| **Drop test** | Drop it from 1 metre. Glass type, corners, frame and weight decide whether it survives. If it fails, the crack shows on the actual screen or back. |
| **Real phones to start from** | Approximate versions of the iPhone 18 Pro, Galaxy S26 Ultra, Pixel 11 Pro XL and Galaxy S26, plus Slab One and a compact Pocket Mini. Change anything. |
| **Files** | Export the shell as **STL** for 3D printing, the whole phone as **GLB** for 3D tools, or the design as **JSON** to reopen later. |

## Screenshots

<table>
<tr><td><img src="docs/screenshots/01-hero.png" alt="Slab One"></td><td><img src="docs/screenshots/05-exploded.png" alt="Exploded view"></td></tr>
<tr><td align="center">Slab One, with the working lock screen</td><td align="center">Exploded view: screen, vapor chamber, board, battery, frame, back</td></tr>
<tr><td><img src="docs/screenshots/04-inside.png" alt="Inside"></td><td><img src="docs/screenshots/09-xray-specs.png" alt="X-ray and specs"></td></tr>
<tr><td align="center">Inside: select a part and drag it anywhere</td><td align="center">X-ray with the full spec sheet and fit check</td></tr>
<tr><td><img src="docs/screenshots/02-camera-plateau.png" alt="Camera plateau"></td><td><img src="docs/screenshots/03-camera-bar.png" alt="Camera bar"></td></tr>
<tr><td align="center">Full-width camera plateau</td><td align="center">Camera bar</td></tr>
<tr><td><img src="docs/screenshots/06-home-screen.png" alt="Home screen"></td><td><img src="docs/screenshots/07-benchmark-app.png" alt="Benchmark app"></td></tr>
<tr><td align="center">SlabOS home screen on the 3D display</td><td align="center">Benchmark app: scores come from your chip and cooling</td></tr>
<tr><td><img src="docs/screenshots/08-body-editor.png" alt="Body editor"></td><td align="center"><img src="docs/screenshots/10-mobile.png" width="230" alt="Mobile"></td></tr>
<tr><td align="center">Pop-up editors instead of side panels</td><td align="center">Works on phones too</td></tr>
</table>

## Get it

**Recommended: install it from your browser (Windows, Mac, Android, iPhone).**
Open [imshad18.github.io/slab](https://imshad18.github.io/slab/) in Chrome or Edge and click **Install app**, or the install icon in the address bar. It gets its own window and icon and works offline. Windows Smart App Control doesn't block it, because nothing runs as an .exe. On iPhone, use Share → Add to Home Screen.

**Windows:** `Slab-Setup.exe` or `Slab-Portable.zip` from [Releases](https://github.com/Imshad18/slab/releases/latest), built automatically on every push. It's not code-signed yet, so:
- If you see "Windows protected your PC", click **More info**, then **Run anyway**.
- If Smart App Control is on, it blocks the .exe. Use the browser install instead.

**From source:**
```bash
npm install
npm run build     # bundles src/ into dist/slab.js
npm start         # desktop app, or open index.html in a browser
```

## Controls

| Action | How |
|---|---|
| Turn the phone | Drag. Use two fingers or right-drag to pan, and pinch or scroll to zoom. |
| Use the screen | Tap it. Swipe up from the bottom edge to go home. |
| Sleep or wake | Click the side power button on the 3D phone. |
| Pick a part | Switch to Inside, X-ray or Exploded, then tap a part. |
| Move a part | Drag its arrows. |
| Undo | Ctrl+Z or the Undo button. |

## Notes on accuracy

- The real-phone presets use public outside dimensions. The internal layouts are Slab's own auto-fit, not the makers' real designs.
- Weight, battery, heat, drop and signal come from simplified physical models. They're tuned to land near real phones, but they're estimates.

## Tech

Three.js (WebGL) with physically based materials, a studio environment map, soft shadows and bloom. The frame is a custom swept mesh, so the rounded edges follow your exact outline. SlabOS is drawn to a canvas that becomes the screen texture, and touches are ray-cast from the 3D model into it. Everything is bundled with esbuild, the desktop app is Electron, and the browser version installs as a PWA.

## License

MIT
