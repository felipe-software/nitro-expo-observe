export function BrokenView(): never {
  throw new Error('Thrown while rendering')
}
