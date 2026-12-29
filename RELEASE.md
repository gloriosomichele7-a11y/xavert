# Production inventory

Use Node 24 in a clean checkout with Git attributes applied. Review git status
and the release diff first. Verify that every changed public asset is intended
and tracked. Keep tests, screenshots, internal docs, development files, HEIC
and everything in scripts/excluded.json out of the list.

1. Review page links, workers, imports and PWA resources. Update CACHE_NAME in
   sw.js when the shell changes. Review required files in inspect-release.cjs.
2. Run locally only, after reviewing the sources.

       node scripts/update-inventory.cjs --write

   Append explicit arguments such as +assets/css/new.css or -assets/css/old.css
   for reviewed additions and removals. The command refreshes every listed hash.
   Never invoke it from Vercel or a build hook.
3. Review git diff -- scripts/inventory.json against the intended changes.
   Investigate unexpected changes before committing. Counts and bytes include
   the complete vercel.json, which stays outside dist. QA includes that file.
4. Run node --test "tests/*.test.cjs" and node scripts/production.cjs from
   the repository root with dist absent or empty. Preserve any previous output
   separately. Verify toolkit links and worker imports in dist. Repeat from a
   fresh checkout on Windows and Linux before release.
5. Commit reviewed sources and inventory together. A mismatch fails the build.
   Check source provenance and line endings before refreshing any digest.
