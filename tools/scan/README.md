How models/easel.glb and models/stool.glb were made from the two videos.

1. `1-sfm.py` picks the sharpest frames and works out where the camera was (pycolmap, about 5 minutes for 100 frames).
2. `2-prep.py` removes lens distortion and turns the scene so the floor is z = 0.
3. `stool_fit.py`, `stool_model.py`, `easel_fit.py`, `easel_parts.py`, `legfit.py`, `rodfit.py` measure the beams, legs and seat in several frames at once.
4. `skin.py <easel|stool> x` lays the video frames on the faces, `glb.py <easel|stool> <out.glb>` packs them into a model.

Scale: one floor tile is 1.95 scene units and is taken to be 30.3 cm, so the stool is 50 cm high and the easel 136 cm.
All paths point at /tmp/r, the scratch folder that was used; the videos and frames are not kept here because a person is in the background.
