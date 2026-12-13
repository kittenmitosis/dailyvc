<script lang="ts">
    import slides from '../data/slideshow.json'
    const repeatedSlides = [...slides,...slides,...slides, ...slides]
</script>
<div class="slider-window">
<section>
{#each repeatedSlides as slide}
<figure>
<img width="300px" src={slide.image_url} alt={slide.alt}/>
<figcaption>
<span>{slide.first_half_caption}</span>
<span class='hidden'>{slide.hidden}<span class="hover-me">hover</span></span>
<span>{slide.second_half_cpation}</span>
</figcaption>
</figure>
{/each}
</section>
</div>
<style>
.hover-me{
    position:absolute;
    inset: 0;
    color:rgba(176, 176, 176, 0.233);
    font-size: 12.5px;
    margin: 0;
    align-self: center;
    display: flex;
    justify-content: center;
    align-items:center ;
    font-weight: normal;
    font-family: 'Lekton', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;

}
    figcaption{
        display: inline;
        gap:2px;
        max-width: inherit;
    }
    .hidden{
        display: inline-block;
        background-color: #070707;
        color: #f1641e00;
        border-radius: 5px;
        box-shadow: inset #000000 1px 1px 5px;
        box-shadow: inset #bbbbbbf2 0px -1px 5px;
        white-space: no-wrap;
        transition: background-color 0.25s, color 0.5s, box-shadow 0.5s ;
        padding: 0.5px 2px ;
        position: relative;
        user-select: none;
        -webkit-user-select:none;
    }
        .hidden:hover{
        box-shadow: none;
        color: inherit;
        content: hover;
        background-color: black;
        color: white;

    }

    .hidden:hover .hover-me{
        display: none;
    }
    figure{
        width: 300px;
        flex-shrink: 0;
        height: fit-content;
        display: flex;
        align-items: center;
        flex-direction: column;
        margin: 0;
    }
    figcaption > p {
        width: fit-content;
    }


    ::selection.hover-me{
        display: hidden;
    }
    section{
        display: flex;
        flex-direction: row;
        gap:20px;
        width: max-content;
        animation: slideLeft 100s linear infinite;
        padding-right: 10px;
        max-width: none !important;
        flex-shrink: 0;
    } 
    section:has(figure:hover){
        animation-play-state: paused;
    }
    img{
        width: 300px;
        border-radius: 7.5px;
        object-fit: cover;
        flex-shrink: 0;
        height: 200px;
        background-color: rgb(228, 228, 228);
        margin-bottom: 10px;
    }
    .slider-window{
        width:100%;
        overflow: hidden;
    }

    @keyframes slideLeft {
        0% {
            transform: translateX(0);
        }
        100%{
            transform: translateX(-50%);
        }
    }
</style>