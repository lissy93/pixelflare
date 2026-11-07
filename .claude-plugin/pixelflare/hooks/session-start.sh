#!/bin/sh
# Says how to fix the plugin's settings when its tools can't connect

fix='run /plugin configure pixelflare@pixelflare and restart Claude Code'
only_if='Only raise this if the user wants Pixelflare and its tools are missing'
never='Never ask for an API key in chat'
key=${CLAUDE_PLUGIN_OPTION_API_KEY:-}
url=${CLAUDE_PLUGIN_OPTION_API_URL:-https://pixelflare.cc/api}

# the user sees this now, and Claude keeps it for when they ask for Pixelflare
warn() {
  cat <<EOF
{
  "systemMessage": "Pixelflare: $*",
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "Pixelflare plugin: $* $only_if. $never."
  }
}
EOF
  exit 0
}

if [ -z "$key" ]; then
  warn "no API key is set, so its tools won't load." \
    "Create one at https://pixelflare.cc/app/settings/api-keys, then $fix."
fi

# plain http is only for local dev, so the key never travels unencrypted
case $url in
  https://[A-Za-z0-9]* | http://localhost* | http://127.0.0.1*) ;;
  *) warn "the API URL must start with https://. To fix it, $fix." ;;
esac

# the MCP endpoint is appended to this, so a trailing slash gives a 404
case $url in
  */)
    warn "the API URL ends in a slash, so its tools can't connect." \
      "To fix it, $fix."
    ;;
esac
