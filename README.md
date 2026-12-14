# Andrea Valente · Computer vision portfolio

Run python3 serve.py and open http://127.0.0.1:8953/ to test locally.

The portrait overlay uses cached outputs from Google's MediaPipe Face Landmarker, @mediapipe/tasks-vision 1.4.0, model float16/1 (https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task). mapping.js includes 478 normalised landmarks and MediaPipe tessellation connectivity (Google, Apache 2.0). The input was processed locally. The depth view uses relative predictions from the Apache 2.0 ONNX conversion of Depth Anything V2 Small (https://huggingface.co/onnx-community/depth-anything-v2-small). SHA-256 of onnx/model.onnx: afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c. The homepage uses quantised relative predictions. The homepage benchmark and the separate lab load the weights locally only when requested. Display scaling is arbitrary. Lighting, thresholding, and sparse sampling can produce artefacts. This cannot recover hidden surfaces or absolute dimensions. The user's photo stays local.

Desk demo: open desk.html, rotate with the mouse or touch, change the stack count and scan angle, then expand the comparison to generate the CSV. Run python3 summarize.py to check results.csv. Thresholds illustrate one scenario. The acceptance rule is evaluated on the constructed scene. The calculations do not represent client or real-sensor performance.
 
Bundle the scene source in this directory with
```
npm install --no-save three@0.187.0 esbuild@0.28.2
npx esbuild scene.js --bundle --minify --outfile=desk.js
```

To reproduce the depth field, run from this folder with Node, onnxruntime-node 1.21.0 and playwright-core, CHROMIUM_PATH pointing to your Chromium executable, and the ONNX checkpoint in engine/small.onnx. Run node infer.cjs. No photograph is sent to a service.

The homepage includes the portrait, a simulated tracking sequence, a neural inspection example and an optional CPU benchmark. The comparison lives in inspection.html. The thesis and desk simulation are linked through shape.html. mini.js uses the same detector as the full comparison and shows a cropped example from linear1.jpg. The portrait uses a separate pretrained model. Public thesis abstract at https://amslaurea.unibo.it/id/eprint/31791/

Technology marks in assets/stack.svg are from Simple Icons 16.41.0 and 11.15.0 (Azure), CC0, https://simpleicons.org/. The rows describe skills independently of the demonstration implementations.

## Portrait test

lab.html runs the bundled Depth Anything V2 Small ONNX model (Apache 2.0) in a dedicated worker with ONNX Runtime Web 1.23.2 (MIT). Model and runtime license texts are in engine/. Original upstream runtime at https://github.com/microsoft/onnxruntime/tree/v1.23.2. The model weights are unmodified. No network connection outside localhost is needed. The GPU path is optional and may involve CPU operators or software rendering.

The homepage runs the first four passes at 210 × 280 with WASM and reports the median warm pass and its stages. The lab worker makes five predictions. A cold pass is followed by three warm passes and a horizontally flipped input. The identical-input control compares the final two warm outputs after fitting the same scale and offset as the mirror comparison. The map includes the background. Resolution choices maintain 3:4 input aspect ratio. Timing includes pixel preparation through CPU-readable, normalised depth. Preparation repeats for each pass. The reported first pass excludes session creation. The exported JSON includes all samples in ms, fitted parameters, model digest, browser and selected provider. Single-photo results cannot establish physical accuracy or generalisation. Three samples serve as a quick diagnostic only.

The renderer unprojects pixels through a virtual pinhole camera with arbitrary Z = 1/(0.64 + 0.62 * relative depth), 0–1 min-max normalisation. Colour points use a depth buffer and suppress values below 0.24. Surface normals use neighbouring unprojected points. The mesh on the homepage is a separate landmark estimate.

## Independent inspection example

The browser fits two classifiers with models.js on the same 1,200 synthetic profiles. The logistic classifier uses two engineered features. The neural network takes a mean-centred 15-column profile, eight ReLU units and one sigmoid (137 trainable parameters). Adam uses step sizes 0.035 and 0.008 respectively. Seed 903, 24 epochs, batch size 40. Adding hard negatives replaces 300 flat profiles with sheet edges. Both fits start from scratch. Profile generation approximates intensities and does not simulate full camera physics.

The three cropped samples are live. The table uses steel-summary.json, embedded in steel.js to allow use from disk. steel-results.csv records the per-image counts for all 19 thresholds and four conditions. Scores are uncalibrated. One local maximum within five columns and above threshold yields a mark in a ten-row strip. Box hits require at least one mark centre inside a class-5 box. Outside marks count individual samples, not connected defects or rejected sheets. Some images also contain other defect classes. Only the linear series was scored. No clean negative set, multiple training seeds or prospective validation. Do not infer production accuracy or architecture superiority.

To reproduce the sweep from the cited archive, run python3 reproduce.py /path/to/CR7-DET.zip and open the printed loopback address in Chromium. The script reads only the archive's labelled linear series and serves the evaluation scripts from this folder. The browser recomputes all four runs locally and reports whether the summary matches. JPEG decoding may vary across browser implementations. The 3 examples are excluded. The initial comparison inspected 59 of the remaining 597 images before the full sweep. No parameters changed between these evaluations.

Photographs and bounding boxes from Shengquan Jiang and Xiaoyu Wang (2024), CR7-DET v1, https://doi.org/10.5281/zenodo.14264153 under Creative Commons Attribution 4.0, https://creativecommons.org/licenses/by/4.0/ . Original linear1.jpg, linear2.jpg and linear200.jpg embedded without re-encoding. Crops, predicted marks and annotation overlays rendered by the browser. Source archive MD5 411d3cf20b9949cdc369b4f7124ea6d3.
