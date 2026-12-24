import * as anthropic from './anthropic.js'

/**
 * OpenRouter, on one free model. The model is fixed here and not read from the
 * environment on purpose: the same key can also spend real credit on paid
 * models, and a stray MODEL_NAME should not be able to do that.
 *
 * Free limits per account: 20 requests a minute and 50 a day (1,000 a day once
 * $10 of credit has ever been bought). One step of a run is one request.
 */
export const MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free'
export const MESSAGES = 'https://openrouter.ai/api/v1/messages'

export const headers = () => ({ authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` })

/** This model reads text only. Say what was left out, so it cannot pretend to have seen it. */
const withoutImages = (history) => history.map((turn) => (turn.images?.length
  ? { ...turn, images: [], text: `${turn.text}\n\n[${turn.images.length} attached image(s) could not be shown to you: this model reads text only. Do not guess what they contain.]` }
  : turn))

export async function run(opts) {
  const call = () => anthropic.run({
    ...opts, model: MODEL, history: withoutImages(opts.history), baseUrl: MESSAGES, headers: headers(), label: 'OpenRouter',
  })
  try { return await call() } catch (err) {
    // One retry only: failed requests count towards the daily limit too.
    if (err.status !== 429 && !(err.status >= 500)) throw err
    await new Promise((r) => setTimeout(r, Number(process.env.OPENROUTER_RETRY_MS ?? 8000)))
    return call()
  }
}
