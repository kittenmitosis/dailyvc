import { HACKCLUB_AI_KEY } from '$app/env/private'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ request }) => {
	const { prompt, systemPrompt } = await request.json()

	if (typeof prompt !== 'string' || prompt.trim().length === 0) {
		return Response.json({ error: 'A non-empty prompt is required.' }, { status: 400 })
	}

	if (systemPrompt !== undefined && typeof systemPrompt !== 'string') {
		return Response.json({ error: 'systemPrompt must be a string.' }, { status: 400 })
	}

	const messages = [
		...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
		{ role: 'user', content: prompt }
	]

	const response = await fetch('https://ai.hackclub.com/proxy/v1/chat/completions', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${HACKCLUB_AI_KEY}`
		},
		body: JSON.stringify({
			model: 'qwen/qwen3-32b',
			messages,
			response_format: { type: 'json_object' },
			temperature: 0
		})
	});

	if (!response.ok) {
		const error = await response.text()
		return Response.json({ error }, { status: response.status })
	}

	const data = await response.json()
	const reply = data.choices[0].message.content
	return Response.json({ reply })
}