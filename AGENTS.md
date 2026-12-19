# Workspace Guidelines for AI Agents

## ⚠️ Strict Token Optimization Rules
1. **DO NOT read, grep, or search in `另一个世界/index.html`**:
   - `index.html` is a 1MB minified single-file bundle containing base64 fonts. Opening or grepping it consumes 250,000+ tokens.
   - All source code is purely procedural Three.js located under `另一个世界/src/`.
2. **DO NOT recursively scan `node_modules/`**:
   - All dependencies are managed via `package.json`.
3. **No External 3D Models or Textures**:
   - The scene does NOT use `.gltf`, `.glb`, `.obj`, `.png`, or `.jpg` textures. Everything is procedurally generated with Three.js math and canvas shaders.

## Build and Verification Commands
- Bundle & Build: `npm run build` (runs `另一个世界/build.mjs`)
- Verify Procedural Geometry: `npm run verify` (runs `另一个世界/verify-scene.mjs`)
- Local Dev Server: `npm start` (serves at `http://127.0.0.1:8096/另一个世界/`)

## Module Index (`另一个世界/src/`)
- `main.js`: Scene entry, render loop, Three.js postprocessing (bloom, output pass), camera controls.
- `layout.js`: Global procedural coordinate plans, island dimensions, exclusion zones.
- `garden.js`: Garden bed placement, flower patches, bridges, trees.
- `details.js`: Micro-details, pebbles, moss patches, ground curios.
- `lighting.js`: Scene lighting, ambient darkness, lantern lights, fade timings.
- `moon.js`: Directional moonlight, procedural visual moon mesh and shader.
- `residences.js` & `facade.js` & `entrances.js` & `facade-ornament.js`: 3D procedural Pink Palace, Theatre Cottage, and Circus Attic models.
- `mushrooms.js`: Procedural sculpted mushrooms across 3 life stages.
- `porch-curios.js`: House entrance still-life (watchful cat, sewing relics, mouse circus car, theatre masks).
- `water.js` & `fountain.js`: Pond shader, water ripples, pumpkin fountains with physics simulation.
- `spores.js` & `spore-motion.js`: Procedural floating spores and botanical particles.
- `ghosts.js`: Midnight wandering ghost instances.
- `understory.js`, `path-botany.js`, `walkways.js`, `margin-flowers.js`, `ironwork.js`: Botany, pathways, iron fences and gates.
- `language.js`: Bilingual EN/ZH localization dictionary.
- `page.html` & `style.css`: HTML shell and curiosity cabinet UI styles.
