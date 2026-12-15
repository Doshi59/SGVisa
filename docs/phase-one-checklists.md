# Visitor and study checklists • 15 December 2026

SGVisa 29475edde36f4d8db62647c5e5f3e89fbf847806 is the source for the hosting commit ebe86f27adb5b5fb977cf873b36e1f16f185e96c. Release SHA-256 f476de22a816ec50629c50d40bc7778beee564f2c0c65b81fac36ab38983f3fd. The project reported the matching hosting SHA before deployment request 5d6a198f-ea37-5348-8300-3cbf55ab3046.

## Coverage

The featured directory contains 60 destinations across six continents. All seven continent filters remain available in the directory. Australia remains information only for visitor travel, with the offshore visitor checklist rendered separately from the student service. The release does not enable Australian visitor enquiries as a service. The Canadian extension lives on the existing Canadian service. The study destination list remains at 17.

The data-only transaction in database/priority_checklists.sql uses src/priority-checklists.json. It adds eight destination entries, adds 41 visitor lists, versions 14 existing Schengen checklists with local supplements and adds one Canadian extension list. The previous Schengen rows remain archived. No change to policies, grants, staff assignments, case attachments or fees. The four prior country-specific visitor lists are unchanged. Do not rerun the data load to reset verification dates.

## Verification

- Local build with internal link audit across 1,410 HTML pages. 37 database suite checks and 42 existing browser tests passed, plus one new controlled visitor checklist and print test.
- The preview generator was run with node scripts/visitor-preview.mjs. All 60 visitor and 17 study cards opened in headless Chromium at 375 and 1280 pixels. Print controls were tested with a simulated print call.
- Production transaction rehearsed with rollback. Post-commit anonymous database checks returned 59 visitor countries within scope, plus 18 study routes across 17 destinations. No missing HTTPS source prefix. 74 distinct visitor destinations in the public database overall.
- The release extractor validated 1,444 files and 514 directory pages.

## Review limits

Start from the linked mission or immigration list. Some instructions cover a particular filing jurisdiction, sponsor arrangement, checkpoint or eVisa product. Do not label every example mandatory. Check individual circumstances and mission-specific requirements before applying. External availability and appointments are not guaranteed. Recheck Malaysia before the current 31 December 2026 window expires. Review Thailand, Sri Lanka and changes to electronic authorisation schemes regularly. Refresh time-sensitive checklists before the existing 90-day public visibility window expires. The Australian information panel and downloaded snapshots require a separate refresh.

Verified public fee records exist for 25 visitor and 17 study destinations. This count does not establish that all government, delivery or external charges are known. Do not infer a zero price when no amount is available.

## Public deployment verification

The signed-out production finder showed 124 visitor destinations, including the 60 featured entries in six groups of 28, 17, 7, 3, 3 and 2. Selecting Study returned 17. Japan showed six Mumbai checklist items, an official source, a print control and a counter that changed to one of six. France showed 14 items including the new France-Visas instructions. Australia displayed the information-only offshore checklist. Canada displayed both study services and the five-item extension list with IMM 5555. These are sampled production UI checks, not a review of every selectable applicant combination or confirmation of every external URL.
