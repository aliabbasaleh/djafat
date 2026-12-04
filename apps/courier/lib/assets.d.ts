/**
 * `import logo from '…/djafat/logo.png'` (FEAT-025): Metro turns an image
 * import into an asset reference that `<Image source>` accepts.
 */
declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';

  const source: ImageSourcePropType;
  export default source;
}
