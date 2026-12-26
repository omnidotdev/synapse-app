# @omnidotdev/synapse-app

## 0.2.0

### Minor Changes

- [#132](https://github.com/omnidotdev/synapse-app/pull/132) [`3ae4ddf`](https://github.com/omnidotdev/synapse-app/commit/3ae4ddfd78d7ac8df69692c420d92ea8fff429b2) Thanks [@coopbri](https://github.com/coopbri)! - You can now create API keys that draw from your workspace's Synapse credits instead of your own provider keys, on Synapse Pro and Team. Each key now shows whether it uses your provider keys or credits.

### Patch Changes

- [#128](https://github.com/omnidotdev/synapse-app/pull/128) [`0be6c4d`](https://github.com/omnidotdev/synapse-app/commit/0be6c4d49e2c12062ad8481357618bafb9d8a7df) Thanks [@coopbri](https://github.com/coopbri)! - Self-hosted installs no longer trust a client-sent `cf-connecting-ip` header for sign-in rate limits and session IPs. Set `TRUSTED_PROXY_HEADERS=cf-connecting-ip` when the app runs behind Cloudflare.

- [#94](https://github.com/omnidotdev/synapse-app/pull/94) [`3781932`](https://github.com/omnidotdev/synapse-app/commit/3781932b9c6b445ec47ac5db218919378036ee98) Thanks [@coopbri](https://github.com/coopbri)! - Press `?` anywhere, or pick "Keyboard shortcuts" in the command palette, to see every keyboard shortcut. Press `b` to show or hide the dashboard and workspace sidebars.

- [#124](https://github.com/omnidotdev/synapse-app/pull/124) [`c8e707a`](https://github.com/omnidotdev/synapse-app/commit/c8e707a145e8ee90a9e43aece92eb2be8d75e16e) Thanks [@coopbri](https://github.com/coopbri)! - A workspace address typed with capital letters, like /@Acme, now opens the workspace at its lowercase address.

- [#127](https://github.com/omnidotdev/synapse-app/pull/127) [`126bd0e`](https://github.com/omnidotdev/synapse-app/commit/126bd0e94402cc849f6f62cfc76586d1570b3aa1) Thanks [@coopbri](https://github.com/coopbri)! - The pricing page now lists the Team plan exactly as sold, and the billing page no longer shows features no plan includes.

- [#94](https://github.com/omnidotdev/synapse-app/pull/94) [`3781932`](https://github.com/omnidotdev/synapse-app/commit/3781932b9c6b445ec47ac5db218919378036ee98) Thanks [@coopbri](https://github.com/coopbri)! - Scrollbars are thin and muted, with the same look as every other Omni app, in light and dark.

- [#131](https://github.com/omnidotdev/synapse-app/pull/131) [`159eede`](https://github.com/omnidotdev/synapse-app/commit/159eedeb52e2c0f109da8c2f2934c43ab626a460) Thanks [@coopbri](https://github.com/coopbri)! - Fixed a page load error that made every page rebuild itself in the browser after loading.

- [#126](https://github.com/omnidotdev/synapse-app/pull/126) [`ebaa697`](https://github.com/omnidotdev/synapse-app/commit/ebaa69765e2dae4ee599cb6ef3b47f13b29e908c) Thanks [@coopbri](https://github.com/coopbri)! - The Team plan on the pricing page now lists the features Team actually includes, such as spending caps and unlimited workspaces.

## 0.1.1

### Patch Changes

- [#116](https://github.com/omnidotdev/synapse-app/pull/116) [`560f0b4`](https://github.com/omnidotdev/synapse-app/commit/560f0b43aca9e57b07f1caa1900f250a12e03467) Thanks [@coopbri](https://github.com/coopbri)! - Signing out of Omni and back in somewhere else no longer leaves Synapse's dashboard empty. Synapse notices its sign-in ended and signs you back in on its own (with no prompt while your Omni sign-in is active), returning you to the same page. With several Synapse tabs open, one tab signs in and the others follow once it is done, so sign-in no longer fails when tabs race. If signing back in on its own does not work, the page offers a "Sign in again" button instead.

- [#121](https://github.com/omnidotdev/synapse-app/pull/121) [`df0a100`](https://github.com/omnidotdev/synapse-app/commit/df0a100bb4eba9634762cc25366861c14070661c) Thanks [@coopbri](https://github.com/coopbri)! - The app now serves its own robots.txt and sitemap.xml, so search engines find its public pages at their current address. The structured data in each page's head is now escaped safely.

- [#119](https://github.com/omnidotdev/synapse-app/pull/119) [`69551c1`](https://github.com/omnidotdev/synapse-app/commit/69551c177c424496d0a4ff193af31a99fc3029da) Thanks [@coopbri](https://github.com/coopbri)! - Opening a Synapse dashboard link while signed out now goes straight to sign-in and returns to that page afterwards, instead of landing on the dashboard home.

- [#123](https://github.com/omnidotdev/synapse-app/pull/123) [`6d061d5`](https://github.com/omnidotdev/synapse-app/commit/6d061d595e02d3d20ac855c952f67b3594b7ab95) Thanks [@coopbri](https://github.com/coopbri)! - Stay signed in when you sign in to another Omni app.

- [#122](https://github.com/omnidotdev/synapse-app/pull/122) [`548e3b3`](https://github.com/omnidotdev/synapse-app/commit/548e3b3de29f83e45dd542ccbaaa3fed3f49655a) Thanks [@coopbri](https://github.com/coopbri)! - Updates TanStack Start to fix a cross-site scripting issue.

## 0.1.0

### Minor Changes

- [#101](https://github.com/omnidotdev/synapse-app/pull/101) [`1428db7`](https://github.com/omnidotdev/synapse-app/commit/1428db7f4205f6242c3f26274ea82c66adc115c2) Thanks [@coopbri](https://github.com/coopbri)! - Signing in or out of Omni in another app now carries over here

- [`60fdc4b`](https://github.com/omnidotdev/synapse-app/commit/60fdc4b881e61ce9925a21aa1c1dbc3990dfbd7e) Thanks [@coopbri](https://github.com/coopbri)! - Initial release of the Synapse dashboard: manage provider keys stored encrypted, see usage and spend by model and provider, and choose how requests are routed, in light or dark mode.

- [#100](https://github.com/omnidotdev/synapse-app/pull/100) [`708cc68`](https://github.com/omnidotdev/synapse-app/commit/708cc683546c22c37cb8a9b67a70496f711f3716) Thanks [@coopbri](https://github.com/coopbri)! - Links from Synapse to your Omni account (Manage account, workspaces, Upgrade, Manage subscription) now open it as the same account you use in Synapse, even when another account is signed in on the browser

- [#83](https://github.com/omnidotdev/synapse-app/pull/83) [`966a10d`](https://github.com/omnidotdev/synapse-app/commit/966a10d58c930c9e3a6f542e8a9d781ddaaa4eb1) Thanks [@coopbri](https://github.com/coopbri)! - Billing now works per workspace. Your personal pages show your personal workspace's plan, usage, and keys, team keys belong to their team, and workspace billing shows this period's overage with a spending limit admins can change ($10 minimum). Fixed team workspace pages that failed to load.

- [#99](https://github.com/omnidotdev/synapse-app/pull/99) [`1a4db44`](https://github.com/omnidotdev/synapse-app/commit/1a4db4441fef70abba82550147a65bc31455dfb6) Thanks [@coopbri](https://github.com/coopbri)! - Add a workspace switcher to the top of the workspace sidebar. Choosing another workspace keeps you on the same page there (API keys, usage, members, billing, settings). The menu also lists all workspaces and links to the account hub to create and manage them.

### Patch Changes

- [#103](https://github.com/omnidotdev/synapse-app/pull/103) [`04c9504`](https://github.com/omnidotdev/synapse-app/commit/04c9504d1bb1dc494b239f05910d19d45365aaeb) Thanks [@coopbri](https://github.com/coopbri)! - A tab left open across an update now moves onto the latest version: coming back to an idle tab reloads it, and while something would be lost (typed text, a running request, or an open dialog) a "Synapse has been updated" notice offers a Reload button. A page that hits a file removed by an update reloads once instead of showing an error

- [#115](https://github.com/omnidotdev/synapse-app/pull/115) [`e1ce381`](https://github.com/omnidotdev/synapse-app/commit/e1ce3819ece48b17731ca2712d0ca36417025c88) Thanks [@coopbri](https://github.com/coopbri)! - The "has been updated" notice no longer appears when nothing you use changed, and Reload always lands on the new version

- [#105](https://github.com/omnidotdev/synapse-app/pull/105) [`7ec3049`](https://github.com/omnidotdev/synapse-app/commit/7ec3049d5a5641c9f0b057d0bc03f327a90ed25f) Thanks [@coopbri](https://github.com/coopbri)! - The favicon, app icons, header, and 404 page now use the current Synapse logo.

- [#90](https://github.com/omnidotdev/synapse-app/pull/90) [`8c3e97b`](https://github.com/omnidotdev/synapse-app/commit/8c3e97b2ba257a5f820d207847549d70e48eb1e3) Thanks [@coopbri](https://github.com/coopbri)! - Remove NVIDIA from the provider key vault: the managed gateway no longer routes to the NVIDIA hosted API, whose terms allow trial use only

- [#108](https://github.com/omnidotdev/synapse-app/pull/108) [`0c21bcb`](https://github.com/omnidotdev/synapse-app/commit/0c21bcb3319c3a61f181efb91af9a6f911382eaa) Thanks [@coopbri](https://github.com/coopbri)! - The Keys pages no longer flash a "0 keys" count or the wrong create or upgrade button before your keys load, and an open key no longer flashes "No provider keys saved yet" before your provider keys load

- [#88](https://github.com/omnidotdev/synapse-app/pull/88) [`13eb77e`](https://github.com/omnidotdev/synapse-app/commit/13eb77e1dd8d479bf41d1f0ebfbe69a5f4c4d546) Thanks [@coopbri](https://github.com/coopbri)! - Cancel and renew a plan from Manage subscription on the Omni account hub. The subscription card's one-click cancel and renew buttons are removed, and Manage subscription is now a labeled button that opens plan management on the hub, where the plan can be changed, canceled, or renewed.

- [#111](https://github.com/omnidotdev/synapse-app/pull/111) [`89e5c77`](https://github.com/omnidotdev/synapse-app/commit/89e5c771c626353a8c0159a2817c28b68af5c558) Thanks [@coopbri](https://github.com/coopbri)! - The pricing page drops the Monthly/Yearly switch: Synapse plans are billed monthly, with requests past your allowance charged each month

- [#92](https://github.com/omnidotdev/synapse-app/pull/92) [`9f924cb`](https://github.com/omnidotdev/synapse-app/commit/9f924cbebdd2480e92e6cc210279ffc7387626b1) Thanks [@coopbri](https://github.com/coopbri)! - Dropdowns now match the rest of the interface.

- [#109](https://github.com/omnidotdev/synapse-app/pull/109) [`f711d36`](https://github.com/omnidotdev/synapse-app/commit/f711d363882e50acf34fb4ec9c65c39952e2a1c7) Thanks [@coopbri](https://github.com/coopbri)! - The share image now gets a new URL whenever it changes, so link previews on Threads, X, LinkedIn, and chat apps show the current image instead of a cached one

- [#87](https://github.com/omnidotdev/synapse-app/pull/87) [`9277cf4`](https://github.com/omnidotdev/synapse-app/commit/9277cf4b0140353f01aca9076ffb37865bf8bbbf) Thanks [@coopbri](https://github.com/coopbri)! - Buy and manage plans on the Omni account hub. A paid plan on the pricing page now opens the hub's confirm step for that plan and the workspace you pick, and managing a subscription opens plan management on the hub; both come back to Synapse. New workspaces are created on the hub's workspaces page. The in-app checkout and billing portal are removed.

- [#104](https://github.com/omnidotdev/synapse-app/pull/104) [`9da6836`](https://github.com/omnidotdev/synapse-app/commit/9da6836460a00e11dd10b2b2039ac93f6a48c4ba) Thanks [@coopbri](https://github.com/coopbri)! - Plan limits and features are read correctly whatever form the billing service sends them in: the billing page shows on/off features as Yes or No correctly, an explicit API key limit of 0 is respected, and an unreadable limit falls back to the free plan instead of lifting the cap.

- [#91](https://github.com/omnidotdev/synapse-app/pull/91) [`c4b7729`](https://github.com/omnidotdev/synapse-app/commit/c4b7729db575f4c1757c585e37da8f3c62aa0428) Thanks [@coopbri](https://github.com/coopbri)! - Stop writing users' email addresses to the logs: a failed sign-in token check logs only the error message, not the user's email and name, by moving to `@omnidotdev/providers` v0.2.0.

- [#96](https://github.com/omnidotdev/synapse-app/pull/96) [`eeed319`](https://github.com/omnidotdev/synapse-app/commit/eeed319a7364795c3286a844e4b8b1c3778463c5) Thanks [@coopbri](https://github.com/coopbri)! - Sign-in session data sent to the browser no longer includes the session token

- [#95](https://github.com/omnidotdev/synapse-app/pull/95) [`b616724`](https://github.com/omnidotdev/synapse-app/commit/b616724289d1f519ab8d1819641c931843d75597) Thanks [@coopbri](https://github.com/coopbri)! - Fonts are now served from our own site instead of Google Fonts, so loading the app no longer sends your IP address to Google.

- [#98](https://github.com/omnidotdev/synapse-app/pull/98) [`aff4a8b`](https://github.com/omnidotdev/synapse-app/commit/aff4a8bbb7b54f79f53789bcd515637ccb399ae9) Thanks [@coopbri](https://github.com/coopbri)! - Your sign-in token now stays out of reach of scripts running on the page, so the session read from the browser no longer carries it

- [#102](https://github.com/omnidotdev/synapse-app/pull/102) [`5558a2d`](https://github.com/omnidotdev/synapse-app/commit/5558a2d7fc18e13fb74518ceb5e7b4816b54cbc7) Thanks [@coopbri](https://github.com/coopbri)! - The billing page's spending limit uses the card every Omni product shares: overage this period against the cap with a progress bar and a paused notice at the cap. Owners and admins raise or lower the cap ($10 to $100,000) and now confirm before a cap at or below the overage so far pauses requests right away; members see the spend and the cap

- [#106](https://github.com/omnidotdev/synapse-app/pull/106) [`95ac733`](https://github.com/omnidotdev/synapse-app/commit/95ac73367164518bf3ce34613d683b70cc64b979) Thanks [@coopbri](https://github.com/coopbri)! - Picking a workspace for a plan on the pricing page now shows its logo, name, Personal badge and handle, like the workspace switcher, and the workspaces page shows each workspace's logo, name and handle the same way. On a phone the menu drawer scrolls itself instead of the page behind it, and the page stays put while it is open.

- [#110](https://github.com/omnidotdev/synapse-app/pull/110) [`080435f`](https://github.com/omnidotdev/synapse-app/commit/080435f47aa3539b28ac4674c8795cacb5111fb9) Thanks [@coopbri](https://github.com/coopbri)! - Workspace settings now link to your Omni account to rename or delete a workspace. Saving a new name or deleting a workspace from Synapse always failed, because both called an identity route that does not exist
