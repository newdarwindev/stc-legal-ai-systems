# Annotating the presentation

1. Open the live presentation. Go to the relevant slide, or play the transition you want to discuss.
2. Open **Feedback**, select **Current slide** or **Last transition**, and write a public note. Leave out names, case information, and other private material.
3. Review the JSON, download a copy if useful, and select **Propose JSON on GitHub**. GitHub requires sign-in and may ask you to fork this repository. Create a pull request, not a direct edit to the published branch. If the browser doesn’t prefill the editor, use the downloaded JSON and the filename shown in the feedback panel.

Each PR adds one record under `feedback/submissions/`, with consent and an exact anchor from `anchors.json`. The proposal is public once submitted on GitHub. Nothing is transmitted by the viewer before you follow the GitHub link. GitHub shows the submitted record in the PR; closing it does not necessarily erase the public copy.

Maintainers: review the public text and merge through the normal PR path. Before merging, regenerate and include `feedback/comments.json` with `python3 scripts/collect_feedback.py`, then run the same command with `--check`. The index is deterministic; no app credentials or unreviewed auto-publishing are used. The historical owner’s notes are separately stored in `archive/owner-comments.json`. The collector validates shape and anchors, not privacy; human review is still required.
