import { describe, expect, it } from 'vitest';
import { detectPlatform, installGuide } from './platform';

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ipadDesktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
  winFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0',
};

describe('get the app', () => {
  it('knows the device and browser', () => {
    expect(detectPlatform(UA.iphoneSafari, 5)).toEqual({ device: 'iphone', browser: 'safari' });
    expect(detectPlatform(UA.ipadDesktop, 5)).toEqual({ device: 'ipad', browser: 'safari' });
    expect(detectPlatform(UA.ipadDesktop, 0)).toEqual({ device: 'mac', browser: 'safari' });
    expect(detectPlatform(UA.androidChrome, 5)).toEqual({ device: 'android', browser: 'chrome' });
    expect(detectPlatform(UA.macChrome, 0)).toEqual({ device: 'mac', browser: 'chrome' });
    expect(detectPlatform(UA.winEdge, 0)).toEqual({ device: 'windows', browser: 'edge' });
  });

  it('gives the steps for each', () => {
    const iphone = installGuide(detectPlatform(UA.iphoneSafari, 5));
    expect(iphone.title).toBe('Wholelicity on your iPhone');
    expect(iphone.steps.join(' ')).toMatch(/Share.*Add to Home Screen/);
    expect(installGuide(detectPlatform(UA.androidChrome, 5)).steps.join(' ')).toMatch(/Install app, or Add to Home screen/);
    expect(installGuide(detectPlatform(UA.macChrome, 0)).steps[0]).toMatch(/install icon/);
    expect(installGuide(detectPlatform(UA.ipadDesktop, 0)).steps[0]).toMatch(/Add to Dock/);
    const win = installGuide(detectPlatform(UA.winEdge, 0));
    expect(win.title).toBe('Wholelicity on your computer');
    expect(win.steps[0]).toMatch(/In Edge, click the install icon/);
    const ff = installGuide(detectPlatform(UA.winFirefox, 0));
    expect(ff.steps).toEqual([]);
    expect(ff.instead).toMatch(/Chrome or Edge/);
  });
});
