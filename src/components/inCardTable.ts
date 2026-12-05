// Styles of the list tables that sit inside a bordered card (`bg-card`), which
// draws the frame: `ProductTable` and `CustomerTable`. Each row is a block
// separated by a border in a narrow container and a table row in a wide one
// (`@4xl`, 56rem). Rows enter one after the other (`stagger`); keyed by
// record, so a row that stays while filtering does not enter again. Each table
// adds its own grid columns for the narrow layout.
export const ROW =
  'stagger grid animate-in items-start gap-x-4 gap-y-3 border-b px-4 pt-4 pb-2 duration-300 ease-out fill-mode-both fade-in-0 last:border-b-0 hover:bg-transparent @4xl:table-row @4xl:hover:bg-muted/50 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
// Horizontal padding shared by headers and cells.
const PAD_X = '@4xl:px-3 @min-[58rem]:px-4 @4xl:first:pl-5'
export const CELL = `block min-w-0 p-0 @4xl:table-cell @4xl:py-3.5 @4xl:align-middle ${PAD_X}`
export const HEAD = `h-11 ${PAD_X} text-xs font-semibold tracking-wide text-inherit uppercase`
export const HEADER_ROW_GROUP =
  'hidden border-b bg-muted/50 text-muted-foreground @4xl:table-header-group'
/** Last header, over the actions. */
export const ACTIONS_HEAD = `${HEAD} w-px text-right @4xl:pr-5 @min-[58rem]:pr-5`
/** Last cell: a row of actions under a line on narrow rows. */
export const ACTIONS_CELL = `${CELL} border-t pt-2 @4xl:w-px @4xl:border-t-0 @4xl:py-2 @4xl:pr-3 @min-[58rem]:pr-3`
/** Holds the actions inside `ACTIONS_CELL`. */
export const ACTIONS = '-mx-2 flex items-center gap-1 @4xl:mx-0 @4xl:justify-end'
// Shown only in narrow rows, where there are no column headers.
export const CARD_ONLY = '@4xl:hidden'
// Shown only in the table.
export const TABLE_ONLY = 'hidden @4xl:table-cell'
/** An `EmptyList` inside the list's card, which already draws the frame. */
export const IN_CARD = 'rounded-none border-0 bg-transparent'
