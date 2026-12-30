export type LiveShow = { hit: () => void; stop: () => void }
export function playShow(host: HTMLElement, gift: string, urlOf: (name: string) => string, onReady: () => void): Promise<LiveShow>
