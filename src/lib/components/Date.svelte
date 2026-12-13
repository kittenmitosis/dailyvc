<script lang='ts'>
    const today: Date = new Date()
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
    const wordedDate : string = getWordedDate(new Date())
</script>

<h3>{wordedDate}</h3>

<style>
    h3{
        margin:0;
    }
</style>