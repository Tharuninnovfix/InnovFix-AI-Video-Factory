![InnovFix AI Video Factory — Five languages. Three formats. One batch editor.](factory.png)

<p align="center">
  <a href="https://tharuninnovfix.github.io/InnovFix-AI-Video-Factory/"><strong>Open dashboard ↗</strong></a> &nbsp; · &nbsp;
  <a href="#see-the-edit">Watch the demo</a> &nbsp; · &nbsp;
  <a href="#pilot-results">Pilot results</a> &nbsp; · &nbsp;
  <a href="RUNBOOK.md">Run the editor</a> &nbsp; · &nbsp;
  <a href="WORKFLOW.md">Production guide</a> &nbsp; · &nbsp;
  <a href="planner.html">Batch planner</a>
</p>

[**View the YAPPR production dashboard**](https://tharuninnovfix.github.io/InnovFix-AI-Video-Factory/) · 15 December 2026

**50 videos · 150 exports · 10 videos per language**

Browse the report, export the records as CSV, or play the five pilot examples in portrait, square and landscape with dialogue and captions. This read-only snapshot updates when a new report is published. Private Drive links stay off the public site.

Turn a portrait clip and timed dialogue into **three ready-to-review videos**. The YAPPR editor trims the footage, adds captions in the speaker’s language using Roman letters, balances the audio and exports portrait, square and landscape versions.

**Project status** · The local editor works on demand. The pilot is paused. Unattended generation and delivery are still in development.

## See the edit

![Animated Tamil demo showing an unedited balloon scene beside portrait, square and landscape exports with timed captions and an AI Generated label.](formats.gif)

The left frame is the source. The three exports show the same moment after editing. Watch the highlighted words move, then look for the closing invitation. The square and landscape versions keep the full portrait in view against a blurred background.

*This silent four-second demonstration uses original artwork and real editor output. It illustrates framing and captions. It does not test pronunciation or lip sync.*

### Five caption styles

![Rendered samples. Telugu highlights one word, Tamil tracks words in pink, Kannada uses a dark panel, Malayalam uses a light panel and Hindi uses italic type with an underline.](captions.png)

Each row shows a close-up from the same scene. The [caption templates](captions.js) use phrase timings from the [sample batch](example.json). Moving highlights estimate individual word timing from word length. Telugu lets the editor select which word to emphasize.

## Pilot results

![The pilot delivered 34 unique videos and 102 files across multiple batches. Telugu 7 videos, Tamil 7, Kannada 8, Malayalam 4 and Hindi 8.](pilot.png)

The first two batches delivered **34 unique videos**. On 15 December another 16 brought the total to **50**. Each produced three files. The separate goal of **100 new videos per day** would require 20 per language and 300 verified exports in 24 hours. That throughput has yet to be tested.

## How the workflow fits together

![Write the script and hook, generate the image and video, review speech and timing, then automate editing, captions, audio and three checked exports.](workflow.png)

| Stage | What happens | Where to look |
| --- | --- | --- |
| Script and visuals | The creative team prepares dialogue and generates the first frame and video in Higgsfield. | [Five prompt pairs](generation-examples.json) |
| Speech review | An optional check flags long pauses, possible repeats and cutoffs in an existing transcript. A reviewer checks delivery and lip sync. | [Speech checker](speech_check.py) |
| Local editing | Node.js and FFmpeg apply cuts, timed captions, optional audio ducking and the “AI Generated” label. | [Editor](edit.js) |
| Export checks | The editor checks dimensions, duration, audio and decoding. It retries a failed job once and records remaining failures in `report.json`. | [Delivery settings](delivery.json) |

## Try it locally

With Node.js 20 or later, run these commands from the repository folder. They use the sample data and need no account, API key or media.

```sh
node edit.js check example.json
node test.js
```

For a full export test, install FFmpeg and FFprobe as described in the [runbook](RUNBOOK.md), then run `node test.js --render`. It produces and checks **15 temporary files** using five templates and three formats, then cleans up.

<details>
<summary><strong>See the output folder structure</strong></summary>

```text
output/2026-12-11/
├── Tamil/
│   ├── 9x16/YP-11-12-TA-S1_9x16.mp4
│   ├── 1x1/YP-11-12-TA-S1_1x1.mp4
│   └── 16x9/YP-11-12-TA-S1_16x9.mp4
├── Telugu/
├── Kannada/
├── Malayalam/
├── Hindi/
└── report.json
```

The date, language and sequence number identify a video across formats. Portrait is 1080 × 1920, square is 1080 × 1080 and landscape is 1920 × 1080.

</details>

## Plan a batch

[Open the offline planner file](planner.html) and select **Download raw file**, then open the saved HTML in a browser. Adjust the daily volume, credit rates and retry counts to estimate cost. Enter a rupee rate to see the INR equivalent. The calculator runs entirely on your device.

| Example at pilot rates | Images | Videos | Total credits | Exports |
| --- | ---: | ---: | ---: | ---: |
| One video per language | 5 | 5 | 182.5 | 15 |
| Twenty videos per language | 100 | 100 | 3,650 | 300 |

These examples use December 2026 pilot rates of 4 credits per 4K image and 32.5 per 10-second video. They assume one successful attempt each. Local reframing reuses the clip. Current pricing, retries, hardware, hosting, storage and taxes can change the total.

## Roadmap to unattended production

- [x] Deliver five language templates and three export formats.
- [x] Validate local output, retry failed edits once and report held jobs.
- [ ] Verify unattended generation access and enforce daily credit limits.
- [ ] Save provider job IDs and recover interrupted jobs without duplicate charges.
- [ ] Connect speech review, delivery verification and failure alerts.
- [ ] Run a 24-hour trial and measure accepted videos, cost and failures by language.

[Read the production handoff](WORKFLOW.md) · [Set up a real batch](RUNBOOK.md)
