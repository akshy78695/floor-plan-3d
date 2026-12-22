# Pictures for the "Design your home" page

All option pictures on dwellwalk.com/design/ are our own Blender renders (no stock photos).

1. `pip install bpy pillow` (Blender 5.3 as a Python module, free).
2. Render: `RES=900 SPP=48 OUT=out ./batch.sh style_warm floor_wood ...` (names are the functions in `scenes.py`; no names = all). About 20 s each on a 4-core CPU.
3. Crop to square webp: `python prep.py out ../design/img`
4. A new option = a new `@scene` function in `scenes.py` plus an entry in `STEPS` in `design/design.js` with the same id.
