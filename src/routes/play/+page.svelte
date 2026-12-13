<script lang="ts">
    import DateComponent from "#lib/components/Date.svelte";
    import daily from "../../lib/data/daily.json"
    import valuations from "../../lib/data/valuations.json"
let x = $state(-100)
let y = $state(-100)
let isHovering = $state(false)
let isSelecting = $state(false)

let currentIndex = $state(0)
let score = $state(0)
let selected = $state('');
let alreadySelected = $state(false)

const questions = daily[0].questions
let q = $derived(questions[currentIndex])
let a = $derived(questions[currentIndex].answer)
let answerState = $state('')

let companyValuations = $derived(
    q.companies
        .map((company) => valuations.find((info) => info.id === company))
        .filter((info) => info !== undefined)
)

function checkAnswer(response:string){
    if (!alreadySelected){
        alreadySelected = true
    selected = response
        if (response === a){
            answerState = "correct"
            score += 1
            console.log(score)
        }
        else{
            answerState = "false"
        }
}}
function nextQuestion(){
    if (score > 0){
    currentIndex += 1
    alreadySelected = false
    selected = ''
    }
}

function shortNumber(number:number){
    if (number >= 1000000000){
        return (number / 1000000000).toFixed(1) + "B"
    }
    else if (number >= 1000000){
        return (number / 1000000).toFixed(1) + "M"
    }
    return number.toLocaleString("en-GB")
}


function mouseMove(event: MouseEvent){
    x = event.clientX
    y = event.clientY
    const target = event.target as HTMLElement
    const isElementHoverable = target?.closest('a,button,.hidden')
    const isElementSelectable = target?.closest('h1,h2,h3,h4,h5,h6,span,p,strong')
    if (isElementHoverable){
        isHovering = true
            isSelecting = false

    }
    else if (isElementSelectable){
        isSelecting = true
    }
    else{
        isHovering = false
        isSelecting = false

    }
}

function capitaliseFirstLetter(text:string){
    return text.charAt(0).toUpperCase() + text.slice(1)
}
function dashedDateToWordedDate(dashedDate:string): string {
    const dateParts = dashedDate.split('-')
    const year = parseInt(dateParts[0])
    const month = parseInt(dateParts[1]) - 1
    const day = parseInt(dateParts[2])
    const date = new Date(year, month, day)
    return getWordedDate(date)
}
function getWordedDate(date:Date): string {
        const day = date.getDate()
        const weekday = date.toLocaleDateString('en-GB', { weekday: 'long'})
        const month = date.toLocaleDateString('en-GB', { month: 'long'})
        const year = date.getFullYear()
        return `${weekday}, ${day}${getOrdinalEnding(day)} ${month}, ${year}`

    }
function getOrdinalEnding(day:number): string {
        const dayString : string = String(day)
        if ((dayString == '11') || (dayString == '12') || (dayString == '13')){
            return 'th'
        }
        else if ((dayString).at(-1) == '1'){
            return 'st'
        }
        else if ((dayString).at(-1) == '2'){
            return 'nd'
        }
        else if ((dayString).at(-1) == '3'){
            return 'rd'
        }
        else{
            return 'nd'
        }
    }
</script>
<svelte:window onmousemove={mouseMove} />

<div class="custom-cursor" class:is-hovering={isHovering} class:is-selecting={isSelecting} style="left:{x}px; top:{y}px"></div>

        <section class="page">
        <div class="question-header">
            <span class="question-count-and-score">
                <p>Score: {score}</p>
                <p>Question {currentIndex + 1} of {questions.length}</p>
            </span>
            <DateComponent />
        </div>
            <section class={q.type}>
            {#if q.type === "valuation"}
            <h1 id="question-title">Which company had a greater valuation?</h1>
            <section class="two-select">
                <button class={ (selected === q.companies[0]) ? (q.companies[0] === a ? "correct" : "incorrect") : ""}  on:click={() => { checkAnswer(q.companies[0]);}}>{capitaliseFirstLetter(q.companies[0])}</button>
                <button class={( (selected === q.companies[1])) ? (q.companies[1] === a ? "correct" : "incorrect") : ""}  on:click={() => { checkAnswer(q.companies[1]);}}>{capitaliseFirstLetter(q.companies[1])}</button>
            </section>
            {#if selected}
                    <p class="info">{capitaliseFirstLetter(companyValuations[0].id)} had a total valuation of ${shortNumber(companyValuations[0].value_usd)} as of {dashedDateToWordedDate(companyValuations[0].as_of)}, wheras {capitaliseFirstLetter(companyValuations[1].id)} had a total valuation of ${shortNumber(companyValuations[1].value_usd)} as of {dashedDateToWordedDate(companyValuations[1].as_of)}</p>
                    <button on:click={nextQuestion}>Next Question</button>
                    {/if}
                {/if}
            </section>
            
        </section>


<style>
.valuation{
    display: flex;
    flex-direction: column;
    width: 75%;

    
}
.info{
    background-color: #fffcf2;
    padding: 10px;
    border-radius: 10px;
    border: 1px solid #e0e0e0;
    box-shadow: inset 0px 2px 4px rgba(0, 0, 0, 0.1);

}
.incorrect{
        background-color: rgb(253, 32, 32);
}
.correct{
    background-color:#32825b ;
    color:#03140c;
}
.two-select > *{
    display: inline-block;
    width: fit-content;
    margin: 0;
}
.two-select{
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content:center ;
    gap:25px;
    width: fit-content;
    margin: 0;
    width: 100%;

}
.question-count-and-score{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:center;
    text-align:center;
    gap:10px;
    margin: 0;
}

.question-count-and-score > p{
    margin: 5px;
}
.question-header{
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:space-between;
    width: 100%;
    gap:5px;
}
#question-title{
    margin-top: 10px !important;
}

</style>