# InnovFix AI Video Factory

A local YAPPR batch editor for Telugu, Tamil, Kannada, Malayalam and Hindi. Start with a portrait video with speech and a list of timed phrases. The editor trims selected footage, burns in Roman-letter captions, adds the “AI Generated” watermark and produces three MP4s per clip.

**Status — paused prototype.** This repository contains the working export stage and examples from the creative workflow. It does not run a scheduler, spend generation credits, call a model or upload files. The daily target of 100 unique videos has not been verified. See [the workflow](WORKFLOW.md) for the handoffs and remaining work.

## Review without private files

Use Node.js 20 or newer. The JavaScript uses only built-in modules. Run these commands in this directory.

```sh
node edit.js check example.json
node test.js
```

The first command checks the five sample jobs, including caption text, sequence numbers and timings. The second tests timing remapping and duplicate detection. Neither command needs media, tokens or internet access.

To exercise the renderer, install FFmpeg and FFprobe on your PATH. Use a build with libx264, AAC, libass subtitles, drawtext, gblur, loudnorm and sidechaincompress. Alternatively set FFMPEG and FFPROBE to absolute executable paths. Set WATERMARK_FONT to a local TrueType font if Arial Bold on macOS or DejaVu Sans Bold on Linux is unavailable. Subtitle appearance depends on the installed fonts.

```sh
node test.js --render
```

This test makes temporary gray clips and silent audio, checks 15 exports across all five templates, tests overwrite protection, then removes its own test files. It does not assess real speech, visual appeal or music levels.

## Edit a batch

1. Copy `example.json` to `batch.json`. Set the production date, remove unwanted rows and replace the sample timings with those for your footage.
2. Put the source videos in `inputs/` alongside the batch file. Each job needs a local 9:16 MP4 with a spoken audio stream. Reference files relative to the batch file. Use a fresh output destination.
3. Validate, then render.

```sh
node edit.js check batch.json
node edit.js render batch.json output
```

| Field | Meaning |
| --- | --- |
| date | Calendar date in YYYY-MM-DD form. Used for the folder and filenames. |
| code, sequence | TE, TA, KN, ML or HI and a positive integer. Together they must be unique per batch. |
| source | Path to the local portrait video. |
| moments | Each entry gives start seconds, end seconds and Romanized text on the source timeline. Telugu accepts an optional fourth value, the zero-based index of the emphasized word. |
| keep_frames | Optional ordered pairs of start and exclusive end frame at constant 24 fps. Omit for an already trimmed clip. The editor adjusts subtitle times after cuts. |
| cta | Short closing invitation for TA, KN, ML and HI. The Telugu template uses the spoken caption directly. |
| music | Optional path to an approved local audio file. The editor lowers the track under speech. With no track it keeps the source audio alone. No soundtrack is included. |

The sample Telugu timings refer to a previously trimmed clip. The other four samples use source frame ranges. These are examples of one translated concept, not five independent ad ideas.

## Verify delivery

For each date the editor writes language folders containing `9x16` (1080×1920), `1x1` (1080×1080) and `16x9` (1920×1080). The last two keep the full portrait centered against a blurred background. An example path is `output/2026-12-11/Tamil/1x1/YP-11-12-TA-S1_1x1.mp4`. The suffix `_music` is added when a separate track is provided.

The editor checks dimensions, duration, audio presence and decoding. Each job gets one retry. Read the date folder's `report.json` for completed files, hashes and held jobs. Held jobs produce a nonzero exit code. Inspect failures and retry only those jobs under a new output root. A date directory that already exists is never reused.

For the optional offline dialogue check, see [WORKFLOW.md](WORKFLOW.md). Keep private inputs and reports local. The Git allowlist includes only the reviewed package files. Update it deliberately when adding new source files.
