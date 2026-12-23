const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" })
export const formatDate = (iso: string) => dateFormat.format(new Date(iso))
export const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`
