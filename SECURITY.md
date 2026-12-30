# Security policy

## Scope

WordBrickLab is a hosted, client-side application. Security fixes are maintained
on the `main` branch and deployed to the public site after verification. Please
report issues affecting the current hosted build, source, or build/dependency
pipeline; include the URL or commit when known.

## Reporting a vulnerability

Please use [GitHub private vulnerability reporting](https://github.com/jimibr/word-brick-lab/security/advisories/new) if available. If it is unavailable, contact the maintainer via the [GitHub profile](https://github.com/jimibr) to arrange a private reporting channel. Do not post exploit details, private project files, or credentials in a public issue.

Include the affected component, observed impact, reproduction steps using test
data, and any relevant environment or version information. Avoid testing against
other users or disrupting the public site.

## Project data

Projects and 3D exports are processed locally. On shared GitHub Pages origins,
new browser autosave is disabled because other projects may share that origin.
Save project files explicitly and remove any legacy browser-saved project after
recovering it. Do not include secrets or sensitive personal data in project files.

See [deployment security](docs/security.md) for operational controls.
