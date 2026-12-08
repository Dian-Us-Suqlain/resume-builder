#!/usr/bin/env bash
# Fails if anything personal or confidential is about to be published (this repo is public).
# Usage: scripts/privacy-check.sh            # files tracked by git (what a push would publish)
#        scripts/privacy-check.sh --history  # also every commit's changes and its author/committer
# Run by CI on every push and by `npm run privacy` before every push. See CONTRIBUTING.md.
set -euo pipefail
cd "$(dirname "$0")/.."

SELF="scripts/privacy-check.sh"
fail=0
report() { echo "privacy-check: $1"; fail=1; }

# Content that must never be published. Extended regexes, matched case-insensitively.
PATTERNS=(
  '/Users/[A-Za-z]|/home/[a-z][a-z0-9_-]+/'   # local home-folder paths
  'BEGIN [A-Z ]*PRIVATE KEY'
  'sk-(ant-|proj-)?[A-Za-z0-9_-]{20,}'        # AI provider API keys
  'gh[pousr]_[A-Za-z0-9]{30,}'                # GitHub tokens
  'vercel_[A-Za-z0-9]{20,}|VERCEL_TOKEN *= *[A-Za-z0-9]' # Vercel tokens
  "[A-Za-z]+['’]s (iPhone|iPad|MacBook|Galaxy|Pixel)" # personal device names
)
# Any email address except GitHub no-reply and example addresses.
EMAIL='[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
EMAIL_OK='users\.noreply\.github\.com|@example\.(com|org|net)|noreply@|@users\.noreply'

# Binary files are skipped by grep -I. Third-party font licences (public/fonts/LICENSES) must stay
# verbatim and name the foundry's public contact address, so they are exempt from the email rule.
files=$(git ls-files | grep -vxF "$SELF" || true)

# 1. Files that must never be tracked.
bad_files=$(printf '%s\n' "$files" | grep -E '(^|/)private/|(^|/)\.env($|\.)|(^|/)\.vercel/|\.(pem|p12|key)$' || true)
[ -z "$bad_files" ] || report "tracked file(s) that must stay out of git:
$bad_files"

# 2. File contents.
if [ -n "$files" ]; then
  for p in "${PATTERNS[@]}"; do
    hits=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -nIiE -- "$p" 2>/dev/null || true)
    [ -z "$hits" ] || report "pattern '$p' found:
$hits"
  done
  hits=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -noIE -- "$EMAIL" 2>/dev/null \
    | grep -vE "$EMAIL_OK" | grep -vE '@[0-9]+x\.|@(2|3)x|^package-lock\.json:|^public/fonts/LICENSES/' || true)
  [ -z "$hits" ] || report "email address(es) found:
$hits"
fi

# 3. History: every commit's author and committer, and every line ever added.
if [ "${1:-}" = "--history" ] && git rev-parse --verify -q HEAD >/dev/null; then
  ids=$(git log --format='%ae%n%ce' | sort -u | grep -vE "$EMAIL_OK" || true)
  [ -z "$ids" ] || report "commit author/committer address(es) are not GitHub no-reply:
$ids"
  added=$(git log -p --format= -- . ":(exclude)$SELF" ":(exclude)package-lock.json" ":(exclude)public/fonts/LICENSES" | grep -E '^\+' || true)
  for p in "${PATTERNS[@]}"; do
    hits=$(printf '%s\n' "$added" | grep -iE -- "$p" || true)
    [ -z "$hits" ] || report "pattern '$p' found in history:
$hits"
  done
  hits=$(printf '%s\n' "$added" | grep -oE -- "$EMAIL" | grep -vE "$EMAIL_OK" | sort -u || true)
  [ -z "$hits" ] || report "email address(es) found in history:
$hits"
  gone=$(git log --format= --name-only | sort -u | grep -E '(^|/)private/|(^|/)\.env($|\.)|(^|/)\.vercel/|\.(pem|p12|key)$' || true)
  [ -z "$gone" ] || report "file(s) that must stay out of git appear in history:
$gone"
fi

if [ "$fail" -ne 0 ]; then
  echo "privacy-check: FAILED"
  exit 1
fi
echo "privacy-check: OK ($(printf '%s\n' "$files" | grep -c . ) files${1:+, with history})"
