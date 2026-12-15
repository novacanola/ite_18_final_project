// PATCH /api/<table>/<id>  – change an existing row
export default defineEventHandler(async (event) => {
  const table = tableName(event)
  const update = writers[table]?.update
  if (!update) throw createError({ statusCode: 405, message: `Editing ${table} is not supported.` })

  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400, message: 'The id must be a number.' })

  const by = await actorId(event)
  const { row, log } = await update(id, (await readBody(event)) ?? {}, by)
  await addLog(by, log.entity_type, log.entity_id, log.action, log.details)
  return row
})
