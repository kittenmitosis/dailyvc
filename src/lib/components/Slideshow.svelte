<script lang="ts">
    import slides from '../data/slideshow.json'

</script>
<section>


{#each slides as slide}
<img src={slide.image_url} />
{/each}
</section>