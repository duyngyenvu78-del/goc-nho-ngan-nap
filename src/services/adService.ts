/* Simulated ad layer – swap the internals for AdMob / Poki SDK later. */
type Presenter = (kind: 'rewarded' | 'interstitial') => Promise<boolean>

let presenter: Presenter | null = null
let winsSinceAd = 0
let lastAdAt = 0
let nextGap = 2 + Math.round(Math.random()) // 2–3 wins
let rewardedThisLevel = false
let removeAds = false
let playing = false

export const adService = {
  setPresenter(p: Presenter) { presenter = p },
  setRemoveAds(v: boolean) { removeAds = v },
  /** true while an ad presenter is on screen */
  get isPlaying() { return playing },
  isOnline() { return typeof navigator === 'undefined' ? true : navigator.onLine },
  canShowRewarded() { return removeAds || this.isOnline() },

  /** Rewarded: user-initiated only. Resolves true when reward should be granted. */
  async showRewarded(): Promise<boolean> {
    if (removeAds) { rewardedThisLevel = true; return true }
    if (!this.isOnline() || !presenter) return false
    playing = true
    let ok = false
    try { ok = await presenter('rewarded') } finally { playing = false }
    if (ok) { rewardedThisLevel = true; lastAdAt = Date.now() }
    return ok
  },

  newLevelStarted() { rewardedThisLevel = false },

  /** Interstitial only on Victory -> Next Level. Disabled on levels 1–5. */
  async maybeShowInterstitial(clearedLevel: number): Promise<void> {
    winsSinceAd++
    if (removeAds || clearedLevel < 6 || !presenter || !this.isOnline()) return
    if (rewardedThisLevel) { winsSinceAd = 0; return } // auto-skip after a rewarded ad
    const cooled = Date.now() - lastAdAt >= 135_000
    if (winsSinceAd >= nextGap && cooled) {
      winsSinceAd = 0; nextGap = 2 + Math.round(Math.random())
      lastAdAt = Date.now()
      playing = true
      try { await presenter('interstitial') } finally { playing = false }
    }
  },
}
