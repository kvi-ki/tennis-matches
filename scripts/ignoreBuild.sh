#!/bin/sh
# Vercel's ignoreCommand: exit 0 skips the build, exit 1 builds. Results only commit public/leagueData.json, which the app reads from GitHub.
# Without GITHUB_TOKEN the site shows the league bundled in the build, so data commits need a build.
[ -n "$GITHUB_TOKEN" ] || exit 1
base=$VERCEL_GIT_PREVIOUS_SHA
[ -n "$base" ] && git cat-file -e "$base^{commit}" 2>/dev/null || exit 1
git diff --quiet "$base" HEAD -- . ':(exclude)public/leagueData.json' || exit 1
exit 0
