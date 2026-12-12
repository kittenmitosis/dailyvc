<script lang='ts'>
import Date from "#lib/components/Date.svelte";
import Big from "#lib/components/Big.svelte";
import Slideshow from "#lib/components/Slideshow.svelte";
</script>
<section>
<h1> DailyVC</h1>
<p id="tagline">Billion-dollar valuations, coorperate frauds and forgotten startups, put your knowledge of business to the test with daily challenges.  </p>
<p id="tagline">Hover on some of the orange rectangles below to see what sort of questions you'll answer </p>
<button>Play today's game</button>
<Slideshow />

</section>
<style>
    section{
    font-family: 'Forum', 'Courier New', Courier, monospace;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    margin: 0 auto;
    max-width: 500px;
    height: 100%;
    background-color:oldlace;
    padding: 30px 0;
    box-sizing: border-box;
}
    h1,h3,p{
        margin: 0;
        max-width: 475px;
    }
    button{
        background-color: rgb(253, 106, 32);
        border: 0;
        height: 25px;
        padding: 0 10px;
        font-family: 'Lekton', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        font-size: 13px;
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
        cursor:pointer;

    }
    br{
        height: 1px;
        margin: 1px;
        padding: 1px;
    }
</style>