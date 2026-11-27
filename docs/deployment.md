# GitHub Pages delivery

Live application: <https://zanark.github.io/CompilerOnTheGo/>.
Hosting uses GitHub Actions, enforced HTTPS and no hosted PAT.

## Verified application revision

Application source: `c6b688718f0763cf88c6e6ac1b8ea991ff2cfb14`.
[Exact successful workflow](https://github.com/Zanark/CompilerOnTheGo/actions/runs/46068767504).
GitHub Pages deployment ID: `8119447805`, read back at that exact SHA.
Subsequent documentation/tracking commits do not change this application source.

On November 28, 2026, the workflow restored dependencies from the public npm
registry, passed three unit cases and 24 foundation/tracking cases, verified
357 runtime assets, built production output and passed all 16 Chromium browser
cases before deploying that artifact.

After deployment, all 16 cases also passed against the actual public URL in a
disposable Edge browser. This includes real execution/input for JS, TS, Python,
C, C++ and C#; semantic JS completion; persistence; import/export; explicit
Java unavailability; Unicode/async input; JS/.NET Stop and recovery; timeout;
output bounds; compiler/download errors; blocked storage; and mobile layout.
Actual desktop dark/light and mobile screenshots were inspected separately.
These checks do not imply owner aesthetic acceptance or universal browser support.

## Future deployments

Push reviewed, authorized changes to `main`. The pinned-action workflow in
`.github/workflows/pages.yml` builds and verifies the candidate before its
deployment-only job receives Pages/OIDC write permissions. A failed gate does
not deploy. Keep private continuity, credentials and receipts outside `public`.

Use the development guide's browser command with
`LIVE_URL=https://zanark.github.io/CompilerOnTheGo/` for live checks, and verify
the exact workflow SHA/deployment identity, not only a green badge.
GitHub Pages supplies the asset CORS needed by the opaque-origin runner;
live browser execution verified that integration.

There is no execution server, analytics, scheduled tracking job or secret
provisioning. Java execution and Scratch-like blocks remain future work.
