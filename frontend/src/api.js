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

export async function chatStream(messages, onText) {
    // 1. 요청 보내기
    const res = await fetch(BASE_URL + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({messages: messages})
    })
    // const text = await res.text()
    // return text

    // 2. 조각 읽기
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''


    while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
            break
        }
        // 3. 버퍼 만들기
        buffer = buffer + decoder.decode(value, { stream: true })
        // 첨성대는 ???? ????\n\n ??????/??
        const parts = buffer.split('\n\n')
        buffer = parts.pop()

        // 4. 글만 꺼내서 넘기기
        for (const part of parts) {
            if (part.startsWith("data: ")) {
                const data = JSON.parse(part.slice(6))
                if (data.text) {
                    // console.log(data.text)
                    onText(data.text)
                }
            }
        }

        // const chunk = decoder.decode(value, { stream: true })
        // console.log(chunk)
    }
}


export async function planStream(request, onKeyword) {
    // 1. 요청 보내기
    const res = await fetch(BASE_URL + '/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({request: request})
    })

    // 2. 조각 읽기
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let plan = null

    while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
            break
        }
        // 3. 버퍼 만들기
        buffer = buffer + decoder.decode(value, { stream: true })
        // 첨성대는 ???? ????\n\n ??????/??
        const parts = buffer.split('\n\n')
        buffer = parts.pop()


        // 4. 글만 꺼내서 넘기기
        for (const part of parts) {
            if (part.startsWith("data: ")) {
                const data = JSON.parse(part.slice(6))
                // if (data.text) {
                //     onText(data.text)
                // }
                // 박물관 검색중
                if (data.keyword) {
                    onKeyword(data.keyword)
                }
                if (data.plan) {
                    plan = data.plan
                }
            }
        }
    }
    return plan
}
