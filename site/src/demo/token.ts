export function token(name: string, element: Element = document.documentElement) {
  const value = getComputedStyle(element).getPropertyValue(name).trim()
  if (!value) throw new Error(`CSS token ${name} is not defined, load styles/tokens.css first`)
  return value
}
