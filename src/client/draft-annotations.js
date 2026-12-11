import { defaultT } from './locales.js'

function editable(input) {
  return input.phase === 'plain' || input.phase === 'claimed'
}

function removeQuote(card, summaryText) {
  // Harness exposes insertion through InputActions. Use its native remove
  // control so all other quotes, references, and typed text stay in the editor.
  const sources = card.querySelectorAll('[data-composer-input] [data-composer-quote] [data-quote-preview-text]')
  for (const source of sources) {
    if (![...source.children].some(part => part.textContent === summaryText)) continue
    const button = source.closest('[data-removable]')?.querySelector('button:not(:disabled)')
    if (!button) return false
    button.click()
    return true
  }
  return false
}

export function createDraftAnnotations(conversation, t = defaultT) {
  const composers = new Map()
  const sessions = new Map()

  function composerFor(sessionId) {
    return [...(composers.get(sessionId) || [])].reverse().find(({ card }) =>
      card.isConnected && !card.closest('[hidden], [inert]'))
  }

  function reconcile(sessionId) {
    const links = sessions.get(sessionId)
    const composer = links?.size && composerFor(sessionId)
    if (!composer) return
    const input = composer.input()
    if (!editable(input)) return
    for (const [id, link] of links) {
      if (input.draftRev < link.draftRev) continue
      const hasQuote = input.draft.includes(link.quoteText)
      const hasAttachment = input.attachmentIds.includes(id)
      if (hasQuote && !hasAttachment) removeQuote(composer.card, link.summaryText)
      else if (hasAttachment && !hasQuote) composer.actions.removeAttachment(id)
      else if (!hasQuote && !hasAttachment) {
        links.delete(id)
        conversation.releaseDraftAttachments(link.attachments)
        link.onRemove()
      }
    }
    if (!links.size) sessions.delete(sessionId)
  }

  return {
    bind(sessionId, composer) {
      const mounted = composers.get(sessionId) || new Set()
      mounted.add(composer)
      composers.set(sessionId, mounted)
      return () => {
        mounted.delete(composer)
        if (!mounted.size) composers.delete(sessionId)
      }
    },
    actions(sessionId) { return composerFor(sessionId)?.actions },
    track(sessionId, link, onRemove) {
      const links = sessions.get(sessionId) || new Map()
      const id = link.attachments[0].id
      links.set(id, { ...link, onRemove })
      sessions.set(sessionId, links)
      return id
    },
    reconcile,
    remove(sessionId, id) {
      const link = sessions.get(sessionId)?.get(id)
      if (!link) return
      const composer = composerFor(sessionId)
      if (!composer) throw new Error(t('draft.removeNoComposer'))
      const input = composer.input()
      if (!editable(input)) throw new Error(t('draft.removeSubmitting'))
      if (input.draft.includes(link.quoteText)) {
        if (!removeQuote(composer.card, link.summaryText)) throw new Error(t('draft.removeNotFound'))
      } else {
        reconcile(sessionId)
      }
    },
  }
}
