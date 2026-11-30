/** Lowercase and without accents, so "Máscara" is found with "mascara". */
function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function matchesSearch(name: string, query: string) {
  return normalize(name).includes(normalize(query.trim()))
}
