#!/usr/bin/env bash
set -euo pipefail

repo="${1:-jensen-org/releases}"
here="$(cd "$(dirname "$0")" && pwd)"
owner="$(gh api users/pallandir --jq .id)"

gh api -X PATCH "repos/$repo" -F has_wiki=false -F has_projects=false -F has_discussions=false -F web_commit_signoff_required=false -F delete_branch_on_merge=true -F allow_merge_commit=true -F allow_squash_merge=true -F allow_rebase_merge=false >/dev/null
gh api -X PATCH "repos/$repo" -f 'security_and_analysis[secret_scanning][status]=enabled' -f 'security_and_analysis[secret_scanning_push_protection][status]=enabled' >/dev/null
gh api -X DELETE "repos/$repo/automated-security-fixes"
gh api -X DELETE "repos/$repo/vulnerability-alerts"
gh api -X PUT "repos/$repo/private-vulnerability-reporting"
gh api -X PUT "repos/$repo/actions/permissions" -F enabled=true -f allowed_actions=selected -F sha_pinning_required=true >/dev/null
gh api -X PUT "repos/$repo/actions/permissions/selected-actions" -F github_owned_allowed=true -F verified_allowed=false -f 'patterns_allowed[]=oven-sh/setup-bun@*'
gh api -X PUT "repos/$repo/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
gh api -X PUT "repos/$repo/actions/permissions/fork-pr-contributor-approval" -f approval_policy=all_external_contributors

for ruleset in "$here"/rulesets/*.json; do
  name="$(jq -r .name "$ruleset")"
  id="$(gh api "repos/$repo/rulesets" --jq ".[] | select(.name == \"$name\") | .id")"
  if [ -n "$id" ]; then
    gh api -X PUT "repos/$repo/rulesets/$id" --input "$ruleset" >/dev/null
  else
    gh api -X POST "repos/$repo/rulesets" --input "$ruleset" >/dev/null
  fi
done

printf '{"reviewers":[{"type":"User","id":%s}],"prevent_self_review":false,"can_admins_bypass":false,"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' "$owner" |
  gh api -X PUT "repos/$repo/environments/production" --input - >/dev/null
gh api "repos/$repo/environments/production/deployment-branch-policies" --jq '.branch_policies[].name' | grep -qx main ||
  gh api -X POST "repos/$repo/environments/production/deployment-branch-policies" -f name=main >/dev/null
