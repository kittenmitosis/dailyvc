<script lang="ts">
    import { flip } from "svelte/animate";
    import { tick } from "svelte";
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
let ipoYearAnswerCorrect = $state(false)
let employeeCountAnswerCorrect = $state(false)
let chronologicalAnswerCorrect = $state(false)
let conglomerateAnswerCorrect = $state(false)
let chronologicalOrder = $state<string[]>([])
let conglomerateAssignments = $state<Record<string, string>>({})
let draggedConglomerateCompanyId = $state<string | null>(null)
let hoveredConglomerateId = $state<string | null>(null)
let whiteLogoCompanyIds = $state<string[]>([])
let draggedCompanyId = $state<string | null>(null)
let isDraggingCompany = $state(false)
let draggedCompanyHeight = $state(0)
let dragStartOrder = $state<string[] | null>(null)
let vcResult = $state<VcCompanyResult | null>(null)
let vcError = $state('')
let isCheckingVcAnswer = $state(false)
let revenueInput: HTMLInputElement | null = $state(null)
let founderInput: HTMLInputElement | null = $state(null)
let vcInput: HTMLInputElement | null = $state(null)
let countryInput: HTMLInputElement | null = $state(null)
let ipoYearInput: HTMLInputElement | null = $state(null)
let employeeCountInput: HTMLInputElement | null = $state(null)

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
let conglomerateCompanies = $derived(
    q?.type === "conglomerate"
        ? (q.companies ?? [])
            .map((companyId) => companies.find((company) => company.id === companyId))
            .filter((company) => company !== undefined)
        : []
)
let conglomerateOrganisations = $derived(
    q?.type === "conglomerate"
        ? (q.conglomerates ?? [])
            .map((organisationId) => companies.find((company) => company.id === organisationId))
            .filter((organisation) => organisation !== undefined)
        : []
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
let ipoYearCompany = $derived(
    q?.type === "ipo_year"
        ? companies.find((company) => company.id === q.company)
        : undefined
)
let employeeCountCompany = $derived(
    q?.type === "employee_count"
        ? companies.find((company) => company.id === q.company)
        : undefined
)
let employeeCountInfo = $derived(
    employeeCountCompany ? getEmployeeCountData(employeeCountCompany.id) : undefined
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
function checkIpoYearAnswer(){
    if (!ipoYearInput || q.type !== "ipo_year" || typeof q.answer !== "number"){
        return
    }

    const response = ipoYearInput.valueAsNumber
    ipoYearAnswerCorrect = Number.isFinite(response) && Math.abs(response - q.answer) <= 5
    answerState = true
    if (ipoYearAnswerCorrect){
        score += 1
    }
}
function checkEmployeeCountAnswer(){
    if (!employeeCountInput || q.type !== "employee_count" || !employeeCountInfo){
        return
    }

    const response = employeeCountInput.valueAsNumber
    const tolerancePercent = q.tolerance_percent ?? 10
    employeeCountAnswerCorrect = Number.isFinite(response)
        && Math.abs(response - employeeCountInfo.value) <= employeeCountInfo.value * tolerancePercent / 100
    answerState = true
    if (employeeCountAnswerCorrect){
        score += 1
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
function getEmployeeCountData(companyId: string){
    const company = companies.find((candidate) => candidate.id === companyId)
    const employeeCount: unknown = company?.employee_count
    if (!isRecord(employeeCount)
        || typeof employeeCount.value !== "number"
        || typeof employeeCount.as_of !== "string"
        || typeof employeeCount.source_url !== "string"){
        return undefined
    }

    return {
        value: employeeCount.value,
        as_of: employeeCount.as_of,
        source_url: employeeCount.source_url
    }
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
function getModificationLabel(modifications: string){
    if (/^no (?:modifications|changes) by daily vc\.?$/i.test(modifications.trim())){
        return "Unmodified"
    }

    return modifications
}
function hasWhiteTransparentArtwork(image: HTMLImageElement){
    const size = 32
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext("2d", {willReadFrequently: true})
    if (!context){
        return false
    }

    context.drawImage(image, 0, 0, size, size)
    const {data} = context.getImageData(0, 0, size, size)
    let visiblePixels = 0
    let whitePixels = 0
    let transparentPixels = 0
    for (let index = 3; index < data.length; index += 4){
        const alpha = data[index]
        if (alpha < 24){
            transparentPixels += 1
            continue
        }

        visiblePixels += 1
        const red = data[index - 3]
        const green = data[index - 2]
        const blue = data[index - 1]
        if (red > 210 && green > 210 && blue > 210
            && Math.max(red, green, blue) - Math.min(red, green, blue) < 30){
            whitePixels += 1
        }
    }

    return transparentPixels > 0
        && visiblePixels > 0
        && whitePixels / visiblePixels > 0.9
}

function detectWhiteLogo(event: Event, companyId: string){
    const displayedImage = event.currentTarget
    if (!(displayedImage instanceof HTMLImageElement)){
        return
    }

    const imageProbe = new Image()
    imageProbe.crossOrigin = "anonymous"
    imageProbe.onload = () => {
        if (hasWhiteTransparentArtwork(imageProbe) && !whiteLogoCompanyIds.includes(companyId)){
            whiteLogoCompanyIds = [...whiteLogoCompanyIds, companyId]
        }
    }
    imageProbe.src = displayedImage.currentSrc || displayedImage.src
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
    ipoYearAnswerCorrect = false
    employeeCountAnswerCorrect = false
    chronologicalAnswerCorrect = false
    conglomerateAnswerCorrect = false
    conglomerateAssignments = {}
    draggedConglomerateCompanyId = null
    hoveredConglomerateId = null
    draggedCompanyId = null
    isDraggingCompany = false
    draggedCompanyHeight = 0
    vcResult = null
    vcError = ''
    isCheckingVcAnswer = false
    const next = questions[currentIndex]
    if (next?.type === "chronological"){
        chronologicalOrder = [...(next.companies ?? [])]
    }
    void focusQuestionInput()
    }

async function focusQuestionInput(){
    await tick()
    if (q.type === "revenue"){
        revenueInput?.focus()
    }
    else if (q.type === "founders"){
        founderInput?.focus()
    }
    else if (q.type === "vc_company"){
        vcInput?.focus()
    }
    else if (q.type === "country"){
        countryInput?.focus()
    }
    else if (q.type === "ipo_year"){
        ipoYearInput?.focus()
    }
    else if (q.type === "employee_count"){
        employeeCountInput?.focus()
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

    if (event.currentTarget instanceof HTMLElement){
        const dragElement = event.currentTarget.querySelector<HTMLElement>(".chronological-item")
        if (dragElement){
            const dragRect = dragElement.getBoundingClientRect()
            draggedCompanyHeight = event.currentTarget.getBoundingClientRect().height
            event.dataTransfer?.setDragImage(
                dragElement,
                event.clientX - dragRect.left,
                event.clientY - dragRect.top
            )
        }
    }

    draggedCompanyId = companyId
    isDraggingCompany = true
    dragStartOrder = [...chronologicalOrder]
    if (event.dataTransfer){
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", companyId)
    }
}

function handleChronologyDragOver(event: DragEvent, targetCompanyId: string){
    event.preventDefault()
    if (event.dataTransfer){
        event.dataTransfer.dropEffect = "move"
    }
    if (!draggedCompanyId || draggedCompanyId === targetCompanyId){
        return
    }

    const remainingOrder = chronologicalOrder.filter((companyId) => companyId !== draggedCompanyId)
    const targetPosition = remainingOrder.indexOf(targetCompanyId)
    if (targetPosition < 0){
        return
    }

    const targetElement = event.currentTarget
    let isAfterTarget = false
    if (targetElement instanceof HTMLElement){
        const targetRect = targetElement.getBoundingClientRect()
        isAfterTarget = event.clientY >= targetRect.top + targetRect.height / 2
    }
    const destination = targetPosition + (isAfterTarget ? 1 : 0)
    if (chronologicalOrder.indexOf(draggedCompanyId) === destination){
        return
    }

    const reordered = [...remainingOrder]
    reordered.splice(destination, 0, draggedCompanyId)
    chronologicalOrder = reordered
}

function handleChronologyPlaceholderDragOver(event: DragEvent){
    event.preventDefault()
    if (event.dataTransfer){
        event.dataTransfer.dropEffect = "move"
    }
}

function handleChronologyDrop(event: DragEvent){
    event.preventDefault()
    dragStartOrder = null
    draggedCompanyId = null
    isDraggingCompany = false
    draggedCompanyHeight = 0
}

function handleChronologyDragEnd(){
    if (dragStartOrder){
        chronologicalOrder = [...dragStartOrder]
    }
    dragStartOrder = null
    draggedCompanyId = null
    isDraggingCompany = false
    draggedCompanyHeight = 0
}

function checkChronologyAnswer(){
    if (q.type !== "chronological" || answerState){
        return
    }

    const correctOrder = getChronologicalAnswer()
    chronologicalAnswerCorrect = chronologicalOrder.length === correctOrder.length
        && chronologicalOrder.every((companyId, index) => companyId === correctOrder[index])
    answerState = true
    if (chronologicalAnswerCorrect){
        score += 1
    }
}

function getChronologicalAnswer(): string[]{
    if (q.type !== "chronological" || !Array.isArray(q.answer)){
        return []
    }

    return q.answer.filter((companyId): companyId is string => typeof companyId === "string")
}

function getConglomerateParent(companyId: string, organisationIds: string[]){
    return relationships.find((relationship) =>
        relationship.company_id === companyId
        && organisationIds.includes(relationship.organisation_id)
        && relationship.relationship === "historical_parent"
    )?.organisation_id
}

function handleConglomerateDragStart(event: DragEvent, companyId: string){
    if (answerState){
        event.preventDefault()
        return
    }

    draggedConglomerateCompanyId = companyId
    hoveredConglomerateId = null
    isDraggingCompany = true
    if (event.dataTransfer){
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", companyId)
    }
}

function handleConglomerateDragOver(event: DragEvent, organisationId: string | null = null){
    event.preventDefault()
    hoveredConglomerateId = organisationId
    if (event.dataTransfer){
        event.dataTransfer.dropEffect = "move"
    }
}

function handleConglomerateDrop(event: DragEvent, organisationId: string){
    event.preventDefault()
    if (draggedConglomerateCompanyId){
        conglomerateAssignments = {
            ...conglomerateAssignments,
            [draggedConglomerateCompanyId]: organisationId
        }
    }
    draggedConglomerateCompanyId = null
    hoveredConglomerateId = null
    isDraggingCompany = false
}

function handleConglomerateReturn(event: DragEvent){
    event.preventDefault()
    if (draggedConglomerateCompanyId){
        const nextAssignments = { ...conglomerateAssignments }
        delete nextAssignments[draggedConglomerateCompanyId]
        conglomerateAssignments = nextAssignments
    }
    draggedConglomerateCompanyId = null
    hoveredConglomerateId = null
    isDraggingCompany = false
}

function handleConglomerateDragLeave(event: DragEvent, organisationId: string){
    if (event.currentTarget instanceof HTMLElement
        && event.relatedTarget instanceof Node
        && event.currentTarget.contains(event.relatedTarget)){
        return
    }
    if (hoveredConglomerateId === organisationId){
        hoveredConglomerateId = null
    }
}

function handleConglomerateDragEnd(){
    draggedConglomerateCompanyId = null
    hoveredConglomerateId = null
    isDraggingCompany = false
}

function checkConglomerateAnswer(){
    if (q.type !== "conglomerate" || answerState){
        return
    }

    const companyIds = q.companies ?? []
    const organisationIds = q.conglomerates ?? []
    conglomerateAnswerCorrect = companyIds.length > 0
        && companyIds.every((companyId) => {
            const parentId = getConglomerateParent(companyId, organisationIds)
            return parentId !== undefined && conglomerateAssignments[companyId] === parentId
        })
    draggedConglomerateCompanyId = null
    answerState = true
    if (conglomerateAnswerCorrect){
        score += 1
    }
}

function getConglomerateAnswerSummary(){
    if (q.type !== "conglomerate"){
        return ""
    }

    const organisationIds = q.conglomerates ?? []
    return conglomerateOrganisations.map((organisation) => {
        const memberNames = conglomerateCompanies
            .filter((company) => getConglomerateParent(company.id, organisationIds) === organisation.id)
            .map((company) => company.name)
        return `${organisation.name}: ${memberNames.join(", ")}`
    }).join(" · ")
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
<svelte:window onmousemove={mouseMove} ondrag={mouseMove} onkeydown={handleQuestionKeydown} />

<div class="custom-cursor" class:is-hovering={isHovering} class:is-selecting={isSelecting} class:is-dragging={isDraggingCompany} style="left:{x}px; top:{y}px"></div>

        <section class="page" class:is-dragging={isDraggingCompany}>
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
                                {#if selected && companyValuations && companyValuations.length >= 2}
                                        <p class="info">
                                                {capitaliseFirstLetter(companyValuations[0].id)} had a total valuation of ${shortNumber(companyValuations[0].value_usd)} as of {dashedDateToWordedDate(companyValuations[0].as_of)}, whereas {capitaliseFirstLetter(companyValuations[1].id)} had a total valuation of ${shortNumber(companyValuations[1].value_usd)} as of {dashedDateToWordedDate(companyValuations[1].as_of)}.
                                        </p>
                                        <p class="valuation-sources">
                                                Sources:
                                                <a href={companyValuations[0].source_url} target="_blank" rel="noopener noreferrer">{capitaliseFirstLetter(companyValuations[0].id)}</a>
                                                ·
                                                <a href={companyValuations[1].source_url} target="_blank" rel="noopener noreferrer">{capitaliseFirstLetter(companyValuations[1].id)}</a>
                                        </p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                        {/if}
                        {/if}

                        {#if q.type === "revenue"}
                                <h1 id="question-title">Guess the revenue of {q.company}, {q.year} (USD)</h1>
                                <input type="number" min="0" step="1" inputmode="numeric" bind:this={revenueInput} onkeydown={(event) => handleAnswerKeydown(event, checkRevenueAnswer)} class:correct={answerState && revenueAnswerCorrect} class:incorrect={answerState && !revenueAnswerCorrect} />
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
                        {#if q.type === "ipo_year"}
                                {#if ipoYearCompany && typeof q.answer === "number"}
                                        <h1 id="question-title">What year did {ipoYearCompany.name} go public?</h1>
                                        <input
                                                type="number"
                                                min="1800"
                                                max="2100"
                                                step="1"
                                                inputmode="numeric"
                                                bind:this={ipoYearInput}
                                                onkeydown={(event) => handleAnswerKeydown(event, checkIpoYearAnswer)}
                                                class:correct={answerState && ipoYearAnswerCorrect}
                                                class:incorrect={answerState && !ipoYearAnswerCorrect}
                                        />
                                        <p>A guess within 5 years of the IPO year is accepted.</p>
                                        {#if !answerState}
                                                <button onclick={checkIpoYearAnswer}>Enter</button>
                                        {:else}
                                                <p class="info">
                                                        {ipoYearAnswerCorrect ? "Correct!" : "Not quite."}
                                                        {ipoYearCompany.name} went public in {q.answer}.
                                                </p>
                                                <button onclick={nextQuestion}>Next Question</button>
                                        {/if}
                                {:else}
                                        <p class="info">IPO-year information for this company is unavailable.</p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}
                        {#if q.type === "employee_count"}
                                {#if employeeCountCompany && employeeCountInfo}
                                        <h1 id="question-title">How many employees does {employeeCountCompany.name} have?</h1>
                                        <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                inputmode="numeric"
                                                bind:this={employeeCountInput}
                                                onkeydown={(event) => handleAnswerKeydown(event, checkEmployeeCountAnswer)}
                                                class:correct={answerState && employeeCountAnswerCorrect}
                                                class:incorrect={answerState && !employeeCountAnswerCorrect}
                                        />
                                        <p>Guesses within {q.tolerance_percent ?? 10}% are accepted.</p>
                                        {#if !answerState}
                                                <button onclick={checkEmployeeCountAnswer}>Enter</button>
                                        {:else}
                                                <p class="info">
                                                        {employeeCountCompany.name} had an estimated {employeeCountInfo.value.toLocaleString()} employees as of {dashedDateToWordedDate(employeeCountInfo.as_of)}.
                                                        {employeeCountAnswerCorrect ? "Your guess is within the accepted margin." : ""}
                                                </p>
                                                <p class="answer-sources">
                                                        Source: <a href={employeeCountInfo.source_url} target="_blank" rel="noopener noreferrer">employee-count estimate</a>
                                                </p>
                                                <button onclick={nextQuestion}>Next Question</button>
                                        {/if}
                                {:else}
                                        <p class="info">Employee-count information for this company is unavailable.</p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}

                        {#if q.type === "founders"}
                                {#if founderCompany && founderCompany.founders.length > 0}
                                        <h1 id="question-title">
                                                {founderCompany.founders.length === 1 ? "Name the founder of" : "Name a founder of"} {founderCompany.name}
                                        </h1>
                                        <input bind:this={founderInput} onkeydown={(event) => handleAnswerKeydown(event, checkFounderAnswer)} class:correct={answerState && founderAnswerCorrect} class:incorrect={answerState && !founderAnswerCorrect} />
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
                                    class:correct={answerState && vcAnswerCorrect}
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
                                        <input bind:this={countryInput} onkeydown={(event) => handleAnswerKeydown(event, checkCountryAnswer)} class:correct={answerState && countryAnswerCorrect} class:incorrect={answerState && !countryAnswerCorrect} />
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
                        {#if q.type === "conglomerate"}
                                <h1 id="question-title">Match each company to its parent conglomerate</h1>
                                <p class="conglomerate-instruction">Drag each company into the group that owns it.</p>
                                <div class="conglomerate-board">
                                        <div
                                                class="conglomerate-pool"
                                                role="list"
                                                aria-label="Unassigned companies. Drop a company here to return it."
                                                ondragover={(event) => handleConglomerateDragOver(event)}
                                                ondrop={handleConglomerateReturn}
                                        >
                                                <h2>Companies to place</h2>
                                                <div class="conglomerate-pool-companies">
                                                        {#each conglomerateCompanies.filter((company) => !conglomerateAssignments[company.id]) as company (company.id)}
                                                                <div
                                                                        class="conglomerate-chip"
                                                                        role="listitem"
                                                                        draggable={!answerState}
                                                                        ondragstart={(event) => handleConglomerateDragStart(event, company.id)}
                                                                        ondragend={handleConglomerateDragEnd}
                                                                >{company.name}</div>
                                                        {/each}
                                                </div>
                                        </div>
                                        <div class="conglomerate-targets">
                                                {#each conglomerateOrganisations as organisation (organisation.id)}
                                                        <section
                                                                class="conglomerate-bin"
                                                                role="group"
                                                                class:is-drag-over={hoveredConglomerateId === organisation.id}
                                                                aria-label={`${organisation.name} drop zone`}
                                                                ondragover={(event) => handleConglomerateDragOver(event, organisation.id)}
                                                                ondragleave={(event) => handleConglomerateDragLeave(event, organisation.id)}
                                                                ondrop={(event) => handleConglomerateDrop(event, organisation.id)}
                                                        >
                                                                <h2>{organisation.name}</h2>
                                                                <div class="conglomerate-bin-companies" role="list">
                                                                        {#each conglomerateCompanies.filter((company) => conglomerateAssignments[company.id] === organisation.id) as company (company.id)}
                                                                                {@const parentId = q.type === "conglomerate"
                                                                                    ? getConglomerateParent(company.id, q.conglomerates ?? [])
                                                                                    : undefined}
                                                                                <div
                                                                                        class="conglomerate-chip"
                                                                                        role="listitem"
                                                                                        class:correct-placement={answerState && parentId === organisation.id}
                                                                                        class:incorrect-placement={answerState && parentId !== organisation.id}
                                                                                        draggable={!answerState}
                                                                                        ondragstart={(event) => handleConglomerateDragStart(event, company.id)}
                                                                                        ondragend={handleConglomerateDragEnd}
                                                                                >{company.name}</div>
                                                                        {:else}
                                                                                <span class="conglomerate-drop-hint">Drop companies here</span>
                                                                        {/each}
                                                                </div>
                                                        </section>
                                                {/each}
                                        </div>
                                </div>
                                {#if !answerState}
                                        <button onclick={checkConglomerateAnswer}>Check Matches</button>
                                {:else}
                                        <p class="info">
                                                {conglomerateAnswerCorrect ? "Correct!" : "Not quite. Correct matches:"}
                                                {getConglomerateAnswerSummary()}
                                        </p>
                                        <button onclick={nextQuestion}>Next Question</button>
                                {/if}
                        {/if}
                        {#if q.type === "chronological"}
                                <h1 id="question-title">Put these companies in founding-date order</h1>
                                <div class="chronology-direction" aria-hidden="true">
                                        <span>Earliest founded</span>
                                        <span class="chronology-direction-arrow">↓</span>
                                        <span>Most recently founded</span>
                                </div>
                                <ol class="chronological-list">
                                        {#each chronologicalCompanies as company, index (company.id)}
                                                {@const companyImage = getCompanyImage(company.id)}
                                                <li
                                                        class="chronological-entry"
                                                        animate:flip={{ duration: 220 }}
                                                        draggable={!answerState}
                                                        aria-label={`${company.name}, position ${index + 1}`}
                                                        ondragstart={(event) => handleChronologyDragStart(event, company.id)}
                                                        ondragover={(event) => handleChronologyDragOver(event, company.id)}
                                                        ondrop={handleChronologyDrop}
                                                        ondragend={handleChronologyDragEnd}
                                                >
                                                        {#if draggedCompanyId === company.id}
                                                                <div
                                                                        class="chronological-drop-placeholder"
                                                                        style={`height:${draggedCompanyHeight}px`}
                                                                        aria-hidden="true"
                                                                        ondragover={handleChronologyPlaceholderDragOver}
                                                                ></div>
                                                        {:else}
                                                                <div class="chronological-item">
                                                                        <figure class="chronological-card">
                                                                                <figcaption class="chronological-card-main" class:has-image={companyImage !== undefined}>
                                                                                        <span class="chronological-position">{String(index + 1).padStart(2, "0")}</span>
                                                                                        {#if companyImage}
                                                                                                <div
                                                                                                        class="chronological-image"
                                                                                                        class:is-logo={companyImage.kind === "logo"}
                                                                                                        class:is-apple-logo={company.id === "apple"}
                                                                                                >
                                                                                                        <img
                                                                                                                src={companyImage.url}
                                                                                                                alt={companyImage.subject}
                                                                                                                onload={(event) => detectWhiteLogo(event, company.id)}
                                                                                                                class:is-white-logo={whiteLogoCompanyIds.includes(company.id)}
                                                                                                        />
                                                                                                </div>
                                                                                        {/if}
                                                                                        <div class="chronological-copy">
                                                                                                <h2>{company.name}</h2>
                                                                                                {#if answerState}
                                                                                                        <span class="chronology-year">
                                                                                                                <span>Founded</span>
                                                                                                                <strong>{company.founding_year}</strong>
                                                                                                        </span>
                                                                                                {/if}
                                                                                        </div>
                                                                                </figcaption>
                                                                                {#if companyImage}
                                                                                        <p class="chronological-attribution">
                                                                                                <a href={companyImage.source_url} target="_blank" rel="noopener noreferrer">{companyImage.subject}</a>
                                                                                                · {companyImage.author} ·
                                                                                                <a href={companyImage.license_url} target="_blank" rel="noopener noreferrer">{companyImage.license}</a>
                                                                                                · {getModificationLabel(companyImage.modifications)}
                                                                                        </p>
                                                                                {/if}
                                                                        </figure>
                                                                </div>
                                                        {/if}
                                                </li>
                                        {/each}
                                </ol>
                                {#if !answerState}
                                        <button onclick={checkChronologyAnswer}>Check Order</button>
                                {:else}
                                        <p class="info">
                                                {chronologicalAnswerCorrect ? "Correct! Founding order:" : "Not quite. Correct founding order:"}
                                                {#each getChronologicalAnswer() as companyId, index}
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
.conglomerate,
.ipo_year,
.employee_count,
.chronological{
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    width: 90%;
    box-sizing: border-box;

    
}
:global(body:has(.page.is-dragging)),
:global(body:has(.page.is-dragging) *){
    cursor: none !important;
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
    position: relative;
    z-index: 2147483647;

}
.valuation-sources{
    color: #5d6470;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 0.82rem;
    margin: -2px 0 8px;
}
.answer-sources{
    color: #5d6470;
    display: flex;
    flex-wrap: wrap;
    font-size: 0.82rem;
    gap: 6px;
    margin: -2px 0 8px;
}
.answer-sources a{
    color: #9c4a20;
}
.valuation-sources a{
    color: #9c4a20;
}
:global(:root){
    --quiz-correct-background: #32825b;
    --quiz-correct-color: #03140c;
    --quiz-incorrect-background: #efc3bf;
    --quiz-incorrect-color: #7c4540;
    --quiz-incorrect-border: #d9948f;
}
.incorrect{
        background-color: var(--quiz-incorrect-background);
        border-color: var(--quiz-incorrect-border);
        box-shadow: inset 0px 2px 4px rgba(255, 255, 255, 0.1);
        color: var(--quiz-incorrect-color);

}
.correct{
    background-color: var(--quiz-correct-background);
    border-color: #236542;
    color: var(--quiz-correct-color);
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
.conglomerate-instruction{
    font-size: 0.9rem;
    margin: 0 0 4px;
}
.conglomerate-board{
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
    width: 100%;
}
.conglomerate-pool{
    background: #f5f3ee;
    border: 1px dashed #d4d0c8;
    border-radius: 14px;
    padding: 12px 14px;
    text-align: left;
}
.conglomerate-pool h2,
.conglomerate-bin h2{
    color: #33343a;
    font-size: 1rem;
    margin: 0 0 10px;
}
.conglomerate-pool-companies,
.conglomerate-bin-companies{
    align-content: flex-start;
    align-items: flex-start;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    min-height: 34px;
}
.conglomerate-drop-hint{
    align-items: center;
    color: #8a877f;
    display: flex;
    font-size: 0.82rem;
    min-height: 34px;
}
.conglomerate-targets{
    display: grid;
    flex: 1;
    gap: 12px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    min-height: 0;
}
.conglomerate-bin{
    background: linear-gradient(145deg, #fff 0%, #fbfaf7 100%);
    border: 1px solid #e6e5e1;
    border-radius: 14px;
    box-shadow: 0 5px 16px rgba(37, 39, 47, 0.07), 0 1px 2px rgba(37, 39, 47, 0.04);
    display: flex;
    flex-direction: column;
    min-height: 120px;
    padding: 14px;
    text-align: left;
    transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
}
.conglomerate-bin.is-drag-over{
    background: #e8e8e8;
    border-color: #aaa;
    box-shadow: inset 0 0 0 1px rgba(90, 90, 90, 0.08), 0 5px 16px rgba(37, 39, 47, 0.08);
}
.conglomerate-bin h2{
    border-bottom: 1px solid #ece9e3;
    padding-bottom: 8px;
}
.conglomerate-bin-companies{
    flex: 1;
}
.conglomerate-chip{
    background: #fff;
    border: 1px solid #e3e1dc;
    border-radius: 999px;
    box-shadow: 0 2px 6px rgba(37, 39, 47, 0.06);
    color: #33343a;
    cursor: grab;
    font-size: 0.9rem;
    padding: 8px 12px;
    text-align: left;
    transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
    user-select: none;
}
.conglomerate-chip:hover{
    border-color: #cbc5ba;
    box-shadow: 0 4px 10px rgba(37, 39, 47, 0.1);
    transform: translateY(-1px);
}
.conglomerate-chip:active{
    cursor: grabbing;
}
.conglomerate-chip.correct-placement{
    background: var(--quiz-correct-background);
    border-color: #236542;
    color: var(--quiz-correct-color);
}
.conglomerate-chip.incorrect-placement{
    background: var(--quiz-incorrect-background);
    border-color: var(--quiz-incorrect-border);
    color: var(--quiz-incorrect-color);
}
.chronological-list{
    display: grid;
    flex: 1;
    grid-template-rows: repeat(4, minmax(140px, 1fr));
    gap: 12px;
    list-style: none;
    margin: 0;
    max-height: 600px;
    min-height: 0;
    padding: 0;
    width: 100%;
}
.chronological-entry{
    list-style: none;
    min-width: 0;
    min-height: 0;
}
.chronological-entry[draggable="true"]{
    cursor: grab;
}
.chronological-entry[draggable="true"]:active{
    cursor: grabbing;
}
.chronological-item{
    background: linear-gradient(135deg, #fff 0%, #fcfbf8 100%);
    border: 1px solid #e6e5e1;
    border-radius: 14px;
    box-sizing: border-box;
    color: #20242c;
    height: 100%;
    padding: clamp(12px, 2vw, 20px) clamp(12px, 2vw, 20px) 0;
    box-shadow: 0 5px 16px rgba(37, 39, 47, 0.07), 0 1px 2px rgba(37, 39, 47, 0.04);
    transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease;
}
.chronological-item:hover{
    border-color: #d7d2ca;
    box-shadow: 0 9px 24px rgba(37, 39, 47, 0.11), 0 2px 5px rgba(37, 39, 47, 0.05);
    transform: translateY(-1px);
}
.chronological-item:active{
    box-shadow: 0 4px 12px rgba(37, 39, 47, 0.09);
    transform: translateY(0);
}
.chronological-drop-placeholder{
    background: rgba(235, 232, 225, 0.55);
    border: 2px dotted #aaa398;
    border-radius: 14px;
    box-sizing: border-box;
    list-style: none;
}
.chronological-card{
    align-items: stretch;
    display: flex;
    flex-direction: column;
    height: 100%;
    justify-content: space-between;
    margin: 0;
    min-width: 0;
}
.chronological-card-main{
    align-items: center;
    display: grid;
    flex: 1;
    gap: 16px;
    grid-template-columns: 30px minmax(0, 1fr);
    min-width: 0;
}
.chronological-card-main.has-image{
    grid-template-columns: 32px 80px minmax(0, 1fr);
}
.chronological-position{
    align-items: center;
    background: #f2f0eb;
    border: 1px solid #e8e4dc;
    border-radius: 50%;
    color: #726d62;
    display: flex;
    font-size: 0.75rem;
    font-family: 'Lekton', monospace;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    height: 32px;
    justify-content: center;
    width: 32px;
}
.chronological-image{
    align-items: center;
    align-self: center;
    display: flex;
    height: 80px;
    justify-content: center;
    justify-self: center;
    width: 80px;
}
.chronological-image img{
    display: block;
    height: 80px;
    object-fit: cover;
    object-position: center;
    width: 80px;
}
.chronological-image:not(.is-logo) img{
    border-radius: 50%;
}
.chronological-image.is-logo img{
    border-radius: 0;
    object-fit: contain;
    height: auto;
    max-height: 64px;
    max-width: 72px;
    width: auto;
}
.chronological-image.is-apple-logo img{
    max-height: 44px;
    max-width: 56px;
}
.chronological-image.is-logo img.is-white-logo{
    filter: brightness(0);
}
.chronological-card h2,
.chronological-card p{
    margin: 0;
}
.chronological-card h2{
    color: #151922;
    font-size: 2rem;
    line-height: 1.1;
}
.chronological-card figcaption{
    min-width: 0;
}
.chronological-copy{
    min-width: 0;
    text-align: left;
}
.chronological-card .chronology-year{
    align-items: center;
    background: #fff1e8;
    border: 1px solid #f8d7c5;
    border-radius: 999px;
    color: #9c4a20;
    display: inline-flex;
    gap: 7px;
    margin-top: 6px;
    padding: 3px 9px;
}
.chronology-year span{
    font-size: 0.8rem;
}
.chronology-year strong{
    font-family: 'Lekton', monospace;
    font-size: 0.95rem;
    font-variant-numeric: tabular-nums;
}
.chronological-card .chronological-attribution{
    border-top: 1px solid #ece9e3;
    box-sizing: border-box;
    color: #6d7480;
    font-size: 0.56rem;
    line-height: 1.15;
    margin: 0;
    max-width: 100%;
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 8px 0;
    text-align: left;
    width: 100%;
}
.chronological-attribution a{
    color: #59667b;
}
.chronology-direction{
    align-items: center;
    color: #687386;
    display: flex;
    flex-direction: row;
    font-size: 0.72rem;
    font-weight: 600;
    gap: 8px;
    justify-content: center;
    margin: 0 0 6px;
    text-transform: uppercase;
}
.chronology-direction-arrow{
    color: #a0a9b8;
    font-size: 0.8rem;
    line-height: 1;
}
.chronological > #question-title,
.chronological > .chronology-direction{
    align-self: stretch;
    text-align: center;
}
.ipo_year input,
.ipo_year button,
.employee_count input,
.employee_count button{
    box-sizing: border-box;
    width: 100%;
}
@media (max-width: 520px){
    .chronological-list{
        grid-template-rows: repeat(4, minmax(160px, 1fr));
        max-height: none;
    }
    .chronological-card h2{
        font-size: 1.6rem;
    }
}

</style>