# Mahjong

American mahjong for Android phones and iPhones: against computer players, passing one phone around, or with a phone each. It plays from the House card or from a card of your own.

Both apps show the same page, so whatever changes in the game changes in both. New features go into the test version first. `main` only gets what is ready for everyone, because every push there makes a new app for Android and a new one for iPhones, with the version in the file `VERSION`.

## Install on an Android phone

Every push to `main` builds a new APK with GitHub Actions and puts it into a new release.

1. On your phone, open [the newest release](https://github.com/Warrenpeace113/Mahjong/releases/latest) and download `Mahjong.apk`.
2. Open the file. If Android asks, allow your browser to install unknown apps.
3. From version 1.4.1 on, the app updates itself: when you open it, it looks for a new version here on GitHub and offers to install it. The first time, Android asks whether Mahjong may install apps. To get from an older version to 1.4.1, download the APK once more the same way. It installs over the old one and keeps your cards, your record and your match.

**So that the app can see new versions**, anybody has to be able to see them. The app looks in two places, and one is enough:

- **The releases here**, as long as this repository is public.
- **The package `mahjong`**, if you make this repository private. It has to be made public by itself, once: open the [package's settings](https://github.com/users/Warrenpeace113/packages/container/mahjong/settings), go to **Danger Zone → Change visibility**, choose **Public** and type `mahjong`. Then people can download the finished app, but not see the code. GitHub doesn't let you make a package private again.

Everyone who plays along on their own phone needs the app too. **Settings → Send the app to a friend** hands them the file, for example with Quick Share.

## Google Play

The app for Google Play is the same game in a second wrapping (`play` next to `github` in `app/build.gradle`). It has an ID of its own, `com.oathwardgames.mahjong`, so on one phone it can sit next to the one from here. It sells tiles and mats through Google Play, and new versions come from there, because Google doesn't let an app update itself.

- **The file to upload** is `Mahjong.aab`. Push to a branch `check-…` with `[play]` in the message, and it's in the branch `results-bundle`, tried out on an emulator. Google makes the key that phones see. The bundle is signed with an upload key worked out from `SIGNING_KEY`, and `app/upload.pem` is its public half.
- **What's for sale** is in `GOODS` in `game/src/shop.js`. Every line there needs a product with the same ID in the Play Console, which also sets the price.
- **Whether there is a shop** is in the file `SHOP`: `on` or `off`. While it says `off`, nothing is for sale and Google's payment library isn't in the app.
- **The pictures for the store** come out of the game: `node game/store/draw.js <folder>`.

## Accounts and online play

With a free [Firebase](https://console.firebase.google.com) project, players can sign in and take their progress to other devices, and phones in different places talk through the studio's own database. `game/cloud.json` says where that is:

```json
{ "key": "the web API key", "project": "the project ID", "base": "https://….firebaseio.com", "mail": "where players can write to" }
```

None of it is secret. What keeps the data safe are the rules in `cloud/`, one text for Firestore Database and one for Realtime Database. They have to be pasted into the Firebase console. As long as `game/cloud.json` is `{}`, the apps have no accounts and use the free relays below. `game/studio/privacy.html` is the privacy policy. It shows up in the apps, and as a page for the web in `game/dist/site`.

## The signing key

A phone only takes an update that is signed with the same key as the app it has. That key has two halves: the public one is `app/signing.pem`, and the private one is 64 letters and digits that GitHub keeps as the secret `SIGNING_KEY`. Without the secret, no new version for Android can be made.

- **To put it there**, or to put it there again: in this repo, Settings → Secrets and variables → Actions → New repository secret, with the name `SIGNING_KEY` and the 64 letters and digits from your backup file.
- **Keep the backup file, and keep it to yourself.** GitHub never shows a secret again. If the key is lost, no phone can update the app any more: everyone would have to remove it, install a new one and start from scratch.

`app/mahjong.keystore` is the first key. It lay open in this repository, so since version 1.4.2 a phone with Android 9 or newer takes nothing that only has that one. It still vouches for the new key, and Android 8, which can't change keys, goes on with it.

## Get it onto iPhones

The app runs on iPhones and iPads with iOS 16.4 or newer, which means the iPhone 8 and everything after it. But an iPhone only takes apps that Apple has signed. The way there is TestFlight, Apple's free app for trying out other people's apps: your friends install it from the App Store and open a link from you, and from then on every update comes by itself. Setting that up takes these steps, once:

1. **Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/)** ($99 a year). It can take a day or two until Apple has checked you.
2. **Tell Apple the app's name.** On [developer.apple.com/account](https://developer.apple.com/account/resources/identifiers/list), under Identifiers, add an App ID of the type App with the bundle ID `com.warrenpeace113.mahjong`. Then in [App Store Connect](https://appstoreconnect.apple.com/apps), under Apps, add a new iOS app with that bundle ID. It needs a name that no other app has. On the iPhone it is called Mahjong anyway.
3. **Get a key**, so that GitHub may send builds in your name: App Store Connect → Users and Access → Integrations → App Store Connect API → Team Keys → +, with the role **Admin**. Download the `.p8` file (there is only one chance) and keep the page open for the two numbers on it.
4. **Give the key to this repo**: Settings → Secrets and variables → Actions → New repository secret, four times:
   - `APPLE_TEAM_ID`: on [developer.apple.com/account](https://developer.apple.com/account), under Membership details
   - `APPLE_KEY_ID` and `APPLE_ISSUER_ID`: next to the key
   - `APPLE_KEY`: everything that is in the `.p8` file, which any text editor opens
5. **Start a build**: Actions → Build the apps → Run workflow. About half an hour later it shows up in App Store Connect, under TestFlight.
6. **Invite people**, also under TestFlight. Under Internal Testing, add a group with automatic distribution and yourself in it: that gets every build at once. Under External Testing, add a group for your friends and create its public link. Apple wants to know what the app is and how to reach you, and has a look at it before the link works.
7. **Put the link into the app**: in this repo, Settings → Secrets and variables → Actions → Variables, add `TESTFLIGHT_LINK`. From the next version on, **Send the app to a friend** on an iPhone sends that link.

After that, every push to `main` updates both apps. A build in TestFlight works for 90 days, so make a new version at least every three months.

Without the Developer Program, every build leaves an unsigned `Mahjong.ipa` under Actions. To put the app on your own iPhone for a week at a time, open `ios/Mahjong.xcodeproj` in Xcode on a Mac, choose your free Apple account under Signing, and press Run.

## The menus

- **Single player**: against three, two or one of the computer players, the card, and how hard it gets.
- **Multiplayer**: local (one phone passed around, or a phone each on the same Wi-Fi) or online, with the same choices.
- **Cards**: the House card, the National card you own, and as many custom cards as you like.
- **Customize**: 17 sets of tiles, some of which a trophy opens, and the table. Each phone keeps its own, so two people at one table can have different tiles.
- **Profile**: your name, picture, record, trophies and the hands you've made. Name and picture show at the table, on the other phones too.
- **Settings**: speed, hints, coach, stopping for calls, volumes for the music, the table and the tiles, vibration, less motion.

Solid tiles of the set in use tumble down slowly behind the title and the main menu. The music there is lively, and the screens behind the main menu play the same tune, calmly: both arrangements run side by side, so one melts into the other. At the table there is no music, only what goes with your tiles, such as an old saloon for Western.

## How phones find each other

- **On the same Wi-Fi** (or on one phone's hotspot) they talk to each other directly, iPhones and Android phones alike. Nothing to set up, and it works without internet. An iPhone asks once whether the app may look for others, the first time you open Multiplayer.
- **From different places** they meet through the studio's own database, if there is one (see [Accounts and online play](#accounts-and-online-play)). Otherwise it's free public relays on the internet: broker.emqx.io, public.cloud.shiftr.io and broker.hivemq.com. Each phone uses two of the three, so any two phones have one in common. One player gives the other a code once. Everything is locked with a key made from that code, so the relays can't read it. The relays belong to companies that offer them for trying things out. They come without any promise, so now and then one may be down.
- What phones say on the Wi-Fi is locked, too, with keys they agree on when they meet. That's new in version 1.5, so an older app and a newer one don't find each other. The newer one says so.
- Phones that sat at a table together remember each other's code. You can remove them under **Multiplayer → Online**.

## Your data

Without an account, cards, profile, record, settings and the match you're in are kept on the phone, and in its Google or iCloud backup if that is on. The National Mah Jongg League's hands are not part of this app: you add them from the card you own.

## Project layout

- `game/` is the game itself. `python3 game/build.py` puts it together as one page, `game/dist/app.html` (and `index.html`, the test version).
- `VERSION` is the version of both apps. `NEWS` says what's new in it, for the offer to update: the version on the first line, then a line for each thing.
- `app/src/main/assets/index.html` is that page inside both apps, with its sounds next to it. The build makes them fresh each time.
- `app/` is the Android app. `MainActivity.java` shows the page on the whole screen. `Lan.java` connects phones on the same Wi-Fi. `Keep.java` saves the game's files. `Shelf.java` lets the camera hand over a picture for the profile, and other apps take this app to a friend. `Update.java` and `Depot.java` look for a new version, in the newest release on GitHub or in the package. `app/offer.js` gets both ready. The relays are in `game/src/app.js`.
- `ios/` is the iPhone app. `Game.swift` shows the page, and `phone.js` is what the page can ask it for. `Lan.swift` and `Keep.swift` do what the Java files of the same name do. `build.sh` builds it on a Mac and sends it to TestFlight, and `testflight.js` hands a new build to everyone who has the link.
- `game/src/ui.js` is the table and everything around a match, `game/src/menus.js` and `menus.css` the menus, `game/src/faces.js` the pictures for the profile.
- `game/src/art.js` draws the Classic tiles. Every other set is a file in `game/src/sets`, drawn with what is in `game/src/kit.js`: its name, its colors, its few drawings, and what drifts over the menus. `SHELVES` in `game/src/menus.js` puts the sets in order, and `TROPHIES` in `game/src/ui.js` says which of them have to be earned.
- `game/src/tumble.js` draws the tiles that fall behind the title: on the phone's graphics chip, or by hand where there is none. `game/letters.py` makes the outlines of the letters on them.
- `game/src/sound.js` makes everything you hear: it clacks the tiles, plays the music and mixes the room around the table. The files are in `game/sound`, and `game/src/sounds.json` says what is in them and what each set of tiles sounds like. `workshop/` holds the score of the music and the recipes for the rest, with all sources.
- `game/icon/draw.js` draws the icons from the game's own joker.
- `app/src/github` and `app/src/play` hold what the two Android apps do differently, each in its `Outlet.java`. `app/upload.sh` signs the bundle for Google Play.
- `game/src/cloud.js` and `sync.js` keep the progress in an account, `line.js` talks to the database between phones, `app.js` decides which way a word takes, and `shop.js` is the shop.
- `app/sign.sh` signs every APK with the same key, so updates install over each other (see [The signing key](#the-signing-key)).
- **Actions → Try it out** runs the app on Android emulators and simulated iPhones and plays over the real relays. Pictures and notes end up in branches named `results-…`. The top of `.github/workflows/check.yml` says how to start each part.
