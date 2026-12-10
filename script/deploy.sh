#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-/home/awabah-dev-agent/htdocs/scripts/.env}"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
else
  echo "Warning: $ENV_FILE not found" >&2
fi

#############################################
# Git Deployment Script for VPS
# Pulls the configured branch from GitHub
# into a local clone folder (BACKUP_DIR),
# then copies source files into PROJECT_DIR.
#############################################

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# ---------- Configuration (via .env) ----------
REPO_PATH="${REPO_PATH:-}"
REPO_CLEAN_PATH="${REPO_PATH#https://}"
REPO_CLEAN_PATH="${REPO_CLEAN_PATH#http://}"
REPO_CLEAN_PATH="${REPO_CLEAN_PATH#github.com/}"

: "${GITHUB_DEPLOY_TOKEN:?GITHUB_DEPLOY_TOKEN is required in environment or .env}"
: "${REPO_CLEAN_PATH:?REPO_PATH (e.g. my-org/my-repo.git) is required in environment or .env}"
: "${BASE_DIR:?BASE_DIR is required in environment or .env}"
: "${PROJECT_NAME:?PROJECT_NAME is required in environment or .env}"

COMPANY="${COMPANY:-N/A}"
COMPANY_EMAIL="${COMPANY_EMAIL:-N/A}"
SOFTWARE_VERSION="${SOFTWARE_VERSION:-N/A}"

SUB_PATH="${SUB_PATH:-}"
BRANCH_NAME="${BRANCH_NAME:-dev}"
ARCHIVE_FOLDER="${ARCHIVE_FOLDER:-repo_clone}"
DATE_FORMAT="${DATE_FORMAT:-+%Y-%m-%d %H:%M:%S}"

DELETE_BACKUP_AFTER_COPY="${DELETE_BACKUP_AFTER_COPY:-0}"
COPY_VERBOSE="${COPY_VERBOSE:-0}"
AUTO_INSTALL_REQUIRED_PACKAGES="${AUTO_INSTALL_REQUIRED_PACKAGES:-1}"
DEPLOYED_SHA_FILE_NAME="${DEPLOYED_SHA_FILE_NAME:-.last_deployed_sha}"
DEPLOY_LOG_TEMPLATE="${DEPLOY_LOG_TEMPLATE:-deploy_log.XXXXXXXX}"
DEPLOY_LOG_LINES="${DEPLOY_LOG_LINES:-60}"
RESEND_RESP_TEMPLATE="${RESEND_RESP_TEMPLATE:-resend_resp.XXXXXXXX}"

# Resend notification settings (via .env)
RESEND_API_URL="${RESEND_API_URL:-https://api.resend.com/emails}"
RESEND_API_KEY="${RESEND_API_KEY:-}"
RESEND_FROM="${RESEND_FROM:-}"
RESEND_TO="${RESEND_TO:-}"
RESEND_NOTIFY_ENABLED="${RESEND_NOTIFY_ENABLED:-1}"
RESEND_NOTIFY_ON_NOOP="${RESEND_NOTIFY_ON_NOOP:-0}"
RESEND_BADGE_SUCCESS="${RESEND_BADGE_SUCCESS:-#16a34a}"
RESEND_BADGE_NOOP="${RESEND_BADGE_NOOP:-#ca8a04}"
RESEND_BADGE_FAILED="${RESEND_BADGE_FAILED:-#dc2626}"

# Derived / runtime state
AUTH_REPO_URL="https://${GITHUB_DEPLOY_TOKEN}@github.com/${REPO_CLEAN_PATH}"
SAFE_REPO_URL="https://github.com/${REPO_CLEAN_PATH}"

BACKUP_DIR="${BASE_DIR}/${ARCHIVE_FOLDER}"
if [[ -n "$SUB_PATH" ]]; then
  PROJECT_DIR="${BASE_DIR}/${PROJECT_NAME}/${SUB_PATH}"
  PUBLISH_SRC_DIR="${BACKUP_DIR}/${SUB_PATH}"
else
  PROJECT_DIR="${BASE_DIR}/${PROJECT_NAME}"
  PUBLISH_SRC_DIR="${BACKUP_DIR}"
fi

GIT_BRANCH="${BRANCH_NAME}"
DEPLOYED_SHA_FILE="${PROJECT_DIR}/${DEPLOYED_SHA_FILE_NAME}"

DEPLOY_DATE="$(date "$DATE_FORMAT")"
NODE_VERSION="$(command -v node >/dev/null 2>&1 && node --version 2>/dev/null || echo 'N/A')"
DEPLOY_PERFORMED="0"
DEPLOY_SUMMARY_TEXT=""
SUMMARY_SHOWN="0"
RESEND_SENT="0"

DEPLOY_LOG_FILE="$(mktemp -t "$DEPLOY_LOG_TEMPLATE" 2>/dev/null || echo "${TMPDIR:-/tmp}/deploy_log.$$")"

#############################################
# Logging & Output Helpers
#############################################

strip_ansi() {
  local esc
  esc=$(printf '\033')
  sed "s/${esc}\[[0-9;]*[a-zA-Z]//g"
}

escape_html() {
  local s="${1:-}"
  s="${s//&/&amp;}"
  s="${s//</&lt;}"
  s="${s//>/&gt;}"
  s="${s//\"/&quot;}"
  printf '%s' "$s"
}

_log() {
  command -v logger >/dev/null 2>&1 && logger "$*" || true
}

append_deploy_log() {
  local line="$*"
  if [[ -n "${DEPLOY_LOG_FILE:-}" ]]; then
    printf '%s\n' "$line" >> "$DEPLOY_LOG_FILE" 2>/dev/null || true
  fi
}

display_wcd() {
  local msg="Working Directory: $(pwd)"
  echo "$msg" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_status() {
  local stamp msg
  stamp="$(date "$DATE_FORMAT")"
  msg="[${stamp}] $1"
  echo -e "${GREEN}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_warning() {
  local msg="[WARNING] $1"
  echo -e "${YELLOW}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_success() {
  local msg="✓ $1"
  echo -e "${GREEN}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_error() {
  local msg="✗ $1"
  echo -e "${RED}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_info() {
  local msg="ℹ $1"
  echo -e "${YELLOW}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_action() {
  local msg="→ $1"
  echo -e "${BLUE}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

print_skip() {
  local msg="⊘ $1"
  echo -e "${YELLOW}${msg}${NC}" >&2
  _log "$msg"
  append_deploy_log "$msg"
}

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    print_error "Required command not found: $1"
    exit 1
  fi
}

#############################################
# Dependency Checks
#############################################

install_required_packages() {
  if [[ "${AUTO_INSTALL_REQUIRED_PACKAGES}" != "1" ]]; then
    print_info "AUTO_INSTALL_REQUIRED_PACKAGES disabled; skipping automatic dependency install."
    return 0
  fi

  print_info "Checking for missing required packages..."

  local apt_pkgs="" brew_pkgs="" dnf_pkgs=""
  command -v git >/dev/null 2>&1    || { apt_pkgs="$apt_pkgs git"; brew_pkgs="$brew_pkgs git"; dnf_pkgs="$dnf_pkgs git"; }
  command -v jq >/dev/null 2>&1     || { apt_pkgs="$apt_pkgs jq"; brew_pkgs="$brew_pkgs jq"; dnf_pkgs="$dnf_pkgs jq"; }
  command -v curl >/dev/null 2>&1   || { apt_pkgs="$apt_pkgs curl"; brew_pkgs="$brew_pkgs curl"; dnf_pkgs="$dnf_pkgs curl"; }
  command -v rsync >/dev/null 2>&1  || { apt_pkgs="$apt_pkgs rsync"; brew_pkgs="$brew_pkgs rsync"; dnf_pkgs="$dnf_pkgs rsync"; }
  command -v grep >/dev/null 2>&1   || { apt_pkgs="$apt_pkgs grep"; brew_pkgs="$brew_pkgs grep"; dnf_pkgs="$dnf_pkgs grep"; }
  command -v sed >/dev/null 2>&1    || { apt_pkgs="$apt_pkgs sed"; brew_pkgs="$brew_pkgs gnu-sed"; dnf_pkgs="$dnf_pkgs sed"; }
  command -v awk >/dev/null 2>&1    || { apt_pkgs="$apt_pkgs gawk"; dnf_pkgs="$dnf_pkgs gawk"; }
  command -v shasum >/dev/null 2>&1 || { apt_pkgs="$apt_pkgs perl"; dnf_pkgs="$dnf_pkgs perl-Digest-SHA"; }
  command -v logger >/dev/null 2>&1 || { apt_pkgs="$apt_pkgs util-linux"; dnf_pkgs="$dnf_pkgs util-linux"; }
  command -v node >/dev/null 2>&1   || { apt_pkgs="$apt_pkgs nodejs npm"; brew_pkgs="$brew_pkgs node"; dnf_pkgs="$dnf_pkgs nodejs npm"; }

  local sudo=""
  if command -v apt-get >/dev/null 2>&1 && [[ -n "$apt_pkgs" ]]; then
    [[ "$(id -u)" -ne 0 ]] && sudo="sudo"
    print_action "apt-get update + install:${apt_pkgs}"
    $sudo apt-get update -y >/dev/null 2>&1 && $sudo apt-get install -y --no-install-recommends $apt_pkgs >/dev/null 2>&1 || print_warning "apt-get install failed."
  elif command -v brew >/dev/null 2>&1 && [[ -n "$brew_pkgs" ]]; then
    print_action "brew install:${brew_pkgs}"
    brew install $brew_pkgs >/dev/null 2>&1 || print_warning "brew install failed."
  elif command -v dnf >/dev/null 2>&1 && [[ -n "$dnf_pkgs" ]]; then
    [[ "$(id -u)" -ne 0 ]] && sudo="sudo"
    print_action "dnf install -y:${dnf_pkgs}"
    $sudo dnf install -y $dnf_pkgs >/dev/null 2>&1 || print_warning "dnf install failed."
  elif command -v yum >/dev/null 2>&1 && [[ -n "$dnf_pkgs" ]]; then
    [[ "$(id -u)" -ne 0 ]] && sudo="sudo"
    print_action "yum install -y:${dnf_pkgs}"
    $sudo yum install -y $dnf_pkgs >/dev/null 2>&1 || print_warning "yum install failed."
  fi

  if command -v npm >/dev/null 2>&1; then
    if ! command -v yarn >/dev/null 2>&1; then
      print_action "npm install -g yarn..."
      npm install -g yarn >/dev/null 2>&1 || print_warning "npm install -g yarn failed."
    fi
    if ! command -v pm2 >/dev/null 2>&1; then
      print_action "npm install -g pm2..."
      npm install -g pm2 >/dev/null 2>&1 || print_warning "npm install -g pm2 failed."
    fi
  fi
}

check_all_packages_is_installed() {
  local cmd
  for cmd in git cp logger node npx yarn jq pm2 curl rsync shasum awk sed grep tr basename dirname mkdir date mktemp; do
    require_cmd "$cmd"
  done
  print_success "All required commands are available."
}

#############################################
# Git & SHA Helpers
#############################################

prepare_git_clone() {
  mkdir -p "$BACKUP_DIR"
  cd "$BACKUP_DIR"
  display_wcd

  if [[ ! -d .git ]]; then
    print_action "Initializing Git repository in ${BACKUP_DIR}..."
    git init
    git remote add origin "$AUTH_REPO_URL"
  else
    if git remote get-url origin >/dev/null 2>&1; then
      git remote set-url origin "$AUTH_REPO_URL"
    else
      git remote add origin "$AUTH_REPO_URL"
    fi
  fi

  print_action "Fetching origin/${GIT_BRANCH}..."
  git fetch --depth=1 origin "$GIT_BRANCH"
  git checkout -B "$GIT_BRANCH" "FETCH_HEAD"
  git remote set-url origin "$SAFE_REPO_URL"

  if [[ ! -f .gitignore ]]; then
    cat <<'EOF' > .gitignore
__pycache__/
*.pyc
.env
.venv/
node_modules/
.DS_Store
EOF
  fi

  print_success "Clone updated to ${GIT_BRANCH} ($(git rev-parse --short HEAD))."
}

get_current_sha() {
  if [[ -d "$BACKUP_DIR/.git" ]]; then
    git -C "$BACKUP_DIR" rev-parse --verify "refs/heads/${GIT_BRANCH}" 2>/dev/null || echo ""
  else
    echo ""
  fi
}

get_deployed_sha() {
  if [[ -f "$DEPLOYED_SHA_FILE" ]]; then
    tr -d '[:space:]' < "$DEPLOYED_SHA_FILE" 2>/dev/null || echo ""
  else
    echo ""
  fi
}

save_deployed_sha() {
  local sha
  sha="$(get_current_sha)"
  if [[ -z "$sha" ]]; then
    print_warning "Could not determine current SHA; deploy marker not updated."
    return 1
  fi
  mkdir -p "$(dirname "$DEPLOYED_SHA_FILE")"
  printf '%s\n' "$sha" > "$DEPLOYED_SHA_FILE"
  print_info "Saved deploy marker SHA: $(git -C "$BACKUP_DIR" rev-parse --short "$sha" 2>/dev/null || echo "$sha")"
}

has_deployed_changes() {
  local current_sha deployed_sha
  current_sha="$(get_current_sha)"
  deployed_sha="$(get_deployed_sha)"

  if [[ -z "$deployed_sha" ]]; then
    print_info "No previous deploy marker found (${DEPLOYED_SHA_FILE}); deployment required."
    return 0
  fi
  if [[ -z "$current_sha" ]]; then
    print_warning "Current SHA unknown; proceeding with deployment."
    return 0
  fi
  if [[ "$current_sha" != "$deployed_sha" ]]; then
    print_info "New commit detected (${deployed_sha:0:7} -> ${current_sha:0:7})."
    return 0
  fi

  print_info "Deploy marker already matches commit ${current_sha:0:7} on ${GIT_BRANCH}."
  return 1
}

#############################################
# Source & PM2 Helpers
#############################################

resolve_source_dir() {
  if [[ -n "${PUBLISH_SRC_DIR:-}" && -d "$PUBLISH_SRC_DIR" ]]; then
    printf '%s\n' "$PUBLISH_SRC_DIR"
    return 0
  fi
  if [[ -d "${BACKUP_DIR}/site" ]]; then
    printf '%s\n' "${BACKUP_DIR}/site"
    return 0
  fi
  if [[ -d "$BACKUP_DIR" ]]; then
    printf '%s\n' "$BACKUP_DIR"
    return 0
  fi
  return 1
}

get_app_name() {
  local name=""
  if [[ -f "${PROJECT_DIR}/package.json" ]]; then
    name="$(jq -r '.name // empty' "${PROJECT_DIR}/package.json" 2>/dev/null || echo "")"
  fi
  if [[ -z "$name" || "$name" == "null" ]]; then
    name="$(basename "$PROJECT_DIR" | tr -C 'A-Za-z0-9_-' '-')"
  fi
  printf '%s\n' "$name"
}

resolve_start_command() {
  local dir="${1:-$PROJECT_DIR}"
  local pkg="${dir}/package.json"

  if [[ -f "$pkg" ]]; then
    local script_start
    script_start="$(jq -r '.scripts.start // empty' "$pkg" 2>/dev/null || echo "")"
    if [[ -n "$script_start" && "$script_start" != "null" ]]; then
      printf '%s\n' "$script_start"
      return 0
    fi
    if [[ -d "${dir}/.next" ]] || jq -e '.dependencies.next // .devDependencies.next' "$pkg" >/dev/null 2>&1; then
      echo "npx next start"
      return 0
    fi
  fi

  [[ -f "${dir}/server.js" ]] && { echo "node server.js"; return 0; }
  echo "node index.js"
}

is_pm2_app_registered() {
  local app_name="$1"
  local registered_names
  registered_names="$(pm2 jlist 2>/dev/null | jq -r '.[].name // empty' 2>/dev/null || echo "")"
  [[ -n "$registered_names" ]] && printf '%s\n' "$registered_names" | grep -Fxq "$app_name"
}

start_or_reload_pm2_app() {
  local dir="${1:-$PROJECT_DIR}"
  local app_name start_cmd
  app_name="$(get_app_name)"
  start_cmd="$(resolve_start_command "$dir")"

  if is_pm2_app_registered "$app_name"; then
    print_action "Reloading PM2 app '${app_name}'..."
    if pm2 reload "$app_name" --update-env >/dev/null 2>&1; then
      pm2 save >/dev/null 2>&1 || print_warning "pm2 save failed after reload."
      print_success "PM2 app '${app_name}' reloaded."
      return 0
    fi
    print_warning "pm2 reload failed for '${app_name}'; restarting via pm2 start..."
  else
    print_action "Starting PM2 app '${app_name}' with: ${start_cmd}"
  fi

  if ( cd "$dir" && pm2 start "$start_cmd" --name "$app_name" --cwd "$dir" ); then
    pm2 save >/dev/null 2>&1 || print_warning "pm2 save failed after start."
    print_success "PM2 app '${app_name}' is running."
    return 0
  fi

  print_error "Failed to start or reload PM2 app '${app_name}'."
  return 1
}

cleanup_backup_dir() {
  if [[ "${DELETE_BACKUP_AFTER_COPY}" != "1" ]]; then
    print_info "DELETE_BACKUP_AFTER_COPY=${DELETE_BACKUP_AFTER_COPY}; keeping clone at ${BACKUP_DIR}."
    return 0
  fi
  if [[ -d "$BACKUP_DIR" ]]; then
    print_action "Removing clone directory ${BACKUP_DIR}..."
    rm -rf -- "$BACKUP_DIR"
    print_success "Removed ${BACKUP_DIR}."
  fi
}

show_summary() {
  local sha short_sha last_msg author
  sha="$(get_current_sha)"
  short_sha="${sha:0:7}"
  if [[ -n "$sha" && -d "$BACKUP_DIR/.git" ]]; then
    last_msg="$(git -C "$BACKUP_DIR" log -1 --pretty=%s "$sha" 2>/dev/null || echo "N/A")"
    author="$(git -C "$BACKUP_DIR" log -1 --pretty=%an "$sha" 2>/dev/null || echo "N/A")"
  else
    last_msg="N/A"
    author="N/A"
  fi

  DEPLOY_SUMMARY_TEXT=$(cat <<EOF
Deployment Summary
------------------
Company:      ${COMPANY} (${COMPANY_EMAIL})
Version:      ${SOFTWARE_VERSION}
Date:         ${DEPLOY_DATE}
Branch:       ${GIT_BRANCH}
Commit:       ${short_sha:-N/A}
Author:       ${author}
Message:      ${last_msg}
Target Dir:   ${PROJECT_DIR}
Node Version: ${NODE_VERSION}
Deployed:     ${DEPLOY_PERFORMED}
EOF
)
  printf '\n%s\n' "$DEPLOY_SUMMARY_TEXT" >&2
  append_deploy_log "$DEPLOY_SUMMARY_TEXT"
  SUMMARY_SHOWN="1"
}

#############################################
# Resend Email Notification
#############################################

send_resend_notification() {
  local exit_code="$1"

  if [[ "${RESEND_SENT}" == "1" ]]; then
    return 0
  fi
  RESEND_SENT="1"

  if [[ "${RESEND_NOTIFY_ENABLED}" != "1" ]]; then
    return 0
  fi

  if [[ -z "${RESEND_API_KEY}" || -z "${RESEND_FROM}" || -z "${RESEND_TO}" ]]; then
    echo "Warning: Resend email skipped — RESEND_API_KEY, RESEND_FROM, or RESEND_TO is not set." >&2
    return 0
  fi

  if ! command -v curl >/dev/null 2>&1 || ! command -v jq >/dev/null 2>&1; then
    echo "Warning: Resend email skipped — curl or jq is unavailable." >&2
    return 0
  fi

  local status_label badge_color subject sha short_sha recent_logs text_body html_body recipients_json payload http_code resp_body tmp_resp

  if [[ "$exit_code" -eq 0 ]]; then
    if [[ "${DEPLOY_PERFORMED}" != "1" && "${RESEND_NOTIFY_ON_NOOP}" != "1" ]]; then
      return 0
    fi
    if [[ "${DEPLOY_PERFORMED}" == "1" ]]; then
      status_label="SUCCESS"
      badge_color="$RESEND_BADGE_SUCCESS"
    else
      status_label="NO CHANGES (UP TO DATE)"
      badge_color="$RESEND_BADGE_NOOP"
    fi
  else
    status_label="FAILED (exit ${exit_code})"
    badge_color="$RESEND_BADGE_FAILED"
  fi

  sha="$(get_current_sha)"
  short_sha="${sha:0:7}"
  subject="[${status_label}] Deploy ${PROJECT_NAME} (${GIT_BRANCH}${short_sha:+ @ ${short_sha}})"

  recent_logs=""
  if [[ -n "${DEPLOY_LOG_FILE:-}" && -f "$DEPLOY_LOG_FILE" ]]; then
    recent_logs="$(tail -n "$DEPLOY_LOG_LINES" "$DEPLOY_LOG_FILE" | strip_ansi || true)"
  fi

  text_body="${DEPLOY_SUMMARY_TEXT:-Project: ${PROJECT_NAME} | Branch: ${GIT_BRANCH} | Exit Code: ${exit_code}}"
  if [[ -n "$recent_logs" ]]; then
    text_body="${text_body}

Recent Log Output
----------------
${recent_logs}"
  fi

  html_body="<div style=\"font-family:sans-serif;line-height:1.5;color:#111827;\">
<p><span style=\"display:inline-block;padding:4px 10px;border-radius:4px;background:${badge_color};color:#ffffff;font-weight:600;\">$(escape_html "$status_label")</span></p>
<pre style=\"background:#f9fafb;padding:12px;border-radius:6px;border:1px solid #e5e7eb;overflow-x:auto;\">$(escape_html "$DEPLOY_SUMMARY_TEXT")</pre>
<h3>Recent Log Output</h3>
<pre style=\"background:#111827;color:#f9fafb;padding:12px;border-radius:6px;overflow-x:auto;font-size:12px;\">$(escape_html "$recent_logs")</pre>
</div>"

  recipients_json="$(
    printf '%s\n' "$RESEND_TO" \
      | awk -F',' '{for (i=1; i<=NF; i++) {gsub(/^[[:space:]]+|[[:space:]]+$/, "", $i); if ($i != "") print $i}}' \
      | jq -R . \
      | jq -s .
  )"

  if [[ "$recipients_json" == "[]" ]]; then
    echo "Warning: Resend email skipped — no valid recipients in RESEND_TO." >&2
    return 0
  fi

  payload="$(jq -n \
    --arg from "$RESEND_FROM" \
    --argjson to "$recipients_json" \
    --arg subject "$subject" \
    --arg text "$text_body" \
    --arg html "$html_body" \
    '{from: $from, to: $to, subject: $subject, text: $text, html: $html}')"

  tmp_resp="$(mktemp -t "$RESEND_RESP_TEMPLATE" 2>/dev/null || echo "${TMPDIR:-/tmp}/resend_resp.$$")"
  http_code="$(curl -sS -o "$tmp_resp" -w '%{http_code}' \
    -X POST "$RESEND_API_URL" \
    -H "Authorization: Bearer ${RESEND_API_KEY}" \
    -H "Content-Type: application/json" \
    -d "$payload" 2>/dev/null || echo "000")"
  resp_body="$(cat "$tmp_resp" 2>/dev/null || true)"
  rm -f "$tmp_resp" 2>/dev/null || true

  if [[ "$http_code" =~ ^2[0-9]{2}$ ]]; then
    echo "Resend notification sent (HTTP ${http_code})." >&2
  else
    echo "Warning: Resend notification failed (HTTP ${http_code}): ${resp_body}" >&2
  fi
}

on_exit() {
  local exit_code=$?
  set +e

  if [[ "${SUMMARY_SHOWN}" != "1" ]]; then
    show_summary
  fi

  send_resend_notification "$exit_code"

  rm -f "${DEPLOY_LOG_FILE:-}" 2>/dev/null || true
  return "$exit_code"
}

trap on_exit EXIT HUP INT TERM

#############################################
# Main Deploy Pipeline
#############################################

deploy_app() {
  local src_dir dst_dir
  dst_dir="$PROJECT_DIR"

  if ! src_dir="$(resolve_source_dir)"; then
    print_error "Cannot resolve source directory inside ${BACKUP_DIR}."
    exit 1
  fi

  mkdir -p "$dst_dir"

  if ! has_deployed_changes; then
    print_skip "Skipping copy, install, build, and PM2 restart — already up to date."
    return 0
  fi

  print_action "Syncing files from '${src_dir}' to '${dst_dir}'..."
  local rsync_flags="-aAX --numeric-ids"
  [[ "${COPY_VERBOSE}" == "1" ]] && rsync_flags="${rsync_flags}v"

  rsync $rsync_flags \
    --delete \
    --exclude='.git' \
    --exclude='node_modules' \
    --exclude='.next' \
    --exclude='.env' \
    --exclude='.env.*' \
    --exclude='.last_deployed_sha' \
    "${src_dir}/" "${dst_dir}/"

  print_success "Files synced to ${dst_dir}."

  if [[ -f "${dst_dir}/package.json" ]]; then
    print_action "Running yarn install in ${dst_dir}..."
    (
      cd "$dst_dir"
      display_wcd
      yarn install --frozen-lockfile || yarn install
    )
    print_success "yarn install completed."

    if jq -e '.scripts.build' "${dst_dir}/package.json" >/dev/null 2>&1; then
      print_action "Running yarn build in ${dst_dir}..."
      (
        cd "$dst_dir"
        display_wcd
        yarn build
      )
      print_success "yarn build completed."
    fi

    start_or_reload_pm2_app "$dst_dir"
  fi

  save_deployed_sha
  DEPLOY_PERFORMED="1"
}

main() {
  install_required_packages
  check_all_packages_is_installed
  prepare_git_clone
  deploy_app
  show_summary
  cleanup_backup_dir
}

main "$@"