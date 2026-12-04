#!/usr/bin/env bash
# Generate runtime-only nginx auth artifacts (never commit outputs).
# Loads optional frontend/p001/.env.local without printing secret values.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${P005_NGINX_RUNTIME_DIR:-$ROOT/infra/nginx/runtime}"
mkdir -p "$OUT_DIR"

load_env_file() {
  local f="$1"
  [[ -f "$f" ]] || return 0
  # shellcheck disable=SC1090
  set -a
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" =~ ^[[:space:]]*$ ]] && continue
    line="${line#export }"
    if [[ "$line" =~ ^(VITE_|P005_|P001_) ]]; then
      export "$line"
    fi
  done < "$f"
  set +a
}

load_env_file "$ROOT/frontend/p001/.env.local"
# Rotated demo/lab Basic (gitignored) — preferred for portfolio login prefill.
load_env_file "$ROOT/.runtime/p005-rotated-auth.env"

OPERATOR_USER="${P005_OPERATOR_USER:-${P001_API_USER:-operator}}"
OPERATOR_PASS="${P005_OPERATOR_PASS:-${P001_API_PASS:-${VITE_API_PASS:-operator}}}"
# Prefer dedicated operator pass; fall back to common local demo password only for lab.
if [[ -z "${P005_OPERATOR_PASS:-}" && -n "${VITE_API_USER:-}" && "${VITE_API_USER}" == "operator" ]]; then
  OPERATOR_PASS="${VITE_API_PASS:-operator}"
fi
VIEWER_USER="${P005_VIEWER_USER:-viewer}"
VIEWER_PASS="${P005_VIEWER_PASS:-viewer}"

MTX_USER="${P005_MTX_USER:-${VITE_MEDIAMTX_USER:-}}"
MTX_PASS="${P005_MTX_PASS:-${VITE_MEDIAMTX_PASS:-}}"

HTPASSWD="$OUT_DIR/htpasswd"
MTX_HDR_FILE="$OUT_DIR/mtx-authorization.header"
META="$OUT_DIR/meta.json"

# htpasswd via httpd image (apr1). Do not echo passwords.
docker run --rm httpd:2.4-alpine htpasswd -nbB "$OPERATOR_USER" "$OPERATOR_PASS" > "$HTPASSWD"
docker run --rm httpd:2.4-alpine htpasswd -nbB "$VIEWER_USER" "$VIEWER_PASS" >> "$HTPASSWD"

if [[ -n "$MTX_USER" && -n "$MTX_PASS" ]]; then
  TOKEN=$(printf '%s:%s' "$MTX_USER" "$MTX_PASS" | base64 | tr -d '\n')
  printf 'Basic %s\n' "$TOKEN" > "$MTX_HDR_FILE"
else
  # Empty → WHEP will fail closed rather than embed secrets in the SPA.
  printf '\n' > "$MTX_HDR_FILE"
fi

python3 - <<PY
import html
import json
from pathlib import Path

out = Path("$OUT_DIR")
mtx = (out / "mtx-authorization.header").read_text().strip()
user = """$OPERATOR_USER"""
password = """$OPERATOR_PASS"""
# Portfolio login page — runtime only (never commit). Prefills operator for demo entry.
login = f"""<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Smart Control Hub · 시연 로그인</title>
  <style>
    :root {{ color-scheme: dark; font-family: Pretendard, system-ui, sans-serif; }}
    body {{ margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #0f1419; color: #e8edf4; }}
    .card {{ width: min(420px, 92vw); background: #1a2332; border: 1px solid #2a3a4f;
      border-radius: 12px; padding: 1.5rem 1.35rem; }}
    h1 {{ font-size: 1.15rem; margin: 0 0 .35rem; }}
    p {{ color: #8b9cb3; font-size: .9rem; margin: 0 0 1rem; }}
    label {{ display: block; font-size: .8rem; color: #8b9cb3; margin: .65rem 0 .25rem; }}
    input {{ width: 100%; box-sizing: border-box; padding: .55rem .65rem; border-radius: 6px;
      border: 1px solid #2a3a4f; background: #0f1419; color: #e8edf4; font: inherit; }}
    button {{ margin-top: 1rem; width: 100%; padding: .65rem; border: 0; border-radius: 6px;
      background: #3d8bfd; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }}
    button:disabled {{ opacity: .6; cursor: wait; }}
    .err {{ color: #f76b6b; font-size: .85rem; min-height: 1.2em; margin-top: .5rem; }}
    .hint {{ font-size: .75rem; color: #8b9cb3; margin-top: .85rem; }}
  </style>
</head>
<body>
  <form class="card" id="login" autocomplete="on">
    <h1>Smart Control Hub · 포트폴리오 시연</h1>
    <p>operator 계정이 미리 채워져 있습니다. 입장만 누르면 관제 화면으로 이동합니다.</p>
    <label for="user">사용자</label>
    <input id="user" name="username" autocomplete="username" value="{html.escape(user, quote=True)}"/>
    <label for="pass">비밀번호</label>
    <input id="pass" name="password" type="password" autocomplete="current-password" value="{html.escape(password, quote=True)}"/>
    <button type="submit" id="go">관제 입장</button>
    <div class="err" id="err" role="alert"></div>
    <p class="hint">로컬 시연 전용 · 실제 고객사 운영 서비스 아님 · 자격은 Git/번들에 포함되지 않음</p>
  </form>
  <script>
  (function () {{
    var form = document.getElementById('login');
    var err = document.getElementById('err');
    var go = document.getElementById('go');
    form.addEventListener('submit', async function (e) {{
      e.preventDefault();
      err.textContent = '';
      go.disabled = true;
      var u = document.getElementById('user').value;
      var p = document.getElementById('pass').value;
      var token = btoa(unescape(encodeURIComponent(u + ':' + p)));
      try {{
        var res = await fetch('/api/v1/devices', {{
          headers: {{ Authorization: 'Basic ' + token }},
          credentials: 'same-origin'
        }});
        if (!res.ok) {{
          err.textContent = '로그인 실패 (HTTP ' + res.status + ')';
          go.disabled = false;
          return;
        }}
        sessionStorage.setItem('sch_p005_demo_basic', token);
        var secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = 'sch_p005_basic=' + token + '; Path=/; SameSite=Strict' + secure;
        location.replace('/');
      }} catch (ex) {{
        err.textContent = '연결 실패: ' + (ex && ex.message ? ex.message : ex);
        go.disabled = false;
      }}
    }});
  }})();
  </script>
</body>
</html>
"""
(out / "login.html").write_text(login)
meta = {
  "htpasswdUsers": [user, "$VIEWER_USER"],
  "mtxAuthorizationConfigured": bool(mtx.startswith("Basic ")),
  "mtxAuthorizationLength": len(mtx),
  "loginHtml": True,
  "note": "plaintext secrets not recorded; login.html is runtime-only",
}
(out / "meta.json").write_text(json.dumps(meta, indent=2) + "\n")
print("nginx_runtime_auth ok mtx_configured=", meta["mtxAuthorizationConfigured"], "login_html=1")
PY

# Export paths for callers
echo "$HTPASSWD"
echo "$MTX_HDR_FILE"
