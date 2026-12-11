const formatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** Today's date as shown on the list screen: "11 December 2026". */
export function formatToday(date: Date): string {
  return formatter.format(date);
}
