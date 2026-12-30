# Xavert v57 · AI release review

## Release decision

No dedicated AI workspace. The two image features remain excluded from search, recommendations, saved-tool discovery and release scripts. Historical URLs carry unavailable notices. No weights, inference runtime, new API, paid service or CSP exception was added. The existing OCR engine remains a document input feature. It is not a general-purpose assistant.

| Feature | What runs | Evidence and limits |
| --- | --- | --- |
| Background Remover | Suspended segmentation prototype | The [original model](https://huggingface.co/schirrmacher/ormbg) and [ONNX conversion](https://huggingface.co/onnx-community/ormbg-ONNX) list Apache 2.0. That does not complete review of conversion provenance, notices, training assets or redistribution of a complete browser bundle. |
| AI Image Upscaler | Suspended super-resolution prototype | [UpscalerJS](https://github.com/thekevinscott/UpscalerJS) lists MIT for the library. Model weights, training provenance, dependencies and redistribution notices need separate review. The previous browser runtime requires dynamic compilation blocked by the production CSP. |
| Task brief builder | Local template interpolation | A goal and optional user-provided constraints produce a structured prompt. Empty goals raise a validation message. No model or remote call. |
| Response reviewer | Local regular expressions and counts | Detects figures, links, dates, certainty markers and possible contact details. URL counts do not validate evidence. English markers can miss other languages. No factual or semantic verification. |
| Image and PDF OCR | Existing Tesseract recognition | Dedicated language recognition with local processing. Additional language data may require a download. Offline readiness depends on the cached language. No new model was bundled. |

## Evidence

The [v56 audit](AUDIT-V56.md) identifies source commits, hashes, runtime versions and tests. These are historical measurements. V57 did not restore or execute the suspended code. One 1024 × 1024 segmentation trial took 32.6 seconds in Chromium. A single 96 × 96 to 192 × 192 CPU enlargement took 10.65 seconds and improved PSNR by 0.42 dB over bilinear on that sample. This does not establish quality across portraits, transparency, fine lettering, textures, noisy or large images. Peak memory, cancellation, recovery after failed downloads, touch devices and sustained mobile performance remain open. No validation on physical phones.

The v57 browser suite uses three inputs for both text tools, including accents, Japanese, a percentage, a date and a URL. It checks inclusion in the generated prompt and six review items. Recorded reviewer results were 0, 0 and 1 URL respectively. These checks cover structured output, not accuracy of human judgments. The OCR regression uses synthetic Italian, English and French at two sizes. Small characters produced recognition errors. External language responses in this test use local fixtures.

Vercel build compatibility was tested through the repository build command. Live deployment, traffic charges and distribution of additional models are unverified. The historical quantized weights and WASM alone would add roughly 57 MiB per cold client. Remote inference or remote model hosting introduces additional privacy and transfer considerations. Consult [Vercel limits](https://vercel.com/docs/limits) before any deployment. Existing local resize and manual annotation remain available. Neither performs learned reconstruction or subject segmentation. Any future model trial needs a provenance record, representative quality benchmarks, device memory measurements, cancellation and offline recovery under the unchanged CSP.
