# Change log

Each entry says what changed, which files, and how to put it back. None of this is committed yet, so
`git diff <file>` shows the exact lines. Some of these files also hold earlier uncommitted work
(`(tabs)/index.tsx`, `_layout.tsx`, `redeem.tsx`, `StampCard.tsx`, `FavouriteButton.tsx`, `NewsCard.tsx`,
`Toast.tsx`), so undo by entry rather than with `git checkout` on a whole file.

## 13 Nov 2026: design and details

### D1. Home rearranged
The loyalty card is now first, with a "Show my pass" button and a line like "3 more for a free gyro".
Below it: each branch's open or closed status, a "Popular right now" carousel, then the photo (shorter than
before), news, Uber Eats and socials. Pull down to refresh. If news fails to load, a "Try again" message shows.

- `src/app/(tabs)/index.tsx` (rewritten), `src/lib/news.ts` (`failed` and `reload`)

**To undo:** `git diff "src/app/(tabs)/index.tsx"` shows the old layout: header, photo, small rewards card, news.

### D2. Menu: photo cards for gyros and platters
Those two categories show as a two-column grid of photo cards; other categories stay as rows. The "Popular"
badge on rows is gold.

- `src/app/(tabs)/menu.tsx` (`PHOTO_GRID`, `grid` style), `src/components/menu/DishCarousel.tsx` (the card is
  exported as `DishCard` with a `width`), `src/components/menu/MenuItemRow.tsx` (badge colour)

**To undo:** empty `PHOTO_GRID` (`new Set([])`) to get rows everywhere; badge colours were `colors.line` and `colors.muted`.

### D3. Cream as a second colour
New theme colours `paper` (#F2ECE0, the splash video's cream) and `paperMuted`. Used for news cards, reward
tickets, the "Show my pass" button and the "Explore the menu" pill.

- `src/theme/index.ts`, `src/components/news/NewsCard.tsx`, `src/app/(tabs)/rewards.tsx`, `src/app/(tabs)/index.tsx`

**To undo:** in `NewsCard.tsx` and `rewards.tsx`, change `colors.paper` back to `colors.surface`, `colors.navy`
to `colors.ink` and `colors.paperMuted` to `colors.muted`.

### D4. Rewards: tickets, progress line, history
Rewards look like tickets (a notch on each side and a dashed tear line). The stamp card says "3 more for a
free gyro" instead of "Free gyro at 10". Pull down to refresh. A "History" link opens the new Activity screen.

- `src/app/(tabs)/rewards.tsx` (`seam`, `notch`, `dashes`, `dash`, `history` styles), `src/components/StampCard.tsx`

**To undo:** remove the `seam` block in `RewardCard`; restore the text `"Free gyro at 10"` in `StampCard.tsx`.

### D5. Sign-up in two steps
Step 1: name, email, password, then "Continue". Step 2: birthday, terms and the email opt-in, with "Back".
Sign-in is unchanged.

- `src/app/welcome.tsx` (`step`, `firstStep`, `accountOk`, the step dots)

**To undo:** remove `step`; show all fields whenever `joining` is true.

### D6. Activity screen (new)
A list of every evil eye collected and reward used, with branch and time. Opened from Rewards → History and
Account → Activity. Uses data members could already read; no database change.

- New: `src/app/activity.tsx`. One line in `src/app/_layout.tsx`, one row in `src/app/account.tsx`, the link in `rewards.tsx`.

**To undo:** delete the file and those three references.

### D7. Confirming an email with a code
The confirm screen has a code field. Typing the code signs the member in without leaving the app. Tapping
the link in the email still works as before.

- `src/app/confirm-email.tsx`, `confirmEmail` in `src/lib/session.tsx`

**Needs one Supabase setting:** Authentication → Emails → "Confirm signup" template must include `{{ .Token }}`.
Until then the email has no code and members use the link.

**To undo:** remove the `Field`, `confirmWithCode` and `hasCode` from the screen and `confirmEmail` from the session.

### D8. Intro video plays once
The splash video plays in full the first time the app is opened on a phone. After that the app opens as soon
as it has loaded.

- `src/components/Splash.tsx` (`INTRO_SEEN_KEY` and the effect that reads it)

**To undo:** remove that effect, the key and the AsyncStorage import.

### D9. Profile photo removed
The avatar shows the member's initial only. The photo picker, its permission text and the `expo-image-picker`
package are gone.

- `src/components/Avatar.tsx` (rewritten), `src/lib/session.tsx` (`avatar`, `setAvatar`, `avatars`), `app.json`, `package.json`

**To undo:** `npx expo install expo-image-picker`, re-add its plugin block to `app.json`
(`git diff app.json` shows it), and restore `Avatar.tsx` and the session parts from `git diff`.

### D10. `refresh` is back in the session
Removed on 12 Nov as unused (entry 5), now used by pull-to-refresh on Home and Rewards.

## 13 Nov 2026

### 1. Forgot password (new)
A "Forgot password?" link on the sign-in form opens a new screen: enter your email, get a code by email,
type the code and a new password.

- New: `src/app/reset-password.tsx`
- `src/app/welcome.tsx`: the "Forgot password?" link and its `forgot` style
- `src/app/_layout.tsx`: one `<Stack.Screen name="reset-password" />` line
- `src/lib/session.tsx`: `sendPasswordReset` and `resetPassword`
- `src/lib/supabase.ts`: two messages in `friendlyError` (wrong or expired code, same password as before)

**Needs one Supabase setting:** Authentication → Emails → "Reset password" template must include the code,
`{{ .Token }}`. The default template only has a link, which this screen doesn't use.

**To undo:** delete `reset-password.tsx` and remove the lines listed above.

### 2. The app stays signed in when offline
The member's card and rewards are saved on the phone each time they load. On launch the saved copy shows
straight away and the live data replaces it. Before, opening the app with no signal showed the sign-up screen.
The saved copy is removed on sign-out and account deletion.

- `src/lib/session.tsx`: `SavedAccount`, `ACCOUNT_KEY`, the saved-copy read in the loading effect, the effect
  that saves it, and the `removeItem` lines. `loadRewards` also no longer empties the list when its request fails.

**To undo:** remove those parts; the loading effect goes back to
`reload().finally(() => setHydrated(true));`.

## 12 Nov 2026

### 3. Member pass refreshes when the app comes back to the front
The QR code could be expired for up to 50 seconds after returning to the app.

- `src/app/redeem.tsx`: the `AppState` listener in the refresh effect

**To undo:** remove the `AppState` import, the listener line and `appState.remove()`.

### 4. Account screen
The birthday error now shows under the birthday field, and a "Terms of Use" row sits above "Sign out".

- `src/app/account.tsx`: `birthdayError` state, the `error` prop on `BirthdayField`, the Terms row, `divider`
  on the Sign out row

**To undo:** remove the Terms row and `divider`; use `setError` in `saveBirthday` again.

### 5. Removed because nothing used it
- `SectionTitle` in `src/components/brand/Decor.tsx`
- `refresh` in `src/lib/session.tsx`
- `radius.sm` (10) in `src/theme/index.ts`
- `icon` on each menu category in `src/data/menu.ts`
- The `expo-web-browser` package (`package.json`, `package-lock.json`, the plugin line in `app.json`)
- `assets/images/brand/logo.png` (the original blue logo; the app uses `logo-light.png`)

**To undo:** `git checkout -- assets/images/brand/logo.png` restores the image;
`npx expo install expo-web-browser` and re-adding `"expo-web-browser"` to the plugins in `app.json` restores the package.

### 6. Reward labels in one place
"Welcome gift", "Birthday treat" and "Card complete" were written out in two screens. They are now
`REWARD_LABEL` in `src/lib/session.tsx`, used by `src/app/(tabs)/rewards.tsx` and `src/app/redeem.tsx`.
