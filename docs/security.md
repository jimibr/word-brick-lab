# Deployment security and maintenance

WordBrickLab has no backend or accounts. Its untrusted inputs are text and JSON
project files, and its expensive operations run in bounded, cancellable workers.
The production build includes a restrictive HTML Content Security Policy (CSP).

## Repository controls (requires GitHub administration)

- Apply the updated `.github/rulesets/main.json` to the actual GitHub ruleset
  for `main`. Require `verify` and `dependency-review` from GitHub Actions.
  A checked-in JSON file alone does not activate a ruleset.
- Enable Dependabot alerts and security updates, default CodeQL code scanning
  for JavaScript/TypeScript, secret scanning and push protection, and private
  vulnerability reporting in Settings → Security.
- Keep GitHub Actions permissions restricted; the Pages deployment is manual.
  CI audits the full lockfile and the scheduled audit checks it weekly even
  when there are no code changes. Review findings according to actual exposure.

## Hosting controls

GitHub Pages project paths on `<account>.github.io` share an origin. Browser
autosave is disabled there, and legacy saved projects can be recovered explicitly
and deleted from the privacy dialog. Use the JSON export to retain a project.

To enable optional browser autosave on a dedicated HTTPS origin, first ensure
that only WordBrickLab is served from that origin, verify the custom domain with
GitHub, and build with `VITE_LOCAL_SAVING_ORIGIN` set to the exact origin (for
example, `https://wordbricks.example.org`, without a trailing slash). It is
never enabled for `github.io` origins. Loopback development is supported.

For hosting that supports response headers, set `Content-Security-Policy` with
the policy from `scripts/security-policy.ts` plus `frame-ancestors 'none'`,
`X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`. Serve over
HTTPS. Set appropriate CSP headers on worker responses as well. GitHub Pages
does not provide arbitrary per-site response-header configuration; the HTML
meta policy and application frame guard are defense in depth, not a substitute
for a response-header frame policy. Verify headers on the deployed site.

Never expose the Vite development server to the LAN or internet, including
through a reverse proxy/tunnel. The project config rejects non-loopback binds.
