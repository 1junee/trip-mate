import { useState } from "react"
import { api, planStream } from "../api"
import SaveToMyPlans from "./SaveToMyPlans.jsx"

function Plan() {
    
    const [request, setRequest] = useState('')
    const [plan, setPlan] = useState(null)
    const [loading, setLoading] = useState(false)
    const [keywords, setKeywords] = useState([])

    async function send(e) {
        e.preventDefault()

        setLoading(true)
        setPlan(null)
        setKeywords([])

        // console.log(request)        
        // const data = await api('/api/plan', {
        //     method: 'POST',
        //     headers: { "Content-Type": 'application/json' },
        //     body: JSON.stringify({ request: request })
        // })

        const data = await planStream(
            request,
            (keyword) => { 
                // [박물관, 공원], 식당
                return setKeywords((prev) => { return [...prev, keyword] })
            }
        )

        setPlan(data)
        // console.log(plan)
        setLoading(false)
    }

    // return <h1>Plan</h1>
    return (
        <div className="container">
            <form action="" onSubmit={ send }>
                <input 
                    type="text" 
                    value={ request } 
                    onChange={ (e) => { setRequest(e.target.value) } } 
                />
                {/* <button>제출</button> */}
                <button disabled={ loading }> { loading ? '계획 짜는 중...': '제출' }</button>
            </form>

            {/* 키워드 출력 */}

            {
                loading && (
                    <div>
                        { keywords.map((keyword, index) => {  
                            return <p key={ index }>{ keyword } 찾는 중.. </p>
                        } )}
                    </div>
                )
            }


            {/* 화면에 plan 추가 */}
            { plan && (
                <div>
                    <h2>{ plan.title }</h2>
                    { plan.days.map((day) => (
                        <div key={ day.day }>
                            <p>{ day.day }일차</p>
                            { day.stops.map((stop) => (
                                <p key={ stop.contentid }>
                                    { stop.time } { stop.title }: { stop.reason }
                                </p>
                            )) }
                        </div>
                    ))}
                </div>
            )}

            { plan && <SaveToMyPlans plan={ plan } /> }

        </div>
    )
}

export default Plan
