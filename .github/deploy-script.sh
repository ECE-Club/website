#!/usr/bin/env bash
# Sends orders/ to the test script and then to the live one. Run only by publish.yml.
# A deployment's description is the git hash of orders/, so an unchanged script is left alone
# and a run that failed is made up for by the next one.
set -euo pipefail

if [ -z "${CLASP_LOGIN:-}" ]; then
  echo "::warning::CLASP_LOGIN is not set, so the order script was not updated. Do it by hand: see the README."
  exit 0
fi

export clasp_config_auth="$RUNNER_TEMP/clasp-login.json"
trap 'rm -f "$clasp_config_auth"' EXIT
(umask 077 && printf '%s' "$CLASP_LOGIN" > "$clasp_config_auth")
unset CLASP_LOGIN
PATH="$PWD/.github/clasp/node_modules/.bin:$PATH"

hash=$(git rev-parse HEAD:orders)
live_deployment=$(grep -oE 'macros/s/[A-Za-z0-9_-]+' src/config.js | cut -d/ -f3)

works() {
  for _ in 1 2 3; do
    answer=$(curl --silent --location --max-time 40 --header 'Content-Type: text/plain' --data '{"action":"list"}' "https://script.google.com/macros/s/$1/exec" || true)
    [[ "$answer" == '{"ok":true'* ]] && return 0
    sleep 5
  done
  return 1
}

update() {
  local name=$1 script=$2 deployment=$3 line before
  cd "$GITHUB_WORKSPACE/orders"
  printf '{"scriptId":"%s"}' "$script" > .clasp.json
  line=$(clasp list-deployments | grep -F -- "$deployment") || { echo "::error::The $name deployment was not found."; exit 1; }
  if [[ "$line" == *"$hash"* ]]; then
    echo "$name: already up to date."
    return
  fi
  before=$(sed -E 's/.* @([0-9]+).*/\1/' <<< "$line")
  clasp push --force > /dev/null
  clasp update-deployment "$deployment" --description "$hash" > /dev/null
  if works "$deployment"; then
    echo "$name: updated. The version before it was $before."
    return
  fi
  # The timers use the pushed code and the site uses the deployment, so both go back.
  clasp update-deployment "$deployment" --versionNumber "$before" --description "Back to version $before" > /dev/null
  mkdir "$RUNNER_TEMP/before" && cp .clasp.json "$RUNNER_TEMP/before" && cd "$RUNNER_TEMP/before"
  clasp pull --versionNumber "$before" > /dev/null && clasp push --force > /dev/null
  echo "::error::The $name script stopped answering, so it was put back to version $before."
  exit 1
}

update Test "$TEST_SCRIPT_ID" "$TEST_DEPLOYMENT_ID"
update Live "$LIVE_SCRIPT_ID" "$live_deployment"
