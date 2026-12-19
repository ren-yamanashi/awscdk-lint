#!/bin/bash

set -euo pipefail

cd "$(dirname "${0}")/.."

EXPECTED_ERRORS=43

check_eslint_output() {
  local command="$1"
  local output
  echo "RUNNING: $command"
  output=$($command 2>&1) || true
  if ! echo "$output" | grep -q "✖ $EXPECTED_ERRORS problems ($EXPECTED_ERRORS errors, 0 warnings)";  then
    echo "ERROR: Expected error count not found!"
    exit 1
  fi
  echo "SUCCESS: Expected error count found!"
}

check_oxlint_output() {
  local command="$1"
  local output
  local count
  echo "RUNNING: $command"
  output=$($command 2>&1) || true
  count=$(echo "$output" | grep -c "\[Error/" || true)
  if [ "$count" -ne "$EXPECTED_ERRORS" ]; then
    echo "ERROR: Expected $EXPECTED_ERRORS errors but found $count!"
    echo "ACTUAL OUTPUT:"
    echo "$output" | tail -5
    exit 1
  fi
  echo "SUCCESS: Expected error count found!"
}

check_command_succeeds() {
  local command="$1"
  local output
  echo "RUNNING: $command"
  if ! output=$($command 2>&1); then
    echo "ERROR: Command failed!"
    echo "ACTUAL OUTPUT:"
    echo "$output"
    exit 1
  fi
  echo "SUCCESS: Command succeeded!"
}

check_eslint_output "vp run -F @awscdk-lint/examples eslint:esm"
check_eslint_output "vp run -F @awscdk-lint/examples eslint:cjs"
check_oxlint_output "vp run -F @awscdk-lint/examples oxlint"
check_command_succeeds "node scripts/check-esm-oldest-typescript.ts"
