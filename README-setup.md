# Setup
1. Put your photo at `profile/photo.jpg` (plain background works best).
2. Edit `profile/config.json`: empty links, project links, and anything that is not right.
3. `npm ci && npm run render && npm run check && npm run preview`, then open http://localhost:4173
4. Copy everything into the repo `HxGalaxy-offical/HxGalaxy-offical` and push. This replaces the old README.md.

If the face is off-centre, set `photo.crop` to `{ "x": 0, "y": 0, "size": 800 }` (pixels in the photo).
If background squares are left around your face, raise `photo.backgroundTolerance`; if parts of your face vanish, lower it.
The workflow commits back to the repo, so run `git pull` before your next edit.
