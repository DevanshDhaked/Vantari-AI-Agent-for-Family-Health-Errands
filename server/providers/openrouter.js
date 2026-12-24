import * as anthropic from './anthropic.js'

/**
 * OpenRouter, on one free model. The model is fixed here and not read from the
 * environment on purpose: the same key can also spend real credit on paid
 * models, and a stray MODEL_NAME should not be able to do that.
 *
 * Free limits per account: 20 requests a minute and 50 a day (1,000 a day once
 * $10 of credit has ever been bought). One step of a run is one request.
 */
export const MODEL = 'nvidia/nemotron-3.5-super-vl:free'
export const MESSAGES = 'https://openrouter.ai/api/v1/messages'

// Left to think, this model spends the whole reply on it (57 s, 4,096 tokens, no
// action) and never answers. Without, the same step takes about 5 s.
export const EXTRA = { thinking: { type: 'disabled' } }

export const headers = () => ({ authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` })

export async function run(opts) {
  const call = () => anthropic.run({
    ...opts, model: MODEL, baseUrl: MESSAGES, headers: headers(), label: 'OpenRouter', extra: EXTRA,
  })
  try { return await call() } catch (err) {
    // The key and the address are right; the model's host has stopped serving it.
    if (err.status === 404) throw new Error(`The free model ${MODEL} did not take this request at its provider: it is offline, or its image check is down. Try again later, or set MODEL_PROVIDER=stub for the scripted run.`)
    // One retry only: failed requests count towards the daily limit too.
    if (err.status !== 429 && !(err.status >= 500)) throw err
    await new Promise((r) => setTimeout(r, Number(process.env.OPENROUTER_RETRY_MS ?? 8000)))
    return call()
  }
}
