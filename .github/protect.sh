#!/usr/bin/env bash
set -euo pipefail

repo="${1:-jensen-org/releases}"
here="$(cd "$(dirname "$0")" && pwd)"
owner="$(gh api users/pallandir --jq .id)"

gh api -X PATCH "repos/$repo" -F has_wiki=false -F has_projects=false -F delete_branch_on_merge=true -F allow_merge_commit=true -F allow_squash_merge=true -F allow_rebase_merge=false >/dev/null
gh api -X PATCH "repos/$repo" -f 'security_and_analysis[secret_scanning][status]=enabled' -f 'security_and_analysis[secret_scanning_push_protection][status]=enabled' >/dev/null
gh api -X PUT "repos/$repo/vulnerability-alerts"
gh api -X PUT "repos/$repo/automated-security-fixes"
gh api -X PUT "repos/$repo/private-vulnerability-reporting"
gh api -X PUT "repos/$repo/actions/permissions" -F enabled=true -f allowed_actions=selected >/dev/null
gh api -X PUT "repos/$repo/actions/permissions/selected-actions" -F github_owned_allowed=true -F verified_allowed=false -f 'patterns_allowed[]=oven-sh/setup-bun@*'
gh api -X PUT "repos/$repo/actions/permissions/workflow" -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false
gh api -X PUT "repos/$repo/actions/permissions/fork-pr-contributor-approval" -f approval_policy=all_external_contributors

if ! gh api "repos/$repo/git/ref/heads/release-tags" >/dev/null 2>&1; then
  tree="$(jq -n --rawfile license "$here/../LICENSE.md" --rawfile notices "$here/../THIRD-PARTY-NOTICES.md" \
    '{tree: [{path: "LICENSE.md", mode: "100644", type: "blob", content: $license}, {path: "THIRD-PARTY-NOTICES.md", mode: "100644", type: "blob", content: $notices}]}' |
    gh api -X POST "repos/$repo/git/trees" --input - --jq .sha)"
  commit="$(jq -n --arg tree "$tree" '{message: "chore: release tag target with no application source", tree: $tree, parents: []}' |
    gh api -X POST "repos/$repo/git/commits" --input - --jq .sha)"
  gh api -X POST "repos/$repo/git/refs" -f ref=refs/heads/release-tags -f sha="$commit" >/dev/null
fi

for ruleset in "$here"/rulesets/*.json; do
  gh api -X POST "repos/$repo/rulesets" --input "$ruleset" >/dev/null
done

for pair in production:main development:develop; do
  name="${pair%:*}" branch="${pair#*:}"
  if [ "$name" = production ]; then
    printf '{"reviewers":[{"type":"User","id":%s}],"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' "$owner" |
      gh api -X PUT "repos/$repo/environments/$name" --input - >/dev/null
  else
    printf '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' |
      gh api -X PUT "repos/$repo/environments/$name" --input - >/dev/null
  fi
  gh api -X POST "repos/$repo/environments/$name/deployment-branch-policies" -f name="$branch" >/dev/null
done
