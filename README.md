# SENTINEL-X

A responsive, Android-installable PWA starter for consent-based geospatial monitoring. The initial map view is centered on Kabul, Afghanistan.

## Run and publish

Upload the contents of this repository to a static host such as GitHub Pages, Cloudflare Pages, or Netlify. Serve over HTTPS. Open the published URL in Chrome on Android and choose **Install app** or **Add to Home screen**.

## Map

The road map uses OpenStreetMap standard tiles with visible attribution. This starter does **not** include satellite imagery or live traffic. Add a satellite provider only after reviewing its licensing, attribution, usage limits, and terms.

## GPS and privacy

The GPS control requests browser permission and displays the current device's own position while the user keeps sharing enabled. Stop sharing ends the browser location watch. Share another participant's location only after they knowingly accept an invitation. Do not adapt this into covert tracking or locating people without informed consent.

## Current limitations

This is a front-end starter, not a complete deployed service. It does not include user accounts, server-side location storage, invitations, or multi-device sharing. HTTPS is required for browser geolocation in production.
