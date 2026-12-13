const DEFAULT_PAGE_SIZE = 1000

type RangeQuery<T> = {
  range(
    from: number,
    to: number
  ): PromiseLike<{
    data: T[] | null
    error: { message: string } | null
  }>
}

export async function fetchAllPages<T>(
  query: RangeQuery<T>,
  pageSize = DEFAULT_PAGE_SIZE
) {
  const rows: T[] = []

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await query.range(from, from + pageSize - 1)

    if (error) {
      return { data: rows, error }
    }

    const page = data ?? []
    rows.push(...page)

    if (page.length < pageSize) {
      return { data: rows, error: null }
    }
  }
}
