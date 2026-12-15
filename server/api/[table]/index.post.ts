// POST /api/<table>  – add a new row
export default defineEventHandler(async (event) => {
  const table = tableName(event)
  const create = writers[table]?.create
  if (!create) throw createError({ statusCode: 405, message: `Adding to ${table} is not supported.` })

  const by = await actorId(event)
  const { row, log } = await create((await readBody(event)) ?? {}, by)
  await addLog(by, log.entity_type, log.entity_id, log.action, log.details)
  setResponseStatus(event, 201)
  return row
})
