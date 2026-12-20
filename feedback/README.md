# Annotating the presentation

1. Open the live presentation. Go to the relevant slide, or navigate through the transition you want to discuss.
2. Open **Leave feedback**, select the slide or the last transition, and write a public note. Leave out names, case information, and other private material.
3. Review the JSON, download a copy if useful, and select **Open GitHub editor to paste JSON**. GitHub requires sign-in and may ask you to fork this repository. Create a pull request, not a direct edit to the published branch. The link supplies only the filename. Paste the preview or the contents of the downloaded JSON into the editor.

Each PR adds one record under `feedback/submissions/`, with consent and an exact anchor from `anchors.json`. The proposal is public once submitted on GitHub. Nothing is transmitted by the viewer before you follow the GitHub link. GitHub shows the submitted record in the PR; closing it does not necessarily erase the public copy.

Maintainers: review the public text and merge through the normal PR path. Before merging, regenerate and include `feedback/comments.json` with `python3 scripts/collect_feedback.py`, then run the same command with `--check`. The index is deterministic; no app credentials or unreviewed auto-publishing are used. The historical owner’s notes are separately stored in `archive/owner-comments.json`. The collector validates shape and anchors, not privacy; human review is still required.
