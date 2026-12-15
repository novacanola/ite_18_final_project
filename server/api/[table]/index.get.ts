// GET /api/<table>
export default defineEventHandler(async (event) => {
  const name = tableName(event)
  const rows = await readTable(name)
  // Never send password hashes to the browser
  return name === 'users' ? rows.map(({ password_hash, ...safe }: any) => safe) : rows
})
