export const mobileAssetPath = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const mobileAssets = {
  iphoneBezel: mobileAssetPath("assets/iphone/Bezel.png"),
  iphoneKeyboard: mobileAssetPath("assets/iphone/Keyboard.png"),
  androidKeyboard: mobileAssetPath("assets/android/Keyboard.png"),
  pixel10Bezel: mobileAssetPath("assets/android/Pixel10.png"),
} as const;
