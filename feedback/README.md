# Annotating the presentation

1. Open the [document whiteboard](../index.html) or the [previous presentation](../legacy.html). Go to the relevant act or slide, or navigate through the transition you want to discuss.
2. Open **Feedback**, select the act, slide or last transition, and write a public note. Leave out names, case information, and other private material.
3. Review the JSON, download a copy if useful, and select **Open GitHub editor to paste JSON**. GitHub requires sign-in and may ask you to fork this repository. Create a pull request, not a direct edit to the published branch. The link supplies only the filename. Paste the preview or the contents of the downloaded JSON into the editor.

The document board uses the four doc- act IDs and their 12 directed transitions under the document key in [anchors.json](../anchors.json). For example, doc-draft--doc-gate marks a move from drafting to the release gate. The original s01–s08 IDs and their transitions always refer to the previous presentation. Both boards use the same v1 record shape and the same explicit consent.

Each PR adds one record under `feedback/submissions/`, with consent and an exact anchor from `anchors.json`. The proposal is public once submitted on GitHub. Nothing is transmitted by the viewer before you follow the GitHub link. GitHub shows the submitted record in the PR; closing it does not necessarily erase the public copy.

Maintainers: review the public text and merge through the normal PR path. Before merging, regenerate and include `feedback/comments.json` with `python3 scripts/collect_feedback.py`, then run the same command with `--check`. The index is deterministic; no app credentials or unreviewed auto-publishing are used. The historical owner’s notes are separately stored in `archive/owner-comments.json`. The collector validates shape and anchors, not privacy; human review is still required.
