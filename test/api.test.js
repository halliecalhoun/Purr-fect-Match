var assert = require("assert");
var api = require("../assets/js/api.js");

var kingCounty = api.buildSearchParams({
  region: "kc",
  species: "Dog",
  sex: "Female",
  age: "Adult",
  size: "Large",
  breed: "labrador",
  page: 2
});
assert.strictEqual(kingCounty.get("near"), "98101");
assert.strictEqual(kingCounty.get("miles"), "50");
assert.strictEqual(kingCounty.get("species"), "Dog");
assert.strictEqual(kingCounty.get("sex"), "Female");
assert.strictEqual(kingCounty.get("age"), "Adult");
assert.strictEqual(kingCounty.get("size"), "Large");
assert.strictEqual(kingCounty.get("q"), "labrador");
assert.strictEqual(kingCounty.get("sort"), "distance");
assert.strictEqual(kingCounty.get("page"), "2");
assert.strictEqual(kingCounty.get("found"), "exclude");
assert.strictEqual(kingCounty.get("lang"), "en");

var spain = api.buildSearchParams({ region: "es" });
assert.strictEqual(spain.get("country"), "ES");
assert.strictEqual(spain.get("sort"), "photo");
assert.strictEqual(spain.get("near"), null);

assert.throws(function () {
  api.buildSearchParams({ region: "zip", zip: "902" });
}, function (err) {
  return err.code === "ZIP";
});

var zip = api.buildSearchParams({ region: "zip", zip: " 98101 " });
assert.strictEqual(zip.get("near"), "98101");

var pet = api.normalize({
  id: "es-zgz-1",
  name: "Kiara",
  species: "Dog",
  breeds: ["Podenco", ""],
  sex: "Female",
  age_group: "Adult",
  summary: "Loves walks.",
  photos: [{ small: "https://example.com/a.avif", large: "https://example.com/b.avif" }],
  listing_url: "https://example.com/list",
  rescue: {
    name: "City shelter",
    phone: "+34 976 72 62 72",
    email: "shelter@example.com",
    place: { street: "Calle del Romero 22", city: "Zaragoza", region: "Aragón", lat: 41.58, lon: -0.83 }
  }
});
assert.strictEqual(pet.photo, "https://example.com/a.avif");
assert.deepStrictEqual(pet.breeds, ["Podenco"]);
assert.strictEqual(pet.rescue.city, "Zaragoza");
assert.deepStrictEqual(api.addressLines(pet.rescue), ["Calle del Romero 22", "Zaragoza, Aragón"]);
var map = api.mapEmbed(pet.rescue);
assert.ok(map.embed.indexOf("openstreetmap.org") !== -1);
assert.ok(map.link.indexOf("mlat=41.58") !== -1);
assert.strictEqual(api.mapEmbed({ lat: null, lon: null }), null);

var memory = {
  store: {},
  getItem: function (key) { return Object.prototype.hasOwnProperty.call(this.store, key) ? this.store[key] : null; },
  setItem: function (key, value) { this.store[key] = value; }
};
var favorites = api.createFavorites(memory);
assert.strictEqual(favorites.toggle(pet), true);
assert.strictEqual(favorites.has("es-zgz-1"), true);
assert.strictEqual(favorites.all().length, 1);
assert.strictEqual(favorites.toggle(pet), false);
assert.strictEqual(favorites.all().length, 0);
favorites.save(pet);
memory.setItem("purrfect.favorites.v1", "{");
assert.deepStrictEqual(favorites.all(), []);

var blank = api.normalize({ id: "x", photos: [] });
assert.strictEqual(blank.name, "Unnamed pet");
assert.strictEqual(blank.photo, "");

var rescueQuery = api.buildRescueGroupsSearch({
  region: "zip",
  zip: " 90210 ",
  species: "Dog",
  sex: "Female",
  age: "Adult",
  size: "Large",
  breed: "lab",
  page: 2
});
assert.strictEqual(rescueQuery.page, 2);
assert.strictEqual(rescueQuery.body.data.filterRadius.postalcode, "90210");
assert.strictEqual(rescueQuery.body.data.filterRadius.miles, 25);
var breedFilter = rescueQuery.body.data.filters.filter(function (filter) {
  return filter.fieldName === "animals.breedPrimary";
})[0];
assert.strictEqual(breedFilter.operation, "contains");
assert.strictEqual(breedFilter.criteria, "lab");
assert.ok(rescueQuery.body.data.filters.some(function (filter) {
  return filter.fieldName === "species.singular" && filter.criteria === "Dog";
}));

assert.throws(function () {
  api.buildRescueGroupsSearch({ zip: "12" });
}, function (err) {
  return err.code === "PLACE";
});
var sanDiego = api.buildRescueGroupsSearch({
  place: "San Diego, CA",
  miles: 10
}, { lat: 32.7157, lon: -117.1611 });
assert.strictEqual(sanDiego.body.data.filterRadius.miles, 10);
assert.strictEqual(sanDiego.body.data.filterRadius.lat, 32.7157);
assert.strictEqual(sanDiego.body.data.filterRadius.lon, -117.1611);
assert.strictEqual(sanDiego.body.data.filterRadius.postalcode, undefined);
assert.strictEqual(api.radiusMiles({ miles: "75" }), 25);
assert.strictEqual(api.buildRescueGroupsSearch({ zip: "92109", sort: "newest" }).sort, "-animals.createdDate");
assert.strictEqual(api.buildRescueGroupsSearch({ zip: "92109" }).sort, "animals.distance");
assert.strictEqual(api.postedAgo("2026-12-16T12:00:00Z", "2026-12-19T12:00:00Z"), "Posted 3 days ago");
assert.strictEqual(api.postedAgo("2026-12-19T11:00:00Z", "2026-12-19T12:00:00Z"), "Posted 1 hour ago");
assert.strictEqual(api.displayName("A277062", "Dog"), "Adoptable dog (A277062)");
assert.strictEqual(api.displayName("Sweet Pea", "Dog"), "Sweet Pea");
assert.strictEqual(api.htmlToText("DOB: July 2017<br>Weight: 50 pounds"), "DOB: July 2017\nWeight: 50 pounds");
assert.strictEqual(api.htmlToText("Meet Orion! DOB: October 2022Weight: 18 lbsHistory: Rescued.").indexOf("\nWeight:") > 0, true);
assert.strictEqual(api.descriptionParts("fee $450\nhttps://petstablished.com/adoptions/form?id=1")[1].label, "Adoption application");
assert.strictEqual(api.formatAge("2023-10-17T00:00:00Z", true, "2026-12-19T00:00:00Z"), "3 yrs 2 mo");
assert.strictEqual(api.formatAge("2023-10-17T00:00:00Z", false, "2026-12-19T00:00:00Z"), "about 3 yrs");
assert.strictEqual(api.descriptionParts("email info@x.com and tlck9rescue.org today")[1].href, "https://tlck9rescue.org");
assert.strictEqual(api.mentionedByShelter("at risk of euthanasia"), true);
assert.strictEqual(api.mentionedByShelter("sweet and playful"), false);
assert.strictEqual(api.isStaleListing("2020-01-01T00:00:00Z", "2026-12-19T00:00:00Z"), true);
assert.strictEqual(api.formatAge("", false, "2026-12-19T00:00:00Z"), "");
assert.throws(function () {
  api.buildRescueGroupsSearch({ zip: "90210", species: "Small pet" });
}, function (err) {
  return err.code === "SPECIES";
});

var rescuePet = api.normalizeRescueGroups({
  id: "10211761",
  attributes: {
    name: "Little One",
    breedPrimary: "Bombay",
    sex: "Female",
    ageGroup: "Senior",
    sizeGroup: "Small",
    coatLength: "Medium",
    descriptionText: "Gentle\u00a0cat",
    distance: 23.4,
    createdDate: "2016-06-28T23:20:20Z",
    pictureThumbnailUrl: "https://cdn.example/thumb.jpg"
  },
  relationships: {
    pictures: { data: [{ type: "pictures", id: "1" }] },
    orgs: { data: [{ type: "orgs", id: "9" }] },
    locations: { data: [{ type: "locations", id: "4" }] },
    species: { data: [{ type: "species", id: "3" }] }
  }
}, [
  { type: "pictures", id: "1", attributes: { order: 1, large: { url: "https://cdn.example/large.jpg" }, small: { url: "https://cdn.example/small.jpg" } } },
  { type: "orgs", id: "9", attributes: { name: "Kitty Katchers", email: "a@b.co", url: "https://example.com", street: "2550 Cherry Ave", city: "Signal Hill", state: "CA", postalcode: "90755", lat: 1, lon: 2 } },
  { type: "locations", id: "4", attributes: { city: "Lakewood", state: "CA", postalcode: "90712", lat: 33.8, lon: -118.1 } },
  { type: "species", id: "3", attributes: { singular: "Cat" } }
]);
assert.strictEqual(rescuePet.species, "Cat");
assert.strictEqual(rescuePet.photo, "https://cdn.example/large.jpg");
assert.strictEqual(rescuePet.summary, "Gentle cat");
var curly = api.normalizeRescueGroups({
  id: "1",
  attributes: { name: "A", descriptionText: "Castle\u00e2\u0080\u0099s cat" },
  relationships: {}
}, []);
assert.strictEqual(curly.summary, "Castle\u2019s cat");
var entities = api.normalizeRescueGroups({
  id: "2",
  attributes: { name: "B", descriptionText: "Butch!&nbsp;He&#39;s ready&hellip;" },
  relationships: {}
}, []);
assert.strictEqual(entities.summary, "Butch! He's ready...");
assert.strictEqual(rescuePet.rescue.city, "Lakewood");
assert.strictEqual(rescuePet.rescue.name, "Kitty Katchers");
assert.strictEqual(rescuePet.listingUrl, "https://example.com/");
assert.strictEqual(rescuePet.distanceMiles, 23);
assert.strictEqual(rescuePet.rescue.lat, 33.8);
assert.strictEqual(rescuePet.petnectoUrl, "");

console.log("api tests passed");
