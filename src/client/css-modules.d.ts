/** CSS Modules default export: the scoped class map (inlined at bundle time). */
declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

/** Plain CSS resources are inlined by the client bundle as raw strings. */
declare module '*.css' {
  const css: string
  export default css
}
