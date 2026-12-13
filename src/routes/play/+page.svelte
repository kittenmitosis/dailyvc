<script lang="ts">
    import Date from "#lib/components/Date.svelte";
    import daily from "../../lib/data/daily.json"
let x = $state(-100)
let y = $state(-100)
let isHovering = $state(false)
let isSelecting = $state(false)

let currentIndex = $state(0)
let score = $state(0)
let selected = $state('');

const questions = daily[0].questions
let q = $derived(questions[currentIndex])
let a = $derived(questions[currentIndex].answer)

function checkAnswer(response:string){
    if (response === a){
        score += 1
       }
       console.log(score)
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
</script>
<svelte:window onmousemove={mouseMove} />

<div class="custom-cursor" class:is-hovering={isHovering} class:is-selecting={isSelecting} style="left:{x}px; top:{y}px"></div>

        <section class="page">
        <Date />
            {#each daily as day}
            {#each day.questions as q}
            <section class={q.type}>
            {#if q.type === "valuation"}
            <p>Which company had a greater valuation?</p>
            <section class="two-select">
                <button onclick={() => { checkAnswer(q.companies[0])}}>{(q.companies[0]).charAt(0).toUpperCase() + (q.companies[0]).slice(1)}</button>
                <button onclick={() => { checkAnswer(q.companies[1])}}>{(q.companies[1]).charAt(0).toUpperCase() + (q.companies[1]).slice(1)}</button>
            </section>
                {/if}
            </section>
            {/each}
            {/each}
            
        </section>


<style>
.valuation{
    display: flex;
    flex-direction: column;
    width: 100%;

    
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
</style>