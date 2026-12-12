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
    color:#717171;
}
    span{
        font-size: 10px;
        height: fit-content;
        line-height: 10px;
        display: inline;
        margin: 0 1px;

    }
</style>