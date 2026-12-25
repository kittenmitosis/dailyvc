<script lang='ts'>
import { goto } from "$app/navigation";
import Date from "#lib/components/Date.svelte";
import Big from "#lib/components/Big.svelte";
import Slideshow from "#lib/components/Slideshow.svelte";
import '../routes/styles.css'
import ImageCreditsFooter from "#lib/components/ImageCreditsFooter.svelte";

let x = $state(-100)
let y = $state(-100)
let isHovering = $state(false)
let isSelecting = $state(false)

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
<svelte:head><title>Daily VC</title></svelte:head>
<svelte:window onmousemove={mouseMove} />
<div class="custom-cursor" class:is-hovering={isHovering} class:is-selecting={isSelecting} style="left:{x}px; top:{y}px"></div>
<section class="page">
<h1>DailyVC</h1>
<p id="tagline">Billion-dollar valuations, coorperate frauds and forgotten startups, test your knowledge of business with daily challenges.  </p>
<p id="tagline">Hover on some of the orange rectangles below to see what sort of questions you'll answer </p>
<button onclick={() => { goto("/play")}}> Play today's game</button>
<Slideshow />
<div class="attributions-container">
<ImageCreditsFooter/>
</div>
</section>

<style>
    .page{
    font-family: 'Forum', 'Courier New', Courier, monospace;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    margin: 0 auto;
    max-width: 700px;
    height: 100%;
    background-color:oldlace;
    padding: 30px 0;
    padding-bottom: 5px;
    box-sizing: border-box;
}
::selection{
    background-color: black;
    color:#fff;
}
h1{
    font-size: 3em;
}
    h1,h3,p{
        margin: 0;
        max-width: 420px;
    }
    button{
        background-color: rgb(253, 106, 32);
        border: 0;
        height: 25px;
        padding: 0 10px;
        font-family: 'Lekton', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        font-size: 15px;
        margin: 7.5px 0;
        margin-bottom: 15px;
        border-radius: 5px;
        display: flex;
        justify-content: center;
        align-items: center;
        padding-top: 1px;
        box-shadow: #fff inset 0px 0px 8.5px;
        transition: box-shadow 0.15s;
    }
    button:hover{
        box-shadow: #fff inset 0px 0px 15px;

    }
    .attributions-container{
        margin-top:auto ;
    }
    #tagline{
        font-size: 1.25em;
    }
    br{
        height: 1px;
        margin: 1px;
        padding: 1px;
    }
    @media (max-width: 700px){
        .page{
            height: auto;
            max-width: none;
            min-height: 100vh;
            min-height: 100dvh;
            padding-inline: 16px;
            width: 100%;
        }
    }
</style>