# Participant pass UI preview

Branch: `participant-login`. Open `/?next=register#login` or `/?next=submit#login`.

The sapphire blue, aqua and coral pink participant pass uses CSS glass gradients, a woven lanyard, an SVG Google mark and a dedicated WebGL silk shader sharing the main site’s noise functions. The pass is centered as in the selected inspiration. The screen uses one capped-resolution WebGL canvas for the background and CSS for the glass badge. The login route lazy-loads separately from the public website and does not request the spatial runtime.

This is intentionally a UI mock. Continue with Google opens a notice, then Preview signed-in state creates an in-memory demo participant and returns to the requested form. Cancel stays on the pass. Sign out returns registration and submission to their signed-out gates. Refresh clears the demo state. Only register/submit are accepted as return destinations.

No OAuth provider is connected, credentials are not requested, no account is created, and no data is sent to a backend. These gates are visual preview behavior, not a security boundary. Real integration will require Google OAuth setup, session handling, server/database authorization and private upload policies before accepting real registrations or submissions. The existing form completion animations remain previews.

Verification: TypeScript and production build; existing 31 tests; browser layout checks at 1440, 1366, 768, 390 and 320 pixels, with no horizontal overflow, page errors or 3D runtime loads on the login screen. Demo sign-in returned to submission and sign-out restored both gates at laptop and phone widths.
