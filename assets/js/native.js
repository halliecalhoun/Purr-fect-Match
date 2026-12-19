(function () {
  "use strict";

  // No-ops on GitHub Pages. Inside the iOS app, Capacitor injects window.Capacitor
  // before this file runs. Plugin calls go through that bridge.
  var cap = window.Capacitor;
  var isNative = !!(
    cap &&
    typeof cap.isNativePlatform === "function" &&
    cap.isNativePlatform() &&
    typeof cap.nativePromise === "function"
  );

  function publish(status) {
    var connected = !status || status.connected !== false;
    window.dispatchEvent(new CustomEvent("purrfect-network", {
      detail: { connected: connected }
    }));
  }

  function call(plugin, method, options) {
    return cap.nativePromise(plugin, method, options || {});
  }

  var api = {
    isNative: isNative,
    getCurrentPosition: null,
    share: function (pet) {
      var page = "https://halliecalhoun.github.io/Purr-fect-Match/#/pet/" + encodeURIComponent(pet.id);
      var text = pet.name + (pet.species ? ", " + pet.species : "");
      if (pet.rescue && pet.rescue.name) text += " · " + pet.rescue.name;
      var url = pet.listingUrl || page;
      if (navigator.share) {
        return navigator.share({ title: pet.name, text: text, url: url });
      }
      return Promise.reject(new Error("Share is not available."));
    },
    openUrl: function (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      return Promise.resolve();
    }
  };

  window.addEventListener("online", function () { publish({ connected: true }); });
  window.addEventListener("offline", function () { publish({ connected: false }); });

  if (!isNative) {
    window.PurrfectNative = api;
    return;
  }

  api.getCurrentPosition = function (options) {
    return call("Geolocation", "getCurrentPosition", options);
  };

  api.share = function (pet) {
    var page = "https://halliecalhoun.github.io/Purr-fect-Match/#/pet/" + encodeURIComponent(pet.id);
    var text = pet.name + (pet.species ? ", " + pet.species : "");
    if (pet.rescue && pet.rescue.name) text += " at " + pet.rescue.name;
    return call("Share", "share", {
      title: pet.name,
      text: text,
      url: pet.listingUrl || page,
      dialogTitle: "Share this pet"
    });
  };

  api.openUrl = function (url) {
    return call("Browser", "open", {
      url: url,
      presentationStyle: "fullscreen",
      toolbarColor: "#0f6e6a"
    }).catch(function () {
      window.open(url, "_blank", "noopener,noreferrer");
    });
  };

  call("StatusBar", "setOverlaysWebView", { overlay: true }).catch(function () {});
  call("StatusBar", "setStyle", { style: "DARK" }).catch(function () {});
  call("StatusBar", "setBackgroundColor", { color: "#0f6e6a" }).catch(function () {});

  window.setTimeout(function () {
    call("SplashScreen", "hide", {}).catch(function () {});
  }, 400);

  if (typeof cap.addListener === "function") {
    cap.addListener("Network", "networkStatusChange", publish);
  }
  call("Network", "getStatus").then(publish).catch(function () {});

  document.addEventListener("click", function (event) {
    var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!link) return;
    var raw = link.getAttribute("href");
    if (!raw || raw.charAt(0) === "#") return;
    var url;
    try {
      url = new URL(link.href, window.location.href);
    } catch (error) {
      return;
    }
    if (url.origin === window.location.origin) return;
    if (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "mailto:" && url.protocol !== "tel:") return;
    if (url.protocol === "mailto:" || url.protocol === "tel:") return;
    event.preventDefault();
    api.openUrl(url.href);
  }, true);

  window.PurrfectNative = api;
})();
