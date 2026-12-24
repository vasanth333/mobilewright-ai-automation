#!/bin/sh
# Runs Android, then iOS, even if Android fails, and exits non-zero if either failed (SPEC §6).
# Extra arguments go to both runs, e.g. scripts/test-all.sh --grep @smoke
status=0
for platform in android ios; do
  npm run -s "run:$platform" -- "$@" || status=1
done
exit $status
