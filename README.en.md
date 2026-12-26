# Togevy

<img src="images/github-banniere-en.jpg" width="100%" alt="Togevy. Together, every day.">

Together, every day. A photo, a mood, a little wave: your people see it, and nobody else. Twenty kinds of "Moments" to share in small private groups, as a couple, with friends or with family.

[Version française](README.md)

## Open it

**https://evolify-artefacts.github.io/togevy/**

Free. No account, no subscription, and **no need for Claude** or any other AI: a recent browser is enough.

To try it on your own, tap **Just look, with made-up friends**. This demo has four invented groups with simulated replies. None of it goes out on the network, and you can erase it in **Settings > Remove the demo**. The language switch is on the welcome screen.

## Install it like an app

You get an icon on your home screen and the app opens full screen. It's free, with no app store and no Claude.

- **iPhone**: open the link in Safari, then **Share > Add to Home Screen**.
- **Android**: open the link in Chrome, then **⋮ menu > Install app**.
- **Computer**: in Chrome or Edge, use the install icon at the right of the address bar.

**On iPhone, install Togevy before you create your profile.** The installed app keeps its data apart from Safari, so what you create in one doesn't show up in the other. If you've already started, use **Settings > Back up to a file**, then **Restore a backup** in the installed app.

## The widget

Inside the app, **Profile > Your widgets** lets you build widgets: a group or a person, what to show, a size, a style. They update inside the app, and each one opens full screen. An old tablet in the kitchen can become a frame for your group, as long as Togevy stays open on it.

**These are not widgets for your phone's home screen.** A web page isn't allowed to install those. That takes a native app, which is on the [roadmap](docs/FEUILLE-DE-ROUTE-APP-STORE.md) (in French).

**On a website**, the clickable square:

<img src="images/widget-carre.png" width="150" alt="Togevy square">

```html
<iframe src="https://evolify-artefacts.github.io/togevy/widget/" title="Togevy" style="width:170px;height:170px;border:0"></iframe>
```

or the whole app:

```html
<iframe src="https://evolify-artefacts.github.io/togevy/" title="Togevy" style="width:100%;height:760px;border:0;border-radius:24px" allow="clipboard-write; web-share; screen-wake-lock; geolocation; fullscreen"></iframe>
```

Embedded like this, the browser may isolate or clear the data. For a real group, use the direct link.

## Invite someone for real

1. Create a group, then choose how long the invite lasts, how many people can use it, and whether you approve each person.
2. Send the link, show the QR code or read out the ten-character code.
3. The other person opens the link, enters a first name and asks to join.
4. **Keep Togevy open**: the request reaches the device that created the invite, and only that one can answer. You accept, with or without past Moments.

After that, Moments travel from phone to phone when **two members have Togevy open at the same time**. Until then they wait on your device. There are no notifications when the app is closed. When it's open in the background, you get them if you allow it and your browser can show them.

A Moment set to last 24 hours or 7 days is erased from each device when time is up, or the next time it's opened. Someone removed from the group keeps what they already received, but gets nothing new.

On iPhone, a link you receive opens in Safari. If you've installed the app, open it and enter the code in **Groups > Join with a code** instead.

Content is encrypted before it leaves. The encryption is real, but no independent expert has checked it, so don't trust it with anything vital. Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and everything that's missing is in [docs/LIMITES.md](docs/LIMITES.md) (both in French).

## Make your own version

You don't need a GitHub account to use Togevy. For your own version, either **Code > Download ZIP** (no account) and upload it to any host, or, with a free GitHub account, copy the repository (**Fork**), then **Settings > Pages > Deploy from a branch > main > Save**. The address must start with `https://`, or phones won't be able to connect.

There's nothing to build. Edit the files by hand or with the AI of your choice. Remember to change the `SITE` address at the top of `js/lib.js` and the share image address in `index.html`.

## The images

<img src="images/ecran-1.jpg" width="180" alt="Togevy, screen 1"> <img src="images/ecran-2.jpg" width="180" alt="Togevy, screen 2"> <img src="images/ecran-3.jpg" width="180" alt="Togevy, screen 3"> <img src="images/ecran-4.jpg" width="180" alt="Togevy, screen 4">

<img src="images/ecran-5.jpg" width="180" alt="Togevy, screen 5"> <img src="images/ecran-6.jpg" width="180" alt="Togevy, screen 6"> <img src="images/ecran-7.jpg" width="180" alt="Togevy, screen 7"> <img src="images/ecran-8.jpg" width="180" alt="Togevy, screen 8">

In `images/`: the eight screenshots, the square cover, the clickable square, the banners, square and vertical visuals for social media, and ten App Store sized posters in `images/app-store/fr` and `images/app-store/en`. Those were prepared ahead of time: Togevy is not on the App Store. `thumb.png` is the link preview. The people shown are fictional.

## Where the data lives

Your profile, groups and pictures live in your browser and with the members of your groups. There is no Togevy server. Exchanges go through free public relays, which only receive encrypted content but do see your IP address and when messages are sent.

- Lose the device and you lose your profile and keys, unless you have a backup.
- The backup contains your keys and has no password: keep it private.
- In Safari without installing, iPhone can erase a site's data after seven days of use without coming back to it. Install the app and make a backup.
- The same identity on two devices doesn't sync between them.

## Files

- `index.html`, `css/`, `js/`: the app
- `js/store.js`: data and permissions; `js/sync.js`, `js/crypto.js` and `js/relay.js`: the link between phones; `js/demo.js`: the demo
- `brand/`, `icons/`: logo and icons
- `vendor/`: React, htm and the QR code generator
- `fonts/`: fonts
- `tools/`: tests and image tooling
- `docs/`, in French: [architecture](docs/ARCHITECTURE.md), [limits](docs/LIMITES.md), [roadmap](docs/FEUILLE-DE-ROUTE-APP-STORE.md), and the [Evolify listing](docs/FICHE-EVOLIFY.md) in both languages

## License

[MIT](LICENSE), © 2026 Evolify: you can use, change and share this app, even commercially, as long as you keep the license notice.

React, htm, the QR code generator and the fonts keep their own open licenses (`LICENSE-…` files in `vendor/` and `fonts/`).
