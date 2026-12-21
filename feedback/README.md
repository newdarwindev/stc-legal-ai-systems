# Annotating the presentation

1. Open the [document whiteboard](../archive-board.html) or the [previous presentation](../legacy.html). Go to the relevant act or slide, or navigate through the transition you want to discuss.
2. Open **Feedback**, select the act, slide or last transition, and write a public note. Leave out names, case information, and other private material.
3. Review the JSON, download a copy if useful, and select **Open GitHub editor to paste JSON**. GitHub requires sign-in and may ask you to fork this repository. Create a pull request, not a direct edit to the published branch. The link supplies only the filename. Paste the preview or the contents of the downloaded JSON into the editor.

The document board uses the four doc- act IDs and their 12 directed transitions under the document key in [anchors.json](../anchors.json). For example, doc-draft--doc-gate marks a move from drafting to the release gate. The original s01–s08 IDs and their transitions always refer to the previous presentation. Both boards use the same v1 record shape and the same explicit consent.

Each PR adds one record under `feedback/submissions/`, with consent and an exact anchor from `anchors.json`. The proposal is public once submitted on GitHub. Nothing is transmitted by the viewer before you follow the GitHub link. GitHub shows the submitted record in the PR; closing it does not necessarily erase the public copy.

Maintainers: review the public text and merge through the normal PR path. Before merging, regenerate and include `feedback/comments.json` with `python3 scripts/collect_feedback.py`, then run the same command with `--check`. The index is deterministic; no app credentials or unreviewed auto-publishing are used. The historical owner’s notes are separately stored in `archive/owner-comments.json`. The collector validates shape and anchors, not privacy; human review is still required.

## Paragraph review

Open a permalink such as [the release veto](../companion.html#p-veto-b). Each paragraph has its own **Comment** field. The label on the permalink distinguishes the owner account, reconstruction, proposed design and synthetic example. Act references link to public pages and release announcements. They provide historical context only. The exercise numbers are illustrative.

Confirm public consent and choose **Preview JSON**. Check the exact paragraph ID and text. Download the JSON or copy the preview, sign in through the editor link, paste at the supplied path under `feedback/submissions/`, and propose the file on a branch or fork via pull request. The viewer never writes to GitHub. Editing the note or withdrawing consent discards the local preview links.

The existing `stc-feedback/v1` schema also accepts `"anchor": {"type":"paragraph","id":"p-veto-b"}`. Use the fragment without the leading hash. The collector requires exact membership in the top-level `paragraphs` array, separate from both boards' slide and transition namespaces. Keep the generated index out of the initial reader proposal. After a maintainer approves the content and verifies the target, regenerate and check the index on the reviewed branch as described above. Review the resulting diff before merge.

## Keeping the write-up in sync

[notes.js](../notes.js) maps the original 27 beat routes to stable, individually commentable interpretations. The board and companion read the same production paragraphs from [walkthrough.js](../walkthrough.js). Each beat exposes independent mechanism and failure/recovery comments. Board links open the exact matching paragraph, not just the top of the write-up.

Keep published paragraph IDs with their original subjects. If a route changes, preserve the older anchor through an explicit migration or retain the original section. Don't reuse an anchor for different evidence. Update [anchors.json](../anchors.json) in reading order and run the [offline checks](../README.md#offline-checks) before publishing.
