# XAVERT v56 · Local verification, 30 December 2026

Baseline aa3d887. The two image features remain suspended. Their direct noindex URLs offer existing local tools. Home, categories, related suggestions and the saved-tool catalog omit them. No model, sample photo, image output or new runtime ships. No deployment or paid API was used.

## Recovery and evidence

Commit 1f36460 contains both complete pages and assets/js/{background-remover,image-upscaler}.js before 6c0be47. The original blob IDs remain in scripts/excluded.json. The remover loaded Transformers.js 3.7.6, ONNX resources from jsDelivr and weights from Hugging Face. The enlarger used TensorFlow.js 4.22, UpscalerJS 1.0 and ESRGAN Slim or Medium at 2×, 3× or 4× with remote weights. Running inference locally still exposed request metadata and required network access. The production CSP permits the specific OCR data host and blocks these model downloads.

### Background removal

The [ONNX conversion](https://huggingface.co/onnx-community/ormbg-ONNX) links to [schirrmacher/ormbg](https://huggingface.co/schirrmacher/ormbg). Both declare Apache-2.0. The author describes synthetic training data and limitations on real photos. The historical Transformers.js distribution declares Apache-2.0. ONNX Runtime Web 1.31.1 declares MIT. Redistribution under [Apache 2.0 section 4](https://www.apache.org/licenses/LICENSE-2.0) requires the license, applicable notices and identification of changes. Retain MIT notices and audit bundled third-party files before shipping. No complete redistribution bundle was prepared.

The q8 file is about 42.2 MiB. SHA-256 FFBCAE62A7B675D616E64CB392EE028786C4CF74F83596590FBA13733EF00171. With local single-thread WASM, RGB 1024 × 1024 divided by 255, the Node run took 18.0 s for inference. Chromium, using the repository CSP on loopback, produced a transparent PNG in 32.6 s including initialization and processing on a busy machine. Of 1,048,576 alpha values, 653,582 were below 0.1 and 329,769 above 0.9. The mask isolated the dog with visible fur detail. One image cannot establish portrait, hair, glass, product or mobile quality. The probe stretches to model size. Production needs native aspect restoration, memory and cancellation tests and wider validation before activation.

[U²-NetP](https://github.com/xuebinqin/U-2-Net) has a 4.7 MB checkpoint. The repository declares Apache-2.0. The externally hosted checkpoint, conversion provenance, output quality and browser performance remain unverified. A color key would only cover uniform backgrounds.

### AI enlargement

The [Slim package](https://www.npmjs.com/package/@upscalerjs/esrgan-slim/v/1.0.0) and README declare MIT, Kevin Scott. UpscalerJS is MIT and TensorFlow.js Apache-2.0. Keep copyright and license texts. The x2 metadata identifies RDN trained on DIV2K. The [dataset owner](https://data.vision.ee.ethz.ch/cvl/DIV2K/) limits the dataset to academic research. This alone does not establish a restriction on trained weights. Commercial redistribution of these exact weights needs clarification. Medium and larger scales were excluded from release consideration after the shared runtime failed.

Slim x2 has an 888,300-byte shard, SHA-256 5CB464AE4D390CE0A771AFD5FEAF60FBFCDB18AB48A56DB98CDF6B88202369DE. TensorFlow.js 4.11.0 matches the package peer range. On Node CPU, a real RGB 96 × 96 input yielded 192 × 192 in 10.65 s. Against the photo resized directly to 192 × 192 using Sharp, PSNR was 29.55 dB versus 29.13 dB for half-pixel bilinear. This small sample does not predict general quality. Both the 4.11 browser bundle and the original 4.22 blob 6e834f9d03a9c085d60b58b58df8e85544ce3173 hit EvalError from dynamic Function construction under the production CSP. No unsafe-eval exception was added. Existing non-AI resizing remains available.

## Repeating the optional browser probe

Use an isolated .release/ai56 directory with Playwright available to Node. Install onnxruntime-web@1.31.1, @upscalerjs/esrgan-slim@1.0.0 and @tensorflow/tfjs@4.11.0 there. Save the [PyTorch sample](https://github.com/pytorch/hub/blob/master/images/dog.jpg) as .release/ai56/photo.jpg and [model_quantized.onnx](https://huggingface.co/onnx-community/ormbg-ONNX/tree/main/onnx) as .release/orm56.onnx. The photo hash was F3F87BB8AB3C26C7ECFD3AC60421D7F32B0503D1D6C5BAF8BAC42ED93D86351A. These external inputs stay outside the release. Run node tests/image-models.cjs mask and node tests/image-models.cjs sr separately. The second probe is expected to fail until the runtime is replaced. The probe blocks external browser requests.

## Static release

The [Vercel limits table](https://vercel.com/docs/limits) lists 100 MB for Hobby static uploads. The isolated production build has 483 files and 21,208,816 bytes. Adding q8 and the 14,848,852-byte WASM alone would bring it to about 80 MB. Size alone does not rule it out. At scale, cold downloads consume transfer allowance. Free operation at arbitrary traffic is unverified. No live Vercel checks were made.

The SHA-256 inventory covers 484 files including vercel.json. DEPENDENCIES.json covers shipped code and dependencies. The PWA upgrade from v55 retained 50 cached resources and four settings. Portable uses independent cache revision 7.
## Regression evidence

89 Node tests passed with no skips. Local audit covered 96 pages, 98 actions and 2,725 links. Chromium axe checked 96 pages. Chromium, Firefox and WebKit passed the desktop, OCR and tax suites. Mobile coverage used Chromium and WebKit emulation. The layout sweep covered 320, 390, 640, 768, 1280 and 1366 px, including RTL. Header checks covered all 96 pages at 320 and 1366 px. Search, landing pages, contact, international layouts, storage, navigation, PDF editing, export, resources, offline preparation, saved tools, portable, security and merge benchmarks passed.

The first limited-browser run used a stale v47 output. Rebuilding in .release/build56 and passing its QA directory explicitly resolved the mismatch. The tax suite passed on retry after a load timeout. The header test now asserts the absence of a favorite button on both notices and retains the 44 px check on active tools. A second isolated Chromium mask run took 23.45 s with the same foreground and background counts. The optional super-resolution probe reproduced the CSP failure.

See [43 screenshots and their SHA-256 hashes](screenshots/v56/SHA256SUMS). The home directory and two categories have light and dark captures on desktop and mobile. Additional workflow captures cover three viewport widths. All tests ran locally. Browser emulation does not establish real mobile memory limits.
