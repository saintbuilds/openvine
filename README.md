# OPENVINE

A registry of free public APIs that need no key, checked one by one instead of copied from list to list.

Live site: https://openvine.vercel.app

## The catalog

Counts from the last full re-check, 7 December 2026. They change with each weekly re-check.

- 1,311 APIs live, in 51 categories
- 679 with a tested sample request
- 595 tryable in the browser (sample request plus CORS open)
- 780 CORS open
- 232 removed from the catalog

Health scores run 0 to 100 and come only from real measurements: whether the docs answer, whether a sample request answers, latency, and CORS. 503 Excellent, 789 Good, 19 Fair, median 75.

## How an entry gets verified

Each entry is tested against its own docs and a live sample request. Entries are re-checked every Monday. An entry that fails two re-checks in a row is removed, except hard 404s and DNS failures, which are removed at once. Fun Fact was removed on 7 December 2026 after its domain was hijacked and its docs started redirecting to an unrelated survey site.

## Submit or report an API

- To suggest an API, use the Submit link on the site or email smnalfrz@gmail.com.
- To report a dead API or a wrong entry, use the Report link on any API page or the same email address.

## For maintainers

This repo holds the generated static site. The verified dataset and the generator live outside this repo. Deploys are manual: build, commit, push, then create a production deployment on Vercel. The Vercel project is not linked to this repo, so pushing alone does not deploy.
