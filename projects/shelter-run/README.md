# Shelter Run · Smart Transportation

[Try it live](https://winterlabs.srv1165436.hstgr.cloud/shelter-run/) · [Watch the 46-second demo](https://winterlabs.srv1165436.hstgr.cloud/shelter-run/watch.html) · [Source and tests](https://github.com/ayushozha/winter-labs-2026/tree/main/projects/shelter-run)

**A missing value is a question.** In the April 8, 2026 snapshot of [DataSF Muni Stops](https://data.sf.gov/Transportation/Muni-Stops/i28k-bkz6), the shelter field is blank in 2,268 of 3,260 records. The other records contain 991 ones and a single zero. That distribution alone cannot tell a street team which stops actually lack cover.

Shelter Run turns the blank records into compact batches for a transit volunteer or field crew. Search by stop number or street, choose how many checks fit the shift, inspect the suggested loop, and mark each observation. The tool preserves uncertainty all the way through the CSV. It exports a separate observation column and leaves the source value marked missing.

## Reproduce the demo

1. Search for stop 6549, Sunset Boulevard at Rivera Street. A six-stop plan spans 1.34 km in a straight-line loop. Increase it to eight stops and the estimate becomes 2.29 km.
2. Return to six. To simulate a visit, choose Shelter for the first stop and Unsure for the second. The demo records are examples only. No site visits took place.
3. Download the loop. Stop 6549 has a simulated observation, 3565 remains unsure and four stops remain unchecked. Reload and open All checks to see the two entries saved in this browser.

## The engineering

A Python preparation script extracts stop IDs and coordinates and packs 16,378 active segments from [DataSF Streets](https://data.sf.gov/Geographic-Locations-and-Boundaries/Streets-Active-and-Retired/3psu-pn9h), dated December 26, 2026. Both datasets are under the [Open Data Commons PDDL](https://opendatacommons.org/licenses/pddl/1-0/). A Canvas map draws those lines locally. No map key or location permission is needed.

Adjacent platforms at one intersection initially crowded out other streets. The selection pass now favors stops at least 75 metres apart, filling from closer stops if necessary. A separate dynamic program evaluates the shortest closed order through that **selected set** using great-circle distances. Tests compare the solution with every possible ordering for seven-stop sets from three districts.

## What it can and cannot do

The estimated loop is a planning comparison. Dashed lines ignore street access, gradients and crossings. The prototype saves the latest check for each stop locally, never sends a report to the city, and keeps 22 records without a district in a separate group. The next step would be a street-network distance model and a field pilot to compare estimated and observed times. This is an independent project.

## How the project was made

Built specifically for UrbanForge at Ayush Ojha’s request. OpenAI Codex handled concept development, implementation, testing, writing and film composition. OpenAI ImageGen provided a design reference. The map is drawn from DataSF records. Anton and Barlow are bundled under the SIL Open Font License. The film uses Motion Studio with OpenAI Sound narration, real test captures and original motion graphics. The Winter Labs camera, test harness and deployment workflow are shared.

## Reproduce it

At the repository root run `npm run build` using Node 24, serve `dist` over HTTP and open `/shelter-run/`. Run `node --test projects/shelter-run/route.test.mjs` and `python test/flows.py shelter-run --film` with the repository browser prerequisites. The two compact JSON files are the prepared snapshot, so these tests do not call DataSF.

To retrieve newer public snapshots in a separate checkout, run `python projects/shelter-run/prepare.py`. Check the counts, district membership, dates and sample results before updating the article and tests. Streets store an alternating sequence of longitude and latitude offsets in hundred-thousandths of a degree from −122.44 and 37.76 after the name and class.

The candidate selection is a greedy heuristic. The order solver fixes the start and uses a mask of visited nodes, with O(n² 2ⁿ) transitions for up to ten stops. The static location data are public. Observations are stored in localStorage under `shelter-run-1`. Select a recorded answer a second time to clear it. The latest result per stop replaces any previous one.

Film source lives in `motion/shelter-run`. Its final CSV visual shows a shortened selection of the fields.
