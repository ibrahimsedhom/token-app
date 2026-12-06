/* Offering a generated file to the viewer.
   Inside the Claude artifact viewer files go through the `downloads` capability (the viewer confirms);
   on a normal web page (GitHub Pages) a regular download link is used. Copying to the clipboard is always offered as a fallback. */
type Downloads = { save: (r: { filename: string; data: string | Blob }) => Promise<{ status: string }> }
type ClaudeRT = { use: (n: string) => Promise<unknown> }
let dl: Promise<Downloads | null> | null = null
function downloads(): Promise<Downloads | null> {
  const c = (globalThis as unknown as { claude?: ClaudeRT }).claude
  if (!c?.use) return Promise.resolve(null)
  dl = dl ?? Promise.race([c.use('downloads') as Promise<Downloads | null>, new Promise<null>((r) => setTimeout(() => r(null), 4000))]).catch(() => null)
  return dl
}
export const inArtifact = () => !!(globalThis as unknown as { claude?: ClaudeRT }).claude?.use
/** returns 'saved' | 'declined' | 'link' | 'failed' */
export async function saveFile(filename: string, data: string | Blob, mime: string): Promise<'saved' | 'declined' | 'link' | 'failed'> {
  const d = await downloads()
  if (d) {
    try { await d.save({ filename, data }); return 'saved' } catch (e) { const code = (e as { code?: string })?.code; if (code === 'declined') return 'declined'; if (code !== 'unavailable' && code !== 'not_granted' && code !== 'capability_disabled') return 'failed' }
  }
  if (inArtifact()) return 'failed'
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: mime })); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500); return 'link' } catch { return 'failed' }
}
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch {
    try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok } catch { return false }
  }
}
