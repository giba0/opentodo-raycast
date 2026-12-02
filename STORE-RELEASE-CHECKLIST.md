# Raycast Store release checklist

## Manifest and package

- [x] Raycast Store handle is set as `author` (`giba0`).
- [x] MIT license is declared.
- [x] macOS and Windows are declared as supported platforms.
- [x] At least one Store category is set.
- [x] Extension and command descriptions state implemented behavior.
- [x] `package-lock.json` is committed with the source.
- [ ] Confirm the Raycast API dependency is current immediately before submission.

## Product and review

- [ ] Run `npm run lint` and `npm run build` successfully.
- [ ] Install the distribution build and verify each command, not only development mode.
- [ ] Verify first-run server URL and secure token preferences are shared and persist across commands.
- [ ] Verify parser preview and task payload against a test OpenTodo account, including date/time, `+duration`, project, labels, notes, and API error responses.
- [ ] Verify Notes append/create/delete and task/project edits on both macOS and Windows.
- [ ] Confirm platform support in Raycast on Windows; avoid platform-specific APIs without guards.
- [ ] Capture up to six Store screenshots (2000×1250 PNG, 16:10) with test data only; three are recommended.
- [ ] Confirm the 512×512 PNG icon is visible in the installed extension and Store metadata. If the file is correct but Raycast shows a stale/missing image, use Raycast's development action to clear its local assets cache and reload the extension.
- [ ] Verify README setup instructions and third-party service terms.

## Repository and submission

- [ ] Create/push the source repository under `giba0` and ensure the default branch contains the reviewed build.
- [ ] Set a stable version and update `CHANGELOG.md` before each release.
- [ ] Run `npm run publish` while authenticated to Raycast/GitHub. This opens a PR against `raycast/extensions`.
- [ ] Address automated checks and reviewer feedback; Store publication happens after the PR is merged.

## Current limitations to disclose or address before Store submission

- Task and project lists fetch one collection response and filter locally; pagination is not implemented.
- The Notes “append” action appends selected text from the current app, not an inline editor.
- The command suite does not yet expose every OpenTodo API resource or operation (for example saved views, sections, labels management, reminders, recurring-task actions, time entries, sharing, and history).
- Live distribution-build verification on both platforms and the Store screenshots remain outstanding.
