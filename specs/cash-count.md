# Count the cash

Status: shipped (0.21.0)
Issue: https://github.com/waypoints-pwa/waypoints/issues/112
Builds after: none

## Problem
The Money tab shows the group's **cash left** per foreign currency (exchanges minus cash expenses), but
on a real trip some cash always goes unnoted. There is no way to say "we actually have ¥18,000" and
have the gap counted, so the cash-left figure drifts away from what is in people's wallets.

## Behavior
1. **Count.** In the Exchange rates card, each "Cash left" line (`RatesCard`, from `cashLeft`) gets a
   small **Count** button. Tapping it opens, in place under that line, a form: "How much do you have
   now?" (amount in that currency, `parseAmount`) and a **Check** button. One currency's form open
   at a time; **Cancel** closes it.
2. **Result**, compared in whole cents (`Math.round(x * 100)`) against the cash-left value:
   - **Less than expected** → "¥3,000 is missing." and a primary button **Add it as a group
     expense**. Tapping it saves one expense (below), closes the form, and cash left now equals the
     counted amount.
   - **Exactly the same** → "That's right. 👍" Nothing is saved.
   - **More than expected** → "You have ¥2,000 more than expected: an expense may have been noted
     twice, or an exchange is missing." in the warning style. Nothing is saved.
   - Not a number (or negative) → the form's usual "Enter the amount, like 12.50." error.
3. **The expense saved** (through `saveRecord('expenses', …)`):
   - `title`: "Missing cash" (in the language of the phone that counts; it's ordinary text after that),
     `amount`: the missing amount rounded to cents, `currency`: that currency, `paidWith: 'cash'`.
   - `date`: today, or the trip's last day if the trip is over (same rule as a new expense's default
     in `ExpenseForm`).
   - **No one owes anyone**: every traveller pays their own equal share. `split` = equal among all
     travellers; with 2+ travellers `payers` = equal among all of them too and `paidBy` = the first
     traveller id (`mainPayer` of equal parts); with 1 traveller, no `payers`, `paidBy` = that one.
     Balances don't move; spending totals, the category bars and cash left do.
   - `category: 'other'` and the new field **`categoryPending: true`**: the group picks the category.
4. **Picking the category.** While any live, non-transfer expense has `categoryPending`:
   - Money tab, top card: notice "1 expense needs a category." (plural form for more) — the expense
     rows show it.
   - Its row (`ExpenseRow`) shows a chip **pick a category** (`chip chip-must`).
   - Its detail page (`ExpensePage`) subtitle is "Needs a category" and a notice links to **Edit**.
   - Its edit form opens with **no category chip selected**; Save without one shows "Choose a
     category." Saving with one stores that category and removes `categoryPending`. Anyone in the
     group can do it, from any phone. Nothing else changes in the form.
   - Older app versions see an ordinary "other" expense (they keep the unknown field; if someone
     edits it there, the flag survives until a current app picks a category).

Example: trip in EUR, exchanges got ¥50,000, cash expenses in JPY ¥27,500, so cash left ¥22,500. The
group counts ¥19,500 → "¥3,000 is missing." → Add it. The Money tab now shows cash left ¥19,500, a
"Missing cash ¥3,000" expense on today with a **pick a category** chip, each of 3 travellers' "Your
part" up by ¥1,000 converted, and every balance unchanged.

Empty/edge: no exchange in a currency → no cash-left line, so no Count. A negative cash left (more
spent than changed) can still be counted: anything below it is missing, anything above it is "more
than expected". Offline: everything is local; the expense syncs like any other.

## Out of scope
- Cash in the trip's own currency (not tracked today), per-person cash or wallets.
- Recording a surplus (no negative expenses, no adjustments).
- A counting history, or remembering past counts.
- Any change to how expenses convert, to `cashLeft`, or to settle-up.
- A "needs a category" flag for expenses made any other way.

## Constraints
- New **optional** field on expenses only: no Dexie version, no `LINK_VERSION`/`BACKUP_VERSION`
  change, no new table, no server image (the server runs `src/domain`; older ones keep unknown fields).
- All writes through `saveRecord` (`src/db/actions.ts`). Never remove the flag by any other path.
- `src/domain` must not import `src/i18n`: the title is passed in as an argument.
- All text in `src/i18n/en/money.tsx` and `src/i18n/pt/money.tsx` (PT-PT, glossary in
  `specs/translation-layer.md`); nothing inline.

## Context for implementers
- `src/domain/expenses.ts`: `cashLeft`, `parseAmount`, `mainPayer`, `paidWithOf`. Tests in
  `src/domain/expenses.test.ts` (see `describe('cashLeft')` for fixtures).
- `src/db/types.ts` `Expense` (line ~143); `src/domain/records.ts` `expenses:` schema (line ~155) and
  its tests `describe('checkRecord expenses payers')` in `src/domain/records.test.ts`.
- `src/ui/items/expenses.tsx`: `MoneyPage`, `RatesCard` (cash-left lines ~line 236), `ExpenseRow`,
  `ExpenseForm` (category state ~line 375, `void save({...})` ~line 463), `ExpensePage`.
- `saveRecord` merges `{ ...existing, ...input }` then `compact` drops `undefined`: to remove the
  flag, the form's save input must contain `categoryPending: undefined` explicitly.
- `ChoiceChips` (`src/ui/components/fields.tsx`) already shows none selected when `value` matches no key:
  pass `''`.
- UI bits to reuse: `Notice`, `fmtMoney`, `useToday`, `tripPhase`, `.notice notice-warn`, `chip chip-must`,
  `btn btn-small`.
- Do not touch: `src/db/db.ts`, `src/domain/sync.ts`, `src/lib/tripLink.ts`, `server/`, `cashLeft`.

## Tasks
1. **Domain: count result and expense**
   - Change: in `src/domain/expenses.ts` add
     `cashCount(expected: number, counted: number): { kind: 'missing' | 'extra'; amount: number } | { kind: 'match' }`
     (cents compare; `amount` positive, cents-rounded) and
     `missingCashExpense({ currency, amount, travellerIds, date, title })` returning the expense input of
     Behavior 3 (no `id`/`tripId`/timestamps). Add `categoryPending?: boolean` to `Expense` in
     `src/db/types.ts` with a doc comment.
   - Depends on: none
   - Done when: new `expenses.test.ts` cases pass: match on equal and on a sub-cent difference; missing;
     extra; negative expected; expense for 1 and 3 travellers (shares and payers equal, `balances` nets
     all 0); `npm test -- expenses` passes.
   - Executor: sonnet
2. **Validation**
   - Change: `categoryPending: optional(bool)` in the `expenses` schema of `src/domain/records.ts`.
   - Depends on: 1
   - Done when: tests in `records.test.ts` accept `true`/absent and reject `"yes"`; `npm test -- records` passes.
   - Executor: haiku
3. **Count form in RatesCard**
   - Change: Behavior 1–3 in `RatesCard`; text in both `money.tsx` files.
   - Depends on: 1
   - Done when: `npm run typecheck` and `npm run lint` pass; manual example above gives cash left ¥19,500.
   - Executor: sonnet
4. **Picking the category**
   - Change: Behavior 4 in `MoneyPage`, `ExpenseRow`, `ExpensePage`, `ExpenseForm`; text in both
     languages. The form only treats `existing?.categoryPending` specially.
   - Depends on: 2
   - Done when: typecheck/lint pass; editing a flagged expense requires a category and the saved record
     has no `categoryPending` (check in devtools IndexedDB).
   - Executor: sonnet
5. **Smoke test**
   - Change: new `e2e/cash-count.e2e.ts` (pattern: `e2e/payment-form.e2e.ts`): demo trip, Money tab,
     Count on JPY, enter cash left minus 1000 (read the figure off the page), Add it, then the
     **pick a category** chip shows; open, edit, pick Food, save; chip gone.
   - Depends on: 3, 4
   - Done when: `npm run build && npm run smoke` passes.
   - Executor: sonnet
6. **Guide**
   - Change: in `GUIDE.md` § "Exchanges and cash rates" add a short paragraph on **Count** and
     **pick a category**; same in `GUIDE.pt.md`. Re-run `npm run guide:screenshots` only if the
     `exchanges` picture changes (the Count button is on it: it will).
   - Depends on: 3, 4
   - Done when: `npm test -- guide` passes; each **bold** label added is found by
     `grep -rn "<label>" src/i18n/en src/i18n/pt`; `docs/guide/exchanges.png`, `docs/guide/money.png`
     and their `pt/` copies differ from `git show HEAD:<path>` (both pictures show the Count button).
   - Executor: sonnet
7. **Release**
   - Change: `package.json`/`package-lock.json` to 0.21.0; `## 0.21.0 — <date>` at the top of
     `CHANGELOG.md` and `CHANGELOG.pt.md` (for travellers: count your cash, the gap becomes a group
     expense whose category anyone picks).
   - Depends on: 6
   - Done when: `npm test` passes (`changelog.test.ts`).
   - Executor: haiku

## Acceptance criteria
- [x] Worked example above: cash left goes from ¥22,500 to ¥19,500, one "Missing cash" ¥3,000 cash expense appears, balances unchanged.
- [x] Counting exactly the cash left, or more, saves nothing and shows the matching message.
- [x] A one-traveller trip can count; its expense has no `payers`.
- [x] The new expense shows **pick a category** on its row and a notice on the Money tab until someone picks one; then both are gone and the record has no `categoryPending`.
- [x] A trip link / file with a flagged expense opens on another phone with the flag (checked by trip file; the link uses the same record checks); a record with `categoryPending: "yes"` is rejected.
- [x] No Dexie version, `LINK_VERSION` or `BACKUP_VERSION` change (`git diff main -- src/db/db.ts src/domain/sync.ts` empty).
- [x] `npm run smoke` passes (covers count → expense → pick category).

## Verification
`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run smoke`: all pass.

## Escalate when
- Anything needs a Dexie version, a link/backup version, a server change or a new table.
- The flag can't be cleared through `saveRecord` as described.
- An existing test in `expenses.test.ts`, `records.test.ts` or `e2e/` would have to change.
- A check still fails after two attempts.

## Open questions
- None.

## Notes
- **No one owes anyone** (user's choice): the missing cash is everyone's, so each pays their own share.
  Phones older than 0.18.0 (no `payers`) would count it as paid by the first traveller; accepted.
- **Surplus is only reported** (user's choice): expenses are positive amounts; an adjustment record
  would be a new shape.
- **Flag instead of a new category key**: a new `EXPENSE_CATEGORIES` key would be pickable in the form
  and shown as "other" with no reminder on older apps; a separate boolean keeps the real category
  `other` everywhere and lets the reminder go away on its own when a category is chosen.
- **Foreign cash only** (user's choice): cash left exists only for currencies with an exchange.
- Overlap scan: `trip-budget` and `expenses-csv-export` (drafts) touch the Money tab but no shared
  data or helper; not blocking.

## As shipped (0.21.0)
- Built as specified. The count form shows its result and **Add it as a group expense** above the
  **Check** / **Cancel** buttons; the expense's page notice reads "Anyone in the group can choose it."
  with an **Edit** link.
- `money.png` (both languages) also shows the Count button, so it was re-taken too (the task listed
  only `exchanges.png` at first).
- Left as they are (not blocking): the Portuguese "needs a category" line doesn't use `plural`, and
  "Faltam {amount}" reads oddly for an amount of 1; `missingCashExpense` has no guard for a trip
  with no travellers, which the trip form doesn't allow.
