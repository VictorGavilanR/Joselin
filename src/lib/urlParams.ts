/**
 * Query string (`?…`, or empty) with the values that are set, so a list
 * without search or filters has a clean address.
 */
export function toQueryString(values: Record<string, string>) {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(values)) {
    if (value) params.set(name, value)
  }
  // Commas need no escaping in a query string, and read better.
  const search = params.toString().replaceAll('%2C', ',')
  return search ? `?${search}` : ''
}
