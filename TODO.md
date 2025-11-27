# Black Hole Simulation - Project Plan & TODOs

## 🎯 Project Goal
Create an interactive, realistic 3D black hole simulation using Three.js that adheres to current astrophysical knowledge and is scalable for future enhancements.

## 📚 Technical Stack
- **Three.js** - 3D rendering engine (loaded from CDN)
- **GLSL Shaders** - Custom shaders for gravitational lensing and visual effects
- **Vanilla JavaScript** - No framework overhead, keep it simple
- **lil-gui** - For interactive parameter controls (loaded from CDN)

## 🌌 Black Hole Physics Elements

### Core Components
1. **Singularity** - The central point (not visible, but everything revolves around it)
2. **Event Horizon** - Schwarzschild radius, the boundary from which nothing escapes
3. **Photon Sphere** - At 1.5x Schwarzschild radius, where photons orbit
4. **Accretion Disk** - Superheated matter spiraling inward with:
   - Doppler beaming (approaching side brighter)
   - Gravitational redshift
   - Inner edge at ISCO (Innermost Stable Circular Orbit)
5. **Gravitational Lensing** - Light bending creating the "Einstein ring" effect
6. **Background Star Field** - To demonstrate spacetime warping
7. **Spaceship Infall Simulation** - What happens when an object falls in:
   - Gravitational time dilation (appears to slow down)
   - Gravitational redshift (color shifts to red/infrared)
   - Spaghettification (tidal stretching)
   - Freeze-frame effect at horizon (never crosses from observer POV)

### Optional Future Enhancements
- Relativistic jets
- Hawking radiation visualization
- Multiple black holes / binary system
- Particle accretion animation
- Sound design

## 📋 Implementation TODOs

### Phase 1: Foundation ✅
- [x] Create project structure (HTML, CSS, JS files)
- [x] Set up Three.js scene, camera, renderer
- [x] Implement orbit controls for interactivity
- [x] Add basic lighting setup

### Phase 2: Black Hole Core ✅
- [x] Create event horizon sphere (dark sphere)
- [x] Implement photon sphere visual indicator
- [x] Add background star field (particle system)

### Phase 3: Accretion Disk ✅
- [x] Create disk geometry (custom ring mesh)
- [x] Write custom shader for:
  - [x] Temperature gradient (inner = hotter/bluer, outer = cooler/redder)
  - [x] Doppler beaming effect
  - [x] Animated rotation/flow with Keplerian velocities
- [x] Position at correct orbital plane

### Phase 4: Gravitational Lensing ✅
- [x] Implement post-processing shader for light bending
- [x] Create Einstein ring effect
- [x] Chromatic aberration near event horizon

### Phase 5: Interactivity & Polish ✅
- [x] Add GUI controls for parameters:
  - [x] Black hole size (Schwarzschild radius)
  - [x] Accretion disk brightness
  - [x] Rotation speed
  - [x] Toggle elements visibility
- [x] Add information overlay/tooltips
- [x] Presets (Realistic, Dramatic, Subtle, Interstellar)
- [x] Responsive design

### Phase 6: Scalability Prep ✅
- [x] Modular code architecture (separate classes per element)
- [x] Configuration-driven parameters
- [x] Easy to add new celestial objects

### Phase 7: Spaceship Simulation ✅
- [x] Create 3D spaceship model with custom shaders
- [x] Implement orbital mechanics and spiral infall trajectory
- [x] Add gravitational time dilation (ship slows near horizon)
- [x] Implement gravitational redshift (color shifts to red)
- [x] Add spaghettification (tidal stretching)
- [x] Create freeze-frame fading at event horizon
- [x] Add trail visualization showing path
- [x] Real-time telemetry display (distance, time dilation, redshift)
- [x] GUI controls for spaceship parameters

## 🏗️ File Structure
```
black-hole-experiment/
├── index.html          # Main HTML entry point
├── TODO.md             # This file
├── css/
│   └── styles.css      # Styling
├── js/
│   ├── main.js         # Entry point, scene setup, animation loop
│   ├── BlackHole.js    # Black hole class (event horizon, photon sphere)
│   ├── AccretionDisk.js # Accretion disk with custom GLSL shaders
│   ├── StarField.js    # Background stars particle system
│   ├── Lensing.js      # Gravitational lensing post-processing
│   ├── Spaceship.js    # Spaceship with relativistic effects
│   └── Controls.js     # GUI and interaction controls
└── assets/             # Textures (if needed later)
```

## 🎮 Controls
- **Left Click + Drag**: Rotate camera
- **Scroll**: Zoom in/out
- **Right Click + Drag**: Pan
- **Space**: Pause/Resume
- **R**: Reset camera
- **L**: Launch spaceship (quick key)

## 🚀 Spaceship Physics Explained

### What You'll See (Outside Observer POV)

1. **Time Dilation**: As the ship approaches the event horizon, it appears to move slower and slower. At 2× the Schwarzschild radius, time is dilated by ~1.4×. At 1.1×, it's dilated by ~3×. At the horizon itself, time dilation approaches infinity - the ship appears to freeze!

2. **Redshift**: Light from the ship loses energy climbing out of the gravity well. The ship's color shifts from its original blue-cyan to orange, then red, then eventually fades to infrared (invisible). This is measured as "z" in the telemetry.

3. **Spaghettification**: Tidal forces (difference in gravity between near and far side of the ship) stretch objects radially. The closer to the singularity, the more extreme the stretching. You'll see the ship elongate toward the black hole.

4. **The Freeze Frame**: From our perspective, the ship NEVER crosses the event horizon. It asymptotically approaches, getting dimmer and redder, eventually fading from view - but never actually crossing. (The ship's crew, of course, experiences crossing the horizon and... well, meeting the singularity.)

## 📝 Current Status
**Status:** ✅ Complete - Spaceship Feature Added
**Next Action:** Test and iterate based on feedback

---
*Last Updated: Spaceship Simulation Complete*
