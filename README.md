# @camphoric/camphoric-event-lark

Lark Traditional Arts' **Lark Camp**, as a [Camphoric](https://github.com/camphoric/camphoric)
event: its import object (the registration form, pricing, lodging, emails and reports), its
organization, its sample registrations, and a script that adds generated registrations to an
imported event.

It satisfies the contract in
[`@camphoric/camphoric-event-import-spec`](https://github.com/camphoric/camphoric/tree/main/data/packages/event-import-spec),
and Camphoric's importer (`data/` in the Camphoric repository) installs it from npm and
imports it.

## Developing

```bash
npm ci                          # install
npm test                        # unit tests, including the spec's conformance checks
npm run typecheck
npm run lint                    # type-check, then ESLint
npm run build                   # compile index.ts to dist/ (what's published)
scripts/smoke-test-package.sh   # pack it, install it, and load it from its build with plain Node
```

The event's source is TypeScript; the published package is its build (`dist/`), its report
templates (`reports/`) and its group emails' bodies (`emails/`, listed in `emails.ts`). The spec is a **peer dependency** (`^1.3.0 || ^2.0.0`: 1.3.0 is the first with an event's cancellation fee; it imports into Camphoric v0.21.0, whose spec 1.4.0 builds in Cash in place of Voucher, unchanged; spec 2.0.0 holds custom charge type names to the rule Camphoric v0.22.0 enforces, lower-case letters, digits, hyphens and underscores, which this event's already meet), so Camphoric's importer loads
one copy of it for every event; a spec major this event doesn't follow fails to install rather than
nesting a second copy. Camphoric's `RELEASE.md` ("What a spec version means") describes how a new
spec major is rolled out.

The form needs Camphoric v0.23.0 or later: each camper's ZIP code and city use its `ShortAddress`
field, which an older Camphoric shows as an "unsupported field" error.

To add generated registrations to an event imported into a running Camphoric, with an Admin's
personal access token (here minted in Camphoric's development stack, beside this checkout; it
lasts an hour):

```bash
export CAMPHORIC_API_TOKEN=$(docker compose -f ../camphoric/docker-compose.yml exec -T django ./manage.py camphoric_api_token create admin)
```

```bash
CAMPHORIC_URL=http://localhost:8000 COUNT=10 npm run bulk
```

(`addRegistrations.ts` describes its other settings. Each completed registration queues a
confirmation email, so run it where mail goes to the console, as in local development.)

## End-to-end tests

`e2e/` holds Playwright tests of the registration form and the reports, using the harness in
`@camphoric/camphoric-event-import-tools/e2e`. Before they run, a throwaway Camphoric starts
(the release image and Postgres, in Docker, on a free port), this event is imported into it with
its registration window open, its sample registrations (`testRegistrations.ts`) and online
payment enabled, and afterwards the server is removed. Online payments go to the harness's fake
PayPal, so nothing is paid, and the throwaway server keeps the email it sends for the tests to
read.

```bash
npx playwright install chromium   # once
npm run e2e                       # needs Docker
```

Locally the results are listed in the terminal; `npm run e2e -- --reporter=html`, then `npx
playwright show-report`, gives the HTML report (with traces) that CI uploads.

- `CAMPHORIC_IMAGE_TAG` picks the release image's tag (default `latest`, pulled fresh);
  `CAMPHORIC_E2E_IMAGE` names a locally built image instead. The harness (import-tools 3) imports
  with a personal access token it mints in the server (Camphoric v0.18.0 or later), and
  `e2e/cancellation.spec.ts` checks the event's cancellation fee (v0.19.0 or later),
  `e2e/validation.spec.ts` expects the browser to refuse an empty phone number, and the form a
  number cut short with "Please enter the whole phone number" (v0.20.0 or later),
  and `e2e/payment.spec.ts` expects going Back from the payment step to keep the last change
  (v0.20.1 or later), and `e2e/paymentTypes.spec.ts` expects Cash built in and Voucher not
  (v0.21.0 or later), and the form's camper address uses the ShortAddress field (v0.23.0 or
  later), so the image must be Camphoric v0.23.0 or later.
- The tests need that throwaway server: its fake PayPal is what lets them pay online, so
  `CAMPHORIC_E2E_SERVER_URL` (importing into a running server) can't be used for them.
- Every test, on desktop and mobile Chrome, shares the one imported event, so a registration one
  test completes stays.
- `e2e/reports.spec.ts` signs in to the admin (as the throwaway server's admin, from the
  harness's `adminCredentials()`, with `e2e/admin.ts`'s `signIn`) and opens each report in `reports.ts`. It fails on any render
  error, and on any server warning (a field the event or a Camphoric object doesn't have) but the
  known ones its `knownWarnings` lists, each tracked by an issue. It also fails a CSV report whose
  quoting is broken or whose rows don't have the header's number of fields (an unquoted comma). It
  doesn't check what a report says, and runs on desktop Chrome only, since reports render on the
  server. A warning comes only from a line some registration reaches, and every test shares the
  one event, so which show depends on what the tests have registered:
  `__tests__/reportVariables.test.ts` checks every name a template reads against the event instead.
- `e2e/cancellation.spec.ts` signs in the same way and checks the imported event's cancellation
  fee, and that the server offers a sample camper $150 when they're cancelled (no sample
  registration has PayPal fees). `__tests__/cancellationFee.test.ts` checks the PayPal fees and
  later cancellations.
- `e2e/paymentTypes.spec.ts` signs in the same way and checks that the server offers the event's
  own payment types (Zelle and FCP Credit), as offline types, when a payment is recorded, beside
  the built-in Cash, and no Voucher.
- `e2e/groupEmails.spec.ts` signs in the same way and checks that the group emails are imported,
  that each renders for every camper it reaches without an error or warning (the server's template
  check), and that the Good Samaritan email reaches only volunteers.
- The fixtures: `registration`, a page object for the form (fields by label, campers and their
  lists, lodging, the price ticker, the payment step); `admin`, for invitations and the email the
  server sent; and `payPal`, the orders sent to the fake PayPal. The client's markup lives only
  in the harness, so a change to the Camphoric client changes the harness, not these tests.
- `e2e/forms.ts` holds this event's own helpers: the required answers, opening the form through
  an invitation, and the amounts due by check and online.

`.github/workflows/e2e.yml` runs them on pull requests, from `upstream.yml` (below), and on
demand. It runs Chromium from Playwright's Docker image, at the installed `@playwright/test`'s
version (`.github/actions/playwright-browsers`, as Camphoric's own e2e jobs do), rather than
installing it and its system packages on the runner, which a slow Ubuntu mirror could stall.

## Testing against new Camphoric releases

`.github/workflows/upstream.yml` ("Camphoric releases") tests this event against the newest
Camphoric release and import packages, rather than the lockfile's. Every 6 hours it finds the
newest stable Camphoric release (by version) whose image `ghcr.io/camphoric/camphoric:vX.Y.Z` is
published, and the newest `@camphoric/camphoric-event-import-spec` and `-tools` versions within
this event's ranges in `package.json`. A release is created before its image is pushed, so until
the newest release's image is published it tests the newest release before it that has one, and
says so in the run's summary and notes. Once the release is a day old, the note says instead that
its image was never published and that the release's `build-image` job needs re-running. It looks
each image up in GHCR's registry API, with retries: an answer other than found or not found (an
outage, say) fails the run, rather than counting as a missing image. When it hasn't tested that
combination yet, it runs `ci.yml` and `e2e.yml` against exactly those versions; the run's summary
lists them.

A combination is tested once, pass or fail: a marker in the Actions cache records it, keyed by
the Camphoric release and package versions tested, by each package's newest version, in this
event's range or not, and by a newer release whose image is still missing a day after its release.
So the first check after a newer release's image is published tests it, and a new major outside a
range is tested, and reported, within 6 hours. A newer release's missing image is reported within
6 hours of the release turning a day old; before that, usually only by a Monday or forced run.
When none of the five newest releases has a published image, the 6-hourly check waits.

On Mondays at 14:00 UTC it tests regardless. That catches drift no release causes, such as a new
Node 22 or runner image, or a new in-range version of a dependency that the smoke test installs
from npm. Chromium comes with `@playwright/test`: the lockfile's, unless the import-tools version
tested needs a newer one, when npm installs the newest its peer range allows, so a new Playwright
release changes it too. The CI and E2E summaries list this event's top-level packages as
installed, and name each whose version isn't the one `package-lock.json` pins: the requested
packages, and any they moved, such as `@playwright/test`. With no image found, it tests the newest
release anyway, so the missing image is reported, and it doesn't record the combination.

A failure opens a **`camphoric-compat`** issue here, or comments on the open one, naming the
versions tested; so does a note that a package has a version newer than this event's range
allows (a new major, which this event needs migrating to), or that the newest release's image
isn't published. A report the issue already has isn't repeated, and a clean run closes it. A
note's wording is fixed (a missing image's changes once, when its release is a day old), so the
same note isn't reported again on each run.

A fix pushed here runs CI against the lockfile, not the new versions, and the marker keeps the
6-hourly check from retrying the failed combination. To test it again (and close the issue)
before Monday, run it with `force`:

```bash
gh workflow run upstream.yml -f force=true
```

To run CI or E2E by hand against a given image tag (a pre-release, say) or exact package
versions (an image of v0.23.0 or later, for the cancellation fee, phone number, going-back and
payment type tests and the ShortAddress field, and import-tools 3.x: the harness mints an API token in the server, and earlier versions
sign in with a password v0.18.0 refuses):

```bash
gh workflow run e2e.yml -f image_tag=v0.23.0
gh workflow run e2e.yml -f spec_version=1.3.0 -f tools_version=3.0.0
gh workflow run ci.yml -f spec_version=1.3.0 -f tools_version=3.0.0
```

A version outside this event's range works too, such as a new major or a pre-release
(`-f tools_version=4.0.0-rc.1`): the run installs it over the range (with `--force` if a peer
range makes npm refuse it), checks the installed package's own version, and marks it `invalid` in
the summary's `npm ls`. It must be an exact version, not a range or a tag. CI's smoke test
installs the packed package with the `spec_version` given (`tools_version` doesn't apply, since
the package doesn't depend on the tools). To do the same locally:

```bash
SPEC_VERSION=1.3.0 scripts/smoke-test-package.sh
```

GitHub disables scheduled workflows in a public repository after 60 days without activity; if
the Actions tab shows "Camphoric releases" disabled, enable it there.

## Releases

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:` and `fix:`
release; `feat!:` is a major). On each push to `main`,
[release-please](https://github.com/googleapis/release-please) keeps a release PR up to date
with the version bump and `CHANGELOG.md`. Merging it tags `vX.Y.Z`, creates the GitHub Release,
and publishes the package to npm. To publish a released tag again, if that failed:

```bash
gh workflow run release-please.yml -f tag=v1.0.0
```

The package's settings on npmjs.com list this repository and `release-please.yml` as its GitHub
Actions trusted publisher, allowed to `npm publish`. npm drops a trusted publisher that hasn't
published within 2 days of being added; without a matching one, the publish fails with npm's 404
or `ENEEDAUTH`.

## History

This event was developed in the Camphoric repository, under `data/`, until it moved here with its
history (including its old snapshot tests, removed before the move). Issue and pull request
numbers in commit messages before the move refer to
[camphoric/camphoric](https://github.com/camphoric/camphoric).

## License

MIT
