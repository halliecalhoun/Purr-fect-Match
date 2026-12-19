(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Purrfect = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  var API = "https://petnecto.com/api/v1";
  var RESCUEGROUPS_API = "https://api.rescuegroups.org/v5/public";
  // RescueGroups public read-only key. It is meant to be sent from the browser.
  var RESCUEGROUPS_KEY = "mpdZzrpt";
  var RESCUEGROUPS_SPECIES = {
    Dog: "Dog",
    Cat: "Cat",
    Rabbit: "Rabbit",
    Bird: "Bird",
    Horse: "Horse"
  };

  var REGIONS = [
    { id: "es", label: "Zaragoza, Spain" },
    { id: "kc", label: "King County, Washington" },
    { id: "mc", label: "Montgomery County, Maryland" },
    { id: "tw", label: "Taiwan" },
    { id: "zip", label: "A US ZIP code" }
  ];

  function buildSearchParams(input) {
    var params = new URLSearchParams();
    var region = input.region || "es";
    var near = false;

    params.set("lang", "en");
    params.set("found", "exclude");
    params.set("limit", String(input.limit || 24));
    params.set("page", String(input.page || 1));

    if (region === "es") {
      params.set("country", "ES");
    } else if (region === "tw") {
      params.set("country", "TW");
    } else if (region === "kc") {
      params.set("near", "98101");
      params.set("miles", "50");
      near = true;
    } else if (region === "mc") {
      params.set("near", "20850");
      params.set("miles", "40");
      near = true;
    } else if (region === "zip") {
      var zip = String(input.zip || "").trim();
      if (!/^\d{5}$/.test(zip)) {
        var error = new Error("Enter a 5-digit US ZIP code.");
        error.code = "ZIP";
        throw error;
      }
      params.set("near", zip);
      params.set("miles", "50");
      near = true;
    }

    params.set("sort", near ? "distance" : "photo");
    if (input.species) params.set("species", input.species);
    if (input.sex) params.set("sex", input.sex);
    if (input.age) params.set("age", input.age);
    if (input.size) params.set("size", input.size);

    var breed = String(input.breed || "").trim();
    if (breed) params.set("q", breed.slice(0, 80));
    return params;
  }

  function photoOf(pet) {
    var photos = pet && pet.photos;
    if (!photos || !photos.length) return "";
    var first = photos[0] || {};
    return first.small || first.large || first.original || "";
  }

  function normalize(pet, extra) {
    var rescue = pet.rescue || {};
    var place = rescue.place || pet.place || {};
    var breeds = pet.breeds || (pet.display && pet.display.breeds) || [];
    var id = pet.id;
    return {
      id: id,
      name: pet.name || "Unnamed pet",
      species: pet.species || "",
      breeds: breeds.filter(Boolean),
      sex: pet.sex || "",
      ageGroup: pet.age_group || "",
      ageText: pet.age_text || "",
      size: pet.size || "",
      color: pet.color || "",
      coat: pet.coat || "",
      summary: pet.summary || "",
      fee: pet.fee || "",
      photo: photoOf(pet),
      listingUrl: pet.listing_url || "",
      petnectoUrl: (extra && extra.petnectoUrl) || (id ? "https://petnecto.com/pets/" + id : ""),
      listed: pet.listed || "",
      rescue: {
        name: rescue.name || "",
        phone: rescue.phone || "",
        email: rescue.email || "",
        website: rescue.website || rescue.adoption_url || "",
        street: place.street || "",
        city: place.city || "",
        region: place.region || "",
        postalCode: place.postal_code || "",
        country: place.country || "",
        lat: typeof place.lat === "number" ? place.lat : null,
        lon: typeof place.lon === "number" ? place.lon : null
      }
    };
  }

  function readBody(response) {
    return response.json().catch(function () { return null; }).then(function (data) {
      if (!response.ok) {
        var detail = data && data.errors && data.errors[0] && (data.errors[0].detail || data.errors[0].title);
        var error = new Error(detail || (data && data.error) || "The pet listing service did not respond.");
        error.status = response.status;
        throw error;
      }
      return data;
    });
  }

  function request(url, options) {
    var opts = options || {};
    if (!opts.signal && typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      opts.signal = AbortSignal.timeout(20000);
    }
    return fetch(url, opts).then(readBody).catch(function (err) {
      if (err && err.status) throw err;
      var message = err && err.name === "TimeoutError"
        ? "The listing service took too long. Check your connection and try again."
        : "Can't reach the listing service. Check your connection and try again.";
      var wrapped = new Error(message);
      wrapped.status = 0;
      throw wrapped;
    });
  }

  function fetchJson(url) {
    return request(url, { headers: { Accept: "application/json" } });
  }

  function httpUrl(value) {
    try {
      var url = new URL(value);
      if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    } catch (err) {
      return "";
    }
    return "";
  }

  function numberOrNull(value) {
    var number = typeof value === "number" ? value : parseFloat(value);
    return Number.isFinite(number) ? number : null;
  }

  function repairUtf8(value) {
    if (!/[\u00c2-\u00f4][\u0080-\u00bf]/.test(value)) return value;
    var bytes = [];
    for (var i = 0; i < value.length; i++) {
      var code = value.charCodeAt(i);
      if (code > 255) return value;
      bytes.push(code);
    }
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
    } catch (err) {
      return value;
    }
  }

  function decodeEntities(value) {
    var named = {
      nbsp: " ", amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'",
      rsquo: "'", lsquo: "'", rdquo: "\"", ldquo: "\"", hellip: "...",
      mdash: "-", ndash: "-"
    };
    var text = value;
    for (var pass = 0; pass < 2; pass++) {
      text = text.replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
        var code = parseInt(hex, 16);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : _;
      }).replace(/&#(\d+);/g, function (_, num) {
        var code = parseInt(num, 10);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : _;
      }).replace(/&([a-z]+);/gi, function (match, name) {
        var key = name.toLowerCase();
        return Object.prototype.hasOwnProperty.call(named, key) ? named[key] : match;
      });
    }
    return text;
  }

  function displayName(name, species) {
    var raw = String(name || "").trim();
    var kind = species ? species.toLowerCase() : "pet";
    if (!raw || /^[A-Za-z]{0,3}\d{4,}$/.test(raw)) {
      return raw ? "Adoptable " + kind + " (" + raw + ")" : "Adoptable " + kind;
    }
    return raw;
  }

  function htmlToText(value) {
    var text = String(value || "");
    text = text.replace(/<\s*br\s*\/?>/gi, "\n");
    text = text.replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, "\n");
    text = text.replace(/<[^>]+>/g, "");
    text = decodeEntities(repairUtf8(text));
    text = text.replace(/\u00a0/g, " ");
    text = text.replace(/([^\n])\s*(?=(?:DOB|Weight|Disposition|History|Best Home|Amazing Qualities|Temperament|Rescue)\s*:)/g, "$1\n");
    text = text.replace(/([^\n])(?=Link to )/g, "$1\n");
    text = text.replace(/([^\n])\s*(?=(?:https?:\/\/|www\.))/gi, "$1\n");
    text = text.replace(/[ \t]+\n/g, "\n");
    text = text.replace(/[ \t]{2,}/g, " ");
    text = text.replace(/\n{3,}/g, "\n\n");
    return text.trim();
  }

  function linkLabel(href) {
    if (/adopt|application/i.test(href)) return "Adoption application";
    try {
      return new URL(href).hostname.replace(/^www\./, "");
    } catch (err) {
      return "Link";
    }
  }

  function descriptionParts(value) {
    var text = htmlToText(value);
    var parts = [];
    var pattern = /(https?:\/\/[^\s]+|www\.[^\s]+|(?<!@)(?<![\w./-])[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?\.(?:org|com|net|edu|us|info|io)(?:\/[^\s]+)?)/gi;
    var last = 0;
    var match;
    while ((match = pattern.exec(text))) {
      if (match.index > last) parts.push({ type: "text", text: text.slice(last, match.index) });
      var raw = match[1].replace(/[),.;]+$/, "");
      var href = /^https?:/i.test(raw) ? raw : "https://" + raw;
      parts.push({ type: "link", href: href, label: linkLabel(href) });
      last = match.index + raw.length;
      if (match[1].length > raw.length) {
        parts.push({ type: "text", text: match[1].slice(raw.length) });
      }
    }
    if (last < text.length) parts.push({ type: "text", text: text.slice(last) });
    return parts;
  }

  function summaryFromSource(value) {
    return descriptionParts(value).map(function (part) {
      return part.type === "link" ? part.label : part.text;
    }).join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function formatAge(birthDate, exact, now) {
    if (!birthDate) return "";
    var birth = new Date(birthDate);
    var current = now ? new Date(now) : new Date();
    if (Number.isNaN(birth.getTime()) || Number.isNaN(current.getTime())) return "";
    var months = (current.getFullYear() - birth.getFullYear()) * 12 + (current.getMonth() - birth.getMonth());
    if (current.getDate() < birth.getDate()) months -= 1;
    if (months < 0) months = 0;
    var years = Math.floor(months / 12);
    var rem = months % 12;
    function yrs(count) { return count + (count === 1 ? " yr" : " yrs"); }
    if (exact === false) {
      if (years < 1) return "about " + rem + " mo";
      return "about " + yrs(years);
    }
    if (years < 1) return rem + " mo";
    if (rem === 0) return yrs(years);
    return yrs(years) + " " + rem + " mo";
  }

  function plainText(value) {
    return htmlToText(value);
  }

  var RADIUS_OPTIONS = [10, 25, 50, 100];

  function placeQuery(input) {
    var place = String((input && (input.place || input.zip)) || "").trim();
    if (!place) {
      var error = new Error("Enter a city and state, or a 5-digit ZIP code.");
      error.code = "PLACE";
      throw error;
    }
    return place.slice(0, 80);
  }

  function radiusMiles(input) {
    var miles = Number(input && input.miles);
    return RADIUS_OPTIONS.indexOf(miles) === -1 ? 25 : miles;
  }

  function buildRescueGroupsSearch(input, coords) {
    var species = input.species || "";
    if (species && !RESCUEGROUPS_SPECIES[species]) {
      var error = new Error("That type is not a RescueGroups species. Try Dog, Cat, Rabbit, Bird, or Horse.");
      error.code = "SPECIES";
      throw error;
    }

    var filters = [];
    if (species) {
      filters.push({ fieldName: "species.singular", operation: "equals", criteria: RESCUEGROUPS_SPECIES[species] });
    }
    if (input.sex) filters.push({ fieldName: "animals.sex", operation: "equals", criteria: input.sex });
    if (input.age) filters.push({ fieldName: "animals.ageGroup", operation: "equals", criteria: input.age });
    if (input.size) filters.push({ fieldName: "animals.sizeGroup", operation: "equals", criteria: input.size });
    var breed = String(input.breed || "").trim();
    if (breed) {
      filters.push({ fieldName: "animals.breedPrimary", operation: "contains", criteria: breed.slice(0, 80) });
    }

    var place = placeQuery(input);
    var radius = { miles: radiusMiles(input) };
    if (/^\d{5}$/.test(place)) {
      radius.postalcode = place;
    } else if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
      radius.lat = coords.lat;
      radius.lon = coords.lon;
    } else {
      var missing = new Error("Enter a city and state, or a 5-digit ZIP code.");
      missing.code = "PLACE";
      throw missing;
    }
    var data = { filterRadius: radius };
    if (filters.length) data.filters = filters;
    return {
      page: input.page || 1,
      limit: input.limit || 24,
      sort: input.sort === "newest" ? "-animals.createdDate" : "animals.distance",
      body: { data: data }
    };
  }

  function indexIncluded(included) {
    var index = {};
    (included || []).forEach(function (item) {
      if (!index[item.type]) index[item.type] = {};
      index[item.type][String(item.id)] = item;
    });
    return index;
  }

  function related(animal, index, type) {
    var rel = animal.relationships && animal.relationships[type];
    var data = rel && rel.data;
    if (!data) return [];
    var list = Array.isArray(data) ? data : [data];
    return list.map(function (ref) {
      return index[type] && index[type][String(ref.id)];
    }).filter(Boolean);
  }

  function normalizeRescueGroups(animal, included) {
    var attrs = animal.attributes || {};
    var index = indexIncluded(included);
    var pictures = related(animal, index, "pictures").sort(function (a, b) {
      return ((a.attributes && a.attributes.order) || 0) - ((b.attributes && b.attributes.order) || 0);
    });
    var picture = pictures[0] && pictures[0].attributes;
    var photo = "";
    if (picture) {
      photo = (picture.large && picture.large.url) || (picture.original && picture.original.url) || (picture.small && picture.small.url) || "";
    }
    if (!photo) photo = attrs.pictureThumbnailUrl || "";
    var photos = pictures.map(function (item) {
      var shot = item.attributes || {};
      return (shot.large && shot.large.url) || (shot.original && shot.original.url) || (shot.small && shot.small.url) || "";
    }).filter(Boolean);
    if (!photos.length && photo) photos = [photo];

    var org = (related(animal, index, "orgs")[0] || {}).attributes || {};
    var location = (related(animal, index, "locations")[0] || {}).attributes || {};
    var species = (related(animal, index, "species")[0] || {}).attributes || {};
    var place = location.city || location.state ? location : org;

    return {
      id: String(animal.id),
      name: displayName(attrs.name, species.singular || ""),
      species: species.singular || "",
      breeds: attrs.breedPrimary ? [attrs.breedPrimary] : [],
      sex: attrs.sex || "",
      ageGroup: attrs.ageGroup || "",
      ageText: formatAge(attrs.birthDate, attrs.isBirthDateExact) || attrs.ageGroup || "",
      size: attrs.sizeGroup || "",
      color: attrs.colorDetails || "",
      coat: attrs.coatLength || "",
      summary: summaryFromSource(attrs.descriptionHtml || attrs.descriptionText),
      descriptionSource: attrs.descriptionHtml || attrs.descriptionText || "",
      goodWith: {
        kids: typeof attrs.isKidsOk === "boolean" ? attrs.isKidsOk : null,
        dogs: typeof attrs.isDogsOk === "boolean" ? attrs.isDogsOk : null,
        cats: typeof attrs.isCatsOk === "boolean" ? attrs.isCatsOk : null
      },
      fee: "",
      photo: photo,
      photos: photos,
      listingUrl: httpUrl(org.url),
      adoptionUrl: httpUrl(attrs.url),
      petnectoUrl: "",
      listed: attrs.createdDate || "",
      updated: attrs.updatedDate || "",
      distanceMiles: typeof attrs.distance === "number" ? Math.round(attrs.distance) : null,
      urgentMention: mentionedByShelter(summaryFromSource(attrs.descriptionHtml || attrs.descriptionText)),
      stale: isStaleListing(attrs.updatedDate || attrs.createdDate),
      rescue: {
        name: org.name || "",
        phone: org.phone || org.phoneNumber || "",
        email: org.email || "",
        website: httpUrl(org.url),
        street: place.street || "",
        city: place.city || "",
        region: place.state || "",
        postalCode: place.postalcode || "",
        country: place.country || "",
        lat: numberOrNull(place.lat),
        lon: numberOrNull(place.lon)
      }
    };
  }

  function mentionedByShelter(text) {
    return /\b(urgent|euthan\w*|kill list|last chance)\b/i.test(text || "");
  }

  function isStaleListing(iso, now) {
    var then = new Date(iso || "");
    var current = now ? new Date(now) : new Date();
    if (Number.isNaN(then.getTime())) return false;
    return (current.getTime() - then.getTime()) > 548 * 86400000;
  }

  function postedAgo(iso, now) {
    var then = new Date(iso);
    var current = now ? new Date(now) : new Date();
    if (Number.isNaN(then.getTime()) || Number.isNaN(current.getTime())) return "";
    var seconds = Math.round((current.getTime() - then.getTime()) / 1000);
    if (seconds < 45) return "Posted just now";
    var minutes = Math.round(seconds / 60);
    if (minutes < 60) return "Posted " + minutes + " minute" + (minutes === 1 ? "" : "s") + " ago";
    var hours = Math.round(seconds / 3600);
    if (hours < 24) return "Posted " + hours + " hour" + (hours === 1 ? "" : "s") + " ago";
    var days = Math.round(seconds / 86400);
    if (days < 30) return "Posted " + days + " day" + (days === 1 ? "" : "s") + " ago";
    var months = Math.round(days / 30);
    if (months < 12) return "Posted " + months + " month" + (months === 1 ? "" : "s") + " ago";
    var years = Math.round(days / 365);
    return "Posted " + years + " year" + (years === 1 ? "" : "s") + " ago";
  }

  function geocodePlace(place) {
    var url = "https://photon.komoot.io/api/?limit=5&lang=en&q=" + encodeURIComponent(place);
    return request(url, { headers: { Accept: "application/json" } }).then(function (data) {
      var features = data.features || [];
      var feature = null;
      for (var i = 0; i < features.length; i++) {
        var code = ((features[i].properties || {}).countrycode || "").toUpperCase();
        if (!code || code === "US") {
          feature = features[i];
          break;
        }
      }
      var coordinates = feature && feature.geometry && feature.geometry.coordinates;
      if (!feature || !coordinates || coordinates.length < 2) {
        var error = new Error("Couldn't find that place in the US. Try a city and state, or a ZIP code.");
        error.code = "PLACE";
        throw error;
      }
      var props = feature.properties || {};
      return {
        lat: coordinates[1],
        lon: coordinates[0],
        label: [props.name, props.state].filter(Boolean).join(", ")
      };
    });
  }

  function searchRescueGroups(input) {
    var place = placeQuery(input);
    var located = /^\d{5}$/.test(place) ? Promise.resolve(null) : geocodePlace(place);
    return located.then(function (coords) {
    var query = buildRescueGroupsSearch(input, coords);
    var url = RESCUEGROUPS_API + "/animals/search/available?limit=" + query.limit +
      "&page=" + query.page + "&sort=" + encodeURIComponent(query.sort) + "&include=pictures,orgs,locations,species";
    return request(url, {
      method: "POST",
      headers: {
        Authorization: RESCUEGROUPS_KEY,
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json"
      },
      body: JSON.stringify(query.body)
    }).then(function (data) {
      var meta = data.meta || {};
      return {
        pets: (function () {
          var pets = (data.data || []).map(function (animal) {
            return normalizeRescueGroups(animal, data.included);
          });
          if (query.sort !== "-animals.createdDate") {
            pets = pets.filter(function (pet) { return !pet.stale; }).concat(pets.filter(function (pet) { return pet.stale; }));
          }
          return pets;
        })(),
        total: meta.count || 0,
        page: meta.pageReturned || query.page,
        pages: meta.pages || 1
      };
    });
    });
  }

  function getRescueGroupsPet(id) {
    return request(RESCUEGROUPS_API + "/animals/" + encodeURIComponent(id) + "?include=pictures,orgs,locations,species", {
      headers: {
        Authorization: RESCUEGROUPS_KEY,
        Accept: "application/vnd.api+json"
      }
    }).then(function (data) {
      var animal = data.data;
      if (Array.isArray(animal)) animal = animal[0];
      if (!animal) {
        var missing = new Error("That pet is no longer listed.");
        missing.status = 404;
        throw missing;
      }
      return normalizeRescueGroups(animal, data.included);
    });
  }

  function searchPets(input) {
    if ((input.region || "es") === "zip") return searchRescueGroups(input);
    var params = buildSearchParams(input);
    return fetchJson(API + "/pets?" + params.toString()).then(function (data) {
      var urls = data.pet_urls || {};
      return {
        pets: (data.pets || []).map(function (pet) {
          return normalize(pet, { petnectoUrl: urls[pet.id] });
        }),
        total: data.total || 0,
        page: data.page || 1,
        pages: data.pages || 1
      };
    });
  }

  function getPet(id) {
    if (/^\d{1,12}$/.test(String(id || ""))) return getRescueGroupsPet(id);
    if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) {
      var error = new Error("That pet link is not valid.");
      error.status = 400;
      return Promise.reject(error);
    }
    return fetchJson(API + "/pets/" + encodeURIComponent(id) + "?lang=en").then(function (data) {
      if (!data.pet) {
        var missing = new Error("That pet is no longer listed.");
        missing.status = 404;
        throw missing;
      }
      return normalize(data.pet, { petnectoUrl: data.url });
    });
  }

  function suggestBreeds(query, species) {
    var params = new URLSearchParams();
    params.set("q", String(query || "").slice(0, 80));
    if (species) params.set("species", species);
    return fetchJson(API + "/breeds?" + params.toString()).then(function (data) {
      return (data.breeds || []).map(function (breed) {
        return breed.label;
      }).filter(Boolean);
    });
  }

  function createFavorites(storage) {
    var key = "purrfect.favorites.v1";

    function read() {
      try {
        var parsed = JSON.parse(storage.getItem(key) || "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
        return parsed;
      } catch (err) {
        return {};
      }
    }

    function write(all) {
      storage.setItem(key, JSON.stringify(all));
    }

    return {
      all: function () {
        var saved = read();
        return Object.keys(saved).map(function (id) { return saved[id]; });
      },
      has: function (id) {
        return Boolean(read()[id]);
      },
      save: function (pet) {
        var all = read();
        all[pet.id] = pet;
        write(all);
      },
      remove: function (id) {
        var all = read();
        delete all[id];
        write(all);
      },
      toggle: function (pet) {
        if (this.has(pet.id)) {
          this.remove(pet.id);
          return false;
        }
        this.save(pet);
        return true;
      }
    };
  }

  function addressLines(rescue) {
    var cityLine = [rescue.city, rescue.region, rescue.postalCode].filter(Boolean).join(", ");
    return [rescue.street, cityLine].filter(Boolean);
  }

  function mapEmbed(rescue) {
    if (typeof rescue.lat !== "number" || typeof rescue.lon !== "number") return null;
    var lat = rescue.lat;
    var lon = rescue.lon;
    var pad = 0.02;
    var bbox = [lon - pad, lat - pad, lon + pad, lat + pad].join(",");
    return {
      embed: "https://www.openstreetmap.org/export/embed.html?bbox=" +
        encodeURIComponent(bbox) + "&layer=mapnik&marker=" + encodeURIComponent(lat + "," + lon),
      link: "https://www.openstreetmap.org/?mlat=" + encodeURIComponent(lat) +
        "&mlon=" + encodeURIComponent(lon) + "#map=14/" + lat + "/" + lon,
      directions: "https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=" +
        encodeURIComponent(";" + lat + "," + lon),
      approximate: !rescue.street
    };
  }

  return {
    API: API,
    REGIONS: REGIONS,
    buildSearchParams: buildSearchParams,
    buildRescueGroupsSearch: buildRescueGroupsSearch,
    displayName: displayName,
    htmlToText: htmlToText,
    descriptionParts: descriptionParts,
    mentionedByShelter: mentionedByShelter,
    isStaleListing: isStaleListing,
    geocodePlace: geocodePlace,
    postedAgo: postedAgo,
    formatAge: formatAge,
    radiusMiles: radiusMiles,
    normalize: normalize,
    normalizeRescueGroups: normalizeRescueGroups,
    searchPets: searchPets,
    getPet: getPet,
    suggestBreeds: suggestBreeds,
    createFavorites: createFavorites,
    addressLines: addressLines,
    mapEmbed: mapEmbed
  };
});
