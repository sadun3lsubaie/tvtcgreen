import { createServer } from './app.ts'

const port = Number(process.env.PORT ?? 2567)
const host = process.env.HOST ?? '127.0.0.1'

await createServer().listen(port, host)
console.log(`Game server: http://${host}:${port}`)
