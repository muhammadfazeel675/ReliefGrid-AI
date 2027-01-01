# Sprint 2 test results: TID22 to TID42

- **Executed on:** 28 December 2026 at 01:55 to 28 December 2026 at 01:56 (Pakistan time)
- **Executed by:** Claude, with a script that drove Google Chrome. No team member has run these by hand yet.
- **Result:** 66 of 66 steps passed, in 21 test cases.
- **Where:** a local copy on the laptop with a temporary database and a local test inbox. The live site and the real database were not used.

## Read this before copying the results into the report

- This was the final run. Earlier trial runs the same night found two faults, which were fixed first: dropdown lists crashed the New incident form, and map markers had no name for screen readers.
- The test cases are marked "manual test". These runs were scripted, so change that line or have the named person repeat them by hand.
- Five steps pass with a difference from the written test case. They are marked **Note** below.
- Test data was prepared before the run: staff accounts, ten volunteers, ten incidents dated October to December, and twenty requests. Three stock entries dated 20, 26 and 28 November were put straight into the test database, because TID42 filters on November dates. They are not real November activity.
- TID29 was run before TID25, because TID25 needs an assigned coordinator. TID33 was run before TID32.

## TID22: Create an incident record (IM-01)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open Incidents and click "New incident". | The incident form opens with a map picker. | The New incident form opened with a map picker. | Pass |
| 2 | Fill all fields and drop a pin on the map. | Incident is saved with status Reported and appears in the list. | Saved as INC-2026-00011, "Flood in Muzaffargarh", status Reported, pin 30.05245, 71.22711. It is in the list and in the audit log. | Pass |
| 3 | Submit the form with the type left empty. | Error "Incident type is required"; nothing is saved. | Error "Incident type is required" was shown and nothing was saved. | Pass |

## TID23: Initial severity score (IM-02)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Create an incident with a large affected population and injuries. | Severity score is High, with the contributing factors listed. | Score panel: Severity score 60 / 100 High Incident type: Displacement +10 People affected: 1,500 +30 Injuries reported +20 Access: Urban area +0 Change level | Pass |
| 2 | Create an incident with a small affected population. | Severity score is Low. | Score panel: Severity score 15 / 100 Low Incident type: Flood +15 People affected: 40 +0 No injuries reported +0 Access: Urban area +0 Change level | Pass |
| 3 | Change the score manually with a reason. | Score is updated and the change is logged with the reason. | Score level changed to Medium. The panel shows who changed it and why, and the audit log has the change with the reason "Access road blocked". | Pass |

## TID24: Change incident status (IM-03)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Change status from Reported to Active. | Status shows Active with a new badge color. | Status shows Active and the badge changed colour. | Pass |
| 2 | Try to change status from Active back to Reported. | The option is not offered; API returns an error if called directly. | Only "Mark as Contained" is offered. A direct API call returned 409: "An incident that is active can only move to contained". | Pass |
| 3 | Change status to Contained and then Closed. | Both changes are saved and appear in the timeline. | Both changes were saved and are on the timeline. The closed status is labelled "Resolved", not "Closed". Timeline: Status changed Contained to Resolved Nadia Malik (NGO Administrator) · Dec 28, 2026, 1:55 AM Status changed Active to Contained Nadia Malik (NGO Administrator) · Dec 28, 2026, 1:55 AM Status changed Reported to Active Nadia Malik (NGO Administrator) · Dec 28, 2026, 1:55 AM Incident created Type Earthquake, severity High, score 90 Nadia Malik (NGO Administrator) · Dec 28, 2026, 1:55 AM **Note:** Wording differs: the test case says Closed, the acceptance criteria say Resolved. The portal uses Resolved. | Pass |

## TID25: Add notes to an incident (IM-04)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the incident and add a note. | Note appears with author name and time. | Note shown as: Two bridges washed away near the north village Ali Raza · Field Coordinator · Dec 28, 2026, 1:55 AM | Pass |
| 2 | Log in as NGO Administrator and open the same incident. | The note is visible in the notes panel. | The NGO Administrator sees the same note in the Notes tab. | Pass |
| 3 | Submit an empty note. | Error "Note cannot be empty". | Error "Note cannot be empty" was shown. The API also refuses an empty note (400). | Pass |

## TID26: View incident timeline (IM-05)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the incident timeline tab. | All actions are listed with time, user and action type. | 6 actions listed (created, status change, three assignments, note), each with time and user. The audit log also has 6. | Pass |
| 2 | Check the order of entries. | Entries are in chronological order. | With "Oldest first" selected the entries are in chronological order. The page opens with "Newest first", as the acceptance criteria ask. **Note:** Matches only after choosing "Oldest first". The default is newest first, as the acceptance criteria say. | Pass |
| 3 | Add a new note and refresh the timeline. | The new note appears at the end of the timeline. | After a refresh the new note is the last entry (with "Oldest first" still selected). **Note:** Same as step 2: the note is at the end with "Oldest first", and at the top by default. | Pass |

## TID27: View active incidents on the GIS map (IM-07)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the incident map. | Map loads with OpenStreetMap tiles and one marker per active incident. | The map loaded 15 OpenStreetMap tiles and 12 markers, one for each of the 12 open incidents. | Pass |
| 2 | Click a marker. | Popup shows type, severity, status and a link to the incident. | Popup: INC-2026-00011 Flood in Muzaffargarh Flood · 1,800 people affected High Active View incident | Pass |
| 3 | Filter the map by severity High. | Only high-severity markers remain. | 4 markers remain, all High. | Pass |
| 4 | Close one incident. | Its marker disappears from the map. | "Flood in Nowshera" was closed in another tab. Its marker disappeared without a refresh (12 markers became 11). | Pass |

## TID28: Search and filter incidents (IM-08)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Filter by type Flood. | Only flood incidents are listed. | 4 incidents listed, all floods. | Pass |
| 2 | Add a date range filter. | List narrows to incidents in that range. | The list narrowed to the two November floods (Sukkur and Dera Ghazi Khan). | Pass |
| 3 | Search by location text. | Matching incidents are shown; clearing the filters shows all again. | Search found the one Muzaffargarh incident. After clearing the filters all 11 open incidents showed again; resolved ones stay hidden until "Include resolved incidents" is ticked. | Pass |

## TID29: Assign several staff to an incident (IM-09)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the assignment panel and pick two coordinators. | Both coordinators are listed as assigned. | Ali Raza and Sana Iqbal are both listed in the assigned team. | Pass |
| 2 | Add a warehouse manager. | Manager is added to the incident team. | Bilal Ahmed was added to the team next to the two coordinators. All three assignments are in the audit log. | Pass |
| 3 | Log in as one assigned coordinator. | The incident appears on the coordinator's dashboard. | Logged in as ali.raza@testngo.org. "Flood in Muzaffargarh" is on the dashboard under My tasks. | Pass |

## TID30: Submit a public relief request (RR-01)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the public request form on a mobile-sized screen. | Form fits the screen and all fields are usable. | At 375 px the page has no sideways scrolling and every field and button is inside the screen. | Pass |
| 2 | Fill the form and submit. | A reference number is shown. | Reference number RG-2026-00021 was shown. It is stored as Pending with a timestamp. | Pass |
| 3 | Submit the form with no need description. | Error asks for the need description. | Error "Need description is required" was shown and nothing was saved. | Pass |
| 4 | Open the request queue as NGO Administrator. | The request is listed and linked to the nearby incident. | Queue row: RG-2026-00021 Dec 28, 2026, 1:55 AM Near Muzaffargarh bypass Food Medium Pending Flood in Muzaffargarh Not assigned | Pass |

## TID31: Real-time relief request dashboard (RR-05)

Executed 28 December 2026 at 01:55

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the request dashboard. | Counts by status and need type are shown. | Counts shown and equal to the database: Pending 21, In review 0, Assigned 0, Fulfilled 0, Escalated 0, Food 5, Drinking water 4, Shelter 4, Medical help 4, Clothing 4, Something else 0. | Pass |
| 2 | Submit a new public request in another browser. | Pending count goes up by one without refreshing. | Pending went from 21 to 22 within 0.2 s of the request being sent, without a refresh. | Pass |
| 3 | Filter by incident and need type. | Counts and list match the filter. | Counts and list both show the 2 shelter requests of "Flood in Muzaffargarh". | Pass |

## TID32: Assign a relief request (RR-06)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the request and click "Assign". | Status changes to Assigned and the coordinator name is shown. | Status is Assigned. Panel: Assignment Assigned to Ali Raza Verified by Nadia Malik, Dec 28, 2026, 1:56 AM Assignment history Ali Raza, by Nadia Malik, Dec 28, 2026, 1:56 AM | Pass |
| 2 | Check the coordinator's test inbox. | Assignment email has arrived. | The email "Relief request RG-2026-00012 assigned to you" arrived in the local test inbox for ali.raza@testngo.org. | Pass |
| 3 | Try to assign the same request again. | Error "Request is already assigned". | The page no longer offers Assign. Sending the same assignment directly to the API for Sana Iqbal returned 409 "Request is already assigned". **Note:** The page hides the Assign button after assignment, so the error was checked by sending the request directly to the API. | Pass |

## TID33: Search and filter the request queue (RR-09)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Filter by status Pending and need type Food. | Only matching requests are listed. | 5 requests found, all Food and Pending. | Pass |
| 2 | Open a request and go back to the queue. | The filters are still applied. | Opened a request and came back. Both filters were still set and the same 5 rows showed. | Pass |
| 3 | Search by reference number. | The single matching request is shown. | Only RG-2026-00012 was shown. | Pass |

## TID34: View relief request details (RR-10)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the request detail page. | Submission details, location map, status and assigned coordinator are shown. | Submission details, location map with pin, status Assigned, coordinator Ali Raza and the status timeline are shown. | Pass |
| 2 | Check the linked incident link. | The link opens the correct incident. | The link opened "Flood in Muzaffargarh", which is the linked incident. | Pass |
| 3 | Open a request ID that does not exist. | A "Request not found" page is shown. | The "Request not found" page was shown. | Pass |
| Post | Post condition | Page is read-only for roles without edit rights. | The coordinator can read the request and add notes, but has no assignment control (API returns 403). | Pass |

## TID35: Register as a volunteer (VS-01)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open volunteer registration and fill the form. | Registration succeeds and a verification email is sent. | Registration succeeded and the email "Verify your ReliefGrid AI account" arrived in the test inbox. The profile is Unavailable by default. | Pass |
| 2 | Register again with the same email. | Error "Email already registered". | Error "Email already registered" was shown. | Pass |
| 3 | Submit with no skills selected. | Error asks for at least one skill. | Error "Select at least one skill" was shown. | Pass |

## TID36: Set volunteer availability (VS-03)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Switch status to Available. | Status shows Available. | The switch turned on and the status shows Available. | Pass |
| 2 | Search volunteers as NGO Administrator with filter Available. | The volunteer appears in the results. | Hamza Khan is in the Available results. | Pass |
| 3 | Switch status back to Unavailable. | The volunteer no longer appears in Available results. | After switching back to Unavailable, Hamza Khan left the Available results without a refresh. | Pass |

## TID37: Search and filter volunteers (VS-07)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Filter by skill First aid. | Only volunteers with first aid are listed. | 7 volunteers found, all with First aid. | Pass |
| 2 | Add availability filter Available. | List narrows to available first-aid volunteers. | Narrowed to 4 available volunteers with First aid. | Pass |
| 3 | Filter by organization. | Only that organization's volunteers are shown. | Only Test NGO volunteers remain: Ayesha Noor (the skill and availability filters were still on). | Pass |

## TID38: Create and configure a warehouse (WI-01)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open Warehouses and click "New warehouse". | Warehouse form opens. | The New warehouse form opened. | Pass |
| 2 | Enter details and assign a manager. | Warehouse is saved and listed. | Saved and listed: Multan Central Depot road, Multan Central 5,000 units Bilal Ahmed Active Inventory Edit Deactivate | Pass |
| 3 | Create a warehouse with a duplicate name. | Error "Warehouse name already exists". | Error "Warehouse name already exists" was shown and no second warehouse was saved. | Pass |

## TID39: Record stock-in and stock-out (WI-02)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Record a stock-in. | Balance becomes 150. | Stock-in of 50 saved. The page says the balance of Rice 10 kg is now 150 bags. | Pass |
| 2 | Record a stock-out. | Balance becomes 120. | Stock-out of 30 saved. The balance is now 120 bags. | Pass |
| 3 | Record a stock-out larger than the balance. | Error "Not enough stock"; balance stays 120. | Error "Error: Not enough stock. The current balance is 120 bags.". The balance stayed 120. | Pass |
| 4 | Try a stock-out in a warehouse the user does not manage. | Request is rejected as not authorized. | Lahore North is not offered in the form. A direct API request returned 403 "You are not authorized to record stock for this warehouse". Both saved transactions are in the audit log. **Note:** The form does not offer other managers' warehouses, so the refusal was checked by sending the request directly to the API. | Pass |

## TID40: Real-time inventory dashboard (WI-03)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the inventory dashboard. | Stock levels for both warehouses are shown with indicators. | Both warehouses are shown with indicators. ITM-0001 Rice 10 kg Food Multan Central 120 bags In Stock No expiry Dec 28, 2026, 1:56 AM / ITM-0001 Rice 10 kg Food Lahore North 40 bags Low Stock No expiry Dec 28, 2026, 1:56 AM | Pass |
| 2 | Record a stock-out in another tab. | Dashboard level drops by 20 without refreshing. | The first tab went from 120 to 100 bags 0.2 s after the entry was confirmed, without a refresh. | Pass |
| 3 | Switch the warehouse filter. | Only that warehouse's stock is shown. | Only the Lahore North stock was shown. | Pass |

## TID41: Search items with auto-suggest (WI-07)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Type the first letters of an item name. | Suggestions include Rice 10 kg. | Suggestions: Rice 10 kg ITM-0001 Multan Central: 100 · Lahore North: 40 / Rice 25 kg ITM-0002 Not in stock | Pass |
| 2 | Type an item code. | The matching item is suggested. | One suggestion: Children’s clothing set ITM-0042 Not in stock | Pass |
| 3 | Type text with no match. | "No items found" is shown. | "No items found" was shown. | Pass |

## TID42: View item transaction history (WI-08)

Executed 28 December 2026 at 01:56

| Step | Test step | Expected | Actual result | Status |
|---|---|---|---|---|
| 1 | Open the item history. | All transactions are listed with type, quantity, user and time. | All 7 transactions are listed with type, quantity, user and time. | Pass |
| 2 | Apply a date filter. | Only transactions in that range are shown. | Only the two transactions of 26 and 28 November were shown. | Pass |
| 3 | Click "Export CSV". | A CSV file with the filtered rows downloads. | ITM-0001-history.csv downloaded with a header and the same 2 rows. | Pass |

