import { useState } from "react"

function Chat() {

    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')

    function send(e) {
        e.preventDefault()

        const question = {role: 'user', content: input}
        setMessages([...messages, question])
        setInput('')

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
        </div>
    )
}


export default Chat
