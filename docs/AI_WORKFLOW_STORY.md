# Workflow story — evidence pending

This project is being developed for Cloud9 x JetBrains Sky's The Limit 2026. The following steps must be completed in WebStorm / JetBrains Air / Junie before declaring eligibility or claiming the bonus.

1. Open this repository in WebStorm, inspect the game state machine, and run the provided Core Tests and Build Game configurations.
2. Ask Junie in JetBrains Air to reproduce a real edge case (background tab clock, duplicate input, or offline scoreboard). Keep the failing test and review the proposed diff.
3. Run the corrected tests and play a full solo, duel and spectator scenario.
4. Commit the reviewed change and record commit SHA, exact tool/version, before and after test output, and actual screenshots (without tokens or proprietary data).
5. Explain what the AI suggested, what the human rejected or accepted, and how the outcome was verified. Link the verified evidence here.

No claim of completed JetBrains use is made at this time. Configuration files alone are not evidence of execution.

## Optional GitHub route
The owner-approved `.github/workflows/junie-review.yml` is prepared, but has not been run. After confirming free/trial credits, create a Junie API key in your JetBrains account and store it directly in the repository Actions secret named JUNIE_API_KEY (never in Git, log output, or chat). The workflow is triggered only by a new owner-authored issue containing @junie-agent in the title. Review the generated proposal before merge. It is not evidence until successfully executed.
