const NCS_CACHE_VERSION = "ncs-pos-pwa-v5-offline-vault";

const NCS_STATIC_CACHE = \`${NCS_CACHE_VERSION}-static\`;

const NCS_PAGE_CACHE = \`${NCS_CACHE_VERSION}-pages\`;



const PRECACHE_URLS = [

  "/",

  "/admin/login",

  "/manifest.webmanifest",

];



const NEVER_CACHE_PATHS = [

  "/api/",

  "/auth/",

  "/downloads/",

  "/app/latest.json",

  "/app/new-city-style.apk",

];



function shouldNeverCache(url) {

  return NEVER_CACHE_PATHS.some((path) =>

    url.pathname.startsWith(path),

  );

}



function isStaticAsset(request, url) {

  return (

    request.destination === "style" ||

    request.destination === "script" ||

    request.destination === "font" ||

    request.destination === "image" ||

    request.destination === "video" ||

    url.pathname.startsWith("/\_next/static/") ||

    url.pathname.startsWith("/icons/") ||

    url.pathname.startsWith("/images/") ||

    url.pathname.startsWith("/animations/")

  );

}



function isPosPage(url) {

  return (

    url.pathname === "/admin/pos" ||

    url.pathname.startsWith("/admin/pos/")

  );

}



function isNextRscRequest(request, url) {

  return (

    url.searchParams.has("\_rsc") ||

    request.headers.get("RSC") === "1" ||

    request.headers.has("Next-Router-State-Tree") ||

    request.headers.has("Next-Router-Prefetch") ||

    request.headers.has("Next-Url")

  );

}



function isHtmlResponse(response) {

  const contentType =

    response.headers.get("content-type") || "";



  return contentType

    .toLowerCase()

    .includes("text/html");

}



function getNavigationCacheKey(url) {

  return url.pathname;

}



async function fetchHtmlNavigation(request) {

  const response = await fetch(request, {

    cache: "no-store",

    credentials: "include",

  });



  if (!response.ok) {

    return response;

  }



  if (!isHtmlResponse(response)) {

    throw new Error(

      "Navigation response was not HTML.",

    );

  }



  return response;

}



async function cacheHtmlPage(

  cache,

  key,

  response,

  expectedPath,

) {

  if (!response.ok || !isHtmlResponse(response)) {

    return false;

  }



  if (expectedPath) {

    const finalUrl = new URL(

      response.url,

      self.location.origin,

    );



    if (

      response.redirected ||

      finalUrl.pathname !== expectedPath

    ) {

      return false;

    }

  }



  await cache.put(key, response.clone());

  return true;

}





async function cacheDocumentAssets(response) {

  if (!response?.ok || !isHtmlResponse(response)) {

    return;

  }



  try {

    const html = await response.clone().text();

    const urls = new Set();



    const pattern =

      /(?:src|href)=["']\([^"']+)["']/gi;



    let match;



    while ((match = pattern.exec(html)) !== null) {

      const raw = match[1];



      if (!raw || raw\.startsWith("data:")) {

        continue;

      }



      const assetUrl = new URL(raw, self.location.origin);



      if (assetUrl.origin !== self.location.origin) {

        continue;

      }



      if (

        assetUrl.pathname.startsWith("/\_next/static/") ||

        assetUrl.pathname.startsWith("/icons/") ||

        assetUrl.pathname.startsWith("/images/") ||

        assetUrl.pathname.startsWith("/animations/")

      ) {

        urls.add(assetUrl.href);

      }

    }



    if (urls.size === 0) {

      return;

    }



    const cache = await caches.open(NCS_STATIC_CACHE);



    await Promise.all(

      Array.from(urls).map(async (assetUrl) => {

        try {

          const request = new Request(assetUrl, {

            method: "GET",

            credentials: "same-origin",

            cache: "reload",

          });



          const response = await fetch(request);



          if (response.ok) {

            await cache.put(request, response.clone());

          }

        } catch {

          // One asset failure must not break the offline vault.

        }

      }),

    );

  } catch {

    // HTML parsing/cache warm-up is best effort.

  }

}



async function fetchAndCachePage(

  cache,

  path,

  expectedPath = path,

) {

  const request = new Request(path, {

    method: "GET",

    credentials: "include",

    cache: "no-store",

    headers: {

      Accept: "text/html",

    },

  });



  const response =

    await fetchHtmlNavigation(request);



  return cacheHtmlPage(

    cache,

    path,

    response,

    expectedPath,

  );

}



self.addEventListener("install", (event) => {

  event.waitUntil(

    caches

      .open(NCS_PAGE_CACHE)

      .then(async (cache) => {

        for (const url of PRECACHE_URLS) {

          try {

            const request = new Request(url, {

              method: "GET",

              credentials: "include",

              cache: "no-store",

              headers: {

                Accept: "text/html",

              },

            });



            const response =

              await fetchHtmlNavigation(request);



            await cacheHtmlPage(

              cache,

              getNavigationCacheKey(

                new URL(url, self.location.origin),

              ),

              response,

              new URL(url, self.location.origin).pathname,

            );

          } catch {

            // One URL failed అయినా service worker install ఆగకూడదు.

          }

        }

      })

      .then(() => self.skipWaiting()),

  );

});



self.addEventListener("activate", (event) => {

  event.waitUntil(

    caches

      .keys()

      .then((keys) =>

        Promise.all(

          keys

            .filter(

              (key) =>

                key.startsWith("ncs-pos-pwa-") &&

                key !== NCS_STATIC_CACHE &&

                key !== NCS_PAGE_CACHE,

            )

            .map((key) => caches.delete(key)),

        ),

      )

      .then(() => self.clients.claim()),

  );

});



self.addEventListener("fetch", (event) => {

  const request = event.request;



  if (request.method !== "GET") {

    return;

  }



  const url = new URL(request.url);



  if (url.origin !== self.location.origin) {

    return;

  }



  if (
    shouldNeverCache(url) ||
    url.pathname.toLowerCase().endsWith(".apk")
  ) {
    return;
  }



  /\*

   \* Next.js App Router RSC / Flight requests must never be stored

   \* in the HTML page cache. Returning an RSC payload as a document

   \* causes raw "$react.fragment" text to appear in the browser.

   \*/

  if (isNextRscRequest(request, url)) {

    event.respondWith(

      fetch(request, {

        cache: "no-store",

        credentials: "include",

      }).catch(

        () =>

          new Response("", {

            status: 503,

            statusText: "Offline",

            headers: {

              "Cache-Control": "no-store",

            },

          }),

      ),

    );



    return;

  }



  if (isStaticAsset(request, url)) {

    event.respondWith(

      caches.open(NCS_STATIC_CACHE).then(async (cache) => {

        const cachedResponse =

          await cache.match(request);



        if (cachedResponse) {

          return cachedResponse;

        }



        try {

          const networkResponse =

            await fetch(request);



          if (networkResponse.ok) {

            await cache.put(

              request,

              networkResponse.clone(),

            );

          }



          return networkResponse;

        } catch {

          return new Response("", {

            status: 503,

            statusText: "Offline",

          });

        }

      }),

    );



    return;

  }



  if (

    request.mode === "navigate" ||

    isPosPage(url)

  ) {

    event.respondWith(

      (async () => {

        const cache = await caches.open(

          NCS_PAGE_CACHE,

        );



        const navigationKey =

          getNavigationCacheKey(url);



        try {

          const networkResponse =

            await fetchHtmlNavigation(request);



          await cacheHtmlPage(

            cache,

            navigationKey,

            networkResponse,

            url.pathname,

          );



          await cacheDocumentAssets(

            networkResponse,

          );



          if (isPosPage(url)) {

            await cacheHtmlPage(

              cache,

              "/admin/pos",

              networkResponse,

              "/admin/pos",

            );

          }



          return networkResponse;

        } catch {

          const exactCachedResponse =

            await cache.match(navigationKey);



          if (

            exactCachedResponse &&

            isHtmlResponse(exactCachedResponse)

          ) {

            return exactCachedResponse;

          }



          if (url.pathname === "/admin/login") {

            const cachedLoginPage =

              await cache.match("/admin/login");



            if (

              cachedLoginPage &&

              isHtmlResponse(cachedLoginPage)

            ) {

              return cachedLoginPage;

            }

          }



          const cachedPosPage =

            await cache.match("/admin/pos");



          if (

            cachedPosPage &&

            isHtmlResponse(cachedPosPage)

          ) {

            return cachedPosPage;

          }



          const cachedHomePage =

            await cache.match("/");



          if (

            cachedHomePage &&

            isHtmlResponse(cachedHomePage)

          ) {

            return cachedHomePage;

          }



          return new Response(

            \`\<!doctype html>

\<html>

  \<head>

    \<meta charset="utf-8" />

    \<meta

      name="viewport"

      content="width=device-width, initial-scale=1"

    />



    \<title>NEW CITY STYLE Offline\</title>



    \<style>

      \* {

        box-sizing: border-box;

      }



      body {

        margin: 0;

        min-height: 100vh;

        display: grid;

        place-items: center;

        padding: 24px;

        background:

          radial-gradient(

            circle at 20% 15%,

            rgba(212, 175, 55, 0.2),

            transparent 30%

          ),

          linear-gradient(

            135deg,

            #03153f,

            #0a2e73

          );

        color: #ffffff;

        font-family: Arial, sans-serif;

        text-align: center;

      }



      .offlineCard {

        width: min(100%, 520px);

        padding: 32px 24px;

        border: 1px solid #d4af37;

        border-radius: 22px;

        background: rgba(255, 255, 255, 0.08);

        box-shadow:

          0 22px 60px rgba(0, 0, 0, 0.3);

      }



      .offlineLogo {

        width: 82px;

        height: 82px;

        display: grid;

        place-items: center;

        margin: 0 auto 20px;

        border: 2px solid #d4af37;

        border-radius: 22px;

        color: #d4af37;

        font-size: 22px;

        font-weight: 900;

      }



      h1 {

        margin: 0;

        color: #d4af37;

        font-size: 28px;

      }



      h2 {

        margin: 14px 0 0;

        font-size: 21px;

      }



      p {

        margin: 15px 0 0;

        color: rgba(255, 255, 255, 0.82);

        font-size: 14px;

        line-height: 1.7;

      }

    \</style>

  \</head>



  \<body>

    \<div class="offlineCard">

      \<div class="offlineLogo">NCS\</div>



      \<h1>NEW CITY STYLE\</h1>



      \<h2>Offline Mode\</h2>



      \<p>

        Billing / POS pageను internet ఉన్నప్పుడు కనీసం

        ఒక్కసారి open చేయండి. ఆ తర్వాత ఈ deviceలో

        internet లేకపోయినా billing page open అవుతుంది.

      \</p>

    \</div>

  \</body>

\</html>\`,

            {

              status: 503,

              headers: {

                "Content-Type":

                  "text/html; charset=utf-8",

                "Cache-Control": "no-store",

              },

            },

          );

        }

      })(),

    );

  }

});



self.addEventListener("message", (event) => {

  if (event.data?.type === "SKIP_WAITING") {

    self.skipWaiting();

  }



  if (

    event.data?.type === "CACHE_POS_NOW" ||

    event.data?.type === "CACHE_OFFLINE_SHELL_NOW"

  ) {

    event.waitUntil(

      caches

        .open(NCS_PAGE_CACHE)

        .then(async (cache) => {

          let loginReady = false;

          let posReady = false;



          try {

            const loginResponse =

              await fetchHtmlNavigation(

                new Request("/admin/login", {

                  method: "GET",

                  credentials: "include",

                  cache: "no-store",

                  headers: {

                    Accept: "text/html",

                  },

                }),

              );



            loginReady =

              await cacheHtmlPage(

                cache,

                "/admin/login",

                loginResponse,

                "/admin/login",

              );



            await cacheDocumentAssets(

              loginResponse,

            );

          } catch {

            loginReady =

              Boolean(

                await cache.match(

                  "/admin/login",

                ),

              );

          }



          try {

            const posResponse =

              await fetchHtmlNavigation(

                new Request("/admin/pos", {

                  method: "GET",

                  credentials: "include",

                  cache: "no-store",

                  headers: {

                    Accept: "text/html",

                  },

                }),

              );



            posReady =

              await cacheHtmlPage(

                cache,

                "/admin/pos",

                posResponse,

                "/admin/pos",

              );



            await cacheDocumentAssets(

              posResponse,

            );

          } catch {

            posReady =

              Boolean(

                await cache.match(

                  "/admin/pos",

                ),

              );

          }



          try {

            event.source?.postMessage({

              type: "OFFLINE_SHELL_STATUS",

              loginReady,

              posReady,

            });

          } catch {

            // Client may already have navigated away.

          }

        }),

    );

  }



  if (event.data?.type === "CLEAR_PAGE_CACHE") {

    event.waitUntil(

      caches.delete(NCS_PAGE_CACHE),

    );

  }

});


// NCS OWNER BILL ALERTS — additive only; keep the existing POS offline cache handlers intact.
self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let payload = {};
    try {
      payload = event.data ? event.data.json() : {};
    } catch (error) {
      console.error("NCS_OWNER_PUSH_INVALID_PAYLOAD", error);
    }

    if (payload.kind !== "ncs_owner_bill") return;

    const items = Array.isArray(payload.items) ? payload.items : [];
    const itemLines = items.slice(0, 4).map((item) => {
      const name = String(item?.name || "Item").slice(0, 36);
      const quantity = Number(item?.quantity || 0);
      return quantity > 0 ? `${name} × ${quantity}` : name;
    });

    const amount = (value) =>
      `₹${Math.round(Number(value || 0)).toLocaleString("en-IN")}`;

    const profit = payload.profit && typeof payload.profit === "object"
      ? payload.profit
      : null;
    const profitLine = profit
      ? `${Number(profit.amount || 0) < 0 ? "LOSS" : "PROFIT"} ${amount(Math.abs(Number(profit.amount || 0)))}`
      : "Profit not available";

    const details = [
      payload.customerName || "Walk-in Customer",
      `Bill ${amount(payload.totalAmount)}`,
      `Paid ${amount(payload.paidAmount)} • Due ${amount(payload.dueAmount)}`,
      payload.paymentMethod ? `Payment: ${String(payload.paymentMethod).toUpperCase()}` : "",
      profitLine,
      ...itemLines,
    ].filter(Boolean);

    const title = String(payload.title || "NEW CITY STYLE • BILL ALERT");
    const body = details.join(" | ").slice(0, 500);
    const options = {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: `ncs-owner-bill-${String(payload.invoiceNumber || Date.now())}`,
      data: { url: String(payload.url || "/admin/dashboard") },
    };

    try {
      await self.registration.showNotification(title, options);
      console.info("NCS_OWNER_PUSH_DISPLAYED", {
        title,
        invoiceNumber: String(payload.invoiceNumber || ""),
      });
    } catch (error) {
      console.error("NCS_OWNER_PUSH_DISPLAY_FAILED", error);
      try {
        await self.registration.showNotification("NEW CITY STYLE • BILL ALERT", {
          body: "A new bill alert was received. Open the dashboard for details.",
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: `ncs-owner-bill-fallback-${Date.now()}`,
          data: { url: "/admin/dashboard" },
        });
      } catch (fallbackError) {
        console.error("NCS_OWNER_PUSH_FALLBACK_FAILED", fallbackError);
      }
    }
  })());
});

self.addEventListener("notificationclick", (event) => {
  if (!String(event.notification?.tag || "").startsWith("ncs-owner-bill-")) return;
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin/dashboard", self.location.origin).href;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      await client.focus();
      if ("navigate" in client) await client.navigate(target);
      return;
    }
    await self.clients.openWindow(target);
  })());
});
