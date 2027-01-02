# Decisions

Every important choice, with the reason, so nobody has to ask "why did we do it this way?".
Newest first. A changed decision is not deleted: a new entry is added that replaces it.

| Date | Decision | Reason |
|---|---|---|
| 2-1-27 | A vendor code is optional; with no code the full name is shown in its place everywhere. | Codes are not final yet; work must not wait for them. |
| 2-1-27 | Several masters are saved all or none; several samples are created one after another, and a refused one does not undo the ones before it. | A sample is complete on its own and its number is already given; masters are one simple list. |
| 2-1-27 | Everyone who can see a PO or a sample can add a follow-up; notes are only added; authority All removes a wrong one. | Nihal's word. A history that cannot be edited can be trusted. |
| 2-1-27 | When to call again comes from the newest note only: a newer note without a date clears the older date. | The newest talk with the vendor is what counts. |
| 1-1-27 | A vendor with no process ticked is offered for every process; a vendor with processes ticked is offered (and accepted by the database) only for those. In-house or out-house is optional. | Nobody is blocked while the Vendors master is being filled in. |
| 1-1-27 | Sending both pieces makes two separate entries, one per piece. | Each piece is received back, corrected and tracked on its own, as before. |
| 1 Jan 2027 | The first wash type on a sending to a wash can be several; the second stays one | Nihal: "in sample process send, in the wash type make the 1st one multi selection" |
| 31 Dec 2026 | Everything users create in the masters is stored in capitals, person names too | Nihal: "all the master should store in caps like fabric names or tags or others that the users are creating... make this as a rule"; person names: "yes" |
| 31 Dec 2026 | Names added in a tick list with commas are split into separate names | Nihal: "when in add new checkboxes we are adding something with commas they should be splitted... make this as a rule too" |
| 31 Dec 2026 | Built-in names (departments, the role Designer, the designation CAD master) stay as they are | The app finds them by name and does not let them be renamed; Claude's choice, told to Nihal |
| 31 Dec 2026 | Every popup form takes the modern layout of the approved mock | Nihal: "this type of layout is cumbersome... can you make modern layout", then "yeah good, and make this layout in every popping form" |
| 30 Dec 2026 | The PO form shows its live figures as clear labels: needed for the lot, pieces covered, extra or short, and what the whole PO covers | Nihal: "in label it should show how much qty is required for that qty and how much pcs is possible", "i want more clearly" |
| 30 Dec 2026 | Mark completed STAGE is one sign: circle while both pieces are pending, triangle when only the 2nd is | Nihal: "only one symbol...not two", then "use something circle for both pending and triangle for 2nd pending only" |
| 30 Dec 2026 | Rejected samples (initial No or final No) are not shown on the work tabs of Samples; one with a piece at a vendor stays on Process until received | Nihal: "for every screen that needed to be updated in samples, dont show the rejected". The Process exception is kept so a piece that is out is not forgotten |
| 30 Dec 2026 | The designer can mark pieces completed, for their own samples only; opening again stays with authority All | Nihal: "give mark completed permission too to designer". Own samples only is Claude's reading, in line with everything else a designer may do |
| 30 Dec 2026 | Success messages everywhere, with context, in very few words: 3 to 5, at most 8 to 10 | Nihal: "try to give success messege with context everywhere possible", then "messege in very fiew word, 3-5 words max 8-10 words" |
| 30 Dec 2026 | The message is one strip on top of the screen that goes by itself after 8 seconds | Claude's choice: many saves happen inside an open bar or box, where a line on top of the page is out of sight; a strip that stayed would cover the screen on a phone |
| 30 Dec 2026 | People with authority All are in the designer list | Nihal: "show the all permission holder names in designer name list" |
| 30 Dec 2026 | Bulk design numbers have no tick boxes and no suggested run: the number is typed in the row, and only filled rows are saved | Nihal, after seeing the first version: "remove the tickboxes, and make the deisgn number type directly and submit only the row which has design number filled". This replaces the run of next free numbers chosen earlier the same day |
| 30 Dec 2026 | Design numbers can be assigned in bulk by authority All, to every non-rejected sample with no design number, regardless of its stage | Nihal: "make a bulk d no aassign system within design number screen, for all authority, and for all non rejected samples with no design number regerdless the stage". This sets aside, for this one action, the rule that a design number comes only after the final approval Yes |
| 30 Dec 2026 | Bulk numbers are the next free ones in a run in sample number order, each changeable before saving | Nihal chose option 1 |
| 30 Dec 2026 | Not rejected means: not closed by an initial approval No, and final approval not No. A sample numbered in bulk stays at its stage; the wishlist still waits for the final approval. All numbers of one press are saved together or none | Claude's reading, said to Nihal before building and not objected to; all-or-none so a half-done run never has to be worked out afterwards |
| 29 Dec 2026 | On a computer the Maybe remark strip shows on the Maybe tab only | Nihal: "in maybe screen, add banner of what asked in pc view too". Keeping it off the other computer lists is Claude's reading of "in maybe screen": there the bars stay one row |
| 29 Dec 2026 | Back is a button beside the screen name plus Alt + B | Nihal chose option 1 ("add a shortcut for returning to prev screen") |
| 29 Dec 2026 | Screens keep what was read while the app is open and refresh in the background; tabs show … while reading | Nihal: "why it is taking longer for loading, in starting all the screens shows 0 then loads after some time". Claude's proposal; a screen may show data a few seconds old until its refresh lands, and the database still refuses anything that is no longer allowed |
| 29 Dec 2026 | A wishlist entry is given to a CAD master: department CAD with designation CAD master; the pick-list shows each one's pending tasks | Nihal: "add cad masters name in wishlist creation, the cad masters are users department cad, designation cad master... show pending tasks in each of them in dropdown" |
| 29 Dec 2026 | A pending task of a CAD master is a wishlist item given to them that has no drawing of its size and ratio yet. The CAD master is required on a new entry; old entries stay blank; authority All can change it | Claude's proposals, each confirmed by Nihal ("yes") |
| 29 Dec 2026 | The CAD master is not asked for while no CAD master exists | Claude's choice, said to Nihal: the designation did not exist yet, and the live wishlist must not be blocked |
| 29 Dec 2026 | The designer marks fabric and accessory lines Primary or Secondary, and the material lists offer the marked ones as chips in the look of the CAD accessory chips, with the vendor code | Nihal: "add primary or secondary fields in designers fabric and accessory", "should show the chips as adding from cad" with a picture of the CAD accessory box; "yes" to the vendor code on the chip |
| 29 Dec 2026 | The Primary or Secondary mark is optional, and an unmarked line is not suggested | Claude's choice, said to Nihal: existing samples and sample creation must not be blocked |
| 29 Dec 2026 | The Samples lists show only samples created in the last 4 months or still ongoing; search finds the older ones for everybody, and only authority All has the Show older samples tick | Nihal: "make the list only display the items created in last 4 months or which are ongoing", "both but switch is for... all permission holder" |
| 29 Dec 2026 | Ongoing means: a piece not completed, or no final approval yet, or approved and no design number yet. A closed sample is not ongoing; a sample with no creation date counts as older; the rule goes by creation date | The three conditions were Claude's proposal, confirmed by Nihal ("yes"). The closed-sample exception is Claude's: nothing can be done on a closed sample, so it would otherwise stay listed for ever. The two date points were said to Nihal and not objected to |
| 29 Dec 2026 | This is a fixed 4-month rule in the screen, not the "working range" master | The master stays parked until Nihal asks; he asked only for this rule |
| 29 Dec 2026 | The signs of the sample bar are new entries in the Symbols master, changeable like the others | Nihal chose option 1 over fixed signs |
| 29 Dec 2026 | The Old and Pre-approved marks are taken off the bar; a not-given approval shows as a dash, not a sign | Nihal: "remove the pre approved and old design from the front view". The dash is Claude's choice: the list already shows an empty field that way |
| 29 Dec 2026 | Completing a piece offers its picture in the same box, optional; the picture is saved first and then the piece is completed | Nihal: "if want to update then update directly from there so our work get efficient". The order is Claude's: if the picture cannot be saved the piece is not completed without the person knowing |
| 29 Dec 2026 | Fill fabric is offered on every drawing in a Material lists bar, also one not in use | Nihal: "make option to add fabric list for the cad from the material list cad drawing" |
| 29 Dec 2026 | A final approval can be changed back to initial by the people who approve, at any time, also after a design number or wishlist; everything the sample has stays and work carries on | Nihal: "final approval can be changed to initial", "also after", "any time", "carry on as usual", "people who approve". This replaces, for this one action, the rule that a final approval is locked once the sample has a design number or is in the wishlist |
| 29 Dec 2026 | Changing back also works on a final approval No; a sample final approved directly gets an initial approval Yes in the name of the person changing it back; old designs and pre-approved samples are left out | Claude's three assumptions, each confirmed by Nihal ("yes") |
| 29 Dec 2026 | A sample changed back stays with the CAD team and can still get wishlist repeats; a first wishlist entry and a new design number wait for the final approval again | Claude's reading of "carry on as usual": what exists goes on, what only a final approval opens waits |
| 29 Dec 2026 | No separate Library screen: the Material lists screen does that work, as bars with the drawings and lists inside | Nihal first asked for a library screen per design, then: "material list would do the work, no need for library", and approved the mock ("ok thats good") |
| 29 Dec 2026 | Raise all POs: one section per vendor, design details and changeable wishlist qty on top, a section can be removed to raise later, a separate WhatsApp message for each vendor | Nihal: "there should be a raise all po button... multiple section for each of the vendors... changable qty and the items should recalculate and we can remove any section", "separate whatsapp messege for each vendors" |
| 29 Dec 2026 | A material marked Not required stays on its list, greyed out | Nihal: "it should be there inactively because when we add our inventory we can select from there" |
| 29 Dec 2026 | An empty list can be copied from the earlier item of the design, as a draft that can be changed before saving | Nihal: "for 5, copy but can change before save" |
| 29 Dec 2026 | All four lists can be filled and confirmed at any time and show on their pending tabs from the start; only the PO waits for a primary fabric. The CAD accessory list can be set up from Material lists. A PO takes the confirmed list as it is (no Edit of the list from the PO) | Claude's suggestions 3 to 5, taken by Nihal: "all four". The Edit button on PO rows of 29 Nov 2026 is given up for this |
| 29 Dec 2026 | Only the drawing in use can be changed inside a bar; another drawing is taken with "Use this drawing instead" until something of the one in use is ordered | Claude's choice, shown in the mock and said to Nihal: one fabric list comes from one drawing (rule of 27 Nov 2026) |
| 29 Dec 2026 | Raise all raises the POs one after the other; if a later one is refused, the earlier ones stay raised and are shown with the refusal | Claude's choice: the database raises one PO at a time, and a raised PO must never be hidden from the person |
| 29 Dec 2026 | Multi-company is wanted for real companies, the way the previous FMS does it (one database, company stamp on every entry), but is kept as a future note for now | Nihal: "with real companies", then "keep this as future note... first need a few changes in existing" |
| 28 Dec 2026 | The Samples screen shows the sample number without its series prefix, and has a SERIES column hidden to start with | Nihal: "add a col for series which should be initially hidden, and show sample number as numbers" |
| 28 Dec 2026 | Only the prefix of the sample's own series is taken off; SW-511 keeps its SW- | Claude's choice: taking every prefix off would show SW-511 and old sample 511 as the same number in the app, where people act on it. Only the Samples screen is changed; other screens keep the full number |
| 26 Dec 2026 | The Maybe remark is shown at the foot of the phone bar of a sample, only while the sample waits on that Maybe | Nihal: "add a banner below in mobile view to show the maybe remarks". Showing only the latest Maybe, and saying so when no remark was written, are Claude's choices |
| 26 Dec 2026 | The Maybe tab lists a sample only while its latest initial approval is Maybe and it has no final approval | Nihal: "make a view in the sample to view the maybe ones only". Reading "maybe ones" as the ones waiting on changes right now, not every sample that ever had a Maybe (that count is the CHANGES REQUESTED column) is Claude's choice |
| 25 Dec 2026 | Long lists are read in full by the app, a part at a time, instead of raising the 1,000-row limit in the Supabase dashboard | The limit can be reset by anyone in the dashboard and the app would silently lose rows again; reading in parts works whatever the limit is |
| 25 Dec 2026 | A running sample may be imported with any designer name; unknown names are added as inactive people | Nihal: "yes" to accepting the names of designers who have left for the 109 rows without a design number |
| 25 Dec 2026 | A running sample may be imported with a blank collection | Nihal: "where collection is blank let it be blank, can be changed manually later" |
| 25 Dec 2026 | N/A in DESIGNER of the old designs file means blank | Nihal: "n/a in designer treat as blank" |
| 22 Dec 2026 | SL NO is always a continuous count: highest plus one on a new entry, and later entries move up when one is deleted | Nihal: "why the sl is 18 aftrer 8, please fix everywhere these are happening". So SL NO is a position in the list, not a permanent identity of an entry; nothing in the system refers to an entry by its SL NO |
| 19 Dec 2026 | Pre-approved samples: a tick on the New sample form, authority All only | Nihal: wants the same as the pre-approved option of his earlier app, "dont need any sample steps upto apporval" but design number, fabric, accessory and remarks are needed. Who may tick: "full" |
| 19 Dec 2026 | The design number is suggested (next free number) and can be typed, for pre-approved and for normal samples | Nihal: "make deisngn number default suggestion the next but can assign manually"; same for normal samples: "yes" |
| 19 Dec 2026 | A pre-approved sample is saved with both pieces completed, and is not listed as waiting for pictures | Claude's choice, told to Nihal: otherwise it would sit in the Process, Mark completed and Images lists for steps it is meant to skip |
| 18 Dec 2026 | Edit is a gear sign on every screen, not the word | Nihal: "make the gear button in the app too, in place of edit". One sign for one action everywhere; the picture editor's Edit stays a word since it is a different action |
| 18 Dec 2026 | On a phone the tabs of a screen are one button that opens the list of tabs, not a row that slides sideways | Nihal: "the screen name chips are taking too much space in mobile view". One line whatever the number of tabs (Masters has over twenty), with every count still one tap away. The way of doing it is Claude's choice |
| 18 Dec 2026 | Take photo is its own button beside Choose picture, on touch devices only | Nihal: "camera option is not there while uploading image". A separate button opens the camera for certain on every phone, and the file button keeps working as before |
| 17 Dec 2026 | A person opening a link they have no access for gets a plain line saying so; the screen still opens and shows only what is theirs | Nihal asked what happens, then: "yeah give a plain message". Where and how it is worded is Claude's choice |
| 17 Dec 2026 | Old designs come in as real approved designs, not as a look-up list | Nihal: "i want 2, so that we can create wishlist" |
| 17 Dec 2026 | Old sample and design numbers are kept as typed, letters allowed; Nihal sees to it that they do not clash; new numbers skip a taken one | Nihal: "would have alphanumeric because at that time it was not maintained properly", "sample creation would take care of that number" |
| 17 Dec 2026 | Every row has a sample number; a row without a design number is a sample still under process and comes in as a running sample | Nihal: "i will fill the sample number then", "it is just under process whose design number is still not assigned" |
| 17 Dec 2026 | The file carries the approval (Full = final Yes, Partial = initial Yes) and the two pieces done for running samples | Nihal: "i will share the approved status too, full or partial"; the reading and the piece columns confirmed with "yes" |
| 17 Dec 2026 | Missing designers are added as inactive people with no sign-in; missing components, product types and collections are added to their masters before the row is imported | Nihal: "yes"; "if any of these is not in master then please first add those in master and then import" (components by the same rule, told to him in the plan) |
| 17 Dec 2026 | All the pictures a design has are loaded, in the usual order; an old design may have only a photoshoot picture | Nihal: "please maintain the hierarchy, because some of older designs have only photoshoot images" |
| 17 Dec 2026 | Brand is a BRAND column naming a series from Numbering | Confirmed by Nihal with "yes" |
| 17 Dec 2026 | Lists draw 200 rows at a time instead of everything | With 5,000 old designs the Samples screen took about 7 seconds to open and to search. Claude's choice after measuring; it is not the "working range" master, which is still not built |
| 16 Dec 2026 | In the Sample Export tab, SUB CATEGORY is the number of pieces and the photo columns hold plain links | Nihal: "sub category is no of pcs", "we see the images in our google sheet using image() so create the link only" |
| 16 Dec 2026 | Times used of a Mumbai sample is counted over every sample, and everyone sees the same number with the sample numbers | Nihal: "add how many time used, so we can check". A count of only the samples a person can open would differ from person to person. Claude's reading of where and how; not asked |
| 16 Dec 2026 | A picture link in an import is copied into the app's file store; the link itself is not kept | Nihal chose this (option 1) over showing the picture from Google each time: the picture keeps working if the Drive file is removed or un-shared, and works everywhere a picture works |
| 16 Dec 2026 | A row whose picture cannot be fetched is not imported | Import only adds rows, so a row saved without its picture could not get it from a second import; left out, the link can be put right and the file imported again. Told to Nihal with the plan |
| 16 Dec 2026 | The picture fetcher on Supabase answers only authority All and only Google picture and Drive links | It must not become a way to make Supabase fetch any address for anybody. Claude's choice |
| 16 Dec 2026 | A sample can take earlier samples as references, searched by sample number or design number, in the same box as the Mumbai samples | Nihal: "the reference can be taken from previous samples too, so can search design number, sample number and mumbai sample all there" |
| 16 Dec 2026 | The list called References in Masters is the Mumbai samples and is named so | Nihal: the Mumbai samples are "same" as the References list; "call mumbai samples not bombay sample" |
| 16 Dec 2026 | Any sample can be picked as a reference, also a closed one and another designer's; the person picking sees only its number, design number and picture. A sample cannot be its own reference | Put to Nihal in the plan before building; he answered "yes sure" |
| 16 Dec 2026 | Earlier samples means samples made in this system; old samples kept in other sheets are not brought in | Nihal asked for the other sheet not to be read; the plan built only on samples made here was confirmed |
| 16 Dec 2026 | In the References box the small pictures show only once the list is down to 40 choices | Each picture is fetched on its own; a long list of samples would ask for hundreds at once. Claude's choice, not asked |
| 16 Dec 2026 | The system is live from 16 Dec 2026; everything entered before was trial data and was cleared, masters included; only people, sign-ins, departments, roles and settings were kept | Nihal: "clear all the data except user... we are starting this from today as live system"; asked about the masters, he answered "clear" |
| 16 Dec 2026 | Numbering starts again from the starting numbers (LB-3000, PO-501) instead of carrying on from the trial | A live system should not begin at LB-3010 and PO-509 with the earlier numbers missing; told to Nihal with the plan |
| 16 Dec 2026 | A copy of the cleared data is kept inside the database, not as files on the computer | Clearing cannot be undone; a copy in the database is exact and can be put back list by list. Claude's working space could not download files to the computer |
| 15 Dec 2026 | The Supabase project is hosted in an organisation Nihal does not own; it was moved by transfer, not by making a copy | It had to be hosted outside his own account. A transfer keeps the address, keys and data, so nothing in the app changes and development goes on as before |
| 9 Dec 2026 | The file store is open to anyone who has a file's link, so pictures open from the Google Sheet with no sign-in | Nihal chose direct links (option 2) over links that open inside the app, and confirmed after being told it also covers voice notes and remark attachments and has no expiry |
| 9 Dec 2026 | Every tab of the Google Sheet copy: Merriweather, size 10, centred both ways, wrapped, heading row bold italic size 12 | Nihal's instruction for the sheet |
| 9 Dec 2026 | The Google Sheet copy is updated with every schema change, as part of the same change | Nihal: "as we changing the schema you positively update the script" |
| 9 Dec 2026 | The Google Sheet reads through one key that can only read the copy, not through the database's master key | The sheet is shared with the team; a key in a script must not be able to change or see anything else |
| 9 Dec 2026 | The copy is one way: sheet edits never come back to the app | One place where work is done; the sheet is for looking, filtering and sharing |
| 9 Dec 2026 | Six default promise days, one per kind of PO, 7 to begin with | Nihal chose six (option 1): "different promise days may be set for all the po types" |
| 9 Dec 2026 | A wash is any process with "wash" in its name | Nihal chose this (option 2) over a tick box on the process |
| 9 Dec 2026 | First wash type required, second optional; anyone who may send the sample can add a wash type | Put to Nihal as the plan with the wash change; not objected to |
| 4 Dec 2026 | A PO never mixes primary and secondary materials | Nihal chose this (option 3) so the Primary and Secondary parts of the PO screens are clean |
| 4 Dec 2026 | Open orders have their own tab on the PO screens | An open order is not tied to a list, so it is neither primary nor secondary |
| 4 Dec 2026 | Dates are shown as D-M-YY everywhere | Nihal: "date should be D-M-YY format everywhere" |
| 4 Dec 2026 | Material lists show one sign per list in place of status and progress columns | Nihal: "two headers can be combined in one if we use symbol and tooltip" |
| 4 Dec 2026 | Work tabs of Samples are bars without designer, product type and collection; an opened bar shows the whole sample | Nihal: those three are not needed initially, "make them accordion style too"; the whole sample inside keeps it the same as All samples |
| 4 Dec 2026 | Wishlist as bars with signs for ordering and receiving of each list; signs and colours kept in a Symbols master | Nihal: accordion style, symbols "in master with color picker", "make both options" (symbol and colour both changeable) |
| 4 Dec 2026 | The signs are plain signs (✔ ■ ◯ ✖ —), not picture emoji | A picture emoji keeps its own colours, so the colour picked in the master would not show |
| 4 Dec 2026 | A sample whose CAD accessory list is marked not required shows No on the bar | Nihal asked for Yes or No only; the reason shows on hover and inside the bar |
| 3 Dec 2026 | The secondary fabric is shown in the primary fabric list for viewing only | Nihal: "only for viewing" |
| 3 Dec 2026 | The other lists wait for at least one primary fabric to be ordered, not for the whole primary fabric list; applied to the accessory lists as well as the secondary fabric | Nihal: "the po cannot be raised until one of the primary fabric is not ordered"; widening to accessories told to him, not asked |
| 3 Dec 2026 | Updated renamed Confirmed; Part PO raised for a partly ordered list | Nihal asked what Updated means and for "part po raised" |
| 3 Dec 2026 | Colour specific accessories follow Base or Neutral only; a neutral colour is named; existing Alternate ones become Base | Nihal: "remove the alternate color dropdown, only neutral and base", "in neutral we have to specify the color name", "change them to base" |
| 3 Dec 2026 | Instructions go behind an i button; live information (errors, warnings, counts, empty states) stays visible | Nihal: "remove the label texts everywhere… keep i button for information text"; the split confirmed with "yes" |
| 30 Nov 2026 | Material lists open as a short list; details show on click; vendor and rate stay on the line | Nihal: "should be like grocery list when opened first time, details should show when clicked", "vendor and rate stay" |
| 30 Nov 2026 | A wishlist quantity that is not full sets is raised to the next full set by itself, not refused; existing items are left alone | Nihal: "automatic set to nearest rounded up set"; confirmed with "ok" |
| 29 Nov 2026 | When a drawing changes after its fabric list was saved, the list shows "The drawing has changed" and a person presses Update from drawing; nothing is overwritten by itself | Nihal: "it show drawing has changed" |
| 29 Nov 2026 | The wishlist quantity changed on a PO changes the wishlist item itself, for all its lists | Nihal: "yes, it should change" |
| 29 Nov 2026 | All POs from lists use the short list style; the pieces a qty covers is shown as a short "≈ 466 pcs" | Nihal: "all pos", "just qty" |
| 29 Nov 2026 | The WhatsApp message follows Nihal's PO slip; LOT NO is left out because the lot number is given at receiving; Paina is added after Fold | Told to Nihal while confirming; he did not object |
| 29 Nov 2026 | For primary accessories the vendor is chosen on the PO, since the CAD list has no vendor | Needed for the PO to open in one go; not asked of Nihal |
| 29 Nov 2026 | A CAD drawing has a name that need not be unique; older drawings stay without one until edited | Nihal: "each cad drawing need names but not neccessary to be unique"; "yes" to old ones showing their number |
| 29 Nov 2026 | Older references stay blank for Physical piece / Concept only | Nihal: "let then as blank" |
| 29 Nov 2026 | Primary accessories are sorted most used first, references least used first; the count is of different designs or samples | Nihal: "sorting should be ascending because we tend to use new references" |
| 28 Nov 2026 | Process remarks are kept apart from the normal remarks of a sample, each tagged to departments and processes, and hold text, voice and pictures | Nihal: "its like we normal remarks but tagged to departments and processes", needed for production |
| 28 Nov 2026 | The people who work on a sample write its process remarks; everyone who can see the sample reads them | Suggested to Nihal with the build; not yet confirmed by him |
| 28 Nov 2026 | A voice note is at most 90 seconds everywhere, no limit for authority All; the recording stops by itself and is kept. Checked on the screen only | Nihal: "everywhere voice present the max length is 90s except all permission holder" |
| 28 Nov 2026 | Secondary fabric is Not required by itself when the drawing has no secondary fabric row; primary accessory and secondary accessory need someone to say so (CAD team on the CAD list; sample people on the material list) | Nihal: some CADs have no secondary fabric and some designs no primary accessory; "add a not required there too". An empty accessory list alone cannot tell "none needed" from "not added yet" |
| 28 Nov 2026 | A by-product is entered as item, metres of cloth, pieces made from it and pieces per garment; its cloth is added to the row's fabric before the tolerance | Nihal: "abc item in x mtr there are y pcs made", and "include how many pcs too per garment" |
| 28 Nov 2026 | Send to CAD is its own simple step beside initial and final approval, not a choice inside the initial approval (replaces the first version built the same day). It lets CAD make the drawing and primary accessory list before final approval; wishlist and design number still wait | Nihal: "with initial approve and final approve... i want a third, make it simple send to cad, for what is not final approved but needs cad drawing" |
| 28 Nov 2026 | The secondary accessory tick list offers the whole accessories master | Nihal: "whole" |
| 28 Nov 2026 | Sums are worked out when the box is left or Enter is pressed, not on every key | A half-typed sum (5+) must not turn into a number while it is being typed |
| 28 Nov 2026 | The same accessory can be on a primary accessory list more than once, added with "Add accessory" | Nihal: it is needed at times, also for an accessory not in the ticked list |
| 28 Nov 2026 | Primary accessories have their own master screen, but are kept in the one accessories list with a primary mark and a default unit | Nihal wanted the master separate; one underlying list keeps material lists, POs and receiving working and avoids a name being in the system twice |
| 28 Nov 2026 | "Details pending" is worked out, not ticked: an accessory whose table is left empty is pending; once anything is typed it must be complete | No extra tick to forget; the marker always matches what is filled |
| 28 Nov 2026 | The 2nd sample can be marked completed only after the 1st; reopening goes the other way round | Nihal's rule; the reopen order keeps the two in step |
| 28 Nov 2026 | No. of pcs in layer on a CAD row starts as the pcs in a set of the CAD's size and ratio (22-38 1:1 = 9) and can be typed over | Nihal confirmed the number is the total pieces of one set |
| 28 Nov 2026 | Colour follows: Base, Alternate or Neutral colour | Nihal asked for Neutral as a third choice |
| 27 Nov 2026 | PO qty stays "one number is for every colour" (the 25 Nov rule stands). What changed: the form fills the Qty box with what is needed divided by the colours, each share rounded up to the next 5, until a qty is typed (corrects the entry below, which changed the meaning of the box) | Nihal: "qty is not changing" - he expects the Qty box itself to change when colours are added |
| 27 Nov 2026 | PO qty: one number is the total of the line, divided equally between the colours with each share rounded up to the next 5; numbers joined with + override it (replaces the 25 Nov rule that one number is for every colour) | Nihal: the total must stay the same when colours are added; "round up in 5s". The required quantity is for all colours together |
| 27 Nov 2026 | A CAD stays in Fabric pending until every row has fabric, vendor and rate (before: fabric only) | Nihal confirmed; he wants to see CADs whose fabric details are started but not complete |
| 27 Nov 2026 | A fabric material list takes its rows from one drawing only, chosen in a dropdown; the secondary fabric list uses the same drawing as the primary (narrows "all together": every CAD of the size still counts as a drawing of the item, but only one feeds the fabric lists) | Nihal: each drawing contains the complete fabric list, so combining them would cause trouble; "same as primary" |
| 27 Nov 2026 | A wishlist item uses every CAD of the same sample, size and ratio, all together, with no assigning (replaces the 25 Nov rule that a CAD must be assigned) | Nihal: "should fetch their respective drawings, no need to assign further"; "all together" |
| 27 Nov 2026 | A CAD or wishlist item keeps its size and ratio once a material list exists for it (replaces "once assigned") | With no assigning, the material list is the first thing that depends on the size |
| 27 Nov 2026 | An approved sample with no wishlist item leaves Pending drawing once it has its first CAD | Nihal agreed; a wishlist item added later still shows until a CAD is assigned to it |
| 27 Nov 2026 | A CAD's used counter counts wishlist items whose fabric material list was made from it, each once | Shows how many times a drawing has been used |
| 25 Nov 2026 | The CAD department can see every sample, like Management | They must see approved samples and their pictures to make CADs |
| 25 Nov 2026 | A CAD and a wishlist item keep their size and ratio once they are assigned to each other | A CAD is drawn for one size and ratio; changing either side would break the match |
| 25 Nov 2026 | CADs are numbered per sample: SAMPLE NO-CAD-1, -2 ... | Nihal gave no numbering; a sample can have several CADs and versions |
| 25 Nov 2026 | Number of pieces for Length and Dimension is only on the primary accessory list; the sampling draft stays as it is | Nihal's answer |
| 25 Nov 2026 | Accessory qty on the primary list is for one garment piece and can be split by groups of sizes that follow one another | Nihal's chain example: 22-24 6 inch, 26-30 8 inch, 32-38 10 inch |
| 25 Nov 2026 | The fabric, vendor and rate of CAD rows are filled by the people who can add images to the sample, not by the CAD department | Nihal's answer |
| 25 Nov 2026 | CADs and primary accessory lists are made by department CAD (a fixed name) and authority All | Nihal: "the cad department updates the cad drawing and the primary accessory" |
| 25 Nov 2026 | Particulars of a CAD row come from the names used before, with new ones added on the spot | Nihal's answer |
| 25 Nov 2026 | One assigned CAD is enough for a wishlist item; a drawing for every fabric is not required | Nihal's answer |
| 25 Nov 2026 | Once a sample is in the wishlist its final approval cannot be changed from Yes | Production is planned on it |
| 25 Nov 2026 | A wishlist entry can be corrected only by authority All and is never deleted | Same pattern as the rest of the system; Nihal did not say otherwise, so open to change |
| 25 Nov 2026 | A quantity that is not a whole number of sets is allowed; the screen points it out | Nihal gave the quantity in pieces and set no rule that it must fill whole sets |
| 25 Nov 2026 | The master keeps the pieces in a set for each size and ratio | Lets the screens show sets for a quantity; the numbers are Nihal's (9, 13, 14, 5, 4) |
| 25 Nov 2026 | Size and ratio are one master, one row per combination; "1:0" is simply size 22-30 | Nihal: ratio applies only to 22-38, with 1:1, 1:2 and 2:1, more to be added from the master |
| 25 Nov 2026 | Wishlist entries are added by the people who approve samples | Nihal's answer |
| 25 Nov 2026 | Wishlist quantity is in pieces | Nihal's answer |
| 25 Nov 2026 | Assigning a design number asks for confirmation first | The number is used up and cannot be taken back; Nihal asked only that a click gives the next number, so this is open to change |
| 25 Nov 2026 | A design number is given by the same people who update a sample's images | Nihal described the screen as "like image update"; who exactly was not stated, so this is open to change |
| 25 Nov 2026 | Once a sample has a design number its final approval cannot be changed from Yes | Production refers to the design number, so the approval behind it must stand |
| 25 Nov 2026 | Design numbers are plain numbers from one series, with the starting number set by authority All in Numbering | Nihal: "same series for now", "keep it plain"; he did not give a starting number |
| 25 Nov 2026 | Dimension is entered as length and breadth in inches | Nihal gave inches for Length and "length * breadth" for Dimension; the unit for Dimension is assumed |
| 25 Nov 2026 | Accessory status is Pending (no line) or Added | Accessory lines are not tied to components, so there is no "all components covered" rule as for fabric |
| 25 Nov 2026 | Accessory vendors are their own master, separate from fabric vendors | Nihal's answer |
| 25 Nov 2026 | Every work tab of the Samples screen shows one row per sample. Process and Mark completed show both pieces on that row; the piece is chosen when sending, and by its own button when completing | Nihal's instruction; replaces the one-row-per-piece layout of 24 Nov |
| 24 Nov 2026 | The fabric list of a closed sample cannot be changed, also not by authority All through the edit form | "Everything stops" on a closed sample |
| 25 Nov 2026 | Fabrics tab shows one row per sample with a status: Pending (no fabric), Incomplete (a component has no fabric), Completed (every component has one). Completed samples stay listed; the tab's number counts those not Completed. Replaces the one-row-per-fabric layout of 24 Nov | Nihal's instruction |
| 25 Nov 2026 | A fabric line with no component picked does not count for any component | The status asks whether each component has a fabric, so the line must say which component it is for |
| 24 Nov 2026 | A fabric line needs only the fabric name; components, vendor code and rate may stay empty | Nihal: all are optional at creation and can be filled later |
| 24 Nov 2026 | Fabric names are their own list (Fabrics master), filled as names are typed on samples | "Dropdown from previous, also add new instantly"; a list lets a wrong name be corrected or switched off in one place |
| 24 Nov 2026 | Fabric vendors are a separate master from the process Vendors, and samples show only the vendor code | Nihal: vendor name and vendor code in a fabric vendor master, "we use vendor codes everywhere" |
| 24 Nov 2026 | The fabric list is changed by the same people who update a sample's images | Nihal's answer |
| 24 Nov 2026 | The existing series LB was given the name "LB" until it is renamed | Every series needs a name; Nihal can change it in Numbering at any time |
| 24 Nov 2026 | A series name is required, used once, and stays editable after the series has given out numbers | The name is only a label on the sample form; the prefix and numbers are what must never change |
| 24 Nov 2026 | The picture already uploaded on sample LB-3001 became the picture of its reference "MUMBAI SAMPLES" | Nothing is lost when the picture moves from the sample to the reference; it can be replaced in Masters |
| 24 Nov 2026 | A tag typed on the sample form is added to the Tags list only when the sample is saved, by whoever may save the sample | No stray tags from forms that were cancelled; Nihal: tags "can be added instantly" |
| 24 Nov 2026 | Tags are kept without the # sign and compared ignoring capitals; the screens show the # | "#Summer", "summer" and "SUMMER" are one tag |
| 24 Nov 2026 | References are added only in Masters (authority All), never from the sample form | Nihal: "can't add reference" |
| 24 Nov 2026 | A reference's picture lives in Masters; a sample can have several references and has no reference picture of its own | Nihal: the picture should be fetched directly while creating a sample |
| 24 Nov 2026 | On a closed sample, a piece that is already at a vendor can still be received back | Otherwise the piece would show "At vendor" for ever. Everything else stops, as Nihal asked |
| 24 Nov 2026 | A closed sample stops everything for everyone, authority All included; it is reopened only by authority All changing the No | One clear way to reopen, and it leaves a record in the approval history |
| 24 Nov 2026 | An initial approval of No closes the sample: no final approval, and all further work stops | Nihal: "everything stops" |
| 24 Nov 2026 | Initial approval can be repeated only while the latest one is Maybe; Yes settles it | Maybe is "changes requested"; after Yes the next step is the final approval |
| 24 Nov 2026 | "Changes requested" is the number of initial approval rounds that were Maybe | Nihal wants to see how many times changes were requested |
| 24 Nov 2026 | "1st approval" renamed "initial approval" (replaces the earlier name) | Nihal's wording |
| 24 Nov 2026 | A work tab lists only items the signed-in person may act on, and is hidden from people who can never use it | Nobody sees a list of work that is not theirs |
| 24 Nov 2026 | The Process tab has one row per piece that is not completed; when a piece is out in two processes, Receive asks which one came back | Send and receive in one place, as Nihal asked |
| 24 Nov 2026 | Samples screen has a tab per activity; send and receive share one tab, 1st and final approval share one tab; each tab shows only eligible items | Nihal's instruction |
| 24 Nov 2026 | Every approval given or changed is kept in a history | An approval can be changed by authority All, and the earlier decision must not be lost |
| 24 Nov 2026 | Department "Management" is created by the system and cannot be renamed or switched inactive | The approval rule and "sees every sample" depend on it |
| 24 Nov 2026 | People in Management can see every sample | They approve any sample |
| 24 Nov 2026 | After a final approval, a 1st approval can no longer be added | The final decision makes the first one pointless |
| 24 Nov 2026 | Approval has no precondition and is for the sample as a whole | Nihal: "as whole"; agreed it can be given at any time |
| 24 Nov 2026 | An approval is given once; only authority All can change it | Nihal's rule |
| 24 Nov 2026 | Remarks are optional on both the 1st and the final approval | Nihal's answer |
| 24 Nov 2026 | Uploading a stage image again replaces the earlier one | One current picture per stage |
| 24 Nov 2026 | The picture shown for a sample is the highest stage image that exists: photoshoot, then 2nd sample, then 1st sample, then concept | Nihal's priority order |
| 24 Nov 2026 | A completed piece is closed: nothing more can be sent for it; only authority All can reopen it | Agreed |
| 24 Nov 2026 | A piece cannot be marked completed while any of its process entries has not been received | Nihal: status must not be at vendor |
| 24 Nov 2026 | Mark completed: Department(s) authority that includes Sample, whatever the designation or role | Nihal's rule |
| 24 Nov 2026 | Process entries and stage images: the sample's designer, or Department(s) authority that includes Sample | Nihal's rule |
| 24 Nov 2026 | "Looks after Sample" is defined once as authority Department(s) with Sample ticked, and used for both rules above | One definition is easier to explain and to set up in the user master |
| 24 Nov 2026 | Every process entry has a vendor; process and vendor come from masters | Agreed |
| 24 Nov 2026 | A process entry is made at sending and completed later with the received date | Nihal: sent details first, received date later |
| 24 Nov 2026 | Each sample has two physical pieces (1st and 2nd sample), tracked separately and independent of each other | Nihal's description |
| 24 Nov 2026 | Collection is its own master, like product type | New collections arrive every season, so the list must be editable without a code change |
| 24 Nov 2026 | Denim type is a fixed choice (Denim, Non denim), not a master | There are only ever two values |
| 24 Nov 2026 | PCS type is worked out from the number of components and never stored | It can then never disagree with the components |
| 24 Nov 2026 | Denim type, product type and collection are required on every sample | Nihal: "every sample has its category details" |
| 24 Nov 2026 | A component that is switched inactive stays on samples that already have it, but cannot be newly picked | Old samples keep their record; the list stays clean for new ones |
| 24 Nov 2026 | COMPONENTS on a sample: required, one or more, picked from a Components master | Nihal's request; he chose Required |
| 24 Nov 2026 | Thumbnails show the whole picture with empty space at the sides, never trimmed | Nihal's choice: a garment picture should not lose its edges |
| 24 Nov 2026 | Edited pictures are saved as JPG, with "Balanced" (longest side 1600) as the default compression | Small files that still look sharp; phone photos of 5 to 10 MB come down to a few hundred KB |
| 24 Nov 2026 | Several pictures added at once are compressed automatically without opening the editor for each | Adding ten remark pictures should not mean ten popups; each can still be edited |
| 24 Nov 2026 | Picture editor (rotate, crop, compress) on every picture upload | Nihal's standing rule |
| 24 Nov 2026 | Import only adds rows; it never changes or removes existing ones. Existing rows are skipped and reported | A wrong file can then never damage a master. Corrections are made on screen |
| 24 Nov 2026 | Import shows a check of every row first, and imports the good rows even if others have problems | The person sees exactly what will happen before anything is saved |
| 24 Nov 2026 | Export gives what is on screen (shown columns, filtered rows, shown order) | "What you see is what you get" is the easiest rule to trust |
| 24 Nov 2026 | "XLS" export is a modern Excel file (.xlsx) | Opens in Excel and Google Sheets; the old .xls format is obsolete |
| 24 Nov 2026 | Export on every list and import with template on every master | Nihal's standing rules |
| 24 Nov 2026 | Theme: soft emerald with glass-style panels, taken from the Lycra Tracker project. Buttons and links use a slightly deeper green than Lycra Tracker | Nihal asked for the Lycra Tracker look; the deeper green keeps white text on buttons easy to read |
| 24 Nov 2026 | Grouping and folded menu groups are remembered in the person's own browser | Personal conveniences, same as the column choice |
| 24 Nov 2026 | Every list can be grouped by up to two levels; side menu groups fold | Nihal's standing rules |
| 23 Nov 2026 | On a phone, lists are shown as cards and popups fill the screen | A wide table is unusable on a phone; nothing should scroll sideways |
| 23 Nov 2026 | Column choice is remembered per table in the person's own browser, not in the database | It is a personal convenience; another device simply starts with all columns |
| 23 Nov 2026 | Column selector on every list, built into the shared table | Nihal's standing rule |
| 23 Nov 2026 | The whole system must work on a phone | Nihal's standing rule |
| 23 Nov 2026 | Samples are written only through one database routine, never directly by a screen | The sample number and the who-may-do-what rules cannot be bypassed |
| 23 Nov 2026 | Department "Sample" and role "Designer" are created by the system and cannot be renamed or switched inactive | They decide who is a designer; renaming them would silently break the pick-list and the right to create |
| 23 Nov 2026 | Sample files are private; a file can be viewed only by people who can see its sample | Concept images are design work and should not leak |
| 23 Nov 2026 | Reference on a sample: one choice from a References list in Masters, plus one picture, both optional | Nihal chose a list he maintains himself |
| 23 Nov 2026 | Remarks on a sample: typed notes, voice notes and pictures, any number of each, all optional | Nihal's request |
| 26 Nov 2026 | Components and efficiency % are entered on every row of a CAD, not once per CAD | Nihal: "every row" |
| 26 Nov 2026 | An accessory is general (single colour, can be named) or colour specific (follows Base colour or Alternate colour); the same on primary and secondary lists | Nihal's explanation; "not only in primary secondary also" |
| 26 Nov 2026 | Column choices are kept per person in the database, not only in the browser | They were being lost on refresh for Nihal |
| 26 Nov 2026 | Samples and Process log have tabs All, Completed, Running; a sample counts as Completed when both pieces are completed | Nihal: "Both pieces completed" |
| 26 Nov 2026 | Data on every list is centred and wraps | Nihal: "add text wrap and center for screen datas" |
| 26 Nov 2026 | The app is published on Vercel, from the GitHub project | Nihal: "vercel" |
| 26 Nov 2026 | Material is received by departments Fabric store and Accessory store, on two separate screens | Nihal: "we will make fabric store and accessory store department", "fabric and accessory screen should be different" |
| 26 Nov 2026 | A PO can be received in parts; quantity is recorded for each colour; bill number, bill date and received date are entered, photo optional | Nihal's answers |
| 26 Nov 2026 | One lot number per PO item, given at first receipt and kept across parts; colours get letters (1234-A, 1234-B); no colours still gets -A; the person picks the series, from separate fabric and accessory lot series in Numbering | Nihal's answers |
| 26 Nov 2026 | The item name can be changed at the first receipt only; the PO keeps the ordered name | Nihal: "sometime vendor can send not the same item but similar" |
| 26 Nov 2026 | Receiving allowance 10% from the master, changeable; within it a colour closes on its own; Mark complete closes a short item; more than ordered is accepted and flagged excess (when over by more than the allowance) | Nihal's answers; the excess threshold is Claude's choice |
| 26 Nov 2026 | Follow-ups by both the people who raise the PO and the store people; a new promised date in a follow-up replaces the PO's for counting late | Nihal: "both" |
| 26 Nov 2026 | A received PO cannot be changed or cancelled; only authority All removes a receipt or reopens a completed item | Stated to Nihal with the build summary and accepted |
| 26 Nov 2026 | Masters are tabs of one Masters screen, sorted alphabetically; no master links in the side menu | Nihal's request |
| 26 Nov 2026 | A new CAD table starts with 5 rows and empty rows are discarded on save | Nihal's request |
| 26 Nov 2026 | Samples screen is accordion style: the list as collapsible bars, and each section inside a sample collapsible; everything starts collapsed, with the important statuses on the closed bar | Nihal: "Both", "all collapsed" |
| 26 Nov 2026 | On a bar list, Columns only chooses what the closed bar shows; search, sort, filter, group and export use every detail | Otherwise a short bar would hide details from search and export |
| 25 Nov 2026 | One PO = one wishlist item + one vendor, with all that vendor's items | Nihal: "in one po, there are items for only one wishlist" |
| 25 Nov 2026 | A material list is Updated when "Confirm list" is pressed, Ordered when every item has a PO or is Not required; primary fabric first, the other three lists show as pending after it | Nihal's flow |
| 25 Nov 2026 | Fabric to order = Msrmnt / pcs in layer x qty, plus one tolerance % from the master, rounded up to the next 10, in metres | Nihal: "always round up in 10s", "single... but can be updated in master" |
| 25 Nov 2026 | Accessory qty is split by size using the pieces of each size in a set, kept in Sizes and ratios | 1:2 and 2:1 give different pieces per size |
| 25 Nov 2026 | PO qty: one number is for every colour; numbers joined with + are one per colour and must match the colour count. Colour specific applies to accessories only; fabric always names colours | Nihal's rule |
| 25 Nov 2026 | Promise days per line; the first line's value fills the others, changeable | Nihal: "the first one become default but changeable" |
| 25 Nov 2026 | Length accessories are ordered as pieces of each length or as one whole length in inches, chosen on the PO; dimension in pieces | Nihal: "sometime whole length and sometime pcs" |
| 25 Nov 2026 | PO number is automatic, PO- and a running number, starting number set in Numbering; a cancelled PO keeps its number | Agreed |
| 25 Nov 2026 | The people who update a sample's images confirm lists, mark Not required and raise POs; only authority All changes or cancels a raised PO, or takes off a Not required mark | Nihal: "currently the persons who updates the images", "yes, authority all" |
| 25 Nov 2026 | An open order can be for anything, with remarks and an optional link to a wishlist item or sample | Nihal: "no, can be anything" |
| 25 Nov 2026 | A confirmed list stays editable until a material is on a PO or Not required | Stated to Nihal with the build summary and accepted |
| 25 Nov 2026 | The wishlist column for the CAD department's list is now headed CAD ACCESSORY LIST | PRIMARY ACCESSORY is the heading of the material list status |
| 23 Nov 2026 | Only authority All can change a sample after it is saved; nobody can delete one | Nihal: "authority all can change, no one else" |
| 23 Nov 2026 | Only people with the role Designer or authority All can create a sample | Nihal's rule |
| 23 Nov 2026 | Creation date defaults to today; earlier dates allowed, future dates not ("today" is counted in India time) | Agreed |
| 23 Nov 2026 | Sample number = prefix, dash, number with no padding. Several series, each with its own prefix and starting number from the Numbering master; the person picks the prefix | Matches how numbers are written today: LB-2323, VM-511, ABC-100023 |
| 23 Nov 2026 | Prefixes are stored in capitals, letters and digits only, up to 10 characters | "lb" and "LB" can never become two series |
| 23 Nov 2026 | A used series has its prefix and starting number locked | Old sample numbers must keep making sense |
| 23 Nov 2026 | The app runs on port 3000 on a computer | It is the address Supabase sends people back to from email links, so no dashboard setting is needed yet |
| 23 Nov 2026 | Pictures are stored privately and shown through temporary links; "Copy link" gives a link that works for 7 days | Avatars now, concept images later, should not be open to anyone on the internet |
| 23 Nov 2026 | The first person to set up sign-in becomes the first user with authority All | Someone has to exist before anyone can be added |
| 23 Nov 2026 | Sign-in by email and password; each person chooses their own password and confirms by an email link | Nobody else ever knows a person's password |
| 23 Nov 2026 | Only authority All can add or change the masters; everyone else can view | Keeps the lists clean |
| 23 Nov 2026 | Nothing in the masters is deleted, only switched inactive | Old records keep their names |
| 23 Nov 2026 | Department, designation and role are their own lists, picked and never typed | No spelling variations |
| 23 Nov 2026 | A person can hold several roles | Nihal: "multiple" |
| 23 Nov 2026 | People pick-lists are defined as "department X plus role Y"; DESIGNER = department Sample + role Designer | New people appear in the right lists automatically |
| 23 Nov 2026 | One people list: a person can be only a name, or also sign in | Some designers use the system, some do not; nobody is entered twice |
| 23 Nov 2026 | User master is built before sample creation | ENTERED BY and DESIGNER both point to people |
| 23 Nov 2026 | Esc asks before closing only when there is unsaved work | Otherwise the team must confirm every time they close a picture |
| 23 Nov 2026 | Every component reusable; search, sort and Sheets-style filter everywhere; every image opens in a popup | Same look and behaviour on every screen |
| 23 Nov 2026 | Plain JavaScript for the React code | Matches what the team already works in |
| 23 Nov 2026 | "NG OWN ERP" paused to free a Supabase slot | Free plan allows 2 active projects |
| 23 Nov 2026 | Brand new Supabase project, separate from every existing one | Build and change freely without touching anything live |
| 23 Nov 2026 | Supabase directly, not Google Sheets first (replaces the earlier plan) | The system is too elaborate for a sheet, and it avoids a move later |
| 23 Nov 2026 | React for the screens | Screens stay the same if the backend changes |
| 23 Nov 2026 | Fresh build, not the next version of the earlier sample system | A crisp restart |
