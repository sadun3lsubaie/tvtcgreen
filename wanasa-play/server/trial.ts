/** Starts the free trial on Render when there is no render.yaml. Only OWNER_PASSWORD must come from the host. */
const { RENDER_EXTERNAL_HOSTNAME: name } = process.env
const defaults = {
  HOST: '0.0.0.0', STAFF_PATH: '/staff', OWNER_NAME: 'boss', ADDRESS_HEADER: 'cf-connecting-ip',
  ICE_SERVERS: '[{"urls":"stun:stun.l.google.com:19302"}]', ...(name && { ALLOWED_ORIGINS: `https://${name}` }),
}
for (const [key, value] of Object.entries(defaults)) process.env[key] ??= value
await import('./index.ts')
export {}
