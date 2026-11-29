# YupBro 4.0

A standalone Vite and Three.js preview using the supplied 20,000-triangle mesh. The GLB embeds a 2048 × 2048 base-color texture baked from the original photograph. The bake aligns face and outfit details to the front of the mesh and uses sampled material tones for surfaces hidden from the camera. The texture stays on the mesh during all five motion cues.

## Run locally

Use Node.js 22.12+ or 24.

```sh
npm ci
npm run dev
```

Use `npm run build` to generate the static site in `dist/`.

## Vercel preview

Use a separate Vercel Hobby project with no Git integration or custom domain. From this folder, run `npx vercel deploy` using your authorized Hobby account. Select a new standalone project when prompted. Keep the deployment target as Preview. The included Vercel configuration builds the static site with Vite.

## Model movement

The asset has no skeleton, weights, animation clips, or facial morph targets. The five cues use procedural mesh deformation and scene transforms. Sing adds a short synthesized vowel melody on a user gesture. Articulated limbs require a skin and skeleton. Mouth shapes for lip-sync require a facial rig or morph targets.

The preview caps render resolution and updates at about 30 fps on coarse-pointer devices. It supports reduced motion, pointer orbit and wheel zoom, touch drag and pinch, and camera buttons.
