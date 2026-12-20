import type { RequestHandler } from './$types'

type OfficialVcMatch = {
	valid: true
	investor: 'Y Combinator' | 'Andreessen Horowitz'
	source: 'yc' | 'a16z'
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
		.trim()
		.toLocaleLowerCase()
		.replace(/^https?:\/\//, '')
		.replace(/^www\./, '')
		.replace(/\/$/, '')
		.replace(/[^a-z0-9]+/g, '')
}

function getCandidateSlugs(company: string): string[] {
	const cleaned = company.trim().toLocaleLowerCase()
	const domain = cleaned.match(/^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:\/.*)?$/)?.[1]
	const name = domain ? domain.split('.')[0] : cleaned
	const slug = name.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

	return slug ? [slug] : []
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
			headers: { 'User-Agent': 'dailyvc/1.0' },
			redirect: 'follow'
		})
		if (!response.ok) {
			continue
		}

		const resolvedSlug = new URL(response.url).pathname.match(/^\/companies\/([^/]+)\/?$/)?.[1]
		const pageCompanyName = getYcPageCompanyName(await response.text())
		if (resolvedSlug
			&& normalizeCompany(resolvedSlug) === normalizeCompany(slug)
			&& pageCompanyName
			&& normalizeCompany(pageCompanyName) === normalizeCompany(slug)) {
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

async function fetchA16zMatch(company: string): Promise<OfficialVcMatch | null> {
	const response = await fetch('https://a16z.com/portfolio/', {
		headers: { 'User-Agent': 'dailyvc/1.0' },
		redirect: 'follow'
	})
	if (!response.ok) {
		throw new Error(`a16z portfolio returned ${response.status}`)
	}

	const html = await response.text()
	const normalizedInputs = new Set([
		normalizeCompany(company),
		...getCandidateSlugs(company).map(normalizeCompany)
	])
	const companyMatches = html.matchAll(/data-company='([^']*)'/g)

	for (const match of companyMatches) {
		try {
			const parsed: unknown = JSON.parse(decodeHtmlEntities(match[1]))
			if (typeof parsed !== 'object' || parsed === null) {
				continue
			}

			const data = parsed as Record<string, unknown>
			const names = [
				data.name,
				data.post_title,
				data.display_name
			]
			const companyUrls = [
				data.external_url,
				data.company_url
			]
			const nameMatches = names.some((name) =>
				typeof name === 'string' && normalizedInputs.has(normalizeCompany(name))
			)
			const urlMatches = companyUrls.some((url) =>
				typeof url === 'string'
				&& getCandidateSlugs(url).some((slug) => normalizedInputs.has(normalizeCompany(slug)))
			)
			if (nameMatches || urlMatches) {
				return {
					valid: true,
					investor: 'Andreessen Horowitz',
					source: 'a16z',
					reason: `The official Andreessen Horowitz portfolio lists ${company}.`
				}
			}
		}
		catch {
			continue
		}
	}

	return null
}

export const POST: RequestHandler = async ({ request }) => {
	const body: unknown = await request.json()
	if (typeof body !== 'object' || body === null || !('company' in body)
		|| typeof body.company !== 'string' || body.company.trim().length === 0) {
		return Response.json({ error: 'A non-empty company is required.' }, { status: 400 })
	}

	const company = body.company.trim()
	const sourceChecks = await Promise.allSettled([
		fetchYcMatch(company),
		fetchA16zMatch(company)
	])
	const errors: string[] = []

	for (const result of sourceChecks) {
		if (result.status === 'rejected') {
			errors.push(result.reason instanceof Error ? result.reason.message : 'Unknown source error')
		}
	}

	const ycMatch = sourceChecks[0].status === 'fulfilled' ? sourceChecks[0].value : null
	const a16zMatch = sourceChecks[1].status === 'fulfilled' ? sourceChecks[1].value : null
	const match = ycMatch ?? a16zMatch

	if (match) {
		return Response.json(match)
	}

	const noMatch: OfficialVcNoMatch = {
		valid: false,
		investor: 'none',
		source: 'none',
		reason: 'No match was found in the official YC or a16z directories.',
		errors
	}
	return Response.json(noMatch)
}
