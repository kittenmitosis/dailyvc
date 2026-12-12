<script lang="ts">
    import slides from '../data/slideshow.json'
</script>

<footer>
{#each slides as slide}
<span>{slide.alt}: {slide.license} </span>
{/each}
</footer>
<style>
footer{
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
flex-wrap: wrap;
    gap:1px;
    padding: 0 5px;
    color:#b0b0b0;
}
    span{
        font-size: 5px;
        height: fit-content;
        line-height: 5px;
        display: inline;
        margin: 0 1px;

    }
</style>