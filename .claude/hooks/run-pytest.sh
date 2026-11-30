#!/bin/bash
# Stop 훅: 끝내기 전에 backend/에서 pytest를 돌린다. 실패하면 종료를 막는다.

# 이미 이 훅 때문에 이어서 일하는 중이면 다시 막지 않는다 (같은 실패로 무한 루프 방지)
if [ "$(cat | jq -r '.stop_hook_active')" = "true" ]; then
  exit 0
fi

cd "$CLAUDE_PROJECT_DIR/backend" || exit 0
out=$(uv run pytest -q 2>&1)
if [ $? -ne 0 ]; then
  echo "pytest 실패. 고친 뒤 다시 확인하세요:" >&2
  echo "$out" | tail -40 >&2
  exit 2   # 2 = 끝내지 못하게 막고 stderr를 Claude에게 전달
fi
exit 0
