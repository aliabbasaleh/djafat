/**
 * `import logo from '…/djafat/logo.png'` (FEAT-025): Metro turns an image
 * import into an asset reference that `<Image source>` accepts.
 */
declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';

  const source: ImageSourcePropType;
  export default source;
}

/** FEAT-029 (SPEC-029-01 R3): `djafat/connexion.jpg`, the sign-in photo. */
declare module '*.jpg' {
  import type { ImageSourcePropType } from 'react-native';

  const source: ImageSourcePropType;
  export default source;
}

/**
 * FEAT-033 (SPEC-033-03, FEAT-033-Q18): `assets/chime.wav`, the offer's chime — Metro turns a
 * sound import into the asset number `expo-audio` plays.
 */
declare module '*.wav' {
  const source: number;
  export default source;
}
