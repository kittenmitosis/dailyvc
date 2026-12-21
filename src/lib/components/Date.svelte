<script lang='ts'>
    let { date = new Date() }: { date?: Date } = $props()
    function getWordedDate(date:Date): string {
        const day = date.getDate()
        const weekday = date.toLocaleDateString('en-GB', { weekday: 'long'})
        const month = date.toLocaleDateString('en-GB', { month: 'long'})
        const year = date.getFullYear()
        return `${weekday}, ${day}${getOrdinalEnding(day)} ${month}, ${year}`

    }
    function getOrdinalEnding(day:number): string {
        if (day % 100 >= 11 && day % 100 <= 13){
            return "th"
        }

        switch (day % 10){
            case 1:
                return "st"
            case 2:
                return "nd"
            case 3:
                return "rd"
            default:
                return "th"
        }
    }
    let wordedDate = $derived(getWordedDate(date))
</script>

<h3>{wordedDate}</h3>

<style>
    h3{
        margin:0;
    }
</style>