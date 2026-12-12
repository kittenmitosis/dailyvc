<script lang='ts'>
import Date from "#lib/components/Date.svelte";
import Big from "#lib/components/Big.svelte";
import Slideshow from "#lib/components/Slideshow.svelte";
</script>
<section>
<h1> DailyVC</h1>
<p id="tagline">Billion-dollar valuations, coorperate frauds and forgotten startups, put your knowledge of business to the test with daily challenges.  </p>
<p id="tagline">Hover on some of the orange rectangles below to see what sort of questions you'll see </p>
<br>
<Slideshow />
</section>
<style>
@import url('https://fonts.googleapis.com/css2?family=Forum&family=Hedvig+Letters+Serif:opsz@12..24&display=swap');
#tagline{
    width: 300px;
}
    section{
    font-family: 'Forum', 'Courier New', Courier, monospace;
    display: flex;
    justify-content: center;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    margin: 30px;
}
    h1,h3,p{
        margin: 0;
    }
</style>