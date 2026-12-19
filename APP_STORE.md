# App Store checklist

Purr-fect Match is a Capacitor iOS app around the same site GitHub Pages publishes. Bundle id: `com.halliecalhoun.purrfectmatch`. Display name: **Purr-fect Match**. Marketing version **1.0**, build **1**. Open `ios/App/App.xcodeproj` (there is no CocoaPods workspace).

No signing certificates are in this repo. Nothing here was archived or uploaded.

## On your Mac

1. Install Xcode from the Mac App Store and open it once so it finishes installing the command line tools.
2. In this repo: `npm install`, then `npm run cap:sync`.
3. Open `ios/App/App.xcodeproj`.
4. Select the **App** target → **Signing & Capabilities**. Choose your Team. Leave the bundle id as `com.halliecalhoun.purrfectmatch` unless that id is already taken. If you change it, change `appId` in `capacitor.config.js` to the same value. `cap sync` will not rewrite an existing Xcode bundle id.
5. Confirm **General → Identity**: Display Name `Purr-fect Match`, Version `1.0`, Build `1`.
6. Run on a simulator or your iPhone. Delete the app before judging the launch screen if you already installed an older build. iOS caches launch screens.
7. Check: search San Diego, CA, change the radius, open a pet, tap the heart, open Favorites, tap Share, turn on Airplane Mode and confirm the offline banner, tap Use my location and allow While Using the App.
8. **Product → Archive** with the **Any iOS Device (arm64)** destination, not a simulator.
9. In the Organizer, **Distribute App → App Store Connect → Upload**.

Location is while-in-use only. The Always key is in Info.plist because the Capacitor geolocation library references it. The app does not request background location. `ITSAppUsesNonExemptEncryption` is false (HTTPS only).

## App Store Connect

Create an iOS app with the bundle id above.

| Field | Draft |
| --- | --- |
| Name | Purr-fect Match |
| Subtitle | Adopt a pet near you |
| Category | Lifestyle |
| Secondary category | Reference |
| Age rating | 4+ |
| Privacy policy URL | https://halliecalhoun.github.io/Purr-fect-Match/privacy.html |
| Support URL | https://halliecalhoun.github.io/Purr-fect-Match/ |
| Copyright | 2026 Hallie Calhoun |
| Price | Free |

**Description**

Find a pet to foster or adopt. Search adoptable dogs, cats, and other animals within a chosen radius of a US city or ZIP code, save the ones you want to revisit, and contact the rescue that has them.

Listings, photos, and contact details come from RescueGroups. Favorites stay on your device. Location is optional and is used only to fill in a ZIP code.

**Keywords** (100 characters)

adopt,pet,rescue,foster,dog,cat,shelter,puppy,kitten,adoption

**Promotional text**

Search live shelter listings near a ZIP code and save the pets you want to meet.

**What's New**

First release. Search adoptable pets, save favorites, and contact the rescue.

### Age rating answers

Answer None / No for cartoon or realistic violence, sexual content, profanity, horror, alcohol, tobacco, drugs, gambling, contests, and unrestricted web access. The app has no user-generated content and no in-app purchases. Shelter and map links open in an in-app browser and return to the app.

### Privacy nutrition labels

The app does not create an account.

- **Location** (precise): collected only if the person taps Use my location. Used for app functionality. Not linked to identity. Not used for tracking. Not stored by the app. A ZIP lookup is sent to a geocoding service, then the ZIP is sent to RescueGroups.
- **Other data**: favorites stay on the device and are not collected. Do not declare contact info, identifiers, purchases, or diagnostics.
- Tracking: No.

### Screenshots

Upload at least one set. Ready-to-upload captures of a real San Diego search are in `app-store/` (search, quick look, profile, favorites, about). Take fresh ones in the simulator if you want the status bar and home indicator included.

| Device | Size (pixels) |
| --- | --- |
| iPhone 6.7" (15 Pro Max, 16 Pro Max) | 1290 × 2796 |
| iPhone 6.5" (11 Pro Max, XS Max) | 1284 × 2778 |
| iPhone 6.1" (15 Pro, 16) if required | 1179 × 2556 |
| iPad Pro 12.9" if the iPad target stays on | 2048 × 2732 |

The iPad target is still on (`TARGETED_DEVICE_FAMILY` 1,2), so the 12.9" pair is included.

| File | Size |
| --- | --- |
| `app-store/iphone-6.7-search.png` | 1290 × 2796 |
| `app-store/iphone-6.7-quick-look.png` | 1290 × 2796 |
| `app-store/iphone-6.7-profile.png` | 1290 × 2796 |
| `app-store/iphone-6.7-favorites.png` | 1290 × 2796 |
| `app-store/iphone-6.7-about.png` | 1290 × 2796 |
| `app-store/iphone-6.5-search.png` | 1284 × 2778 |
| `app-store/iphone-6.5-profile.png` | 1284 × 2778 |
| `app-store/iphone-6.1-search.png` | 1179 × 2556 |
| `app-store/iphone-6.1-profile.png` | 1179 × 2556 |
| `app-store/ipad-12.9-search.png` | 2048 × 2732 |
| `app-store/ipad-12.9-profile.png` | 2048 × 2732 |

### Review notes

Purr-fect Match is a pet adoption search. It is not a thin browser shell: search by city or ZIP and radius, saved favorites, share sheet, optional location, and offline state are part of the app. No login is required. Sample search: San Diego, CA, 25 miles. Guideline 1.2 does not apply because people cannot post content.
