import type { RequestHandler } from './$types'

type OfficialVcMatch = {
	valid: true
	investor: 'Y Combinator'
	source: 'yc'
	reason: string
}

type OfficialVcNoMatch = {
	valid: false
	investor: 'none'
	source: 'none'
	reason: string
	errors: string[]
}

function normalizeCompany(value: string): string {
	return value
		.normalize('NFKD')
		.trim()
		.toLocaleLowerCase()
		.replace(/^https?:\/\//, '')
		.replace(/^www\./, '')
		.replace(/\/$/, '')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/\b(?:incorporated|inc|corporation|corp|limited|ltd|llc|plc|company|co)\b/g, '')
		.replace(/[^a-z0-9]+/g, '')
}

function getCandidateSlugs(company: string): string[] {
	const cleaned = company.trim().toLocaleLowerCase()
	const ycProfileSlug = cleaned.match(/^(?:https?:\/\/)?(?:www\.)?ycombinator\.com\/companies\/([^/?#]+)/)?.[1]
	if (ycProfileSlug) {
		return [ycProfileSlug]
	}

	const domain = cleaned.match(/^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:\/.*)?$/)?.[1]
	const name = domain ? domain.split('.')[0] : cleaned
	const variants = [
		name,
		name.replace(/\b(?:incorporated|inc|corporation|corp|limited|ltd|llc|plc|company|co)\b/g, ' '),
		name.replace(/^the\s+/, '')
	]
	const slugs = variants.flatMap((variant) => [
		variant.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
		normalizeCompany(variant)
	])

	return [...new Set(slugs.filter(Boolean))]
}

function getYcPageCompanyName(html: string): string | null {
	const metaTag = html.match(/<meta\b[^>]*property=["']og:title["'][^>]*>/i)?.[0]
	const metaTitle = metaTag?.match(/\bcontent=["']([^"']+)["']/i)?.[1]
	const pageTitle = metaTitle ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
	if (!pageTitle) {
		return null
	}

	return decodeHtmlEntities(pageTitle)
		.replace(/<[^>]*>/g, ' ')
		.trim()
		.split(/\s+(?:\||–|—|-)\s+/)[0]
		.trim()
}

async function fetchYcMatch(company: string): Promise<OfficialVcMatch | null> {
	for (const slug of getCandidateSlugs(company)) {
		const response = await fetch(`https://www.ycombinator.com/companies/${slug}`, {
			cache: 'no-store',
			headers: { 'User-Agent': 'dailyvc/1.0', 'Cache-Control': 'no-cache' },
			redirect: 'follow'
		})
		if (!response.ok) {
			continue
		}

		const resolvedSlug = new URL(response.url).pathname.match(/^\/companies\/([^/]+)\/?$/)?.[1]
		const pageCompanyName = getYcPageCompanyName(await response.text())
		const normalizedPageTitle = pageCompanyName ? normalizeCompany(pageCompanyName) : ""
		if (resolvedSlug
			&& normalizeCompany(resolvedSlug) === normalizeCompany(slug)
			&& normalizedPageTitle
			&& !["ycombinator", "yc", "notfound", "pagenotfound", "404", "companies"].includes(normalizedPageTitle)) {
			return {
				valid: true,
				investor: 'Y Combinator',
				source: 'yc',
				reason: `The official Y Combinator company directory lists ${company}.`
			}
		}
	}

	return null
}

function decodeHtmlEntities(value: string): string {
	return value
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&#x27;/gi, "'")
}

export const POST: RequestHandler = async ({ request }) => {
	const body: unknown = await request.json()
	if (typeof body !== 'object' || body === null || !('company' in body)
		|| typeof body.company !== 'string' || body.company.trim().length === 0) {
		return Response.json({ error: 'A non-empty company is required.' }, { status: 400 })
	}

	const company = body.company.trim()
	const errors: string[] = []
	let match: OfficialVcMatch | null = null
	try {
		match = await fetchYcMatch(company)
	}
	catch (error) {
		errors.push(error instanceof Error ? error.message : 'Unknown official YC directory error')
	}

	if (match) {
		return Response.json(match)
	}

	const noMatch: OfficialVcNoMatch = {
		valid: false,
		investor: 'none',
		source: 'none',
		reason: 'No match was found in the official Y Combinator directory.',
		errors
	}
	return Response.json(noMatch)
}
