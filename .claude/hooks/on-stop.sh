#!/bin/bash
# Bitiş kontrolü: scripts/check.sh başarısızsa Claude'u hatayla geri gönderir.
# Sonsuz döngüyü önlemek için oturum başına en fazla 3 deneme.
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -f scripts/check.sh ] || exit 0

input=$(cat)
sid=$(printf '%s' "$input" | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
sayac="${TMPDIR:-/tmp}/claude-stop-${sid:-oturum}"
n=$(cat "$sayac" 2>/dev/null || echo 0)

if bash scripts/check.sh >&2; then
  rm -f "$sayac"
  exit 0
fi

n=$((n + 1))
echo "$n" > "$sayac"
if [ "$n" -ge 3 ]; then
  echo "Kontroller 3 denemede geçmedi; durumu kullanıcıya bildir." >&2
  exit 0
fi
echo "Kontroller başarısız (deneme $n/3). Hatayı düzelt ve tekrar dene." >&2
exit 2
