# Mahjong

American mahjong for Android: against the computer, passing one phone around, or with a phone each. It plays from the House card or from a card of your own.

## Install on your phone

Every push to `main` builds a new APK with GitHub Actions and attaches it to the **latest** release.

1. On your phone, open **Releases → latest** in this repo and download `Mahjong.apk`.
2. Open the file. If Android asks, allow your browser to install unknown apps.
3. To update, download the newest APK the same way. It installs over the old one and keeps your cards, your record and your match.

Everyone who plays along on their own phone needs the app too. Send them the APK, for example with Quick Share.

## Tiles

There are two sets, Classic and Christmas. Tap the tiles on the start screen to change them, or use **Menu → Tiles** during a match. Each phone keeps its own choice, so two people at one table can have different tiles.

## How phones find each other

- **On the same Wi-Fi** (or on one phone's hotspot) they talk to each other directly. Nothing to set up, and it works without internet.
- **From different places** they meet through free public relays on the internet: broker.emqx.io, public.cloud.shiftr.io and broker.hivemq.com. Each phone uses two of the three, so any two phones have one in common. One player gives the other a code once. Everything is locked with a key made from that code, so the relays can't read it. The relays belong to companies that offer them for trying things out. They come without any promise, so now and then one may be down.
- Phones that sat at a table together remember each other's code. You can remove them under **Play with people → A phone each → Playing from different places**.

## Your data

Cards, record, settings and the match you're in are kept on the phone, and in its Google backup if that is on. The National Mah Jongg League's hands are not part of this app: you add them from the card you own.

## Project layout

- `game/` is the game itself. `python3 game/build.py` puts it together as one page, `game/dist/app.html` (and `index.html`, the version that runs inside Claude).
- `app/src/main/assets/index.html` is that page inside the app. The build makes it fresh each time.
- `MainActivity.java` shows the page on the whole screen. `Lan.java` connects phones on the same Wi-Fi. `Keep.java` saves the game's files. The relays are in `game/src/app.js`.
- `game/src/art.js` draws the Classic tiles and `game/src/christmas.js` the Christmas ones. The colors of the tiles' edges and backs are at the top of `game/src/page.html`.
- `game/icon/draw.js` draws the icon from the game's own joker.
- `app/mahjong.keystore` signs every build with the same key so updates install over each other. Keep this repo private.
- **Actions → Try it out** runs the app on Android emulators and plays over the real relays. Pictures and notes end up in branches named `results-…`.
