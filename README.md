# Mahjong

American mahjong for Android: against computer players, passing one phone around, or with a phone each. It plays from the House card or from a card of your own.

New features go into the test version first. `main` only gets what is ready for everyone, because every push there makes a new app.

## Install on your phone

Every push to `main` builds a new APK with GitHub Actions and attaches it to the **latest** release.

1. On your phone, open **Releases → latest** in this repo and download `Mahjong.apk`.
2. Open the file. If Android asks, allow your browser to install unknown apps.
3. To update, download the newest APK the same way. It installs over the old one and keeps your cards, your record and your match.

Everyone who plays along on their own phone needs the app too. **Settings → Send the app to a friend** hands them the file, for example with Quick Share.

## The menus

- **Single player**: against three, two or one of the computer players, the card, and how hard it gets.
- **Multiplayer**: local (one phone passed around, or a phone each on the same Wi-Fi) or online, with the same choices.
- **Cards**: the House card, the National card you own, and as many custom cards as you like.
- **Customize**: the tiles (Classic or Christmas) and the table. Each phone keeps its own, so two people at one table can have different tiles.
- **Profile**: your name, picture, record, trophies and the hands you've made. Name and picture show at the table, on the other phones too.
- **Settings**: speed, hints, coach, stopping for calls, sound, vibration, less motion.

## How phones find each other

- **On the same Wi-Fi** (or on one phone's hotspot) they talk to each other directly. Nothing to set up, and it works without internet.
- **From different places** they meet through free public relays on the internet: broker.emqx.io, public.cloud.shiftr.io and broker.hivemq.com. Each phone uses two of the three, so any two phones have one in common. One player gives the other a code once. Everything is locked with a key made from that code, so the relays can't read it. The relays belong to companies that offer them for trying things out. They come without any promise, so now and then one may be down.
- Phones that sat at a table together remember each other's code. You can remove them under **Multiplayer → Online**.

## Your data

Cards, profile, record, settings and the match you're in are kept on the phone, and in its Google backup if that is on. The National Mah Jongg League's hands are not part of this app: you add them from the card you own.

## Project layout

- `game/` is the game itself. `python3 game/build.py` puts it together as one page, `game/dist/app.html` (and `index.html`, the test version).
- `app/src/main/assets/index.html` is that page inside the app. The build makes it fresh each time.
- `MainActivity.java` shows the page on the whole screen. `Lan.java` connects phones on the same Wi-Fi. `Keep.java` saves the game's files. `Shelf.java` lets the camera hand over a picture for the profile, and other apps take this app to a friend. The relays are in `game/src/app.js`.
- `game/src/ui.js` is the table and everything around a match, `game/src/menus.js` and `menus.css` the menus, `game/src/faces.js` the pictures for the profile.
- `game/src/art.js` draws the Classic tiles and `game/src/christmas.js` the Christmas ones. The colors of the tiles' edges and backs are at the top of `game/src/page.html`.
- `game/icon/draw.js` draws the icon from the game's own joker.
- `app/mahjong.keystore` signs every build with the same key so updates install over each other. Keep this repo private.
- **Actions → Try it out** runs the app on Android emulators and plays over the real relays. Pictures and notes end up in branches named `results-…`.
