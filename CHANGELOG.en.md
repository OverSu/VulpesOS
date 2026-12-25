# Changelog — Vulpes OS

[Français](CHANGELOG.md)

Updates by date and platform. Within each group: Add, Change, Fix, Note, Test. Entries describe the state at their date; a fix in development requires an updated installed version.

<a id="2.7.0-prerelease.29"></a>

## 25/12/2026 · 2.7.0-prerelease.29 · Published release

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7.0-prerelease.29)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) Marketplace identifies apps that are already installed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Dismissing a notification clears its blue indicator.

### ![Android](https://img.shields.io/badge/Android-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) On Android, Vulpes can show device contacts and conversations when granted permission.

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) Pixel users can choose the Stable, Preview or Arctic OTA channel.

<a id="development-2026-12-25-shared"></a>

## 25/12/2026 · In development

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Pixel 3a: choose the Stable, Preview or Arctic update channel.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Development version: **2.7.0-prerelease.29-dev**. Published version: **2.7.0-prerelease.29**. Future prereleases follow the same numbering scheme.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Marketplace opens legacy privileged packages in web mode and provides private file storage for each app.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Receiving the same notification twice could leave the blue indicator visible after dismissal.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Archived apps that use vibration on a keypress, including Calculator, now accept input when vibration is unavailable.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Private tabs show available top sites and history, or a message when empty. (#193)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Marketplace: the navigation bar matches the footer behind Cancel and Install.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Marketplace: check the app on its listing and get a notification with the installation result.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Marketplace: Gaia-style offline screen.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Marketplace: the verification spinner appears after the button label.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Private browsing: the Home bar matches the purple tab.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Marketplace: listings show when the app is already installed.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Contributors in Device Information opens the Vulpes OS and Mozilla credits.

<a id="development-2026-12-25-sargo"></a>

## 25/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Settings now show user volume capacity separately from available space. (#190)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) USB sharing can reconnect and keeps automatic sleep from interrupting a transfer. (#188)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Gaia viewport now follows orientation changes again. (#185)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Downloads lists files copied over USB and opens images in Gallery. (#188)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Photos, videos and songs copied over USB appear in their media apps. (#188)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The wallpaper keeps its size when opening Recent Apps. (#200)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The fallback wake also restores touch input in Gaia. (#199)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Pressing Power while the screen is off requests a wake without toggling it back to sleep. (#192)

<a id="development-2026-12-25-host"></a>

## 25/12/2026 · In development

### ![Desktop and devices](https://img.shields.io/badge/Desktop%20and%20devices-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Webpage content remains visible behind the notification shade. (#194)

<a id="development-2026-12-23-sargo"></a>

## 23/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) Storage: the 2 to 43 GiB migration checks a copy of the Pixel’s data. (#190)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Rotation: Gaia resizes its window without an extra reposition. (#185)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) USB storage: the switch shows its status and the shared folder reports new files. (#188)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) MMS retries if the mobile connection fails before submission.

<a id="development-2026-12-23-shared"></a>

## 23/12/2026 · In development

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Messages: the multiline composer retains sentence capitalization after adding an attachment.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Home: resizing the grid on rotation no longer starts a scroll animation.

<a id="development-2026-12-22-shared"></a>

## 22/12/2026 · In development

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-287D58?style=flat-square) The new tab and history follow the light, dark or system theme. (#15)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) IPv4 and IPv6 addresses entered on the start page open the site.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The start page keeps the language selected in Gaia.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The keyboard ignores selections that extend outside the active editor.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The keyboard rejects truncated dictionaries during installation. (#27)

<a id="development-2026-12-22-host"></a>

## 22/12/2026 · In development

### ![Desktop and devices](https://img.shields.io/badge/Desktop%20and%20devices-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Quoted vCard labels can contain a semicolon.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Storage is recalculated when the clock is set back.

<a id="development-2026-12-22-sargo"></a>

## 22/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) SIM Manager shows the network name or falls back to the SIM provider. (#176)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Marketplace uses a black navigation bar. (#182)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Both Home screen scrollbars use the same colour. (#183)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Reopening the sound picker no longer duplicates its lists. (#178)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Gallery tracks small two-finger pinch movements. (#179)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The status bar stays visible and follows the current view colour in Camera, Gallery and Videos. (#180)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Reorder pinned pages in edit mode. (#186)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Pixel waits for a stable position before rotating. (#185)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) New Sargo images reserve 43 GiB for user data. (#190)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Files received over USB appear in Settings → Downloads. (#188)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Messages capitalizes the start of SMS sentences.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) MMS accepts contact numbers with spaces when sending.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) USB Storage shows its status below the switch. (#188)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Recent app previews retain their status bar indicators. (#191)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The notification shade stays above the Marketplace while closing. (#181)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Home search keeps the wallpaper framing when the keyboard opens. (#177)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The last history item scrolls clear of the browser controls. (#157)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The built-in Marketplace catalogue has a Back link on its inner pages. (#138)

<a id="development-2026-12-22-beatles"></a>

## 22/12/2026 · In development

### ![Nokia 2720 Flip](https://img.shields.io/badge/Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Hold Volume Down and press the red key to take a screenshot on Nokia 2720 Flip. (#52)

<a id="development-2026-12-21-android-contacts"></a>

## 21/12/2026 · In development

### ![Android](https://img.shields.io/badge/Android-26764a?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Create or edit an Android address book entry from Contacts.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Android SMS and MMS appear in one conversation. Send photos from Gaia using your Android messaging app.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) The launcher requests Android permissions on first launch.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Tap an incoming Vulpes SMS notification to open its conversation in Messages.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) See the contact and SIM in Android call history, return a call or compose a text.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Tap a downloaded MMS notification to find its photo in Messages.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Share a link or image from Android into a Messages draft.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Gallery shows the Android photos you allow. Pictures taken in Vulpes also appear in Android.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The list also refreshes after editing an open contact.

<a id="2.7-preview.28"></a>

## 21/12/2026 · 2.7-preview.28 · Published release

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.28)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Search preserves the Home screen columns and icon sizes. (#142)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The keyboard respects silent mode. (#174)

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) P28 prepares the Pixel for OTA updates starting with P29.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) MMS and Bluetooth do less work in standby. (#35)
- ![Test](https://img.shields.io/badge/Test-8250DF?style=flat-square) P27 → P28 tested on a Pixel 3a with user data preserved.

<a id="development-2026-12-21-sargo"></a>

## 21/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) P28 prepares the Pixel 3a for its first over-the-air system update in P29.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Keyboard vibration pauses in silent mode and follows your keyboard preference again when you leave it. (#174)

<a id="development-2026-12-18-sargo"></a>

## 18/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Opening Search keeps the Home screen icon size and column count. (#142)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The search bar on the classic Home screen opens system search. (#143)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The mobile signal icon sits to the left of Wi-Fi, including when there is no SIM. (#144)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Automatic time uses the Vulpes server when the modem cannot supply the time. (#145)

<a id="development-2026-12-17-sargo"></a>

## 17/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The keyboard opens when entering a word in the personal dictionary. (#146)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Fingerprint setup waits for the sensor to become available after unlocking. (#147)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The emergency keypad routes emergency numbers to the modem without requiring a SIM. (#163)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) SIM security can enter the PIN and change the PIN lock. (#164)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) SIM PIN and PUK fields fit the screen and accept only digits from 0 to 9. (#164)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The status bar shows signal strength and the mobile data network type. (#165)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Usage shows mobile and Wi-Fi totals since startup. (#166)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Pixel mobile data uses one modem port. Reconnection after airplane mode is still under test. (#170)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Holding the mobile data shortcut opens Cellular & Data. (#171)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Home bar matches the translucent black background when editing Home icons. (#172)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Airplane mode waits for confirmation from the modem before changing state. (#173)

<a id="development-2026-12-15-sargo"></a>

## 15/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Marketplace catalogue remains visible behind the notification shade. (#167)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) You can choose a ringtone in Settings → Sound. (#168)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Deleting a call from the call log works on the first attempt. (#169)

<a id="development-2026-12-13-sargo"></a>

## 13/12/2026 · In development

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-287D54?style=flat-square) Pixel vibrates each time an NFC tag is presented again. (#153)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Pixel retries an offline update check when connectivity returns. (#148)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Pinch a photo in Gallery to zoom in and out. (#149)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Find My Device can query the Pixel GPS even when web geolocation is unavailable. (#150)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Google recognizes the Vulpes mobile browser again. (#151)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The stopwatch shows one lap per tap. (#152)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The NFC switch appears below Geolocation in Pixel Settings. (#153)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The home screen scrollbar track stays transparent. (#154)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The commit date comes from the source revision packaged in the image. (#155)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Pixel tells Gaia when the hardware detects a charger connection. (#156)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The browser start page matches the light grey navigation bar. The last history entry is reachable. (#157)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The home screen app list allows edge bounce at the top and bottom. (#158)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Foreground Marketplace apps can receive accelerometer readings on the Pixel. (#159)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Settings loads its secondary labels when opened. (#160)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Use the pencil and trash buttons to rename or remove a pinned website. (#161)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Gaia keyboard opens in text fields in Marketplace apps. (#162)

<a id="2.7-preview.27"></a>

## 13/12/2026 · 2.7-preview.27 · Pixel 3a image published

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.27)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) The Gaia keyboard can switch between letters and emoji.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Gaia keyboard: optional layouts can be installed offline. The switch key cycles through enabled keyboards and remembers the last typing layout.
- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) Emoji within each category follow the Android AOSP keyboard order.
- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) Email now signs new messages with “Sent from Vulpes OS” by default.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Press and hold a notification shade shortcut to open its settings. A short tap keeps its usual action.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The new tab and private browsing buttons stay in place when opening Recent Apps.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Gallery: spread two fingers to zoom in and pinch to zoom out, including on small MMS photos.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Messages: open and save photos from sent and received MMS in Gallery. The SMIL presentation is hidden from the attachment list.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Messages: open a conversation or compose a message even when the legacy contact index is incomplete.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The browser start page shows recently visited pages again. Swiping across its search field keeps the keyboard closed. (#135, #136)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Recent app previews preserve their aspect ratio and show the window edges. (#133)
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) When the notification shade reaches 90% open, the navigation bar turns dark gray and the Home button turns white. Below that threshold, the previous colors return. In landscape, the home screen adjusts its icon columns to the available width.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Gaia apps can style their navigation bar independently of the header. The Home button adjusts its contrast and keeps a single outline in pinned sites.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The notification shade and app grid stop at their upper edge when dragged.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Calendar’s sync and reminder menus show their title above the options. (#115)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Cut the Rope pauses its audio on Home or screen lock and resumes when you return to the game. (#100)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The status bar follows the app’s declared theme colour, including in Settings. (#76)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The browser offers page pinning when the setting is missing. The dialog uses the cached preview, and pinned cards handle missing theme colours. A site pinned as an app shows its favicon on the home screen and opens in a new Vulpes browser tab. The menu stays within reach when opening the site, and the confirmation banner leaves the page visible. (#111)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Cancel label is centered in the power menu. (#110)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Tapping the passcode dots now targets the numeric field directly when setting up the screen lock. (#118)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Photo and video previews resume after switching apps, including when geolocation is unavailable. (#119)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The address bar preserves private mode when opening a result. Private visits stay out of Gaia history. (#121)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Settings list shows Firefox Accounts availability in the selected language. The panel retains its Gaia layout. (#127)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Home search reserves space for the Home button when the Gaia keyboard opens on a touchscreen. The Home bar turns grey with a white ring while typing. (#125)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Third-party apps use a black Home bar with a white ring. (#130)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Recent Apps cards show their app icons. New Tab and Private Tab sit in their own row above the Home bar, which stays in place when opening a tab. (#128, #129)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Camera and Clock use a black Home bar with a white ring.

### ![Tundra / Pixel 3a](https://img.shields.io/badge/Tundra%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) A quick swipe from the handle to the padlock now registers when you lift your finger.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The lock screen follows the Pixel’s orientation, including when waking in landscape. Swipe the handle to the padlock to unlock.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Pixel guides you through fingerprint capture after you name the finger (RAM trial).
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The fingerprint unlock switch becomes available after the first fingerprint is saved.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) With fingerprint lock enabled, swiping the padlock alone no longer opens the Pixel.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) With fingerprint unlock enabled, the Settings fingerprint icon appears inside the white circle in place of the slider.
- ![Change](https://img.shields.io/badge/Change-0366D6?style=flat-square) Enabling fingerprint unlock requires a four-digit backup passcode. “Use passcode” opens the lock screen keypad. The slider stays hidden during the transition to Home.
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Each fingerprint can be removed individually in Settings → Screen lock.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The fingerprint reader becomes ready sooner when the Pixel locks.
- ![Test](https://img.shields.io/badge/Test-8250DF?style=flat-square) The Pixel 3a detects NFC tags.
- ![Test](https://img.shields.io/badge/Test-8250DF?style=flat-square) Camera flash and flashlight confirmed on the Pixel 3a.
- ![Test](https://img.shields.io/badge/Test-8250DF?style=flat-square) The Qualcomm hardware decoder handles 720p H.264. The Video app still uses software decoding.
- ![Fix](https://img.shields.io/badge/Fix-B91C1C?style=flat-square) MMS: kept LTE connected during transfers and fixed the legacy Orange France profile on Pixel, attachment filenames and download notifications without an expiry date. The modem can pass incoming MMS notifications to Tundra, and Gaia identifies the photo presentation in outgoing messages.
- ![Fix](https://img.shields.io/badge/Fix-B91C1C?style=flat-square) Mobile data: the Pixel can connect to the internet with Wi-Fi off.
- ![Fix](https://img.shields.io/badge/Fix-B91C1C?style=flat-square) The Pixel boot check waits for the modem to respond before confirming startup.
- ![Fix](https://img.shields.io/badge/Fix-B91C1C?style=flat-square) The caret follows the reply line in Email. Pixel RAM trials retain their clock checkpoint between boots.
- ![Fix](https://img.shields.io/badge/Fix-B91C1C?style=flat-square) The text caret stays visible from the first tap when the Gaia keyboard opens.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Automatic brightness now handles the first light sensor reading at startup. After a report of screen flicker, Preview 27 booted into RAM with the home screen visible. Testing on the Pixel 3a confirmed that the screen stopped flickering after this restart.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) With no SIM inserted, the Pixel shows the Gaia status icon and an emergency-calls-only message on the lock screen. Airplane mode keeps its own indicator. (#137)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) On Pixel, high-accuracy requests wait for a satellite fix. An IP estimate could previously place the phone in the wrong town.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Pixel GPS can reach its assistance servers from Tundra.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Automatic brightness uses the light sensor. The notification shade shows mobile data controls and usage since startup. (#132, #134)
- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) Pixel 3a checks for updates daily by default. A notification for each new version opens Software Updates in Settings. Original update labels use Gaia translations, and the result appears in the standard Settings status row. On the experimental channel, Settings shows update availability, download status and reasons an update cannot proceed. Installation and rollback are under test.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) On Pixel, Gaia uses the editor selection to draw the insertion caret. The caret stays aligned when typing into an empty field. Verified in Messages and the address bar on Pixel 3a. (#109)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) In airplane mode, Cellular & Data shows disabled Gaia switches. They become available again when the modem confirms its state. (#126)

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) On Desktop, airplane mode applies inside the emulator. Cellular & Data shows airplane mode or the absence of a SIM. (#126)

### ![Desktop / Pixel 3a](https://img.shields.io/badge/Desktop%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-B91C1C?style=flat-square) Email can receive IMAP mail and send SMTP mail over TLS again. Reading and replying were verified on Pixel 3a.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The location test honours the permission granted in Gaia and distinguishes a missing fix from a denial.
- ![Add](https://img.shields.io/badge/Add-52677D?style=flat-square) Find My Device: on-demand local position check in Settings, including accuracy in metres and feedback when location is disabled.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Firefox Account shows the signed-in account. Firefox Sync reports progress, the result and the last sync time using Gaia Settings text styles.
- ![Add](https://img.shields.io/badge/Add-52677D?style=flat-square) Settings opens Mozilla account sign-in and offers sync for the Gecko profile.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Links requesting a new tab open in Vulpes Browser. Scripted web pop-ups stay inside Vulpes. (#97)
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The browser requests mobile pages. Google and Google Images fit the screen width.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Home bar chevron hides the Gaia keyboard and keeps the text being edited.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) PNG screenshots include the visible browser and Home bar at the window’s pixel density. (#124)

<a id="2.7-preview.26"></a>

## 01/12/2026 · 2.7-preview.26

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

**Gecko 161.0 on desktop, Android and Pixel 3a · Tundra 0.2.0 on Pixel**

The Linux desktop and Pixel 3a move from Gecko 156.0.1 to **161.0**. On the Pixel, **Tundra 0.2.0** reduces wakeups in standby. Battery-life gains still need measuring. The Home bar follows the active app’s colours and stays hidden during startup and shutdown. The Android APK also moves to **GeckoView 161.0**. All three editions share **Gaia 2.7.0**.

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Alarms](https://img.shields.io/badge/Alarms-475569?style=flat-square) Cancelled alarms no longer ring if they were already queued.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Alarms](https://img.shields.io/badge/Alarms-475569?style=flat-square) Alarms handle failed saves and clocks moving backwards more reliably.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Alarms](https://img.shields.io/badge/Alarms-475569?style=flat-square) The timer stops when there are no alarms left.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) In Settings, the orange Gaia wallpaper is back and the blue Vulpes wallpaper appears only once.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Marketplace has its round icon back.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Settings links now open Vulpes support, the source code and the Marketplace privacy notice.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The wallpaper stays the same size when you open or close the notification shade.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Help and privacy links in Settings open the Vulpes pages in your selected language (English or French).

### ![Desktop / Pixel 3a](https://img.shields.io/badge/Desktop%20/%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Contacts](https://img.shields.io/badge/Contacts-475569?style=flat-square) Importing a vCard now keeps addresses, websites, organisations, notes and preferred numbers.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) Marketplace skips unreadable packages at startup.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) If an update is damaged, the installed app stays available.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Home bar stays hidden during startup, shutdown and restart.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The startup screen keeps the same blue background.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The tap target is centred on the Home button.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) In the power menu, the Home bar blends into the grey footer and leaves Cancel within reach.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) In Videos, the Camera button opens video mode directly.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) Calendar lists each option on its own line.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The empty row at the bottom of the home screen is gone.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The Home button no longer covers the notification shade.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) The browser shows the site icon after a redirect on the same domain.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) Tap outside a text field to dismiss the keyboard.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Screenshots](https://img.shields.io/badge/Screenshots-475569?style=flat-square) Text and icons are sharper in PNG screenshots.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) The Home bar matches the open app’s colours.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) The bar stays transparent in recent apps and on the way back to Home.
- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) The bar is hidden on the lock screen so you can swipe to unlock.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) After unlocking, hold the Home button with the mouse to open recent apps.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) Recent apps stay open when you release the mouse.
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) Gaia boots on Gecko 161.0 and keeps settings after restart.
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) Browsing and returning Home work.
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) The camera preview still stalls at the permission prompt.

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) After Wi-Fi is switched back on, the list shows the latest scan results.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) The signal indicator updates when signal strength is no longer available.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Standby](https://img.shields.io/badge/Standby-475569?style=flat-square) Gaia enters standby when the screen turns off.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Standby](https://img.shields.io/badge/Standby-475569?style=flat-square) The hardware buttons no longer wake the idle Pixel every second.
- ![Note](https://img.shields.io/badge/Note-52677D?style=flat-square) ![Battery life](https://img.shields.io/badge/Battery%20life-475569?style=flat-square) Battery life in airplane mode still needs measuring on the test Pixel (#35).
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) Gaia boots from RAM on ARM64 Gecko 161.0.
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) P26 was flashed and verified on slot A. The phone kept its data.
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) The call screen check failed.
- ![Test](https://img.shields.io/badge/Test-52677D?style=flat-square) The camera still needs testing on the Pixel.

### ![Pixel 3a / Nokia 2720 Flip](https://img.shields.io/badge/Pixel%203a%20/%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-52677D?style=flat-square) Pixel and Nokia share Tundra 0.2.0. Each model keeps its own hardware adaptation version.

<a id="2.7-preview.25"></a>

## 28/11/2026 · 2.7-preview.25

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

> **VULPES UPDATES KEEP YOUR DATA.** On Pixel 3a, updating from corrected P24 preserves apps, settings and files. A full first installation erases the phone.

Download the Android APK, Linux x86_64 desktop archive or Pixel 3a image. On Linux, extract the archive and run `./run.sh`.

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) Installation messages and buttons use the Gaia text scale.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wallpaper](https://img.shields.io/badge/Wallpaper-475569?style=flat-square) Stock wallpapers keep their order when rebuilding Gaia.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Languages](https://img.shields.io/badge/Languages-475569?style=flat-square) Keyboard language names show the missing characters.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Languages](https://img.shields.io/badge/Languages-475569?style=flat-square) In Greek, the lock screen clock keeps its font.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) The catalogue reopens after you close it.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) When offline, Cancel dismisses the confirmation.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) The catalogue remembers your language when you return.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Battery](https://img.shields.io/badge/Battery-475569?style=flat-square) The low-battery banner background fills its bounds without tiling.

### ![Desktop / Pixel 3a](https://img.shields.io/badge/Desktop%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) Edit and Delete clear the Home button.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Contacts](https://img.shields.io/badge/Contacts-475569?style=flat-square) One vCard file can import several contacts.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Contacts](https://img.shields.io/badge/Contacts-475569?style=flat-square) Import keeps structured names, grouped fields and phone number types.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Contacts](https://img.shields.io/badge/Contacts-475569?style=flat-square) Contacts rejects incomplete files before importing.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) Notifications keep a fallback icon when an app supplies an invalid icon or mixes scalable and numbered sizes.

### ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) Connecting remains visible while scanning for networks.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![APN](https://img.shields.io/badge/APN-475569?style=flat-square) Back returns to the previous mobile network panel.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Contacts](https://img.shields.io/badge/Contacts-475569?style=flat-square) Import a single-contact vCard from Downloads within Contacts.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) The shutter turns round again after recording a video.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Ringtones](https://img.shields.io/badge/Ringtones-475569?style=flat-square) Back returns to Sound settings.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) The Settings switch turns the radio off and on again.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Phone](https://img.shields.io/badge/Phone-475569?style=flat-square) Dial `*#06#` to display the Pixel’s IMEI.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) Links open the requested page.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) Returning to the home screen pauses playback.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) The active network stays visible even when many networks are nearby.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) The Pixel reconnects using the network’s saved settings.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi-Fi-475569?style=flat-square) The IP address stays visible even when the link speed is unknown.

<a id="2.7-preview.24"></a>

## 04/11/2026: 2.7-preview.24

![Published · experimental Sargo image](https://img.shields.io/badge/Release-experimental-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![System](https://img.shields.io/badge/System-475569?style=flat-square) : Gaia shutdown animation now shows three blue rings without a background logo.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Preview](https://img.shields.io/badge/Preview-475569?style=flat-square) : Preview 24 APK.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Source](https://img.shields.io/badge/Source-475569?style=flat-square) : Desktop and Gaia source published in the repository; launch with `./run.sh`.

### ![Pixel 3a / Sargo](https://img.shields.io/badge/Pixel%203a%20%2F%20Sargo-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Experimental image](https://img.shields.io/badge/Experimental%20image-475569?style=flat-square) : Native package available. Flashing fully erases `userdata`; boot is not qualified.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.24)

<a id="2.7-preview.23"></a>

## 27/10/2026: 2.7-preview.23 — built, not published

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : End-of-page spacing, icon editing and web pinning improved.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Hiding on focus changes and first-tap search input corrected.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Selectors, shortcuts, permissions and battery estimates improved.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Catalogue return restored; unsupported privileged apps now show a clear message.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Photo/video switching and viewfinder recovery improved; hardware qualification remains.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![System](https://img.shields.io/badge/System-475569?style=flat-square) : Gaia screenshots added and shutdown animation no longer has an overlaid logo.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : APK installed and launched on Android 16 (API 36); Gaia reached its lock screen. Unlocking and app flows remain to be qualified.

### ![Pixel 3a / Sargo](https://img.shields.io/badge/Pixel%203a%20%2F%20Sargo-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Boot waits and checks reduced; battery standby qualification remains in progress.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Testing](https://img.shields.io/badge/Testing-475569?style=flat-square) : System image and RAM boot built and verified; transfer to the Pixel awaits reconnection.

**Limitations:** Nothing was published to Forgejo; reconnect the Pixel for RAM-boot qualification.

<a id="2.7-preview.22"></a>

## 23/10/2026 : 2.7-preview.22

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Sharing](https://img.shields.io/badge/Sharing-475569?style=flat-square) : Browser Share offers Messages and Email; the keyboard hides so the chooser remains accessible.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Web input](https://img.shields.io/badge/Web%20input-475569?style=flat-square) : Focus is restored for fields and dropdowns in the desktop browser.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : First-click input, typing, selectors and sharing to a Messages draft checked on desktop.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Update](https://img.shields.io/badge/Update-475569?style=flat-square) : Preview 22 APK built with shared Gaia fixes and an incremented Android version.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : GeckoView logs a session-restore message on the emulator first launch; Gaia still reaches Home without crashing.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Preview 21 installation and upgrade to Preview 22 succeeded in Android 11 emulation; Gaia reached Home. Reported phones still need qualification, including Pixel 4.

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Initial offline T9 input using Gaia dictionaries. Physical keyboard qualification is still needed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Wi-Fi, reconnection and airplane-mode cycle checked in a RAM session; Gaia controls follow hardware state.


### ![Pixel 3a / Sargo](https://img.shields.io/badge/Pixel%203a%20%2F%20Sargo-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Native image](https://img.shields.io/badge/Native%20image-475569?style=flat-square) : Experimental Preview 22 package for Pixel 3a Sargo added to this release. Fastboot wrote the planned partitions and rebooted the phone; Gaia startup is not yet confirmed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Data wipe](https://img.shields.io/badge/Data%20wipe-475569?style=flat-square) : Flashing completely erases `userdata`, including the old OS, files, apps and settings. Back up before installation.

<a id="development-2026-10-26-sargo-startup"></a>

## 26/10/2026 : Sargo startup and battery life — in development

### ![Tundra / Pixel 3a](https://img.shields.io/badge/Tundra%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Boot no longer rereads the 3 GiB system image to calculate SHA-256. Provenance remains checked during preparation; boot checks file type and size before mounting read-only. The HAL wait is capped at 8 seconds.
- ![Change](https://img.shields.io/badge/Change-64748?style=flat-square) ![Display](https://img.shields.io/badge/Display-475569?style=flat-square) : Gaia startup no longer waits for the network login barrier.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Battery life](https://img.shields.io/badge/Battery%20life-475569?style=flat-square) : Tundra waits for HAL initialization to finish, then enables Qualcomm low-power states. RAM boot v23 confirms `sleep_disabled=N`; CPU0 spent 3.6–4.0 seconds in C3 over 5.2-second samples.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Qualification](https://img.shields.io/badge/Qualification-475569?style=flat-square) : Private v23 image booted in RAM without partition writes. Gaia process profiling and a longer unplugged measurement remain.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Screen off](https://img.shields.io/badge/Screen%20off-475569?style=flat-square) : With the backlight off in RAM, `Isolated Web Co` still used 21%, `crtc_commit` 13% and Firefox 10% of one core. Battery was 29.5 °C and CPU around 38 °C; the phone was plugged in, so discharge rate was not measured.

<a id="development-2026-10-20-web-nokia"></a>

## 20/10/2026 : Fixes being prepared for Preview 22

### ![All Platforms](https://img.shields.io/badge/All%20platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Share opens the Messages or Email chooser. The keyboard no longer covers this menu.

### ![Desktop / Tundra](https://img.shields.io/badge/Desktop%20%2F%20Tundra-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Web dropdowns regain the focus needed to open.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Input](https://img.shields.io/badge/Input-475569?style=flat-square) : First-click input, web fields, selectors and sharing to a Messages draft checked on desktop. Pixel retesting remains pending.

### ![Android / APK](https://img.shields.io/badge/APK-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Preview 20 to Preview 21 upgrade succeeded in Android 11 emulation. The reported Pixel 4 installation failure still needs diagnosis.

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-13A37D?style=flat-square) ![T9 keyboard](https://img.shields.io/badge/T9%20keyboard-475569?style=flat-square) : Initial offline Nokia implementation using all 42 Gaia dictionaries. Physical qualification remains pending with the flip open.
- ![Change](https://img.shields.io/badge/Change-52748B?style=flat-square) ![Development](https://img.shields.io/badge/Development-475569?style=flat-square) : The launcher now synchronizes the complete shared Gaia payload while keeping phone data.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Airplane mode](https://img.shields.io/badge/Airplane%20mode-475569?style=flat-square) : Gaia now turns the Nokia modem off and back on. Stale network states no longer cancel airplane mode.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Nokia phone-mode startup now exposes the Wi-Fi broker to Gaia. Network scanning, radio toggle, saved-network reconnection and HTTPS access passed in a RAM session.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) : Web dropdown selection with the OK key still needs correction and qualification.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Wi-Fi and reconnection, volume with Gaia indicator, brightness and vibration stop checked on Nokia. SIM recognized and LTE registration observed.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Nokia airplane-mode cycle verified: radios and Wi-Fi off, then back on with LTE registration restored.
- ![Test](https://img.shields.io/badge/Test-6B7280?style=flat-square) ![Media](https://img.shields.io/badge/Media-475569?style=flat-square) : Each RAM launch copies a test Ogg track and WebM video into Music and Video; both files are readable by the Gaia apps.

<a id="development-2026-10-18-nokia-radio-timeout"></a>

## 18/10/2026 : Nokia network timeouts

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Phone](https://img.shields.io/badge/Phone-475569?style=flat-square) : Shorter call-status wait when the modem stops responding; identical unanswered requests no longer accumulate. Clearer error message.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : The cause of modem stalls and a new real call still need verification.

<a id="development-2026-10-18-forgejo-fixes"></a>

## 18/10/2026 : Forgejo fixes — in development

### ![All Platforms](https://img.shields.io/badge/All%20platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Gallery](https://img.shields.io/badge/Gallery-475569?style=flat-square) : Corrected photo orientation, sharing to Messages or Email, and the empty gallery background.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Languages](https://img.shields.io/badge/Languages-475569?style=flat-square) : Language changes no longer revert to an earlier selection. Added missing characters in language names.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Connected the FFAA Install button for packaged apps, with confirmation before installation.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Customization](https://img.shields.io/badge/Customization-475569?style=flat-square) : Gaia wallpapers now use their higher-resolution originals.

### ![Desktop / Tundra](https://img.shields.io/badge/Desktop%20%2F%20Tundra-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Gaia keyboard input in Marketplace search, including after web navigation.

### ![Tundra / Pixel 3a](https://img.shields.io/badge/Tundra%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Battery](https://img.shields.io/badge/Battery-475569?style=flat-square) : Reduced hardware communication overhead while idle; day-long battery testing is still needed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Video recording is accessible and playable; flash controls follow the sensor’s actual capabilities.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Date and time](https://img.shields.io/badge/Date%20and%20time-475569?style=flat-square) : Time survives a reboot even when the hardware clock is incorrect.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Vibration](https://img.shields.io/badge/Vibration-475569?style=flat-square) : Corrected vibration start and stop.
- ![Test](https://img.shields.io/badge/Test-8B5CF6?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Verified a 12 MP photo, front/rear switching and playback of a short video on Pixel.

### ![All Platforms — Tests](https://img.shields.io/badge/Test%20status-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Validation](https://img.shields.io/badge/Validation-475569?style=flat-square) : Unreleased fixes. Motorola-specific issues, long-term battery use, video audio and wake behavior still need qualification. Full OTA updates and hosted FFAA apps remain unfinished.

<a id="development-2026-10-18-nokia-settings-keypad"></a>

## 18/10/2026 : Nokia Settings navigation

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Airplane mode and Geolocation are reachable with Up/Down. OK activates Gaia switches and checkboxes; disabled controls remain skipped.

<a id="development-2026-10-18-nokia-fluidity"></a>

## 18/10/2026 : Nokia 2720 Flip responsiveness

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Performance](https://img.shields.io/badge/Performance-475569?style=flat-square) : Lighter hardware communication reduces CPU load, leaving more room for the interface.

<a id="development-2026-10-18-nokia-wifi"></a>

## 18/10/2026 : Nokia 2720 Flip Wi-Fi

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-238636?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Find networks, switch Wi-Fi on or off and connect from Gaia Settings. Saved networks can be reused without entering their password again.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Browser Internet access and reconnection after switching Wi-Fi off. The displayed status follows reconnections.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Open and WPA/WPA2 Personal networks are supported. Enterprise networks, WPS and hotspot sharing still need integration on the Nokia.

### ![Shared fixes](https://img.shields.io/badge/PC%20%2F%20APK%20%2F%20Tundra-475569?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Wi-Fi results remain visible when a signal update arrives before the list. Saved networks that are not detected are marked out of range.

<a id="development-2026-10-18-nokia-browser-keypad"></a>

## 18/10/2026 : Nokia 2720 Flip keypad browsing

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Press Up then OK to access the address bar, type with the keypad and submit. Back closes address entry; Down returns to page content. The bar remains reachable on web pages and network error pages.

<a id="development-2026-10-18-nokia-appearance-privacy"></a>

## 18/10/2026 : Nokia customization and privacy

### ![All Platforms](https://img.shields.io/badge/All%20platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Tracking protection enabled by default; introductory popup no longer shown on launch.

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Cover screen](https://img.shields.io/badge/Cover%20screen-475569?style=flat-square) : Added red, orange, purple, cyan, turquoise and grey.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Decorative transitions are nearly instant on Nokia; loading animations remain active.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Cover screen](https://img.shields.io/badge/Cover%20screen-475569?style=flat-square) : Custom text saves after typing without leaving the field.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : The status bar uses the same dimming as the home background.

<a id="development-2026-10-18-nokia-closed-start"></a>

## 18/10/2026 : Nokia 2720 Flip lid and keys

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : The dedicated key opens and closes the Gaia notification tray.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Display](https://img.shields.io/badge/Display-475569?style=flat-square) : The cover display is activated when starting with the phone closed, without opening the lid first.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Volume](https://img.shields.io/badge/Volume-475569?style=flat-square) : Volume keys remain usable with the lid closed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Keypad](https://img.shields.io/badge/Keypad-475569?style=flat-square) : The assistance and headset keys, and the long-press power menu, still need integration.

<a id="development-2026-10-18-nokia-hardware"></a>

## 18/10/2026 : Nokia 2720 Flip hardware controls

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Volume](https://img.shields.io/badge/Volume-475569?style=flat-square) : Side keys connected to the Gaia volume panel and native phone volume.
- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Display](https://img.shields.io/badge/Display-475569?style=flat-square) : Brightness control now adjusts the screen backlight.
- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Vibration](https://img.shields.io/badge/Vibration-475569?style=flat-square) : Short vibration patterns with automatic stop and cancellation.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Volume](https://img.shields.io/badge/Volume-475569?style=flat-square) : Gaia starts with the phone’s actual volume level.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : A fixed-focus 2 MP rear camera has been identified. Connecting it to Vulpes remains in progress.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Volume, Gaia panel, brightness and vibration stop checked on the Nokia. No new flash or APK published.

<a id="development-2026-10-18-nokia-build"></a>

## 18/10/2026 : Experimental Nokia 2720 Flip build

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Build](https://img.shields.io/badge/Build-475569?style=flat-square) : First private boot package built with Gecko 156.0.1 and shared Gaia.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Prototype files now survive a Nokia reboot.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Validation](https://img.shields.io/badge/Validation-475569?style=flat-square) : Unsigned image, not yet boot-tested or qualified for flashing. The phone still relies on its installed hardware services; no standalone ROM published.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Build](https://img.shields.io/badge/Build-475569?style=flat-square) : Image format, archives and fallback logic checked locally. Gaia and network verified from the new persistent location.

<a id="development-2026-10-18-nokia-phone"></a>

## 18/10/2026 : In development — Nokia 2720 Flip

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Cover screen](https://img.shields.io/badge/Cover%20screen-475569?style=flat-square) : Custom text and title/battery colours in Display settings, with a preview.
- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Phone](https://img.shields.io/badge/Phone-475569?style=flat-square) : Calls and simple SMS connected to the Gaia applications.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Flip](https://img.shields.io/badge/Flip-475569?style=flat-square) : Displays and keypad backlight corrected when opening and closing; operation confirmed on the phone.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Radio reconnections are spaced out after errors to avoid a retry loop.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keys](https://img.shields.io/badge/Keys-475569?style=flat-square) : Red key connected to Gaia’s Hang up button and return to Home.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Prototype](https://img.shields.io/badge/Prototype-475569?style=flat-square) : Temporary session on the existing KaiOS hardware stack; no standalone image or new release. Long-term reliability still needs testing.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Communications](https://img.shields.io/badge/Communications-475569?style=flat-square) : Call, two-way voice audio and SMS confirmed by the Nokia owner.

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Calls](https://img.shields.io/badge/Calls-475569?style=flat-square) : Repeated presses of Call no longer send multiple requests while connecting. An audio error no longer blocks the call screen.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Compact mode](https://img.shields.io/badge/Compact%20mode-475569?style=flat-square) : Phone keypad, Call button and tabs fit small screens without overlap.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Shared resources synchronized; no new APK compiled.

<a id="development-2026-10-17-nokia-cover"></a>

## 17/10/2026 : In development — Nokia 2720 Flip

### ![Tundra / Nokia 2720 Flip](https://img.shields.io/badge/Tundra%20%2F%20Nokia%202720%20Flip-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Flip](https://img.shields.io/badge/Flip-475569?style=flat-square) : Inner display power management when closing and reopening the phone, under hardware validation.
- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Cover display](https://img.shields.io/badge/Cover%20display-475569?style=flat-square) : Clock, date, operator and battery; turns off after 15 seconds.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Prototype](https://img.shields.io/badge/Prototype-475569?style=flat-square) : Temporary trial only. Physical flip behavior and battery life still need validation; no new image published.

<a id="2.7-preview.21-sargo.1"></a>

## 15/10/2026 : 2.7-preview.21-sargo.1

![Experimental image published](https://img.shields.io/badge/Experimental%20image%20published-75658A?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Full Pixel 3a package available with installer, FR/EN instructions and checksums. Unlocked bootloader required; installation erases data.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Includes fixes for DuckDuckGo search, keyboard submission and web page rendering.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Experimental](https://img.shields.io/badge/Experimental-475569?style=flat-square) : The exact public binary still needs a hardware boot test. Calls, audio, suspend and battery life need validation; provenance limitations are detailed in the release.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Sources](https://img.shields.io/badge/Sources-475569?style=flat-square) : Vulpes sources and collected upstream sources attached. Complete correspondence for some components remains to be established.

[Download and instructions](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.21-sargo.1)

<a id="development-2026-10-14-browser"></a>

## 14/10/2026 : Browser and video

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Search](https://img.shields.io/badge/Search-475569?style=flat-square) : DuckDuckGo becomes the default search engine. Explicit engine choices are preserved.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : The address bar reopens the keyboard on the first tap, even after dismissal.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Submitting from the keyboard now closes it before displaying the page, without freezing the interface.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Microphone permission uses the Gaia panel instead of a separate Firefox window.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : DuckDuckGo navigation and return to Home checked in the test profile.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Shared resources updated; no new APK distributed for these fixes.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Gaia edge gesture zones no longer hide web pages on the Pixel’s narrow screen.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Microphone permission appears inside Gaia to start video recording.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Validation](https://img.shields.io/badge/Validation-475569?style=flat-square) : Flicker cleared after a cold restart; search results and a direct address visually checked on the Pixel. Video audio quality still needs listening tests; no new release published.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Navigation and video](https://img.shields.io/badge/Navigation%20and%20video-475569?style=flat-square) : Search, keyboard, return to Home and a short playable video with thumbnail checked on the Pixel in RAM without the debugger. Permission buttons remain accessible above Home.

### ![Web](https://img.shields.io/badge/Web-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Pixel 3a](https://img.shields.io/badge/Pixel%203a-475569?style=flat-square) : FR/EN compatibility page updated: standalone installation, Bluetooth, video, browser and remaining feature limitations. Public image still in preparation.

<a id="2.7-preview.21"></a>

## 14/10/2026 : 2.7-preview.21

![APK published](https://img.shields.io/badge/APK%20published-2F855A?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Appearance](https://img.shields.io/badge/Appearance-475569?style=flat-square) : Unavailable-feature messages are easier to read in light and dark themes.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Call history](https://img.shields.io/badge/Call%20history-475569?style=flat-square) : Contact names now appear when the call history first loads.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Additional dictionaries available offline; improved Gaia keyboard activation and recovery. Verification on affected devices is still needed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Storage panels restored. A loading error no longer locks the other menus.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-2F855A?style=flat-square) ![Android data](https://img.shields.io/badge/Android%20data-475569?style=flat-square) : Read Android contacts, SMS and call history in Gaia after granting access. Existing local Vulpes data is preserved.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Return to Vulpes without a persistent white overlay; a closed catalogue can be reopened.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : The reported blank keyboard still needs reproduction on the affected devices.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Android data](https://img.shields.io/badge/Android%20data-475569?style=flat-square) : First, read-only integration, excluding MMS. Sending and editing Android records use Android apps; new Gaia contacts stay local. SMS and call log access depend on ROM and installer permissions. Tested on Android 9; other versions need verification.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Boot](https://img.shields.io/badge/Boot-475569?style=flat-square) : Smaller boot image; fixed the black screen at startup on Pixel 3a.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Shared Gaia fixes are included in full installation images and boot updates.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Testing](https://img.shields.io/badge/Testing-475569?style=flat-square) : Calls, audio, SMS/MMS, camera, automatic time and battery life still need testing on this installation.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Full installation and reboots verified on Pixel 3a; personal data restored. Image not yet published.

<a id="2.7-preview.20"></a>

## 13/10/2026 : 2.7-preview.20

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Video mode, with thumbnails and playback in Gallery and Video.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Improvements to settings, appearance, pickers, keyboard, contacts and media.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : More reliable camera switching, shutdown and resume.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Services](https://img.shields.io/badge/Services-475569?style=flat-square) : Mozilla Account, Sync, remote location, extensions and USB transfer remain incomplete.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Release](https://img.shields.io/badge/Release-475569?style=flat-square) : Preview 20 APK available.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Compatibility](https://img.shields.io/badge/Compatibility-475569?style=flat-square) : Calls and SMS use Android. This Preview has not yet been validated in use on Android.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Preview runs at around 16 frames per second.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Updates to Wi-Fi, Bluetooth, calls, SMS/MMS and network settings.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Audio](https://img.shields.io/badge/Audio-475569?style=flat-square) : Video sound and two-way call audio still need separate testing.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Preview 20 installed on Pixel 3a with data preserved. Wi-Fi connected and 4G registration observed.

### ![Web](https://img.shields.io/badge/Web-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Changelog](https://img.shields.io/badge/Changelog-475569?style=flat-square) : Simpler French and English history, with badges and platform filters. Shared content for the website and releases.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.20)

<a id="development-2026-10-12-video-clock"></a>

## 12/10/2026 : Video and time

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Video recording with sound, thumbnails and playback in Gallery and Video.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Help](https://img.shields.io/badge/Help-475569?style=flat-square) : “Improve Vulpes” opens the project’s issues.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Date and time pickers restored; Keyboard back navigation and list text fixed.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Recording checked with a simulated camera.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Changes prepared for a future APK; video not yet tested on Android.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Improved preview, at around 16 frames per second.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Clock](https://img.shields.io/badge/Clock-475569?style=flat-square) : Automatic time depends on network information; time zone remains manual.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Video recording and camera switching checked. Video sound still needs listening tests.

<a id="development-2026-10-12-settings-calls-hotspot"></a>

## 12/10/2026 : Calls and hotspot

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Dialog closing and retry after an error fixed.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Calls](https://img.shields.io/badge/Calls-475569?style=flat-square) : Settings for call waiting, caller ID and call forwarding.
- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Hotspot with or without a password.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Slow settings no longer block calls and SMS.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Hotspot activation checked; Internet access from another device still needs testing.

<a id="development-2026-10-12-settings-network"></a>

## 12/10/2026 : Network settings

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : IP address and connection speed displayed correctly.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Network type selection and mobile access point editing.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : More reliable network settings when the modem responds slowly.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Adding, deleting and resetting access points remain incomplete.

<a id="development-2026-10-12-settings-audit"></a>

## 12/10/2026 : Settings review

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Navigation, accessibility and help fixed. Incomplete panels remain visible.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Testing](https://img.shields.io/badge/Testing-475569?style=flat-square) : Menus reviewed; some actions still depend on hardware or the carrier.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Storage](https://img.shields.io/badge/Storage-475569?style=flat-square) : Storage information and downloads connected.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Storage](https://img.shields.io/badge/Storage-475569?style=flat-square) : Display of storage used by Vulpes.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Mobile data, roaming, time, hidden Wi-Fi networks and Sound panel fixed.

<a id="development-2026-10-12-settings-navigation"></a>

## 12/10/2026 : Settings navigation

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Appearance](https://img.shields.io/badge/Appearance-475569?style=flat-square) : Light/Dark selection and picker confirmation or cancellation restored.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SIM](https://img.shields.io/badge/SIM-475569?style=flat-square) : Manager adapted to single-SIM phones.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : SIM information, message centre and delivery reports.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Faster loading of saved networks.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Wi-Fi certificates, SIM security and USB storage remain incomplete.

<a id="development-2026-10-12-sargo-appearance"></a>

## 12/10/2026 : Appearance on Pixel 3a

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Appearance](https://img.shields.io/badge/Appearance-475569?style=flat-square) : Shared light and dark modes available on Pixel 3a.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Settings fixes and Firefox OS fonts included.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Testing](https://img.shields.io/badge/Testing-475569?style=flat-square) : No new call, SMS or Bluetooth test at this stage.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Appearance](https://img.shields.io/badge/Appearance-475569?style=flat-square) : Themes and display checked on the phone.

<a id="development-2026-10-11-appearance-input"></a>

## 11/10/2026 : Appearance and keyboard

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Appearance](https://img.shields.io/badge/Appearance-475569?style=flat-square) : Light, Dark and System modes, preserved after restart.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Text selection and deletion fixed.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Themes and SMS typing checked.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Experimental Gaia keyboard; Android keyboard remains the default.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Retry available when the camera is busy.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Testing](https://img.shields.io/badge/Testing-475569?style=flat-square) : Preview 19 built; themes, keyboard and front camera still need testing on Android.

<a id="development-2026-10-11-settings"></a>

## 11/10/2026 : Settings and home screen

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : Second home screen, wallpaper previews and installation banner fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Error message dismissal restored.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Ringtones, lock code, permissions and French/English labels fixed.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : Open the notification tray by tapping the status bar.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Preview 18 built locally.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : Returned to the previous version after an unstable interface restart.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Bluetooth](https://img.shields.io/badge/Bluetooth-475569?style=flat-square) : Operation confirmed by the user.

<a id="development-2026-10-09-mms-bluetooth"></a>

## 09/10/2026 : MMS and Bluetooth

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Bluetooth](https://img.shields.io/badge/Bluetooth-475569?style=flat-square) : Gaia panels connected to each platform’s capabilities.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Bluetooth](https://img.shields.io/badge/Bluetooth-475569?style=flat-square) : Discovery, pairing, connection, forgetting devices and audio output.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![MMS](https://img.shields.io/badge/MMS-475569?style=flat-square) : Sending preserved and resumed after interruption.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Testing](https://img.shields.io/badge/Testing-475569?style=flat-square) : MMS accepted by the carrier, delivery not confirmed. Headset call audio still needs testing.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Bluetooth](https://img.shields.io/badge/Bluetooth-475569?style=flat-square) : Bluetooth audio playback to a PC checked.

<a id="development-2026-10-08-camera-mms"></a>

## 08/10/2026 : Camera and MMS

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Camera switching, shutdown and display after rotation fixed.

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![MMS](https://img.shields.io/badge/MMS-475569?style=flat-square) : Attachments preserved and sending shown as pending until confirmation.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Preview measured at around 16 fps on the rear camera and 25–27 on the front.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![MMS](https://img.shields.io/badge/MMS-475569?style=flat-square) : Real sending still blocked by the mobile data connection.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Focus, zoom and photo capture checked.

<a id="development-2026-10-08-call-log-dialogs"></a>

## 08/10/2026 : Call history and dialogs

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Readable error messages with usable buttons.

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![MMS](https://img.shields.io/badge/MMS-475569?style=flat-square) : Clear message when sending is unavailable, without losing the draft.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Phone](https://img.shields.io/badge/Phone-475569?style=flat-square) : Calling back from call history restored.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Calls](https://img.shields.io/badge/Calls-475569?style=flat-square) : Flow checked with simulated calls; real audio not tested.

<a id="development-2026-10-08-sms-audio"></a>

## 08/10/2026 : SMS and audio

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Volume display, lock screen and notification swiping fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Send with one tap without first closing the keyboard. Attachment menu restored.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Audio](https://img.shields.io/badge/Audio-475569?style=flat-square) : Call audio routing fixes.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Calls](https://img.shields.io/badge/Calls-475569?style=flat-square) : Network issues prevented testing a real conversation; two-way audio not confirmed.

<a id="development-2026-10-08-radio-reliability"></a>

## 08/10/2026 : Network reliability

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Messages linked to the correct conversation.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Improved modem recovery; retries avoid duplicate calls and SMS.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Calls](https://img.shields.io/badge/Calls-475569?style=flat-square) : Network stability and two-way audio still need confirmation.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Return to the 4G network after modem restart checked.

<a id="2026-10-08-source-publication"></a>

## 08/10/2026 : Public source code

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Source code](https://img.shields.io/badge/Source%20code-475569?style=flat-square) : Camera, contacts, SMS and Marketplace fixes published, with updated French/English project overviews.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Build](https://img.shields.io/badge/Build-475569?style=flat-square) : Building from a fresh repository copy fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : The public APK remains Preview 17; these fixes are in the source code.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Network search still unstable at this stage; no new image published.

<a id="development-2026-10-08-camera-lifecycle"></a>

## 08/10/2026 : Camera and contacts

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : More reliable opening and camera switching.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Contacts](https://img.shields.io/badge/Contacts-475569?style=flat-square) : Photos, dates, edits and number selection from Messages or Phone fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Gallery](https://img.shields.io/badge/Gallery-475569?style=flat-square) : Media selection fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Fixes in source code; public APK unchanged at this stage.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Number and text passed correctly to the Android app.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Bluetooth](https://img.shields.io/badge/Bluetooth-475569?style=flat-square) : Discovery available; pairing and audio use still need testing.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Photo capture, focus, zoom and camera switching checked.

<a id="development-2026-10-06-marketplace-theme"></a>

## 06/10/2026 : Marketplace theme

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Integration planned for a future APK.

### ![Web](https://img.shields.io/badge/Web-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Embedded theme: Fira font, compact navigation, touch buttons and scrollable screenshots.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Embedded display preserved during search, filtering and language changes.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Theme prepared locally, not yet deployed to the website.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Display](https://img.shields.io/badge/Display-475569?style=flat-square) : French and English pages checked on small screens.

<a id="development-2026-10-06-system-banner"></a>

## 06/10/2026 : Notification banners

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : The “Application installed” banner disappears automatically and is replaced correctly.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : Banner display and dismissal checked.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Fix prepared for the next APK.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : Banner disappearance after five seconds checked.

<a id="development-2026-10-06-wifi"></a>

## 06/10/2026 : Wi-Fi and settings

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Settings](https://img.shields.io/badge/Settings-475569?style=flat-square) : Panels open even when an animation does not finish normally.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Fixes not yet included in the public APK.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Detected networks and disconnections displayed correctly.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Search, connection and Internet access checked.

<a id="development-2026-10-06-marketplace-views"></a>

## 06/10/2026 : Marketplace navigation

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Local message with a Retry button when the catalogue is unavailable.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : The catalogue stays below the status bar and hides when returning home or closing it.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Navigation](https://img.shields.io/badge/Navigation-475569?style=flat-square) : An earlier error no longer hides a new attempt.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Navigation, errors, returning home and closing checked.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Preview 17 rebuilt locally, without a new Android test.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Interface tested with a local page; remote catalogue not checked without Internet.

<a id="2.7-preview.17"></a>

## 05/10/2026 : 2.7-preview.17

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : Install, launch and uninstall packaged web apps.
- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Vulpes catalogue on the home screen, in French and English, with its original icon.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Security](https://img.shields.io/badge/Security-475569?style=flat-square) : Installed apps kept separate from system apps.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Compatibility](https://img.shields.io/badge/Compatibility-475569?style=flat-square) : Some old Firefox OS apps and APIs are not yet supported.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Installation and use of 2048 checked.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : 2048 installed, preserved after restart and uninstalled on an Android emulator.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Marketplace](https://img.shields.io/badge/Marketplace-475569?style=flat-square) : Home screen checked; app installation still needs validation on Pixel.

<a id="2.7-preview.16"></a>

## 05/10/2026 : 2.7-preview.16

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Vulpes startup logo.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : Unwanted horizontal scrolling removed; test apps hidden.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Customization](https://img.shields.io/badge/Customization-475569?style=flat-square) : Wallpaper and sound selection restored. Home screen language applied and preserved after restart.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : APK built, not published; Pixel image tried without permanent installation.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Android bars hidden and accessible by swiping; launcher mode checked.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Lock screen](https://img.shields.io/badge/Lock%20screen-475569?style=flat-square) : Return from sleep and the lock screen camera fixed.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Old files no longer overwrite updates at startup.

<a id="2026-10-04-sargo-standalone"></a>

## 04/10/2026 : Standalone installation

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Installer with device and file checks before writing.
- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Standalone Vulpes installation without going through Droidian.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Package not published; tested on one Pixel only. Installation replaces phone data.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Recovery](https://img.shields.io/badge/Recovery-475569?style=flat-square) : Backups checked; full restoration still needs testing.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Installed boots, saved settings, camera, keyboard and notifications checked.

<a id="2026-10-03-sargo-per-device-installation"></a>

## 03/10/2026 : Per-device installation

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Preparation adapted to each Pixel, with device-specific backups.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Focus sometimes times out; issue still open.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Direct installation from stock Android not yet available.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Temporary boots, saved settings and return to the previous installation checked.

<a id="2026-10-03-sargo-installation-tools"></a>

## 03/10/2026 : Installation and recovery

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Package preparation and recovery kit with a boot backup.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Recovery](https://img.shields.io/badge/Recovery-475569?style=flat-square) : Restoration possible without booting the diagnostic tool.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Preparation checked locally; installation on another Pixel still needs completion.

### ![Web](https://img.shields.io/badge/Web-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Changelog](https://img.shields.io/badge/Changelog-475569?style=flat-square) : Shared history included in upcoming source releases.

<a id="2026-10-03-sargo-modem-persistence"></a>

## 03/10/2026 : Modem and first startup

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Network](https://img.shields.io/badge/Network-475569?style=flat-square) : Recover the modem without restarting the whole phone.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Fonts and modem initialization fixed on a fresh installation.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : Intermittent modem restarts still need fixing; public package incomplete.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Cameras, focus, zoom, keyboard, notifications and Wi-Fi search checked.

<a id="2026-10-01-sargo-distribution-preparation"></a>

## 01/10/2026 : Preparing distribution

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Preparation of an image with clean user data.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Fonts](https://img.shields.io/badge/Fonts-475569?style=flat-square) : Font display on first boot fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Image not published. Calls, SMS and mobile data still need end-to-end testing.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : Intermittent modem restart identified.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : SIM, 4G, Wi-Fi search, cameras, keyboard and notifications checked in a temporary boot.

<a id="2.7-preview.15"></a>

## 30/09/2026 : 2.7-preview.15

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Source code](https://img.shields.io/badge/Source%20code-475569?style=flat-square) : First publication of Desktop, Android and Tundra source code, with French/English project overviews.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : More reliable camera stream shutdown and replacement.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Dates and sending statuses fixed in conversations.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : Navigation, settings, gestures and saved data checked.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : Update, Camera, Gallery and returns from the background checked on an Android emulator.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Source code included; universal installation still unavailable at this stage.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Flash, video, rotation, sleep and call audio still incomplete or awaiting tests.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.15)

<a id="development-2026-09-30-sms-camera-followup"></a>

## 30/09/2026 : SMS and camera follow-up

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Camera release and switching fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Empty conversations fixed.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Shared sources updated, without a new APK.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : Vibration now stops correctly.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Remaining work](https://img.shields.io/badge/Remaining%20work-475569?style=flat-square) : Dialog after sending SMS and camera smoothness still need fixing.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Focus and zoom confirmed by the user.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Sending and receiving confirmed by the user; conversations displayed.

<a id="development-2026-09-30-sms-camera"></a>

## 30/09/2026 : SMS and photos

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Failed messages preserved and sending statuses updated.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Preview 14 APK unchanged at this stage.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Tap to focus and digital zoom. Photos up to 12 MP at the rear and 8 MP at the front.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Preview return after taking a photo fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Delivery to the recipient not yet confirmed.

<a id="2.7-preview.14"></a>

## 30/09/2026 : 2.7-preview.14

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Fonts, version information, lock screen and notifications aligned.

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Keyboard](https://img.shields.io/badge/Keyboard-475569?style=flat-square) : Larger keyboard, improved text editing and recipient number entry.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Startup and fonts checked on an Android emulator.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Notifications](https://img.shields.io/badge/Notifications-475569?style=flat-square) : Vibration stopping fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Notifications preserved, conversation opening and duplicate messages fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Saved networks, reconnection and forgetting a network fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Audio](https://img.shields.io/badge/Audio-475569?style=flat-square) : Audio controls tested outside calls; conversation audio and notification sounds still need testing.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/android-2.7-preview.14)

<a id="2.7-preview.13"></a>

## 27/09/2026 : 2.7-preview.13

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Calendar](https://img.shields.io/badge/Calendar-475569?style=flat-square) : Event reminders fixed, including after deletion.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Gallery](https://img.shields.io/badge/Gallery-475569?style=flat-square) : Initial display and closing the editor fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![SMS](https://img.shields.io/badge/SMS-475569?style=flat-square) : Conversation filters fixed.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : Photo, video, calendar and conversations checked.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : Camera, Gallery, Calendar and background resume checked.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Camera, Wi-Fi and brightness checked on the installed version.

<a id="2.7-preview.12"></a>

## 27/09/2026 : 2.7-preview.12

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : Local start page, in French or English according to language.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : SMS conversations and Calendar translations fixed.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Camera switching and interface zoom fixed; flash disabled when unavailable.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Sharper icons, long press on Home and gestures fixed.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Smoother preview, at around 23 frames per second in testing.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : More responsive brightness and Wi-Fi connection fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Video, flash, Bluetooth and advanced call settings remain incomplete.

<a id="development-2026-09-27-4"></a>

## 27/09/2026 : Interface and hardware

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Browser](https://img.shields.io/badge/Browser-475569?style=flat-square) : First local start page.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Shutdown](https://img.shields.io/badge/Shutdown-475569?style=flat-square) : Original shutdown animation retained, with blue circles.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : List and Video text fixed; transparent Home bar adapted to landscape.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Phone](https://img.shields.io/badge/Phone-475569?style=flat-square) : Call history headers and icons fixed.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Brightness](https://img.shields.io/badge/Brightness-475569?style=flat-square) : Brightness adjustment connected.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Call audio, video, full-resolution photos and rotation still need testing.

<a id="development-2026-09-27-3"></a>

## 27/09/2026 : Wi-Fi stability

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Preview 9 built with shared fixes; Wi-Fi handled by Android.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Network discovery stabilized to avoid phone freezes.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Camera and calls remain incomplete.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Lock screen, fonts, date, battery and Wi-Fi checked.

<a id="development-2026-09-27-2"></a>

## 27/09/2026 : Restoring Gaia components

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![About](https://img.shields.io/badge/About-475569?style=flat-square) : Credits, startup screen and browser name updated.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Original Gaia panels and styles restored in Settings, Data Usage, FM Radio and imports.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Home button no longer overlaps controls; date, battery and lock screen restored.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Integration](https://img.shields.io/badge/Integration-475569?style=flat-square) : Launcher mode, access to Android settings and background resume.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Wi-Fi](https://img.shields.io/badge/Wi--Fi-475569?style=flat-square) : Initial integration unstable; returned to the previous version.

<a id="development-2026-09-27-1"></a>

## 27/09/2026 : Calls and hardware buttons

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Phone](https://img.shields.io/badge/Phone-475569?style=flat-square) : Gaia incoming and outgoing call interfaces, with call history.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Fira fonts, contacts and battery display fixed.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Buttons](https://img.shields.io/badge/Buttons-475569?style=flat-square) : Support for Power and Volume keys, shutdown menu and waking the screen.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Native camera still unavailable.
- ![Test](https://img.shields.io/badge/Test-75658A?style=flat-square) ![Calls](https://img.shields.io/badge/Calls-475569?style=flat-square) : Ringing and hanging up checked; conversation audio still needs testing.

<a id="development-2026-09-26-1"></a>

## 26/09/2026 : Startup and fonts

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Fira fonts and battery information fixed; test buttons removed from settings.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Installation](https://img.shields.io/badge/Installation-475569?style=flat-square) : Data preserved in the installed boot.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : Stable fullscreen, without automatic gestures or app launches.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Hardware](https://img.shields.io/badge/Hardware-475569?style=flat-square) : Sound and microphone tested separately; call audio, camera and sleep not validated.

<a id="development-2026-09-25-1"></a>

## 25/09/2026 : Home screen and first native trials

![In development](https://img.shields.io/badge/In%20development-334155?style=flat-square)

### ![All Platforms](https://img.shields.io/badge/All%20Platforms-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : Round button, transparent background on Home and blue background in apps.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Pressed button state, gradient, fonts and system information fixed.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : App resume changed in source code, not yet tested on Android.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : First native image trials with accelerated display and battery support.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Availability](https://img.shields.io/badge/Availability-475569?style=flat-square) : Temporary trials; many hardware features still need connecting.

<a id="2.7-preview.7"></a>

## 2.7-preview.7

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![Desktop + Android](https://img.shields.io/badge/Desktop%20%2B%20Android-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![About](https://img.shields.io/badge/About-475569?style=flat-square) : Vulpes, Gaia and Gecko versions shown separately.

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Improved permission handling and clearer error messages.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Resume after the first permission request fixed.

<a id="2.7-preview.6"></a>

## 2.7-preview.6

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Gaia Camera app connected to the webcam.
- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Gallery](https://img.shields.io/badge/Gallery-475569?style=flat-square) : File import and photos available in Gallery.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Camera switching depends on hardware; flash and video unavailable.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Gaia Camera app connected to Android cameras.
- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Gallery](https://img.shields.io/badge/Gallery-475569?style=flat-square) : File import and photos available in Gallery.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Camera](https://img.shields.io/badge/Camera-475569?style=flat-square) : Camera switching depends on hardware; flash and video unavailable.

<a id="2.7-preview.5"></a>

## 2.7-preview.5

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![Desktop](https://img.shields.io/badge/Desktop-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Integration](https://img.shields.io/badge/Integration-475569?style=flat-square) : System settings, media and contact imports, notifications and webcam test.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Interface and version numbering aligned with Android.

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Interface](https://img.shields.io/badge/Interface-475569?style=flat-square) : Interface and version numbering aligned with Desktop.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : Improved background resume and display recovery.

<a id="2.7-156.0.2"></a>

## 2.7-156.0.2

![APK built · not published](https://img.shields.io/badge/APK%20built%20%C2%B7%20not%20published-334155?style=flat-square)

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Integration](https://img.shields.io/badge/Integration-475569?style=flat-square) : Android settings, sound, brightness, imports and notifications.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : Calls, SMS, clock and camera handled by Android apps.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Stability](https://img.shields.io/badge/Stability-475569?style=flat-square) : White screens and background resume fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Version](https://img.shields.io/badge/Version-475569?style=flat-square) : Historical numbering: this number does not represent a Gecko update.

<a id="2.7-156.0.1"></a>

## 2.7-156.0.1

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Branding](https://img.shields.io/badge/Branding-475569?style=flat-square) : “Vulpes OS – Preview” name and project icon.
- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : Wallpaper flickering fixed.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Version](https://img.shields.io/badge/Version-475569?style=flat-square) : Historical numbering retained to identify this release.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/android-2.7-156.0.1)

<a id="2.7-preview.2"></a>

## 2.7-preview.2

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Fix](https://img.shields.io/badge/Fix-52677D?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : Wallpaper flickering fixed.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/android-2.7-preview.2)

<a id="2.7-preview.1"></a>

## 2.7-preview.1

![Published](https://img.shields.io/badge/Published-334155?style=flat-square)

### ![Android / APK](https://img.shields.io/badge/Android%20%2F%20APK-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Preview](https://img.shields.io/badge/Preview-475569?style=flat-square) : First Android Preview to try Vulpes without flashing the phone.
- ![Note](https://img.shields.io/badge/Note-6B7280?style=flat-square) ![Home](https://img.shields.io/badge/Home-475569?style=flat-square) : Known wallpaper flickering in this first version.

[Release](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/android-2.7-preview.1)

<a id="history"></a>

## Early milestones

### ![Desktop + Sargo](https://img.shields.io/badge/Desktop%20%2B%20Sargo-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Apps](https://img.shields.io/badge/Apps-475569?style=flat-square) : Adaptation of contacts, messages, settings, alarms and storage.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Branding](https://img.shields.io/badge/Branding-475569?style=flat-square) : Creation of Vulpes: visual identity, translations and system information.
- ![Change](https://img.shields.io/badge/Change-64748B?style=flat-square) ![Engine](https://img.shields.io/badge/Engine-475569?style=flat-square) : Move from old Firefox OS engines to a modern Gecko.

### ![Sargo / Pixel 3a](https://img.shields.io/badge/Sargo%20%2F%20Pixel%203a-2563EB?style=flat-square)

- ![Add](https://img.shields.io/badge/Add-487768?style=flat-square) ![Startup](https://img.shields.io/badge/Startup-475569?style=flat-square) : First native boots and hardware trials on Pixel 3a.
