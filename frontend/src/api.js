const BASE_URL = 'http://localhost:8000'

// 서버 요청은 모두 여기서 한다. 실패하면 서버가 준 detail을 오류로 던진다.
export async function api(path, options = {}) {
  const res = await fetch(BASE_URL + path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(
      typeof body.detail === 'string' ? body.detail : '요청에 실패했습니다.',
    )
  }
  return res.status === 204 ? null : res.json()
}
