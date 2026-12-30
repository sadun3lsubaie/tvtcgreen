import type { Room } from '@colyseus/sdk'
import type { VoiceView } from '../shared/protocol.ts'

type Peer = { pc: RTCPeerConnection; audio: HTMLAudioElement; waiting: RTCIceCandidateInit[]; level: AnalyserNode | null }
type Signal = { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }

/**
 * The sound of one voice room. Each person on a mic has a direct connection to each other person.
 * The one with the smaller session id makes the offer, so 2 phones never offer at the same time.
 */
export class VoiceLink {
  onSpeaking: (sessions: Set<string>) => void = () => {}
  onBlocked: () => void = () => {}
  private readonly room: Room
  private readonly ice: RTCConfiguration
  private readonly peers = new Map<string, Peer>()
  private readonly context = new AudioContext()
  private view: VoiceView | null = null
  private mic: MediaStream | null = null
  private micLevel: AnalyserNode | null = null
  private closed = false
  private seated = false
  private readonly timer = setInterval(() => this.measure(), 200)

  constructor(room: Room, ice: RTCConfiguration) {
    this.room = room
    this.ice = ice
    room.onMessage('signal', ({ from, data }: { from: string; data: string }) => void this.receive(from, JSON.parse(data)).catch(() => {}))
    void this.context.resume()
  }

  /** Asks for the microphone. Call it from a tap, before the person takes a seat. */
  async openMic() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
    if (this.closed) return stream.getTracks().forEach((track) => track.stop())
    this.mic = stream
    this.micLevel = this.meter(stream)
    this.sendTrack()
    // The seat can go to another person first. Then the microphone must not stay open.
    setTimeout(() => !this.seated && this.closeMic(), 5000)
  }
  /** Tries to play again after the phone blocked the sound. */
  unblock() {
    void this.context.resume()
    for (const { audio } of this.peers.values()) void audio.play().catch(() => {})
  }

  sync(view: VoiceView) {
    this.view = view
    const me = view.guests.find((guest) => guest.session === view.me)
    const seated = !!me && me.mic >= 0
    // A view from before the seat can come after `openMic`. Close the microphone only when the person leaves a seat.
    if (!seated && this.seated) this.closeMic()
    this.seated = seated
    for (const track of this.mic?.getTracks() ?? []) track.enabled = !!me && !me.muted && !me.silenced
    const wanted = new Set(view.guests.filter((guest) => guest.session !== view.me && (seated || guest.mic >= 0)).map((guest) => guest.session))
    for (const id of this.peers.keys()) if (!wanted.has(id)) this.drop(id)
    for (const id of wanted) if (!this.peers.has(id) && view.me < id) void this.offer(id)
    for (const [id, peer] of this.peers) peer.audio.muted = !this.mayHear(id)
  }
  close() {
    this.closed = true
    clearInterval(this.timer)
    this.closeMic()
    for (const id of [...this.peers.keys()]) this.drop(id)
    void this.context.close().catch(() => {})
  }

  private mayHear(id: string) {
    const guest = this.view?.guests.find((other) => other.session === id)
    return !!guest && guest.mic >= 0 && !guest.muted && !guest.silenced
  }
  private closeMic() {
    this.mic?.getTracks().forEach((track) => track.stop())
    this.mic = null
    this.micLevel = null
    this.sendTrack()
  }
  private sendTrack() {
    for (const { pc } of this.peers.values()) this.attach(pc)
  }
  private attach(pc: RTCPeerConnection) {
    void pc.getTransceivers()[0]?.sender.replaceTrack(this.mic?.getAudioTracks()[0] ?? null).catch(() => {})
  }
  private meter(stream: MediaStream) {
    const level = this.context.createAnalyser()
    // About 170 ms of sound, so that no short word falls between 2 measurements.
    level.fftSize = 8192
    this.context.createMediaStreamSource(stream).connect(level)
    return level
  }

  private peer(id: string) {
    const found = this.peers.get(id)
    if (found) return found
    const pc = new RTCPeerConnection(this.ice)
    const audio = new Audio()
    audio.autoplay = true
    audio.muted = !this.mayHear(id)
    const peer: Peer = { pc, audio, waiting: [], level: null }
    this.peers.set(id, peer)
    pc.onicecandidate = ({ candidate }) => candidate && this.send(id, { candidate: candidate.toJSON() })
    pc.ontrack = ({ track }) => {
      const stream = new MediaStream([track])
      audio.srcObject = stream
      audio.play().catch((error: Error) => error.name === 'NotAllowedError' && this.onBlocked())
      peer.level = this.meter(stream)
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' && this.view && this.view.me < id) {
        pc.restartIce()
        void this.offer(id)
      }
    }
    return peer
  }
  private drop(id: string) {
    const peer = this.peers.get(id)
    peer?.pc.close()
    if (peer) peer.audio.srcObject = null
    this.peers.delete(id)
  }
  private send(id: string, signal: Signal) {
    if (!this.closed) this.room.send('signal', { to: id, data: JSON.stringify(signal) })
  }
  private async offer(id: string) {
    const { pc } = this.peer(id)
    if (pc.getTransceivers().length === 0) pc.addTransceiver('audio', { direction: 'sendrecv' })
    this.attach(pc)
    await pc.setLocalDescription()
    this.send(id, { description: pc.localDescription! })
  }
  private async receive(id: string, { description, candidate }: Signal) {
    if (this.closed) return
    const peer = this.peer(id)
    const { pc } = peer
    if (candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(candidate)
      else peer.waiting.push(candidate)
      return
    }
    if (!description) return
    await pc.setRemoteDescription(description)
    for (const next of peer.waiting.splice(0)) await pc.addIceCandidate(next)
    if (description.type !== 'offer') return
    const [transceiver] = pc.getTransceivers()
    if (transceiver) transceiver.direction = 'sendrecv'
    this.attach(pc)
    await pc.setLocalDescription()
    this.send(id, { description: pc.localDescription! })
  }

  private measure() {
    if (!this.view) return
    const loud = (level: AnalyserNode | null) => {
      if (!level) return false
      const data = new Uint8Array(level.fftSize)
      level.getByteTimeDomainData(data)
      return data.some((value) => Math.abs(value - 128) > 8)
    }
    const speaking = new Set([...this.peers].filter(([id, peer]) => this.mayHear(id) && loud(peer.level)).map(([id]) => id))
    if (loud(this.micLevel)) speaking.add(this.view.me)
    this.onSpeaking(speaking)
  }
}
