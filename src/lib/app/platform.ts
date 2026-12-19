// ============ Which device and browser, for "Get the app" ============
//
// Settings shows the steps that fit what they're holding: an iPhone or iPad adds Wholelicity to the
// Home Screen from Safari's Share menu, Android from Chrome's menu, a Mac or Windows computer from the
// install icon in the address bar (or Safari's File menu on a Mac).

export type Device = 'iphone' | 'ipad' | 'android' | 'mac' | 'windows' | 'other';
export type InstallBrowser = 'safari' | 'chrome' | 'edge' | 'firefox' | 'samsung' | 'other';

export interface Platform {
  device: Device;
  browser: InstallBrowser;
}

export function detectPlatform(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, touchPoints = typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints ?? 0): Platform {
  const device: Device = /iphone|ipod/i.test(ua)
    ? 'iphone'
    : /ipad/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1) // iPadOS asks for the desktop site
      ? 'ipad'
      : /android/i.test(ua)
        ? 'android'
        : /macintosh|mac os x/i.test(ua)
          ? 'mac'
          : /windows/i.test(ua)
            ? 'windows'
            : 'other';
  const browser: InstallBrowser = /samsungbrowser/i.test(ua)
    ? 'samsung'
    : /edg(e|a|ios)?\//i.test(ua)
      ? 'edge'
      : /firefox|fxios/i.test(ua)
        ? 'firefox'
        : /chrome|chromium|crios/i.test(ua)
          ? 'chrome'
          : /safari/i.test(ua)
            ? 'safari'
            : 'other';
  return { device, browser };
}

export interface InstallGuide {
  /** "Wholelicity on your iPhone" */
  title: string;
  /** What having the app is like on this device */
  blurb: string;
  /** The steps, each a short sentence; empty when this browser can't install it */
  steps: string[];
  /** When this browser can't install it: what to do instead */
  instead?: string;
}

const PLACE: Record<Device, string> = {
  iphone: 'your iPhone',
  ipad: 'your iPad',
  android: 'your phone',
  mac: 'your Mac',
  windows: 'your computer',
  other: 'your device',
};

export function installGuide({ device, browser }: Platform): InstallGuide {
  const title = `Wholelicity on ${PLACE[device]}`;
  if (device === 'iphone' || device === 'ipad') {
    const blurb = 'Open it from your Home Screen, full screen, like any other app.';
    // iOS 16.4 and later can add to the Home Screen from other browsers' Share menus too
    return browser === 'firefox'
      ? { title, blurb, steps: [], instead: `Open Wholelicity in Safari to add it to the Home Screen on ${PLACE[device]}.` }
      : { title, blurb, steps: [`Tap the Share button${browser === 'safari' ? ' at the bottom (or top) of Safari' : ''}.`, 'Choose Add to Home Screen.', 'Tap Add.'] };
  }
  if (device === 'android') {
    const blurb = 'Open it from your Home screen, full screen, like any other app.';
    if (browser === 'samsung') return { title, blurb, steps: ['Tap the menu (☰) at the bottom.', 'Choose Add page to, then Home screen.'] };
    if (browser === 'firefox') return { title, blurb, steps: ['Tap the menu (⋮).', 'Choose Install, or Add to Home screen.'] };
    return { title, blurb, steps: ['Tap the menu (⋮) at the top right.', 'Choose Install app, or Add to Home screen.', 'Tap Install.'] };
  }
  if (device === 'mac' || device === 'windows') {
    const blurb = device === 'mac' ? 'Open it from your Dock in its own window, like any other app.' : 'Open it from your Start menu or taskbar in its own window, like any other app.';
    if (browser === 'chrome' || browser === 'edge') {
      const name = browser === 'edge' ? 'Edge' : 'Chrome';
      const menu = browser === 'edge' ? 'the ⋯ menu, then Apps, then Install this site as an app' : 'the ⋮ menu, then Cast, save, and share, then Install page as app';
      return { title, blurb, steps: [`In ${name}, click the install icon at the right of the address bar.`, `Or open ${menu}.`] };
    }
    if (device === 'mac' && browser === 'safari') return { title, blurb, steps: ['In Safari, choose File, then Add to Dock (macOS Sonoma or later).'] };
    return { title, blurb, steps: [], instead: device === 'mac' ? 'This browser can’t install apps. Open Wholelicity in Safari, Chrome or Edge to add it to your Dock.' : 'This browser can’t install apps. Open Wholelicity in Chrome or Edge to install it.' };
  }
  if (browser === 'chrome' || browser === 'edge') return { title, blurb: 'Open it in its own window, like any other app.', steps: ['Look for the install icon in the address bar, or Install in the browser’s menu.'] };
  return { title, blurb: 'Open it in its own window, like any other app.', steps: [], instead: 'This browser can’t install apps. Try Chrome or Edge.' };
}

/** Once installed: where it lives now */
export function installedNote(device: Device): string {
  return device === 'iphone' || device === 'ipad' || device === 'android'
    ? 'It opens full screen from its icon on your Home Screen.'
    : device === 'windows'
      ? 'It opens in its own window from your Start menu or taskbar.'
      : 'It opens in its own window, with its icon in your Dock.';
}
