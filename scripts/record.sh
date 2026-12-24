#!/bin/sh
# Runs the given tests on Android and iOS at the same time with video on, then keeps only this run's
# videos in recordings/ (scripts/make-recordings.sh). Exits non-zero if either platform failed.
# Usage: npm run record -- tests/checkout
status=0
RECORD_VIDEO=1 npm run -s run:android -- "$@" &
android=$!
RECORD_VIDEO=1 npm run -s run:ios -- "$@" &
ios=$!
wait "$android" || status=1
wait "$ios" || status=1
scripts/make-recordings.sh || status=1
exit $status
