import { useEffect, useRef, useState } from "react"
import { chatStream } from "../api"

function Chat() {

    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')

    const bottomRef = useRef(null)   // 맨 끝 빈 div를 가리킬 표식

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])                   // messages가 바뀔 때마다 실행

    async function send(e) {
        e.preventDefault()
        // 1. 사용자 입력 표시하기
        const question = { role: 'user', content: input }
        const answer = { role: 'assistant', content: '' }
        const history = [...messages, question]   // 서버에 보낼 대화 (빈 답변은 뺀다)

        setMessages([...history, answer])
        setInput('')

        // 2. 요청 보내기
        await chatStream(history, (text) => {
            setMessages((prev) => {
                // 마지막 줄
                const last = prev[prev.length - 1]
                // 그 줄을 복사하고 글 조각 붙이기
                const updated = { ...last, content: last.content + text }
                // 마지막 줄을 뺀 나머지 + 바뀐 줄
                return [...prev.slice(0, -1), updated]
            })
        })
    }

    return (
        <div className="container">
            <h1>여행 도우미</h1>
            <form action="" onSubmit={ send }>
                <input type="text" value={input} onChange={(e) => { setInput(e.target.value) }} />
                <button>보내기</button>
            </form>
            { messages.map((message, index) => {  
                return <p key={ index }>{ message.role } : { message.content }</p>
            }) }
            <div ref={ bottomRef }></div>
        </div>
    )
}


export default Chat
