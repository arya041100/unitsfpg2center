/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7b16fee0'], (function (workbox) { 'use strict';

  self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "efa23290618e509a5aee73389f66e3c9"
  }, {
    "url": "pwa-512x512.png",
    "revision": "691243f820f0270abc904c1891057392"
  }, {
    "url": "pwa-192x192.png",
    "revision": "79518289e38dd14c8c41d396e7097076"
  }, {
    "url": "logo-ggf.jpg",
    "revision": "0f99b95607f873d9b1b07cd9ec3f1345"
  }, {
    "url": "index.html",
    "revision": "faaa903b5266680ebeebebd2af54eddc"
  }, {
    "url": "icon.svg",
    "revision": "08f1d1a0c4f62780a7d0dae4ff90ed65"
  }, {
    "url": "bg-sprayer.png",
    "revision": "b852e762610144f2728ebbf1bc3d4cf8"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "2ec74ad949dc141eb6cc1d37d8f284f2"
  }, {
    "url": "workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "app.js",
    "revision": null
  }, {
    "url": "style.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "2ec74ad949dc141eb6cc1d37d8f284f2"
  }, {
    "url": "icon.svg",
    "revision": "08f1d1a0c4f62780a7d0dae4ff90ed65"
  }, {
    "url": "logo-ggf.jpg",
    "revision": "0f99b95607f873d9b1b07cd9ec3f1345"
  }, {
    "url": "pwa-192x192.png",
    "revision": "79518289e38dd14c8c41d396e7097076"
  }, {
    "url": "pwa-512x512.png",
    "revision": "691243f820f0270abc904c1891057392"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "efa23290618e509a5aee73389f66e3c9"
  }, {
    "url": "manifest.webmanifest",
    "revision": "6ea1bda11f6de218701d972cd2ac245e"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
