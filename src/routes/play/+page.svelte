<script lang="ts">
    import { flip } from "svelte/animate";
    import DateComponent from "#lib/components/Date.svelte";
    import daily from "../../lib/data/daily.json"
    import valuations from "../../lib/data/valuations.json"
    import revenues from "../../lib/data/revenues.json"
    import companies from "../../lib/data/companies.json"
    import images from "../../lib/data/images.json"
    import relationships from "../../lib/data/relationships.json"
    import countryRegions from "../../lib/data/un_m49_country_regions.json"
let x = $state(-100)
let y = $state(-100)
let isHovering = $state(false)
let isSelecting = $state(false)

let currentIndex = $state(0)
let score = $state(0)
let selected = $state('');
let alreadySelected = $state(false)

const questions = daily[0].questions
let q = $derived(questions[currentIndex])
let a = $derived(questions[currentIndex].answer)
let answerState = $state(false)
let revenueAnswerCorrect = $state(false)
let founderAnswerCorrect = $state(false)
let vcAnswerCorrect = $state(false)
let countryAnswerCorrect = $state(false)
let chronologicalAnswerCorrect = $state(false)
let chronologicalOrder = $state<string[]>([])
let draggedCompanyId = $state<string | null>(null)
let dropTargetCompanyId = $state<string | null>(null)
let vcResult = $state<VcCompanyResult | null>(null)
let vcError = $state('')
let isCheckingVcAnswer = $state(false)
let revenueInput: HTMLInputElement | null = $state(null)
let founderInput: HTMLInputElement | null = $state(null)
let vcInput: HTMLInputElement | null = $state(null)
let countryInput: HTMLInputElement | null = $state(null)

type VcCompanyResult = {
    valid: boolean
    points: 0 | 1 | 2 | 3
    investor: string
    rarity: string
    reason: string
}
type OfficialVcResult = {
    valid: boolean
    investor: string
    source: "yc" | "a16z" | "none"
    reason: string
    errors?: string[]
}

const majorSiliconValleyVcIds = new Set([
    "a16z",
    "accel",
    "foundersfund",
    "lightspeedventurepartners",
    "menloventures",
    "paradigm",
    "sequoia",
    "thrivecapital",
    "ycombinator"
])
const commonVcCompanyIds = new Set([
    "airbnb",
    "anduril",
    "anthropic",
    "canva",
    "coinbase",
    "discord",
    "doordash",
    "dropbox",
    "instacart",
    "loom",
    "lyft",
    "notion",
    "openai",
    "pinterest",
    "reddit",
    "replit",
    "robinhood",
    "spacex",
    "stripe",
    "supabase",
    "twitch",
    "uber",
    "wiz"
])
const uncommonVcCompanyIds = new Set([
    "brex",
    "databricks",
    "figma",
    "plaid",
    "rippling",
    "scaleai",
    "vercel"
])
const countryAliases: Record<string, string[]> = {
    US: ["United States", "United States of America", "USA", "America"],
    GB: ["United Kingdom", "UK", "Great Britain", "Britain"],
    CN: ["China", "PRC", "People's Republic of China"],
    KR: ["South Korea", "Republic of Korea", "Korea"],
    JP: ["Japan"],
    FR: ["France"],
    DE: ["Germany"],
    CA: ["Canada"],
    AU: ["Australia"],
    IN: ["India"],
    IL: ["Israel"],
    SG: ["Singapore"]
}

let companyValuations = $derived(
    q?.companies
        ?.map((company) => valuations.find((info) => info.id === company))
        ?.filter((info) => info !== undefined)
)
const companyImages = new Map(Object.entries(images))
let chronologicalCompanies = $derived(
    chronologicalOrder
        .map((companyId) => companies.find((company) => company.id === companyId))
        .filter((company) => company !== undefined)
)
let companyRevenue = $derived(
    q?.type === "revenue"
        ? revenues.find((info) => info.company_id === q.company.toLowerCase() && info.fiscal_year === Number(q.year))
        : undefined
)
let founderCompany = $derived(
    q?.type === "founders"
        ? companies.find((company) => company.id === q.company)
        : undefined
)
let countryCompany = $derived(
    q?.type === "country"
        ? companies.find((company) => company.id === q.company)
        : undefined
)
let countryRegion = $derived(
    countryCompany?.country_of_origin
        ? countryRegions.regions.find((region) => region.code === countryCompany.country_of_origin)
        : undefined
)
function checkRevenueAnswer(){
    if (!revenueInput){
        return
    }
    const response = revenueInput.valueAsNumber
    revenueAnswerCorrect = Number.isFinite(response)
        && companyRevenue !== undefined
        && Math.abs(response - companyRevenue.revenue) <= 10_000_000
    answerState = true
    if (revenueAnswerCorrect){
        score += 1
        console.log(score)
    }
}
function checkFounderAnswer(){
    if (!founderInput){
        return
    }
    const response = founderInput.value.trim().toLocaleLowerCase()
    founderAnswerCorrect = founderCompany?.founders.some(
        (founder) => {
            const normalizedFounder = founder.trim().toLocaleLowerCase()
            const nameParts = normalizedFounder.split(/\s+/)
            return normalizedFounder === response || nameParts[0] === response || nameParts.at(-1) === response
        }
    ) ?? false
    answerState = true
    if (founderAnswerCorrect){
        score += 1
        console.log(score)
    }
}
function isRecord(value: unknown): value is Record<string, unknown>{
    return typeof value === 'object' && value !== null
}
function getCompanyImage(companyId: string){
    const companyImageData: unknown = companyImages.get(companyId)
    if (!isRecord(companyImageData)){
        return undefined
    }

    const candidates = [
        companyImageData.logo,
        companyImageData.products,
        companyImageData.headquarters
    ]
    for (const candidate of candidates){
        if (isRecord(candidate)
            && (candidate.kind === "products" || candidate.kind === "headquarters" || candidate.kind === "logo")
            && typeof candidate.url === "string"
            && typeof candidate.source_url === "string"
            && typeof candidate.license_url === "string"
            && typeof candidate.subject === "string"
            && typeof candidate.author === "string"
            && typeof candidate.license === "string"
            && typeof candidate.modifications === "string"){
            return {
                url: candidate.url,
                source_url: candidate.source_url,
                license_url: candidate.license_url,
                subject: candidate.subject,
                author: candidate.author,
                license: candidate.license,
                modifications: candidate.modifications,
                kind: candidate.kind
            }
        }
    }

    return undefined
}
function rarityToPoints(rarity:string): 1 | 2 | 3{
    const normalizedRarity = rarity.trim().toLocaleLowerCase()
    if (normalizedRarity === "common"){
        return 1
    }
    if (normalizedRarity === "uncommon"){
        return 2
    }
    if (normalizedRarity === "niche"){
        return 3
    }
    throw new Error("The AI returned an invalid rarity.")
}
function findCompanyRecord(company:string){
    const normalizedCompany = company.trim().toLocaleLowerCase()
    return companies.find((candidate) =>
        candidate.id.toLocaleLowerCase() === normalizedCompany
        || candidate.name.toLocaleLowerCase() === normalizedCompany
        || candidate.former_names.some((formerName) =>
            (typeof formerName === 'string' ? formerName : formerName.name).toLocaleLowerCase() === normalizedCompany
        )
    )
}
function getVcRarity(company:string): {rarity: "common" | "uncommon" | "niche", reason:string}{
    const companyRecord = findCompanyRecord(company)
    if (!companyRecord){
        return {
            rarity: "niche",
            reason: "This company is outside the common and uncommon recognition lists, so it is a niche answer."
        }
    }
    if (commonVcCompanyIds.has(companyRecord.id)){
        return {
            rarity: "common",
            reason: "This company is on the common-answer recognition list."
        }
    }
    if (uncommonVcCompanyIds.has(companyRecord.id)){
        return {
            rarity: "uncommon",
            reason: "This company is on the uncommon-answer recognition list."
        }
    }
    return {
        rarity: "niche",
        reason: "This company is outside the common and uncommon recognition lists, so it is a niche answer."
    }
}
function getKnownVcInvestor(company:string): string | null{
    const companyRecord = findCompanyRecord(company)
    if (!companyRecord){
        return null
    }

    const vcRelationship = relationships.find((relationship) =>
        relationship.company_id === companyRecord.id
        && majorSiliconValleyVcIds.has(relationship.organisation_id)
        && (relationship.relationship === "investor" || relationship.relationship === "accelerator")
    )
    if (!vcRelationship){
        return null
    }

    return companies.find((candidate) => candidate.id === vcRelationship.organisation_id)?.name
        ?? vcRelationship.organisation_id
}
async function fetchOfficialVcCompany(company:string): Promise<OfficialVcResult>{
    const response = await fetch('/api/vc-check', {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({company})
    })
    const data: unknown = await response.json()
    if (!response.ok){
        throw new Error(isRecord(data) && typeof data.error === 'string'
            ? data.error
            : "The official VC directory check failed.")
    }
    if (!isRecord(data)
        || typeof data.valid !== 'boolean'
        || typeof data.investor !== 'string'
        || typeof data.reason !== 'string'
        || (data.source !== 'yc' && data.source !== 'a16z' && data.source !== 'none')){
        throw new Error("The official VC directory returned an unreadable result.")
    }

    return {
        valid: data.valid,
        investor: data.investor,
        source: data.source,
        reason: data.reason,
        errors: Array.isArray(data.errors)
            ? data.errors.filter((error): error is string => typeof error === 'string')
            : undefined
    }
}
async function checkVcCompanyAnswer(){
    if (!vcInput){
        return
    }

    const company = vcInput.value.trim()
    if (!company){
        vcError = "Enter a company name."
        return
    }

    isCheckingVcAnswer = true
    vcError = ''
    try{
        const knownInvestor = getKnownVcInvestor(company)
        if (knownInvestor){
            const rarityResult = getVcRarity(company)
            vcResult = {
                valid: true,
                points: rarityToPoints(rarityResult.rarity),
                investor: knownInvestor,
                rarity: rarityResult.rarity,
                reason: rarityResult.reason
            }
        }
        else{
            const officialResult = await fetchOfficialVcCompany(company)
            const rarityResult = getVcRarity(company)
            if (officialResult.valid){
                vcResult = {
                    valid: true,
                    points: rarityToPoints(rarityResult.rarity),
                    investor: officialResult.investor,
                    rarity: rarityResult.rarity,
                    reason: officialResult.reason
                }
            }
            else if (officialResult.errors?.length){
                vcError = "The official VC directories could not be checked. Please try again."
                return
            }
            else{
                vcResult = {
                    valid: false,
                    points: 0,
                    investor: "none",
                    rarity: rarityResult.rarity,
                    reason: "No confirmed match in company records or the official YC/a16z directories."
                }
            }
        }
        vcAnswerCorrect = vcResult.valid
        answerState = true
        if (vcAnswerCorrect){
            score += vcResult.points
        }
    }
    catch(error){
        vcError = error instanceof Error ? error.message : "Unable to check the answer."
    }
    finally{
        isCheckingVcAnswer = false
    }
}
function checkCountryAnswer(){
    if (!countryInput || !countryCompany?.country_of_origin){
        return
    }

    const response = countryInput.value.trim().toLocaleLowerCase()
    const countryCode = countryCompany.country_of_origin
    const aliases = [
        countryCode,
        countryRegion?.name ?? "",
        ...(countryAliases[countryCode] ?? [])
    ]
    countryAnswerCorrect = aliases.some((alias) =>
        alias.trim().toLocaleLowerCase() === response
    )
    answerState = true
    if (countryAnswerCorrect){
        score += 1
    }
}
function checkAnswer(response:string){
    if (!alreadySelected){
        alreadySelected = true
    selected = response
        if (response === a){
            answerState = true
            score += 1
            console.log(score)
        }
        else{
            answerState = false
        }
}}
function nextQuestion(){
    currentIndex += 1
    alreadySelected = false
    selected = ''
    answerState = false
    revenueAnswerCorrect = false
    founderAnswerCorrect = false
    vcAnswerCorrect = false
    countryAnswerCorrect = false
    chronologicalAnswerCorrect = false
    draggedCompanyId = null
    dropTargetCompanyId = null
    vcResult = null
    vcError = ''
    isCheckingVcAnswer = false
    const next = questions[currentIndex]
    if (next?.type === "chronological"){
        chronologicalOrder = [...(next.companies ?? [])]
    }
    }

function handleAnswerKeydown(event: KeyboardEvent, submitAnswer: () => void){
    if (event.key !== "Enter"){
        return
    }

    event.preventDefault()
    if (answerState){
        nextQuestion()
        return
    }

    submitAnswer()
}

function handleQuestionKeydown(event: KeyboardEvent){
    if (event.key !== "Enter" || event.defaultPrevented){
        return
    }

    const target = event.target
    if (target instanceof HTMLElement
        && target.closest('button,input,textarea,select,a,[contenteditable="true"]')){
        return
    }

    if (answerState || (q.type === "valuation" && alreadySelected)){
        event.preventDefault()
        nextQuestion()
    }
}

function handleValuationKeydown(event: KeyboardEvent){
    if (event.key === "Enter" && alreadySelected){
        event.preventDefault()
        nextQuestion()
    }
}

function handleChronologyDragStart(event: DragEvent, companyId: string){
    if (answerState){
        event.preventDefault()
        return
    }

    draggedCompanyId = companyId
    dropTargetCompanyId = null
    if (event.dataTransfer){
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", companyId)
    }
}

function moveDraggedCompanyBefore(targetCompanyId: string){
    if (!draggedCompanyId || draggedCompanyId === targetCompanyId || dropTargetCompanyId === targetCompanyId){
        return
    }

    const sourcePosition = chronologicalOrder.indexOf(draggedCompanyId)
    if (sourcePosition < 0 || !chronologicalOrder.includes(targetCompanyId)){
        return
    }

    const reordered = [...chronologicalOrder]
    reordered.splice(sourcePosition, 1)
    const targetPosition = reordered.indexOf(targetCompanyId)
    reordered.splice(targetPosition, 0, draggedCompanyId)
    chronologicalOrder = reordered
    dropTargetCompanyId = targetCompanyId
}

function handleChronologyDragOver(event: DragEvent, targetCompanyId: string){
    event.preventDefault()
    if (event.dataTransfer){
        event.dataTransfer.dropEffect = "move"
    }
    moveDraggedCompanyBefore(targetCompanyId)
}

function handleChronologyDrop(event: DragEvent, targetCompanyId: string){
    event.preventDefault()
    moveDraggedCompanyBefore(targetCompanyId)
    draggedCompanyId = null
    dropTargetCompanyId = null
}

function checkChronologyAnswer(){
    if (q.type !== "chronological" || answerState){
        return
    }

    const correctOrder = q.answer ?? []
    chronologicalAnswerCorrect = chronologicalOrder.length === correctOrder.length
        && chronologicalOrder.every((companyId, index) => companyId === correctOrder[index])
    answerState = true
    if (chronologicalAnswerCorrect){
        score += 1
    }
}

function shortNumber(number:number){
    if (number >= 1000000000){
        return (number / 1000000000).toFixed(1) + "B"
    }
    else if (number >= 1000000){
        return (number / 1000000).toFixed(1) + "M"
    }
    return number.toLocaleString("en-GB")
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

function capitaliseFirstLetter(text:string){
    return text.charAt(0).toUpperCase() + text.slice(1)
}

function dashedDateToWordedDate(dashedDate:string): string {
    const dateParts = dashedDate.split('-')
    const year = parseInt(dateParts[0])
    const month = parseInt(dateParts[1]) - 1
    const day = parseInt(dateParts[2])
    const date = new Date(year, month, day)
    return getWordedDate(date)
}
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
</script>
<svelte:window onmousemove={mouseMove} onkeydown={handleQuestionKeydown} />

<div class="custom-cursor" class:is-hovering={isHovering} class:is-selecting={isSelecting} style="left:{x}px; top:{y}px"></div>

        <section class="page">
        <div class="question-header">
            <span class="question-count-and-score">
                <p>Score: {score}</p>
                <p>Question {currentIndex + 1} of {questions.length}</p>
            </span>
            <DateComponent />
        </div>
            <section class={q.type}>

                        {#if q.type === "valuation"}
                                <h1 id="question-title">Which company had a greater valuation in 2026?</h1>
                                <section class="two-select">
                                    <button onkeydown={handleValuationKeydown} class={ (selected === q.companies[0]) ? (q.companies[0] === a ? "correct" : "incorrect") : ""}  onclick={() => { checkAnswer(q.companies[0]);}}>{capitaliseFirstLetter(q.companies[0])}</button>
                                    <button onkeydown={handleValuationKeydown} class={( (selected === q.companies[1])) ? (q.companies[1] === a ? "correct" : "incorrect") : ""}  onclick={() => { checkAnswer(q.companies[1]);}}>{capitaliseFirstLetter(q.companies[1])}</button>
                                </section>
                                {#if selected}
                                        <p class="info">{capitaliseFirstLetter(companyValuations[0].id)} had a total valuation of ${shortNumber(companyValuations[0].value_usd)} as of {dashedDateToWordedDate(companyValuations[0].as_of)}, wheras {capitaliseFirstLetter(companyValuations[1].id)} had a total valuation of ${shortNumber(companyValuations[1].value_usd)} as of {dashedDateToWordedDate(companyValuations[1].as_of)}</p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                        {/if}
                        {/if}

                        {#if q.type === "revenue"}
                                <h1 id="question-title">Guess the revenue of {q.company}, {q.year} (USD)</h1>
                                <input type="number" min="0" step="1" inputmode="numeric" bind:this={revenueInput} onkeydown={(event) => handleAnswerKeydown(event, checkRevenueAnswer)} class:incorrect={answerState && !revenueAnswerCorrect} />
                                <p>Your answer is accepted if it is within $10,000,000 of the actual revenue.</p>
                                {#if !answerState}
                                <button onclick={checkRevenueAnswer}>Enter</button>
                                {/if}
                                {#if answerState}

                                        {#if companyRevenue}
                                                <p class="info">{q.company} had a revenue of ${shortNumber(companyRevenue.revenue)} in {q.year}</p>
                                        {:else}
                                                <p class="info">Revenue data for {q.company} in {q.year} is unavailable.</p>
                                        {/if}
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}

                        {#if q.type === "founders"}
                                {#if founderCompany && founderCompany.founders.length > 0}
                                        <h1 id="question-title">
                                                {founderCompany.founders.length === 1 ? "Name the founder of" : "Name a founder of"} {founderCompany.name}
                                        </h1>
                                        <input bind:this={founderInput} onkeydown={(event) => handleAnswerKeydown(event, checkFounderAnswer)} class:incorrect={answerState && !founderAnswerCorrect} />
                                        {#if !answerState}
                                                <button onclick={checkFounderAnswer}>Enter</button>
                                        {:else}
                                                <p class="info">
                                                        {founderAnswerCorrect ? "Correct!" : "Incorrect."}
                                                        Founder{founderCompany.founders.length === 1 ? "" : "s"}: {founderCompany.founders.join(", ")}
                                                </p>
                                                <button onclick={nextQuestion}>Next Question</button>
                                        {/if}
                                {:else}
                                        <p class="info">Founder information for {founderCompany?.name ?? q.company} is unavailable.</p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}
                        {#if q.type === "vc_company"}
                                <h1 id="question-title">Name a company backed by Y Combinator, a16z, or another major Silicon Valley VC</h1>
                                <p>Rarer answers earn more points: 1 for common, 2 for uncommon, and 3 for niche.</p>
                                <input
                                    bind:this={vcInput}
                                    onkeydown={(event) => handleAnswerKeydown(event, checkVcCompanyAnswer)}
                                    readonly={isCheckingVcAnswer || answerState}
                                    class:incorrect={answerState && !vcAnswerCorrect}
                                />
                                {#if !answerState}
                                        <button onclick={checkVcCompanyAnswer} disabled={isCheckingVcAnswer}>
                                                {isCheckingVcAnswer ? "Checking..." : "Enter"}
                                        </button>
                                {:else if vcResult}
                                        <p class="info">
                                                {vcResult.valid
                                                    ? `Correct! ${vcResult.investor} backed this company. Your answer earns ${vcResult.points} point${vcResult.points === 1 ? "" : "s"} (${vcResult.rarity}). ${vcResult.reason}`
                                                    : `Not accepted. ${vcResult.reason}`}
                                        </p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                                {#if vcError}
                                        <p class="info">{vcError}</p>
                                {/if}
                        {/if}
                        {#if q.type === "country"}
                                {#if countryCompany && countryCompany.country_of_origin && countryRegion}
                                        <h1 id="question-title">Which country or region is {countryCompany.name} from?</h1>
                                        <input bind:this={countryInput} onkeydown={(event) => handleAnswerKeydown(event, checkCountryAnswer)} class:incorrect={answerState && !countryAnswerCorrect} />
                                        {#if !answerState}
                                                <button onclick={checkCountryAnswer}>Enter</button>
                                        {:else}
                                                <p class="info">
                                                        {countryAnswerCorrect ? "Correct!" : "Incorrect."}
                                                        {countryCompany.name} is from {countryRegion.name} ({countryRegion.code}).
                                                </p>
                                                <button onclick={nextQuestion}>Next Question</button>
                                        {/if}
                                {:else}
                                        <p class="info">Country information for {countryCompany?.name ?? q.company} is unavailable.</p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}
                        {#if q.type === "chronological"}
                                <h1 id="question-title">Put these companies in founding-date order</h1>
                                <p>Drag the cards into order, from earliest founded to most recently founded.</p>
                                <div class="chronology-direction" aria-hidden="true">
                                        <span>Earliest founded</span>
                                        <span class="chronology-direction-arrow">↓</span>
                                        <span>Most recently founded</span>
                                </div>
                                <ol class="chronological-list">
                                        {#each chronologicalCompanies as company, index (company.id)}
                                                {@const companyImage = getCompanyImage(company.id)}
                                                <li
                                                        class="chronological-item"
                                                        class:drop-target={dropTargetCompanyId === company.id && draggedCompanyId !== null}
                                                        animate:flip={{ duration: 220 }}
                                                        draggable={!answerState}
                                                        aria-label={`${company.name}, position ${index + 1}`}
                                                        ondragstart={(event) => handleChronologyDragStart(event, company.id)}
                                                        ondragover={(event) => handleChronologyDragOver(event, company.id)}
                                                        ondrop={(event) => handleChronologyDrop(event, company.id)}
                                                        ondragend={() => {
                                                                draggedCompanyId = null
                                                                dropTargetCompanyId = null
                                                        }}
                                                >
                                                        <figure class="chronological-card" class:has-image={companyImage !== undefined}>
                                                                {#if companyImage}
                                                                        <div class="chronological-image" class:is-logo={companyImage.kind === "logo"}>
                                                                                <img src={companyImage.url} alt={companyImage.subject} />
                                                                        </div>
                                                                {/if}
                                                                <figcaption>
                                                                        <h2>{company.name}</h2>
                                                                        {#if answerState}
                                                                                <p>Founded {company.founding_year}</p>
                                                                        {/if}
                                                                        {#if companyImage}
                                                                                <p class="chronological-attribution">
                                                                                        <a href={companyImage.source_url} target="_blank" rel="noopener noreferrer">{companyImage.subject}</a>
                                                                                        — {companyImage.author} /
                                                                                        <a href={companyImage.license_url} target="_blank" rel="noopener noreferrer">{companyImage.license}</a>.
                                                                                        {companyImage.modifications}
                                                                                </p>
                                                                        {/if}
                                                                </figcaption>
                                                        </figure>
                                                </li>
                                        {/each}
                                </ol>
                                {#if !answerState}
                                        <button onclick={checkChronologyAnswer}>Check Order</button>
                                {:else}
                                        <p class="info">
                                                {chronologicalAnswerCorrect ? "Correct! Founding order:" : "Not quite. Correct founding order:"}
                                                {#each q.answer ?? [] as companyId, index}
                                                        {@const company = companies.find((candidate) => candidate.id === companyId)}
                                                        {#if company}
                                                                {index > 0 ? " → " : " "}{company.name} ({company.founding_year})
                                                        {/if}
                                                {/each}
                                        </p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}

            </section>
            
        </section>


<style>
.valuation,
.revenue,
.founders,
.vc_company,
.country,
.chronological{
    display: flex;
    flex-direction: column;
    width: 75%;

    
}
.info::selection {
    background-color: rgb(255, 255, 255);
    color: #000000;
}
.info{
    background-color: #242424;
    padding: 10px;
    color:#fff;
    border-radius: 10px;
    border: 1px solid #e0e0e0;    
    box-shadow: inset 0px 0px 5px rgba(255, 255, 255, 0.621);

}
.incorrect{
        background-color: rgb(191, 21, 21);
        box-shadow: inset 0px 2px 4px rgba(255, 255, 255, 0.1);
        color: #611010;

}
.correct{
    background-color:#32825b ;
    color:#03140c;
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
.question-count-and-score{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:center;
    text-align:center;
    gap:10px;
    margin: 0;
}

.question-count-and-score > p{
    margin: 5px;
}
.question-header{
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:space-between;
    width: 100%;
    gap:5px;
}
#question-title{
    margin-top: 10px !important;
}
.chronological-list{
    display: grid;
    gap: 12px;
    list-style: none;
    margin: 0;
    padding: 0;
    width: 100%;
}
.chronological-item{
    background: #fff;
    border: 1px solid #e7eaf0;
    border-radius: 10px;
    cursor: grab;
    color: #20242c;
    padding: 14px;
    box-shadow: 0 2px 8px rgba(24, 39, 75, 0.07);
    transition: box-shadow 180ms ease, transform 180ms ease;
}
.chronological-item:hover{
    box-shadow: 0 6px 16px rgba(24, 39, 75, 0.12);
    transform: translateY(-1px);
}
.chronological-item:active{
    cursor: grabbing;
    box-shadow: 0 8px 20px rgba(24, 39, 75, 0.16);
}
.chronological-item.drop-target{
    background: #f1f3f6;
    border: 2px dashed #aeb7c5;
}
.chronological-card{
    align-items: center;
    display: grid;
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
    margin: 0;
    min-width: 0;
}
.chronological-card.has-image{
    grid-template-columns: 76px minmax(0, 1fr);
}
.chronological-image{
    background: #f3f4f6;
    border: 1px solid #e6e8ed;
    box-sizing: border-box;
    border-radius: 50%;
    height: 76px;
    overflow: hidden;
    width: 76px;
}
.chronological-image.is-logo{
    background: #f3f4f6;
}
.chronological-image img{
    border-radius: 50%;
    display: block;
    height: 100%;
    object-fit: cover;
    object-position: center;
    width: 100%;
}
.chronological-image.is-logo img{
    filter: brightness(0) saturate(100%);
    object-fit: contain;
    padding: 14px;
}
.chronological-card h2,
.chronological-card p{
    margin: 4px 0;
}
.chronological-card h2{
    color: #151922;
    font-size: 1.5rem;
    line-height: 1.2;
}
.chronological-card figcaption{
    min-width: 0;
}
.chronological-card .chronological-attribution{
    color: #6d7480;
    font-size: 0.7rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
    margin-top: 8px;
}
.chronological-attribution a{
    color: #59667b;
}
.chronology-direction{
    align-items: center;
    color: #687386;
    display: flex;
    flex-direction: column;
    font-size: 0.75rem;
    font-weight: 600;
    gap: 3px;
    margin: 0 0 8px;
    text-transform: uppercase;
}
.chronology-direction-arrow{
    color: #a0a9b8;
    font-size: 1rem;
    line-height: 1;
}
@media (max-width: 520px){
    .chronological-card h2{
        font-size: 1.25rem;
    }
}

</style>