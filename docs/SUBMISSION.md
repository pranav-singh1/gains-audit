# Submission draft

Not submitted. Pranav fills in the form.

**Deadline:** January 16, 2027, 11:59 PM PST.

## Form answers

These follow the [official form](https://form.typeform.com/to/CEbSAyiA), as it looked on December 23, 2026. Optional questions are left out, except the demo video. Never paste the client secret into it.

**Pranav fills in:** full name, email, Hevy username, country, 18 or older, solo or team, app name and public Client ID from the Developer Portal, and how you heard about Hevy Labs.

**What's your project called?** Gains Audit

**One-line pitch** (100 characters max)

See what's worth fixing in your training and what to stop stressing about, with the study behind it.

**What does your project do, and who is it for?**

Gains Audit is for lifters who log in Hevy and wonder if their training is on track. It reads your last 4 weeks of workouts and sorts what it finds into two lists: what's worth fixing, and what to stop stressing about.

It counts weekly sets per muscle, checks how hard you train, looks for strength trends and spots lifts in one session that do the same job. Each finding links to a study and says how strong the evidence is. If your log can't show something, it says so.

Pick the fixes you want and it puts them on the days you already train, whether you run saved routines or log by hand. Each change says why that lift, that day and that many sets, and which part is your log, a study or our own call. It can save updated copies of your routines to Hevy. Your originals never change.

It's an independent companion for Hevy, not made or endorsed by Hevy. It's general info, not medical advice.

Code: https://github.com/pranav-singh1/gains-audit

**How does your project use the Hevy API?**

You log in through Hevy, so we never see your password. We read recent workouts to count sets and spot strength trends, exercises to know which muscles each lift works, and routines so we can copy them. We read your username to show you're connected. We only write when you press save, and we only create new routines with "(audit)" in the name. Permissions: `read-workout`, `read-exercise`, `modify-routine`.

**New project, or did it exist before Hevy Labs?** New project (Pranav to confirm)

**What did you build it with?** Claude (add any others you used)

**Category:** Insight. You can only pick one. Hevy's rules ask for honest reasoning about what the data can and can't say, and a decision you can act on. That's the closest fit.

**Hevy user data is not used to train AI models:** True. Tick it.

**Where can the judges try it?** PENDING. The app isn't online yet.

**Screenshots 1 to 3:** See below.

**Demo video** (optional, 2 minutes max): None yet.

**Does your project store or process user data?** Yes. It processes workouts and routines without storing them. Login tokens stay in server memory for up to 12 hours.

**Privacy policy URL:** PENDING. It will be the live link plus `/privacy.html`.

**Final checkboxes:** Pranav reads and ticks these. One says the project is finished and will be judged as submitted.

## Test steps for judges

No Hevy login needed for steps 1 and 2.

1. Open the live link (PENDING). You'll see a made-up sample lifter.
2. Under "Worth fixing", untick an item and watch "Your updated routines" change.
3. Press **Connect Hevy** and approve it. The page now uses your own workouts.
4. Check that the strip under the headline names your latest workout. Open it to see every workout and routine we read, and pick a workout to see its sets. Then pick a muscle in the chart to see which workouts made its number.
5. If there's a swap under "Optional swaps and tweaks", tick it.
6. Turn on **Keep my gym time about the same**. It only trades sets when a muscle is at 19 or more a week.
7. Press the save button under "Your updated routines" (like **Save 4 copies to Hevy**) and confirm. Hevy's free plan holds 4 routines, so with a full account you'll see steps to do by hand instead. Delete a routine in Hevy and press **I made room, check again** to test saving. In Hevy, look for routines ending in "(audit)". You can delete them any time.
8. Press **Make a share card**, then **Download**.
9. Press **Disconnect**.

Works best with 4 weeks of workouts, saved routines and RPE logged on some sets. With less, it says what it can't tell.

## Screenshots

All three show sample data from a made-up lifter, not a real user.

1. The headline, weekly sets per muscle and what's worth fixing.

   ![Sample data: headline and weekly sets per muscle](screenshots/1-sets-per-muscle-sample-data.png)
2. Optional swaps and what to stop stressing about, with one study open.

   ![Sample data: the two lists with a study open](screenshots/2-two-lists-sample-data.png)
3. Updated routines with adds, for a lifter whose 4 free routine slots are full.

   ![Sample data: updated routines](screenshots/3-updated-routines-sample-data.png)

## What Hevy asks for

Checked December 23, 2026 against the [rules](https://www.hevyapp.com/labs/rules/), the [entry page](https://developers.hevy.com/labs), the form and the [developer terms](https://developers.hevy.com/terms).

| Requirement | Status |
|---|---|
| In by January 16, 2027, 11:59 PM PST | Matches our date |
| Link the judges can use with their own accounts | Pending |
| Privacy policy URL | Page is written. Needs the live link and a contact email |
| Repo | Public, but `main` is still the first version |
| Three screenshots | Done, sample data |
| One category | Insight suggested |
| 18 or older, with a Hevy account and developer access | Pranav to confirm |
| No secrets or tokens in the entry | None in this draft |

## What's left

1. Put the app online. Replace both PENDING links and set the redirect address on the Hevy app.
2. Add a contact email to `public/privacy.html`.
3. Test it with a real Hevy account.
4. Merge the finished version into `main`, since the repo link opens there.
5. Apply for integration review in the Developer Portal. The terms require approval before offering the app to other users. Until then it works for up to 10 Hevy accounts, so leave room for the judges.
6. Fill in the personal answers, confirm the category and submit. Changes made after that don't count for the judged awards.
