<p align="center">
  <img src=".github/images/openvine-wordmark.png#gh-light-mode-only" width="360" alt="OPENVINE">
  <img src=".github/images/openvine-icon.png#gh-dark-mode-only" width="120" alt="OPENVINE">
</p>

<p align="center">
  <a href="https://openvine.vercel.app"><img src="https://img.shields.io/badge/key-not%20required-brightgreen" alt="No key required"></a>
  <a href="https://openvine.vercel.app"><img src="https://img.shields.io/badge/re--checked-weekly-blue" alt="Re-checked weekly"></a>
</p>

<p align="center">A registry of free public APIs that need no key, checked one by one instead of copied from list to list.</p>

<p align="center">Live site: <a href="https://openvine.vercel.app">https://openvine.vercel.app</a></p>

![OPENVINE in a browser](.github/images/openvine-preview.png)

## The catalog

Counts from the last full re-check, 7 December 2026. They change with each weekly re-check.

|  |  |
|---|---|
| APIs live, in 51 categories | 1,311 |
| With a tested sample request | 679 |
| Tryable in the browser (sample request plus CORS open) | 595 |
| CORS open | 780 |
| Removed from the catalog | 232 |

Health scores run 0 to 100 and come only from real measurements: whether the docs answer, whether a sample request answers, latency, and CORS. 503 Excellent, 789 Good, 19 Fair, median 75.

## How an entry gets verified

Each entry is tested against its own docs and a live sample request. Entries are re-checked every Monday. An entry that fails two re-checks in a row is removed, except hard 404s and DNS failures, which are removed at once. Fun Fact was removed on 7 December 2026 after its domain was hijacked and its docs started redirecting to an unrelated survey site.

## Submit or report an API

- To suggest an API, use the Submit link on the site or email hello.openvine@gmail.com.
- To report a dead API or a wrong entry, use the Report link on any API page or the same email address.

## For maintainers

This repo holds the generated static site. The verified dataset and the generator live outside this repo. Deploys are manual: build, commit, push, then create a production deployment on Vercel. The Vercel project is not linked to this repo, so pushing alone does not deploy.
