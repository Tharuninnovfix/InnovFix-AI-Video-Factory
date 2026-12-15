# YAPPR production handoff

## What the pilot established

The team has delivered 34 distinct videos in three ratios, or 102 files. That figure describes previous batches across several days. The operating target is 20 new videos per day in each of five languages, or 300 exports per day. Automated daily throughput is unverified.

## What happens before rendering

1. **Script and hook.** Use supplied dialogue unchanged. For original copy, start with a recognizable situation and a visible action that supports the first line. Give the viewer a reason to respond. End with one clear invitation that names Yappr. Compare concepts for repeated openings and endings. Check native phrasing by ear.
2. **Characters.** Assign a different fictional adult presenter per video. The current style mix is four modern looks to one sari. Vary faces, styling, location, action and camera position. Preserve continuity within a clip. Avoid text and logos in the generated frame.
3. **Generation.** The pilot used the Higgsfield integration. The requested image preset was Nano Banana Pro, vertical 4K. Some results were labelled Nano Banana 2, so verify the returned model separately. The video target is Gemini Omni Flash 1.2 with the chosen first frame. Match both prompt and duration to the script, usually 8 or 10 seconds. Hold an overlong supplied script for review. Keep dialogue continuous with a complete ending, no repeated phrases and no baked-in captions or music.
4. **Review.** Listen for pronunciation, unnatural gaps, missing words and a clean CTA. Check lip sync, movement, hands and identity continuity. Supply short Roman-letter caption phrases in the spoken language and their timings. Keep the approved source intact.

[Generation examples](generation-examples.json) contain the five pilot prompt pairs with account references removed. They document the inputs to the separate generation step. To reuse them in Higgsfield, supply the chosen image as the starting frame. There is no generation client or account connection in this package.

## Local automation

- [edit.js](edit.js) handles batch planning, trim timing, dialogue normalization, optional mixing, framing, watermarking, export checks and retry reporting. It replaces the pilot's fixed batch counts and machine-specific working directories.
- [captions.js](captions.js) preserves the Telugu highlighted-word style and the four commercial templates. Tamil uses pink emphasis, Kannada a dark panel, Malayalam a light panel and Hindi an italic underline treatment. Moving word emphasis is estimated from phrase length.
- [delivery.json](delivery.json) holds language codes, dimensions and the watermark. YP is active. HL is reserved for Haima. The caption copy and render path currently target YAPPR only.
- [example.json](example.json) demonstrates the timing input. The media, local reports, account identifiers, credentials, previous audio synthesis and private delivery destinations are excluded.

## Optional speech review

With Python 3.10+ and an existing word-level transcript, run the following locally. Use the expected text and transcript in the same writing system. A transcript can come from the team's existing speech recognition process. The checker does not install or run a transcription model.

```sh
python3 speech_check.py inputs/expected.txt inputs/transcript.json
```

Example transcript structure (seconds)

```json
{"duration": 1.5, "words": [{"word": "Hello", "start": 0.1, "end": 0.7}]}
```

The checker flags missing speech, adjacent duplicate words, gaps over 0.7 seconds, speech within 0.2 seconds of the end, and character similarity below 0.65. A flagged check exits with status 1. Even a clean result requires listening for pronunciation and checking lip sync. This check runs separately from the editor.

## Remaining work before unattended operation

Verify unattended provider access and enforce a daily spending cap. Persist job IDs before retries to avoid paying twice. Connect generation, transcription, quality review, local rendering and delivery with restart recovery. Add alerts for held jobs and verify uploads by language and ratio. Test a full day on an always-on host before enabling recurring production. No deployment or recurring execution is configured here.
