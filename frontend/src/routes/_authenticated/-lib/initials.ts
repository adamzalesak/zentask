function firstLetter(name: string): string {
  return (Array.from(name.trim())[0] ?? '').toLocaleUpperCase();
}

/** Avatar initials: "Anette", "Black" → "AB". */
export function initials(firstName: string, lastName: string): string {
  return firstLetter(firstName) + firstLetter(lastName);
}
